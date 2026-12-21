# Tunghai Realism Update Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Make the CampusBite demo match real Tunghai life:
- a choice of three real campus 7-Eleven stores, with hours;
- the THU 2026-27 calendar;
- pickup slots at 15/10/5 minutes;
- a 2026-style menu with labels and drinks;
- cashless pay-ahead only.

**Architecture:** Two data files the group edits: `src/stores.ts` and `src/thuCalendar.ts`. A pure module, `src/lib/schedule.ts`, turns a date, time and store into a day type and slot statuses. The screens consume those functions. The order state gains `classDate` and `store`, and the survey submission gains `classDate`, `store` and `dayType`.

**Tech Stack:** React 19 + TypeScript + Vite, Vitest (unit), Playwright 1.63 via `node --test` (browser), axe-core (accessibility test).

**Spec:** `docs/superpowers/specs/2026-12-21-tunghai-realism-design.md`

## Global Constraints

- All copy in English and Traditional Chinese (`src/lib/i18n.ts`). The `zh` object must have every key `en` has.
- Store names are shown in both languages:
  - 7-ELEVEN 管院門市 / Management College Store;
  - 7-ELEVEN 校友會館門市 / Alumni Hall Store;
  - 7-ELEVEN 東儷門市 / Dongli Store.
- Hours (weekday / weekend & holidays), all `verified: false`:
  - mgmt 07:30–21:30 / 08:00–15:00;
  - alumni 07:30–21:00 / 08:30–17:00;
  - dongli 07:00–23:00 / 08:00–23:00.
- `SLOT_OFFSETS = [15, 10, 5]`. The closing-soon window is 30 minutes.
- Pickup payments: `linepay` (default), `icashpay`, `applepay`, `card`, `jkopay`. Survey Q3 keeps all 7 (`PAYMENTS`, unchanged).
- The nickname is never sent. No `dangerouslySetInnerHTML`. No new runtime dependency.
- Keep the existing ids that tests use. `npm test` (typecheck + unit + browser, including the axe test) must stay green.
- Browser tests pin `timezoneId: "Asia/Taipei"` and a fixed clock. The default is Monday 2026-12-21 09:00, a normal class day.
- Commits: `git -c user.name="DacTran-gif" -c user.email="DacTran-gif@users.noreply.github.com" commit`, with the session's Co-Authored-By and Claude-Session trailers.

## Review Focus

1. **The class date or store changes after a slot was chosen** (edit details). The kept slot must be re-checked; a now-closed slot must never be confirmed. Test in Task 3.
2. **Language switch on About/Review.** Store hours, calendar notes and warnings re-render in the new language, and the choices stay. Test in Task 2.
3. **The date field is cleared** (mobile pickers allow an empty value). Continue shows "Choose your class date"; nothing crashes. Test in Task 2.
4. **Back gesture or edit details.** The About draft keeps the date and store as well as the nickname and time. Test in Task 2.
5. **Every slot closed.** Confirm is disabled; the suggested-store button switches store and re-enables a slot. Test in Task 3.

---

### Task 1: Data, schedule logic, new menu and slots

**Files:**
- Create: `src/stores.ts`, `src/thuCalendar.ts`, `src/lib/schedule.ts`, `src/lib/schedule.test.ts`
- Modify: `src/lib/logic.ts`, `src/lib/logic.test.ts`, `src/lib/i18n.ts`, `src/lib/i18n.test.ts`, `src/surveyConfig.ts`, `tests/e2e/site.test.mjs` (only to follow the new menu ids, prices and slot times)

**Interfaces — Produces:**

