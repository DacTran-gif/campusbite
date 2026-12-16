# CampusBite Student-Testing Website Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Turn the single-file CampusBite demo into a small static website (home → order → survey) in English and 中文 that real students can open from a link, with order choices and survey answers sent to the group's Google Form.

**Architecture:** Keep one `index.html` page (markup + CSS) with screens shown one at a time, as today. Move the inline script into plain browser scripts under `js/`: pure logic (`logic.js`), translations (`i18n.js`), Google Form settings (`survey-config.js`) and DOM wiring (`app.js`). The pure files also export via `module.exports` so Node's built-in test runner can test them. No framework, no build step, no runtime dependencies.

**Tech Stack:** HTML/CSS/vanilla JS (ES2020), `node --test` for unit tests, Playwright (pre-installed in this environment; `require('playwright')`) for browser tests against `file://…/index.html`.

**Spec:** `docs/superpowers/specs/2026-12-16-campusbite-website-design.md`

## Global Constraints

- Static files only; must run from `file://` and from GitHub Pages at `https://dactran-gif.github.io/campusbite/`. No CDN, fonts or third-party scripts.
- Keep the existing look: CSS variables, `.phone` column, cards, focus styles, `prefers-reduced-motion` rules.
- Keep the existing honesty notes: "Prototype — not a live service" badge, "not an official 7-Eleven partnership", "demo only — not charged", the amber "pickup times are illustrative" callout, and the confirmation "This is a demo order…" note.
- Never collect phone, email, real full name or classroom. Nickname is optional and is **never** sent anywhere.
- Every visible string comes from `js/i18n.js` (`en` and `zh`, where `zh` is Traditional Chinese for Taiwan). No hard-coded user-facing text in `app.js` or `index.html` except the brand name "CampusBite".
- Pickup slots = class time − 10, − 7, − 3 minutes. Default class time `12:15`. Minutes saved = fixed estimate `8`, labelled as an estimate.
- "Popular" tag on `milktea` and `riceball`.
- Menu items, prices and the 7 payment methods stay exactly as in today's `index.html`.
- Order choices are sent only together with the survey; leaving before the survey sends nothing.
- With `SURVEY_CONFIG.formAction` empty, nothing is sent, and the survey still ends on the thank-you screen.
- Must work at 360 px wide with no sideways scrolling.

## Review Focus

1. **Class time near midnight** (e.g. `00:05`): slots wrap to `23:55`, `23:58`, `00:02`, and minutes to spare still read 10 / 7 / 3, never negative. Tested in Task 1.
2. **Class time cleared or invalid**: "Continue" shows an error on the class-time field and does not move on. Tested in Task 3.
3. **Language switched mid-order** (on the review screen): every visible string re-renders in the new language, including menu names, slot labels, the minutes message and payment names. Cart, slot and payment choices are kept. Tested in Task 4.
4. **Survey send fails or is not configured** (network error, empty `formAction`, double tap): the thank-you screen always shows, and at most one request is sent. Tested in Task 5.
5. **Nickname containing markup** (`<b>Hi</b>`): shown as plain text, never in the request body. Tested in Tasks 1 and 5.

---

## File Structure

| File | Responsibility |
|---|---|
| `index.html` | Markup for all screens + CSS. Loads the four scripts with `<script src>` at the end of `<body>`, in the order `logic`, `i18n`, `survey-config`, `app`. |
| `js/logic.js` | Data (`MENU`, `PAYMENTS`, constants) and pure functions: time math, cart math, building the form submission. |
| `js/i18n.js` | `STRINGS` table and `t()`. |
| `js/survey-config.js` | `SURVEY_CONFIG`: the Google Form action URL and field IDs. This is the only file the group edits. |
| `js/app.js` | State, screen switching, rendering, event handlers, language switching, sending the survey. |
| `tests/logic.test.js`, `tests/i18n.test.js` | Node unit tests. |
| `tests/e2e.test.js` | Playwright browser tests (node --test). |
| `package.json` | `"test": "node --test tests/"`. No dependencies. |
| `assets/campusbite-qr.png` | QR code for the site URL. |
| `docs/SURVEY_SETUP.md` | How the group creates the Google Form and fills in `survey-config.js`. |
| `README.md` | What the site is, how to run the tests, how to publish. |

