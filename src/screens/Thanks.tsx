import type { Tr } from "../appTypes.ts";

export default function Thanks({ T, onRestart }: { T: Tr; onRestart: () => void }) {
  return (
    <section className="screen active" id="screen-thanks" aria-labelledby="thanks-h">
      <div className="confirm-wrap">
        <svg className="checkmark" viewBox="0 0 100 100" aria-hidden="true">
          <circle cx="50" cy="50" r="40" />
          <path d="M30 52 L45 66 L72 36" />
        </svg>
        <h2 className="headline" id="thanks-h" tabIndex={-1} style={{ fontSize: "1.35rem" }}>{T("thanks.title")}</h2>
        <p className="subhead">{T("thanks.body")}</p>
        <button type="button" className="btn btn-green" id="btn-restart" onClick={onRestart}>{T("thanks.restart")}</button>
      </div>
    </section>
  );
}
