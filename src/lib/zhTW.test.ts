// Taiwan Mandarin checks for the Chinese copy (src/lib/i18n.ts zh, src/thuCalendar.ts zh).
// Guide for reviewers: docs/ZH_TW_REVIEW.md
import { test, expect } from "vitest";
import { STRINGS, type StringKey } from "./i18n.ts";
import { THU_CALENDAR } from "../thuCalendar.ts";

const ZH: [string, string][] = [
  ...Object.entries(STRINGS.zh),
  ...THU_CALENDAR.map((e, i) => [`calendar[${i}]`, e.zh] as [string, string]),
];

// Simplified-only characters likely in this kind of copy (each differs from its Traditional form,
// e.g. 们/們, 这/這, 点/點, 单/單, 码/碼, 课/課, 选/選, 热/熱, 饭/飯, 鸡/雞).
const SIMPLIFIED_ONLY = /[们这时点单码费门买卖课预选择订读写说话请给间页显总务发现场营业关闭开设备钱银网络视频软质认链载会过还个对东帮热饮项饭鸡]/;
test("zh copy uses Traditional characters only", () => {
  for (const [k, v] of ZH) expect(v, k).not.toMatch(SIMPLIFIED_ONLY);
});

// Mainland-China vocabulary → the word Taiwanese students use.
const MAINLAND: Record<string, string> = {
  "信息": "資訊", "質量": "品質", "默認": "預設", "網絡": "網路", "軟件": "軟體", "視頻": "影片",
  "用戶": "使用者", "打印": "列印", "鏈接": "連結", "加載": "載入", "屏幕": "螢幕", "二維碼": "QR code",
  "外賣": "外帶／外送", "盒飯": "便當", "買單": "結帳", "堂食": "內用", "自提": "自取", "充值": "儲值",
  "酸奶": "優格", "方便麵": "泡麵", "土豆": "馬鈴薯", "出租車": "計程車", "手機號": "手機號碼",
  "即食": "不用加熱", "支付寶": "（台灣不通用）", "反饋": "意見回饋", "質感": "（避免）",
};
test("zh copy avoids mainland-China vocabulary", () => {
  for (const [k, v] of ZH) for (const [bad, good] of Object.entries(MAINLAND))
    expect(v.includes(bad), `${k}: "${bad}" → use "${good}"`).toBe(false);
});

// Words students actually say at a Taiwan 7-ELEVEN.
test("zh copy uses everyday Taiwanese campus words", () => {
  const z = (k: StringKey) => STRINGS.zh[k];
  expect(z("about.classTime")).toContain("下節課");
  expect(z("prep.heat")).toContain("微波");
  expect(z("review.heatNote")).toContain("微波");
  expect(z("review.pickup")).toContain("外帶自取");
  expect(z("review.payAhead")).toContain("結帳");
  expect(z("home.problem")).toContain("結帳");
});

test("one spelling for the counter: 櫃檯", () => {
  for (const [k, v] of ZH) expect(v.includes("櫃台"), k).toBe(false);
});
