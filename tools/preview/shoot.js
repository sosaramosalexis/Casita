const { chromium } = require("playwright");
const fs = require("fs");

const OUT = "/home/asosa/casita/tools/tmp/shots";
fs.mkdirSync(OUT, { recursive: true });

(async () => {
  const browser = await chromium.launch();
  for (const [w, h, tag] of [[1920, 1080, "1080"], [3840, 2160, "4k"]]) {
    const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1, reducedMotion: "reduce" });
    const page = await ctx.newPage();
    const errors = [];
    page.on("console", (m) => { if (m.type() === "error") errors.push("CONSOLE: " + m.text()); });
    page.on("pageerror", (e) => errors.push("PAGEERROR: " + e.message));

    await page.goto("http://localhost:4321/", { waitUntil: "networkidle" });
    await page.screenshot({ path: OUT + "/" + tag + "-splash.png" });

    await page.click("#startBtn", { force: true });
    await page.waitForSelector("#shell:not([hidden])", { timeout: 20000 });
    await page.waitForTimeout(900);
    await page.screenshot({ path: OUT + "/" + tag + "-home.png" });

    await page.click('.portal[data-go="#/piano"]');
    await page.waitForTimeout(800);
    await page.screenshot({ path: OUT + "/" + tag + "-piano.png" });

    await page.click('.key[data-i="1"]');
    await page.waitForTimeout(700);
    await page.screenshot({ path: OUT + "/" + tag + "-piano-press.png" });

    await page.evaluate(() => { location.hash = "#/contar"; });
    await page.waitForTimeout(1000);
    await page.screenshot({ path: OUT + "/" + tag + "-count.png" });

    await page.click(".count-animal");
    await page.waitForTimeout(600);
    await page.screenshot({ path: OUT + "/" + tag + "-count-tap.png" });

    await page.evaluate(() => { location.hash = "#/album"; });
    await page.waitForTimeout(600);
    await page.screenshot({ path: OUT + "/" + tag + "-album.png" });

    await page.evaluate(() => { location.hash = "#/padre"; });
    await page.waitForTimeout(500);
    await page.screenshot({ path: OUT + "/" + tag + "-padre.png" });

    console.log(tag, errors.length ? errors : "no console errors");
    await ctx.close();
  }
  await browser.close();
})();
