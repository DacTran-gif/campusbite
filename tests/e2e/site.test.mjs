// Browser tests (Playwright) against the production build served by `vite preview`.
// Run with: npm run test:e2e   (builds first, then: node --experimental-strip-types --test tests/e2e/*.test.mjs)
import test, { before, after } from "node:test";
import assert from "node:assert/strict";
import { chromium } from "playwright";
import { preview } from "vite";
import { STRINGS, t } from "../../src/lib/i18n.ts";

let SITE;      // e.g. http://localhost:4317/campusbite/
let browser;
let server;

before(async () => {
  server = await preview({ preview: { port: 4317 }, logLevel: "silent" });
  SITE = server.resolvedUrls.local[0];
  browser = await chromium.launch();
});
after(async () => {
  await browser.close();
  await new Promise(resolve => server.httpServer.close(resolve));
});

// Opens the site in a fresh context; any page error or console error fails the test at close().
// allowFailedLoads: ignore the browser's own "Failed to load resource" line for deliberately blocked requests.
// now: the fixed device clock (Taipei time). The default is Monday 2026-12-21 09:00, a normal class day.
async function open({ locale = "en-US", viewport = { width: 390, height: 844 }, init, allowFailedLoads = false, now = "2026-12-21T09:00:00+08:00" } = {}) {
  const context = await browser.newContext({ locale, viewport, timezoneId: "Asia/Taipei" });
  const page = await context.newPage();
  await page.clock.setFixedTime(new Date(now));
  page.setDefaultTimeout(5000);
  const errors = [];
  page.on("pageerror", e => errors.push("pageerror: " + e.message));
  page.on("console", m => {
    if (m.type() !== "error") return;
    if (allowFailedLoads && m.text().startsWith("Failed to load resource")) return;
    errors.push("console: " + m.text());
  });
  if (init) await page.addInitScript(init.fn, init.arg);
  await page.goto(SITE);
  const close = async () => { await context.close(); assert.deepEqual(errors, []); };
  return { page, close, errors };
}

async function reachMenu(page, { nickname = "", classTime = "12:15", store = "dongli", classDate } = {}) {
  await page.click("#btn-start");
  if (nickname) await page.fill("#f-nickname", nickname);
  if (classDate) await page.fill("#f-class-date", classDate);
  await page.fill("#f-class-time", classTime);
  if (store) await page.check(`#store-${store}`);
  await page.click("#btn-about-submit");
  await page.waitForSelector("#screen-menu.active");
}

async function reachReview(page, opts) {
  await reachMenu(page, opts);
  await page.click('[data-inc="chicken"]');
  await page.click('[data-inc="citytea"]');
  await page.click('[data-inc="citytea"]');
  await page.click("#btn-review");
  await page.waitForSelector("#screen-review.active");
}

const slotValues = page => page.$$eval('input[name="slot"]', els => els.map(e => e.value));

// ---------- React rewrite: extra checks (Review Focus 1–4) ----------
test("loads at the Pages sub-path with no failed requests", async () => {
  for (const path of ["", "index.html"]) {
    const { page, close } = await open();
    const bad = [];
    page.on("response", r => { if (r.status() >= 400) bad.push(r.status() + " " + r.url()); });
    page.on("requestfailed", r => bad.push("failed " + r.url()));
    await page.goto(SITE + path);
    await page.waitForSelector("#screen-home.active");
    assert.deepEqual(bad, []);
    await close();
  }
});

test("reload mid-order reopens on Home", async () => {
  const { page, close } = await open();
  await reachMenu(page);
  await page.click('[data-inc="egg"]');
  await page.reload();
  await page.waitForSelector("#screen-home.active");
  await close();
});

test("rapid taps count every tap", async () => {
  const { page, close } = await open();
  await reachMenu(page);
  await page.evaluate(() => { const b = document.querySelector('[data-inc="egg"]'); for (let i = 0; i < 5; i++) b.click(); });
  assert.equal(await page.textContent("#count-egg"), "5");
  assert.equal(await page.textContent("#menu-cart-total"), "NT$125");
  await close();
});

test("back from confirm returns to review with the current order", async () => {
  const { page, close } = await open();
  await reachReview(page);
  await page.check('input[name="slot"][value="12:10"]');
  await page.click("#btn-confirm");
  await page.waitForSelector("#screen-confirm.active");
  await page.goBack();
  await page.waitForSelector("#screen-review.active");
  assert.ok(await page.isChecked('input[name="slot"][value="12:10"]'));
  assert.equal(await page.textContent("#review-total"), "NT$159");
  await close();
});

