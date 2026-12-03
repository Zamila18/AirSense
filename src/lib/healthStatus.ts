// Health status today: how the person's breathing is, kept apart from how risky the air is
// (that is the Danger Meter). Rules from the super prompt 4.2, with the owner's changes of
// 3 Dec 2026:
//  - a missed check-in never sets Watch. Someone with a breathing or heart condition who hasn't
//    checked in today is "unknown" (shown as "Not checked in yet");
//  - report findings count only after a doctor approves them.
// Every threshold is in data/risk-rules.json → healthStatus (illustrative; the medical advisor
// must approve them). Front-end only: no diagnosis, just which advice row fits today.
import rules from "@/data/risk-rules.json";
import sr from "@/data/suggestion-rules.json";
import config from "@/data/app-config.json";
import { fill, type Params } from "@/lib/bn";
import { isRespiratoryOrHeart, isoAdd, recentReports, type CheckIn, type ControlCheck, type HealthProfile, type Localized, type MedicalReport } from "@/lib/profile";

const T = rules.healthStatus;

/** First match wins, top to bottom. "unknown" = Not checked in yet. */
export type HealthStatusId = "urgent" | "flare" | "watch" | "unknown" | "stable";
export type ReasonId = keyof typeof sr.reasons;
export type ControlLevel = "well" | "partly" | "uncontrolled";

export interface Reason {
  id: ReasonId;
  text: Localized;
}

export interface HealthStatus {
  status: HealthStatusId;
  /** Why, in plain words. Every reason of the winning row. */
  reasons: Reason[];
  /** Today's symptom score, 0–12, or null without a check-in. */
  symptomScore: number | null;
  /** Today's peak flow as a % of personal best, or null. */
  pefPct: number | null;
  control: ControlLevel | null;
}

export interface StatusInput {
  profile: HealthProfile;
  /** Today's check-in, or null when there isn't one yet. */
  checkIn?: CheckIn | null;
  /** Earlier check-ins, for the 28-day control check. */
  history?: CheckIn[];
  /** ISO date; defaults to the sample "today" in data/app-config.json. */
  today?: string;
}

const clamp04 = (n: number) => Math.min(4, Math.max(0, Math.round(n || 0)));

/** Breathing + cough or wheeze + eye or throat irritation, 0–4 each. Null = no check-in. */
export function symptomScore(c?: CheckIn | null): number | null {
  if (!c) return null;
  return clamp04(c.breathing) + clamp04(c.coughWheeze) + clamp04(c.eyeThroat);
}

/** Peak flow as a % of personal best, e.g. 290 of 400 = 72.5. Null when either is missing. */
export function pefPercent(pef: number | undefined, best: HealthProfile["personalBestPef"]): number | null {
  if (typeof pef !== "number" || typeof best !== "number" || best <= 0) return null;
  return (pef * 100) / best;
}

/** GINA's control check: no "yes" = well controlled, 1–2 = partly, 3–4 = uncontrolled. */
export function controlFromAnswers(a: ControlCheck): ControlLevel {
  const yes = [a.daySymptoms, a.nightWaking, a.relieverUse, a.activityLimit].filter(Boolean).length;
  return yes === 0 ? "well" : yes <= 2 ? "partly" : "uncontrolled";
}

/**
 * The control check from the last 28 days of check-ins when at least 14 of them have one;
 * otherwise from the onboarding answers. The daily check-in doesn't ask about activity limits,
 * so from history that answer counts as "no" (missing data never raises the status).
 */
