import { useRef, type FormEvent } from "react";
import type { AboutDraft, Tr } from "../appTypes.ts";
import { HTML_LANG, type Lang } from "../lib/i18n.ts";
import { isValidTime } from "../lib/logic.ts";
import { dayInfo, isValidDate, storeHours, weekdayName } from "../lib/schedule.ts";
import { STORES, isStoreId, type StoreId } from "../stores.ts";
import type { CalendarEntry } from "../thuCalendar.ts";

interface Props {
  T: Tr;
  lang: Lang;
  draft: AboutDraft;
  editing: boolean;
  onDraft: (patch: Partial<AboutDraft>) => void;
  onBack: () => void;
  onSubmit: (nickname: string, classDate: string, classTime: string, store: StoreId) => void;
}

export const entryLabel = (e: CalendarEntry, lang: Lang) => (lang === "zh" ? e.zh : e.en);

/** The amber, non-blocking warning for a class date, or null. */
export function dayWarning(T: Tr, lang: Lang, date: string, time: string): string | null {
  if (!isValidDate(date)) return null;
  const info = dayInfo(date, isValidTime(time) ? time : "00:00");
  const named = (kind: CalendarEntry["kind"]) => {
    const e = info.entries.find(x => x.kind === kind);
    return e ? entryLabel(e, lang) : "";
  };
  switch (info.dayType) {
    case "holiday": return T("warn.holiday", { name: named("holiday") });
    case "noAfternoon": return T("warn.noAfternoon");
    case "vacation": return T("warn.vacation");
    case "outside": return T("warn.outside");
    default: return null;
  }
}

export default function About({ T, lang, draft, editing, onDraft, onBack, onSubmit }: Props) {
  const { nickname, date, time, store, timeError, dateError, storeError } = draft;
  const dateRef = useRef<HTMLInputElement>(null);
  const timeRef = useRef<HTMLInputElement>(null);
  const storeListRef = useRef<HTMLFieldSetElement>(null);

  const dateOk = isValidDate(date);
  const hoursDate = dateOk ? date : null;
  const info = dateOk ? dayInfo(date, isValidTime(time) ? time : "00:00") : null;
  const dateLine = info
    ? [weekdayName(date, HTML_LANG[lang]), ...info.entries.map(e => entryLabel(e, lang))].join(" · ")
    : "";
  const warning = dayWarning(T, lang, date, time);

  function submit(e: FormEvent) {
    e.preventDefault();
    const errs = { dateError: !isValidDate(date), timeError: !isValidTime(time), storeError: !isStoreId(store) };
    onDraft(errs);
    if (errs.dateError) { dateRef.current?.focus(); return; }
    if (errs.timeError) { timeRef.current?.focus(); return; }
    if (errs.storeError) { storeListRef.current?.querySelector<HTMLInputElement>('input[name="store"]')?.focus(); return; }
    onSubmit(nickname.trim(), date, time, store as StoreId);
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
                 value={nickname} onChange={e => onDraft({ nickname: e.target.value })} />
        </div>
        <div className="field">
          <label htmlFor="f-class-date">{T("about.classDate")}</label>
          <input type="date" id="f-class-date" name="classDate" required ref={dateRef}
                 aria-describedby="class-date-info err-class-date"
                 aria-invalid={dateError ? "true" : undefined}
                 value={date} onChange={e => onDraft({ date: e.target.value, dateError: false })} />
          <div className="field-hint" id="class-date-info">{dateLine}</div>
          <div className={"error-msg" + (dateError ? " show" : "")} id="err-class-date" role="alert">
            {dateError ? T("about.errDate") : ""}
          </div>
        </div>
        <div className="field">
          <label htmlFor="f-class-time">{T("about.classTime")}</label>
          <input type="time" id="f-class-time" name="classTime" required ref={timeRef}
                 aria-describedby="hint-class-time err-class-time"
                 aria-invalid={timeError ? "true" : undefined}
                 value={time} onChange={e => onDraft({ time: e.target.value, timeError: false })} />
          <div className="field-hint" id="hint-class-time">{T("about.classTimeHint")}</div>
          <div className={"error-msg" + (timeError ? " show" : "")} id="err-class-time" role="alert">
            {timeError ? T("about.errTime") : ""}
          </div>
        </div>
        {warning && <div className="callout-amber day-warning" id="day-warning">⚠️ {warning}</div>}
        <fieldset className="store-list" id="store-list" ref={storeListRef}
                  aria-describedby="store-note err-store">
          <legend>{T("about.store")}</legend>
          {STORES.map(s => {
            const h = hoursDate ? storeHours(s, hoursDate) : s.weekday;
            return (
              <div className="radio-row store-row" key={s.id}>
                <input type="radio" id={`store-${s.id}`} name="store" value={s.id}
                       checked={store === s.id} onChange={() => onDraft({ store: s.id, storeError: false })} />
                <label htmlFor={`store-${s.id}`}>
                  <span className="store-top">
                    <span className="store-zh" lang="zh-Hant-TW">{s.nameZh}</span>
                    <span className="store-hours">{h.open}–{h.close}</span>
                  </span>
                  <span className="store-en" lang="en">{s.nameEn}</span>
                </label>
              </div>
            );
          })}
          {STORES.some(s => !s.verified) && <div className="field-hint" id="store-note">{T("about.storeNote")}</div>}
          <div className={"error-msg" + (storeError ? " show" : "")} id="err-store" role="alert">
            {storeError ? T("about.errStore") : ""}
          </div>
        </fieldset>
        <button type="submit" className="btn btn-green" id="btn-about-submit">
          {T(editing ? "about.save" : "about.continue")}
        </button>
      </form>
    </section>
  );
}