Browser/Node sharing pattern for `logic.js`, `i18n.js`, `survey-config.js`: define top-level `const`s, then end with
`if (typeof module !== "undefined") module.exports = { … };`. In the browser, the `const`s are shared through script scope.

---

### Task 1: Pure logic module

**Files:**
- Create: `js/logic.js`, `tests/logic.test.js`, `package.json`

**Interfaces:**
- Produces (all exported):
  - `MENU: {id, emoji, price, popular?: true}[]`: the ids, emoji and prices from today's `index.html`. Names now live in i18n under `item.<id>`.
  - `PAYMENTS: {id}[]`: `linepay, jkopay, easycard, icashpay, applepay, card, cash`. Names live under `pay.<id>`.
  - `DEFAULT_CLASS_TIME = "12:15"`, `SLOT_OFFSETS = [10, 7, 3]`, `MINUTES_SAVED = 8`
  - `isValidTime(s: string): boolean`: true only for `HH:MM`, 00–23 / 00–59
  - `toMin(hhmm: string): number`, `fromMin(min: number): string`: wraps modulo 1440 and zero-pads
  - `pickupSlots(classTime: string): string[]`: length 3, earliest first
  - `minutesToSpare(slot: string, classTime: string): number`: `(toMin(class) − toMin(slot) + 1440) % 1440`
  - `cartLines(cart: Record<id, number>): {id, emoji, price, qty, subtotal}[]`: in menu order, qty > 0 only
  - `cartTotal(cart): number`, `cartCount(cart): number`
  - `pickupCode(rand = Math.random): string`: `"7E-" + 4 digits (1000–9999)`
  - `buildSubmission(order, survey, config): URLSearchParams | null`: see Step 3

- [ ] **Step 1: Write the failing tests** in `tests/logic.test.js` (`node:test` + `node:assert/strict`):

```js
test("pickupSlots matches today's demo for 12:15", () =>
  assert.deepEqual(pickupSlots("12:15"), ["12:05", "12:08", "12:12"]));
test("pickupSlots wraps past midnight", () =>
  assert.deepEqual(pickupSlots("00:05"), ["23:55", "23:58", "00:02"]));
test("minutesToSpare across midnight", () =>
  assert.equal(minutesToSpare("23:55", "00:05"), 10));
test("isValidTime", () => {
  for (const ok of ["00:00", "09:30", "23:59"]) assert.ok(isValidTime(ok));
  for (const bad of ["", "24:00", "9:30", "12:60", "ab:cd"]) assert.ok(!isValidTime(bad));
});
test("cart math", () => {
  const cart = { sandwich: 1, milktea: 2 };
  assert.equal(cartTotal(cart), 115);
  assert.equal(cartCount(cart), 3);
  assert.deepEqual(cartLines(cart).map(l => [l.id, l.subtotal]), [["sandwich", 45], ["milktea", 70]]);
});
test("popular flags", () =>
  assert.deepEqual(MENU.filter(m => m.popular).map(m => m.id).sort(), ["milktea", "riceball"]));
test("pickupCode format", () => assert.match(pickupCode(() => 0.5), /^7E-\d{4}$/));
test("buildSubmission returns null without formAction", () =>
  assert.equal(buildSubmission(ORDER, SURVEY, { formAction: "", fields: FIELDS }), null));
test("buildSubmission maps fields and never includes the nickname", () => {
  const p = buildSubmission({ ...ORDER, nickname: "<b>Mei</b>" }, SURVEY, CONFIG);
  assert.equal(p.get(FIELDS.items), "sandwich x1, milktea x2");
  assert.equal(p.get(FIELDS.total), "115");
  assert.equal(p.get(FIELDS.spare), "7");
  assert.ok(!p.toString().includes("Mei"));
});
```

Fixtures in the test file: `FIELDS` = one fake `entry.N` id per key listed in Step 3. `CONFIG = { formAction: "https://docs.google.com/forms/d/e/X/formResponse", fields: FIELDS }`. `ORDER = { lang: "en", classTime: "12:15", cart: { sandwich: 1, milktea: 2 }, slot: "12:08", payment: "jkopay" }`. `SURVEY = { likely: "4", fee: "10", usualPay: "linepay", frequency: "3-4", comment: "" }`.

