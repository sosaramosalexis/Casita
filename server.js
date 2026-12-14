#!/usr/bin/env node
/**
 * Casita — tiny static server.
 * Serves ./public and ./content on the LAN so a PC and an LG TV can both
 * open the same app. No dependencies, no internet required at runtime.
 *
 *   npm start            -> http://<lan-ip>:8000
 *   PORT=8080 npm start  -> custom port
 */
const http = require("http");
const fs = require("fs");
const path = require("path");
const os = require("os");
const crypto = require("crypto");
const { execFile } = require("child_process");

const ROOT = __dirname;
const ROOTS = [path.join(ROOT, "public"), path.join(ROOT, "content")];
const PORT = Number(process.env.PORT || 8000);
const HOST = process.env.HOST || "0.0.0.0";
const UPDATE_BRANCH = "main";
const UPDATE_REMOTE = "https://github.com/sosaramosalexis/Casita.git";
const PAIR_HASH_FILE = "/etc/casita-updater/pair.sha256";
const PAIR_USED_FILE = "/var/lib/casita-updater/pair-used";
const SESSION_FILE = "/var/lib/casita-updater/session.json";
const UPDATE_SESSION_TTL = 365 * 24 * 60 * 60 * 1000;
let updateBusy = false;
const pairingFailures = new Map();

function run(command, args, options = {}) {
  return new Promise((resolve, reject) => {
    execFile(command, args, { cwd: ROOT, timeout: 90000, maxBuffer: 1024 * 1024, ...options }, (error, stdout, stderr) => {
      if (error) {
        error.details = String(stderr || stdout || error.message).trim();
        reject(error);
      } else resolve(String(stdout || "").trim());
    });
  });
}

function sameOrigin(req) {
  const origin = req.headers.origin;
  if (!origin || !req.headers.host) return false;
  try {
    const parsed = new URL(origin);
    const hostname = parsed.hostname;
    const allowedHost = hostname === "localhost" || hostname === "127.0.0.1" || lanAddresses().includes(hostname);
    return allowedHost && parsed.protocol === "http:" && parsed.host === req.headers.host &&
      parsed.origin === "http://" + req.headers.host;
  } catch { return false; }
}

function readCookie(req, name) {
  const header = req.headers.cookie || "";
  for (const part of header.split(";")) {
    const index = part.indexOf("=");
    if (index < 0) continue;
    if (part.slice(0, index).trim() === name) return part.slice(index + 1).trim();
  }
  return "";
}

function authorized(req) {
  const token = readCookie(req, "casita_update_session");
  if (!/^[a-f0-9]{64}$/.test(token)) return false;
  try {
    const session = JSON.parse(fs.readFileSync(SESSION_FILE, "utf8"));
    const supplied = crypto.createHash("sha256").update(token).digest("hex");
    return session.expires > Date.now() &&
      session.ip === req.socket.remoteAddress &&
      safeEqualHex(session.tokenHash, supplied);
  } catch { return false; }
}

function readBody(req, limit = 1024) {
  return new Promise((resolve, reject) => {
    let body = "";
    req.setEncoding("utf8");
    req.on("data", chunk => {
      body += chunk;
      if (Buffer.byteLength(body) > limit) {
        reject(new Error("Request too large."));
        req.destroy();
      }
    });
    req.on("end", () => resolve(body));
    req.on("error", reject);
  });
}

function safeEqualHex(a, b) {
  if (!/^[a-f0-9]{64}$/.test(a) || !/^[a-f0-9]{64}$/.test(b)) return false;
  return crypto.timingSafeEqual(Buffer.from(a, "hex"), Buffer.from(b, "hex"));
}

function updateCookie(token) {
  return "casita_update_session=" + token +
    "; Path=/api/update; HttpOnly; SameSite=Strict; Max-Age=31536000";
}

function sendJson(res, status, data) {
  const body = JSON.stringify(data);
  res.writeHead(status, {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store",
    "X-Content-Type-Options": "nosniff",
    "Content-Length": Buffer.byteLength(body),
  });
  res.end(body);
}

