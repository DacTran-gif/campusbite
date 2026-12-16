import { test, expect } from "vitest";
import { STRINGS, LANGS, HTML_LANG, t, type StringKey } from "./i18n.ts";
import { MENU, PAYMENTS } from "./logic.ts";

test("languages", () => {
  expect(LANGS).toEqual(["en", "zh"]);
  expect(HTML_LANG).toEqual({ en: "en", zh: "zh-Hant-TW" });
});

test("en and zh have identical key sets", () =>
  expect(Object.keys(STRINGS.zh).sort()).toEqual(Object.keys(STRINGS.en).sort()));

test("no empty strings", () => {
  for (const l of LANGS) for (const [k, v] of Object.entries(STRINGS[l])) expect(v.trim(), `${l}.${k}`).not.toBe("");
});

test("every menu item and payment has a name", () => {
  for (const m of MENU) expect(STRINGS.en[`item.${m.id}` as StringKey]).toBeTruthy();
  for (const p of PAYMENTS) expect(STRINGS.en[`pay.${p.id}` as StringKey]).toBeTruthy();
});

test("placeholders match between languages", () => {
  const ph = (s: string) => (s.match(/\{\w+\}/g) || []).sort().join();
  for (const k of Object.keys(STRINGS.en) as StringKey[]) expect(ph(STRINGS.zh[k]), k).toBe(ph(STRINGS.en[k]));
});

test("spec-fixed English copy", () => {
  expect(STRINGS.en["home.headline"]).toBe("Lunch between classes, no line.");
  expect(STRINGS.en["home.cta"]).toBe("Try ordering");
  expect(STRINGS.en["confirm.feedback"]).toBe("Give quick feedback (1 min)");
  expect(STRINGS.en["lang.toggle"]).toBe("中文");
  expect(STRINGS.zh["lang.toggle"]).toBe("English");
});

test("t substitutes and falls back", () => {
  expect(t("en", "review.spare", { n: 7, time: "12:15" })).toBe("7 minutes between pickup and your 12:15 class.");
  expect(t("en", "confirm.saved", { n: 8 })).toBe("You skipped the queue: about 8 minutes saved (estimate).");
  expect(t("xx" as "en", "home.cta")).toBe("Try ordering");
  expect(t("en", "no.such.key" as StringKey)).toBe("no.such.key");
});

test("zh text is actually Chinese where it should be", () => {
  for (const k of ["home.headline", "home.cta", "review.spare", "survey.send", "item.milktea"] as StringKey[])
    expect(STRINGS.zh[k]).toMatch(/[一-鿿]/);
});