- [ ] **Step 2: Run to verify they fail.** Run: `node --test tests/` → FAIL (`Cannot find module '../js/logic.js'`).

- [ ] **Step 3: Implement `js/logic.js`.** Create `package.json` with `{"name":"campusbite","private":true,"scripts":{"test":"node --test tests/"}}`. `buildSubmission` returns `null` when `config.formAction` is empty. Otherwise it sets one param per key of `config.fields`, skipping empty field ids:

| key | value |
|---|---|
| `lang` | `order.lang` |
| `classTime` | `order.classTime` |
| `items` | `"<id> x<qty>"` joined with `", "` |
| `total` | `String(cartTotal(order.cart))` |
| `slot` | `order.slot` |
| `spare` | `String(minutesToSpare(order.slot, order.classTime))` |
| `payment` | `order.payment` |
| `likely`, `fee`, `usualPay`, `frequency`, `comment` | the same-named survey answers |

- [ ] **Step 4: Run to verify they pass.** Run: `node --test tests/` → all pass.

- [ ] **Step 5: Commit.** `git add js/logic.js tests/logic.test.js package.json && git commit -m "Add pure order logic with tests"`

---

### Task 2: Translations

**Files:**
- Create: `js/i18n.js`, `tests/i18n.test.js`

**Interfaces:**
- Consumes: `MENU`, `PAYMENTS` ids (Task 1), for the key-coverage test only.
- Produces: `STRINGS: {en: Record<string,string>, zh: Record<string,string>}`, `LANGS = ["en", "zh"]`, `HTML_LANG = {en: "en", zh: "zh-Hant-TW"}`, `t(lang: string, key: string, vars?: Record<string, string|number>): string`. `t` replaces `{name}` placeholders, falls back to `en` and then to the key itself.

Keys must cover every string currently visible in `index.html` and its script, plus the new screens. At least: `item.<id>` for all 6 items, `pay.<id>` for all 7 methods, `popular`, the home screen (`home.headline` = "Lunch between classes, no line.", problem text, 3 step titles, `home.cta` = "Try ordering"), the about-you screen (`about.*`: nickname label, class-time label, `about.errTime`, continue), menu, review (`review.spare` = "{n} minutes between pickup and your {time} class.", `review.earliest`), confirm (`confirm.saved` = "You skipped the queue: about {n} minutes saved (estimate).", `confirm.feedback` = "Give quick feedback (1 min)"), survey (`survey.*`: 5 questions, their options, the required-answer error, send), thank-you (`thanks.*`, `thanks.restart`) and `lang.toggle` (the label of the button that switches to the other language: "中文" in `en`, "English" in `zh`). The `zh` strings are written in Traditional Chinese by the implementer, and the README asks the group to proofread them.

- [ ] **Step 1: Write the failing tests** in `tests/i18n.test.js`:

```js
test("en and zh have identical key sets", () =>
  assert.deepEqual(Object.keys(STRINGS.zh).sort(), Object.keys(STRINGS.en).sort()));
test("no empty strings", () => {
  for (const l of LANGS) for (const [k, v] of Object.entries(STRINGS[l])) assert.ok(v.trim(), `${l}.${k}`);
});
test("every menu item and payment has a name", () => {
  for (const m of MENU) assert.ok(STRINGS.en["item." + m.id]);
  for (const p of PAYMENTS) assert.ok(STRINGS.en["pay." + p.id]);
});
test("placeholders match between languages", () => {
  const ph = s => (s.match(/\{\w+\}/g) || []).sort().join();
  for (const k of Object.keys(STRINGS.en)) assert.equal(ph(STRINGS.zh[k]), ph(STRINGS.en[k]), k);
});
test("t substitutes and falls back", () => {
  assert.equal(t("en", "review.spare", { n: 7, time: "12:15" }), "7 minutes between pickup and your 12:15 class.");
  assert.equal(t("xx", "home.cta"), "Try ordering");
  assert.equal(t("en", "no.such.key"), "no.such.key");
});
```

