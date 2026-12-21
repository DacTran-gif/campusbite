import { test, expect } from "vitest";
import { dayInfo, storeHours, slotStatus, isValidDate, todayISO, CLOSING_SOON_MIN } from "./schedule.ts";
import { STORES, storeById } from "../stores.ts";
import { THU_CALENDAR, CALENDAR_FIRST, CALENDAR_LAST } from "../thuCalendar.ts";

test("day types from the THU 2026-27 calendar", () => {
  expect(dayInfo("2026-12-21", "12:15").dayType).toBe("weekday");
  expect(dayInfo("2026-12-25", "12:15").dayType).toBe("holiday");
  expect(dayInfo("2027-01-20", "12:15").dayType).toBe("vacation");
  expect(dayInfo("2027-02-05", "12:15").dayType).toBe("vacation");   // Chinese New Year, inside winter vacation
  expect(dayInfo("2027-08-15", "12:15").dayType).toBe("outside");
});

test("a Saturday in final exam week is a weekend with an exam note", () => {
  const d = dayInfo("2026-12-26", "12:15");
  expect(d.dayType).toBe("weekend");
  expect(d.weekend).toBe(true);
  expect(d.entries.some(e => e.kind === "exam")).toBe(true);
});

test("no afternoon class on 24 Dec applies from 12:00", () => {
  expect(dayInfo("2026-12-24", "13:00").dayType).toBe("noAfternoon");
  expect(dayInfo("2026-12-24", "12:00").dayType).toBe("noAfternoon");
  expect(dayInfo("2026-12-24", "10:00").dayType).toBe("weekday");
});

test("store hours follow weekday, weekend and holiday", () => {
  const mgmt = storeById("mgmt");
  expect(storeHours(mgmt, "2026-12-21")).toEqual({ open: "07:30", close: "21:30" });
  expect(storeHours(mgmt, "2026-12-26")).toEqual({ open: "08:00", close: "15:00" });
  expect(storeHours(mgmt, "2026-12-25")).toEqual({ open: "08:00", close: "15:00" });   // Friday holiday
  expect(storeHours(storeById("alumni"), "2026-12-21")).toEqual({ open: "07:30", close: "21:00" });
  expect(storeHours(storeById("dongli"), "2026-12-27")).toEqual({ open: "08:00", close: "23:00" });
});

test("slot status: open, closing soon, closed", () => {
  const mgmt = storeById("mgmt");
  expect(CLOSING_SOON_MIN).toBe(30);
  expect(slotStatus(mgmt, "2026-12-21", "12:00")).toBe("open");
  expect(slotStatus(mgmt, "2026-12-21", "20:59")).toBe("open");
  expect(slotStatus(mgmt, "2026-12-21", "21:00")).toBe("closing-soon");
  expect(slotStatus(mgmt, "2026-12-21", "21:30")).toBe("closed");
  expect(slotStatus(mgmt, "2026-12-21", "07:29")).toBe("closed");
  expect(slotStatus(mgmt, "2026-12-21", "07:30")).toBe("open");
  expect(slotStatus(mgmt, "2026-12-26", "14:40")).toBe("closing-soon");
  expect(slotStatus(mgmt, "2026-12-26", "15:00")).toBe("closed");
});

test("isValidDate accepts only real YYYY-MM-DD dates", () => {
  expect(isValidDate("2026-12-21")).toBe(true);
  expect(isValidDate("2028-02-29")).toBe(true);
  for (const bad of ["", "2026-02-30", "2026-13-01", "21/12/2026", "2026-1-5", undefined]) expect(isValidDate(bad)).toBe(false);
});

test("todayISO uses the device's local date", () =>
  expect(todayISO(new Date(2026, 11, 21, 23, 30))).toBe("2026-12-21"));

test("stores: three campus stores, all still to be checked at the counter", () => {
  expect(STORES.map(s => [s.id, s.nameZh, s.nameEn])).toEqual([
    ["mgmt", "7-ELEVEN 管院門市", "Management College Store"],
    ["alumni", "7-ELEVEN 校友會館門市", "Alumni Hall Store"],
    ["dongli", "7-ELEVEN 東儷門市", "Dongli Store"],
  ]);
  for (const s of STORES) expect(s.verified).toBe(false);
});

test("calendar entries are valid and inside the school year", () => {
  for (const e of THU_CALENDAR) {
    expect(isValidDate(e.from), e.from).toBe(true);
    if (e.to) { expect(isValidDate(e.to), e.to).toBe(true); expect(e.from <= e.to, e.from).toBe(true); }
    expect(e.from >= CALENDAR_FIRST && (e.to ?? e.from) <= CALENDAR_LAST, e.from).toBe(true);
    expect(e.en.trim() && e.zh.trim()).toBeTruthy();
  }
});
