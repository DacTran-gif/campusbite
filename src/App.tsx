import { useCallback, useEffect, useRef, useState } from "react";
import type { AboutDraft, OrderState, ScreenId, Tr } from "./appTypes.ts";
import { HTML_LANG, t, type Lang } from "./lib/i18n.ts";
import {
  DEFAULT_CLASS_TIME, buildSubmission, cartCount, pickupCode, pickupSlots,
  type ItemId, type SurveyConfig, type SurveyKey,
} from "./lib/logic.ts";
import { todayISO } from "./lib/schedule.ts";
import { SURVEY_CONFIG } from "./surveyConfig.ts";
import type { StoreId } from "./stores.ts";
import TopBar from "./components/TopBar.tsx";
import Home from "./screens/Home.tsx";
import About from "./screens/About.tsx";
import Menu from "./screens/Menu.tsx";
import Review from "./screens/Review.tsx";
import Confirm from "./screens/Confirm.tsx";
import Survey, { QUESTIONS } from "./screens/Survey.tsx";
import Thanks from "./screens/Thanks.tsx";

declare global {
  interface Window { __TEST_SURVEY_CONFIG__?: SurveyConfig }   // set by the browser tests
}

const SEND_TIMEOUT_MS = 8000;

const freshOrder = (): OrderState => ({
  nickname: "",
  classDate: todayISO(),
  classTime: DEFAULT_CLASS_TIME,
  store: null,
  cart: {},
  slot: null,
  payment: "linepay",
  code: null,
  survey: {},
});

const freshDraft = (): AboutDraft => ({
  nickname: "", date: todayISO(), time: DEFAULT_CLASS_TIME, store: null,
  dateError: false, timeError: false, storeError: false,
});

/** The chosen pickup slot, or the first slot for the class time. */
function effectiveSlot(order: OrderState): string {
  const slots = pickupSlots(order.classTime);
  return order.slot && slots.includes(order.slot) ? order.slot : slots[0];
}

/** Where a back/forward gesture may land, given the current order. */
function allowedScreen(target: ScreenId, order: OrderState): ScreenId {
  const hasOrder = cartCount(order.cart) > 0 && order.store !== null;
  if (target === "screen-thanks") return "screen-home";
  if ((target === "screen-review" || target === "screen-confirm" || target === "screen-survey") && !hasOrder) return "screen-home";
  if ((target === "screen-confirm" || target === "screen-survey") && !order.code) return "screen-review";
  return target;
}

