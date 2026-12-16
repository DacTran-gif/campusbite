import { useRef, useState, type FormEvent } from "react";
import type { Tr } from "../appTypes.ts";
import { isValidTime } from "../lib/logic.ts";

interface Props {
  T: Tr;
  nickname: string;
  classTime: string;
  editing: boolean;
  onBack: () => void;
  onSubmit: (nickname: string, classTime: string) => void;
}

export default function About({ T, nickname: initialNickname, classTime: initialTime, editing, onBack, onSubmit }: Props) {
  const [nickname, setNickname] = useState(initialNickname);
  const [time, setTime] = useState(initialTime);
  const [timeError, setTimeError] = useState(false);
  const timeRef = useRef<HTMLInputElement>(null);

  function submit(e: FormEvent) {
    e.preventDefault();
    if (!isValidTime(time)) {
      setTimeError(true);
      timeRef.current?.focus();
      return;
    }
    setTimeError(false);
    onSubmit(nickname.trim(), time);
  }

  return (
    <section className="screen active" id="screen-about" aria-labelledby="about-h">
      <div className="nav-row">
        <button type="button" className="back-btn" onClick={onBack}>{T("back")}</button>
      </div>
      <h2 className="screen-title" id="about-h" tabIndex={-1}>{T("about.title")}</h2>

      <div className="infobox" style={{ marginTop: 12 }}>{T("about.info")}</div>

      <form id="about-form" noValidate onSubmit={submit}>
        <div className="field">
          <label htmlFor="f-nickname"><span>{T("about.nickname")}</span> <span className="optional">{T("about.optional")}</span></label>
          <input type="text" id="f-nickname" name="nickname" maxLength={30} autoComplete="off"
                 placeholder={T("about.nicknamePlaceholder")}
                 value={nickname} onChange={e => setNickname(e.target.value)} />
        </div>
        <div className="field">
          <label htmlFor="f-class-time">{T("about.classTime")}</label>
          <input type="time" id="f-class-time" name="classTime" required ref={timeRef}
                 aria-describedby="hint-class-time err-class-time"
                 aria-invalid={timeError ? "true" : undefined}
                 value={time} onChange={e => { setTime(e.target.value); setTimeError(false); }} />
          <div className="field-hint" id="hint-class-time">{T("about.classTimeHint")}</div>
          <div className={"error-msg" + (timeError ? " show" : "")} id="err-class-time" role="alert">
            {timeError ? T("about.errTime") : ""}
          </div>
        </div>
        <button type="submit" className="btn btn-green" id="btn-about-submit">
          {T(editing ? "about.save" : "about.continue")}
        </button>
      </form>
    </section>
  );
}
