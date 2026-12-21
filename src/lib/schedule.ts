// CampusBite — pure date / store-hours logic (no DOM).
import { CALENDAR_FIRST, CALENDAR_LAST, THU_CALENDAR, type CalendarEntry } from "../thuCalendar.ts";
import type { Hours, Store } from "../stores.ts";

export type DayType = "weekday" | "weekend" | "holiday" | "vacation" | "noAfternoon" | "outside";
export interface DayInfo { weekend: boolean; dayType: DayType; entries: CalendarEntry[] }
export type SlotStatus = "open" | "closing-soon" | "closed";
export const CLOSING_SOON_MIN = 30;

const pad = (n: number) => String(n).padStart(2, "0");
const toMin = (hhmm: string) => { const [h, m] = hhmm.split(":").map(Number); return h * 60 + m; };

export function isValidDate(s: unknown): s is string {
  if (typeof s !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
  const [y, m, d] = s.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return dt.getUTCFullYear() === y && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d;
}

export function todayISO(now: Date = new Date()): string {
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

/** 0 = Sunday … 6 = Saturday, independent of the device's time zone. */
export function weekdayOf(date: string): number {
  const [y, m, d] = date.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d)).getUTCDay();
}

function entriesOn(date: string): CalendarEntry[] {
  return THU_CALENDAR.filter(e => date >= e.from && date <= (e.to ?? e.from));
}

export function dayInfo(date: string, classTime: string): DayInfo {
  const wd = weekdayOf(date);
  const weekend = wd === 0 || wd === 6;
  const entries = entriesOn(date);
  const has = (k: CalendarEntry["kind"]) => entries.some(e => e.kind === k);
  let dayType: DayType;
  if (date < CALENDAR_FIRST || date > CALENDAR_LAST) dayType = "outside";
  else if (has("holiday")) dayType = "holiday";
  else if (has("vacation")) dayType = "vacation";
  else if (has("noAfternoon") && classTime >= "12:00") dayType = "noAfternoon";
  else if (weekend) dayType = "weekend";
  else dayType = "weekday";
  return { weekend, dayType, entries };
}

export function storeHours(store: Store, date: string): Hours {
  const wd = weekdayOf(date);
  const weekendHours = wd === 0 || wd === 6 || entriesOn(date).some(e => e.kind === "holiday");
  return weekendHours ? store.weekend : store.weekday;
}

export function slotStatus(store: Store, date: string, slot: string): SlotStatus {
  const { open, close } = storeHours(store, date);
  const s = toMin(slot);
  if (s < toMin(open) || s >= toMin(close)) return "closed";
  return toMin(close) - s <= CLOSING_SOON_MIN ? "closing-soon" : "open";
}

// Taipei noon of the date, so the weekday never shifts with the device's time zone.
const noonTaipei = (date: string) => new Date(`${date}T12:00:00+08:00`);

/** e.g. "Saturday" / "星期六". locale is an HTML lang such as "en" or "zh-Hant-TW". */
export function weekdayName(date: string, locale: string): string {
  return new Intl.DateTimeFormat(locale, { weekday: "long", timeZone: "Asia/Taipei" }).format(noonTaipei(date));
}

/** e.g. "Mon, 28 Dec" / "12月28日 週一". */
export function shortDate(date: string, locale: string): string {
  return new Intl.DateTimeFormat(locale.startsWith("zh") ? locale : "en-GB",
    { weekday: "short", day: "numeric", month: "short", timeZone: "Asia/Taipei" }).format(noonTaipei(date));
}
