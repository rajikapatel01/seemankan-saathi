import Link from "next/link";
import { notFound } from "next/navigation";
import { AlertTriangle, ArrowLeft, Check, CheckCircle2, Info, Sparkles, XCircle } from "lucide-react";
import { StepPanel } from "@/components/StepPanel";
import { DueBadge, ReasonChips, StatusChip } from "@/components/ui";
import { getLocale, requireUser } from "@/lib/auth";
import { feeExempt, ruleFlags } from "@/lib/checks";
import { fmtDate, getT, type Key } from "@/lib/i18n";
import { attention } from "@/lib/priority";
import { getApplication, getEvents } from "@/lib/repo";
import { ymdIST } from "@/lib/seed";
import { availableActions, STAGE_OWNER, STAGES } from "@/lib/workflow";

export default async function CasePage({ params, searchParams }: PageProps<"/a/[id]">) {
  const user = await requireUser();
  const locale = await getLocale();
  const t = getT(locale);
  const { id } = await params;
  const done = (await searchParams).done === "1";

  const app = await getApplication(decodeURIComponent(id));
  if (!app) notFound();
  const events = await getEvents(app.id);

  const now = new Date();
  const a = attention(app, now);
  const flags = ruleFlags(app, locale);
  const actions = availableActions(app, user.role);
  const closed = app.stage === "closed";
  const stageIndex = closed ? STAGES.length : STAGES.indexOf(app.stage as (typeof STAGES)[number]);
  const lastOf = (action: string) => [...events].reverse().find((e) => e.action === action)?.note ?? "";
  const showReport = app.field && (app.stage === "decision" || closed || app.rework);

  // At scrutiny the officer is checking these very details, so on a phone
  // they come before the form instead of after it.
  const detailsFirst = app.stage === "scrutiny";
  const details = (className: string) => (
    <section className={`card p-4 ${className}`}>
            <h2 className="font-bold mb-2">{t("details")}</h2>
            <dl className="grid grid-cols-2 gap-x-4 gap-y-2 text-[0.97rem]">
              <Item label={t("father")} value={app.father_name} wide />
              <Item label={t("mobile")} value={<a href={`tel:${app.mobile.replace(/\s/g, "")}`} className="text-brand font-semibold num">{app.mobile}</a>} />
              <Item label={t("category")} value={app.category} />
              <Item label={t("halka")} value={app.halka} />
              <Item label={t("fee")} value={app.fee_paid ? `${t("fee_paid")} (${app.challan_no})` : feeExempt(app) ? t("fee_exempt") : t("fee_unpaid")} />
              <Item label={t("received")} value={fmtDate(app.submitted_at, locale)} />
              <Item label={t("time_limit")} value={fmtDate(app.due_at, locale)} />
            </dl>
            <h3 className="font-semibold mt-3">{t("statement")}</h3>
            <p className="text-[0.97rem] border-l-[3px] border-line pl-3 mt-1">{app.statement}</p>

            <h3 className="font-semibold mt-3">{t("documents")}</h3>
            <ul className="mt-1 space-y-1 text-[0.97rem]">
              {app.documents.map((d) => (
                <li key={d.key} className="flex items-center gap-2">
                  {d.submitted ? <Check size={17} className="text-ok shrink-0" aria-hidden /> : <XCircle size={17} className="text-urgent shrink-0" aria-hidden />}
                  <span>{d.label}</span>
                  {!d.submitted && <span className="text-urgent text-sm font-semibold">({t("not_attached")})</span>}
                </li>
              ))}
            </ul>

            <h3 className="font-semibold mt-3">{t("neighbours")}</h3>
            <ul className="mt-1 space-y-0.5 text-[0.97rem]">
              {app.neighbours.map((nb, i) => (
                <li key={i} className="num">{nb.side}: {nb.name}{nb.khasra !== "—" && ` (${t("khasra")} ${nb.khasra})`}</li>
              ))}
            </ul>
          </section>
  );

  return (
    <div className="space-y-4">
      <Link href="/" className="inline-flex items-center gap-1.5 text-brand font-semibold min-h-10">
        <ArrowLeft size={18} aria-hidden /> {t("back")}
      </Link>

      {done && (
        <p role="status" className="rounded-lg bg-ok-soft text-ok px-3.5 py-2.5 font-semibold flex items-center gap-2">
          <CheckCircle2 size={19} aria-hidden /> {t("done_banner")}
        </p>
      )}

      {/* Who and what, at a glance */}
      <section className="card p-4 sm:p-5">
        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1.5">
          <h1 className="text-2xl font-bold leading-tight">{app.applicant_name}</h1>
          <StatusChip app={app} t={t} />
          <DueBadge a={a} app={app} t={t} />
          <ReasonChips reasons={a.reasons} t={t} />
        </div>
        <p className="text-muted mt-1 num">
          {app.id} · {t("village")} {app.village} · {t("khasra")} {app.khasra_no} · {app.area_ha} {t("ha")}
        </p>
        <p className="mt-1">{app.reason}</p>

        {/* Stepper */}
        <ol className="mt-4 grid grid-cols-4 gap-1.5">
          {STAGES.map((s, i) => {
            const isDone = i < stageIndex;
            const current = i === stageIndex;
            return (
              <li key={s} aria-current={current ? "step" : undefined}>
                <div className={`h-1.5 rounded-full ${isDone ? "bg-brand" : current ? "bg-warn" : "bg-line"}`} />
                <div className={`mt-1.5 text-[0.8rem] sm:text-sm leading-tight flex items-start gap-1 ${current ? "font-bold text-ink" : isDone ? "text-brand font-semibold" : "text-muted"}`}>
                  {isDone ? <Check size={14} className="mt-0.5 shrink-0" aria-hidden /> : <span className="num">{i + 1}.</span>}
                  <span>{t(`s_${s}`)}</span>
                </div>
              </li>
            );
          })}
        </ol>
      </section>

      <div className="grid lg:grid-cols-[minmax(0,1fr)_340px] gap-4 items-start">
        <div className="space-y-4 min-w-0">
          {closed && app.decision && (
            <section className={`card p-4 sm:p-5 border-[1.5px] ${app.status === "approved" ? "border-ok/50" : "border-urgent/50"}`}>
              <h2 className={`text-lg font-bold flex items-center gap-2 ${app.status === "approved" ? "text-ok" : "text-urgent"}`}>
                {app.status === "approved" ? <CheckCircle2 size={20} aria-hidden /> : <XCircle size={20} aria-hidden />}
                {t(app.status === "approved" ? "final_approved" : "final_rejected")}
              </h2>
              {app.decision.order_no && (
                <p className="text-sm text-muted num mt-1">{t("order_no")} {app.decision.order_no} · {fmtDate(app.closed_at ?? app.updated_at, locale)}</p>
              )}
              <p className="mt-2 whitespace-pre-wrap">{app.decision.order_text}</p>
            </section>
          )}

          {app.rework && app.stage === "field" && (
            <section className="rounded-xl bg-urgent-soft border border-urgent/30 px-4 py-3">
              <p className="font-bold text-urgent">{t("rework_banner")}</p>
              <p className="mt-1">{lastOf("return_field")}</p>
            </section>
          )}

          {!closed && (
            <section className="card p-4">
              <h2 className="font-bold">
                {t("auto_checks")} <span className="text-sm font-normal text-muted">({t("auto_checks_note")})</span>
              </h2>
              {flags.length === 0 ? (
                <p className="mt-1.5 flex items-center gap-2 text-ok font-medium"><CheckCircle2 size={18} aria-hidden /> {t("auto_ok")}</p>
              ) : (
                <ul className="mt-1.5 space-y-1.5">
                  {flags.map((f, i) => (
                    <li key={i} className="flex items-start gap-2">
                      {f.level === "warn"
                        ? <AlertTriangle size={18} className="text-warn mt-1 shrink-0" aria-hidden />
                        : <Info size={18} className="text-muted mt-1 shrink-0" aria-hidden />}
                      <span>{f.text}</span>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          )}

          {app.notice && app.stage === "field" && (
            <section className="card p-4">
              <h2 className="font-bold">{t("visit_on")}: <span className="num">{fmtDate(app.notice.visit_date, locale)}, {app.notice.visit_time}</span></h2>
              <details className="mt-1">
                <summary className="cursor-pointer text-brand font-semibold py-1">{t("notice_issued")}</summary>
                <p className="mt-1 whitespace-pre-wrap text-[0.97rem]">{app.notice.text}</p>
              </details>
            </section>
          )}

          {showReport && app.field && (
            <section className="card p-4 sm:p-5">
              <h2 className="text-lg font-bold">{t("field_report")}</h2>
              <dl className="mt-2 grid grid-cols-2 gap-x-4 gap-y-2 text-[0.97rem]">
                <Item label={`${t("area_record")}`} value={`${app.area_ha} ${t("ha")}`} />
                <Item label={t("measured_area")} value={`${app.field.measured_area_ha} ${t("ha")}`} />
                <Item label={t("encroachment")} value={app.field.encroachment ? `${t("yes")} — ${app.field.encroachment_detail}` : t("no")} wide={app.field.encroachment} />
                <Item label={t("recommendation")} value={t(`rec_${app.field.recommendation}`)} />
                <Item label={t("present")} value={app.field.present} wide />
                {app.field.witnesses && <Item label={t("witnesses")} value={app.field.witnesses} wide />}
              </dl>
              <p className="mt-3 whitespace-pre-wrap border-l-[3px] border-line pl-3">{app.field.report_text}</p>
            </section>
          )}

          {detailsFirst && details("lg:hidden")}

          {actions.length > 0 ? (
            <StepPanel
              key={app.version}
              app={app}
              actions={actions}
              locale={locale}
              today={ymdIST(now)}
              returnNote={lastOf("return_applicant")}
            />
          ) : (
            !closed && (
              <section className="card p-4">
                <p className="font-semibold">{t("not_your_turn")}</p>
                <p className="text-muted mt-0.5">
                  {t("with_now")}:{" "}
                  {app.status === "with_applicant"
                    ? t("role_applicant")
                    : t(`role_${STAGE_OWNER[app.stage as keyof typeof STAGE_OWNER]}`)}{" "}
                  ({t(`s_${app.stage}`)})
                </p>
              </section>
            )
          )}
        </div>

        <aside className="space-y-4 min-w-0">
          {details(detailsFirst ? "hidden lg:block" : "")}

          <section className="card p-4">
            <h2 className="font-bold mb-3">{t("history")}</h2>
            <ol className="relative border-l-2 border-line ml-1.5 space-y-4">
              {[...events].reverse().map((e) => (
                <li key={e.id} className="pl-4 relative">
                  <span className={`absolute -left-[7px] top-2 size-3 rounded-full ${e.action === "approve" ? "bg-ok" : e.action === "reject" || e.action.startsWith("return") ? "bg-urgent" : "bg-brand"}`} />
                  <p className="font-semibold leading-snug">{t(`h_${e.action}` as Key)}</p>
                  <p className="text-sm text-muted leading-snug num">
                    {e.actor_name} ({t(`role_${e.actor_role}` as Key)}) · {fmtDate(e.at, locale, true)}
                  </p>
                  {e.note && <p className="text-[0.95rem] mt-1 whitespace-pre-wrap">{e.note}</p>}
                  {e.ai !== "none" && (
                    <p className="chip bg-ai-soft text-ai mt-1.5 !whitespace-normal">
                      <Sparkles size={13} aria-hidden /> {t(`ai_${e.ai}`)}
                    </p>
                  )}
                </li>
              ))}
            </ol>
          </section>
        </aside>
      </div>
    </div>
  );
}

function Item({ label, value, wide }: { label: string; value: React.ReactNode; wide?: boolean }) {
  return (
    <div className={wide ? "col-span-2" : ""}>
      <dt className="text-sm text-muted leading-snug">{label}</dt>
      <dd className="leading-snug">{value}</dd>
    </div>
  );
}
