const { chromium } = require("playwright");

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1920, height: 1080 }, reducedMotion: "reduce" });
  page.on("console", (m) => console.log("CONSOLE", m.type(), m.text()));
  page.on("pageerror", (e) => console.log("PAGEERROR", e.message));
  page.on("requestfailed", (r) => console.log("REQFAIL", r.url(), r.failure() && r.failure().errorText));
  page.on("response", (r) => { if (r.status() >= 400) console.log("HTTP", r.status(), r.url()); });
  await page.goto("http://localhost:4321/", { waitUntil: "networkidle" });
  await page.click("#startBtn", { force: true });
  await page.waitForTimeout(4000);
  console.log("hash:", await page.evaluate(() => location.hash));
  console.log("shell hidden:", await page.evaluate(() => document.getElementById("shell").hidden));
  console.log("splash present:", await page.evaluate(() => !!document.getElementById("splash")));
  console.log("app innerHTML head:", await page.evaluate(() => document.getElementById("app").innerHTML.slice(0, 400)));
  console.log("portals:", await page.locator(".portal").count());
  console.log("title:", await page.evaluate(() => document.getElementById("viewTitle").textContent));
  await page.screenshot({ path: "/home/asosa/casita/tools/tmp/shots/debug.png" });
  await browser.close();
})();
