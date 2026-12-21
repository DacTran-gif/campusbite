# Connecting the survey to a Google Form

When a student sends the survey, the website sends their answers and their demo order to a Google Form you own. Google then puts each response into a Google Sheet. It never sends the student's nickname.

Until you finish these steps, the website sends nothing. Students still see the thank-you screen, so the site is safe to try at any time.

## 1. Create the form (about 10 minutes)

1. Go to <https://forms.google.com> and create a blank form, for example "CampusBite test responses".
2. Add **15 questions**. Make every one **Short answer**, and don't make any of them required. Name them like this, in this order:

   | # | Question title | What the site sends |
   |---|---|---|
   | 1 | Language | `en` or `zh` |
   | 2 | Class time | e.g. `13:00` |
   | 3 | Items | e.g. `chicken x1, citytea x2` |
   | 4 | Total (NT$) | e.g. `159` |
   | 5 | Pickup time | e.g. `12:50` |
   | 6 | Minutes to spare | `15`, `10` or `5` |
   | 7 | Payment in demo | `linepay`, `icashpay`, `applepay`, `card` or `jkopay` (pay-ahead only) |
   | 8 | Q1 How likely to use (1-5) | `1`–`5` |
   | 9 | Q2 Fee willing to pay | `no`, `5`, `10`, `15+` |
   | 10 | Q3 Usual payment at 7-Eleven | e.g. `linepay` |
   | 11 | Q4 Lunch between classes | `never`, `1to2`, `3to4`, `daily` (written this way so Sheets doesn't turn them into dates) |
   | 12 | Q5 Comment | free text |
   | 13 | Class date | e.g. `2026-12-21` |
   | 14 | Pickup store | `mgmt` (管院門市), `alumni` (校友會館門市) or `dongli` (東儷門市) |
   | 15 | Day type | `weekday`, `weekend`, `holiday`, `vacation`, `noAfternoon` or `outside` (from the THU 2026-27 calendar) |

   Use **Short answer** even for the multiple-choice questions. The website already shows the choices, and short answers accept whatever it sends.
3. Open the **Settings** tab and turn these **off**:
   - "Restrict to users in Tunghai University" (or your school)
   - "Collect email addresses"
   - "Limit to 1 response"

   If any of these is on, the website can't send responses.
4. Open the **Responses** tab and click **Link to Sheets** to create the spreadsheet.

## 2. Find the form's codes

1. In the form's ⋮ menu, choose **Get pre-filled link**.
2. Type something into every question (for example `a1`, `a2`, … `a15`), then click **Get link** → **Copy link**.
3. Paste the link into a note. It looks like this:

   ```
   https://docs.google.com/forms/d/e/1FAIpQLSxxxx/viewform?usp=pp_url&entry.111111=a1&entry.222222=a2&...
   ```

   - Each `entry.NNNNNN` before `=a1`, `=a2`… is the code of that question.
   - The part before `/viewform` is your form address.

## 3. Put the codes into the website

Open `src/surveyConfig.ts` and fill it in. You can edit it right on GitHub: open the file, click the ✏️ pencil, then **Commit changes**.

```ts
export const SURVEY_CONFIG: SurveyConfig = {
  formAction: "https://docs.google.com/forms/d/e/1FAIpQLSxxxx/formResponse",  // note: formResponse, not viewform
  fields: {
    lang: "entry.111111",      // the code next to a1
    classTime: "entry.222222", // a2
    items: "entry.333333",     // a3
    // ... and so on, in the same order as the table above, ending with:
    classDate: "entry.131313", // a13
    store: "entry.141414",     // a14
    dayType: "entry.151515",   // a15
  },
};
```

Keep the quotes and commas as they are. Commit the change to `main`. GitHub runs the automatic checks and publishes the site once they pass, usually within a few minutes (see the **Actions** tab).

## 4. Test it

1. Open the website and place a demo order.
2. Answer the survey and send it.
3. Within a few seconds, a new row should appear in the linked Google Sheet.

If no row appears, check the Settings in step 1.3 and make sure `formAction` ends in `/formResponse`.
