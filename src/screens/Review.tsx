import type { OrderState, Tr } from "../appTypes.ts";
import { PAYMENTS, cartTotal, minutesToSpare, pickupSlots, type PaymentId } from "../lib/logic.ts";
import OrderLines, { nt } from "../components/OrderLines.tsx";
import RadioGroup from "../components/RadioGroup.tsx";

interface Props {
  T: Tr;
  order: OrderState;
  slot: string;                       // the effective slot (order.slot or the first one)
  onSlot: (slot: string) => void;
  onPayment: (payment: PaymentId) => void;
  onBack: () => void;
  onEditDetails: () => void;
  onEditCart: () => void;
  onConfirm: () => void;
}

export default function Review({ T, order, slot, onSlot, onPayment, onBack, onEditDetails, onEditCart, onConfirm }: Props) {
  const slots = pickupSlots(order.classTime);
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
        <span><span className="label">{T("review.store")}</span> · <span>{T("review.storeWhere")}</span></span>
      </div>

      <form id="slot-form" style={{ marginTop: 8 }} onSubmit={e => e.preventDefault()}>
        <fieldset id="slot-fieldset">
          <legend>{T("review.chooseTime")}</legend>
          <RadioGroup name="slot" checked={slot} onChange={onSlot}
            options={slots.map((s, i) => ({ id: `slot-${i}`, value: s, label: i === 0 ? T("review.earliest", { time: s }) : s }))} />
        </fieldset>
      </form>

      <div className="fit-verdict" id="fit-verdict" role="status">
        <span className="icon" aria-hidden="true">🕐</span>
        <span id="fit-verdict-text">{T("review.spare", { n: minutesToSpare(slot, order.classTime), time: order.classTime })}</span>
      </div>

      <p className="section-label">{T("review.payment")}</p>
      <form id="payment-form" onSubmit={e => e.preventDefault()}>
        <fieldset id="payment-fieldset">
          <legend>{T("review.payLegend")}</legend>
          <RadioGroup name="payment" checked={order.payment} onChange={v => onPayment(v as PaymentId)}
            options={PAYMENTS.map(p => ({ id: `pay-${p.id}`, value: p.id, label: T(`pay.${p.id}`) }))} />
        </fieldset>
      </form>
      <p className="note-italic">{T("review.payNote")}</p>

      <div className="callout-amber">{T("review.callout")}</div>

      <button type="button" className="btn btn-green" id="btn-confirm" onClick={onConfirm}>{T("review.confirm")}</button>
    </section>
  );
}