test("happy path: home → about → menu → review → confirm", async () => {
  const { page, close } = await open();
  assert.ok(await page.isVisible("#screen-home"));
  await reachMenu(page, { nickname: "Mei", classTime: "13:00" });
  await page.click('[data-inc="chicken"]');
  await page.click('[data-inc="citytea"]');
  await page.click('[data-inc="citytea"]');
  assert.equal(await page.textContent("#menu-cart-total"), "NT$159");
  assert.equal(await page.locator(".tag-popular").count(), 2);
  await page.click("#btn-review");
  assert.deepEqual(await slotValues(page), ["12:45", "12:50", "12:55"]);
  await page.check('input[name="slot"][value="12:50"]');
  assert.equal(await page.textContent("#fit-verdict-text"), "10 minutes between pickup and your 13:00 class.");
  assert.equal(await page.textContent("#review-name"), "Mei");
  await page.check("#pay-jkopay");
  await page.click("#btn-confirm");
  await page.waitForSelector("#screen-confirm.active");
  assert.match(await page.textContent("#confirm-code"), /^7E-\d{4}$/);
  assert.equal(await page.textContent("#confirm-time"), "12:50");
  assert.match(await page.textContent("#confirm-saved"), /8 minutes/);
  assert.equal(await page.textContent("#confirm-payment"), "JKOPAY");
  await close();
});

test("empty class time blocks Continue", async () => {
  const { page, close } = await open();
  await page.click("#btn-start");
  await page.fill("#f-class-time", "");
  await page.click("#btn-about-submit");
  assert.ok(await page.isVisible("#screen-about"));
  assert.ok(await page.isVisible("#err-class-time"));
  assert.equal(await page.getAttribute("#f-class-time", "aria-invalid"), "true");
  assert.equal(await page.evaluate(() => document.activeElement.id), "f-class-time");
  await close();
});

test("nickname markup is shown as text", async () => {
  const { page, close } = await open();
  await reachReview(page, { nickname: "<b>Hi</b>" });
  assert.equal(await page.textContent("#review-name"), "<b>Hi</b>");
  assert.equal(await page.locator("#review-name b").count(), 0);
  await close();
});

test("edit details with a new class time resets slots", async () => {
  const { page, close } = await open();
  await reachReview(page);
  await page.check('input[name="slot"][value="12:10"]');
  await page.click("#btn-edit-details");
  await page.fill("#f-class-time", "14:00");
  await page.click("#btn-about-submit");
  await page.waitForSelector("#screen-review.active");
  assert.deepEqual(await slotValues(page), ["13:45", "13:50", "13:55"]);
  assert.ok(await page.isChecked('input[name="slot"][value="13:45"]'));
  assert.equal(await page.textContent("#fit-verdict-text"), "15 minutes between pickup and your 14:00 class.");
  await close();
});

test("no sideways scroll at 360px and 1280px", async () => {
  for (const viewport of [{ width: 360, height: 780 }, { width: 1280, height: 800 }]) {
    const { page, close } = await open({ viewport });
    const check = async where => {
      const w = await page.evaluate(() => document.documentElement.scrollWidth);
      assert.ok(w <= viewport.width, `${where} at ${viewport.width}px: scrollWidth ${w}`);
    };
    await check("home");
    await reachReview(page, { nickname: "A very long nickname here!!" });
    await check("review");
    await page.click("#btn-confirm");
    await page.waitForSelector("#screen-confirm.active");
    await check("confirm");
    await close();
  }
});


// ---------- Task 4: language switch ----------

test("switching language mid-order keeps choices and re-renders everything", async () => {
  const { page, close } = await open();
  await reachReview(page, { nickname: "Mei" });
  await page.check('input[name="slot"][value="12:05"]');
  await page.check("#pay-jkopay");
  await page.click("#btn-lang");
  assert.equal(await page.getAttribute("html", "lang"), "zh-Hant-TW");
  assert.equal(await page.textContent("#btn-lang"), "English");
  assert.equal(await page.evaluate(() => document.activeElement.id), "btn-lang");
  assert.equal(await page.textContent("#review-total"), "NT$159");
  assert.ok(await page.isChecked('input[name="slot"][value="12:05"]'));
  assert.ok(await page.isChecked("#pay-jkopay"));
  assert.equal(await page.textContent("#fit-verdict-text"), t("zh", "review.spare", { n: 10, time: "12:15" }));
  const names = await page.$$eval(".review-line .rl-name", els => els.map(e => e.textContent));
  assert.ok(names[0].includes(STRINGS.zh["item.chicken"]));
  assert.ok(names[1].includes(STRINGS.zh["item.citytea"]));
  assert.equal(await page.textContent('label[for="pay-jkopay"]'), STRINGS.zh["pay.jkopay"]);
  const visible = await page.innerText(".phone");
  for (const [k, en] of Object.entries(STRINGS.en)) {
    if (en === STRINGS.zh[k] || en.split(/\s+/).length < 4) continue;
    assert.ok(!visible.includes(en), `untranslated: ${k}`);
  }
  // and back again
  await page.click("#btn-lang");
  assert.equal(await page.getAttribute("html", "lang"), "en");
  assert.equal(await page.textContent("#fit-verdict-text"), "10 minutes between pickup and your 12:15 class.");
  await close();
});

test("zh browser starts in Chinese", async () => {
  const { page, close } = await open({ locale: "zh-TW" });
  assert.equal(await page.textContent("#btn-start"), STRINGS.zh["home.cta"]);
  assert.equal(await page.getAttribute("html", "lang"), "zh-Hant-TW");
  await close();
});

