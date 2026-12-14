import { getDb } from "./db";
import { ymdIST } from "./seed";
import type { ActionKey, AiUse, Application, EventRow, OpenStage, User } from "./types";
import { applyTransition, STAGES, type ActionInput } from "./workflow";

export class ConflictError extends Error {}
export class NotFoundError extends Error {}

export async function listApplications(): Promise<Application[]> {
  const db = await getDb();
  return db.query<Application>("select * from applications order by due_at");
}

export async function getApplication(id: string): Promise<Application | null> {
  const db = await getDb();
  const rows = await db.query<Application>("select * from applications where id = $1", [id]);
  return rows[0] ?? null;
}

export async function getEvents(id: string): Promise<EventRow[]> {
  const db = await getDb();
  return db.query<EventRow>("select * from events where application_id = $1 order by at, id", [id]);
}

export async function findUserByUsername(username: string) {
  const db = await getDb();
  const rows = await db.query<User & { pass_hash: string }>(
    "select id, name, role, post, pass_hash from users where username = $1",
    [username],
  );
  return rows[0] ?? null;
}

/**
 * The only way an application ever changes. State change and history row are
 * written in one transaction, so there is no state without a history entry.
 * `version` is an optimistic lock: if someone else acted on the case since
 * this officer opened it, the action is refused instead of overwriting.
 */
export async function performAction(args: {
  id: string;
  version: number;
  user: User;
  action: ActionKey;
  input: Omit<ActionInput, "today">;
  ai: AiUse;
}): Promise<void> {
  const db = await getDb();
  await db.tx(async (q) => {
    const [app] = await q.query<Application>("select * from applications where id = $1 for update", [args.id]);
    if (!app) throw new NotFoundError();
    if (app.version !== args.version) throw new ConflictError();

    const now = new Date();
    const t = applyTransition(app, args.user.role, args.action, { ...args.input, today: ymdIST(now) });

    if (t.patch.decision && args.action === "approve") {
      const [{ n }] = await q.query<{ n: number }>(
        "select count(*)::int as n from applications where status = 'approved'",
      );
      t.patch.decision.order_no = `सीमां/${ymdIST(now).slice(0, 4)}/${115 + n}`;
    }

    await q.query(
      `update applications set
         stage = $2, status = $3, rework = $4,
         scrutiny = coalesce($5::jsonb, scrutiny),
         notice = coalesce($6::jsonb, notice),
         field = coalesce($7::jsonb, field),
         decision = coalesce($8::jsonb, decision),
         updated_at = $9, closed_at = $10, version = version + 1
       where id = $1`,
      [
        app.id,
        t.stage,
        t.status,
        t.rework,
        t.patch.scrutiny ? JSON.stringify(t.patch.scrutiny) : null,
        t.patch.notice ? JSON.stringify(t.patch.notice) : null,
        t.patch.field ? JSON.stringify(t.patch.field) : null,
        t.patch.decision ? JSON.stringify(t.patch.decision) : null,
        now,
        t.closed ? now : null,
      ],
    );
    await q.query(
      `insert into events (application_id, at, actor_name, actor_role, action, from_stage, to_stage, note, ai)
       values ($1, $2, $3, $4, $5, $6, $7, $8, $9)`,
      [app.id, now, args.user.name, args.user.role, args.action, app.stage, t.stage, t.note, args.ai],
    );
  });
}

export async function logAiCall(row: { application_id: string; task: string; user_id: string; ms: number; ok: boolean }) {
  const db = await getDb();
  await db.query("insert into ai_calls (application_id, task, user_id, ms, ok) values ($1, $2, $3, $4, $5)", [
    row.application_id,
    row.task,
    row.user_id,
    row.ms,
    row.ok,
  ]);
}

const DAY = 86_400_000;

export interface Metrics {
  open: number;
  openOverdue: number;
  closed: number;
  closedOnTime: number;
  avgDaysToClose: number | null;
  stageDays: Record<OpenStage, number | null>;
  returnedToApplicant: number;
  reworkByTehsildar: number;
  reportsSubmitted: number;
  aiTexts: number;
  aiEdited: number;
  officerTexts: number;
  aiCalls: number;
  aiFailures: number;
  aiAvgMs: number | null;
}

export async function getMetrics(): Promise<Metrics> {
  const db = await getDb();
  const [apps, events, ai] = await Promise.all([
    db.query<Application>("select * from applications"),
    db.query<EventRow>("select * from events order by application_id, at, id"),
    db.query<{ n: number; fail: number; ms: number | null }>(
      "select count(*)::int as n, count(*) filter (where not ok)::int as fail, avg(ms)::float as ms from ai_calls",
    ),
  ]);
  const now = Date.now();
  const closed = apps.filter((a) => a.stage === "closed" && a.closed_at);
  const open = apps.filter((a) => a.stage !== "closed");

  // Time spent in each stage = gap between entering it and leaving it.
  const sums: Record<string, { total: number; n: number }> = {};
  const byApp = new Map<string, EventRow[]>();
  for (const e of events) {
    if (!byApp.has(e.application_id)) byApp.set(e.application_id, []);
    byApp.get(e.application_id)!.push(e);
  }
  for (const list of byApp.values()) {
    let enteredAt = list[0].at.getTime();
    for (const e of list.slice(1)) {
      if (e.from_stage && e.to_stage && e.from_stage !== e.to_stage) {
        const s = (sums[e.from_stage] ??= { total: 0, n: 0 });
        s.total += e.at.getTime() - enteredAt;
        s.n += 1;
        enteredAt = e.at.getTime();
      }
    }
  }
  const stageDays = Object.fromEntries(
    STAGES.map((s) => [s, sums[s] ? sums[s].total / sums[s].n / DAY : null]),
  ) as Metrics["stageDays"];

  const officer = events.filter((e) => e.actor_role !== "applicant" && e.note);
  const aiTexts = officer.filter((e) => e.ai !== "none");

  return {
    open: open.length,
    openOverdue: open.filter((a) => a.due_at.getTime() < now).length,
    closed: closed.length,
    closedOnTime: closed.filter((a) => a.closed_at!.getTime() <= a.due_at.getTime()).length,
    avgDaysToClose: closed.length
      ? closed.reduce((s, a) => s + (a.closed_at!.getTime() - a.submitted_at.getTime()), 0) / closed.length / DAY
      : null,
    stageDays,
    returnedToApplicant: events.filter((e) => e.action === "return_applicant").length,
    reworkByTehsildar: events.filter((e) => e.action === "return_field").length,
    reportsSubmitted: events.filter((e) => e.action === "submit_report").length,
    aiTexts: aiTexts.length,
    aiEdited: aiTexts.filter((e) => e.ai === "edited").length,
    officerTexts: officer.length,
    aiCalls: ai[0]?.n ?? 0,
    aiFailures: ai[0]?.fail ?? 0,
    aiAvgMs: ai[0]?.ms ?? null,
  };
}
