// The Danger Meter for a real profile (super prompt 4.3 to 4.5): which health factor applies,
// today's symptom factor, the action-plan floor and the confidence label. The arithmetic itself
// stays in lib/risk (computeEffectiveAqi), so the old meters keep working unchanged.
//
//   baseFactor   = doctorApprovedFactor ?? (M_condition × M_group × M_findings)
//   healthFactor = baseFactor × M_symptom          (M_symptom = 1 + 0.1 × score; 1.0 without a check-in)
//   effectiveAQI = round(min(500, AQI × healthFactor × M_activity × M_protection))
//   level        = max(level, action-plan floor)
//
// Weights are illustrative (data/risk-rules.json); the medical advisor must approve them.
import rules from "@/data/risk-rules.json";
import config from "@/data/app-config.json";
import { SCHEMA, conditionsKnown, hasCondition, isVisible, recentReports, type CheckIn, type HealthProfile, type MedicalReport } from "@/lib/profile";
import { healthStatus, type HealthStatus } from "@/lib/healthStatus";
import { computeEffectiveAqi, riskScore, withFloor, type ActivityId, type Level, type LevelId, type ProtectionId, type RiskInput, type RiskResult } from "@/lib/risk";

const HF = rules.healthFactor;
/** Strips float noise from a product of factors (1.5 × 1.2 = 1.7999999999999998 → 1.8). */
const r4 = (x: number) => Math.round(x * 1e4) / 1e4;

export type FindingId = "fev1Low" | "type2Marker" | "lowOxygen";

export interface FactorPart {
  factor: number;
  /** What added to it, e.g. ["asthmaOrCopd", "currentSmoker"] or ["age5to12"]. */
  items: string[];
}

export interface FindingsResult extends FactorPart {
  items: FindingId[];
  /** Findings on confirmed reports that a doctor hasn't approved yet: shown with "Discuss with your doctor", no effect on the meter. */
  pending: FindingId[];
  /** FEV₁/FVC under 0.70 with no asthma or COPD recorded: never changes the meter, only "Discuss this result with your doctor". */
  discussRatio: boolean;
}

export interface BaseHealthFactor {
  factor: number;
  /** "doctor" = set by the linked doctor, which always wins (safety rule 7). */
  source: "doctor" | "profile";
  condition: FactorPart;
  group: FactorPart;
  findings: FindingsResult;
}

/** M_condition: asthma or COPD +0.50, heart +0.35, diabetes +0.15, rhinitis +0.10, current smoker +0.15; at most 2.2. */
export function conditionFactor(p: HealthProfile): FactorPart {
  if (p.consent === false) return { factor: 1, items: [] };
  const c = HF.condition;
  const parts: [boolean, string, number][] = [
    [hasCondition(p, "asthma", "copd"), "asthmaOrCopd", c.asthmaOrCopd],
    [hasCondition(p, "heart"), "heart", c.heart],
    [hasCondition(p, "diabetes"), "diabetes", c.diabetes],
    [hasCondition(p, "rhinitis"), "rhinitis", c.rhinitis],
    [p.smoking === "current", "currentSmoker", HF.currentSmoker],
  ];
  const on = parts.filter(([yes]) => yes);
  return { factor: r4(Math.min(HF.conditionCap, 1 + on.reduce((s, [, , w]) => s + w, 0))), items: on.map(([, id]) => id) };
}

const PREGNANT_FIELD = SCHEMA.fields.find((f) => f.id === "pregnant")!;

/** M_group: pregnancy +0.30, under 5 +0.35, 5 to 12 +0.20, 65 and over +0.30. */
export function groupFactor(p: HealthProfile): FactorPart {
  const g = HF.group;
  const items: string[] = [];
  let add = 0;
  if (p.pregnant === "yes" && isVisible(PREGNANT_FIELD, p)) {
    add += g.pregnancy;
    items.push("pregnancy");
  }
  if (typeof p.age === "number") {
    const id = p.age < 5 ? "under5" : p.age <= 12 ? "age5to12" : p.age >= 65 ? "age65plus" : null;
    if (id) {
      add += g[id];
      items.push(id);
    }
  }
  return { factor: r4(1 + add), items };
}

function findingsOf(r: MedicalReport, p: HealthProfile): FindingId[] {
  const f = HF.findings;
  const v = r.values;
  const child = typeof p.age === "number" && p.age < f.childUnder;
  const ids: FindingId[] = [];
  if (typeof v.fev1PctPredicted === "number" && v.fev1PctPredicted < f.fev1BelowPct) ids.push("fev1Low");
  if (v.eosinophilsAboveRange || (typeof v.fenoPpb === "number" && v.fenoPpb > (child ? f.fenoHighChild : f.fenoHighAdult))) ids.push("type2Marker");
  if ((typeof v.spo2 === "number" && v.spo2 <= f.spo2AtMost) || (typeof v.pao2 === "number" && v.pao2 < f.pao2Below)) ids.push("lowOxygen");
  return ids;
}