- [ ] **Step 2: Run to verify they fail.** `node --test tests/` → i18n tests FAIL (module missing).
- [ ] **Step 3: Implement `js/i18n.js`.**
- [ ] **Step 4: Run to verify they pass.** `node --test tests/` → all pass.
- [ ] **Step 5: Commit.** `git add js/i18n.js tests/i18n.test.js && git commit -m "Add English and Traditional Chinese strings"`

---

### Task 3: Restructured page: home, about you, menu, review, confirm (English)

**Files:**
- Modify: `index.html` (remove the inline `<script>`; new/changed screens; `data-i18n` attributes)
- Create: `js/app.js`, `tests/e2e.test.js`

**Interfaces:**
- Consumes: everything from Tasks 1–2.
- Produces (used by Tasks 4–5):
  - `state = { lang, nickname, classTime, cart, slot, payment, survey }`
  - `showScreen(id: string)`, with screen ids `screen-home`, `screen-about`, `screen-menu`, `screen-review`, `screen-confirm` (plus `screen-survey` and `screen-thanks` in Task 5). Each screen has one heading with `tabindex="-1"` that receives focus, as today.
  - `applyLanguage()`: sets `textContent` of every `[data-i18n]` element and `placeholder` of every `[data-i18n-placeholder]` from `t(state.lang, key)`, then re-renders the current screen's dynamic parts.
  - `renderMenu()`, `renderReview()`, `renderConfirm()`
  - `resetOrder()`: back to defaults except `lang`
  - Element ids the tests use:
    - home: `#btn-start`
    - about you: `#f-nickname`, `#f-class-time`, `#err-class-time`, `#btn-about-submit`
    - menu: `[data-inc=<id>]`, `[data-dec=<id>]`, `#menu-cart-total`, `#btn-review`
    - review: `#review-name`, `.review-line`, `#review-total`, slot radios `input[name="slot"]` (value = `HH:MM`), `#fit-verdict-text`, payment radios `#pay-<id>`, `#btn-edit-details`, `#btn-confirm`
    - confirm: `#confirm-code`, `#confirm-time`, `#confirm-saved`, `#btn-feedback`

Screen changes (copy comes from `t()`):
- **Home (new, first screen):** headline, problem paragraph, 3 numbered steps, "Try ordering" button → `screen-about`, footer micro note.
- **About you (replaces details):** nickname input `#f-nickname` (optional, `maxlength="30"`) and `<input type="time" id="f-class-time" value="12:15" required>` with error `#err-class-time`. The info box now says the demo needs no personal details. If `isValidTime` fails, show the error, set `aria-invalid`, focus the field and stay. "Edit details" from review returns here with a "Save and return" button, as today. If the class time changed, reset `state.slot` to the first new slot.
- **Menu:** names from `item.<id>`; a small `.tag-popular` pill with `t(lang,"popular")` on popular items.
- **Review:** "Name on order" shows the nickname via `textContent`, or the localized "(no nickname)". The slot radios are rendered from `pickupSlots(state.classTime)` (first label gets `review.earliest`). The minutes message uses `minutesToSpare` and `review.spare` with the class time. Payment labels come from `pay.<id>`.
- **Confirm:** existing content (code from `pickupCode()`), plus `confirm.saved` with `MINUTES_SAVED`, plus a `#btn-feedback` button (wired in Task 5; until then it can be hidden).
- All user-entered text goes in via `textContent` only.

- [ ] **Step 1: Write the failing browser tests** in `tests/e2e.test.js`. Use `node:test` with one shared Chromium launched in `before` and a new page per test, opening `"file://" + path.resolve(__dirname, "../index.html")`. Fail the test on any `pageerror` or console error.

```js
test("happy path: home → about → menu → review → confirm", async () => {
  // click #btn-start; fill #f-nickname "Mei"; set #f-class-time "13:00"; submit
  // add 1 sandwich + 2 milktea → #menu-cart-total "NT$115"
  // review: slot labels == ["12:50", "12:53", "12:57"]; choose the 2nd →
  //   #fit-verdict-text == "7 minutes between pickup and your 13:00 class."
  // confirm: #confirm-code matches /^7E-\d{4}$/, #confirm-time "12:53",
  //   #confirm-saved contains "8 minutes"
});
test("empty class time blocks Continue", async () => {
  // clear #f-class-time, submit → #screen-about visible, #err-class-time visible,
  // #f-class-time has aria-invalid="true"
});
test("nickname markup is shown as text", async () => {
  // nickname "<b>Hi</b>" → #review-name textContent === "<b>Hi</b>", no <b> inside it
});
test("edit details with a new class time resets slots", async () => {
  // reach review at 12:15, pick 12:12, Edit details → 14:00 → review shows 13:50 checked
});
test("no sideways scroll at 360px and 1280px", async () => {
  // for viewports 360x780 and 1280x800: for each screen reached,
  // documentElement.scrollWidth <= viewport width
});
```

