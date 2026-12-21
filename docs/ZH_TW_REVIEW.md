# Reviewing the Chinese text (Taiwan Mandarin)

The Chinese on the site should read the way a **Taiwanese university student** talks at a campus 7-ELEVEN. It must not read like machine translation or mainland-China Mandarin. Checking spelling is not enough: please read every line and ask, "Would a student at 東海 say it like this?"

## Where the text is

- `src/lib/i18n.ts`, the `zh` section: every screen.
- `src/thuCalendar.ts`, the `zh:` labels: holiday and exam-week names.
- The store names in `src/stores.ts` are copied from the shop signs. Do not change them.

Edit only the text between the quotes. Keep `{time}`, `{n}`, `{name}` and `{store}` exactly as they are: the site fills them in.

## How to review (about 20 minutes)

1. Open the site on your phone, switch to **中文**, and place a whole demo order: Home → choose date and store → menu → review → confirm → survey.
2. On each screen, read every line out loud. Mark anything that sounds stiff, too formal, translated, or not Taiwanese.
3. Try a holiday date (for example 2026-12-25) and a Saturday evening class at 管院. Read the warnings too.
4. Write your suggestions in a GitHub issue or tell the group, or edit `i18n.ts` directly.
5. Run `npm test`. It fails if simplified characters, mainland vocabulary or 櫃台 slip back in.

## Words to use

| Situation | Use (Taiwan) | Avoid |
|---|---|---|
| Take-away pickup | 外帶自取、取餐 | 自提、外賣 |
| Heating food at 7-ELEVEN | 微波、店員幫你微波 | 加熱處理、即食 |
| Food that needs no heating | 不用加熱 | 即食 |
| Paying at the register | 結帳 | 買單、收銀 |
| Next class | 下節課、下一堂課 | 下一節課程 |
| Lunch box | 便當 | 盒飯 |
| The counter | 櫃檯 (one spelling everywhere) | 櫃台 |
| Being charged | 扣款 | 扣費 |
| 7-ELEVEN, casually | 小七 (Home only); 7-ELEVEN elsewhere | 7-11 便利店 |
| Store | 門市 | 店鋪 |
| Information | 資訊 | 信息 |
| Video | 影片 | 視頻 |
| Network | 網路 | 網絡 |
| Default | 預設 | 默認 |
| Top up | 儲值 | 充值 |
| Feedback | 意見、意見回饋 | 反饋 |

## Tone

- Short, friendly and direct, like a classmate explaining an app: 「先點餐」「到櫃檯出示取餐碼直接拿」.
- Say 你, not 您. This is a student project for students.
- Use full-width punctuation in Chinese text: ，。：？！（）「」.
- Keep product names as the store writes them: Simple Fit、Ohlala、CITY CAFE、CITY TEA、icash Pay、街口支付.

## Already decided

- The page title stays CampusBite.
- Store names stay as on the shop signs. The English line below them is ours.
- Prices are illustrative. Fix them only if you checked them in a store.
