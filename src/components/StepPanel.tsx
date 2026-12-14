"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { Mic, Sparkles, Square } from "lucide-react";
import { act, type FormState } from "@/app/actions";
import { getT, type Key, type T } from "@/lib/i18n";
import type { ActionKey, AiUse, Application, Locale } from "@/lib/types";

type Task = "scrutiny" | "notice" | "report" | "brief" | "order";
type OrderAction = "approve" | "reject" | "return_field";

interface AiState {
  loading: Task | null;
  error: Key | null;
  summary?: string;
  points?: string[];
  pointsLabel?: Key;
  /** a draft the officer may choose to place in the main text box */
  draft?: string;
  draftLabel?: Key;
  sms?: string;
}

const FINAL: ActionKey[] = ["approve", "reject"];

export function StepPanel({
  app,
  actions,
  locale,
  today,
  returnNote,
}: {
  app: Application;
  actions: ActionKey[];
  locale: Locale;
  today: string;
  returnNote: string;
}) {
  const t = getT(locale);
  const [state, formAction, pending] = useActionState<FormState, FormData>(act, {});
  const [confirm, setConfirm] = useState<ActionKey | null>(null);

  // All inputs are controlled so nothing typed is lost if the server refuses.
  const [note, setNote] = useState("");
  const [checks, setChecks] = useState({ docs_complete: false, fee_ok: false, record_match: false });
  const [visitDate, setVisitDate] = useState("");
  const [visitTime, setVisitTime] = useState("11:00");
  const [noticeText, setNoticeText] = useState("");
  const f = app.rework ? app.field : null; // re-survey starts from the earlier entries
  const [measured, setMeasured] = useState(f ? String(f.measured_area_ha) : "");
  const [enc, setEnc] = useState<"yes" | "no">(f?.encroachment ? "yes" : "no");
  const [encDetail, setEncDetail] = useState(f?.encroachment_detail ?? "");
  const [present, setPresent] = useState("");
  const [witnesses, setWitnesses] = useState(f?.witnesses ?? "");
  const [notes, setNotes] = useState("");
  const [reportText, setReportText] = useState("");
  const [recommendation, setRecommendation] = useState("");

  // AI
  const [ai, setAi] = useState<AiState>({ loading: null, error: null });
  const [placedDraft, setPlacedDraft] = useState<string | null>(null);

  const stage = app.stage;
  const waiting = app.status === "with_applicant";
  const mainText =
    stage === "notice" ? noticeText : stage === "field" && confirm !== "return_applicant" ? reportText : note;
  const aiUse: AiUse =
    placedDraft === null ? "none" : mainText.trim() === placedDraft.trim() ? "used" : "edited";

  async function askAi(task: Task, extra: Record<string, unknown> = {}, labels: Partial<AiState> = {}) {
    setAi({ loading: task, error: null });
    try {
      const res = await fetch("/api/ai", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ id: app.id, task, extra }),
      });
      if (!res.ok) throw new Error(String(res.status));
      const { result } = await res.json();
      setAi({
        loading: null,
        error: null,
        summary: result.summary,
        points: result.points ?? result.missing,
        draft: result.deficiency_note || result.notice_text || result.report_text || result.text || undefined,
        sms: result.sms_text,
        ...labels,
      });
    } catch {
      setAi({ loading: null, error: "ai_error" });
    }
  }

  function placeDraft() {
    if (!ai.draft) return;
    if (stage === "notice") setNoticeText(ai.draft);
    else if (stage === "field") setReportText(ai.draft);
    else setNote(ai.draft);
    setPlacedDraft(ai.draft);
    setAi((s) => ({ ...s, draft: undefined, draftLabel: "ai_inserted" }));
  }

  const can = (a: ActionKey) => actions.includes(a);
  const actionBtn = (a: ActionKey, cls: string) =>
    can(a) && (
      <button key={a} type="button" className={`btn ${cls}`} onClick={() => setConfirm(a)} disabled={pending}>
        {t(`a_${a}`)}
      </button>
    );

  return (
    <form action={formAction} className="card p-4 sm:p-5 space-y-4 border-brand/40 border-[1.5px]">
      <input type="hidden" name="id" value={app.id} />
      <input type="hidden" name="version" value={app.version} />
      <input type="hidden" name="ai" value={aiUse} />

      <h2 className="text-lg font-bold text-brand">{t("your_task")}: {t(`s_${stage}` as Key)}</h2>

      {waiting && (
        <>
          <div className="rounded-lg bg-warn-soft px-3.5 py-3">
            <p className="font-semibold text-warn">{t("waiting_applicant")}</p>
            {returnNote && (
              <p className="mt-1 text-[0.95rem]">
                <span className="font-semibold">{t("returned_reason")}:</span> {returnNote}
              </p>
            )}
          </div>
          <TextArea id="note" label={t("f_note")} value={note} onChange={setNote} rows={2} />
        </>
      )}

      {!waiting && stage === "scrutiny" && (
        <>
          <fieldset className="space-y-1">
            {(["docs_complete", "fee_ok", "record_match"] as const).map((k) => (
              <label key={k} className="flex items-start gap-3 py-2 cursor-pointer">
                <input
                  type="checkbox" name={k} checked={checks[k]}
                  onChange={(e) => setChecks({ ...checks, [k]: e.target.checked })}
                  className="mt-1 size-6 accent-(--color-brand) shrink-0"
                />
                <span>{t(`f_${k}`)}</span>
              </label>
            ))}
          </fieldset>
          <AiBox t={t} ai={ai} onPlace={placeDraft}>
            <AiButton t={t} ai={ai} task="scrutiny" label="ai_scrutiny_btn"
              onClick={() => askAi("scrutiny", {}, { pointsLabel: "ai_points", draftLabel: "ai_deficiency" })} />
          </AiBox>
          <TextArea
            id="note" label={`${t("f_return_note")} / ${t("f_note")}`} placeholder={t("f_return_note_ph")}
            value={note} onChange={setNote} rows={4} mic={{ locale, t }}
          />
        </>
      )}

      {!waiting && stage === "notice" && (
        <>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="label" htmlFor="visit_date">{t("f_visit_date")}</label>
              <input id="visit_date" name="visit_date" type="date" min={today} className="field"
                value={visitDate} onChange={(e) => setVisitDate(e.target.value)} />
            </div>
            <div>
              <label className="label" htmlFor="visit_time">{t("f_visit_time")}</label>
              <input id="visit_time" name="visit_time" type="time" className="field"
                value={visitTime} onChange={(e) => setVisitTime(e.target.value)} />
            </div>
          </div>
          <AiBox t={t} ai={ai} onPlace={placeDraft}>
            <AiButton t={t} ai={ai} task="notice" label="ai_notice_btn"
              onClick={() =>
                visitDate
                  ? askAi("notice", { visit_date: visitDate, visit_time: visitTime }, { draftLabel: "f_notice_text" })
                  : setAi({ loading: null, error: "ai_need_date" })
              } />
          </AiBox>
          <TextArea id="notice_text" label={t("f_notice_text")} placeholder={t("f_notice_ph")}
            value={noticeText} onChange={setNoticeText} rows={9} />
        </>
      )}

      {!waiting && stage === "field" && (
        <>
          <div className="grid sm:grid-cols-2 gap-3">
            <div>
              <label className="label" htmlFor="measured_area_ha">{t("f_measured")}</label>
              <input id="measured_area_ha" name="measured_area_ha" type="number" inputMode="decimal" step="0.001" min="0"
                className="field num" value={measured} onChange={(e) => setMeasured(e.target.value)} />
              <p className="text-sm text-muted mt-1 num">{t("area_record")}: {app.area_ha} {t("ha")}</p>
            </div>
            <div>
              <span className="label">{t("f_encroachment")}</span>
              <div className="grid grid-cols-2 gap-2">
                {(["no", "yes"] as const).map((v) => (
                  <label key={v} className={`btn cursor-pointer ${enc === v ? (v === "yes" ? "btn-danger !bg-urgent-soft" : "btn-outline !border-brand !bg-brand-soft") : "btn-outline"}`}>
                    <input type="radio" name="encroachment" value={v} checked={enc === v} onChange={() => setEnc(v)} className="sr-only" />
                    {t(v)}
                  </label>
                ))}
              </div>
            </div>
          </div>
          {enc === "yes" && (
            <TextArea id="encroachment_detail" label={t("f_enc_detail")} value={encDetail} onChange={setEncDetail} rows={2} mic={{ locale, t }} />
          )}
          <TextArea id="present" label={t("f_present")} value={present} onChange={setPresent} rows={2} mic={{ locale, t }} />
          <TextArea id="witnesses" label={t("f_witnesses")} value={witnesses} onChange={setWitnesses} rows={1} />

          <div className="rounded-xl bg-ai-soft/60 border border-[#d9d3f2] p-3 space-y-3">
            <TextArea id="notes" noName label={t("f_notes")} placeholder={t("f_notes_ph")} hint={t("f_notes_hint")}
              value={notes} onChange={setNotes} rows={5} mic={{ locale, t }} />
            <AiBox t={t} ai={ai} onPlace={placeDraft} bare>
              <AiButton t={t} ai={ai} task="report" label="ai_report_btn"
                onClick={() =>
                  notes.trim().length >= 15
                    ? askAi(
                        "report",
                        { notes, measured_area_ha: measured, encroachment: enc === "yes", encroachment_detail: encDetail, present, witnesses },
                        { pointsLabel: "ai_missing", draftLabel: "f_report" },
                      )
                    : setAi({ loading: null, error: "ai_need_notes" })
                } />
            </AiBox>
          </div>

          <TextArea id="report_text" label={t("f_report")} placeholder={t("f_report_ph")}
            value={reportText} onChange={setReportText} rows={10} />
          <fieldset>
            <legend className="label">{t("f_recommendation")}</legend>
            <div className="grid sm:grid-cols-2 gap-2">
              {(["confirm", "not_confirm"] as const).map((v) => (
                <label key={v} className={`btn cursor-pointer btn-outline ${recommendation === v ? "!border-brand !bg-brand-soft" : ""}`}>
                  <input type="radio" name="recommendation" value={v} checked={recommendation === v}
                    onChange={() => setRecommendation(v)} className="sr-only" />
                  {t(`rec_${v}`)}
                </label>
              ))}
            </div>
          </fieldset>
          <TextArea id="note" label={`${t("f_return_note")} / ${t("f_note")}`} value={note} onChange={setNote} rows={2} />
        </>
      )}

      {!waiting && stage === "decision" && (
        <>
          <AiBox t={t} ai={ai} onPlace={placeDraft}>
            <AiButton t={t} ai={ai} task="brief" label="ai_brief_btn"
              onClick={() => askAi("brief", {}, { pointsLabel: "ai_points" })} />
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-sm font-semibold text-ai">{t("ai_order_btn")}</span>
              {(["approve", "return_field", "reject"] as OrderAction[]).map((a) => (
                <button key={a} type="button" className="btn btn-ai !min-h-10 !py-1 text-sm" disabled={ai.loading !== null}
                  onClick={() => askAi("order", { action: a }, { draftLabel: "f_order_text" })}>
                  {t(a === "approve" ? "st_approved" : a === "reject" ? "st_rejected" : "h_return_field")}
                </button>
              ))}
            </div>
          </AiBox>
          <TextArea id="note" label={t("f_order_text")} placeholder={t("f_order_ph")} value={note} onChange={setNote} rows={7} mic={{ locale, t }} />
        </>
      )}

      {state.error && (
        <p role="alert" className="rounded-lg bg-urgent-soft text-urgent px-3.5 py-2.5 font-semibold">
          {t(state.error)}
        </p>
      )}

      {confirm ? (
        <div className="rounded-xl border-[1.5px] border-ink/70 bg-paper p-3.5 space-y-3">
          <p>
            <span className="font-bold">{t(`a_${confirm}`)}</span> — {t("confirm_q")}{" "}
            <span className="text-muted">{t(FINAL.includes(confirm) ? "confirm_final" : "confirm_record")}</span>
          </p>
          <div className="flex flex-wrap gap-2.5">
            <button type="submit" name="action" value={confirm} disabled={pending}
              className={`btn ${confirm === "reject" ? "!bg-urgent text-white" : "btn-primary"} flex-1`}>
              {pending ? t("saving") : t("confirm_yes")}
            </button>
            <button type="button" className="btn btn-outline" onClick={() => setConfirm(null)} disabled={pending}>
              {t("cancel")}
            </button>
          </div>
        </div>
      ) : (
        <div className="flex flex-col sm:flex-row sm:flex-wrap gap-2.5">
          {actionBtn("resubmit", "btn-primary")}
          {actionBtn("forward_scrutiny", "btn-primary")}
          {actionBtn("issue_notice", "btn-primary")}
          {actionBtn("submit_report", "btn-primary")}
          {actionBtn("approve", "btn-primary")}
          {actionBtn("return_field", "btn-outline")}
          {actionBtn("return_applicant", "btn-outline")}
          {actionBtn("reject", "btn-danger")}
        </div>
      )}
    </form>
  );
}

