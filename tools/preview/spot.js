const { chromium } = require("playwright");

async function homeMetrics(page) {
  return page.evaluate(() => {
    const out = [];
    document.querySelectorAll(".portal").forEach((p) => {
      const label = p.querySelector(".label");
      const r = label.getBoundingClientRect();
      const b = p.getBoundingClientRect();
      const range = document.createRange();
      range.selectNodeContents(label);
      const t = range.getBoundingClientRect();
      out.push({
        text: label.textContent,
        portalW: Math.round(b.width),
        lines: Math.round(t.height / parseFloat(getComputedStyle(label).lineHeight || "1")),
        fitsH: t.left >= b.left - 2 && t.right <= b.right + 2,
        extendsBelow: Math.round(b.bottom - t.bottom),
      });
    });
    return { titles: [document.getElementById("viewTitle").textContent, document.getElementById("viewSub").textContent], portals: out };
  });
}

(async () => {
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ viewport: { width: 1920, height: 1080 }, reducedMotion: "reduce" });
  const page = await ctx.newPage();
  const errors = [];
  page.on("pageerror", (e) => errors.push("PAGEERROR " + e.message));
  page.on("console", (m) => { if (m.type() === "error") errors.push("CONSOLE " + m.text()); });

  await page.goto("http://localhost:8000/?mode=pc", { waitUntil: "networkidle" });
  await page.click("#startBtn", { force: true });
  await page.waitForSelector("#shell:not([hidden])", { timeout: 30000 });
  await page.waitForTimeout(500);

  // English titles
  await page.click('#langSwitch [data-lang="en"]', { force: true });
  await page.waitForTimeout(500);
  const enTitles = await page.evaluate(() => [document.getElementById("viewTitle").textContent, document.getElementById("viewSub").textContent]);

  // ES+EN home labels
  await page.click('#langSwitch [data-lang="dos"]', { force: true });
  await page.waitForTimeout(600);
  const dosHome = await homeMetrics(page);
  await page.screenshot({ path: "/home/asosa/casita/tools/tmp/shots/spot-home-dos.png" });

  // Press all ten keys -> complete album.
  await page.evaluate(() => { location.hash = "#/piano"; });
  await page.waitForTimeout(700);
  for (let i = 0; i < 10; i++) {
    await page.click('.key[data-i="' + i + '"]', { force: true });
    await page.waitForTimeout(180);
  }
  await page.waitForTimeout(500);
  const stickers = await page.evaluate(() => ({
    topbar: document.getElementById("stickerCount").textContent,
    got: document.querySelectorAll(".key.got").length,
    stored: JSON.parse(localStorage.getItem("casita.v1")).stickers.length,
  }));

  // Album shows all 10, and a collected slot talks.
  await page.evaluate(() => { location.hash = "#/album"; });
  await page.waitForTimeout(700);
  const album = await page.evaluate(() => ({
    got: document.querySelectorAll(".slot.got").length,
    faded: document.querySelectorAll(".slot:not(.got)").length,
    count: document.querySelector(".album-count").textContent,
  }));
  await page.click('.slot.got[data-id="vaca"]', { force: true }).catch(() => {});
  await page.waitForTimeout(500);
  await page.screenshot({ path: "/home/asosa/casita/tools/tmp/shots/spot-album-full.png" });

  // Reload: progress survives.
  await page.reload({ waitUntil: "networkidle" });
  await page.click("#startBtn", { force: true });
  await page.waitForSelector("#shell:not([hidden])", { timeout: 30000 });
  await page.waitForTimeout(500);
  const persisted = await page.evaluate(() => document.getElementById("stickerCount").textContent);

  await ctx.close();

  // 4K dos home.
  const ctx4 = await browser.newContext({ viewport: { width: 3840, height: 2160 }, reducedMotion: "reduce" });
  const p4 = await ctx4.newPage();
  p4.on("pageerror", (e) => errors.push("4K PAGEERROR " + e.message));
  await p4.goto("http://localhost:8000/tv", { waitUntil: "networkidle" });
  await p4.click("#startBtn", { force: true });
  await p4.waitForSelector("#shell:not([hidden])", { timeout: 30000 });
  await p4.click('#langSwitch [data-lang="dos"]', { force: true });
  await p4.waitForTimeout(600);
  const dosHome4k = await homeMetrics(p4);
  await p4.screenshot({ path: "/home/asosa/casita/tools/tmp/shots/spot-home-dos-4k.png" });
  await ctx4.close();

  await browser.close();
  console.log(JSON.stringify({ errors, enTitles, dosHome, dosHome4k, stickers, album, persisted }, null, 2));
})();
