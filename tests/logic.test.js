const test = require("node:test");
const assert = require("node:assert/strict");
const {
  MENU, PAYMENTS, DEFAULT_CLASS_TIME, SLOT_OFFSETS, MINUTES_SAVED,
  isValidTime, toMin, fromMin, pickupSlots, minutesToSpare,
  cartLines, cartTotal, cartCount, pickupCode, buildSubmission,
} = require("../js/logic.js");

const FIELDS = {
  lang: "entry.1", classTime: "entry.2", items: "entry.3", total: "entry.4",
  slot: "entry.5", spare: "entry.6", payment: "entry.7", likely: "entry.8",
  fee: "entry.9", usualPay: "entry.10", frequency: "entry.11", comment: "entry.12",
};
const CONFIG = { formAction: "https://docs.google.com/forms/d/e/X/formResponse", fields: FIELDS };
const ORDER = { lang: "en", classTime: "12:15", cart: { sandwich: 1, milktea: 2 }, slot: "12:08", payment: "jkopay" };
const SURVEY = { likely: "4", fee: "10", usualPay: "linepay", frequency: "3to4", comment: "" };

test("constants from the spec", () => {
  assert.equal(DEFAULT_CLASS_TIME, "12:15");
  assert.deepEqual(SLOT_OFFSETS, [10, 7, 3]);
  assert.equal(MINUTES_SAVED, 8);
});

test("menu and payments match today's demo", () => {
  assert.deepEqual(MENU.map(m => [m.id, m.price]), [
    ["sandwich", 45], ["hotdog", 40], ["riceball", 30], ["milktea", 35], ["coffee", 45], ["water", 20],
  ]);
  assert.deepEqual(PAYMENTS.map(p => p.id), ["linepay", "jkopay", "easycard", "icashpay", "applepay", "card", "cash"]);
});

test("toMin and fromMin wrap and pad", () => {
  assert.equal(toMin("12:15"), 735);
  assert.equal(fromMin(-5), "23:55");
  assert.equal(fromMin(1440 + 62), "01:02");
});

test("pickupSlots matches today's demo for 12:15", () =>
  assert.deepEqual(pickupSlots("12:15"), ["12:05", "12:08", "12:12"]));

test("pickupSlots wraps past midnight", () =>
  assert.deepEqual(pickupSlots("00:05"), ["23:55", "23:58", "00:02"]));

test("minutesToSpare across midnight", () => {
  assert.equal(minutesToSpare("23:55", "00:05"), 10);
  assert.equal(minutesToSpare("12:12", "12:15"), 3);
});

test("isValidTime", () => {
  for (const ok of ["00:00", "09:30", "23:59"]) assert.ok(isValidTime(ok), ok);
  for (const bad of ["", "24:00", "9:30", "12:60", "ab:cd", undefined]) assert.ok(!isValidTime(bad), String(bad));
});

test("cart math", () => {
  const cart = { sandwich: 1, milktea: 2 };
  assert.equal(cartTotal(cart), 115);
  assert.equal(cartCount(cart), 3);
  assert.deepEqual(cartLines(cart).map(l => [l.id, l.subtotal]), [["sandwich", 45], ["milktea", 70]]);
  assert.equal(cartCount({}), 0);
});

test("popular flags", () =>
  assert.deepEqual(MENU.filter(m => m.popular).map(m => m.id).sort(), ["milktea", "riceball"]));

test("pickupCode format", () => {
  assert.match(pickupCode(() => 0.5), /^7E-\d{4}$/);
  assert.equal(pickupCode(() => 0), "7E-1000");
  assert.equal(pickupCode(() => 0.99999), "7E-9999");
});

test("buildSubmission returns null without formAction", () =>
  assert.equal(buildSubmission(ORDER, SURVEY, { formAction: "", fields: FIELDS }), null));

test("buildSubmission maps fields and never includes the nickname", () => {
  const p = buildSubmission({ ...ORDER, nickname: "<b>Mei</b>" }, SURVEY, CONFIG);
  assert.equal(p.get(FIELDS.lang), "en");
  assert.equal(p.get(FIELDS.classTime), "12:15");
  assert.equal(p.get(FIELDS.items), "sandwich x1, milktea x2");
  assert.equal(p.get(FIELDS.total), "115");
  assert.equal(p.get(FIELDS.slot), "12:08");
  assert.equal(p.get(FIELDS.spare), "7");
  assert.equal(p.get(FIELDS.payment), "jkopay");
  assert.equal(p.get(FIELDS.likely), "4");
  assert.equal(p.get(FIELDS.frequency), "3to4");
  assert.ok(!p.toString().includes("Mei"));
});

test("buildSubmission skips fields with no entry id", () => {
  const p = buildSubmission(ORDER, SURVEY, { formAction: CONFIG.formAction, fields: { ...FIELDS, comment: "" } });
  assert.equal([...p.keys()].length, 11);
});
