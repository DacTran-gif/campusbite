import type { StringKey } from "./lib/i18n.ts";
import type { Cart, PaymentId, SurveyAnswers } from "./lib/logic.ts";

export type ScreenId =
  | "screen-home" | "screen-about" | "screen-menu" | "screen-review"
  | "screen-confirm" | "screen-survey" | "screen-thanks";

/** Translate in the current language. */
export type Tr = (key: StringKey, vars?: Record<string, string | number>) => string;

export interface OrderState {
  nickname: string;
  classTime: string;
  cart: Cart;
  slot: string | null;      // chosen pickup slot; null = first slot for the class time
  payment: PaymentId;
  code: string | null;      // pickup code, set when the order is confirmed
  survey: SurveyAnswers;
}
