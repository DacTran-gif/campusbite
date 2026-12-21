# CampusBite: Tunghai realism update — design

Date: 2026-12-21. Status: approved in conversation (store layout with English names approved; "implement it").

## Why

Students testing the demo should recognise their own campus. Today the site talks about "the campus 7-Eleven", a pickup 3 minutes before class, a generic sample menu and a cash option. GMBA classes are often in the evening or at weekends, when some campus stores are closed or close early. That makes the concept feel unreal. The site should reflect real Tunghai stores, the real THU calendar, realistic walking and heating time, a 2026 7-Eleven lunch range, and a payment flow that actually keeps the "no line" promise.

## Goals

1. **Pickup store.** The student picks one of three campus stores. Each shows its hours for the chosen class date, and the site warns when the pickup time is outside or close to closing.
2. **Class date from the THU 2026-27 calendar.** The site knows weekday vs weekend, holidays, no-class days, exam weeks and vacations.
3. **Pickup slots** at 15, 10 and 5 minutes before class (was 10/7/3). Each item says whether it is heated for you or ready to eat.
4. **Menu** of six 2026-style 7-Eleven lunch items plus CITY CAFE / CITY TEA drinks, with diet labels.
5. **Cashless pay-ahead only** in the order flow, with the reason stated.
6. **The survey** records store, class date and day type, so the group can see when and where students would use it.

## Non-goals and anti-goals

- No live data: no real stock, prices, store APIs or opening-hour feeds.
- No real payment.
- No backend.
- **Anti-goal:** presenting unverified hours or prices as fact. Every hour is labelled "not yet checked at the counter" until the group marks it verified. Prices stay "illustrative".
- **Anti-goal:** promising a pickup at a time the store may be closed. Where sources disagree, use the **earlier** closing time.

## Constraints

- Same stack and look: React + TypeScript + Vite, `src/styles.css`, EN/中文, GitHub Pages at `/campusbite/`.
- All copy exists in English and Traditional Chinese.
- No CSS framework, no new runtime dependency.
- The nickname is never sent.
- Accessibility stays clean: the existing axe test must still pass with the new controls.
- Hours and the calendar live in files the group edits without touching app code.

## Data

### Stores (`src/stores.ts`)

The group edits this file. Hours are minutes-of-day open/close per day type. `verified: false` shows the "not checked" note.

| id | Chinese name (as on the sign) | English line | Weekday | Weekend & holidays |
|---|---|---|---|---|
| `mgmt` | 7-ELEVEN 管院門市 | Management College Store | 07:30–21:30 | 08:00–15:00 |
| `alumni` | 7-ELEVEN 校友會館門市 | Alumni Hall Store | 07:30–21:00 | 08:30–17:00 |
| `dongli` | 7-ELEVEN 東儷門市 | Dongli Store | 07:00–23:00 | 08:00–23:00 |

Sources are the THU 113-2 hours table, the Student Affairs pages and the Meal Committee pages, found by web search; the pages themselves were not reachable from the build environment. Where they disagree, the earlier closing time is used:
- 管院: 21:30 vs 22:00 on weekdays.
- 校友會館: 21:00 vs 22:00 on weekdays, 17:00 vs 22:00 at weekends.

The file comments record the alternatives. The English names are ours: 7-Eleven publishes none. 東儷 is transliterated as Dongli.

### THU calendar (`src/thuCalendar.ts`)

Covers 2026-08-01 to 2027-07-31, from the THU 2026-2027 Academic Year Calendar (updated 2026-03-25). Each entry has a date or date range, a kind and EN/中文 labels.

- **Holidays / no class:**
  - 2026: 9-25 Mid-Autumn, 9-28 Teacher's Day, 10-9 adjusted, 10-10 Double Ten, 10-25 Restoration Day, 10-26 adjusted, 10-29 Sports Day, 11-2 THU Anniversary, 11-28 elections, 12-25 Christmas.
  - 2027: 1-1 New Year, 2-28 Peace Memorial, 3-1 adjusted, 4-2 adjusted, 4-4 Children's Day, 4-5 Tomb-Sweeping, 4-6 adjusted, 4-7 Self-Study Day, 4-30 adjusted, 5-1 Labor Day, 5-29 Commencement, 6-9 Dragon Boat.
  - Chinese New Year 2027-02-01 to 02-12 falls inside winter vacation and is reported as vacation.
- **No afternoon class:** 2026-12-24 (classes from 12:00 onward).
- **Exam weeks:**
  - Midterms: 2026-11-03 to 11-09, 2027-04-10 to 04-17.
  - Finals: 2026-12-26 to 12-31, 2027-06-05 to 06-12.
- **Alternative learning weeks:** 2027-01-04 to 01-16 and 2027-06-14 to 06-26. Shown as an info note.
- **Vacation, i.e. no regular classes:**
  - before Fall classes start (2026-08-01 to 09-13);
  - winter (2027-01-18 to 02-21);
  - summer (from 2027-06-28).
- **Outside the covered range:** day type comes from the weekday only, plus the note "Not in the THU 2026-27 calendar".

**Day type for hours:** Saturday, Sunday and holidays use weekend hours. All other days use weekday hours. Stores say vacation and holiday hours follow store notices, so vacations add a "hours may differ — check at the store" warning.

### Menu (`src/lib/logic.ts`)

Prices are illustrative, in the range of 7-Eleven Taiwan 2026.

