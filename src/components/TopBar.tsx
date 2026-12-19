import type { Tr } from "../appTypes.ts";
import logo from "../assets/logo.png";

export default function TopBar({ T, onToggleLang }: { T: Tr; onToggleLang: () => void }) {
  return (
    <header className="topbar">
      <span className="appname">
        <img className="app-logo" src={logo} alt="" width={28} height={28} />
        <span className="appname-text">{T("app.name")}</span>
      </span>
      <div className="topbar-right">
        <span className="badge">{T("badge")}</span>
        <button type="button" className="lang-btn" id="btn-lang" aria-label={T("lang.toggleAria")} onClick={onToggleLang}>
          {T("lang.toggle")}
        </button>
      </div>
    </header>
  );
}
