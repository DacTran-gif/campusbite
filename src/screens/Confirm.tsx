import type { OrderState, Tr } from "../appTypes.ts";
import { MINUTES_SAVED, cartTotal } from "../lib/logic.ts";
import OrderLines, { nt } from "../components/OrderLines.tsx";

interface Props {
  T: Tr;
  order: OrderState;
  onFeedback: () => void;
  onRestart: () => void;
}

export default function Confirm({ T, order, onFeedback, onRestart }: Props) {
  return (
    <section className="screen active" id="screen-confirm" aria-labelledby="confirm-h">
      <div className="confirm-wrap">
        <svg className="checkmark" viewBox="0 0 100 100" role="img" aria-label={T("confirm.check")}>
          <circle cx="50" cy="50" r="40" />
          <path d="M30 52 L45 66 L72 36" />
        </svg>

        <h2 className="headline" id="confirm-h" tabIndex={-1} style={{ fontSize: "1.35rem" }}>{T("confirm.title")}</h2>
        <p className="subhead">{T("confirm.sub")}</p>

        <div className="pickup-hero">
          <div className="code-label">{T("confirm.codeLabel")}</div>
          <div className="code" id="confirm-code">{order.code}</div>
          <div className="hero-row">
            <span aria-hidden="true">🕐</span>
            <span><span>{T("confirm.collectAt")}</span> <span id="confirm-time">{order.slot}</span></span>
          </div>
          <div className="hero-row">
            <span aria-hidden="true">🏪</span>
            <span>{T("confirm.where")}</span>
          </div>
          <div className="hero-sub">{T("confirm.show")}</div>
        </div>

        <p className="saved-line" id="confirm-saved">{T("confirm.saved", { n: MINUTES_SAVED })}</p>

        <div className="receipt">
          <div className="r-head">{T("confirm.receipt")}</div>
          <div className="detail-row" style={{ padding: "4px 0" }}>
            <span className="icon" aria-hidden="true">👤</span>
            <span><span className="label">{T("confirm.name")}</span> <span id="confirm-name">{order.nickname || T("review.noNickname")}</span></span>
          </div>
          <div style={{ marginTop: 6 }}><OrderLines id="confirm-items" cart={order.cart} T={T} /></div>
          <div className="total-line" style={{ fontSize: "1rem" }}>
            <span>{T("confirm.total")}</span>
            <span id="confirm-total">{nt(cartTotal(order.cart))}</span>
          </div>
          <div className="detail-row" style={{ padding: "6px 0 0" }}>
            <span className="icon" aria-hidden="true">💳</span>
            <span><span className="label">{T("confirm.payment")}</span> <span id="confirm-payment">{T(`pay.${order.payment}`)}</span> <span style={{ color: "var(--text-muted)" }}>{T("confirm.notCharged")}</span></span>
          </div>
        </div>

        <div className="demo-reminder">{T("confirm.reminder")}</div>

        <button type="button" className="btn btn-green" id="btn-feedback" onClick={onFeedback}>{T("confirm.feedback")}</button>
        <button type="button" className="link-btn" id="btn-restart-confirm" onClick={onRestart}>{T("confirm.restart")}</button>
      </div>
    </section>
  );
}