| id | EN | 中文 | NT$ | prep | labels | popular |
|---|---|---|---|---|---|---|
| `egg` | Golden boiled eggs (2) | 黃金水煮蛋（2入） | 25 | ready | high-protein, vegetarian (egg) | |
| `chicken` | Simple Fit sous-vide chicken breast | Simple Fit 舒肥雞胸 | 69 | ready | high-protein | yes |
| `pasta` | Ohlala baked pasta | Ohlala 焗烤義大利麵 | 99 | heat | | yes |
| `doria` | Ohlala baked rice | Ohlala 焗烤飯 | 99 | heat | | |
| `curry` | Vegetable curry rice | 蔬菜咖哩飯 | 79 | heat | vegetarian, mild | |
| `riceball` | Tuna rice ball | 鮪魚飯糰 | 30 | ready | | |
| `citycafe` | CITY CAFE latte | CITY CAFE 拿鐵 | 55 | drink | | |
| `citytea` | CITY TEA milk tea | CITY TEA 奶茶 | 45 | drink | | |

- **Drinks** sit in their own "Add a drink" group under the food, with the same +/− counters.
- **Prep chips:**
  - "Heated for you (~2 min)" for heat items. Shown on the menu.
  - "Ready to eat" for ready items.
  - Drinks get no chip.
- **Review note:** when the cart has a heated item, Review says "The store heats your food before your pickup time."
- **Label chips:** High-protein, Vegetarian, Mild. Text chips; no colour-only meaning.

### Pickup slots

`SLOT_OFFSETS = [15, 10, 5]`. A slot's status for the chosen store and class date is one of:
- `open`;
- `closing-soon`: the store closes within 30 minutes after the slot;
- `closed`: the slot is before opening or at/after closing.

## Screens

### About you

Field order: nickname (optional), **class date**, class time, **pickup store**.

- **Class date:** `<input type="date">`. It defaults to today on the device, and its hint shows the weekday plus any calendar note. Examples: "Monday · Final exam week", "Friday · Christmas (holiday) — no class".
- **Pickup store:** radio cards, approved layout:

  ```
  ○ 7-ELEVEN 管院門市                    07:30–21:30
    Management College Store
  ```

  - Hours shown are for the chosen date's day type.
  - Under the list, the note "Hours from the school's list; not yet checked at the counter." It shows when any store is `verified: false`.
  - The Chinese name is shown in both languages; the English line is shown in both languages.
- **Validation:**
  - Class time must be valid (as today).
  - Class date must be a valid date (error "Choose your class date").
  - A store must be chosen (error "Choose where to pick up").
  - No store is preselected: the student has to think about where they will be.
- **Warnings** come from the date and do not block:
  - holiday or no class: amber "No class on this day (Christmas)";
  - 2026-12-24 with class at 12:00 or later: "No afternoon classes today";
  - vacation: "School vacation — store hours may differ; check at the store".

### Menu

- Food list with label chips and prep chips, then the "Add a drink" group.
- The info text changes to: illustrative 2026-style prices, not live stock, not an official 7-Eleven partnership.

### Review

- **Pickup block:** store name (both lines) and the date line, e.g. "Mon 28 Dec".
- **Slots:** 15/10/5.
  - Closed slots are disabled, with "closed" in their label.
  - The first non-closed slot is preselected. "earliest slot" now means the earliest open slot.
- **Closing soon:** an amber note "This store closes at 21:30 — collect on time."
- **All three slots closed:**
  - a red message: "管院門市 is closed at these times on this date."
  - It suggests the first store that is open for a slot. That suggestion is a button that switches the store in place.
  - Confirm is disabled until a slot is available.
- **Heat note**, when the cart has a heated item.
- **Payment:** LINE Pay (default), icash Pay, Apple Pay, Card, JKOPAY.
  - Cash and EasyCard are removed from ordering: both mean paying at the register, which is the queue CampusBite removes.
  - The note: "Pay ahead so you skip the checkout line — paying cash or EasyCard at the register would mean queueing again. Demo: nothing is charged."
- **Callout:** pickup times are illustrative; the store hours are from the school's list.

### Confirm

The pickup line shows both store names. The receipt adds the date. Everything else is unchanged.

### Home

The problem text names the campus stores instead of "the campus 7-Eleven". For example: "The queue at your campus 7-Eleven (管院, 校友會館 or 東儷) takes most of it…".

## Survey submission

- **New fields:**
  - `classDate` (YYYY-MM-DD);
  - `store` (id);
  - `dayType` (`weekday|weekend|holiday|vacation|noAfternoon|outside`, the calendar kind that applies).
- **Changed values:**
  - `items` uses the new ids;
  - `spare` is now 15/10/5;
  - `payment` is never `cash` or `easycard`.
- Survey Q3 ("How do you usually pay at 7-Eleven?") keeps all seven payment options, cash included: it is research data.
- `docs/SURVEY_SETUP.md` grows from 12 to 15 questions. The form isn't configured yet, so nothing breaks.

## Approaches considered

1. **(Chosen) Static data files + pure logic functions.**
   - `stores.ts` and `thuCalendar.ts` are edited by the group.
   - Slot and day logic is pure, so it is unit-tested.
   - Cheap, testable and offline. Its cost is that the group must update the data each year.
2. **Store hours as free text only, with no slot logic.** Simplest, but it cannot warn or block closed times, which is the point of the request.
3. **Fetch hours live** from Google Maps or a 7-Eleven API. Needs a backend or keys, and the sources disagree anyway. Rejected.

For pickup timing, the user offered 15/10/5 *or* prep tags. Both are used: 15/10/5 drives the slots, and prep chips inform. No per-item time maths, since that would be false precision in a demo.

## Builder's calls (not discussed; change freely)

- No preselected store. Default class date is today.
- Closing-soon window is 30 minutes.
- Holidays use weekend hours.
- Slots that wrap past midnight use the class date's hours.
- Menu items, ids, prices and the two drinks as tabled above.
- JKOPAY stays as a pay-ahead option. EasyCard is removed (tap at the register).
- Tests pin the clock and timezone (Asia/Taipei), so date-dependent behaviour is deterministic.
