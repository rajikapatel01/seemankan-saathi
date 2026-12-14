import { resetDemoAction } from "@/app/actions";
import { getLocale, requireUser } from "@/lib/auth";
import { getT } from "@/lib/i18n";
import { getMetrics } from "@/lib/repo";
import { STAGES } from "@/lib/workflow";

export default async function ImpactPage() {
  await requireUser();
  const locale = await getLocale();
  const t = getT(locale);
  const m = await getMetrics();

  const pct = (a: number, b: number) => (b ? `${Math.round((a / b) * 100)}%` : t("m_none"));
  const one = (n: number | null) => (n === null ? t("m_none") : n.toFixed(1));
  const maxStage = Math.max(...STAGES.map((s) => m.stageDays[s] ?? 0), 1);

  const tiles = [
    { label: t("m_on_time"), value: pct(m.closedOnTime, m.closed), sub: `${m.closedOnTime} ${t("m_of")} ${m.closed} ${t("m_cases")}` },
    { label: t("m_avg_days"), value: one(m.avgDaysToClose), sub: t("days") },
    { label: t("m_open_overdue"), value: String(m.openOverdue), sub: `${m.open} ${t("m_of")}` },
    { label: t("m_rework"), value: pct(m.reworkByTehsildar, m.reportsSubmitted), sub: `${m.reworkByTehsildar} ${t("m_of")} ${m.reportsSubmitted}` },
  ];

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold">{t("impact_title")}</h1>
        <p className="text-muted mt-1 max-w-2xl">{t("impact_intro")}</p>
      </div>

      <section className="grid grid-cols-2 lg:grid-cols-4 gap-2.5">
        {tiles.map((x) => (
          <div key={x.label} className="card px-3.5 py-3">
            <div className="text-3xl font-bold num leading-none">{x.value}</div>
            <div className="text-xs text-muted num mt-1">{x.sub}</div>
            <div className="text-sm mt-1.5 leading-snug">{x.label}</div>
          </div>
        ))}
      </section>

      <section className="card p-4 sm:p-5">
        <h2 className="font-bold mb-3">{t("m_stage_days")}</h2>
        <div className="space-y-2.5">
          {STAGES.map((s) => {
            const d = m.stageDays[s];
            return (
              <div key={s} className="grid grid-cols-[8.5rem_1fr_3.5rem] sm:grid-cols-[11rem_1fr_4rem] items-center gap-2.5">
                <span className="text-[0.95rem] leading-snug">{t(`s_${s}`)}</span>
                <div className="h-4 rounded bg-paper">
                  <div className="h-4 rounded bg-brand" style={{ width: `${((d ?? 0) / maxStage) * 100}%` }} />
                </div>
                <span className="num font-semibold text-right">{one(d)}</span>
              </div>
            );
          })}
        </div>
      </section>

      <section className="card p-4 sm:p-5">
        <h2 className="font-bold mb-2">{t("m_ai_title")}</h2>
        <dl className="grid sm:grid-cols-2 gap-x-6 gap-y-3">
          <Stat label={t("m_ai_share")} value={pct(m.aiTexts, m.officerTexts)} sub={`${m.aiTexts} ${t("m_of")} ${m.officerTexts}`} />
          <Stat label={t("m_ai_edited")} value={pct(m.aiEdited, m.aiTexts)} sub={`${m.aiEdited} ${t("m_of")} ${m.aiTexts}`} />
          <Stat label={t("m_ai_calls")} value={String(m.aiCalls)} sub={m.aiFailures ? `${m.aiFailures} ✕` : ""} />
          <Stat label={t("m_ai_ms")} value={m.aiAvgMs === null ? t("m_none") : `${(m.aiAvgMs / 1000).toFixed(1)} ${t("sec")}`} sub="" />
          <Stat label={t("m_returned")} value={String(m.returnedToApplicant)} sub="" />
        </dl>
      </section>

      <section className="card p-4 sm:p-5">
        <h2 className="font-bold">{t("reset_title")}</h2>
        <p className="text-muted mt-0.5 mb-3">{t("reset_note")}</p>
        <form action={resetDemoAction}>
          <button className="btn btn-outline">{t("reset_btn")}</button>
        </form>
      </section>
    </div>
  );
}

function Stat({ label, value, sub }: { label: string; value: string; sub: string }) {
  return (
    <div>
      <dd className="text-2xl font-bold num leading-tight">
        {value} {sub && <span className="text-xs font-normal text-muted">{sub}</span>}
      </dd>
      <dt className="text-sm text-muted leading-snug">{label}</dt>
    </div>
  );
}
