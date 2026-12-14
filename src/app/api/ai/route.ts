import { NextResponse } from "next/server";
import { runAi, TASKS, type AiExtra, type Task } from "@/lib/ai";
import { getLocale, getUser } from "@/lib/auth";
import { getApplication, logAiCall } from "@/lib/repo";
import { STAGE_OWNER } from "@/lib/workflow";

export const maxDuration = 60;

// Which step each AI task belongs to: an officer can only ask for help with
// the step that is actually on their desk.
const TASK_STAGE: Record<Task, "scrutiny" | "notice" | "field" | "decision"> = {
  scrutiny: "scrutiny",
  notice: "notice",
  report: "field",
  brief: "decision",
  order: "decision",
};

export async function POST(req: Request) {
  const user = await getUser();
  if (!user) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

  const body = (await req.json().catch(() => null)) as
    | { id?: string; task?: Task; extra?: AiExtra }
    | null;
  if (!body?.id || !body.task || !TASKS.includes(body.task)) {
    return NextResponse.json({ error: "bad_request" }, { status: 400 });
  }

  // The case is always re-read from the database; the browser only supplies
  // what the officer has typed but not yet saved.
  const app = await getApplication(body.id);
  if (!app) return NextResponse.json({ error: "not_found" }, { status: 404 });
  const stage = TASK_STAGE[body.task];
  if (app.stage !== stage || STAGE_OWNER[stage] !== user.role) {
    return NextResponse.json({ error: "forbidden" }, { status: 403 });
  }

  const started = Date.now();
  try {
    const result = await runAi(body.task, app, body.extra ?? {}, await getLocale());
    await logAiCall({ application_id: app.id, task: body.task, user_id: user.id, ms: Date.now() - started, ok: true });
    return NextResponse.json({ result });
  } catch (e) {
    console.error("ai failed", body.task, e instanceof Error ? e.message : e);
    await logAiCall({ application_id: app.id, task: body.task, user_id: user.id, ms: Date.now() - started, ok: false }).catch(() => {});
    return NextResponse.json({ error: "ai_unavailable" }, { status: 503 });
  }
}