export function controlLevel(p: HealthProfile, history: CheckIn[] = [], today = config.today): ControlLevel | null {
  const since = isoAdd(today, { days: -T.controlWindowDays });
  const days = new Map<string, CheckIn>();
  for (const c of history) if (c.date && c.date > since && c.date <= today) days.set(c.date, c);
  if (days.size >= T.controlMinDays) {
    const list = [...days.values()];
    const perWeek = (n: number) => (n * 7) / list.length;
    return controlFromAnswers({
      daySymptoms: perWeek(list.filter((c) => clamp04(c.breathing) + clamp04(c.coughWheeze) > 0).length) > 2,
      nightWaking: list.some((c) => c.nightWaking),
      relieverUse: perWeek(list.filter((c) => (c.relieverTimes ?? 0) > 0).length) > 2,
      activityLimit: false,
    });
  }
  const a = p.controlCheck;
  return a && typeof a === "object" ? controlFromAnswers(a) : null;
}

/** Confirmed reports from the last 12 months that a doctor has approved (owner, 3 Dec 2026). */
export function approvedReports(p: HealthProfile, today = config.today): MedicalReport[] {
  return recentReports(p, today, rules.healthFactor.findings.maxAgeMonths).filter((r) => r.doctorApproved);
}

const reason = (id: ReasonId, params: Params = {}): Reason => ({ id, text: fill(sr.reasons[id], params) });

export function healthStatus({ profile: p, checkIn = null, history = [], today = config.today }: StatusInput): HealthStatus {
  const score = symptomScore(checkIn);
  const pct = checkIn ? pefPercent(checkIn.pef, p.personalBestPef) : null;
  const pctShown = pct == null ? 0 : Math.round(pct);
  const spo2 = checkIn?.spo2;
  const control = controlLevel(p, history, today);
  const result = (status: HealthStatusId, reasons: Reason[]): HealthStatus => ({ status, reasons, symptomScore: score, pefPct: pct, control });

  // Urgent: opens the urgent-help screen at once (Appendix C), whatever the air.
  const urgent: Reason[] = [];
  if (checkIn?.redFlags?.length) urgent.push(reason("redFlag"));
  if (pct != null && pct < T.urgentPefBelowPct) urgent.push(reason("pefRed", { pct: pctShown }));
  if (typeof spo2 === "number" && spo2 < T.urgentSpo2Below) urgent.push(reason("spo2Low", { spo2 }));
  if (urgent.length) return result("urgent", urgent);

  // Flare: the yellow zone. The meter won't show less than High (risk-rules → actionPlanFloor).
  const flare: Reason[] = [];
  if (pct != null && pct < T.flarePefBelowPct) flare.push(reason("pefYellow", { pct: pctShown }));
  if (score != null && score >= T.flareSymptomsAtLeast) flare.push(reason("symptomsHigh", { score }));
  const times = checkIn?.relieverTimes ?? 0;
  const limit = p.relieverLimitPerDay;
  if (typeof limit === "number" ? times > limit : times >= T.flareRelieverTimesWithoutLimit) flare.push(reason("relieverOveruse", { times }));
  if (typeof spo2 === "number" && spo2 < T.flareSpo2Below) flare.push(reason("spo2Borderline", { spo2 }));
  if (checkIn?.nightWaking && score != null && score >= T.flareNightWakingSymptomsAtLeast) flare.push(reason("nightAndSymptoms"));
  if (flare.length) return result("flare", flare);

  // Watch: today's symptoms, or what the profile and doctor-approved reports already say.
  const watch: Reason[] = [];
  if (score != null && score >= T.watchSymptomsAtLeast) watch.push(reason("symptomsSome", { score }));
  if (control === "partly" || control === "uncontrolled") watch.push(reason("controlNotFull"));
  if (Array.isArray(p.flareUps) && p.flareUps.some((f) => f !== "none")) watch.push(reason("flareUpHistory"));
  if (approvedReports(p, today).some((r) => typeof r.values.fev1PctPredicted === "number" && r.values.fev1PctPredicted < T.watchFev1BelowPct)) {
    watch.push(reason("fev1Low"));
  }
  if (watch.length) return result("watch", watch);

  // No check-in is unknown, never worse (owner, 3 Dec 2026).
  if (!checkIn) return result(isRespiratoryOrHeart(p) ? "unknown" : "stable", [reason("notCheckedIn")]);
  return result("stable", [reason("noConcerns")]);
}
