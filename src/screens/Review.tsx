import { useEffect, useRef } from "react";
import type { OrderState, Tr } from "../appTypes.ts";
import { HTML_LANG, type Lang } from "../lib/i18n.ts";
import { MENU, ORDER_PAYMENTS, cartLines, cartTotal, minutesToSpare, pickupSlots, type PaymentId } from "../lib/logic.ts";
import { shortDate, slotStatus, storeHours } from "../lib/schedule.ts";
import { STORES, storeById, type StoreId } from "../stores.ts";
import OrderLines, { nt } from "../components/OrderLines.tsx";
import RadioGroup from "../components/RadioGroup.tsx";
import StoreName from "../components/StoreName.tsx";

interface Props {
  T: Tr;
  lang: Lang;
  order: OrderState & { store: StoreId };
  slot: string | null;                // the effective slot: the chosen one if not closed, else the first open one
  onSlot: (slot: string) => void;
  onStore: (store: StoreId) => void;
  onPayment: (payment: PaymentId) => void;
  onBack: () => void;
  onEditDetails: () => void;
  onEditCart: () => void;
  onConfirm: () => void;
}

export default function Review({ T, lang, order, slot, onSlot, onStore, onPayment, onBack, onEditDetails, onEditCart, onConfirm }: Props) {
  const store = storeById(order.store);
  const slots = pickupSlots(order.classTime);
  const status = (st: typeof store, s: string) => slotStatus(st, order.classDate, s);
  const firstOpen = slots.find(s => status(store, s) !== "closed");
  const allClosed = firstOpen === undefined;
  const suggestion = allClosed ? STORES.find(st => st.id !== store.id && slots.some(s => status(st, s) !== "closed")) : undefined;
  const closingSoon = slot !== null && status(store, slot) === "closing-soon";
  // After "pick up at … instead" the button disappears; move focus to the pickup time it made available.
  const focusSlot = useRef(false);
  useEffect(() => {
    if (!focusSlot.current) return;
    focusSlot.current = false;
    document.querySelector<HTMLInputElement>('#slot-fieldset input[name="slot"]:checked')?.focus();
  });
  const heated = cartLines(order.cart).some(l => MENU.find(m => m.id === l.id)?.prep === "heat");

  return (
    <section className="screen active" id="screen-review" aria-labelledby="review-h">
      <div className="nav-row">
        <button type="button" className="back-btn" aria-label={T("back.toMenu")} onClick={onBack}>{T("back")}</button>
      </div>
      <h2 className="screen-title" id="review-h" tabIndex={-1}>{T("review.title")}</h2>

      <div className="name-chip">
        <span className="label">{T("review.nameOnOrder")}</span> <span id="review-name">{order.nickname || T("review.noNickname")}</span>
      </div>

      <p className="section-label">{T("review.items")}</p>
      <OrderLines id="review-items" cart={order.cart} T={T} />
      <div className="total-line">
        <span>{T("review.total")}</span>
        <span id="review-total">{nt(cartTotal(order.cart))}</span>
      </div>

      <div style={{ display: "flex", gap: 10, marginTop: 12 }}>
        <button type="button" className="link-btn" id="btn-edit-details" onClick={onEditDetails}>{T("review.editDetails")}</button>
        <button type="button" className="link-btn" onClick={onEditCart}>{T("review.editCart")}</button>
      </div>

      <p className="section-label">{T("review.pickup")}</p>
      <div className="detail-row">
        <span className="icon" aria-hidden="true">🏪</span>
        <span id="review-store"><StoreName store={store} /></span>
      </div>
      <div className="detail-row">
        <span className="icon" aria-hidden="true">📅</span>
        <span id="review-date">{shortDate(order.classDate, HTML_LANG[lang])} · {T("review.classAt", { time: order.classTime })}</span>
      </div>

      <form id="slot-form" style={{ marginTop: 8 }} onSubmit={e => e.preventDefault()}>
        <fieldset id="slot-fieldset">
          <legend>{T("review.chooseTime")}</legend>
          <RadioGroup name="slot" checked={slot} onChange={onSlot}
            options={slots.map((s, i) => {
              const closed = status(store, s) === "closed";
              const label = closed ? T("review.closed", { time: s }) : s === firstOpen ? T("review.earliest", { time: s }) : s;
              return { id: `slot-${i}`, value: s, label, disabled: closed };
            })} />
        </fieldset>
      </form>

      {slot !== null && (
        <div className="fit-verdict" id="fit-verdict" role="status">
          <span className="icon" aria-hidden="true">🕐</span>
          <span id="fit-verdict-text">{T("review.spare", { n: minutesToSpare(slot, order.classTime), time: order.classTime })}</span>
        </div>
      )}
      {closingSoon && (
        <div className="callout-amber" id="closing-soon">⚠️ {T("review.closingSoon", { time: storeHours(store, order.classDate).close })}</div>
      )}
      {allClosed && (
        <div className="callout-red" id="all-closed" role="alert">
          <p>{T("review.allClosed", { store: store.nameZh })}</p>
          {suggestion && (
            <button type="button" className="btn btn-outline" id="btn-switch-store" onClick={() => { focusSlot.current = true; onStore(suggestion.id); }}>
              {T("review.switchStore", { store: suggestion.nameZh })}
            </button>
          )}
        </div>
      )}
      {heated && <p className="note-italic" id="heat-note">{T("review.heatNote")}</p>}

      <p className="section-label">{T("review.payment")}</p>
      <form id="payment-form" onSubmit={e => e.preventDefault()}>
        <fieldset id="payment-fieldset">
          <legend>{T("review.payLegend")}</legend>
          <RadioGroup name="payment" checked={order.payment} onChange={v => onPayment(v as PaymentId)}
            options={ORDER_PAYMENTS.map(p => ({ id: `pay-${p.id}`, value: p.id, label: T(`pay.${p.id}`) }))} />
        </fieldset>
      </form>
      <p className="note-italic" id="pay-ahead-note">{T("review.payAhead")}</p>

      <div className="callout-amber">{T("review.callout")}</div>

      <button type="button" className="btn btn-green" id="btn-confirm" disabled={slot === null} onClick={onConfirm}>{T("review.confirm")}</button>
    </section>
  );
}
