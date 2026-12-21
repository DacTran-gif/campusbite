import { test, expect } from "vitest";
import {
  MENU, PAYMENTS, ORDER_PAYMENTS, DEFAULT_CLASS_TIME, SLOT_OFFSETS, MINUTES_SAVED,
  isValidTime, toMin, fromMin, pickupSlots, minutesToSpare,
  cartLines, cartTotal, cartCount, pickupCode, buildSubmission,
  type Order, type SurveyAnswers, type SurveyConfig,
} from "./logic.ts";
import { SURVEY_CONFIG } from "../surveyConfig.ts";

const FIELDS: SurveyConfig["fields"] = {
  lang: "entry.1", classTime: "entry.2", items: "entry.3", total: "entry.4",
  slot: "entry.5", spare: "entry.6", payment: "entry.7", likely: "entry.8",
  fee: "entry.9", usualPay: "entry.10", frequency: "entry.11", comment: "entry.12",
  classDate: "entry.13", store: "entry.14", dayType: "entry.15",
};
const CONFIG: SurveyConfig = { formAction: "https://docs.google.com/forms/d/e/X/formResponse", fields: FIELDS };
const ORDER: Order = { lang: "en", classDate: "2026-12-21", classTime: "12:15", store: "dongli", cart: { chicken: 1, citytea: 2 }, slot: "12:05", payment: "jkopay" };
const SURVEY: SurveyAnswers = { likely: "4", fee: "10", usualPay: "linepay", frequency: "3to4", comment: "" };

test("constants from the spec", () => {
  expect(DEFAULT_CLASS_TIME).toBe("12:15");
  expect(SLOT_OFFSETS).toEqual([15, 10, 5]);
  expect(MINUTES_SAVED).toBe(8);
});

test("2026 menu, prep and labels match the spec", () => {
  expect(MENU.map(m => [m.id, m.price, m.prep])).toEqual([
    ["egg", 25, "ready"], ["chicken", 69, "ready"], ["pasta", 99, "heat"], ["doria", 99, "heat"],
    ["curry", 79, "heat"], ["riceball", 30, "ready"], ["citycafe", 55, "drink"], ["citytea", 45, "drink"],
  ]);
  const labels = Object.fromEntries(MENU.map(m => [m.id, m.labels ?? []]));
  expect(labels.egg).toEqual(["protein", "veg"]);
  expect(labels.chicken).toEqual(["protein"]);
  expect(labels.curry).toEqual(["veg", "mild"]);
  expect(labels.pasta).toEqual([]);
});

test("pickup payments are cashless pay-ahead; the survey keeps all seven", () => {
  expect(ORDER_PAYMENTS.map(p => p.id)).toEqual(["linepay", "icashpay", "applepay", "card", "jkopay"]);
  expect(PAYMENTS.map(p => p.id)).toEqual(["linepay", "jkopay", "easycard", "icashpay", "applepay", "card", "cash"]);
});

test("toMin and fromMin wrap and pad", () => {
  expect(toMin("12:15")).toBe(735);
  expect(fromMin(-5)).toBe("23:55");
  expect(fromMin(1440 + 62)).toBe("01:02");
});

test("pickupSlots are 15, 10 and 5 minutes before class", () =>
  expect(pickupSlots("12:15")).toEqual(["12:00", "12:05", "12:10"]));

test("pickupSlots wraps past midnight", () =>
  expect(pickupSlots("00:05")).toEqual(["23:50", "23:55", "00:00"]));

test("minutesToSpare across midnight", () => {
  expect(minutesToSpare("23:55", "00:05")).toBe(10);
  expect(minutesToSpare("12:12", "12:15")).toBe(3);
});

test("isValidTime", () => {
  for (const ok of ["00:00", "09:30", "23:59"]) expect(isValidTime(ok)).toBe(true);
  for (const bad of ["", "24:00", "9:30", "12:60", "ab:cd", undefined]) expect(isValidTime(bad)).toBe(false);
});

test("cart math", () => {
  const cart = { chicken: 1, citytea: 2 };
  expect(cartTotal(cart)).toBe(159);
  expect(cartCount(cart)).toBe(3);
  expect(cartLines(cart).map(l => [l.id, l.subtotal])).toEqual([["chicken", 69], ["citytea", 90]]);
  expect(cartCount({})).toBe(0);
});

test("popular flags", () =>
  expect(MENU.filter(m => m.popular).map(m => m.id).sort()).toEqual(["chicken", "pasta"]));

test("pickupCode format", () => {
  expect(pickupCode(() => 0.5)).toMatch(/^7E-\d{4}$/);
  expect(pickupCode(() => 0)).toBe("7E-1000");
  expect(pickupCode(() => 0.99999)).toBe("7E-9999");
});

test("buildSubmission returns null without formAction", () =>
  expect(buildSubmission(ORDER, SURVEY, { formAction: "", fields: FIELDS })).toBeNull());

test("buildSubmission maps fields and never includes the nickname", () => {
  const p = buildSubmission({ ...ORDER, nickname: "<b>Mei</b>" } as Order, SURVEY, CONFIG)!;
  expect(p.get(FIELDS.lang)).toBe("en");
  expect(p.get(FIELDS.classTime)).toBe("12:15");
  expect(p.get(FIELDS.items)).toBe("chicken x1, citytea x2");
  expect(p.get(FIELDS.total)).toBe("159");
  expect(p.get(FIELDS.slot)).toBe("12:05");
  expect(p.get(FIELDS.spare)).toBe("10");
  expect(p.get(FIELDS.classDate)).toBe("2026-12-21");
  expect(p.get(FIELDS.store)).toBe("dongli");
  expect(p.get(FIELDS.dayType)).toBe("weekday");
  expect(p.get(FIELDS.payment)).toBe("jkopay");
  expect(p.get(FIELDS.likely)).toBe("4");
  expect(p.get(FIELDS.frequency)).toBe("3to4");
  expect(p.toString()).not.toContain("Mei");
});

test("buildSubmission skips fields with no entry id", () => {
  const p = buildSubmission(ORDER, SURVEY, { formAction: CONFIG.formAction, fields: { ...FIELDS, comment: "" } })!;
  expect([...p.keys()].length).toBe(14);
});

test("surveyConfig is empty by default", () => {
  expect(SURVEY_CONFIG.formAction).toBe("");
  for (const v of Object.values(SURVEY_CONFIG.fields)) expect(v).toBe("");
});