- [ ] **Step 2: Run to verify they fail.** `node --test tests/` → e2e FAIL (`#btn-start` not found).
- [ ] **Step 3: Implement** the markup changes in `index.html` and `js/app.js` (state fixed to `lang: "en"` for now).
- [ ] **Step 4: Run to verify all pass.** `node --test tests/` → all pass.
- [ ] **Step 5: Commit.** `git add index.html js/app.js tests/e2e.test.js && git commit -m "Add home screen, class-time pickup slots and nickname-only details"`

---

### Task 4: Language switch

**Files:**
- Modify: `index.html` (toggle button in `.topbar`), `js/app.js`, `tests/e2e.test.js`

**Interfaces:**
- Consumes: `applyLanguage()`, `HTML_LANG`, `t()`.
- Produces: `#btn-lang`. Clicking it flips `state.lang` between `en` and `zh`, sets `document.documentElement.lang = HTML_LANG[state.lang]`, calls `applyLanguage()` and keeps focus on the button. The initial language is `zh` if `navigator.language` starts with `"zh"`, else `en`. The badge, footer, info boxes and amber callout are all translated.

- [ ] **Step 1: Write the failing tests** (append to `tests/e2e.test.js`). Use `newPage({ locale: "en-US" })` unless stated otherwise.

```js
test("switching language mid-order keeps choices and re-renders everything", async () => {
  // reach review with sandwich x1, milktea x2, slot 2, payment jkopay; click #btn-lang
  // html lang == "zh-Hant-TW"; #btn-lang text == "English"
  // #review-total still "NT$115"; 2nd slot still checked; #pay-jkopay still checked
  // #fit-verdict-text and every .review-line name equal the zh strings from STRINGS.zh
  // no visible element under .phone contains any STRINGS.en value of 4+ words
  //   (except brand names), i.e. nothing was left untranslated
});
test("zh browser starts in Chinese", async () => {
  // newPage({ locale: "zh-TW" }) → #btn-start text == STRINGS.zh["home.cta"]
});
```

Load `STRINGS` in the test with `require("../js/i18n.js")`.

- [ ] **Step 2: Run to verify they fail.** `node --test tests/` → the 2 new tests FAIL.
- [ ] **Step 3: Implement** the toggle and initial-language detection.
- [ ] **Step 4: Run to verify all pass.** `node --test tests/` → all pass.
- [ ] **Step 5: Commit.** `git add index.html js/app.js tests/e2e.test.js && git commit -m "Add English / 中文 language switch"`

---

### Task 5: Survey, sending to Google Form, thank-you

**Files:**
- Create: `js/survey-config.js`, `docs/SURVEY_SETUP.md`
- Modify: `index.html` (survey + thank-you screens, script tag), `js/app.js`, `tests/e2e.test.js`

**Interfaces:**
- Consumes: `buildSubmission`, `state`, `showScreen`, `resetOrder`.
- Produces:
  - `SURVEY_CONFIG = { formAction: "", fields: { lang:"", classTime:"", items:"", total:"", slot:"", spare:"", payment:"", likely:"", fee:"", usualPay:"", frequency:"", comment:"" } }`, with a header comment pointing to `docs/SURVEY_SETUP.md`.
  - `sendSurvey(): Promise<void>`. It calls `buildSubmission(order, state.survey, SURVEY_CONFIG)`. If the result is non-null, it POSTs with `fetch(formAction, { method: "POST", mode: "no-cors", body })` inside try/catch. It always ends on `showScreen("screen-thanks")`, and it disables `#btn-send` while running so only one request goes out.

