const { chromium } = require("playwright");

const OUT = "/home/asosa/casita/tools/tmp/shots";

async function metrics(page) {
  return page.evaluate(() => {
    const vis = (el) => {
      const r = el.getBoundingClientRect();
      const s = getComputedStyle(el);
      return r.width > 0 && r.height > 0 && s.visibility !== "hidden" && s.display !== "none";
    };
    const buttons = Array.from(document.querySelectorAll("button, a, .slot.got")).filter(vis);
    const small = buttons
      .map((b) => {
        const r = b.getBoundingClientRect();
        return { cls: b.className || b.tagName, w: Math.round(r.width), h: Math.round(r.height) };
      })
      .filter((b) => b.w < 40 || b.h < 40);
    const overflow = buttons
      .map((b) => {
        const r = b.getBoundingClientRect();
        return { cls: b.className, right: Math.round(r.right), bottom: Math.round(r.bottom) };
      })
      .filter((b) => b.right > innerWidth + 2 || b.bottom > innerHeight + 2);
    const fs = (sel) => {
      const el = document.querySelector(sel);
      return el ? Math.round(parseFloat(getComputedStyle(el).fontSize)) : null;
    };
    return {
      vw: innerWidth, vh: innerHeight,
      scroll: [document.documentElement.scrollWidth, document.documentElement.scrollHeight],
      appRect: (() => { const r = document.getElementById("app").getBoundingClientRect(); return [Math.round(r.width), Math.round(r.height)]; })(),
      buttons: buttons.length,
      small,
      overflow,
      fonts: {
        title: fs("#viewTitle"),
        stageName: fs(".stage-name"),
        key: fs(".key .es"),
        portalLabel: fs(".portal .label"),
        countNum: fs(".num"),
      },
      portals: document.querySelectorAll(".portal").length,
      keys: document.querySelectorAll(".key").length,
      slots: document.querySelectorAll(".slot").length,
      gotSlots: document.querySelectorAll(".slot.got").length,
      stickerCount: document.getElementById("stickerCount").textContent,
    };
  });
}

(async () => {
  const browser = await chromium.launch();
  const all = {};

  for (const [w, h, tag] of [[1920, 1080, "1080"], [3840, 2160, "4k"]]) {
    const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1, reducedMotion: "reduce" });
    const page = await ctx.newPage();
    const errors = [];
    page.on("console", (m) => { if (m.type() === "error") errors.push("CONSOLE " + m.text()); });
    page.on("pageerror", (e) => errors.push("PAGEERROR " + e.message));
    page.on("requestfailed", (r) => errors.push("REQFAIL " + r.url()));

    await page.goto("http://localhost:4321/?mode=" + (tag === "4k" ? "tv" : "pc"), { waitUntil: "networkidle" });
    await page.screenshot({ path: OUT + "/" + tag + "-splash.png" });
    await page.click("#startBtn", { force: true });
    await page.waitForSelector("#shell:not([hidden])", { timeout: 25000 });
    await page.waitForTimeout(800);

    all[tag] = { errors };
    for (const hash of ["#/", "#/piano", "#/contar", "#/album", "#/padre"]) {
      await page.evaluate((hh) => { location.hash = hh; }, hash);
      await page.waitForTimeout(hash === "#/padre" ? 500 : 750);
      const name = hash === "#/" ? "home" : hash.slice(2);
      await page.screenshot({ path: OUT + "/" + tag + "-" + name + ".png" });
      all[tag][name] = await metrics(page);
    }

    // Piano interaction: press "vaca" (index 1), check stage + sticker.
    await page.evaluate(() => { location.hash = "#/piano"; });
    await page.waitForTimeout(600);
    await page.click('.key[data-i="1"]', { force: true });
    await page.waitForTimeout(900);
    all[tag].press = await page.evaluate(() => ({
      stage: document.getElementById("stageName").textContent,
      sticker: document.getElementById("stickerCount").textContent,
      keyGot: document.querySelectorAll(".key.got").length,
      stored: JSON.parse(localStorage.getItem("casita.v1")),
    }));
    await page.screenshot({ path: OUT + "/" + tag + "-piano-press.png" });

    // Language switch to ES+EN.
    await page.click('#langSwitch [data-lang="dos"]', { force: true });
    await page.waitForTimeout(700);
    all[tag].langDos = await page.evaluate(() => ({
      stage: document.getElementById("stageName").textContent,
      sub: document.getElementById("stageEn").textContent,
      keyLabels: Array.from(document.querySelectorAll(".key .es")).slice(0, 3).map((n) => n.textContent),
      active: document.querySelector("#langSwitch .on").textContent,
    }));
    await page.screenshot({ path: OUT + "/" + tag + "-piano-dos.png" });

    // Counting: tap every animal, expect the "again" button.
    await page.evaluate(() => { location.hash = "#/contar"; });
    await page.waitForTimeout(800);
    const total = await page.locator(".count-animal").count();
    for (let i = 0; i < total; i++) await page.click('.count-animal:nth-child(' + (i + 1) + ')', { force: true }).catch(() => {});
    await page.waitForTimeout(1300);
    all[tag].counted = await page.evaluate(() => ({
      total: document.querySelectorAll(".count-animal").length,
      counted: document.querySelectorAll(".count-animal.counted").length,
      againVisible: !document.getElementById("again").hidden,
      numsOn: document.querySelectorAll(".num.on").length,
    }));
    await page.screenshot({ path: OUT + "/" + tag + "-count-done.png" });

    await ctx.close();
  }
  await browser.close();
  console.log(JSON.stringify(all, null, 2));
})();