async function updateStatus() {
  const [branch, current, remote, dirty] = await Promise.all([
    run("git", ["branch", "--show-current"]),
    run("git", ["rev-parse", "HEAD"]),
    run("git", ["ls-remote", UPDATE_REMOTE, "refs/heads/" + UPDATE_BRANCH]),
    run("git", ["status", "--porcelain", "--untracked-files=all"]),
  ]);
  if (branch !== UPDATE_BRANCH) throw new Error("La instalación no está en la rama main.");
  if (dirty) throw new Error("Hay cambios locales; no se puede ofrecer una actualización segura.");
  const remoteSha = remote.trim().split(/\s+/)[0] || "";
  if (!/^[a-f0-9]{40}$/i.test(remoteSha)) throw new Error("GitHub no devolvió un commit válido.");
  const result = { branch, current: current.slice(0, 7), remote: remoteSha.slice(0, 7), available: false, commits: [] };
  if (current === remoteSha) return result;
  const response = await fetch("https://api.github.com/repos/sosaramosalexis/Casita/compare/" + current + "..." + remoteSha, {
    headers: { "Accept": "application/vnd.github+json", "User-Agent": "Casita-Updater" },
    signal: AbortSignal.timeout(12000)
  });
  if (!response.ok) throw new Error("GitHub no pudo comparar las versiones (" + response.status + ").");
  const comparison = await response.json();
  result.available = Number(comparison.ahead_by) > 0 && Number(comparison.behind_by) === 0;
  result.commits = (comparison.commits || []).slice(0, 12).map(item => ({
    sha: item.sha.slice(0, 7),
    message: String(item.commit.message || "").split("\n")[0].slice(0, 180)
  }));
  return result;
}

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".ico": "image/x-icon",
  ".mp3": "audio/mpeg",
  ".ogg": "audio/ogg",
  ".wav": "audio/wav",
  ".woff2": "font/woff2",
  ".woff": "font/woff",
  ".txt": "text/plain; charset=utf-8",
};

function safeResolve(urlPath) {
  let decoded;
  try {
    decoded = decodeURIComponent(urlPath.split("?")[0]);
  } catch {
    return null;
  }
  if (decoded.endsWith("/")) decoded += "index.html";
  let candidate = null;
  for (const root of ROOTS) {
    const full = path.normalize(path.join(root, decoded));
    if (full === root || full.startsWith(root + path.sep)) {
      candidate = candidate || full;
      try {
        if (fs.statSync(full).isFile()) return full;
      } catch (e) {
        // not in this root; keep looking
      }
    }
  }
  return candidate; // safe but missing -> 404
}

/**
 * Extensionless image lookup: /img/animals/vaca serves vaca.png when present,
 * otherwise falls back to vaca.svg. PNGs are pre-rendered from the crayon SVGs
 * so the TV does not pay the feTurbulence filter cost at runtime.
 */
function resolveImage(urlPath) {
  if (!urlPath.startsWith("/img/") || path.extname(urlPath)) return null;
  const publicRoot = path.join(ROOT, "public");
  const base = path.normalize(path.join(publicRoot, urlPath));
  if (base !== publicRoot && !base.startsWith(publicRoot + path.sep)) return null;
  for (const ext of [".png", ".svg", ".webp"]) {
    try {
      if (fs.statSync(base + ext).isFile()) return base + ext;
    } catch (e) {
      // try the next format
    }
  }
  return null;
}

