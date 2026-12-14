/**
 * "What needs attention first" is decided by plain, explainable rules, not by
 * AI: an officer must be able to see exactly why a case is at the top.
 */
import type { Application } from "./types";
import { ymdIST } from "./seed";

const DAY = 86_400_000;

export type Reason = "overdue" | "rework" | "visit_today" | "visit_missed" | "due_soon";

export interface Attention {
  daysLeft: number;
  reasons: Reason[];
  score: number;
}

export function daysLeft(app: Pick<Application, "due_at">, now: Date): number {
  return Math.ceil((app.due_at.getTime() - now.getTime()) / DAY);
}

export function attention(app: Application, now: Date): Attention {
  const left = daysLeft(app, now);
  const reasons: Reason[] = [];
  let score = -left; // base: sooner deadline first

  if (app.stage !== "closed" && app.status === "pending") {
    if (left < 0) {
      reasons.push("overdue");
      score += 1000;
    }
    if (app.rework) {
      reasons.push("rework");
      score += 500;
    }
    if (app.stage === "field" && app.notice && !app.rework) {
      const today = ymdIST(now);
      if (app.notice.visit_date === today) {
        reasons.push("visit_today");
        score += 400;
      } else if (app.notice.visit_date < today) {
        reasons.push("visit_missed");
        score += 300;
      }
    }
    if (left >= 0 && left <= 5) {
      reasons.push("due_soon");
      score += 200;
    }
  }
  return { daysLeft: left, reasons, score };
}