test("about-screen error message follows the language", async () => {
  const { page, close } = await open();
  await page.click("#btn-start");
  await page.fill("#f-class-time", "");
  await page.click("#btn-about-submit");
  await page.click("#btn-lang");
  assert.equal(await page.textContent("#err-class-time"), STRINGS.zh["about.errTime"]);
  assert.equal(await page.textContent("#btn-about-submit"), STRINGS.zh["about.continue"]);
  await close();
});

// ---------- Task 5: survey ----------
const FORM = "https://docs.google.com/forms/d/e/TEST/formResponse";
const TEST_CONFIG = {
  formAction: FORM,
  fields: {
    lang: "entry.1", classTime: "entry.2", items: "entry.3", total: "entry.4", slot: "entry.5", spare: "entry.6",
    payment: "entry.7", likely: "entry.8", fee: "entry.9", usualPay: "entry.10", frequency: "entry.11", comment: "entry.12",
    classDate: "entry.13", store: "entry.14", dayType: "entry.15",
  },
};
const withConfig = { fn: cfg => { window.__TEST_SURVEY_CONFIG__ = cfg; }, arg: TEST_CONFIG };

async function reachSurvey(page, opts) {
  await reachReview(page, opts);
  await page.click("#btn-confirm");
  await page.click("#btn-feedback");
  await page.waitForSelector("#screen-survey.active");
}

async function answerAll(page) {
  await page.check('input[name="likely"][value="4"]');
  await page.check('input[name="fee"][value="10"]');
  await page.check('input[name="usualPay"][value="linepay"]');
  await page.check('input[name="frequency"][value="3to4"]');
  await page.fill("#f-comment", "Faster please");
}

test("survey requires Q1–Q4", async () => {
  const { page, close } = await open();
  await reachSurvey(page);
  await page.click("#btn-send");
  assert.ok(await page.isVisible("#screen-survey"));
  assert.ok(await page.isVisible("#err-likely"));
  assert.equal(await page.evaluate(() => document.activeElement.name), "likely");
  await page.check('input[name="likely"][value="4"]');
  await page.click("#btn-send");
  assert.ok(await page.isVisible("#err-fee"));
  assert.ok(!(await page.isVisible("#err-likely")));
  await close();
});

test("configured survey sends one request without the nickname", async () => {
  const { page, close } = await open({ init: withConfig });
  const bodies = [];
  await page.route("https://docs.google.com/**", route => { bodies.push(route.request().postData()); route.fulfill({ status: 200, body: "" }); });
  await reachSurvey(page, { nickname: "<b>Mei</b>" });
  await answerAll(page);
  await page.evaluate(() => { const b = document.getElementById("btn-send"); b.click(); b.click(); });
  await page.waitForSelector("#screen-thanks.active");
  await page.waitForTimeout(300);
  assert.equal(bodies.length, 1);
  const p = new URLSearchParams(bodies[0]);
  assert.equal(p.get("entry.3"), "chicken x1, citytea x2");
  assert.equal(p.get("entry.4"), "159");
  assert.equal(p.get("entry.8"), "4");
  assert.equal(p.get("entry.9"), "10");
  assert.equal(p.get("entry.11"), "3to4");
  assert.equal(p.get("entry.12"), "Faster please");
  assert.equal(p.get("entry.13"), "2026-12-21");
  assert.equal(p.get("entry.14"), "dongli");
  assert.equal(p.get("entry.15"), "weekday");
  assert.equal(p.get("entry.7"), "linepay");
  assert.ok(!bodies[0].includes("Mei"));
  await close();
});

test("network failure still thanks the student", async () => {
  const { page, close } = await open({ init: withConfig, allowFailedLoads: true });
  await page.route("https://docs.google.com/**", route => route.abort());
  await reachSurvey(page);
  await answerAll(page);
  await page.click("#btn-send");
  await page.waitForSelector("#screen-thanks.active");
  await close();
});

test("unconfigured survey sends nothing and thanks the student", async () => {
  const { page, close } = await open();
  let requests = 0;
  await page.route("https://docs.google.com/**", route => { requests++; route.abort(); });
  await reachSurvey(page);
  await answerAll(page);
  await page.click("#btn-send");
  await page.waitForSelector("#screen-thanks.active");
  assert.equal(requests, 0);
  await close();
});

test("start over returns home with a clean order and same language", async () => {
  const { page, close } = await open({ locale: "zh-TW" });
  await reachSurvey(page, { nickname: "Mei", classTime: "14:00" });
  await answerAll(page);
  await page.click("#btn-send");
  await page.waitForSelector("#screen-thanks.active");
  await page.click("#btn-restart");
  await page.waitForSelector("#screen-home.active");
  assert.equal(await page.getAttribute("html", "lang"), "zh-Hant-TW");
  await page.click("#btn-start");
  assert.equal(await page.inputValue("#f-class-time"), "12:15");
  assert.equal(await page.inputValue("#f-nickname"), "");
  assert.equal(await page.locator('input[name="store"]:checked').count(), 0);
  await page.check("#store-dongli");
  await page.click("#btn-about-submit");
  assert.equal(await page.textContent("#menu-cart-total"), "NT$0");
  await close();
});

