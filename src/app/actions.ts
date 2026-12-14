"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createSession, destroySession, getLocale, getUser, setLocaleCookie } from "@/lib/auth";
import { getDb } from "@/lib/db";
import type { Key } from "@/lib/i18n";
import { verifyPassword } from "@/lib/password";
import { ConflictError, findUserByUsername, performAction } from "@/lib/repo";
import { resetDemo } from "@/lib/schema";
import type { ActionKey, AiUse } from "@/lib/types";
import { WorkflowError } from "@/lib/workflow";

export interface FormState {
  error?: Key;
}

export async function login(_prev: FormState, form: FormData): Promise<FormState> {
  const username = String(form.get("username") ?? "").trim().toLowerCase();
  const password = String(form.get("password") ?? "");
  const user = username ? await findUserByUsername(username) : null;
  if (!user || !verifyPassword(password, user.pass_hash)) return { error: "login_error" };
  await createSession({ id: user.id, name: user.name, role: user.role, post: user.post });
  redirect("/");
}

export async function logout() {
  await destroySession();
  redirect("/login");
}

export async function switchLocale() {
  await setLocaleCookie((await getLocale()) === "hi" ? "en" : "hi");
  revalidatePath("/", "layout");
}

const ACTIONS: ActionKey[] = [
  "forward_scrutiny",
  "issue_notice",
  "submit_report",
  "return_applicant",
  "resubmit",
  "approve",
  "reject",
  "return_field",
];

export async function act(_prev: FormState, form: FormData): Promise<FormState> {
  const user = await getUser();
  if (!user) redirect("/login");

  const id = String(form.get("id") ?? "");
  const action = String(form.get("action") ?? "") as ActionKey;
  if (!ACTIONS.includes(action)) return { error: "e_not_allowed" };
  const str = (k: string) => String(form.get(k) ?? "");
  const aiRaw = str("ai");
  const ai: AiUse = aiRaw === "used" || aiRaw === "edited" ? aiRaw : "none";

  try {
    await performAction({
      id,
      version: Number(form.get("version")),
      user,
      action,
      ai,
      input: {
        note: str("note"),
        scrutiny: {
          docs_complete: form.get("docs_complete") === "on",
          fee_ok: form.get("fee_ok") === "on",
          record_match: form.get("record_match") === "on",
        },
        notice: { visit_date: str("visit_date"), visit_time: str("visit_time"), text: str("notice_text") },
        field: {
          measured_area_ha: Number(str("measured_area_ha")),
          encroachment: str("encroachment") === "yes",
          encroachment_detail: str("encroachment_detail"),
          present: str("present"),
          witnesses: str("witnesses"),
          report_text: str("report_text"),
          recommendation: str("recommendation") as "confirm" | "not_confirm",
        },
      },
    });
  } catch (e) {
    if (e instanceof WorkflowError) return { error: `e_${e.code}` };
    if (e instanceof ConflictError) return { error: "e_conflict" };
    console.error("act failed", e);
    return { error: "e_unknown" };
  }
  revalidatePath("/", "layout");
  redirect(`/a/${id}?done=1`);
}

export async function resetDemoAction() {
  const user = await getUser();
  if (!user) redirect("/login");
  await resetDemo(await getDb());
  revalidatePath("/", "layout");
  redirect("/");
}