const server = http.createServer(async (req, res) => {
  const pathname = (req.url || "/").split("?")[0];

  if (pathname === "/api/update/pair" && req.method === "POST") {
    if (!sameOrigin(req)) return sendJson(res, 403, { error: "Origen no autorizado." });
    if (!/^application\/json(?:;|$)/i.test(req.headers["content-type"] || "")) return sendJson(res, 415, { error: "Se requiere JSON." });
    const peer = req.socket.remoteAddress || "unknown";
    const attempts = pairingFailures.get(peer) || { count: 0, until: Date.now() + 15 * 60 * 1000 };
    if (attempts.until < Date.now()) { attempts.count = 0; attempts.until = Date.now() + 15 * 60 * 1000; }
    if (attempts.count >= 5) return sendJson(res, 429, { error: "Demasiados intentos. Espera 15 minutos." });
    try {
      const body = JSON.parse(await readBody(req));
      const code = String(body.code || "").trim().toLowerCase();
      if (!/^[a-f0-9]{12}$/.test(code)) return sendJson(res, 400, { error: "Código inválido." });
      if (fs.existsSync(PAIR_USED_FILE)) return sendJson(res, 409, { error: "El emparejamiento ya fue utilizado." });
      const expected = fs.readFileSync(PAIR_HASH_FILE, "utf8").trim();
      const supplied = crypto.createHash("sha256").update(code).digest("hex");
      if (!safeEqualHex(expected, supplied)) { attempts.count += 1; pairingFailures.set(peer, attempts); return sendJson(res, 403, { error: "Código incorrecto." }); }
      pairingFailures.delete(peer);
      let fd;
      try { fd = fs.openSync(PAIR_USED_FILE, "wx", 0o600); fs.writeSync(fd, new Date().toISOString()); }
      catch (error) { if (error.code === "EEXIST") return sendJson(res, 409, { error: "El código ya fue utilizado." }); throw error; }
      finally { if (fd !== undefined) fs.closeSync(fd); }
      const token = crypto.randomBytes(32).toString("hex");
      const session = { tokenHash: crypto.createHash("sha256").update(token).digest("hex"), expires: Date.now() + UPDATE_SESSION_TTL, ip: req.socket.remoteAddress };
      fs.writeFileSync(SESSION_FILE, JSON.stringify(session), { mode: 0o600 });
      res.writeHead(200, { "Set-Cookie": updateCookie(token), "Cache-Control": "no-store", "Content-Type": "application/json; charset=utf-8" });
      return res.end(JSON.stringify({ success: true, message: "Dispositivo autorizado para administrar actualizaciones." }));
    } catch (error) {
      return sendJson(res, 400, { error: "No se pudo completar el emparejamiento." });
    }
  }

  if (pathname.startsWith("/api/update/")) {
    if (!authorized(req)) return sendJson(res, 401, { error: "Este dispositivo no está autorizado. Empareja primero en Para papá." });
    if (pathname === "/api/update/session" && req.method === "GET") return sendJson(res, 200, { paired: true });
    if (pathname === "/api/update/status" && req.method === "GET") {
      try {
        const status = await updateStatus();
        return sendJson(res, 200, status);
      } catch (error) {
        return sendJson(res, 502, { error: "No se pudo consultar GitHub.", details: error.message });
      }
    }
    if (pathname === "/api/update/apply" && req.method === "POST") {
      if (!sameOrigin(req)) return sendJson(res, 403, { error: "Origen no autorizado." });
      if (updateBusy) return sendJson(res, 409, { error: "Ya hay una actualización en curso." });
      updateBusy = true;
      sendJson(res, 202, { success: true, message: "Instalación manual aceptada." });
      setTimeout(() => {
        execFile("sudo", ["-n", "/usr/bin/systemctl", "start", "casita-updater.service"], { cwd: ROOT, timeout: 180000 }, (error, stdout, stderr) => {
          if (error) console.error("Casita updater failed:", String(stderr || stdout || error.message).trim());
          else console.log("Casita updater completed:", String(stdout || "").trim());
          updateBusy = false;
        });
      }, 300);
      return;
    }
    return sendJson(res, 404, { error: "Ruta de actualización desconocida." });
  }

  if (req.method !== "GET" && req.method !== "HEAD") {
    res.writeHead(405, { Allow: "GET, HEAD" });
    return res.end("Method not allowed");
  }

  if (pathname === "/api/audio-manifest") {
    const dir = path.join(ROOT, "public", "audio", "animal-sounds");
    let files = [];
    try {
      files = fs.readdirSync(dir)
        .filter((name) => /\.(mp3|ogg|wav)$/i.test(name))
        .sort();
    } catch (e) {
      // Folder may not exist yet; an empty list is fine.
    }
    const body = JSON.stringify({ files });
    res.writeHead(200, {
      "Content-Type": "application/json; charset=utf-8",
      "Content-Length": Buffer.byteLength(body),
      "Cache-Control": "no-cache",
      "X-Content-Type-Options": "nosniff",
    });
    if (req.method === "HEAD") return res.end();
    return res.end(body);
  }

  // Friendly TV entry point: http://<host>:8000/tv (instead of /?mode=tv).
  // Keep the URL at /tv (no trailing slash) so relative asset paths resolve
  // from the site root.
  let file;
  if (pathname === "/tv") {
    file = path.join(ROOT, "public", "index.html");
  } else if (pathname === "/tv/") {
    res.writeHead(301, { Location: "/tv" });
    return res.end();
  } else {
    file = resolveImage(pathname) || safeResolve(req.url || "/");
  }
  if (!file) {
    res.writeHead(403);
    return res.end("Forbidden");
  }

  fs.stat(file, (err, stat) => {
    if (err || !stat.isFile()) {
      res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
      return res.end("No encontrado / Not found");
    }

    const ext = path.extname(file).toLowerCase();
    const longLived = [".svg", ".png", ".jpg", ".webp", ".woff2"].includes(ext);
    const audio = [".mp3", ".wav", ".ogg"].includes(ext);
    res.writeHead(200, {
      "Content-Type": MIME[ext] || "application/octet-stream",
      "Content-Length": stat.size,
      // Voice clips are regenerated when a parent records new ones, so never
      // let the TV cache them for long.
      "Cache-Control": audio ? "no-cache" : longLived ? "public, max-age=86400" : "no-cache",
      // The TV browser is old; keep headers boring.
      "X-Content-Type-Options": "nosniff",
    });
    if (req.method === "HEAD") return res.end();
    fs.createReadStream(file).pipe(res);
  });
});

function lanAddresses() {
  const out = [];
  for (const list of Object.values(os.networkInterfaces())) {
    for (const iface of list || []) {
      if (iface.family === "IPv4" && !iface.internal) out.push(iface.address);
    }
  }
  return out;
}

server.listen(PORT, HOST, () => {
  console.log("");
  console.log("  🖍️  Casita is awake");
  console.log("");
  console.log(`     This PC:   http://localhost:${PORT}`);
  for (const ip of lanAddresses()) {
    console.log(`     Network:   http://${ip}:${PORT}`);
    console.log(`     LG TV:     http://${ip}:${PORT}/tv`);
  }
  console.log("");
  console.log("     Ctrl+C to stop.");
  console.log("");
});
