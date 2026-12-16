// CampusBite — pure order logic (no DOM). Shared by the browser and Node tests.
// SAMPLE DATA — fictional 7-Eleven-style menu, illustrative NT$ prices.
// Item and payment names live in js/i18n.js under "item.<id>" and "pay.<id>".

const MENU = [
  { id: "sandwich", emoji: "🥪", price: 45 },
  { id: "hotdog",   emoji: "🌭", price: 40 },
  { id: "riceball", emoji: "🍙", price: 30, popular: true },
  { id: "milktea",  emoji: "🧋", price: 35, popular: true },
  { id: "coffee",   emoji: "☕", price: 45 },
  { id: "water",    emoji: "💧", price: 20 },
];

// Seven simulated pay-at-pickup methods (demo only — no transaction).
const PAYMENTS = [
  { id: "linepay" }, { id: "jkopay" }, { id: "easycard" }, { id: "icashpay" },
  { id: "applepay" }, { id: "card" }, { id: "cash" },
];

const DEFAULT_CLASS_TIME = "12:15";
const SLOT_OFFSETS = [10, 7, 3];   // minutes before class
const MINUTES_SAVED = 8;           // illustrative estimate shown on confirmation
const DAY_MIN = 24 * 60;

function isValidTime(s) {
  return typeof s === "string" && /^([01]\d|2[0-3]):[0-5]\d$/.test(s);
}

function toMin(hhmm) {
  const [h, m] = hhmm.split(":").map(Number);
  return h * 60 + m;
}

function fromMin(min) {
  const m = ((min % DAY_MIN) + DAY_MIN) % DAY_MIN;
  const pad = n => String(n).padStart(2, "0");
  return pad(Math.floor(m / 60)) + ":" + pad(m % 60);
}

function pickupSlots(classTime) {
  const c = toMin(classTime);
  return SLOT_OFFSETS.map(off => fromMin(c - off));
}

function minutesToSpare(slot, classTime) {
  return (toMin(classTime) - toMin(slot) + DAY_MIN) % DAY_MIN;
}

function cartLines(cart) {
  return MENU.filter(m => (cart[m.id] || 0) > 0)
    .map(m => ({ ...m, qty: cart[m.id], subtotal: m.price * cart[m.id] }));
}

function cartTotal(cart) { return cartLines(cart).reduce((s, l) => s + l.subtotal, 0); }
function cartCount(cart) { return cartLines(cart).reduce((s, l) => s + l.qty, 0); }

function pickupCode(rand = Math.random) {
  return "7E-" + (1000 + Math.floor(rand() * 9000));
}

// Builds the Google Form body. Never includes the nickname.
function buildSubmission(order, survey, config) {
  if (!config || !config.formAction) return null;
  const values = {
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
  for (const [key, entryId] of Object.entries(config.fields || {})) {
    if (entryId && key in values) params.set(entryId, values[key] == null ? "" : String(values[key]));
  }
  return params;
}

if (typeof module !== "undefined") {
  module.exports = {
    MENU, PAYMENTS, DEFAULT_CLASS_TIME, SLOT_OFFSETS, MINUTES_SAVED,
    isValidTime, toMin, fromMin, pickupSlots, minutesToSpare,
    cartLines, cartTotal, cartCount, pickupCode, buildSubmission,
  };
}
