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

const ROOT = __dirname;
const ROOTS = [path.join(ROOT, "public"), path.join(ROOT, "content")];
const PORT = Number(process.env.PORT || 8000);
const HOST = process.env.HOST || "0.0.0.0";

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

const server = http.createServer((req, res) => {
  if (req.method !== "GET" && req.method !== "HEAD") {
    res.writeHead(405, { Allow: "GET, HEAD" });
    return res.end("Method not allowed");
  }

  const pathname = (req.url || "/").split("?")[0];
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
