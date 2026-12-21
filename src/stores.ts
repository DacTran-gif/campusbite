// CampusBite — the campus 7-Eleven stores students can pick up from.
// The group edits this file. No app code needs to change.
//
// Hours are "HH:MM" (24-hour). "weekend" hours are also used on school holidays.
// verified: false shows "Hours from the school's list; not yet checked at the counter."
// When someone has checked a store's hours at the counter, correct them here
// and set verified: true.
//
// Sources (found by web search, December 2026): THU 113-2 campus store hours table,
// Student Affairs and Meal Committee pages. Where they disagree, the EARLIER
// closing time is used, so the site never promises a pickup when a store may be closed:
//   管院門市      weekday close 21:30 (another source: 22:00)
//   校友會館門市  weekday close 21:00 (another source: 22:00); weekend close 17:00 (another: 22:00)
// The English names are ours; 7-Eleven publishes none. 東儷 is transliterated as Dongli.

export type StoreId = "mgmt" | "alumni" | "dongli";
export interface Hours { open: string; close: string }
export interface Store {
  id: StoreId;
  nameZh: string;   // as on the shop sign; shown in both languages
  nameEn: string;   // English line; shown in both languages
  weekday: Hours;
  weekend: Hours;   // Saturday, Sunday and school holidays
  verified: boolean;
}

export const STORES: Store[] = [
  { id: "mgmt",   nameZh: "7-ELEVEN 管院門市",     nameEn: "Management College Store",
    weekday: { open: "07:30", close: "21:30" }, weekend: { open: "08:00", close: "15:00" }, verified: false },
  { id: "alumni", nameZh: "7-ELEVEN 校友會館門市", nameEn: "Alumni Hall Store",
    weekday: { open: "07:30", close: "21:00" }, weekend: { open: "08:30", close: "17:00" }, verified: false },
  { id: "dongli", nameZh: "7-ELEVEN 東儷門市",     nameEn: "Dongli Store",
    weekday: { open: "07:00", close: "23:00" }, weekend: { open: "08:00", close: "23:00" }, verified: false },
];

export function isStoreId(s: unknown): s is StoreId {
  return STORES.some(st => st.id === s);
}

export function storeById(id: StoreId): Store {
  const s = STORES.find(st => st.id === id);
  if (!s) throw new Error(`Unknown store: ${id}`);
  return s;
}
