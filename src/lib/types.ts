export type Role = "patwari" | "tehsildar";
export type Stage = "scrutiny" | "notice" | "field" | "decision" | "closed";
export type OpenStage = Exclude<Stage, "closed">;
export type Status = "pending" | "with_applicant" | "approved" | "rejected";
export type Locale = "hi" | "en";

export type ActionKey =
  | "forward_scrutiny"
  | "issue_notice"
  | "submit_report"
  | "return_applicant"
  | "resubmit"
  | "approve"
  | "reject"
  | "return_field";

/** How an AI draft ended up in the text the officer finally sent. */
export type AiUse = "none" | "used" | "edited";

export interface Doc {
  key: string;
  label: string;
  submitted: boolean;
}

export interface Neighbour {
  name: string;
  khasra: string;
  side: string;
}

export interface ScrutinyData {
  docs_complete: boolean;
  fee_ok: boolean;
  record_match: boolean;
}

export interface NoticeData {
  visit_date: string; // YYYY-MM-DD
  visit_time: string; // HH:MM
  text: string;
}

export interface FieldData {
  measured_area_ha: number;
  encroachment: boolean;
  encroachment_detail: string;
  present: string;
  witnesses: string;
  report_text: string;
  recommendation: "confirm" | "not_confirm";
}

export interface DecisionData {
  order_text: string;
  order_no: string | null;
}

export interface Application {
  id: string;
  applicant_name: string;
  father_name: string;
  mobile: string;
  village: string;
  halka: string;
  khasra_no: string;
  area_ha: number;
  category: string;
  reason: string;
  statement: string;
  fee_paid: boolean;
  challan_no: string | null;
  crop_standing: boolean;
  documents: Doc[];
  neighbours: Neighbour[];
  stage: Stage;
  status: Status;
  /** true when the Tehsildar sent the case back for re-measurement */
  rework: boolean;
  scrutiny: ScrutinyData | null;
  notice: NoticeData | null;
  field: FieldData | null;
  decision: DecisionData | null;
  submitted_at: Date;
  due_at: Date;
  updated_at: Date;
  closed_at: Date | null;
  version: number;
}

export interface EventRow {
  id: number;
  application_id: string;
  at: Date;
  actor_name: string;
  actor_role: Role | "applicant" | "system";
  action: string;
  from_stage: Stage | null;
  to_stage: Stage | null;
  note: string;
  ai: AiUse;
}

export interface User {
  id: string;
  name: string;
  role: Role;
  post: string;
}
