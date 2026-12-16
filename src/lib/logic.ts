// CampusBite — pure order logic (no DOM).
// SAMPLE DATA — fictional 7-Eleven-style menu, illustrative NT$ prices.
// Item and payment names live in src/lib/i18n.ts under "item.<id>" and "pay.<id>".
import type { Lang } from "./i18n.ts";

export type ItemId = "sandwich" | "hotdog" | "riceball" | "milktea" | "coffee" | "water";
export type PaymentId = "linepay" | "jkopay" | "easycard" | "icashpay" | "applepay" | "card" | "cash";
export type Cart = Partial<Record<ItemId, number>>;
export interface MenuItem { id: ItemId; emoji: string; price: number; popular?: true }
export interface CartLine extends MenuItem { qty: number; subtotal: number }
export interface Order { lang: Lang; classTime: string; cart: Cart; slot: string; payment: PaymentId }
export type SurveyKey = "likely" | "fee" | "usualPay" | "frequency";
export type SurveyAnswers = Partial<Record<SurveyKey | "comment", string>>;
export type SurveyFieldKey =
  | "lang" | "classTime" | "items" | "total" | "slot" | "spare" | "payment"
  | "likely" | "fee" | "usualPay" | "frequency" | "comment";
export interface SurveyConfig { formAction: string; fields: Record<SurveyFieldKey, string> }

export const MENU: MenuItem[] = [
  { id: "sandwich", emoji: "🥪", price: 45 },
  { id: "hotdog",   emoji: "🌭", price: 40 },
  { id: "riceball", emoji: "🍙", price: 30, popular: true },
  { id: "milktea",  emoji: "🧋", price: 35, popular: true },
  { id: "coffee",   emoji: "☕", price: 45 },
  { id: "water",    emoji: "💧", price: 20 },
];

// Seven simulated pay-at-pickup methods (demo only — no transaction).
export const PAYMENTS: { id: PaymentId }[] = [
  { id: "linepay" }, { id: "jkopay" }, { id: "easycard" }, { id: "icashpay" },
  { id: "applepay" }, { id: "card" }, { id: "cash" },
];

export const DEFAULT_CLASS_TIME = "12:15";
export const SLOT_OFFSETS = [10, 7, 3];   // minutes before class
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
  };
  const params = new URLSearchParams();
  for (const [key, entryId] of Object.entries(config.fields || {}) as [SurveyFieldKey, string][]) {
    if (entryId && key in values) params.set(entryId, values[key] ?? "");
  }
  return params;
}