```ts
// src/stores.ts
export type StoreId = "mgmt" | "alumni" | "dongli";
export interface Hours { open: string; close: string }          // "HH:MM"
export interface Store { id: StoreId; nameZh: string; nameEn: string; weekday: Hours; weekend: Hours; verified: boolean }
export const STORES: Store[];                                     // order: mgmt, alumni, dongli
export function storeById(id: StoreId): Store;

// src/thuCalendar.ts
export type CalendarKind = "holiday" | "noAfternoon" | "exam" | "altLearning" | "vacation";
export interface CalendarEntry { from: string; to?: string; kind: CalendarKind; en: string; zh: string }  // ISO dates, inclusive
export const CALENDAR_FIRST = "2026-08-01";
export const CALENDAR_LAST = "2027-07-31";
export const THU_CALENDAR: CalendarEntry[];                       // every entry in the spec's "THU calendar" section

// src/lib/schedule.ts
export type DayType = "weekday" | "weekend" | "holiday" | "vacation" | "noAfternoon" | "outside";
export interface DayInfo { weekend: boolean; dayType: DayType; entries: CalendarEntry[] }  // entries = all calendar entries covering the date
export type SlotStatus = "open" | "closing-soon" | "closed";
export const CLOSING_SOON_MIN = 30;
export function isValidDate(s: unknown): s is string;            // real YYYY-MM-DD date
export function todayISO(now?: Date): string;                     // device-local date
export function dayInfo(date: string, classTime: string): DayInfo;
export function storeHours(store: Store, date: string): Hours;   // weekend hours on Sat/Sun or a holiday entry
export function slotStatus(store: Store, date: string, slot: string): SlotStatus;

// src/lib/logic.ts (changes)
export type ItemId = "egg" | "chicken" | "pasta" | "doria" | "curry" | "riceball" | "citycafe" | "citytea";
export type Prep = "ready" | "heat" | "drink";
export type Label = "protein" | "veg" | "mild";
export interface MenuItem { id: ItemId; emoji: string; price: number; prep: Prep; labels?: Label[]; popular?: true }
export const ORDER_PAYMENTS: { id: PaymentId }[];                // linepay, icashpay, applepay, card, jkopay
export interface Order { lang: Lang; classDate: string; classTime: string; store: StoreId; cart: Cart; slot: string; payment: PaymentId }
// SurveyFieldKey gains "classDate" | "store" | "dayType"
```

**dayType precedence**, first that applies:
1. `outside` if the date is outside CALENDAR_FIRST..CALENDAR_LAST;
2. `holiday` if a holiday entry covers it;
3. `vacation` if a vacation entry covers it;
4. `noAfternoon` if a noAfternoon entry covers it and `classTime >= "12:00"`;
5. `weekend` if Saturday or Sunday;
6. otherwise `weekday`.

**Slot status:** a slot is `closed` if `slot < open` or `slot >= close`. It is `closing-soon` if `close − slot <= 30` minutes. Otherwise it is `open`.

- [ ] **Step 1: Write failing unit tests**
  - `src/lib/schedule.test.ts`:
    - `dayInfo("2026-12-21","12:15").dayType === "weekday"`;
    - `dayInfo("2026-12-25","12:15").dayType === "holiday"`;
    - `dayInfo("2026-12-26","12:15")` gives `"weekend"`, and its entries include an `exam` entry;
    - `dayInfo("2026-12-24","13:00").dayType === "noAfternoon"`;
    - `dayInfo("2026-12-24","10:00").dayType === "weekday"`;
    - `dayInfo("2027-01-20","12:15").dayType === "vacation"`;
    - `dayInfo("2027-02-05","12:15").dayType === "vacation"` (CNY lies inside winter vacation; the calendar has no separate CNY entry);
    - `dayInfo("2027-08-15","12:15").dayType === "outside"`;
    - `storeHours(storeById("mgmt"),"2026-12-25")` is `{open:"08:00",close:"15:00"}`;
    - `slotStatus(mgmt,"2026-12-21",…)`:
      - `"12:00"` → open;
      - `"21:00"` → closing-soon;
      - `"21:30"` → closed;
      - `"07:29"` → closed;
    - `slotStatus(mgmt,"2026-12-26","14:40")` → closing-soon, and `"15:00"` → closed;
    - `isValidDate`:
      - `"2026-02-30"` → false;
      - `""` → false;
      - `"2026-12-21"` → true;
    - `todayISO(new Date(2026,11,21,23,30)) === "2026-12-21"`;
    - every `STORES` entry has `verified === false`;
    - every `THU_CALENDAR` date lies inside CALENDAR_FIRST..CALENDAR_LAST, and `from <= to`.
  - `src/lib/logic.test.ts`:
    - update the menu and price expectations to the spec table;
    - `pickupSlots("12:15")` deep-equals `["12:00","12:05","12:10"]`;
    - `pickupSlots("00:05")` deep-equals `["23:50","23:55","00:00"]`;
    - `ORDER_PAYMENTS` ids are `["linepay","icashpay","applepay","card","jkopay"]`;
    - `PAYMENTS` still has 7;
    - `buildSubmission` with a full config sends `classDate`, `store` and `dayType` (`"2026-12-21"`, `"dongli"`, `"weekday"`);
    - the nickname is still never present.
  - `src/lib/i18n.test.ts`: zh has every en key (keep the existing test); every `item.<id>`, `label.<label>` and `prep.<prep>` key exists.
