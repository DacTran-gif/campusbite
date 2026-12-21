<p align="center"><img src="src/assets/logo.png" alt="CampusBite logo" width="160"></p>

# CampusBite

CampusBite_Group 5, Tunghai University GMBA marketing project.

**Lunch between classes, no line.** CampusBite is a concept: students pre-order lunch from the campus 7-Eleven and pick it up between classes. This website lets real students try the idea on their phones and tell us what they think.

| 1. Home | 2. Menu | 3. Review & pickup | 4. Confirmation |
|:---:|:---:|:---:|:---:|
| <img src="docs/screenshots/1-home.png" alt="Home screen: Lunch between classes, no line" width="200"> | <img src="docs/screenshots/2-menu.png" alt="Menu with high-protein, vegetarian and heated-for-you labels" width="200"> | <img src="docs/screenshots/3-review.png" alt="Review: pickup store, pickup times 15, 10 or 5 minutes before class, pay-ahead options" width="200"> | <img src="docs/screenshots/4-confirm.png" alt="Confirmation with pickup code, store and time" width="200"> |

*Screens from the live site on a phone (English; every screen also has 中文).*

> This is a student project and a demo only. No real order is placed, nothing is charged, and it is not an official 7-Eleven service.

**Live site:** <https://dactran-gif.github.io/campusbite/> (once GitHub Pages is switched on, see below)

<img src="assets/campusbite-qr.png" alt="QR code for the CampusBite website" width="180">

The QR code above links to the live site. Use `assets/campusbite-qr.png` on posters and slides.

## What students see

1. **Home:** the problem and how CampusBite works, in 3 steps.
2. **About you:** an optional nickname, the class date and time, and which campus 7-Eleven to pick up from: 管院門市 (Management College Store), 校友會館門市 (Alumni Hall Store) or 東儷門市 (Dongli Store). Each store shows its hours for that date. The date follows the THU 2026-27 calendar, so holidays, no-afternoon days and vacations get a warning.
3. **Menu:** 6 lunch items in a 2026-style 7-Eleven range (Simple Fit, Ohlala, golden boiled eggs…) with High-protein / Vegetarian / Mild labels and "Heated for you" or "Ready to eat", plus CITY CAFE / CITY TEA drinks. Prices are illustrative.
4. **Review:** pickup 15, 10 or 5 minutes before class (time to walk and for the store to heat food). Times when the store is closed are greyed out, a store closing within 30 minutes is flagged, and if the store is closed for all three it suggests another store. Payment is cashless pay-ahead only (LINE Pay, icash Pay, Apple Pay, card, JKOPAY): paying cash at the register would mean queueing again. Demo only, nothing is charged.
5. **Confirmation:** a pickup code and the estimated minutes saved.
6. **Quick survey:** 4 questions and an optional comment.
7. **Thank you.**

There's an **English / 中文** switch at the top of every screen. Chinese-language phones start in Chinese.

## Switch on the website (one time)

1. On GitHub, open the repo → **Settings** → **Pages**.
2. Under "Build and deployment", set **Source** to **GitHub Actions**.
3. That's it. Every push to `main` runs the automatic checks and then publishes the site. You can follow each run in the **Actions** tab. A minute or two after a run turns green, the site at the link above is updated.

If the checks fail, nothing is published and the live site stays as it was.

> **Already switched Pages on with "Deploy from a branch"?** Change the Source to **GitHub Actions** *before* merging this version into `main`. Otherwise GitHub publishes the raw source files and the site (and the QR code) shows a blank page until you change it.

## Collect survey answers

Follow [docs/SURVEY_SETUP.md](docs/SURVEY_SETUP.md). You create a Google Form and paste its codes into `src/surveyConfig.ts`. Until then, nothing is sent anywhere.

Each response contains the language, class date and time, pickup store, day type, items, total, pickup time, minutes to spare, payment method and the survey answers. **The nickname is never sent.**

## For the group: please check

- **Chinese text:** it's in `src/lib/i18n.ts` (the `zh` section). It should sound like a Taiwanese student, not a translation: please review it with [docs/ZH_TW_REVIEW.md](docs/ZH_TW_REVIEW.md) (checklist and word list). `npm test` catches simplified characters and mainland-China words.
- **Survey questions and answer choices:** the wording is in `src/lib/i18n.ts` (`survey.*`); the values that get sent (e.g. `1to2`) are in `src/screens/Survey.tsx` (`QUESTIONS`). If you change the choices, change both and update the list in `docs/SURVEY_SETUP.md` too.
- **Store hours:** please check each store's hours at the counter (weekday and weekend). They come from the school's list, and the sources disagree for 管院 and 校友會館, so the site uses the earlier closing time for now. Correct them in `src/stores.ts` and set `verified: true`; the "not yet checked at the counter" note disappears once every store is verified.
- **THU calendar:** `src/thuCalendar.ts` holds the 2026-27 holidays, exam weeks and vacations. Update it each school year.
- **Menu and prices:** in `src/lib/logic.ts` (`MENU`). The prices are illustrative; check them against the store if you want them exact.
- **Fixed demo numbers:** pickup times are 15, 10 and 5 minutes before class, a store "closes soon" within 30 minutes, and "minutes saved" is a fixed estimate of 8. They are in `src/lib/logic.ts` and `src/lib/schedule.ts`.

## How it's built

The site is a [React](https://react.dev) app written in [TypeScript](https://www.typescriptlang.org), built with [Vite](https://vite.dev). GitHub Actions tests it and publishes it to GitHub Pages.

| File | What it is |
|---|---|
| `src/surveyConfig.ts` | Google Form settings (the only file you need to edit) |
| `src/lib/i18n.ts` | All text, in English and Traditional Chinese |
| `src/stores.ts` | The three campus stores and their opening hours |
| `src/thuCalendar.ts` | The THU 2026-27 calendar: holidays, exam weeks, vacations |
| `src/lib/logic.ts` | Menu, prices, pickup times, payments, totals, what gets sent |
| `src/lib/schedule.ts` | Day type for a date, store hours, open / closing soon / closed pickup times |
| `src/App.tsx` | Moves between screens, keeps the order, sends the survey |
| `src/screens/` | One file per screen |
| `src/components/` | Pieces shared by several screens |
| `src/styles.css` | The look |
| `docs/screenshots/`, `scripts/screenshots.mjs` | The phone screenshots at the top of this README, and the script that retakes them |
| `src/assets/logo.png` | The logo (top bar and Home): a square PNG with a transparent background. To change it, replace this file |
| `public/favicon.png`, `public/apple-touch-icon.png` | The logo as the browser-tab icon and the phone home-screen icon |
| `tests/e2e/` | Browser checks; unit checks sit next to the code (`*.test.ts`) |
| `.github/workflows/deploy.yml` | Test, then publish to GitHub Pages |

## Run it on your computer (optional, for developers)

You need [Node.js](https://nodejs.org) 22 or newer.

```bash
npm install
```

```bash
npm run dev
```

Then open the link it prints (for example `http://localhost:5173/campusbite/`). Changes you save show up straight away.

To run all the checks (type check, unit tests, browser tests), first install the test browser once:

```bash
npx playwright install chromium
```

```bash
npm test
```

To retake the phone screenshots at the top of this README after changing the look:

```bash
npm run screenshots
```
