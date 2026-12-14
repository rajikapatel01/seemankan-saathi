/**
 * Automatic checks that need no AI. Anything that can be decided by comparing
 * two fields is done here, so it is instant, free and always the same.
 */
import type { Application, Locale } from "./types";

export interface Flag {
  level: "warn" | "info";
  text: string;
}

const TEN_ACRES_HA = 4.047;

export function feeExempt(app: Pick<Application, "category" | "area_ha">): boolean {
  return (
    (app.category === "अनुसूचित जाति" || app.category === "अनुसूचित जनजाति") &&
    app.area_ha < TEN_ACRES_HA
  );
}

export function ruleFlags(app: Application, locale: Locale): Flag[] {
  const hi = locale === "hi";
  const flags: Flag[] = [];

  const missing = app.documents.filter((d) => !d.submitted).map((d) => d.label);
  if (missing.length) {
    flags.push({
      level: "warn",
      text: hi ? `दस्तावेज़ संलग्न नहीं: ${missing.join(", ")}` : `Documents not attached: ${missing.join(", ")}`,
    });
  }

  if (!app.fee_paid) {
    flags.push(
      feeExempt(app)
        ? {
            level: "info",
            text: hi
              ? "शुल्क जमा नहीं, पर अ.जा./अ.ज.जा. वर्ग व 10 एकड़ से कम भूमि होने से छूट लागू"
              : "Fee not paid, but exempt: SC/ST applicant holding under 10 acres",
          }
        : { level: "warn", text: hi ? "सीमांकन शुल्क जमा नहीं है" : "Demarcation fee has not been paid" },
    );
  }

  if (app.crop_standing && app.stage !== "decision" && app.stage !== "closed") {
    flags.push({
      level: "info",
      text: hi
        ? "खेत में फसल खड़ी है — कटाई के बाद की तिथि दें (यह अवधि समय-सीमा में नहीं गिनी जाती)"
        : "Standing crop — fix a date after harvest (this period is excluded from the time limit)",
    });
  }

  if (app.neighbours.length === 0) {
    flags.push({
      level: "warn",
      text: hi ? "सरहदी कृषकों का विवरण नहीं है" : "No adjoining landholders are listed",
    });
  }

  const f = app.field;
  if (f && (app.stage === "decision" || app.stage === "closed" || app.rework)) {
    const diff = f.measured_area_ha - app.area_ha;
    const pct = Math.abs(diff / app.area_ha) * 100;
    if (pct >= 0.5) {
      flags.push({
        level: pct >= 2 ? "warn" : "info",
        text: hi
          ? `मौके का रकबा अभिलेख से ${Math.abs(diff).toFixed(3)} हे. ${diff < 0 ? "कम" : "अधिक"} (${pct.toFixed(1)}%)`
          : `Measured area is ${Math.abs(diff).toFixed(3)} ha ${diff < 0 ? "less" : "more"} than the record (${pct.toFixed(1)}%)`,
      });
    }
    if (f.encroachment) {
      flags.push({ level: "warn", text: hi ? "अतिक्रमण पाया गया" : "Encroachment was found" });
    }
    const absent = app.neighbours.filter(
      (nb) => nb.khasra !== "—" && !f.present.includes(nb.name.split(" ")[0]),
    );
    if (absent.length) {
      flags.push({
        level: "warn",
        text: hi
          ? `उपस्थिति में नाम नहीं: ${absent.map((a) => a.name).join(", ")} (सरहदी कृषक)`
          : `Not named as present: ${absent.map((a) => a.name).join(", ")} (adjoining holder)`,
      });
    }
  }
  return flags;
}
