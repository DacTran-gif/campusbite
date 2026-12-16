# CampusBite: move the website to React + TypeScript — design

Date: 2026-12-16 · Status: approved by the project owner in conversation

## Intent and why

The CampusBite student-testing website (PR DacTran-gif/campusbite#1, branch
`claude/website-upgrade`) is plain HTML/CSS/JavaScript. The owner wants it
built with a professional web stack, so the project looks and works like a
real product codebase and is easier to grow. Students using the site should
see **no difference**: this is a rewrite for parity, not a feature release.

## Goals

- Same site, rebuilt with **React + TypeScript**, built by **Vite**.
- Each screen is its own component: Home, About you, Menu, Review, Confirm,
  Survey, Thank you. Shared parts (top bar with language switch, radio
  groups) are components too.
- The order logic and the translation table keep their current behaviour and
  values, now typed.
- All current behaviour kept, as pinned by today's 38 tests: class-time
  pickup slots (− 10 / − 7 / − 3, wrap past midnight), nickname never sent,
  EN / 中文 switch everywhere (Chinese browsers start in Chinese), survey
  validation, one request per send, thank-you always shown, phone back
  gesture moves between screens, no sideways scroll at 360 px / 1280 px.
- Same look: today's CSS carried over as the site stylesheet.
- GitHub builds and publishes the site to GitHub Pages on every change to
  `main`. Same URL `https://dactran-gif.github.io/campusbite/`, so the QR
  code stays valid.
- README explains how to run the site locally and where to edit text and the
  Google Form settings.

## Non-goals

- No new features, no redesign, no backend or accounts.
- The minor issues deferred from PR #1's review stay out of scope unless the
  rewrite fixes one for free.

## Anti-goals

- Any behaviour change a student would notice, or any regression in privacy
  (nickname sent, personal details collected).
- A setup so heavy the group cannot run or edit it: no extra services beyond
  GitHub, no paid hosting.

## Constraints

- Node 18+ (environment has 22). Current stable React, Vite and TypeScript.
- Vite `base` must be `/campusbite/` for GitHub Pages.
- GitHub Pages source must switch from "Deploy from a branch" to
  "GitHub Actions"; the README says how.
- Browser tests must run against a served build (module scripts do not load
  from `file://`).
- Playwright in this environment is 1.63.0 with a pre-installed Chromium; the
  project's devDependency is pinned to that version so tests run here and in
  GitHub Actions.

## Approaches considered

1. **React + TypeScript + Vite, static build on GitHub Pages (chosen).** The
   most common professional setup for a site like this; free hosting stays the
   same; the existing logic, translations and tests carry over.
2. Next.js. Strong when there is a server (accounts, real orders); here it
   adds server concepts and a heavier static export for no gain.
3. Vue or Svelte. Equally good tools, but React is what readers of the report
   and future teammates most likely know.

## Decided in conversation

- Stack: React + TypeScript + Vite.
- Keep: all screens, the look, the 中文 / English switch, the Google Form
  survey, the QR code.
- One component per screen; logic and translations keep their behaviour.
- Keep the browser tests so the new site is proven to behave like the old.
- Auto build and publish to GitHub Pages from `main`; link and QR unchanged.
- README: how to run locally and how to edit text.

## Calls made by the designer (check these)

- Work happens on a new branch `claude/react-upgrade` made from
  `claude/website-upgrade`, with its own pull request, so PR #1 stays
  reviewable on its own.
- Unit tests move to Vitest; browser tests stay on Playwright with Node's test
  runner, now against `vite preview`.
- The GitHub workflow runs the tests before publishing; a failing test stops
  the publish.
- Google Form settings move to `src/surveyConfig.ts` (still the one file the
  group edits); `docs/SURVEY_SETUP.md` is updated to match.
- No CSS framework (e.g. Tailwind): keeping the current stylesheet is the
  surest way to keep the look identical.

## Left to the builder

Folder layout inside `src/`, state management inside React (plain hooks are
enough), the exact workflow file, and how the test server is started.