// ---------- Final review fixes ----------
test("phone back gesture returns to the previous screen and keeps the order", async () => {
  const { page, close } = await open();
  await reachReview(page);
  await page.goBack();
  await page.waitForSelector("#screen-menu.active");
  assert.equal(await page.textContent("#menu-cart-total"), "NT$159");
  await page.goBack();
  await page.waitForSelector("#screen-about.active");
  await page.goForward();
  await page.waitForSelector("#screen-menu.active");
  await close();
});

test("back gesture from edit details returns to review and leaves edit mode", async () => {
  const { page, close } = await open();
  await reachReview(page);
  await page.click("#btn-edit-details");
  await page.waitForSelector("#screen-about.active");
  await page.goBack();
  await page.waitForSelector("#screen-review.active");
  await page.goBack();
  await page.waitForSelector("#screen-menu.active");
  await page.goBack();
  await page.waitForSelector("#screen-about.active");
  assert.equal(await page.textContent("#btn-about-submit"), "Continue to menu");
  await close();
});

test("back from thank-you does not reopen the survey", async () => {
  const { page, close } = await open();
  await reachSurvey(page);
  await answerAll(page);
  await page.click("#btn-send");
  await page.waitForSelector("#screen-thanks.active");
  await page.goBack();
  await page.waitForSelector("#screen-home.active");
  await page.click("#btn-start");
  await page.check("#store-dongli");
  await page.click("#btn-about-submit");
  assert.equal(await page.textContent("#menu-cart-total"), "NT$0");
  await close();
});

test("leaving the survey while it is sending does not jump to thank-you later", async () => {
  const { page, close } = await open({ init: withConfig });
  await page.route("https://docs.google.com/**", route => setTimeout(() => route.fulfill({ status: 200, body: "" }).catch(() => {}), 1000));
  await reachSurvey(page);
  await answerAll(page);
  await page.click("#btn-send");
  await page.goBack();
  await page.waitForSelector("#screen-confirm.active");
  await page.waitForTimeout(1500);
  assert.ok(await page.isVisible("#screen-confirm"));
  assert.ok(!(await page.isVisible("#screen-thanks")));
  await close();
});

test("switching language on the survey keeps answers and translates errors", async () => {
  const { page, close } = await open();
  await reachSurvey(page);
  await page.check('input[name="likely"][value="4"]');
  await page.click("#btn-send");
  assert.equal(await page.textContent("#err-fee"), STRINGS.en["survey.errRequired"]);
  await page.click("#btn-lang");
  assert.equal(await page.textContent("#err-fee"), STRINGS.zh["survey.errRequired"]);
  assert.equal(await page.textContent('label[for="fee-0"]'), STRINGS.zh["survey.fee.no"]);
  assert.ok(await page.isChecked('input[name="likely"][value="4"]'));
  await close();
});

test("typed details survive leaving About and coming back", async () => {
  const { page, close } = await open();
  await page.click("#btn-start");
  await page.fill("#f-nickname", "Mei");
  await page.fill("#f-class-time", "14:00");
  await page.click("#screen-about .back-btn");
  await page.click("#btn-start");
  assert.equal(await page.inputValue("#f-nickname"), "Mei");
  assert.equal(await page.inputValue("#f-class-time"), "14:00");
  await close();
});

test("class-time error survives a back and forward gesture", async () => {
  const { page, close } = await open();
  await page.click("#btn-start");
  await page.fill("#f-class-time", "");
  await page.click("#btn-about-submit");
  await page.waitForSelector("#err-class-time.show");
  await page.goBack();
  await page.waitForSelector("#screen-home.active");
  await page.goForward();
  await page.waitForSelector("#screen-about.active");
  assert.equal(await page.inputValue("#f-class-time"), "");
  assert.ok(await page.isVisible("#err-class-time.show"));
  await close();
});

test("logo shows in the top bar and on Home, and the page has icons", async () => {
  const { page, close } = await open();
  for (const sel of [".topbar img.app-logo", "#screen-home img.home-logo"]) {
    const loaded = await page.$eval(sel, img => img.complete && img.naturalWidth > 0);
    assert.ok(loaded, `${sel} did not load`);
  }
  assert.equal(await page.getAttribute(".topbar img.app-logo", "alt"), "");
  for (const rel of ["icon", "apple-touch-icon"]) {
    const href = await page.$eval(`link[rel="${rel}"]`, l => l.href);
    assert.ok(href.includes("/campusbite/"), `${rel} href ${href} is outside the Pages sub-path`);
    const res = await page.request.get(href);
    assert.equal(res.status(), 200, `${rel} ${href}`);
  }
  await close();
});