- [ ] **Step 2: Run** `npx vitest run`. Expected: FAIL (modules or exports missing).
- [ ] **Step 3: Implement**
  - Implement the files above.
  - In `i18n.ts`, add the item names (spec table), `label.protein|veg|mild`, `prep.heat` ("Heated for you (~2 min)") and `prep.ready` ("Ready to eat"), en and zh.
  - Remove `item.sandwich|hotdog|milktea|coffee|water`.
  - Add `classDate`, `store` and `dayType` to `src/surveyConfig.ts` fields (empty strings with comments).
- [ ] **Step 4: Follow the new data in the browser tests.**
  - In `tests/e2e/site.test.mjs`, replace old item ids, prices, totals and expected slot times with new ones:
    - `sandwich` → `chicken` (69);
    - `milktea` → `citytea` (45);
    - `coffee` → `citycafe`;
    - `water` → `egg`;
    - `riceball` stays.
  - Expected spare minutes become 15/10/5.
  - Behaviour assertions stay as they are.
- [ ] **Step 5: Run** `npx tsc --noEmit && npx vitest run && npm run test:e2e`. Expected: all pass.
- [ ] **Step 6: Commit** "Add Tunghai stores, THU calendar, 2026 menu and 15/10/5 pickup slots".

### Task 2: About screen — class date and pickup store

**Files:**
- Modify: `src/appTypes.ts`, `src/App.tsx`, `src/screens/About.tsx`, `src/lib/i18n.ts`, `src/styles.css`, `tests/e2e/site.test.mjs`

**Interfaces:**
- Consumes: Task 1's `STORES`, `storeHours`, `dayInfo`, `isValidDate`, `todayISO`.
- Produces:
  - `OrderState` gains `classDate: string` (default `todayISO()`) and `store: StoreId | null` (default null).
  - `AboutDraft` gains `date`, `store` and `dateError`/`storeError`.
  - `submitAbout(nickname, classDate, classTime, store)`.
- About element ids:
  - `#f-class-date`, `#err-class-date`, `#class-date-info` (weekday and notes line);
  - store radios `name="store"`, ids `store-mgmt|store-alumni|store-dongli`, wrapper `#store-list`;
  - `#err-store`, `#store-note` (the unverified note);
  - `#day-warning` (amber, present only when there is a warning).

**Test setup:** `open()` gains `{ now = "2026-12-21T09:00:00+08:00" }`. It creates the context with `timezoneId: "Asia/Taipei"` and calls `page.clock.setFixedTime(new Date(now))` before `goto`. `reachMenu` gains `{ store = "dongli", classDate }` and checks `#store-<id>`.

- [ ] **Step 1: Write failing browser tests**
  - **"About shows the three stores with both names and today's hours"**:
    - `#f-class-date` value is `"2026-12-21"`;
    - `label[for=store-mgmt]` contains `"7-ELEVEN 管院門市"`, `"Management College Store"` and `"07:30–21:30"`;
    - the same holds in zh-TW.
  - **"weekend date shows weekend hours and the exam-week note"**: fill `2026-12-26`. mgmt shows `"08:00–15:00"`, and `#class-date-info` contains `"Saturday"` and `"Final exam"`.
  - **"holiday, vacation and no-afternoon dates warn but do not block"**:
    - `2026-12-25` → `#day-warning` contains `"Christmas"`;
    - `2027-01-20` → contains `t(en,"warn.vacation")`;
    - `2026-12-24` with class `13:00` → contains `t(en,"warn.noAfternoon")`;
    - Continue still reaches the menu.
  - **"Continue needs a date and a store"**:
    - clear the date → `#err-class-date.show`, and focus is on `#f-class-date`;
    - fill a date but choose no store → `#err-store.show`.
  - **"language switch keeps date and store and re-translates hours notes"** (Review Focus 2): choose `alumni` and `2026-12-25`, switch to zh. `#store-alumni` is still checked, and `#day-warning` text equals the zh string.
  - **"date and store survive Back and edit details"** (Review Focus 4).
