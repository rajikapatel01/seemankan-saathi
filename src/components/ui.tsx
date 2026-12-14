import type { T } from "@/lib/i18n";
import type { Attention, Reason } from "@/lib/priority";
import type { Application } from "@/lib/types";

export function DueBadge({ a, app, t }: { a: Attention; app: Application; t: T }) {
  if (app.stage === "closed") return null;
  const d = a.daysLeft;
  const [cls, text] =
    d < 0
      ? ["bg-urgent text-white", `${-d} ${t("days_over")}`]
      : d === 0
        ? ["bg-urgent-soft text-urgent", t("due_today")]
        : d <= 5
          ? ["bg-warn-soft text-warn", `${d} ${t("days_left")}`]
          : ["bg-paper text-muted", `${d} ${t("days_left")}`];
  return <span className={`chip num ${cls}`}>{text}</span>;
}

const REASON_CLS: Record<Reason, string> = {
  overdue: "bg-urgent-soft text-urgent",
  rework: "bg-urgent-soft text-urgent",
  visit_today: "bg-brand-soft text-brand",
  visit_missed: "bg-warn-soft text-warn",
  due_soon: "bg-warn-soft text-warn",
};

export function ReasonChips({ reasons, t }: { reasons: Reason[]; t: T }) {
  // "overdue"/"due soon" are already said by the days badge.
  const shown = reasons.filter((r) => r !== "overdue" && r !== "due_soon");
  if (!shown.length) return null;
  return (
    <>
      {shown.map((r) => (
        <span key={r} className={`chip ${REASON_CLS[r]}`}>{t(`r_${r}`)}</span>
      ))}
    </>
  );
}

export function StatusChip({ app, t }: { app: Application; t: T }) {
  if (app.status === "approved") return <span className="chip bg-ok-soft text-ok">{t("st_approved")}</span>;
  if (app.status === "rejected") return <span className="chip bg-urgent-soft text-urgent">{t("st_rejected")}</span>;
  if (app.status === "with_applicant") return <span className="chip bg-warn-soft text-warn">{t("st_with_applicant")}</span>;
  return <span className="chip bg-brand-soft text-brand">{t(`s_${app.stage}`)}</span>;
}