test("top bar stays on one line with the logo; the name shows where there is room", async () => {
  for (const [width, nameVisible] of [[360, false], [390, false], [430, true], [1280, true]]) {
    const { page, close } = await open({ viewport: { width, height: 800 } });
    const top = s => page.$eval(s, el => Math.round(el.getBoundingClientRect().top));
    assert.equal(await top(".topbar .badge") - await top(".topbar .app-logo") < 20, true, `wrapped at ${width}px`);
    const nameW = await page.$eval(".topbar .appname-text", el => el.getBoundingClientRect().width);
    assert.equal(nameW > 10, nameVisible, `name visible at ${width}px`);
    assert.equal((await page.textContent(".topbar .appname")).trim(), "CampusBite");
    await close();
  }
});

// --- accessibility and bug-fix checks (Dec 2026 review) ---
const AXE_PATH = new URL("../../node_modules/axe-core/axe.min.js", import.meta.url).pathname;

async function axeProblems(page) {
  await page.waitForTimeout(350);   // let the slide-in animation finish so colours are final
  await page.addScriptTag({ path: AXE_PATH });
  return page.evaluate(async () => {
    const r = await window.axe.run(document, {
      runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "best-practice"] },
      rules: { "label-content-name-mismatch": { enabled: true } },   // experimental in axe: spoken name must contain the visible text
    });
    return r.violations
      .filter(v => v.impact === "serious" || v.impact === "critical" || v.id === "landmark-one-main" || v.id === "region")
      .map(v => `${v.id}: ${v.nodes.map(n => n.target.join(" ")).join(", ")}`);
  });
}

test("no serious accessibility problems on any screen, in either language", async () => {
  for (const locale of ["en-US", "zh-TW"]) {
    const { page, close } = await open({ locale });
    const found = {};
    const scan = async name => { const p = await axeProblems(page); if (p.length) found[name] = p; };
    await scan("home");
    await page.click("#btn-start"); await scan("about");
    await page.fill("#f-class-time", ""); await page.click("#btn-about-submit"); await scan("about-error");
    await page.fill("#f-class-time", "12:15"); await page.check("#store-mgmt"); await page.click("#btn-about-submit"); await scan("menu");
    await page.click('[data-inc="citycafe"]'); await page.click("#btn-review"); await scan("review");
    await page.click("#btn-confirm"); await scan("confirm");
    await page.click("#btn-feedback"); await page.click("#btn-send"); await scan("survey-error");
    await answerAll(page); await page.click("#btn-send"); await page.waitForSelector("#screen-thanks.active"); await scan("thanks");
    assert.deepEqual(found, {}, locale);
    await close();
  }
});

test("the page is not one big 'application' region; screens sit in a main landmark", async () => {
  const { page, close } = await open();
  assert.equal(await page.getAttribute(".phone", "role"), null);
  assert.ok(await page.isVisible("main #screen-home.active"));
  assert.ok(await page.isVisible("header.topbar"));
  await close();
});

test("a back gesture redirected to the screen already showing still scrolls up and focuses its heading", async () => {
  const { page, close } = await open({ viewport: { width: 390, height: 500 } });
  await reachReview(page);
  await page.click("#btn-confirm");
  await page.click("#btn-restart-confirm");
  await page.waitForSelector("#screen-home.active");
  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
  assert.ok(await page.evaluate(() => window.scrollY) > 100);
  await page.goBack();                       // confirm, but the order is gone → stays on Home
  await page.waitForFunction(() => window.scrollY === 0);
  assert.ok(await page.isVisible("#screen-home.active"));
  assert.equal(await page.evaluate(() => document.activeElement.id), "home-h");
  await close();
});

test("sending the survey does not change what the student typed in the comment box", async () => {
  const { page, close } = await open({ init: withConfig });
  const bodies = [];
  await page.route("https://docs.google.com/**", route => {
    bodies.push(route.request().postData());
    setTimeout(() => route.fulfill({ status: 200, body: "" }).catch(() => {}), 800);
  });
  await reachSurvey(page);
  await answerAll(page);
  await page.fill("#f-comment", "  great idea  ");
  await page.click("#btn-send");
  await page.waitForSelector("#btn-send:disabled");
  assert.equal(await page.inputValue("#f-comment"), "  great idea  ");
  await page.waitForSelector("#screen-thanks.active");
  assert.equal(new URLSearchParams(bodies[0]).get(TEST_CONFIG.fields.comment), "great idea");
  await close();
});

test("the browser tab shows just the logo and \"CampusBite\", in both languages", async () => {
  for (const locale of ["en-US", "zh-TW"]) {
    const { page, close } = await open({ locale });
    assert.equal(await page.title(), "CampusBite", locale);
    await page.click("#btn-lang");
    assert.equal(await page.title(), "CampusBite", locale + " after switching language");
    await close();
  }
  const html = await (await fetch(SITE)).text();   // what the tab shows before the app starts
  assert.match(html, /<title>CampusBite<\/title>/);
});

// ---------- Tunghai realism: class date and pickup store ----------

