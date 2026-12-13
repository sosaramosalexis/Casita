const { chromium } = require("playwright");
(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: 1920, height: 1080 }, reducedMotion: "reduce" });
  const p = await ctx.newPage();
  await p.goto("http://localhost:4321/?mode=pc", { waitUntil: "networkidle" });
  await p.click("#startBtn", { force: true });
  await p.waitForSelector("#shell:not([hidden])", { timeout: 30000 });
  await p.evaluate(() => { location.hash = "#/piano"; });
  await p.waitForTimeout(700);
  const out = await p.evaluate(() => {
    const k = document.querySelector('.key[data-i="5"]');
    const es = k.querySelector(".es");
    const en = k.querySelector(".en");
    const r = (el) => { const b = el.getBoundingClientRect(); return { x: b.x, y: b.y, w: b.width, h: b.height }; };
    const range = document.createRange();
    range.selectNodeContents(es);
    const rr = range.getBoundingClientRect();
    const cs = getComputedStyle(es);
    return {
      key: r(k), keyClient: [k.clientWidth, k.clientHeight], keyScroll: [k.scrollWidth, k.scrollHeight],
      es: r(es), esScroll: [es.scrollWidth, es.clientWidth], esFont: cs.fontSize, esFamily: cs.fontFamily, esWhite: cs.whiteSpace,
      en: r(en), range: { x: rr.x, y: rr.y, w: rr.width, h: rr.height },
      text: es.textContent,
    };
  });
  console.log(JSON.stringify(out, null, 2));
  await b.close();
})();
