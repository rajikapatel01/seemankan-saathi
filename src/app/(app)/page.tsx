import Link from "next/link";
import { ChevronRight, MapPin } from "lucide-react";
import { DueBadge, ReasonChips, StatusChip } from "@/components/ui";
import { getLocale, requireUser } from "@/lib/auth";
import { getT, type Key } from "@/lib/i18n";
import { attention, type Attention } from "@/lib/priority";
import { listApplications } from "@/lib/repo";
import type { Application } from "@/lib/types";
import { STAGE_OWNER } from "@/lib/workflow";

type Tab = "mine" | "others" | "closed";
type Row = { app: Application; a: Attention };

export default async function Dashboard({ searchParams }: PageProps<"/">) {
  const user = await requireUser();
  const locale = await getLocale();
  const t = getT(locale);
  const sp = await searchParams;
  const tab: Tab = sp.tab === "others" || sp.tab === "closed" ? sp.tab : "mine";

  const now = new Date();
  const rows: Row[] = (await listApplications()).map((app) => ({ app, a: attention(app, now) }));

  const isMine = ({ app }: Row) =>
    app.stage !== "closed" && app.status === "pending" && STAGE_OWNER[app.stage] === user.role;
  const mine = rows.filter(isMine).sort((x, y) => y.a.score - x.a.score);
  const closed = rows
    .filter((r) => r.app.stage === "closed")
    .sort((x, y) => y.app.updated_at.getTime() - x.app.updated_at.getTime());
  const others = rows.filter((r) => r.app.stage !== "closed" && !isMine(r)).sort((x, y) => y.a.score - x.a.score);

  const first = mine.filter((r) => r.a.reasons.length > 0).slice(0, 3);
  const firstIds = new Set(first.map((r) => r.app.id));
  const list = tab === "mine" ? mine.filter((r) => !firstIds.has(r.app.id)) : tab === "others" ? others : closed;

  const stats: { label: Key; value: number; tone: string }[] = [
    { label: "stat_mine", value: mine.length, tone: "text-ink" },
    { label: "stat_overdue", value: mine.filter((r) => r.a.reasons.includes("overdue")).length, tone: "text-urgent" },
    { label: "stat_due_soon", value: mine.filter((r) => r.a.reasons.includes("due_soon")).length, tone: "text-warn" },
    user.role === "patwari"
      ? { label: "stat_visits_today", value: mine.filter((r) => r.a.reasons.includes("visit_today")).length, tone: "text-brand" }
      : { label: "stat_orders_wait", value: mine.length, tone: "text-brand" },
  ];
  if (user.role === "tehsildar") stats.shift();

  const tabs: { key: Tab; label: Key; n: number }[] = [
    { key: "mine", label: "tab_mine", n: mine.length },
    { key: "others", label: "tab_others", n: others.length },
    { key: "closed", label: "tab_closed", n: closed.length },
  ];

  return (
    <div className="space-y-5">
      <h1 className="text-2xl font-bold leading-tight">
        {t("greeting")}, {user.name}
      </h1>

      <section className={`grid gap-2.5 ${stats.length === 4 ? "grid-cols-2 sm:grid-cols-4" : "grid-cols-3"}`}>
        {stats.map((s) => (
          <div key={s.label} className="card px-3.5 py-3">
            <div className={`text-3xl font-bold num leading-none ${s.tone}`}>{s.value}</div>
            <div className="text-sm text-muted mt-1.5 leading-snug">{t(s.label)}</div>
          </div>
        ))}
      </section>

      {tab === "mine" && (
        <section aria-labelledby="first-h">
          <h2 id="first-h" className="text-lg font-bold mb-2">{t("first_title")}</h2>
          {first.length === 0 ? (
            <p className="card px-4 py-3 text-muted">{t("first_empty")}</p>
          ) : (
            <ul className="space-y-2.5">
              {first.map((r) => (
                <CaseRow key={r.app.id} r={r} t={t} highlight />
              ))}
            </ul>
          )}
        </section>
      )}

      <section>
        <div className="flex gap-1.5 border-b border-line mb-3 overflow-x-auto" role="tablist">
          {tabs.map((x) => (
            <Link
              key={x.key}
              href={x.key === "mine" ? "/" : `/?tab=${x.key}`}
              role="tab"
              aria-selected={tab === x.key}
              className={`px-3.5 py-2.5 font-semibold whitespace-nowrap border-b-[3px] -mb-px ${
                tab === x.key ? "border-brand text-brand" : "border-transparent text-muted hover:text-ink"
              }`}
            >
              {t(x.label)} <span className="num font-normal">({x.n})</span>
            </Link>
          ))}
        </div>
        {tab === "mine" && <p className="text-xs text-muted mb-2.5">{t("sorted_note")}</p>}
        {list.length === 0 ? (
          <p className="card px-4 py-3 text-muted">{tab === "mine" && first.length ? "—" : t("list_empty")}</p>
        ) : (
          <ul className="space-y-2.5">
            {list.map((r) => (
              <CaseRow key={r.app.id} r={r} t={t} />
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

function CaseRow({ r, t, highlight }: { r: Row; t: (k: Key) => string; highlight?: boolean }) {
  const { app, a } = r;
  return (
    <li>
      <Link
        href={`/a/${app.id}`}
        className={`card flex items-center gap-3 px-4 py-3 hover:border-brand ${
          highlight ? "border-l-[5px] " + (a.reasons.includes("overdue") || a.reasons.includes("rework") ? "border-l-urgent" : "border-l-warn") : ""
        }`}
      >
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <span className="font-bold text-lg leading-snug">{app.applicant_name}</span>
            <DueBadge a={a} app={app} t={t} />
            <ReasonChips reasons={a.reasons} t={t} />
          </div>
          <div className="text-[0.95rem] text-muted flex flex-wrap items-center gap-x-3 gap-y-0.5 mt-0.5">
            <span className="inline-flex items-center gap-1">
              <MapPin size={14} aria-hidden /> {app.village}
            </span>
            <span className="num">{t("khasra")} {app.khasra_no}</span>
            <span>{app.reason}</span>
          </div>
          <div className="mt-1.5 flex flex-wrap items-center gap-2">
            <StatusChip app={app} t={t} />
            <span className="text-xs text-muted num">{app.id}</span>
          </div>
        </div>
        <ChevronRight className="text-muted shrink-0" aria-hidden />
      </Link>
    </li>
  );
}