- [ ] **Step 2: Run** `npm run test:e2e -- --test-name-pattern="About shows|weekend date|holiday, vacation|needs a date|keeps date and store|survive Back"`. Expected: FAIL.
- [ ] **Step 3: Implement.**
  - The store radio card label holds the Chinese name, the English line (`.store-en`) and hours (`.store-hours`, en dash, from `storeHours`).
  - `#store-note` shows when any store is unverified.
  - Weekday names come from `Intl.DateTimeFormat(HTML_LANG[lang], { weekday: "long", timeZone: "Asia/Taipei" })` on the noon of that date.
  - Add i18n keys:
    - `about.classDate`, `about.errDate` ("Choose your class date"), `about.store` ("Where do you want to pick up?"), `about.errStore` ("Choose where to pick up"), `about.storeNote` ("Hours from the school's list; not yet checked at the counter.");
    - `warn.holiday` ("No class on this day ({name})"), `warn.noAfternoon` ("No afternoon classes on this day"), `warn.vacation` ("School vacation — store hours may differ; check at the store"), `warn.outside` ("Not in the THU 2026-27 calendar").
  - Keep the about-draft behaviour from earlier (survives Back, reset on start over).
- [ ] **Step 4: Run** `npx tsc --noEmit && npm test`. Expected: all pass, the axe test included.
- [ ] **Step 5: Commit** "Choose class date and pickup store on About, using the THU calendar".

### Task 3: Menu chips and drinks, Review store hours and pay-ahead, Confirm and survey

**Files:**
- Modify:
  - `src/screens/Menu.tsx`, `src/screens/Review.tsx`, `src/screens/Confirm.tsx`, `src/screens/Home.tsx` (copy only);
  - `src/App.tsx`, `src/lib/i18n.ts`, `src/styles.css`;
  - `tests/e2e/site.test.mjs`.

**Interfaces:**
- Consumes: `slotStatus`, `storeHours`, `storeById`, `ORDER_PAYMENTS`, `dayInfo` from Task 1, and `order.classDate`/`order.store` from Task 2.
- `effectiveSlot(order)` returns the chosen slot if it is not `closed`, else the first non-closed slot, else `null`. Review receives `slot: string | null`. `confirmOrder` does nothing when it is `null`.
- Review element ids:
  - `#review-store` (both names);
  - `#review-date`;
  - slot radios unchanged (`slot-0..2`), `disabled` when closed, label `t("review.closed",{time})`;
  - `#closing-soon` (amber);
  - `#all-closed` (red) with `#btn-switch-store`;
  - `#heat-note`;
  - pay radios `pay-<id>` for ORDER_PAYMENTS only;
  - `#pay-ahead-note`.
- Menu ids: food in `#menu-list`, drinks in `#drink-list` under the heading `menu.drinks` ("Add a drink"); chips `.chip-label` and `.chip-prep`.
- Confirm: `#confirm-store` (both names), `#confirm-date`.

