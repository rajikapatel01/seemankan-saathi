/**
 * The whole सीमांकन workflow as one pure function.
 *
 * No database, no clock, no framework: given an application, who is acting,
 * what they want to do and what they typed, it either returns the next state
 * or throws a WorkflowError. The server calls this inside a transaction, the
 * UI calls availableActions() to decide which buttons to show, and the tests
 * exercise it directly.
 */
import type {
  ActionKey,
  Application,
  DecisionData,
  FieldData,
  NoticeData,
  OpenStage,
  Role,
  ScrutinyData,
  Stage,
  Status,
} from "./types";

export const STAGES: OpenStage[] = ["scrutiny", "notice", "field", "decision"];

export const STAGE_OWNER: Record<OpenStage, Role> = {
  scrutiny: "patwari",
  notice: "patwari",
  field: "patwari",
  decision: "tehsildar",
};

export type WorkflowErrorCode =
  | "closed"
  | "not_your_turn"
  | "not_allowed"
  | "note_required"
  | "checks_incomplete"
  | "date_required"
  | "date_past"
  | "text_required"
  | "area_required"
  | "present_required"
  | "recommendation_required"
  | "detail_required";

export class WorkflowError extends Error {
  constructor(public code: WorkflowErrorCode) {
    super(code);
  }
}

export interface ActionInput {
  note?: string;
  scrutiny?: Partial<ScrutinyData>;
  notice?: Partial<NoticeData>;
  field?: Partial<FieldData>;
  /** YYYY-MM-DD in the office's timezone; passed in so the function stays pure */
  today: string;
}

export interface Transition {
  stage: Stage;
  status: Status;
  rework: boolean;
  closed: boolean;
  note: string;
  patch: {
    scrutiny?: ScrutinyData;
    notice?: NoticeData;
    field?: FieldData;
    decision?: DecisionData;
  };
}

type Core = Pick<Application, "stage" | "status" | "rework">;

export function availableActions(app: Core, role: Role): ActionKey[] {
  if (app.stage === "closed") return [];
  if (STAGE_OWNER[app.stage] !== role) return [];
  if (app.status === "with_applicant") return ["resubmit"];
  switch (app.stage) {
    case "scrutiny":
      return ["forward_scrutiny", "return_applicant"];
    case "notice":
      return ["issue_notice"];
    case "field":
      return ["submit_report", "return_applicant"];
    case "decision":
      return ["approve", "reject", "return_field"];
  }
}

const MIN_NOTE = 10;

function needNote(note: string | undefined): string {
  const n = (note ?? "").trim();
  if (n.length < MIN_NOTE) throw new WorkflowError("note_required");
  return n;
}

export function applyTransition(
  app: Core,
  role: Role,
  action: ActionKey,
  input: ActionInput,
): Transition {
  if (app.stage === "closed") throw new WorkflowError("closed");
  if (STAGE_OWNER[app.stage] !== role) throw new WorkflowError("not_your_turn");
  if (!availableActions(app, role).includes(action)) {
    throw new WorkflowError("not_allowed");
  }

  const stay = { stage: app.stage, rework: app.rework, closed: false };

  switch (action) {
    case "resubmit":
      return { ...stay, status: "pending", note: (input.note ?? "").trim(), patch: {} };

    case "return_applicant":
      return { ...stay, status: "with_applicant", note: needNote(input.note), patch: {} };

    case "forward_scrutiny": {
      const s = input.scrutiny ?? {};
      if (!s.docs_complete || !s.fee_ok || !s.record_match) {
        throw new WorkflowError("checks_incomplete");
      }
      return {
        stage: "notice",
        status: "pending",
        rework: false,
        closed: false,
        note: (input.note ?? "").trim(),
        patch: { scrutiny: { docs_complete: true, fee_ok: true, record_match: true } },
      };
    }

    case "issue_notice": {
      const n = input.notice ?? {};
      if (!n.visit_date || !/^\d{4}-\d{2}-\d{2}$/.test(n.visit_date)) {
        throw new WorkflowError("date_required");
      }
      if (n.visit_date < input.today) throw new WorkflowError("date_past");
      const text = (n.text ?? "").trim();
      if (text.length < 20) throw new WorkflowError("text_required");
      return {
        stage: "field",
        status: "pending",
        rework: app.rework,
        closed: false,
        note: (input.note ?? "").trim(),
        patch: {
          notice: { visit_date: n.visit_date, visit_time: n.visit_time || "11:00", text },
        },
      };
    }

    case "submit_report": {
      const f = input.field ?? {};
      const area = Number(f.measured_area_ha);
      if (!Number.isFinite(area) || area <= 0) throw new WorkflowError("area_required");
      const present = (f.present ?? "").trim();
      if (!present) throw new WorkflowError("present_required");
      const encroachment = Boolean(f.encroachment);
      const detail = (f.encroachment_detail ?? "").trim();
      if (encroachment && !detail) throw new WorkflowError("detail_required");
      const report = (f.report_text ?? "").trim();
      if (report.length < 30) throw new WorkflowError("text_required");
      if (f.recommendation !== "confirm" && f.recommendation !== "not_confirm") {
        throw new WorkflowError("recommendation_required");
      }
      return {
        stage: "decision",
        status: "pending",
        rework: false,
        closed: false,
        note: (input.note ?? "").trim(),
        patch: {
          field: {
            measured_area_ha: area,
            encroachment,
            encroachment_detail: encroachment ? detail : "",
            present,
            witnesses: (f.witnesses ?? "").trim(),
            report_text: report,
            recommendation: f.recommendation,
          },
        },
      };
    }

    case "approve": {
      const text = needNote(input.note);
      return {
        stage: "closed",
        status: "approved",
        rework: false,
        closed: true,
        note: text,
        patch: { decision: { order_text: text, order_no: null } },
      };
    }

    case "reject": {
      const text = needNote(input.note);
      return {
        stage: "closed",
        status: "rejected",
        rework: false,
        closed: true,
        note: text,
        patch: { decision: { order_text: text, order_no: null } },
      };
    }

    case "return_field":
      return {
        stage: "field",
        status: "pending",
        rework: true,
        closed: false,
        note: needNote(input.note),
        patch: {},
      };
  }
}
