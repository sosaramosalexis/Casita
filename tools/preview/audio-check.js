const { chromium } = require("/home/asosa/casita/tools/preview/node_modules/playwright");

(async () => {
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ viewport: { width: 1920, height: 1080 }, reducedMotion: "reduce" });
  const page = await ctx.newPage();
  const errors = [];
  const audio = [];
  page.on("console", (m) => { if (m.type() === "error") errors.push("CONSOLE " + m.text()); });
  page.on("pageerror", (e) => errors.push("PAGEERROR " + e.message));
  page.on("response", (r) => {
    const u = r.url();
    if (/\/audio\/animal-sounds\/.*\.mp3/.test(u)) {
      audio.push({ file: u.split("/").pop(), status: r.status() });
    }
  });

  await page.goto("http://localhost:8000/?mode=pc", { waitUntil: "networkidle" });
  await page.click("#startBtn", { force: true });
  await page.waitForSelector("#shell:not([hidden])", { timeout: 30000 });
  await page.waitForTimeout(3500);

  // Press every key in both piano banks and make sure nothing throws.
  await page.evaluate(() => { location.hash = "#/piano"; });
  await page.waitForTimeout(800);
  const bank1 = await page.locator(".key").count();
  for (let i = 0; i < bank1; i++) {
    await page.click('.key[data-i="' + i + '"]', { force: true });
    await page.waitForTimeout(180);
  }
  const hasBank2 = await page.locator('.bank-btn[data-bank="1"]').count();
  let bank2 = 0;
  if (hasBank2) {
    await page.click('.bank-btn[data-bank="1"]', { force: true });
    await page.waitForTimeout(500);
    bank2 = await page.locator(".key").count();
    for (let i = 0; i < bank2; i++) {
      await page.click('.key[data-i="' + i + '"]', { force: true });
      await page.waitForTimeout(180);
    }
  }
  await page.waitForTimeout(500);

  const manifest = await page.evaluate(() =>
    fetch("api/audio-manifest", { cache: "no-cache" }).then((r) => r.json()).catch(() => ({ files: [] }))
  );
  const expected = (manifest.files || []).filter((f) => /\.mp3$/i.test(f));

  console.log(JSON.stringify({
    bank1,
    bank2,
    audioResponses: audio,
    missing: expected.filter((f) => !audio.some((a) => a.file === f && a.status === 200)),
    errors,
  }, null, 2));

  await browser.close();
})();
