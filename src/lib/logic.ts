// CampusBite — pure order logic (no DOM).
// SAMPLE DATA — 2026-style 7-Eleven Taiwan lunch range, illustrative NT$ prices
// (not live stock, not an official 7-Eleven partnership).
// Item, label and payment names live in src/lib/i18n.ts under "item.<id>", "label.<label>" and "pay.<id>".
import type { Lang } from "./i18n.ts";
import type { StoreId } from "../stores.ts";
import { dayInfo } from "./schedule.ts";

export type ItemId = "egg" | "chicken" | "pasta" | "doria" | "curry" | "riceball" | "citycafe" | "citytea";
export type Prep = "ready" | "heat" | "drink";   // heat: the store heats it before pickup
export type Label = "protein" | "veg" | "mild";
export type PaymentId = "linepay" | "jkopay" | "easycard" | "icashpay" | "applepay" | "card" | "cash";
export type Cart = Partial<Record<ItemId, number>>;
export interface MenuItem { id: ItemId; emoji: string; price: number; prep: Prep; labels?: Label[]; popular?: true }
export interface CartLine extends MenuItem { qty: number; subtotal: number }
export interface Order { lang: Lang; classDate: string; classTime: string; store: StoreId; cart: Cart; slot: string; payment: PaymentId }
export type SurveyKey = "likely" | "fee" | "usualPay" | "frequency";
export type SurveyAnswers = Partial<Record<SurveyKey | "comment", string>>;
export type SurveyFieldKey =
  | "lang" | "classTime" | "items" | "total" | "slot" | "spare" | "payment"
  | "likely" | "fee" | "usualPay" | "frequency" | "comment"
  | "classDate" | "store" | "dayType";
export interface SurveyConfig { formAction: string; fields: Record<SurveyFieldKey, string> }

export const MENU: MenuItem[] = [
  { id: "egg",      emoji: "🥚", price: 25, prep: "ready", labels: ["protein", "veg"] },
  { id: "chicken",  emoji: "🍗", price: 69, prep: "ready", labels: ["protein"], popular: true },
  { id: "pasta",    emoji: "🍝", price: 99, prep: "heat", popular: true },
  { id: "doria",    emoji: "🧀", price: 99, prep: "heat" },
  { id: "curry",    emoji: "🍛", price: 79, prep: "heat", labels: ["veg", "mild"] },
  { id: "riceball", emoji: "🍙", price: 30, prep: "ready" },
  { id: "citycafe", emoji: "☕", price: 55, prep: "drink" },
  { id: "citytea",  emoji: "🧋", price: 45, prep: "drink" },
];

// All seven ways students pay at 7-Eleven — used by survey Q3 (research data).
export const PAYMENTS: { id: PaymentId }[] = [
  { id: "linepay" }, { id: "jkopay" }, { id: "easycard" }, { id: "icashpay" },
  { id: "applepay" }, { id: "card" }, { id: "cash" },
];

// Pay-ahead methods offered when ordering (demo only — nothing is charged).
// Cash and EasyCard are left out: both mean paying at the register, which is the queue CampusBite removes.
export const ORDER_PAYMENTS: { id: PaymentId }[] = [
  { id: "linepay" }, { id: "icashpay" }, { id: "applepay" }, { id: "card" }, { id: "jkopay" },
];

export const DEFAULT_CLASS_TIME = "12:15";
export const SLOT_OFFSETS = [15, 10, 5];  // minutes before class (walk + heating time)
export const MINUTES_SAVED = 8;           // illustrative estimate shown on confirmation
const DAY_MIN = 24 * 60;

export function isValidTime(s: unknown): s is string {
  return typeof s === "string" && /^([01]\d|2[0-3]):[0-5]\d$/.test(s);
}

export function toMin(hhmm: string): number {
  const [h, m] = hhmm.split(":").map(Number);
  return h * 60 + m;
}

export function fromMin(min: number): string {
  const m = ((min % DAY_MIN) + DAY_MIN) % DAY_MIN;
  const pad = (n: number) => String(n).padStart(2, "0");
  return pad(Math.floor(m / 60)) + ":" + pad(m % 60);
}

export function pickupSlots(classTime: string): string[] {
  const c = toMin(classTime);
  return SLOT_OFFSETS.map(off => fromMin(c - off));
}

export function minutesToSpare(slot: string, classTime: string): number {
  return (toMin(classTime) - toMin(slot) + DAY_MIN) % DAY_MIN;
}

export function cartLines(cart: Cart): CartLine[] {
  return MENU.filter(m => (cart[m.id] || 0) > 0)
    .map(m => ({ ...m, qty: cart[m.id]!, subtotal: m.price * cart[m.id]! }));
}

export function cartTotal(cart: Cart): number { return cartLines(cart).reduce((s, l) => s + l.subtotal, 0); }
export function cartCount(cart: Cart): number { return cartLines(cart).reduce((s, l) => s + l.qty, 0); }

export function pickupCode(rand: () => number = Math.random): string {
  return "7E-" + (1000 + Math.floor(rand() * 9000));
}

// Builds the Google Form body. Never includes the nickname.
export function buildSubmission(order: Order, survey: SurveyAnswers, config: SurveyConfig): URLSearchParams | null {
  if (!config || !config.formAction) return null;
  const values: Record<SurveyFieldKey, string | undefined> = {
    lang: order.lang,
    classTime: order.classTime,
    items: cartLines(order.cart).map(l => `${l.id} x${l.qty}`).join(", "),
    total: String(cartTotal(order.cart)),
    slot: order.slot,
    spare: String(minutesToSpare(order.slot, order.classTime)),
    payment: order.payment,
    likely: survey.likely,
    fee: survey.fee,
    usualPay: survey.usualPay,
    frequency: survey.frequency,
    comment: survey.comment,
    classDate: order.classDate,
    store: order.store,
    dayType: dayInfo(order.classDate, order.classTime).dayType,
  };
  const params = new URLSearchParams();
  for (const [key, entryId] of Object.entries(config.fields || {}) as [SurveyFieldKey, string][]) {
    if (entryId && key in values) params.set(entryId, values[key] ?? "");
  }
  return params;
}