function AiButton({ t, ai, task, label, onClick }: { t: T; ai: AiState; task: Task; label: Key; onClick: () => void }) {
  return (
    <button type="button" className="btn btn-ai w-full sm:w-auto" onClick={onClick} disabled={ai.loading !== null}>
      <Sparkles size={18} aria-hidden />
      {ai.loading === task ? t("ai_thinking") : t(label)}
    </button>
  );
}

function AiBox({ t, ai, onPlace, bare, children }: { t: T; ai: AiState; onPlace: () => void; bare?: boolean; children: React.ReactNode }) {
  const hasResult = ai.summary || ai.points || ai.draft || ai.sms || ai.draftLabel === "ai_inserted";
  return (
    <div className={bare ? "space-y-3" : "rounded-xl bg-ai-soft/60 border border-[#d9d3f2] p-3 space-y-3"}>
      {!bare && (
        <p className="text-sm text-ai leading-snug">
          <span className="font-bold">{t("ai_title")}.</span> {t("ai_disclaimer")}
        </p>
      )}
      {children}
      <div aria-live="polite" className="space-y-3 empty:hidden">
        {ai.loading === "order" && <p className="text-sm text-ai">{t("ai_thinking")}</p>}
        {ai.error && <p className="text-[0.95rem] font-medium text-warn">{t(ai.error)}</p>}
        {hasResult && (
          <div className="rounded-lg bg-white border border-[#d9d3f2] p-3 space-y-3 text-[0.97rem]">
            {ai.summary && (
              <div>
                <h3 className="font-bold text-ai text-sm">{t("ai_summary")}</h3>
                <p className="whitespace-pre-wrap">{ai.summary}</p>
              </div>
            )}
            {ai.points && (
              <div>
                <h3 className="font-bold text-ai text-sm">{t(ai.pointsLabel ?? "ai_points")}</h3>
                {ai.points.length ? (
                  <ul className="list-disc pl-5 space-y-1">
                    {ai.points.map((p, i) => <li key={i}>{p}</li>)}
                  </ul>
                ) : (
                  <p className="text-muted">{t("ai_points_none")}</p>
                )}
              </div>
            )}
            {ai.draft && (
              <div>
                <h3 className="font-bold text-ai text-sm">{t(ai.draftLabel ?? "f_order_text")}</h3>
                <p className="whitespace-pre-wrap border-l-[3px] border-[#cfc8ee] pl-3 my-1.5">{ai.draft}</p>
                <button type="button" className="btn btn-ai !min-h-10 !py-1 text-sm" onClick={onPlace}>
                  {t("ai_use_draft")} ↓
                </button>
              </div>
            )}
            {ai.draftLabel === "ai_inserted" && <p className="font-medium text-ai">{t("ai_inserted")}</p>}
            {ai.sms && (
              <div>
                <h3 className="font-bold text-ai text-sm">{t("ai_sms")}</h3>
                <p className="whitespace-pre-wrap">{ai.sms}</p>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

function TextArea({
  id, label, value, onChange, rows, placeholder, hint, mic, noName,
}: {
  id: string; label: string; value: string; onChange: (v: string) => void; rows: number;
  placeholder?: string; hint?: string; mic?: { locale: Locale; t: T }; noName?: boolean;
}) {
  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-x-2 gap-y-1 mb-1">
        <label className="label !mb-0" htmlFor={id}>{label}</label>
        {mic && <MicButton t={mic.t} onText={(s) => onChange(value ? `${value.trimEnd()} ${s}` : s)} />}
      </div>
      <textarea id={id} name={noName ? undefined : id} className="field" rows={rows} placeholder={placeholder}
        value={value} onChange={(e) => onChange(e.target.value)} />
      {hint && <p className="text-sm text-muted mt-1">{hint}</p>}
    </div>
  );
}

/* Hindi dictation through the browser's speech recognition (Chrome/Android). */
interface Recognition {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((e: { resultIndex: number; results: ArrayLike<ArrayLike<{ transcript: string }> & { isFinal: boolean }> }) => void) | null;
  onend: (() => void) | null;
  onerror: (() => void) | null;
  start(): void;
  stop(): void;
}

function MicButton({ t, onText }: { t: T; onText: (s: string) => void }) {
  const [on, setOn] = useState(false);
  const [unsupported, setUnsupported] = useState(false);
  const rec = useRef<Recognition | null>(null);
  const cb = useRef(onText);
  useEffect(() => {
    cb.current = onText;
  });

  function toggle() {
    if (on) {
      rec.current?.stop();
      return;
    }
    const w = window as unknown as { SpeechRecognition?: new () => Recognition; webkitSpeechRecognition?: new () => Recognition };
    const Ctor = w.SpeechRecognition ?? w.webkitSpeechRecognition;
    if (!Ctor) {
      setUnsupported(true);
      return;
    }
    const r = new Ctor();
    r.lang = "hi-IN";
    r.continuous = true;
    r.interimResults = false;
    r.onresult = (e) => {
      for (let i = e.resultIndex; i < e.results.length; i++) {
        if (e.results[i].isFinal) cb.current(e.results[i][0].transcript.trim());
      }
    };
    r.onend = () => setOn(false);
    r.onerror = () => setOn(false);
    rec.current = r;
    r.start();
    setOn(true);
  }

  if (unsupported) return <span className="text-xs text-muted">{t("speak_unsupported")}</span>;
  return (
    <button type="button" onClick={toggle} aria-pressed={on}
      className={`inline-flex items-center gap-1.5 rounded-full border-[1.5px] px-3 min-h-9 text-sm font-semibold whitespace-nowrap cursor-pointer ${
        on ? "border-urgent bg-urgent-soft text-urgent" : "border-line bg-white text-ink hover:border-muted"
      }`}>
      {on ? <Square size={14} aria-hidden /> : <Mic size={15} aria-hidden />}
      {on ? t("listening") : t("speak")}
    </button>
  );
}