test("About shows the three stores with both names and today's hours", async () => {
  for (const locale of ["en-US", "zh-TW"]) {
    const { page, close } = await open({ locale });
    await page.click("#btn-start");
    assert.equal(await page.inputValue("#f-class-date"), "2026-12-21");
    const mgmt = await page.textContent('label[for="store-mgmt"]');
    for (const part of ["7-ELEVEN 管院門市", "Management College Store", "07:30–21:30"]) assert.ok(mgmt.includes(part), `${locale}: ${part}`);
    assert.ok((await page.textContent('label[for="store-alumni"]')).includes("Alumni Hall Store"));
    assert.ok((await page.textContent('label[for="store-dongli"]')).includes("7-ELEVEN 東儷門市"));
    assert.equal(await page.locator('input[name="store"]:checked').count(), 0);
    assert.equal(await page.textContent("#store-note"), t(locale === "en-US" ? "en" : "zh", "about.storeNote"));
    assert.equal(await page.locator("#day-warning").count(), 0);
    await close();
  }
});

test("weekend date shows weekend hours and the exam-week note", async () => {
  const { page, close } = await open();
  await page.click("#btn-start");
  await page.fill("#f-class-date", "2026-12-26");
  assert.ok((await page.textContent('label[for="store-mgmt"]')).includes("08:00–15:00"));
  const info = await page.textContent("#class-date-info");
  assert.ok(info.includes("Saturday"), info);
  assert.ok(info.includes("Final exam"), info);
  await close();
});

test("holiday, vacation and no-afternoon dates warn but do not block", async () => {
  const { page, close } = await open();
  await page.click("#btn-start");
  await page.fill("#f-class-date", "2026-12-25");
  assert.ok((await page.textContent("#day-warning")).includes("Christmas"));
  assert.ok((await page.textContent('label[for="store-mgmt"]')).includes("08:00–15:00"));
  await page.fill("#f-class-date", "2027-01-20");
  assert.ok((await page.textContent("#day-warning")).includes(t("en", "warn.vacation")));
  await page.fill("#f-class-date", "2026-12-24");
  await page.fill("#f-class-time", "13:00");
  assert.ok((await page.textContent("#day-warning")).includes(t("en", "warn.noAfternoon")));
  await page.fill("#f-class-time", "10:00");
  assert.equal(await page.locator("#day-warning").count(), 0);
  await page.fill("#f-class-date", "2027-09-01");
  assert.ok((await page.textContent("#day-warning")).includes(t("en", "warn.outside")));
  await page.check("#store-dongli");
  await page.click("#btn-about-submit");
  await page.waitForSelector("#screen-menu.active");
  await close();
});

test("Continue needs a date and a store", async () => {
  const { page, close } = await open();
  await page.click("#btn-start");
  await page.fill("#f-class-date", "");
  await page.click("#btn-about-submit");
  assert.ok(await page.isVisible("#err-class-date.show"));
  assert.equal(await page.textContent("#err-class-date"), t("en", "about.errDate"));
  assert.equal(await page.getAttribute("#f-class-date", "aria-invalid"), "true");
  assert.equal(await page.evaluate(() => document.activeElement.id), "f-class-date");
  assert.ok(await page.isVisible("#screen-about"));
  await page.fill("#f-class-date", "2026-12-22");
  assert.ok(!(await page.isVisible("#err-class-date.show")));
  await page.click("#btn-about-submit");
  assert.ok(await page.isVisible("#err-store.show"));
  assert.equal(await page.textContent("#err-store"), t("en", "about.errStore"));
  assert.equal(await page.evaluate(() => document.activeElement.name), "store");
  await page.check("#store-alumni");
  assert.ok(!(await page.isVisible("#err-store.show")));
  await page.click("#btn-about-submit");
  await page.waitForSelector("#screen-menu.active");
  await close();
});

test("language switch keeps date and store and re-translates hours notes", async () => {
  const { page, close } = await open();
  await page.click("#btn-start");
  await page.check("#store-alumni");
  await page.fill("#f-class-date", "2026-12-25");
  await page.click("#btn-lang");
  assert.ok(await page.isChecked("#store-alumni"));
  assert.equal(await page.inputValue("#f-class-date"), "2026-12-25");
  assert.ok((await page.textContent("#day-warning")).includes(t("zh", "warn.holiday", { name: "行憲紀念日／聖誕節" })));
  assert.ok((await page.textContent("#class-date-info")).includes("星期五"));
  assert.equal(await page.textContent("#store-note"), t("zh", "about.storeNote"));
  await close();
});

test("date and store survive Back and edit details", async () => {
  const { page, close } = await open();
  await page.click("#btn-start");
  await page.fill("#f-class-date", "2026-12-23");
  await page.check("#store-mgmt");
  await page.click("#screen-about .back-btn");
  await page.click("#btn-start");
  assert.equal(await page.inputValue("#f-class-date"), "2026-12-23");
  assert.ok(await page.isChecked("#store-mgmt"));
  await page.click("#btn-about-submit");
  await page.click('[data-inc="egg"]');
  await page.click("#btn-review");
  await page.click("#btn-edit-details");
  await page.waitForSelector("#screen-about.active");
  assert.equal(await page.inputValue("#f-class-date"), "2026-12-23");
  assert.ok(await page.isChecked("#store-mgmt"));
  await close();
});

// ---------- Tunghai realism: menu, review, confirm ----------

