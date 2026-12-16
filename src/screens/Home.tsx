import type { Tr } from "../appTypes.ts";
import logo from "../assets/logo.png";

export default function Home({ T, onStart }: { T: Tr; onStart: () => void }) {
  return (
    <section className="screen active" id="screen-home" aria-labelledby="home-h">
      <img className="home-logo" src={logo} alt="" width={120} height={120} />
      <h1 className="headline" id="home-h" tabIndex={-1}>{T("home.headline")}</h1>
      <p className="subhead">{T("home.sub")}</p>

      <div className="problem-card">
        <h2 className="section-label">{T("home.problemTitle")}</h2>
        <p>{T("home.problem")}</p>
      </div>

      <h2 className="section-label">{T("home.howTitle")}</h2>
      <ol className="steps">
        {([1, 2, 3] as const).map(n => (
          <li key={n}>
            <span className="step-num" aria-hidden="true">{n}</span>
            <div><strong>{T(`home.step${n}Title`)}</strong><p>{T(`home.step${n}`)}</p></div>
          </li>
        ))}
      </ol>

      <button type="button" className="btn btn-green" id="btn-start" onClick={onStart}>{T("home.cta")}</button>
      <p className="note-italic center">{T("home.note")}</p>
      <p className="footer-micro">{T("footer")}</p>
    </section>
  );
}
