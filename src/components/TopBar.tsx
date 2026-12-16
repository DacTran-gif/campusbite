import type { Tr } from "../appTypes.ts";

export default function TopBar({ T }: { T: Tr }) {
  return (
    <div className="topbar">
      <span className="appname">{T("app.name")}</span>
      <div className="topbar-right">
        <span className="badge">{T("badge")}</span>
      </div>
    </div>
  );
}