const rowOf = (page, id) => page.locator(".menu-item", { has: page.locator(`[data-inc="${id}"]`) });

test("menu shows labels, prep and a drinks group", async () => {
  const { page, close } = await open();
  await reachMenu(page);
  assert.equal(await page.locator('#drink-list [data-inc="citycafe"]').count(), 1);
  assert.equal(await page.locator('#drink-list [data-inc="citytea"]').count(), 1);
  assert.equal(await page.locator('#menu-list [data-inc="citycafe"]').count(), 0);
  assert.equal(await page.textContent("#drinks-h"), t("en", "menu.drinks"));
  const chicken = await rowOf(page, "chicken").innerText();
  assert.ok(chicken.includes(t("en", "label.protein")) && chicken.includes(t("en", "prep.ready")), chicken);
  assert.ok((await rowOf(page, "pasta").innerText()).includes(t("en", "prep.heat")));
  const curry = await rowOf(page, "curry").innerText();
  assert.ok(curry.includes("Vegetarian") && curry.includes("Mild"), curry);
  assert.equal(await rowOf(page, "citycafe").locator(".chip-prep").count(), 0);
  await close();
});

test("review shows the store, 15/10/5 slots and pay-ahead options", async () => {
  const { page, close } = await open();
  await reachReview(page);
  const store = await page.textContent("#review-store");
  assert.ok(store.includes("7-ELEVEN 東儷門市") && store.includes("Dongli Store"), store);
  assert.ok((await page.textContent("#review-date")).includes("21 Dec"));
  assert.deepEqual(await slotValues(page), ["12:00", "12:05", "12:10"]);
  assert.ok(await page.isChecked("#slot-0"));
  const pays = await page.$$eval('input[name="payment"]', els => els.map(e => e.value));
  assert.deepEqual(pays, ["linepay", "icashpay", "applepay", "card", "jkopay"]);
  assert.ok(await page.isChecked("#pay-linepay"));
  assert.equal(await page.locator("#pay-cash").count(), 0);
  assert.equal(await page.locator("#pay-easycard").count(), 0);
  assert.equal(await page.textContent("#pay-ahead-note"), t("en", "review.payAhead"));
  assert.equal(await page.locator("#closing-soon").count(), 0);
  assert.equal(await page.locator("#all-closed").count(), 0);
  await close();
});

test("closed slots are disabled and the store closing soon is flagged", async () => {
  const { page, close } = await open();
  await reachMenu(page, { store: "mgmt", classDate: "2026-12-26", classTime: "15:10" });
  await page.click('[data-inc="egg"]');
  await page.click("#btn-review");
  assert.deepEqual(await slotValues(page), ["14:55", "15:00", "15:05"]);
  assert.ok(!(await page.isDisabled("#slot-0")));
  assert.ok(await page.isChecked("#slot-0"));
  assert.ok(await page.isDisabled("#slot-1"));
  assert.ok(await page.isDisabled("#slot-2"));
  assert.equal(await page.textContent('label[for="slot-1"]'), t("en", "review.closed", { time: "15:00" }));
  assert.ok((await page.textContent("#closing-soon")).includes("15:00"));
  assert.ok(!(await page.isDisabled("#btn-confirm")));
  await close();
});

test("all slots closed: confirm disabled, switching store fixes it", async () => {
  const { page, close } = await open();
  await reachMenu(page, { store: "mgmt", classDate: "2026-12-26", classTime: "18:00" });
  await page.click('[data-inc="egg"]');
  await page.click("#btn-review");
  assert.ok((await page.textContent("#all-closed")).includes("7-ELEVEN 管院門市"));
  assert.ok(await page.isDisabled("#btn-confirm"));
  assert.equal(await page.locator('input[name="slot"]:checked').count(), 0);
  assert.equal(await page.textContent("#btn-switch-store"), t("en", "review.switchStore", { store: "7-ELEVEN 東儷門市" }));
  await page.click("#btn-switch-store");
  assert.ok((await page.textContent("#review-store")).includes("Dongli Store"));
  assert.ok(!(await page.isDisabled("#btn-confirm")));
  assert.ok(await page.isChecked("#slot-0"));
  assert.equal(await page.locator("#all-closed").count(), 0);
  await page.click("#btn-confirm");
  await page.waitForSelector("#screen-confirm.active");
  assert.ok((await page.textContent("#confirm-store")).includes("Dongli Store"));
  await close();
});

test("changing the store after choosing a slot never confirms a closed slot", async () => {
  const { page, close } = await open();
  await reachMenu(page, { store: "dongli", classTime: "21:40" });
  await page.click('[data-inc="egg"]');
  await page.click("#btn-review");
  await page.check("#slot-2");   // 21:35, open at Dongli
  await page.click("#btn-edit-details");
  await page.check("#store-mgmt");   // Management College closes 21:30 on weekdays
  await page.click("#btn-about-submit");
  await page.waitForSelector("#screen-review.active");
  assert.ok(await page.isDisabled("#slot-2"));
  assert.ok(!(await page.isChecked("#slot-2")));
  assert.ok(await page.isChecked("#slot-0"));   // 21:25, closing soon but open
  await page.click("#btn-confirm");
  await page.waitForSelector("#screen-confirm.active");
  assert.equal(await page.textContent("#confirm-time"), "21:25");
  // and a store closed for all three slots blocks confirming
  await page.goBack();
  await page.click("#btn-edit-details");
  await page.check("#store-alumni");   // Alumni Hall closes 21:00 on weekdays
  await page.click("#btn-about-submit");
  await page.waitForSelector("#screen-review.active");
  assert.ok(await page.isDisabled("#btn-confirm"));
  await close();
});

