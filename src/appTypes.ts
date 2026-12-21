import type { StringKey } from "./lib/i18n.ts";
import type { Cart, PaymentId, SurveyAnswers } from "./lib/logic.ts";
import type { StoreId } from "./stores.ts";

export type ScreenId =
  | "screen-home" | "screen-about" | "screen-menu" | "screen-review"
  | "screen-confirm" | "screen-survey" | "screen-thanks";

/** Translate in the current language. */
export type Tr = (key: StringKey, vars?: Record<string, string | number>) => string;

/** What is typed on the About screen; kept until it is saved or the order is reset. */
export interface AboutDraft {
  nickname: string;
  date: string;             // YYYY-MM-DD; "" when the student cleared it
  time: string;
  store: StoreId | null;
  dateError: boolean;
  timeError: boolean;
  storeError: boolean;
}

export interface OrderState {
  nickname: string;
  classDate: string;        // YYYY-MM-DD
  classTime: string;
  store: StoreId | null;   // null until chosen on About
  cart: Cart;
  slot: string | null;      // chosen pickup slot; null = first slot for the class time
  payment: PaymentId;
  code: string | null;      // pickup code, set when the order is confirmed
  survey: SurveyAnswers;
}
