const { chromium } = require("playwright");

const OUT = "/home/asosa/casita/tools/tmp/shots";

async function metrics(page) {
  return page.evaluate(() => {
    const vis = (el) => {
      const r = el.getBoundingClientRect();
      const s = getComputedStyle(el);
      return r.width > 0 && r.height > 0 && s.visibility !== "hidden" && s.display !== "none";
    };
    const btns = Array.from(document.querySelectorAll("button, a, .slot.got")).filter(vis);
    const rect = (el) => { const r = el.getBoundingClientRect(); return [Math.round(r.left), Math.round(r.top), Math.round(r.width), Math.round(r.height)]; };
    const outOfView = Array.from(document.querySelectorAll(".view *")).filter((el) => {
      if (!vis(el)) return false;
      const r = el.getBoundingClientRect();
      return r.right > innerWidth + 2 || r.left < -2 || r.bottom > innerHeight + 2 || r.top < -2;
    }).slice(0, 8).map((el) => ({ tag: el.tagName, cls: (el.className || "").toString().slice(0, 30), r: rect(el) }));
    const clipped = [];
    document.querySelectorAll(".key .es, .key .en, .stage-name, .count-prompt, .album-title, .portal .label, .portal .sub").forEach((el) => {
      if (!el.textContent.trim()) return;
      const range = document.createRange();
      range.selectNodeContents(el);
      const t = range.getBoundingClientRect();
      const box = (el.closest(".key") || el.parentElement).getBoundingClientRect();
      if (el.closest(".key") && (t.width > box.width + 1 || t.left < box.left - 1 || t.right > box.right + 1)) {
        clipped.push({ text: el.textContent.slice(0, 20), textW: Math.round(t.width), boxW: Math.round(box.width) });
      }
    });
    return {
      vw: innerWidth, vh: innerHeight,
      scroll: [document.documentElement.scrollWidth, document.documentElement.scrollHeight],
      tiny: btns.map((b) => ({ cls: (b.className || b.tagName).toString().slice(0, 30), w: Math.round(b.getBoundingClientRect().width), h: Math.round(b.getBoundingClientRect().height) })).filter((b) => b.w < 40 || b.h < 40),
      outOfView,
      clipped,
      portals: document.querySelectorAll(".portal").length,
      keys: document.querySelectorAll(".key").length,
      keyBox: (() => { const k = document.querySelector(".key"); return k ? rect(k) : null; })(),
      keyImg: (() => { const i = document.querySelector(".key img"); return i ? rect(i) : null; })(),
      stageArt: (() => { const i = document.querySelector(".stage-art"); return i ? rect(i) : null; })(),
      stageCopy: (() => { const i = document.querySelector(".stage-copy"); return i ? rect(i) : null; })(),
      title: rect(document.getElementById("viewTitle")),
      topbar: (() => { const t = document.getElementById("topbar"); const r = t.getBoundingClientRect(); return [Math.round(r.width), Math.round(r.height)]; })(),
    };
  });
}

(async () => {
  const browser = await chromium.launch();
  const report = {};
  const sizes = [
    [390, 844, "iphone-portrait"],
    [844, 390, "iphone-landscape"],
    [360, 800, "android-portrait"],
  ];
  for (const [w, h, tag] of sizes) {
    const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1, isMobile: true, hasTouch: true, reducedMotion: "reduce" });
    const page = await ctx.newPage();
    const errs = [];
    page.on("pageerror", (e) => errs.push("PAGEERROR " + e.message));
    page.on("console", (m) => { if (m.type() === "error") errs.push("CONSOLE " + m.text()); });
    await page.goto("http://localhost:8000/", { waitUntil: "networkidle" });
    await page.screenshot({ path: OUT + "/phone-" + tag + "-splash.png" });
    await page.click("#startBtn", { force: true });
    await page.waitForSelector("#shell:not([hidden])", { timeout: 30000 });
    await page.waitForTimeout(700);
    report[tag] = { errors: errs, views: {} };
    for (const hash of ["#/", "#/piano", "#/contar", "#/album", "#/padre"]) {
      await page.evaluate((hh) => { location.hash = hh; }, hash);
      await page.waitForTimeout(hash === "#/padre" ? 450 : 650);
      const name = hash === "#/" ? "home" : hash.slice(2);
      report[tag].views[name] = await metrics(page);
      await page.screenshot({ path: OUT + "/phone-" + tag + "-" + name + ".png" });
    }
    await ctx.close();
  }
  await browser.close();
  console.log(JSON.stringify(report, null, 2));
})();
