import assert from "node:assert/strict";
import { test } from "node:test";
import type { Application } from "./types";
import { applyTransition, availableActions, WorkflowError, type ActionInput } from "./workflow";

type Core = Pick<Application, "stage" | "status" | "rework">;
const at = (stage: Core["stage"], status: Core["status"] = "pending", rework = false): Core => ({ stage, status, rework });
const today = "2026-12-14";
const base: ActionInput = { today };

const code = (fn: () => unknown) => {
  try {
    fn();
  } catch (e) {
    if (e instanceof WorkflowError) return e.code;
    throw e;
  }
  return "no_error";
};

const goodField = {
  measured_area_ha: 1.2,
  encroachment: false,
  present: "आवेदक, पड़ोसी",
  report_text: "मौके पर सीमांकन किया गया, रकबा अभिलेख के अनुसार पाया गया।",
  recommendation: "confirm" as const,
};

test("happy path runs through all four steps to approval", () => {
  let s: Core = at("scrutiny");
  const step = (role: "patwari" | "tehsildar", action: Parameters<typeof applyTransition>[2], input: Partial<ActionInput>) => {
    const t = applyTransition(s, role, action, { ...base, ...input });
    s = { stage: t.stage, status: t.status, rework: t.rework };
    return t;
  };
  step("patwari", "forward_scrutiny", { scrutiny: { docs_complete: true, fee_ok: true, record_match: true } });
  assert.equal(s.stage, "notice");
  step("patwari", "issue_notice", { notice: { visit_date: "2026-12-20", visit_time: "11:00", text: "सीमांकन की सूचना — नियत तिथि पर उपस्थित रहें।" } });
  assert.equal(s.stage, "field");
  step("patwari", "submit_report", { field: goodField });
  assert.equal(s.stage, "decision");
  const t = step("tehsildar", "approve", { note: "सीमांकन की पुष्टि की जाती है।" });
  assert.deepEqual([s.stage, s.status, t.closed], ["closed", "approved", true]);
});

test("each role only sees actions for the steps it owns", () => {
  assert.deepEqual(availableActions(at("scrutiny"), "tehsildar"), []);
  assert.deepEqual(availableActions(at("decision"), "patwari"), []);
  assert.deepEqual(availableActions(at("decision"), "tehsildar"), ["approve", "reject", "return_field"]);
  assert.deepEqual(availableActions(at("closed", "approved"), "tehsildar"), []);
});

test("the Patwari cannot approve, and nobody can act on a closed case", () => {
  assert.equal(code(() => applyTransition(at("decision"), "patwari", "approve", { ...base, note: "स्वीकृत किया जाता है" })), "not_your_turn");
  assert.equal(code(() => applyTransition(at("scrutiny"), "patwari", "approve", { ...base, note: "स्वीकृत किया जाता है" })), "not_allowed");
  assert.equal(code(() => applyTransition(at("closed", "rejected"), "tehsildar", "approve", { ...base, note: "स्वीकृत किया जाता है" })), "closed");
});

test("scrutiny cannot be forwarded with a check unticked", () => {
  assert.equal(
    code(() => applyTransition(at("scrutiny"), "patwari", "forward_scrutiny", { ...base, scrutiny: { docs_complete: true, fee_ok: false, record_match: true } })),
    "checks_incomplete",
  );
});

test("reject, return and approve all need written reasons", () => {
  for (const action of ["approve", "reject", "return_field"] as const) {
    assert.equal(code(() => applyTransition(at("decision"), "tehsildar", action, { ...base, note: "ठीक" })), "note_required");
  }
  assert.equal(code(() => applyTransition(at("scrutiny"), "patwari", "return_applicant", base)), "note_required");
});

test("a visit cannot be fixed in the past", () => {
  const notice = { visit_date: "2026-12-13", visit_time: "11:00", text: "सीमांकन की सूचना — नियत तिथि पर उपस्थित रहें।" };
  assert.equal(code(() => applyTransition(at("notice"), "patwari", "issue_notice", { ...base, notice })), "date_past");
  assert.equal(code(() => applyTransition(at("notice"), "patwari", "issue_notice", { ...base, notice: { ...notice, visit_date: today } })), "no_error");
});

test("a field report needs area, attendance, text, recommendation and encroachment detail", () => {
  const run = (field: object) => code(() => applyTransition(at("field"), "patwari", "submit_report", { ...base, field }));
  assert.equal(run({ ...goodField, measured_area_ha: 0 }), "area_required");
  assert.equal(run({ ...goodField, present: " " }), "present_required");
  assert.equal(run({ ...goodField, report_text: "छोटा" }), "text_required");
  assert.equal(run({ ...goodField, recommendation: undefined }), "recommendation_required");
  assert.equal(run({ ...goodField, encroachment: true }), "detail_required");
  assert.equal(run(goodField), "no_error");
});

test("return to applicant pauses the case in place and resubmit resumes it", () => {
  const back = applyTransition(at("scrutiny"), "patwari", "return_applicant", { ...base, note: "शुल्क का चालान संलग्न करें।" });
  assert.deepEqual([back.stage, back.status], ["scrutiny", "with_applicant"]);
  assert.deepEqual(availableActions(back, "patwari"), ["resubmit"]);
  const again = applyTransition(back, "patwari", "resubmit", base);
  assert.deepEqual([again.stage, again.status], ["scrutiny", "pending"]);
});

test("Tehsildar's return sends the case back to the field marked as rework, cleared on resubmission", () => {
  const back = applyTransition(at("decision"), "tehsildar", "return_field", { ...base, note: "पड़ोसी की उपस्थिति में पुनः माप करें।" });
  assert.deepEqual([back.stage, back.status, back.rework], ["field", "pending", true]);
  const again = applyTransition(back, "patwari", "submit_report", { ...base, field: goodField });
  assert.deepEqual([again.stage, again.rework], ["decision", false]);
});
