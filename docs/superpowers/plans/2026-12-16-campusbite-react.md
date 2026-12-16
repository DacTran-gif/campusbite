# CampusBite React + TypeScript Rewrite Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Rebuild the CampusBite student-testing site with React + TypeScript + Vite, with identical behaviour and look, auto-published to GitHub Pages.

**Architecture:** A Vite single-page app. `App.tsx` owns all state (order, survey, language, current screen) and browser history. Each screen is a presentational component that gets props and callbacks. The pure logic (`src/lib/logic.ts`) and translations (`src/lib/i18n.ts`) are typed ports of today's `js/logic.js` and `js/i18n.js`. Today's browser tests are the parity contract: they move to `tests/e2e/site.test.mjs` and run against `vite preview` of the production build.

**Tech Stack:**
- React (current stable, 19.x), TypeScript (current stable), Vite 8, `@vitejs/plugin-react`.
- Vitest for unit tests.
- Playwright **1.63.0** (pinned, to match this environment's pre-installed Chromium) driven by `node --test` for the browser tests.
- GitHub Actions to publish to Pages.

**Spec:** `docs/superpowers/specs/2026-12-16-campusbite-react-design.md`. The behaviour being preserved is specified in `docs/superpowers/specs/2026-12-16-campusbite-website-design.md` and pinned by the current `tests/e2e.test.js`.

## Global Constraints

- Students must see no difference: same screens, copy, values, look and behaviour as branch `claude/website-upgrade` at `d3486d1`.
- Vite `base: "/campusbite/"`. The published URL stays `https://dactran-gif.github.io/campusbite/`, and `assets/campusbite-qr.png` is unchanged.
- No new features, no backend, no CSS framework. The stylesheet is today's `<style>` block from `index.html`, moved verbatim to `src/styles.css`.
- Keep every element id and class that `tests/e2e.test.js` uses, and the `screen` + `active` classes on the visible screen. Render only the current screen.
- Keep the test hook: `window.__TEST_SURVEY_CONFIG__`, when present, overrides the survey config.
- The nickname is never sent. All user text is rendered by React (never via `dangerouslySetInnerHTML`).
- Survey answer values are unchanged: `likely` 1–5; `fee` `no|5|10|15+`; `usualPay` payment ids; `frequency` `never|1to2|3to4|daily`. Send timeout stays 8000 ms.
- Playwright devDependency is exactly `"playwright": "1.63.0"`. Never run `playwright install` locally.
- Commits use `git -c user.name="DacTran-gif" -c user.email="DacTran-gif@users.noreply.github.com" commit` with the session's Co-Authored-By/Claude-Session trailer lines.

## Review Focus

1. **Opened at the Pages sub-path** (`/campusbite/` and `/campusbite/index.html`): the app loads with no failed asset requests. Tested in Task 2.
2. **Page reloaded mid-order** (on the menu): reopens on Home with no error. The URL never changes, so there's no 404 on Pages. Tested in Task 2.
3. **Rapid taps on "+"** (5 clicks in one tick): the count reads 5. Stale React state would lose taps. Tested in Task 2.
4. **Back gesture after state changed** (confirm → back): lands on Review with the current order, not a stale copy captured when the listener was registered. Tested in Task 2.
5. **Language switch on the survey with an error showing**: the error and every option label re-render in the new language, and the answers already chosen stay checked. Tested in Task 4.

---

## File Structure

| File | Responsibility |
|---|---|
| `package.json`, `package-lock.json` | deps and scripts: `dev`, `build`, `preview`, `typecheck`, `test:unit`, `test:e2e`, `test` |
| `vite.config.ts` | `base: "/campusbite/"`, React plugin, Vitest `include: ["src/**/*.test.ts"]` |
| `tsconfig.json` | strict mode, `jsx: "react-jsx"`, `noEmit` |
| `index.html` | Vite entry: `<div id="root">`, `<script type="module" src="/src/main.tsx">`, title "CampusBite — Lunch between classes" |
| `src/main.tsx` | mounts `<App/>` in `StrictMode`, imports `styles.css` |
| `src/styles.css` | today's CSS, verbatim |
| `src/lib/logic.ts` (+ `logic.test.ts`) | typed port of `js/logic.js` |
| `src/lib/i18n.ts` (+ `i18n.test.ts`) | typed port of `js/i18n.js` |
| `src/surveyConfig.ts` | typed port of `js/survey-config.js` (the file the group edits) |
| `src/App.tsx` | state, navigation and history, language, sending the survey |
| `src/components/TopBar.tsx`, `src/components/RadioGroup.tsx` | shared UI |
| `src/screens/{Home,About,Menu,Review,Confirm,Survey,Thanks}.tsx` | one per screen |
| `tests/e2e/site.test.mjs` | the browser tests (moved from `tests/e2e.test.js`) against `vite preview` |
| `.github/workflows/deploy.yml` | test → build → publish to Pages |
| removed at the end | `js/`, `tests/e2e.test.js`, `tests/logic.test.js`, `tests/i18n.test.js` |

---

### Task 1: Tooling and typed logic + translations

**Files:**
- Create: `vite.config.ts`, `tsconfig.json`, `src/lib/logic.ts`, `src/lib/logic.test.ts`, `src/lib/i18n.ts`, `src/lib/i18n.test.ts`, `src/surveyConfig.ts`, `.gitignore` (`node_modules`, `dist`)
- Modify: `package.json` (deps and scripts; `"type": "module"`)

**Interfaces — Produces:**
- `logic.ts` exports:
  - Types: `ItemId`, `PaymentId`, `Cart = Partial<Record<ItemId, number>>`, `MenuItem`, `Order = { lang: Lang; classTime: string; cart: Cart; slot: string; payment: PaymentId }`, `SurveyKey = "likely" | "fee" | "usualPay" | "frequency"`, `SurveyAnswers = Partial<Record<SurveyKey | "comment", string>>`, `SurveyFieldKey`, `SurveyConfig = { formAction: string; fields: Record<SurveyFieldKey, string> }`.
  - Constants and functions with the same names and behaviour as `js/logic.js`: `MENU`, `PAYMENTS`, `DEFAULT_CLASS_TIME`, `SLOT_OFFSETS`, `MINUTES_SAVED`, `isValidTime`, `toMin`, `fromMin`, `pickupSlots`, `minutesToSpare`, `cartLines`, `cartTotal`, `cartCount`, `pickupCode`, `buildSubmission(order, survey, config): URLSearchParams | null`.
- `i18n.ts` exports: `Lang = "en" | "zh"`, `LANGS`, `HTML_LANG`, `STRINGS`, `StringKey = keyof typeof en`, `t(lang: Lang, key: StringKey, vars?: Record<string, string | number>): string`. The fallback-to-key path is still tested by casting an unknown key. Strings are copied verbatim from `js/i18n.js`.
- `surveyConfig.ts` exports `SURVEY_CONFIG: SurveyConfig` (empty values, same comments as today).

- [ ] **Step 1: Write the failing tests.**
  - Port `tests/logic.test.js` → `src/lib/logic.test.ts` and `tests/i18n.test.js` → `src/lib/i18n.test.ts`. Use Vitest `test`/`expect` with the same names, fixtures and expected values, so every current assertion is kept.
  - Add `"surveyConfig is empty by default"`: `expect(SURVEY_CONFIG.formAction).toBe("")`, and every field is `""`.
- [ ] **Step 2: Install and set up tooling.**
  - Install `react`, `react-dom`, and as dev deps `vite`, `@vitejs/plugin-react`, `typescript`, `@types/react`, `@types/react-dom`, `vitest`, `playwright@1.63.0`.
  - Add the scripts:
    - `"typecheck": "tsc --noEmit"`
    - `"test:unit": "vitest run"`
    - `"build": "vite build"`
    - `"preview": "vite preview"`
    - `"test:e2e": "vite build && node --test tests/e2e/"`
    - `"test": "npm run typecheck && npm run test:unit && npm run test:e2e"`
  - Run `npx vitest run`. Expected: FAIL, cannot resolve `./logic` / `./i18n`.
- [ ] **Step 3: Implement `src/lib/logic.ts`, `src/lib/i18n.ts`, `src/surveyConfig.ts`.**
- [ ] **Step 4: Verify.** `npx vitest run` → all pass (the 21 ported tests + 1 new). `npx tsc --noEmit` → no errors. The old `node --test tests/*.test.js` still passes, because `js/` is untouched in this task.
- [ ] **Step 5: Commit** `package.json package-lock.json vite.config.ts tsconfig.json .gitignore src/` with message "Set up Vite + TypeScript and port order logic and translations".

---

### Task 2: React app: order flow, navigation and history

**Files:**
- Create: `src/main.tsx`, `src/styles.css`, `src/App.tsx`, `src/components/TopBar.tsx`, `src/components/RadioGroup.tsx`, `src/screens/Home.tsx`, `About.tsx`, `Menu.tsx`, `Review.tsx`, `Confirm.tsx`, `tests/e2e/site.test.mjs`
- Modify: `index.html` (becomes the Vite entry)

**Interfaces:**
- Consumes: Task 1 exports.
- Produces:
  - `ScreenId = "screen-home" | "screen-about" | "screen-menu" | "screen-review" | "screen-confirm" | "screen-survey" | "screen-thanks"`.
  - `App` state `{ lang, nickname, classTime, cart, slot: string | null, payment, code: string | null, survey: SurveyAnswers, editingDetails: boolean }`, with `screen: ScreenId`.
  - `go(screen, { push = true })` renders the screen and calls `history.pushState({ screen }, "")` when `push` is true.
  - The `popstate` handler applies exactly today's rules (`js/app.js` `allowedScreen`):
    1. `thanks` → `home`.
    2. `review`/`confirm`/`survey` with an empty cart → `home`.
    3. `confirm`/`survey` without a code → `review`.
    4. Leaving `thanks` resets the order.
    5. Any target other than `about` clears edit mode.
  - It must read the **current** state (use a ref or a functional update), not a stale closure.
  - On first load: `history.replaceState({ screen: "screen-home" }, "")`.
  - `RadioGroup({ name, idPrefix, options: { value, label }[], checked, onChange })` renders `.radio-row` rows with `id={idPrefix + i}` (payments use `pay-<id>` ids).
  - Each screen focuses its `tabindex={-1}` heading on mount, and only on mount. A language change must not move focus.

- [ ] **Step 1: Move the browser tests.**
  - `git mv tests/e2e.test.js tests/e2e/site.test.mjs` and convert it to ESM imports. It imports `STRINGS` and `t` straight from `../../src/lib/i18n.ts`. Node 22 runs TypeScript with `--experimental-strip-types`, so `test:e2e` becomes `"vite build && node --experimental-strip-types --test tests/e2e/"`, and `i18n.ts` must use only erasable syntax (no enums or namespaces).
  - In `before()`: `const { preview } = await import("vite")`, `server = await preview({ preview: { port: 0 } })`, and `URL = server.resolvedUrls.local[0]` (ends in `/campusbite/`). In `after()`: `server.httpServer.close()`.
  - Add these new tests:

```js
test("loads at the Pages sub-path with no failed requests", async () => {
  // for URL and URL + "index.html": collect response statuses >= 400 and requestfailed → []
  // #screen-home visible
});
test("reload mid-order reopens on Home", async () => {
  // reachMenu → page.reload() → #screen-home.active, no errors
});
test("rapid taps count every tap", async () => {
  // reachMenu → evaluate: click [data-inc="water"] 5 times synchronously → #count-water "5", #menu-cart-total "NT$100"
});
test("back from confirm returns to review with the current order", async () => {
  // reachReview → choose 12:12 → confirm → page.goBack() → #screen-review.active,
  // 12:12 checked, #review-total "NT$115"
});
```

- [ ] **Step 2: Run to verify they fail.** `npm run test:e2e -- --test-name-pattern="happy path|empty class time|nickname markup|edit details|sideways|Pages sub-path|reload|rapid taps|back from confirm|back gesture returns|back gesture from edit"`. Expected: FAIL, no `#btn-start` (the Vite entry has no app yet).
- [ ] **Step 3: Implement** `index.html`, `main.tsx`, `styles.css`, `App.tsx`, `TopBar.tsx` (brand + badge only; the language button comes in Task 3), `RadioGroup.tsx` and the five screens. Keep the same DOM ids, classes, ARIA and copy keys as today's `index.html` and `js/app.js`. The confirm screen keeps `#btn-feedback` (wired in Task 4) and `#btn-restart-confirm`.
- [ ] **Step 4: Verify.** The same command as Step 2 → all listed tests pass. `npm run typecheck` → clean. `npm run test:unit` → pass.
- [ ] **Step 5: Commit** with message "Rebuild order flow in React with history-based back navigation".

---

### Task 3: Language switch

**Files:**
- Modify: `src/components/TopBar.tsx`, `src/App.tsx`

**Interfaces:**
- Consumes: `HTML_LANG`, `t`.
- Produces: `#btn-lang` in the top bar.
  - It flips `lang`, updates `<html lang>` and `document.title` (`t(lang,"app.name") + " — " + t(lang,"home.headline")`) in an effect, and keeps focus on the button.
  - The initial language is `zh` when `navigator.language` starts with `"zh"`.

- [ ] **Step 1: Run the existing language tests to see them fail.** `npm run test:e2e -- --test-name-pattern="language|zh browser|error message follows"`. Expected: FAIL, no `#btn-lang`.
- [ ] **Step 2: Implement.**
- [ ] **Step 3: Verify.** The same command → pass. The Task 2 pattern still passes.
- [ ] **Step 4: Commit** with message "Add EN / 中文 switch to the React app".

---

### Task 4: Survey, sending, thank-you

**Files:**
- Create: `src/screens/Survey.tsx`, `src/screens/Thanks.tsx`
- Modify: `src/App.tsx`, `tests/e2e/site.test.mjs`

**Interfaces:**
- Consumes: `buildSubmission`, `SURVEY_CONFIG`, `PAYMENTS`.
- Produces: `sendSurvey()` in `App`, with the same contract as today:
  1. Validate `likely`, `fee`, `usualPay`, `frequency` in that order. Show `survey.errRequired` on the first missing one only (`#err-<name>`) and focus its first radio.
  2. Guard against a second send while one is running: a ref, not state, so a synchronous double click sends once. Disable `#btn-send` and show `survey.sending`.
  3. Read `window.__TEST_SURVEY_CONFIG__ ?? SURVEY_CONFIG`. If `buildSubmission` returns non-null, `fetch(formAction, { method: "POST", mode: "no-cors", body, signal })` with an 8000 ms `AbortController` timeout, and swallow errors.
  4. Afterwards, go to `screen-thanks` only if the current screen (read from a ref) is still `screen-survey`.
- Errors are stored as keys in state, so they re-translate. `#btn-restart` on Thanks resets the order (keeping `lang`) and goes Home.

- [ ] **Step 1: Write the new failing test** (Review Focus 5):

```js
test("switching language on the survey keeps answers and translates errors", async () => {
  // reachSurvey → check likely 4 → #btn-send → #err-fee shows STRINGS.en["survey.errRequired"]
  // #btn-lang → #err-fee text == STRINGS.zh["survey.errRequired"];
  // label[for="fee-0"] == STRINGS.zh["survey.fee.no"]; likely 4 still checked
});
```

- [ ] **Step 2: Run to verify it fails, with the existing survey tests.** `npm run test:e2e -- --test-name-pattern="survey|network failure|unconfigured|start over|thank-you|sending"`. Expected: FAIL, no `#screen-survey`.
- [ ] **Step 3: Implement** `Survey.tsx`, `Thanks.tsx` and `sendSurvey`.
- [ ] **Step 4: Verify.** `npm run test:e2e` (the whole file) → all pass. `npm run typecheck` → clean.
- [ ] **Step 5: Commit** with message "Add survey and thank-you screens to the React app".

---

### Task 5: Publish workflow, docs, remove the old site

**Files:**
- Create: `.github/workflows/deploy.yml`
- Modify: `README.md`, `docs/SURVEY_SETUP.md`, `tests/e2e/site.test.mjs`
- Delete: `js/`, `tests/logic.test.js`, `tests/i18n.test.js`

**Interfaces:**
- Consumes: the npm scripts from Task 1.

- [ ] **Step 1: Check that nothing still uses the old files.** `grep -rn "js/\(logic\|i18n\|app\|survey-config\)" --include=*.ts --include=*.tsx --include=*.mjs --include=*.html --include=*.json .` (excluding `node_modules`) → no matches.
- [ ] **Step 2: Delete the old files** (`git rm -r js tests/logic.test.js tests/i18n.test.js`). Run `npm test` → typecheck, unit and all browser tests pass.
- [ ] **Step 3: Write `deploy.yml`.**
  - Triggers: `push` to `main` and `workflow_dispatch`.
  - Permissions: `contents: read`, `pages: write`, `id-token: write`. Concurrency group `pages`.
  - Job `build` on `ubuntu-latest`:
    1. `actions/checkout@v4`
    2. `actions/setup-node@v4` with node 22 and npm cache
    3. `npm ci`
    4. `npx playwright install --with-deps chromium`
    5. `npm test`
    6. `actions/configure-pages@v5`
    7. `actions/upload-pages-artifact@v3` with `path: dist`
  - Job `deploy`: `needs: build`, environment `github-pages`, `actions/deploy-pages@v4`.
  - Verify the YAML parses: `python3 -c "import yaml; yaml.safe_load(open('.github/workflows/deploy.yml'))"`. Expected: no output, exit 0.
- [ ] **Step 4: Update the docs.**
  - **README:**
    - new stack line;
    - "Run it on your computer": `npm install`, `npm run dev`, open the printed link;
    - "Edit text": `src/lib/i18n.ts`;
    - "Google Form": `src/surveyConfig.ts`;
    - "Publish": Settings → Pages → Source **GitHub Actions** (replaces "Deploy from a branch"); every push to `main` tests and publishes;
    - tests: `npm test`.
  - **`docs/SURVEY_SETUP.md`:** the file path becomes `src/surveyConfig.ts`, the code sample becomes TypeScript, and add "GitHub publishes the change automatically after the tests pass".
- [ ] **Step 5: Parity check.**
  - Take full-page screenshots of every screen at 390×844 in `en` and `zh` from `vite preview`, using the same flow as the earlier `shots.js`.
  - Compare them side by side with the old site's screenshots. To get the old site, run `git archive d3486d1 index.html js | tar -x -C <scratch dir>`, then open it over `file://`.
  - Expected: no visible differences.
- [ ] **Step 6: Commit** with message "Publish via GitHub Actions; update docs; remove the old plain-JS site".
