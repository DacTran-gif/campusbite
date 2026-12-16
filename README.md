# CampusBite

CampusBite_Group 5, Tunghai University GMBA marketing project.

**Lunch between classes, no line.** CampusBite is a concept: students pre-order lunch from the campus 7-Eleven and pick it up between classes. This website lets real students try the idea on their phones and tell us what they think.

> This is a student project and a demo only. No real order is placed, nothing is charged, and it is not an official 7-Eleven service.

**Live site:** <https://dactran-gif.github.io/campusbite/> (once GitHub Pages is switched on, see below)

<img src="assets/campusbite-qr.png" alt="QR code for the CampusBite website" width="180">

The QR code above links to the live site. Use `assets/campusbite-qr.png` on posters and slides.

## What students see

1. **Home:** the problem and how CampusBite works, in 3 steps.
2. **About you:** an optional nickname and the time their next class starts.
3. **Menu:** 6 sample items with illustrative NT$ prices.
4. **Review:** 3 pickup times that fit before their class, and a payment method (demo only).
5. **Confirmation:** a pickup code and the estimated minutes saved.
6. **Quick survey:** 4 questions and an optional comment.
7. **Thank you.**

There's an **English / 中文** switch at the top of every screen. Chinese-language phones start in Chinese.

## Switch on the website (one time)

1. On GitHub, open the repo → **Settings** → **Pages**.
2. Under "Build and deployment", choose **Deploy from a branch**, branch **main**, folder **/ (root)**, then **Save**.
3. After a minute or two, the site is live at the link above.

## Collect survey answers

Follow [docs/SURVEY_SETUP.md](docs/SURVEY_SETUP.md). You create a Google Form and paste its codes into `js/survey-config.js`. Until then, nothing is sent anywhere.

Each response contains the language, class time, items, total, pickup time, minutes to spare, payment method and the survey answers. **The nickname is never sent.**

## For the group: please check

- **Chinese text:** it's in `js/i18n.js` (the `zh` section). Please proofread it.
- **Survey questions and answer choices:** also in `js/i18n.js` (`survey.*`). If you change the choices, update the list in `docs/SURVEY_SETUP.md` too.
- **Fixed demo numbers:** pickup times are 10, 7 and 3 minutes before class, and "minutes saved" is a fixed estimate of 8. Both are in `js/logic.js`.

## Files

| File | What it is |
|---|---|
| `index.html` | The page and its styles |
| `js/logic.js` | Menu, prices, pickup times, totals, what gets sent |
| `js/i18n.js` | All text, in English and Traditional Chinese |
| `js/survey-config.js` | Google Form settings (the only file you need to edit) |
| `js/app.js` | Makes the screens work |
| `tests/` | Automatic checks |

## Run the checks (optional, for developers)

You need Node.js 18+ and [Playwright](https://playwright.dev) with Chromium for the browser tests:

```bash
npm install --no-save playwright && npx playwright install chromium
```

```bash
npm test
```
