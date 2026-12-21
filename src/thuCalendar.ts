// CampusBite — Tunghai University (THU) 2026-2027 academic calendar.
// Source: THU 2026-2027 Academic Year Calendar (updated 2026-03-25).
// The group edits this file each school year. Dates are "YYYY-MM-DD"; "to" is inclusive.
//
// kind:
//   holiday      no class; stores use weekend hours
//   noAfternoon  no class from 12:00 onward
//   exam         midterm / final exam week (info note)
//   altLearning  alternative learning week (info note)
//   vacation     no regular classes; store hours may differ

export type CalendarKind = "holiday" | "noAfternoon" | "exam" | "altLearning" | "vacation";
export interface CalendarEntry { from: string; to?: string; kind: CalendarKind; en: string; zh: string }

export const CALENDAR_FIRST = "2026-08-01";
export const CALENDAR_LAST = "2027-07-31";

export const THU_CALENDAR: CalendarEntry[] = [
  // Vacations
  { from: "2026-08-01", to: "2026-09-13", kind: "vacation", en: "Summer vacation", zh: "暑假" },
  { from: "2027-01-18", to: "2027-02-21", kind: "vacation", en: "Winter vacation (incl. Chinese New Year)", zh: "寒假（含春節）" },
  { from: "2027-06-28", to: "2027-07-31", kind: "vacation", en: "Summer vacation", zh: "暑假" },

  // Holidays / no class — Fall 2026
  { from: "2026-09-25", kind: "holiday", en: "Mid-Autumn Festival", zh: "中秋節" },
  { from: "2026-09-28", kind: "holiday", en: "Teachers' Day", zh: "教師節" },
  { from: "2026-10-09", kind: "holiday", en: "Day off (adjusted)", zh: "調整放假" },
  { from: "2026-10-10", kind: "holiday", en: "National Day", zh: "國慶日" },
  { from: "2026-10-25", kind: "holiday", en: "Taiwan Restoration Day", zh: "臺灣光復節" },
  { from: "2026-10-26", kind: "holiday", en: "Day off (adjusted)", zh: "調整放假" },
  { from: "2026-10-29", kind: "holiday", en: "Sports Day", zh: "校運會" },
  { from: "2026-11-02", kind: "holiday", en: "THU Anniversary", zh: "校慶" },
  { from: "2026-11-28", kind: "holiday", en: "Local election day", zh: "地方選舉投票日" },
  { from: "2026-12-25", kind: "holiday", en: "Constitution Day / Christmas", zh: "行憲紀念日／聖誕節" },

  // Holidays / no class — Spring 2027
  { from: "2027-01-01", kind: "holiday", en: "New Year's Day", zh: "元旦" },
  { from: "2027-02-28", kind: "holiday", en: "Peace Memorial Day", zh: "和平紀念日" },
  { from: "2027-03-01", kind: "holiday", en: "Day off (adjusted)", zh: "調整放假" },
  { from: "2027-04-02", kind: "holiday", en: "Day off (adjusted)", zh: "調整放假" },
  { from: "2027-04-04", kind: "holiday", en: "Children's Day", zh: "兒童節" },
  { from: "2027-04-05", kind: "holiday", en: "Tomb-Sweeping Day", zh: "清明節（民族掃墓節）" },
  { from: "2027-04-06", kind: "holiday", en: "Day off (adjusted)", zh: "調整放假" },
  { from: "2027-04-07", kind: "holiday", en: "Self-Study Day", zh: "自主學習日" },
  { from: "2027-04-30", kind: "holiday", en: "Day off (adjusted)", zh: "調整放假" },
  { from: "2027-05-01", kind: "holiday", en: "Labor Day", zh: "勞動節" },
  { from: "2027-05-29", kind: "holiday", en: "Commencement", zh: "畢業典禮" },
  { from: "2027-06-09", kind: "holiday", en: "Dragon Boat Festival", zh: "端午節" },

  // No afternoon class
  { from: "2026-12-24", kind: "noAfternoon", en: "Christmas Eve", zh: "聖誕夜" },

  // Exam weeks
  { from: "2026-11-03", to: "2026-11-09", kind: "exam", en: "Midterm exam week", zh: "期中考週" },
  { from: "2026-12-26", to: "2026-12-31", kind: "exam", en: "Final exam week", zh: "期末考週" },
  { from: "2027-04-10", to: "2027-04-17", kind: "exam", en: "Midterm exam week", zh: "期中考週" },
  { from: "2027-06-05", to: "2027-06-12", kind: "exam", en: "Final exam week", zh: "期末考週" },

  // Alternative learning weeks
  { from: "2027-01-04", to: "2027-01-16", kind: "altLearning", en: "Alternative learning weeks", zh: "多元學習週" },
  { from: "2027-06-14", to: "2027-06-26", kind: "altLearning", en: "Alternative learning weeks", zh: "多元學習週" },
];
