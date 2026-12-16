# CampusBite website for student testing — design

Date: 2026-12-16 · Status: approved by the project owner in conversation

## Intent and why

CampusBite is a GMBA marketing project (Group 5, Tunghai University): students
pre-order lunch from the campus 7-Eleven and pick it up between classes. Today
the repo holds a working click-through demo (`index.html`) that only lives on
GitHub. The group now wants **real Tunghai students** to try it on their own
phones and wants to **learn from that testing** for the marketing report.

So the upgrade turns the demo into a small public website: an introduction to
CampusBite, the ordering demo, and a short survey, with results landing in a
place the group owns.

## Goals

- One public link (and QR code) students can open on a phone or laptop.
- A home page that explains the problem, how CampusBite works, and invites
  the student to try ordering.
- The ordering demo, easier for a real student: nickname only, their own class
  time drives the pickup slots and the "minutes to spare" message.
- English / 中文 (Traditional Chinese, Taiwan) switch on every screen.
- A ~1-minute survey after the pickup code; survey answers plus the order
  choices go to a Google Form → Google Sheet owned by the group.

## Non-goals

- No real ordering, payment, accounts, or contact with 7-Eleven.
- No backend or database of our own; no build tools or frameworks.
- No analytics trackers or cookies.

## Anti-goals (would make it a failure even if it works)

- Collecting personal data from students (phone, email, real full name) or
  sending the nickname anywhere.
- Anything that looks like an official 7-Eleven service or takes payment
  details. The existing "demo only / not an official partnership" notes stay.
- A test so long or fiddly on a phone that students quit before the survey.

## Constraints

- Static hosting on GitHub Pages from the `campusbite` repo
  (expected URL `https://dactran-gif.github.io/campusbite/`).
- Keep the current visual style (green palette, cards, accessible focus
  states, reduced-motion support) and the single-page, no-dependency setup.
- Must work on small phones (≈360 px wide) and on laptops.

## Approaches considered

1. **One site: home + order demo + survey in one page (chosen).** Builds on the
   existing single file, one link to share, the survey happens right after
   the experience while it is fresh.
2. Keep the demo as is and send students a separate Google Form link. Less
   work, but no intro, nothing recorded about what they actually chose, and
   many testers never open the second link.
3. Rebuild as a framework app with its own backend to store responses. More
   control, but needs hosting/credentials the group does not have and is far
   beyond what a class test needs.

## The design (decided in conversation)

**Home screen** (new first screen): headline "Lunch between classes, no
line." → the problem (short break, long 7-Eleven queue) → how it works in 3
steps (order → pick a time → collect with a code) → "Try ordering" button.
Clear "student project / demo" label.

**Order flow** (existing screens, upgraded):
1. *About you:* nickname (optional) and "When does your next class start?"
   (time input, default 12:15). Phone, email and classroom fields removed.
2. *Menu:* the six existing items and prices; a "Popular" tag on a couple.
3. *Review:* three pickup slots computed from the class time
   (class − 10, − 7, − 3 minutes, matching today's 12:05/12:08/12:12 for
   12:15); the "N minutes between pickup and your class" message uses the
   chosen slot. Payment choices as today.
4. *Confirmation:* pickup code as today, plus "You skipped the queue — about
   N minutes saved" (illustrative figure, labelled as an estimate), then a
   "Give quick feedback (1 min)" button.

**Survey screen** (new): 4–5 short questions, then a thank-you screen with
"Start over". Draft questions (the group may change them):
1. How likely would you be to use CampusBite? (1–5)
2. Would you pay a small fee for it? (No / NT$5 / NT$10 / NT$15+)
3. How do you usually pay at 7-Eleven? (same list as the payment step)
4. How often do you buy lunch between classes? (Never / 1–2× a week /
   3–4× / Every day)
5. Anything we should change? (optional free text)

**What gets sent** (one submission when the survey is sent): language,
class time, items and quantities, total, chosen slot, minutes to spare,
payment method, survey answers. Never the nickname. Sent to the group's
Google Form with a plain form post; if sending fails, the student still sees
the thank-you screen.

**Language switch:** EN / 中文 toggle in the header; all visible text comes
from one translation table; the choice persists while the page is open.

**Hosting:** GitHub Pages on the repo's default branch, plus a QR code image
(PNG) of the site URL saved in the repo for posters and slides.

## Calls made by the designer (check these)

- Pickup slots at class − 10 / − 7 / − 3 minutes; default class time 12:15.
- "Minutes saved" shown as a fixed illustrative estimate (e.g. 8 minutes),
  labelled as an estimate.
- Traditional Chinese wording written by the builder; the group should proof-
  read it.
- Survey questions as drafted above.
- "Popular" tag on the milk tea and the rice ball.
- Order choices are only sent together with the survey; a student who leaves
  before the survey sends nothing.

## Open dependencies on the project owner

- **Google Form:** the group creates the form (questions above) and shares
  its link; the builder wires the form's field IDs into the page. Until then
  the page is built with a clearly marked placeholder and nothing is sent.
- **Publishing:** this session cannot push to GitHub yet (the Claude GitHub
  App / account link is needed), and GitHub Pages must be switched on in the
  repo settings by the owner.

## Left to the builder

Exact copy and layout details, translation table structure, QR code
generation, and how the page is tested in a headless browser.
