import { describe, expect, it } from "vitest";
import { DEMO_PROFILES, type CheckIn, type HealthProfile, type MedicalReport } from "@/lib/profile";
import { controlFromAnswers, controlLevel, healthStatus, pefPercent, symptomScore, type HealthStatusId } from "@/lib/healthStatus";

const { nadia, rafiq, healthyAdult, child } = DEMO_PROFILES;
const make = (base: HealthProfile, patch: Partial<HealthProfile>): HealthProfile => ({ ...base, ...patch });
const checkIn = (c: Partial<CheckIn> = {}): CheckIn => ({ breathing: 0, coughWheeze: 0, eyeThroat: 0, ...c });
const status = (profile: HealthProfile, c: CheckIn | null = checkIn()) => healthStatus({ profile, checkIn: c }).status;
/** Splits a symptom score over the three 0–4 questions. */
const score = (n: number) => ({ breathing: Math.min(4, n), coughWheeze: Math.min(4, Math.max(0, n - 4)), eyeThroat: Math.max(0, n - 8) });

describe("thresholds (Nadia, personal best 400 L/min)", () => {
  it.each([
    [196, 49, "urgent"],
    [200, 50, "flare"],
    [316, 79, "flare"],
    [320, 80, "stable"],
  ] as const)("PEF %i = %i%% of best → %s", (pef, pct, expected) => {
    expect(pefPercent(pef, 400)).toBe(pct);
    expect(status(nadia, checkIn({ pef }))).toBe(expected);
  });

  it.each([
    [91, "urgent"],
    [92, "flare"],
    [94, "flare"],
    [95, "stable"],
  ] as const)("SpO₂ %i%% → %s", (spo2, expected) => {
    expect(status(nadia, checkIn({ spo2 }))).toBe(expected);
  });

  it.each([
    [2, "stable"],
    [3, "watch"],
    [6, "watch"],
    [7, "flare"],
    [12, "flare"],
  ] as const)("symptom score %i → %s", (n, expected) => {
    expect(symptomScore(checkIn(score(n)))).toBe(n);
    expect(status(nadia, checkIn(score(n)))).toBe(expected);
  });

  it("reliever use: 3 or more times without a recorded limit; above the plan's limit when there is one", () => {
    expect(status(nadia, checkIn({ relieverTimes: 2 }))).toBe("stable");
    expect(status(nadia, checkIn({ relieverTimes: 3 }))).toBe("flare");
    const withLimit = make(nadia, { relieverLimitPerDay: 4 });
    expect(status(withLimit, checkIn({ relieverTimes: 4 }))).toBe("stable");
    expect(status(withLimit, checkIn({ relieverTimes: 5 }))).toBe("flare");
  });

  it("night waking is a flare only with a symptom score of 4 or more", () => {
    expect(status(nadia, checkIn({ nightWaking: true }))).toBe("stable");
    expect(status(nadia, checkIn({ nightWaking: true, ...score(3) }))).toBe("watch");
    expect(status(nadia, checkIn({ nightWaking: true, ...score(4) }))).toBe("flare");
  });

  it("any red flag is urgent, whatever else the check-in says", () => {
    for (const flag of ["severeBreathing", "blueLips", "chestPain", "confusion", "cannotSpeak"] as const) {
      expect(status(rafiq, checkIn({ redFlags: [flag] }))).toBe("urgent");
    }
  });

  it("urgent beats flare, and flare beats watch", () => {
    const s = healthStatus({ profile: nadia, checkIn: checkIn({ pef: 180, ...score(8) }) });
    expect(s.status).toBe("urgent");
    expect(s.reasons.map((r) => r.id)).toEqual(["pefRed"]);
  });
});

