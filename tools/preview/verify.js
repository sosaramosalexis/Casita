const { chromium } = require("playwright");
const fs = require("fs");

const OUT = "/home/asosa/casita/tools/tmp/shots";
fs.mkdirSync(OUT, { recursive: true });

async function collect(page) {
  return page.evaluate(() => {
    function clipCheck(sel) {
      const bad = [];
      document.querySelectorAll(sel).forEach((el) => {
        if (!el.textContent.trim()) return;
        const range = document.createRange();
        range.selectNodeContents(el);
        const t = range.getBoundingClientRect();
        if (!t.width) return;
        const box = (el.closest(".key") || el.parentElement).getBoundingClientRect();
        const cs = el.closest(".key") ? getComputedStyle(el.closest(".key")) : null;
        const clippedByBox = cs && (cs.overflow === "hidden" || cs.overflowX === "hidden");
        if (t.width > box.width + 2 || (clippedByBox && (t.left < box.left - 2 || t.right > box.right + 2))) {
          bad.push({ text: el.textContent.trim().slice(0, 30), textW: Math.round(t.width), boxW: Math.round(box.width) });
        }
      });
      return bad;
    }
    const vis = (el) => {
      const r = el.getBoundingClientRect();
      const s = getComputedStyle(el);
      return r.width > 0 && r.height > 0 && s.visibility !== "hidden" && s.display !== "none";
    };
    const btns = Array.from(document.querySelectorAll("button, a, .slot.got")).filter(vis);
    return {
      scroll: [document.documentElement.scrollWidth, document.documentElement.scrollHeight],
      btnCount: btns.length,
      tiny: btns
        .map((b) => ({ cls: (b.className || b.tagName).toString().slice(0, 40), w: Math.round(b.getBoundingClientRect().width), h: Math.round(b.getBoundingClientRect().height) }))
        .filter((b) => b.w < 40 || b.h < 40),
      clipped: clipCheck(".key .es, .key .en, .portal .label, .portal .sub, .stage-name, .stage-en, .count-prompt, .count-sub, .num, .album-title, .album-count, .big-btn"),
      keys: document.querySelectorAll(".key").length,
      portals: document.querySelectorAll(".portal").length,
      got: document.querySelectorAll(".slot.got").length,
      stickers: document.getElementById("stickerCount").textContent,
      title: document.getElementById("viewTitle").textContent,
      subtitle: document.getElementById("viewSub").textContent,
    };
  });
}