test("heated items add the heat note", async () => {
  const { page, close } = await open();
  await reachMenu(page);
  await page.click('[data-inc="egg"]');
  await page.click("#btn-review");
  assert.equal(await page.locator("#heat-note").count(), 0);
  await page.click("#screen-review .back-btn");
  await page.click('[data-inc="pasta"]');
  await page.click("#btn-review");
  assert.equal(await page.textContent("#heat-note"), t("en", "review.heatNote"));
  await close();
});

test("confirmation shows both store names and the class date", async () => {
  const { page, close } = await open({ locale: "zh-TW" });
  await reachReview(page, { store: "alumni", classDate: "2026-12-22" });
  await page.click("#btn-confirm");
  await page.waitForSelector("#screen-confirm.active");
  const store = await page.textContent("#confirm-store");
  assert.ok(store.includes("7-ELEVEN 校友會館門市") && store.includes("Alumni Hall Store"), store);
  assert.ok((await page.textContent("#confirm-date")).includes("12月22日"));
  await close();
});

// ---------- Final review fixes (Tunghai realism) ----------

test("a store switched on Review is kept when going back to About", async () => {
  const { page, close } = await open();
  await reachMenu(page, { store: "mgmt", classDate: "2026-12-26", classTime: "18:00" });
  await page.click('[data-inc="egg"]');
  await page.click("#btn-review");
  await page.click("#btn-switch-store");
  await page.click("#screen-review .back-btn");
  await page.click("#screen-menu .back-btn");
  await page.waitForSelector("#screen-about.active");
  assert.ok(await page.isChecked("#store-dongli"));
  assert.ok(!(await page.isChecked("#store-mgmt")));
  await close();
});

test("after switching store, focus moves to the chosen pickup time", async () => {
  const { page, close } = await open();
  await reachMenu(page, { store: "mgmt", classDate: "2026-12-26", classTime: "18:00" });
  await page.click('[data-inc="egg"]');
  await page.click("#btn-review");
  await page.focus("#btn-switch-store");
  await page.keyboard.press("Enter");
  await page.waitForFunction(() => document.activeElement && document.activeElement.id === "slot-0");
  assert.ok(await page.isChecked("#slot-0"));
  await close();
});

// ---------- UI polish ----------

test("the logo is a round PNG on a transparent background, with a shadow that follows its shape", async () => {
  const { page, close } = await open();
  const img = "#screen-home img.home-logo";
  await page.waitForFunction(sel => document.querySelector(sel)?.complete, img);
  const corners = await page.$eval(img, el => {
    const c = document.createElement("canvas");
    c.width = el.naturalWidth; c.height = el.naturalHeight;
    const g = c.getContext("2d");
    g.drawImage(el, 0, 0);
    const a = (x, y) => g.getImageData(x, y, 1, 1).data[3];
    const w = c.width - 1, h = c.height - 1;
    return { corners: [a(0, 0), a(w, 0), a(0, h), a(w, h)], centre: a(w >> 1, h >> 1) };
  });
  assert.deepEqual(corners.corners, [0, 0, 0, 0]);
  // no leftover background blue anywhere, e.g. inside the letters of "Bite" (the logo itself has no blue)
  const blue = await page.$eval(img, el => {
    const c = document.createElement("canvas");
    c.width = el.naturalWidth; c.height = el.naturalHeight;
    const g = c.getContext("2d");
    g.drawImage(el, 0, 0);
    const d = g.getImageData(0, 0, c.width, c.height).data;
    let n = 0;
    for (let i = 0; i < d.length; i += 4) if (d[i + 3] > 40 && d[i + 2] > d[i] + 30 && d[i + 2] > d[i + 1] + 15) n++;
    return n;
  });
  assert.equal(blue, 0, `${blue} blue pixels left in the logo`);
  assert.equal(corners.centre, 255);
  const style = await page.$eval(img, el => { const s = getComputedStyle(el); return { box: s.boxShadow, filter: s.filter }; });
  assert.equal(style.box, "none");
  assert.match(style.filter, /drop-shadow/);
  await close();
});

test("notes are not slanted in Chinese (CJK has no real italic)", async () => {
  const { page, close } = await open({ locale: "zh-TW" });
  await reachReview(page);
  assert.equal(await page.$eval("#pay-ahead-note", el => getComputedStyle(el).fontStyle), "normal");
  await page.click("#btn-lang");
  assert.equal(await page.$eval("#pay-ahead-note", el => getComputedStyle(el).fontStyle), "italic");
  await close();
});