describe("watch from the profile", () => {
  it("a flare-up in the last 12 months", () => {
    const s = healthStatus({ profile: make(nadia, { flareUps: ["oralSteroids"] }), checkIn: checkIn() });
    expect(s.status).toBe("watch");
    expect(s.reasons.map((r) => r.id)).toEqual(["flareUpHistory"]);
  });

  it("GINA control check: no 'yes' is well controlled, 1–2 partly, 3–4 uncontrolled", () => {
    const answers = (n: number) => ({ daySymptoms: n > 0, nightWaking: n > 1, relieverUse: n > 2, activityLimit: n > 3 });
    expect([0, 1, 2, 3, 4].map((n) => controlFromAnswers(answers(n)))).toEqual(["well", "partly", "partly", "uncontrolled", "uncontrolled"]);
    expect(status(make(nadia, { controlCheck: answers(0) }))).toBe("stable");
    expect(status(make(nadia, { controlCheck: answers(1) }))).toBe("watch");
  });

  it("28 days of check-ins replace the onboarding answers once 14 days have data", () => {
    const p = make(nadia, { controlCheck: { daySymptoms: true, nightWaking: false, relieverUse: false, activityLimit: false } });
    const days = (n: number, c: Partial<CheckIn>) => Array.from({ length: n }, (_, i) => checkIn({ ...c, date: `2026-11-${String(30 - i).padStart(2, "0")}` }));
    expect(controlLevel(p, days(13, {}))).toBe("partly"); // too few days: onboarding answers
    expect(controlLevel(p, days(14, {}))).toBe("well");
    expect(controlLevel(p, days(14, { breathing: 1 }))).toBe("partly"); // symptoms every day
    expect(controlLevel(p, days(14, { breathing: 1, nightWaking: true, relieverTimes: 1 }))).toBe("uncontrolled");
  });

  it("a report with FEV₁ under 60% predicted, only once a doctor has approved it", () => {
    const r: MedicalReport = { id: "r1", date: "2026-11-01", confirmed: true, doctorApproved: false, values: { fev1PctPredicted: 55 } };
    expect(status(make(healthyAdult, { reports: [r] }))).toBe("stable");
    expect(status(make(healthyAdult, { reports: [{ ...r, doctorApproved: true }] }))).toBe("watch");
  });
});

describe("a missed check-in (owner, 3 Dec 2026)", () => {
  it("is 'Not checked in yet' for a breathing or heart condition, never Watch", () => {
    const s = healthStatus({ profile: nadia, checkIn: null });
    expect(s.status).toBe("unknown");
    expect(s.reasons.map((r) => r.id)).toEqual(["notCheckedIn"]);
    expect(status(make(healthyAdult, { conditions: ["heart"] }), null)).toBe("unknown");
  });

  it("is Stable without such a condition", () => {
    expect(status(rafiq, null)).toBe("stable");
    expect(status(healthyAdult, null)).toBe("stable");
    expect(status(make(healthyAdult, { conditions: ["diabetes"] }), null)).toBe("stable");
  });

  it("never raises anyone's status", () => {
    const rank: Record<HealthStatusId, number> = { stable: 0, unknown: 0, watch: 1, flare: 2, urgent: 3 };
    const profiles = [nadia, rafiq, healthyAdult, child, make(nadia, { flareUps: ["er"] })];
    for (const p of profiles) expect(rank[status(p, null)]).toBeLessThanOrEqual(rank[status(p, checkIn())]);
  });
});

describe("reasons in plain words", () => {
  it("E5: peak flow 290 of 400 is in the yellow zone", () => {
    const s = healthStatus({ profile: nadia, checkIn: checkIn({ pef: 290, breathing: 1, coughWheeze: 1, eyeThroat: 1 }) });
    expect(s.status).toBe("flare");
    expect(s.pefPct).toBe(72.5);
    expect(s.reasons[0].text.en).toBe("Your peak flow is 73% of your best, in your yellow zone.");
    expect(s.reasons[0].text.bn).toBe("আপনার পিক-ফ্লো সেরা রিডিংয়ের ৭৩%, মানে হলুদ জোনে।");
  });

  it("Watch lists every reason", () => {
    const s = healthStatus({ profile: make(nadia, { flareUps: ["hospital"] }), checkIn: checkIn(score(4)) });
    expect(s.reasons.map((r) => r.id)).toEqual(["symptomsSome", "flareUpHistory"]);
    expect(s.reasons[0].text.en).toBe("You noted some symptoms today (4 of 12).");
  });

  it("no personal best means no peak-flow zone", () => {
    expect(pefPercent(200, "unknown")).toBeNull();
    expect(status(make(nadia, { personalBestPef: "unknown" }), checkIn({ pef: 150 }))).toBe("stable");
  });
});
