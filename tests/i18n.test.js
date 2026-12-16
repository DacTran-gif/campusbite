const test = require("node:test");
const assert = require("node:assert/strict");
const { STRINGS, LANGS, HTML_LANG, t } = require("../js/i18n.js");
const { MENU, PAYMENTS } = require("../js/logic.js");

test("languages", () => {
  assert.deepEqual(LANGS, ["en", "zh"]);
  assert.deepEqual(HTML_LANG, { en: "en", zh: "zh-Hant-TW" });
});

test("en and zh have identical key sets", () =>
  assert.deepEqual(Object.keys(STRINGS.zh).sort(), Object.keys(STRINGS.en).sort()));

test("no empty strings", () => {
  for (const l of LANGS) for (const [k, v] of Object.entries(STRINGS[l])) assert.ok(v.trim(), `${l}.${k}`);
});

test("every menu item and payment has a name", () => {
  for (const m of MENU) assert.ok(STRINGS.en["item." + m.id], m.id);
  for (const p of PAYMENTS) assert.ok(STRINGS.en["pay." + p.id], p.id);
});

test("placeholders match between languages", () => {
  const ph = s => (s.match(/\{\w+\}/g) || []).sort().join();
  for (const k of Object.keys(STRINGS.en)) assert.equal(ph(STRINGS.zh[k]), ph(STRINGS.en[k]), k);
});

test("spec-fixed English copy", () => {
  assert.equal(STRINGS.en["home.headline"], "Lunch between classes, no line.");
  assert.equal(STRINGS.en["home.cta"], "Try ordering");
  assert.equal(STRINGS.en["confirm.feedback"], "Give quick feedback (1 min)");
  assert.equal(STRINGS.en["lang.toggle"], "中文");
  assert.equal(STRINGS.zh["lang.toggle"], "English");
});

test("t substitutes and falls back", () => {
  assert.equal(t("en", "review.spare", { n: 7, time: "12:15" }), "7 minutes between pickup and your 12:15 class.");
  assert.equal(t("en", "confirm.saved", { n: 8 }), "You skipped the queue: about 8 minutes saved (estimate).");
  assert.equal(t("xx", "home.cta"), "Try ordering");
  assert.equal(t("en", "no.such.key"), "no.such.key");
});

test("zh text is actually Chinese where it should be", () => {
  for (const k of ["home.headline", "home.cta", "review.spare", "survey.send", "item.milktea"])
    assert.match(STRINGS.zh[k], /[一-鿿]/, k);
});
