import { useCallback, useEffect, useRef, useState } from "react";
import type { OrderState, ScreenId, Tr } from "./appTypes.ts";
import { HTML_LANG, t, type Lang } from "./lib/i18n.ts";
import { DEFAULT_CLASS_TIME, cartCount, pickupCode, pickupSlots, type ItemId } from "./lib/logic.ts";
import TopBar from "./components/TopBar.tsx";
import Home from "./screens/Home.tsx";
import About from "./screens/About.tsx";
import Menu from "./screens/Menu.tsx";
import Review from "./screens/Review.tsx";
import Confirm from "./screens/Confirm.tsx";

const freshOrder = (): OrderState => ({
  nickname: "",
  classTime: DEFAULT_CLASS_TIME,
  cart: {},
  slot: null,
  payment: "linepay",
  code: null,
  survey: {},
});

/** The chosen pickup slot, or the first slot for the class time. */
function effectiveSlot(order: OrderState): string {
  const slots = pickupSlots(order.classTime);
  return order.slot && slots.includes(order.slot) ? order.slot : slots[0];
}

/** Where a back/forward gesture may land, given the current order. */
function allowedScreen(target: ScreenId, order: OrderState): ScreenId {
  const hasOrder = cartCount(order.cart) > 0;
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
  const [editingDetails, setEditingDetails] = useState(false);

  // Refs let the popstate listener (registered once) see the current values.
  const orderRef = useRef(order);
  const screenRef = useRef(screen);
  orderRef.current = order;
  screenRef.current = screen;

  const T: Tr = (key, vars) => t(lang, key, vars);

  useEffect(() => {
    document.documentElement.lang = HTML_LANG[lang];
    document.title = t(lang, "app.name") + " — " + t(lang, "home.headline");
  }, [lang]);

  // Every screen change is a browser history entry, so the phone's back gesture
  // moves between screens instead of leaving the site.
  const go = useCallback((id: ScreenId, { push = true }: { push?: boolean } = {}) => {
    screenRef.current = id;
    setScreen(id);
    if (push) history.pushState({ screen: id }, "");
  }, []);

  const resetOrder = useCallback(() => {
    const fresh = freshOrder();
    orderRef.current = fresh;
    setOrder(fresh);
    setEditingDetails(false);
  }, []);

  useEffect(() => {
    history.replaceState({ screen: "screen-home" }, "");
    const onPop = (e: PopStateEvent) => {
      const target: ScreenId = (e.state && e.state.screen) || "screen-home";
      let current = orderRef.current;
      if (screenRef.current === "screen-thanks") {   // finished: never reopen the sent survey
        current = freshOrder();
        orderRef.current = current;
        setOrder(current);
      }
      if (target !== "screen-about") setEditingDetails(false);
      const allowed = allowedScreen(target, current);
      if (allowed !== target) history.replaceState({ screen: allowed }, "");
      go(allowed, { push: false });
    };
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, [go]);

  // On every screen change (not the first paint): scroll up and focus the screen's heading.
  const firstPaint = useRef(true);
  useEffect(() => {
    if (firstPaint.current) { firstPaint.current = false; return; }
    window.scrollTo(0, 0);
    document.querySelector<HTMLElement>(`#${screen} [tabindex="-1"]`)?.focus();
  }, [screen]);

  const update = (patch: Partial<OrderState>) => setOrder(o => ({ ...o, ...patch }));

  function changeQty(id: ItemId, delta: 1 | -1) {
    setOrder(o => {
      const qty = Math.max(0, (o.cart[id] || 0) + delta);
      const cart = { ...o.cart, [id]: qty };
      if (qty === 0) delete cart[id];
      return { ...o, cart };
    });
  }

  function submitAbout(nickname: string, classTime: string) {
    setOrder(o => ({ ...o, nickname, classTime, slot: classTime === o.classTime ? o.slot : null }));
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
      content = <About T={T} nickname={order.nickname} classTime={order.classTime} editing={editingDetails}
                       onBack={() => go("screen-home")} onSubmit={submitAbout} />;
      break;
    case "screen-menu":
      content = <Menu T={T} cart={order.cart} onChange={changeQty} onBack={() => go("screen-about")}
                      onReview={() => { if (cartCount(order.cart) > 0) go("screen-review"); }} />;
      break;
    case "screen-review":
      content = <Review T={T} order={order} slot={effectiveSlot(order)}
                        onSlot={slot => update({ slot })} onPayment={payment => update({ payment })}
                        onBack={() => go("screen-menu")} onEditCart={() => go("screen-menu")}
                        onEditDetails={() => { setEditingDetails(true); go("screen-about"); }}
                        onConfirm={confirmOrder} />;
      break;
    case "screen-confirm":
      content = <Confirm T={T} order={order} onFeedback={() => go("screen-survey")} onRestart={restart} />;
      break;
    default:
      content = null;
  }

  return (
    <div className="phone" role="application" aria-label={T("app.aria")}>
      <TopBar T={T} onToggleLang={() => setLang(l => (l === "en" ? "zh" : "en"))} />
      {content}
    </div>
  );
}
