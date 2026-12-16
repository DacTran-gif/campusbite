import type { FormEvent } from "react";
import type { Tr } from "../appTypes.ts";
import type { StringKey } from "../lib/i18n.ts";
import { PAYMENTS, type SurveyAnswers, type SurveyKey } from "../lib/logic.ts";
import RadioGroup from "../components/RadioGroup.tsx";

// Answer values are what gets sent; labels come from i18n (null = show the value itself).
export const QUESTIONS: { name: SurveyKey; legend: StringKey; scale?: true; options: [string, StringKey | null][] }[] = [
  { name: "likely", legend: "survey.q1", scale: true, options: ["1", "2", "3", "4", "5"].map(v => [v, null]) },
  { name: "fee", legend: "survey.q2", options: [["no", "survey.fee.no"], ["5", "survey.fee.5"], ["10", "survey.fee.10"], ["15+", "survey.fee.15"]] },
  { name: "usualPay", legend: "survey.q3", options: PAYMENTS.map(p => [p.id, `pay.${p.id}` as StringKey]) },
  { name: "frequency", legend: "survey.q4", options: [["never", "survey.freq.never"], ["1to2", "survey.freq.12"], ["3to4", "survey.freq.34"], ["daily", "survey.freq.daily"]] },
];

interface Props {
  T: Tr;
  answers: SurveyAnswers;
  error: SurveyKey | null;      // the first unanswered question after a send attempt
  sending: boolean;
  onAnswer: (key: SurveyKey | "comment", value: string) => void;
  onSend: () => void;
  onBack: () => void;
}

export default function Survey({ T, answers, error, sending, onAnswer, onSend, onBack }: Props) {
  function submit(e: FormEvent) {
    e.preventDefault();
    onSend();
  }
  return (
    <section className="screen active" id="screen-survey" aria-labelledby="survey-h">
      <div className="nav-row">
        <button type="button" className="back-btn" onClick={onBack}>{T("back")}</button>
      </div>
      <h2 className="screen-title" id="survey-h" tabIndex={-1}>{T("survey.title")}</h2>
      <p className="subhead" style={{ marginTop: 6 }}>{T("survey.intro")}</p>

      <form id="survey-form" noValidate onSubmit={submit}>
        {QUESTIONS.map(q => (
          <fieldset className="q" aria-describedby={`err-${q.name}`} key={q.name}>
            <legend>{T(q.legend)}</legend>
            {q.scale && <p className="scale-hint"><span>{T("survey.q1low")}</span><span>{T("survey.q1high")}</span></p>}
            <div className={"opts" + (q.scale ? " scale" : "")} id={`opts-${q.name}`}>
              <RadioGroup name={q.name} checked={answers[q.name]} onChange={v => onAnswer(q.name, v)}
                options={q.options.map(([value, key], i) => ({ id: `${q.name}-${i}`, value, label: key ? T(key) : value }))} />
            </div>
            <div className={"error-msg" + (error === q.name ? " show" : "")} id={`err-${q.name}`} role="alert">
              {error === q.name ? T("survey.errRequired") : ""}
            </div>
          </fieldset>
        ))}
        <div className="field">
          <label htmlFor="f-comment"><span>{T("survey.q5")}</span> <span className="optional">{T("about.optional")}</span></label>
          <textarea id="f-comment" name="comment" rows={3} maxLength={500}
                    value={answers.comment || ""} onChange={e => onAnswer("comment", e.target.value)} />
        </div>
        <button type="submit" className="btn btn-green" id="btn-send" disabled={sending}>
          {T(sending ? "survey.sending" : "survey.send")}
        </button>
      </form>
    </section>
  );
}