(async () => {
  const browser = await chromium.launch();
  const report = { errors: [], audio: { total: 0, bad: [] }, views: {}, asserts: {} };

  const ctx = await browser.newContext({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1, reducedMotion: "reduce" });
  const page = await ctx.newPage();
  page.on("console", (m) => { if (m.type() === "error") report.errors.push("CONSOLE " + m.text()); });
  page.on("pageerror", (e) => report.errors.push("PAGEERROR " + e.message));
  page.on("response", (r) => {
    const u = r.url();
    if (/\.mp3(\?|$)/.test(u)) {
      report.audio.total++;
      if (r.status() !== 200) report.audio.bad.push(r.status() + " " + u);
    } else if (r.status() >= 400) {
      report.errors.push("HTTP " + r.status() + " " + u);
    }
  });

  await page.goto("http://localhost:8000/?mode=pc", { waitUntil: "networkidle" });
  await page.click("#startBtn", { force: true });
  await page.waitForSelector("#shell:not([hidden])", { timeout: 30000 });
  await page.waitForTimeout(600);

  const views = ["#/", "#/piano", "#/contar", "#/isla", "#/album", "#/padre"];
  for (const h of views) {
    await page.evaluate((hh) => { location.hash = hh; }, h);
    await page.waitForTimeout(h === "#/padre" ? 450 : 700);
    const name = h === "#/" ? "home" : h.slice(2);
    report.views[name] = await collect(page);
    await page.screenshot({ path: OUT + "/verify-" + name + ".png" });
  }

  // Dad page should NOT open from a plain click.
  await page.evaluate(() => { location.hash = ""; });
  await page.waitForTimeout(500);
  await page.click(".dad-link", { force: true });
  await page.waitForTimeout(400);
  report.asserts.dadPlainClick = await page.evaluate(() => location.hash);

  // ...but should open after holding.
  const box = await page.locator(".dad-link").boundingBox();
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.down();
  await page.waitForTimeout(1350);
  report.asserts.dadArmedClass = await page.evaluate(() => document.querySelector(".dad-link").classList.contains("arming"));
  await page.mouse.up();
  await page.waitForTimeout(500);
  report.asserts.dadHold = await page.evaluate(() => location.hash);
  await page.evaluate(() => { location.hash = ""; });
  await page.waitForTimeout(400);

  // Hover glow (only when the browser reports a fine pointer).
  report.asserts.finePointer = await page.evaluate(() => matchMedia("(hover: hover) and (pointer: fine)").matches);
  await page.evaluate(() => { location.hash = "#/piano"; });
  await page.waitForTimeout(600);
  const kb = await page.locator('.key[data-i="3"]').boundingBox();
  await page.mouse.move(kb.x + kb.width / 2, kb.y + kb.height / 2);
  await page.waitForTimeout(250);
  report.asserts.hoverHot = await page.evaluate(() => ({
    key: document.querySelector('.key[data-i="3"]').classList.contains("is-hot"),
    core: document.querySelector("#firefly .core").classList.contains("hot"),
  }));

  // Press a key: sticker + stage label.
  await page.click('.key[data-i="1"]', { force: true });
  await page.waitForTimeout(800);
  report.asserts.press = await page.evaluate(() => ({
    stage: document.getElementById("stageName").textContent,
    stickers: document.getElementById("stickerCount").textContent,
    gotKeys: document.querySelectorAll(".key.got").length,
  }));
  await page.screenshot({ path: OUT + "/verify-press.png" });

  // Language ES+EN.
  await page.click('#langSwitch [data-lang="dos"]', { force: true });
  await page.waitForTimeout(700);
  report.asserts.langDos = await page.evaluate(() => ({
    stage: document.getElementById("stageName").textContent,
    keyLabels: Array.from(document.querySelectorAll(".key .es")).slice(0, 2).map((n) => n.textContent),
    active: document.querySelector("#langSwitch .on").textContent,
  }));
  await page.click('#langSwitch [data-lang="es"]', { force: true });
  await page.waitForTimeout(500);

  // Canta mode: must set the stage and not throw while singing.
  await page.click('button[data-mode="canta"]', { force: true });
  await page.waitForTimeout(2600);
  report.asserts.canta = await page.evaluate(() => ({
    stage: document.getElementById("stageName").textContent,
    activeMode: document.querySelector(".mode-row .on").textContent,
  }));
  // Eco mode: plays a sequence, then accepts taps.
  await page.click('button[data-mode="eco"]', { force: true });
  await page.waitForTimeout(2700);
  await page.click('.key[data-i="0"]', { force: true });
  await page.waitForTimeout(600);
  report.asserts.ecoMode = await page.evaluate(() => document.querySelector(".mode-row .on").textContent);

  // Counting.
  await page.evaluate(() => { location.hash = "#/contar"; });
  await page.waitForTimeout(800);
  const countAnimals = page.locator(".count-animal");
  const total = await countAnimals.count();
  for (let i = 0; i < total; i++) {
    await countAnimals.nth(i).click({ force: true });
    await page.waitForTimeout(250);
  }
  await page.waitForTimeout(900);
  report.asserts.counting = await page.evaluate(() => ({
    total: document.querySelectorAll(".count-animal").length,
    counted: document.querySelectorAll(".count-animal.counted").length,
    numsOn: document.querySelectorAll(".num.on").length,
    again: !document.getElementById("again").hidden,
    confetti: document.querySelectorAll(".confetti").length,
  }));
  await page.screenshot({ path: OUT + "/verify-count-done.png" });

  // Album should now show the collected sticker.
  await page.evaluate(() => { location.hash = "#/album"; });
  await page.waitForTimeout(600);
  report.asserts.album = await page.evaluate(() => ({
    got: document.querySelectorAll(".slot.got").length,
    faded: document.querySelectorAll(".slot:not(.got)").length,
  }));

  // 4K pass: layout must not overflow or clip.
  const ctx4 = await browser.newContext({ viewport: { width: 3840, height: 2160 }, deviceScaleFactor: 1, reducedMotion: "reduce" });
  const p4 = await ctx4.newPage();
  p4.on("pageerror", (e) => report.errors.push("4K PAGEERROR " + e.message));
  p4.on("console", (m) => { if (m.type() === "error") report.errors.push("4K CONSOLE " + m.text()); });
  await p4.goto("http://localhost:8000/tv", { waitUntil: "networkidle" });
  await p4.click("#startBtn", { force: true });
  await p4.waitForSelector("#shell:not([hidden])", { timeout: 30000 });
  await p4.waitForTimeout(600);
  report.views4k = {};
  for (const h of ["#/", "#/piano", "#/contar", "#/isla", "#/album"]) {
    await p4.evaluate((hh) => { location.hash = hh; }, h);
    await p4.waitForTimeout(650);
    report.views4k[h] = await collect(p4);
    await p4.screenshot({ path: OUT + "/verify-4k-" + (h === "#/" ? "home" : h.slice(2)) + ".png" });
  }
  await ctx4.close();

  await ctx.close();
  await browser.close();
  console.log(JSON.stringify(report, null, 2));
})();