Survey screen `#screen-survey`, reached from `#btn-feedback`:
- Q1 `likely`: radios 1–5.
- Q2 `fee`: radios `no`, `5`, `10`, `15+`.
- Q3 `usualPay`: radios, one per `PAYMENTS` id.
- Q4 `frequency`: radios `never`, `1-2`, `3-4`, `daily`.
- Q5 `comment`: optional `<textarea maxlength="500">`.
- Q1–Q4 are required. On send with any missing, show `survey.errRequired` next to the first missing question and focus it.

Thank-you screen `#screen-thanks`: a thank-you message and `#btn-restart` → `resetOrder()` → `screen-home`.

`docs/SURVEY_SETUP.md` (in plain English) covers:
1. Create a Google Form with 12 short-answer questions named like the keys above.
2. Link it to a Sheet.
3. Open "Get pre-filled link", fill dummy values and copy the link.
4. Copy each `entry.NNN` into `fields` and set `formAction` to the form URL ending in `/formResponse`.
5. Test once and check that a row appears in the Sheet.

- [ ] **Step 1: Write the failing tests** (append to `tests/e2e.test.js`). Use `page.route("https://docs.google.com/**", …)` to capture or abort requests, and `page.addInitScript` to set the config before `app.js` runs (`window.__TEST_SURVEY_CONFIG__`, which `app.js` reads in preference to `SURVEY_CONFIG` when present).

```js
test("survey requires Q1–Q4", async () => {
  // reach survey, click #btn-send → still on #screen-survey, error shown for Q1
});
test("configured survey sends one request without the nickname", async () => {
  // test config with formAction + fields; nickname "<b>Mei</b>"; answer all; double-click #btn-send
  // exactly 1 captured request; postData has items "sandwich x1, milktea x2"; no "Mei"
  // #screen-thanks visible
});
test("network failure still thanks the student", async () => {
  // route.abort() → #screen-thanks visible, no pageerror
});
test("unconfigured survey sends nothing and thanks the student", async () => {
  // default empty config → 0 requests to docs.google.com, #screen-thanks visible
});
test("start over returns home with a clean order and same language", async () => {
  // after thanks in zh: #btn-restart → #screen-home, lang still zh, cart empty, class time 12:15
});
```

- [ ] **Step 2: Run to verify they fail.** `node --test tests/` → the 5 new tests FAIL.
- [ ] **Step 3: Implement** the screens, `sendSurvey`, `js/survey-config.js` and `docs/SURVEY_SETUP.md`.
- [ ] **Step 4: Run to verify all pass.** `node --test tests/` → all pass.
- [ ] **Step 5: Commit.** `git add -A index.html js tests docs/SURVEY_SETUP.md && git commit -m "Add feedback survey with Google Form submission"`

---

### Task 6: QR code, README, final check

**Files:**
- Create: `assets/campusbite-qr.png`
- Modify: `README.md`

- [ ] **Step 1: Generate the QR code** for `https://dactran-gif.github.io/campusbite/` as a PNG of at least 600×600 px, dark on white, with a quiet zone. Use any available generator (e.g. Python `qrcode` with Pillow, or `npx qrcode`). The generator is not added to the repo.
- [ ] **Step 2: Verify the QR decodes** to exactly that URL (e.g. `zbarimg` or Python `pyzbar`/`opencv` if available; otherwise open the image and scan it visually). Expected: the URL above.
- [ ] **Step 3: Update `README.md`.** Cover:
  - what the site is (student project, demo only);
  - live URL and QR image;
  - how to switch on GitHub Pages (Settings → Pages → Deploy from branch `main` / root);
  - how to set up the survey (link to `docs/SURVEY_SETUP.md`);
  - how to run the tests (`npm test`, which needs Node 18+ and Playwright for the browser tests);
  - a note asking the group to proofread the Chinese text and survey questions.
- [ ] **Step 4: Full run and screenshots.** Run `node --test tests/` → all pass. Take full-page screenshots of every screen at 390×844 in `en` and `zh` into the scratchpad and review them for overflow, untranslated text and faded (mid-animation) captures.
- [ ] **Step 5: Commit.** `git add assets/campusbite-qr.png README.md && git commit -m "Add QR code and README for publishing and testing"`
