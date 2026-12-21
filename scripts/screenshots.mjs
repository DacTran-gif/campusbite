// Retakes the phone screenshots shown at the top of the README (docs/screenshots/*.png).
// Run with: npm run screenshots   (builds the site first)
import { chromium } from "playwright";
import { preview } from "vite";

const OUT = new URL("../docs/screenshots/", import.meta.url).pathname;
const PHONE = { width: 390, height: 844 };
const FRAME_WIDTH = 560;                       // pixels wide, frame included
const FRAMED_CSS_WIDTH = PHONE.width + 2 * 12; // screen + bezel

const server = await preview({ preview: { port: 4320 }, logLevel: "silent" });
const browser = await chromium.launch();
try {
  // 1. The real screens, on a normal class day (Monday 21 Dec 2026, Taipei time).
  const ctx = await browser.newContext({ locale: "en-US", viewport: PHONE, deviceScaleFactor: 2, timezoneId: "Asia/Taipei" });
  const page = await ctx.newPage();
  await page.clock.setFixedTime(new Date("2026-12-21T09:00:00+08:00"));
  await page.goto(server.resolvedUrls.local[0]);
  const shots = {};
  const shot = async (name, scrollTo) => {
    await page.waitForTimeout(800);                                    // let the screen's fade-in finish
    await page.evaluate(sel => {
      const el = sel && document.querySelector(sel);
      window.scrollTo(0, el ? el.getBoundingClientRect().top + window.scrollY - 70 : 0);
    }, scrollTo);
    await page.waitForTimeout(300);
    shots[name] = (await page.screenshot()).toString("base64");
  };
  await shot("1-home");
  await page.click("#btn-start");
  await page.fill("#f-nickname", "Mei");
  await page.check("#store-mgmt");
  await page.click("#btn-about-submit");
  for (const id of ["chicken", "pasta", "citytea"]) await page.click(`[data-inc="${id}"]`);
  await shot("2-menu");
  await page.click("#btn-review");
  await shot("3-review", "#review-store");
  await page.click("#btn-confirm");
  await shot("4-confirm");

  // 2. Each screen in a simple phone frame, on a transparent background.
  const frame = await browser.newContext({ viewport: { width: 500, height: 1000 }, deviceScaleFactor: FRAME_WIDTH / FRAMED_CSS_WIDTH });
  const fp = await frame.newPage();
  for (const [name, b64] of Object.entries(shots)) {
    await fp.setContent(`<body style="margin:0;background:transparent">
      <div id="phone" style="display:inline-block;padding:12px;background:#111827;border-radius:54px">
        <div style="width:${PHONE.width}px;height:${PHONE.height}px;border-radius:42px;overflow:hidden;background:#fff">
          <img src="data:image/png;base64,${b64}" style="width:100%;height:100%;display:block">
        </div></div></body>`);
    await fp.locator("#phone").screenshot({ path: OUT + name + ".png", omitBackground: true });
    console.log("wrote docs/screenshots/" + name + ".png");
  }
} finally {
  await browser.close();
  await new Promise(r => server.httpServer.close(r));
}
