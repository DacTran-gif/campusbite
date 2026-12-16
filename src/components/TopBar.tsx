import type { Tr } from "../appTypes.ts";

export default function TopBar({ T, onToggleLang }: { T: Tr; onToggleLang: () => void }) {
  return (
    <div className="topbar">
      <span className="appname">{T("app.name")}</span>
      <div className="topbar-right">
        <span className="badge">{T("badge")}</span>
        <button type="button" className="lang-btn" id="btn-lang" aria-label={T("lang.toggleAria")} onClick={onToggleLang}>
          {T("lang.toggle")}
        </button>
      </div>
    </div>
  );
}