const FINDING_WEIGHT: Record<FindingId, number> = { fev1Low: HF.findings.fev1Low, type2Marker: HF.findings.type2Marker, lowOxygen: HF.findings.lowOxygen };

/**
 * M_findings from confirmed reports up to 12 months old. Only findings a doctor has approved
 * count (owner, 3 Dec 2026); each counts once; at most 1.25.
 */
export function findingsFactor(p: HealthProfile, today = config.today): FindingsResult {
  const reports = p.consent === false ? [] : recentReports(p, today, HF.findings.maxAgeMonths);
  const collect = (list: MedicalReport[]) => [...new Set(list.flatMap((r) => findingsOf(r, p)))];
  const items = collect(reports.filter((r) => r.doctorApproved));
  const pending = collect(reports.filter((r) => !r.doctorApproved)).filter((id) => !items.includes(id));
  const discussRatio =
    !hasCondition(p, "asthma", "copd") && reports.some((r) => typeof r.values.fev1Fvc === "number" && r.values.fev1Fvc < HF.findings.ratioBelow);
  const factor = r4(Math.min(HF.findings.cap, 1 + items.reduce((s, id) => s + FINDING_WEIGHT[id], 0)));
  return { factor, items, pending, discussRatio };
}

/** The doctor's approved factor if there is one (Nadia 1.50, later 1.35); otherwise condition × group × findings. */
export function baseHealthFactor(p: HealthProfile, today = config.today): BaseHealthFactor {
  const condition = conditionFactor(p);
  const group = groupFactor(p);
  const findings = findingsFactor(p, today);
  if (typeof p.doctorApprovedFactor === "number") return { factor: p.doctorApprovedFactor, source: "doctor", condition, group, findings };
  return { factor: r4(condition.factor * group.factor * findings.factor), source: "profile", condition, group, findings };
}

/** M_symptom = 1 + 0.1 × today's score (0–12). No check-in = 1.0: missing data never raises the meter. */
export function symptomFactor(score: number | null): number {
  if (score == null) return 1;
  return r4(1 + rules.symptoms.perPoint * Math.min(rules.symptoms.maxScore, Math.max(0, score)));
}

export type Confidence = "low" | "medium" | "high";

/**
 * How much useful data the meter has (not the completion ring). Low: conditions unknown or
 * health-data consent declined. High: conditions known and a check-in today. Otherwise Medium.
 */
export function meterConfidence(p: HealthProfile, checkIn?: CheckIn | null): Confidence {
  if (p.consent === false) return "low";
  if (typeof p.doctorApprovedFactor !== "number" && !conditionsKnown(p)) return "low";
  return checkIn ? "high" : "medium";
}

export interface MeterInput {
  /** The air's AQI where the person is, or the forecast for the planned time. */
  aqi: number;
  profile: HealthProfile;
  /** Today's check-in, or null if there isn't one yet. */
  checkIn?: CheckIn | null;
  history?: CheckIn[];
  activity?: ActivityId;
  protection?: ProtectionId;
  overrides?: RiskInput["overrides"];
  today?: string;
}

export interface MeterResult extends RiskResult {
  /** The level before the action-plan floor. */
  rawLevel: Level;
  /** The floor that raised the level (flare → High), or null. */
  floor: LevelId | null;
  health: HealthStatus;
  /** Show the urgent-help screen instead of the meter, tasks and suggestions. */
  urgent: boolean;
  base: BaseHealthFactor;
  symptomFactor: number;
  confidence: Confidence;
  /** Show "This meter may underestimate your risk. Complete your profile." */
  mayUnderestimate: boolean;
}

export function evaluateMeter({ aqi, profile: p, checkIn = null, history = [], activity, protection, overrides, today = config.today }: MeterInput): MeterResult {
  const health = healthStatus({ profile: p, checkIn, history, today });
  const base = baseHealthFactor(p, today);
  const sf = symptomFactor(health.symptomScore);
  const result = computeEffectiveAqi({ aqi, healthFactor: base.factor, symptomFactor: sf, activity, protection, overrides });
  const floorId = (rules.actionPlanFloor as Record<string, string | undefined>)[health.status] as LevelId | undefined;
  const level = withFloor(result.level, floorId);
  const confidence = meterConfidence(p, checkIn);
  return {
    ...result,
    level,
    score: riskScore(result.effectiveAqi, level),
    rawLevel: result.level,
    floor: level.id !== result.level.id ? (floorId ?? null) : null,
    health,
    urgent: health.status === "urgent",
    base,
    symptomFactor: sf,
    confidence,
    mayUnderestimate: base.source === "profile" && confidence === "low",
  };
}