export default function App() {
  const [lang, setLang] = useState<Lang>(() =>
    (navigator.language || "").toLowerCase().startsWith("zh") ? "zh" : "en");
  const [order, setOrder] = useState<OrderState>(freshOrder);
  const [screen, setScreen] = useState<ScreenId>("screen-home");
  const [navCount, setNavCount] = useState(0);   // bumps on every navigation, even to the screen already showing
  const [editingDetails, setEditingDetails] = useState(false);
  const [draft, setDraft] = useState<AboutDraft>(freshDraft);
  const [surveyError, setSurveyError] = useState<SurveyKey | null>(null);
  const [sending, setSending] = useState(false);
  const sendingRef = useRef(false);   // blocks a second send before React re-renders

  // Refs let the popstate listener (registered once) see the current values.
  const orderRef = useRef(order);
  const screenRef = useRef(screen);
  orderRef.current = order;
  screenRef.current = screen;

  const T: Tr = (key, vars) => t(lang, key, vars);

  useEffect(() => {
    document.documentElement.lang = HTML_LANG[lang];
    document.title = t(lang, "app.name");   // the tab shows just the logo and the name
  }, [lang]);

  // Every screen change is a browser history entry, so the phone's back gesture
  // moves between screens instead of leaving the site.
  const go = useCallback((id: ScreenId, { push = true }: { push?: boolean } = {}) => {
    screenRef.current = id;
    setScreen(id);
    setNavCount(n => n + 1);
    if (push) history.pushState({ screen: id }, "");
  }, []);

  const resetOrder = useCallback(() => {
    const fresh = freshOrder();
    orderRef.current = fresh;
    setOrder(fresh);
    setEditingDetails(false);
    setDraft(freshDraft());
    setSurveyError(null);
  }, []);

  useEffect(() => {
    history.replaceState({ screen: "screen-home" }, "");
    // The app scrolls to the top on every screen change itself; without this the browser
    // restores an old scroll position after a back/forward gesture and undoes it.
    history.scrollRestoration = "manual";
    const onPop = (e: PopStateEvent) => {
      const target: ScreenId = (e.state && e.state.screen) || "screen-home";
      let current = orderRef.current;
      if (screenRef.current === "screen-thanks") {   // finished: never reopen the sent survey
        resetOrder();
        current = orderRef.current;
      }
      if (target !== "screen-about") setEditingDetails(false);
      const allowed = allowedScreen(target, current);
      if (allowed !== target) history.replaceState({ screen: allowed }, "");
      go(allowed, { push: false });
    };
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, [go, resetOrder]);

  // After every navigation (not on first load): scroll up and focus the screen's heading.
  // Keyed on navCount, so a back gesture redirected to the screen already showing still does it,
  // and React StrictMode's double effect run in development does nothing on first load.
  useEffect(() => {
    if (navCount === 0) return;
    window.scrollTo(0, 0);
    document.querySelector<HTMLElement>(`#${screen} [tabindex="-1"]`)?.focus();
  }, [screen, navCount]);

  const update = (patch: Partial<OrderState>) => setOrder(o => ({ ...o, ...patch }));

  function changeQty(id: ItemId, delta: 1 | -1) {
    setOrder(o => {
      const qty = Math.max(0, (o.cart[id] || 0) + delta);
      const cart = { ...o.cart, [id]: qty };
      if (qty === 0) delete cart[id];
      return { ...o, cart };
    });
  }

  function submitAbout(nickname: string, classDate: string, classTime: string, store: StoreId) {
    setOrder(o => ({ ...o, nickname, classDate, classTime, store, slot: classTime === o.classTime ? o.slot : null }));
    if (editingDetails) {
      setEditingDetails(false);
      go("screen-review");
    } else {
      go("screen-menu");
    }
  }

  function confirmOrder() {
    if (cartCount(order.cart) === 0) return;
    update({ slot: effectiveSlot(order), code: pickupCode() });
    go("screen-confirm");
  }

  function answer(key: SurveyKey | "comment", value: string) {
    setOrder(o => ({ ...o, survey: { ...o.survey, [key]: value } }));
    if (key !== "comment" && surveyError === key) setSurveyError(null);
  }

  async function sendSurvey() {
    if (sendingRef.current) return;
    const current = orderRef.current;
    const missing = QUESTIONS.find(q => !current.survey[q.name])?.name ?? null;
    setSurveyError(missing);
    if (missing) {
      document.querySelector<HTMLInputElement>(`input[name="${missing}"]`)?.focus();
      return;
    }
    sendingRef.current = true;
    setSending(true);
    // Trim only what is sent; the comment box keeps exactly what the student typed.
    const survey = { ...current.survey, comment: (current.survey.comment || "").trim() };

    const config = window.__TEST_SURVEY_CONFIG__ ?? SURVEY_CONFIG;
    const body = current.store && buildSubmission(
      { lang, classDate: current.classDate, classTime: current.classTime, store: current.store, cart: current.cart, slot: effectiveSlot(current), payment: current.payment },
      survey, config);
    if (body) {
      const ctrl = new AbortController();
      const timer = setTimeout(() => ctrl.abort(), SEND_TIMEOUT_MS);
      try {
        await fetch(config.formAction, { method: "POST", mode: "no-cors", body, signal: ctrl.signal });
      } catch {
        // Sending failed (offline, blocked, timed out): the student still gets the thank-you screen.
      } finally {
        clearTimeout(timer);
      }
    }
    sendingRef.current = false;
    setSending(false);
    // Only move on if the student is still on the survey (they may have gone back meanwhile).
    if (screenRef.current === "screen-survey") go("screen-thanks");
  }

  function restart() {
    resetOrder();
    go("screen-home");
  }

  let content;
  switch (screen) {
    case "screen-home":
      content = <Home T={T} onStart={() => go("screen-about")} />;
      break;
    case "screen-about":
      content = <About T={T} lang={lang} draft={draft} editing={editingDetails}
                       onDraft={patch => setDraft(d => ({ ...d, ...patch }))} onBack={() => go("screen-home")} onSubmit={submitAbout} />;
      break;
    case "screen-menu":
      content = <Menu T={T} cart={order.cart} onChange={changeQty} onBack={() => go("screen-about")}
                      onReview={() => { if (cartCount(order.cart) > 0) go("screen-review"); }} />;
      break;
    case "screen-review":
      content = <Review T={T} order={order} slot={effectiveSlot(order)}
                        onSlot={slot => update({ slot })} onPayment={payment => update({ payment })}
                        onBack={() => go("screen-menu")} onEditCart={() => go("screen-menu")}
                        onEditDetails={() => {
                          setDraft({
                            nickname: order.nickname, date: order.classDate, time: order.classTime, store: order.store,
                            dateError: false, timeError: false, storeError: false,
                          });
                          setEditingDetails(true);
                          go("screen-about");
                        }}
                        onConfirm={confirmOrder} />;
      break;
    case "screen-confirm":
      content = <Confirm T={T} order={order} onFeedback={() => go("screen-survey")} onRestart={restart} />;
      break;
    case "screen-survey":
      content = <Survey T={T} answers={order.survey} error={surveyError} sending={sending}
                        onAnswer={answer} onSend={sendSurvey} onBack={() => go("screen-confirm")} />;
      break;
    case "screen-thanks":
      content = <Thanks T={T} onRestart={restart} />;
      break;
  }

  return (
    <div className="phone">
      <TopBar T={T} onToggleLang={() => setLang(l => (l === "en" ? "zh" : "en"))} />
      <main>{content}</main>
    </div>
  );
}