- [ ] **Step 1: Write failing browser tests**
  - **"menu shows labels, prep and a drinks group"**:
    - `#drink-list [data-inc=citycafe]` exists;
    - the chicken row contains `t(en,"label.protein")` and `t(en,"prep.ready")`;
    - the pasta row contains `t(en,"prep.heat")`;
    - the curry row contains Vegetarian and Mild.
  - **"review shows the store, 15/10/5 slots and pay-ahead options"**:
    - `#review-store` contains both names;
    - slot values are `12:00,12:05,12:10`;
    - pay radios are exactly the 5 ORDER_PAYMENTS, and `#pay-linepay` is checked;
    - there is no `#pay-cash`;
    - `#pay-ahead-note` is visible.
  - **"closed slots are disabled and the store closing soon is flagged"**: mgmt, 2026-12-26, class `15:10` → slots `14:55` closing-soon (enabled), `15:00` closed (disabled), `15:05` closed (disabled), and `#closing-soon` contains `"15:00"`.
  - **"all slots closed: confirm disabled, switching store fixes it"** (Review Focus 5):
    - mgmt, 2026-12-26, class `18:00` → `#all-closed` visible and `#btn-confirm` disabled;
    - click `#btn-switch-store` → the store becomes dongli, and `#btn-confirm` is enabled.
  - **"changing date after choosing a slot never confirms a closed slot"** (Review Focus 1):
    - dongli, weekday, class `21:10`, choose `slot-2` (21:05);
    - edit details → mgmt, same date;
    - Review checks only non-closed slots and confirm is disabled; the receipt never shows a closed time.
  - **"heated items add the heat note"**: with pasta in the cart, `#heat-note` is visible; with only egg, it is not.
  - **"confirmation shows the store and date; survey sends classDate, store, dayType"**: extend the configured-survey test:
    - the body has `entry.13=2026-12-21`, `entry.14=dongli`, `entry.15=weekday`;
    - `TEST_CONFIG` gains classDate/store/dayType = entry.13/14/15;
    - no nickname.
- [ ] **Step 2: Run** the new tests. Expected: FAIL.
- [ ] **Step 3: Implement.** Copy comes from the spec "Screens" section, for these keys:
  - `review.closed`, `review.closingSoon` ("This store closes at {time} — collect on time."), `review.allClosed` ("{store} is closed at these times on this date."), `review.switchStore` ("Pick up at {store} instead");
  - `review.heatNote` ("The store heats your food before your pickup time."), `review.payAhead` (pay-ahead note), the updated `review.callout`;
  - `menu.drinks`, the updated `menu.info`, the updated `home.problem`;
  - remove `review.store`, `review.storeWhere` and `confirm.where`, and replace them with the store names.
  The "earliest slot" label goes on the first non-closed slot. `#fit-verdict-text` uses the effective slot. The switch-store suggestion is the first store, in STORES order, with any non-closed slot.
- [ ] **Step 4: Run** `npx tsc --noEmit && npm test`. Expected: all pass, the axe test included in en and zh.
- [ ] **Step 5: Commit** "Show store hours, closed slots and pay-ahead on Review; drinks and labels on the menu".

### Task 4: Docs and visual check

**Files:**
- Modify: `README.md`, `docs/SURVEY_SETUP.md`.

- [ ] **Step 1: Update `docs/SURVEY_SETUP.md`.**
  - The table goes to 15 rows; add rows 13 to 15:
    - Class date (`2026-12-21`);
    - Pickup store (`mgmt`, `alumni`, `dongli`);
    - Day type (`weekday`, `weekend`, `holiday`, `vacation`, `noAfternoon`, `outside`).
  - Row 6, minutes to spare, becomes `15`, `10` or `5`.
  - Row 3's example becomes e.g. `chicken x1, citytea x2`.
  - "12 questions" becomes "15 questions"; the config sample adds the three fields.
- [ ] **Step 2: Update the README.**
  - "What students see": the store and date step, 15/10/5, cashless.
  - "For the group: please check":
    - verify store hours at each counter, then set `verified: true` in `src/stores.ts`;
    - update `src/thuCalendar.ts` each school year;
    - menu prices in `src/lib/logic.ts` are illustrative.
  - Files table: add `src/stores.ts`, `src/thuCalendar.ts`, `src/lib/schedule.ts`.
- [ ] **Step 3: Visual check.**
  - Take screenshots of About, Menu, Review (normal, closing-soon, all-closed) and Confirm in en and zh at 390px.
  - Inspect them: no overflow at 360px (the existing sideways-scroll test covers this), the store cards are readable, the warnings are amber or red as specified.
- [ ] **Step 4: Run** `npm test`. Expected: all pass.
- [ ] **Step 5: Commit** "Document store hours, THU calendar and new survey fields".
