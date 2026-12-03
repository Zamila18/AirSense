import { describe, expect, it } from "vitest";
import { DEMO_PROFILES, emptyProfile, type CheckIn, type HealthProfile, type MedicalReport } from "@/lib/profile";
import { baseHealthFactor, conditionFactor, evaluateMeter, findingsFactor, groupFactor, meterConfidence, symptomFactor } from "@/lib/meter";

const { nadia, rafiq, healthyAdult, child } = DEMO_PROFILES;
const make = (base: HealthProfile, patch: Partial<HealthProfile>): HealthProfile => ({ ...base, ...patch });
const checkIn = (c: Partial<CheckIn> = {}): CheckIn => ({ breathing: 0, coughWheeze: 0, eyeThroat: 0, ...c });
/** A symptom score of 3. */
const SCORE_3 = { breathing: 1, coughWheeze: 1, eyeThroat: 1 };
const report = (values: MedicalReport["values"], extra: Partial<MedicalReport> = {}): MedicalReport => ({
  id: "r1",
  date: "2026-10-01",
  confirmed: true,
  doctorApproved: true,
  values,
  ...extra,
});
/** Someone who only answered Step 1 (E9). */
const basicsOnly = make(emptyProfile(), { language: "en", homeArea: "Mohammadpur", workArea: "same", age: 30 });

describe("worked examples E1 to E10 (super prompt 4.6)", () => {
  it("E1 to E4 still hold through the full meter (doctor's factor, no check-in)", () => {
    expect(evaluateMeter({ aqi: 140, profile: nadia })).toMatchObject({ effectiveAqi: 210, level: { id: "severe" } });
    expect(evaluateMeter({ aqi: 140, profile: make(nadia, { doctorApprovedFactor: 1.35 }) })).toMatchObject({ effectiveAqi: 189, level: { id: "high" } });
    expect(evaluateMeter({ aqi: 140, profile: make(nadia, { doctorApprovedFactor: 1.7 }) })).toMatchObject({ effectiveAqi: 238, level: { id: "severe" } });
    expect(evaluateMeter({ aqi: 140, profile: nadia, activity: "openCommute", protection: "n95" })).toMatchObject({ effectiveAqi: 176, level: { id: "high" } });
  });

  it("E5: Nadia, AQI 45, PEF 290 of 400, score 3 → 88 Low, floored to High, flare", () => {
    const m = evaluateMeter({ aqi: 45, profile: nadia, checkIn: checkIn({ ...SCORE_3, pef: 290 }) });
    expect(m.symptomFactor).toBe(1.3);
    expect(m.effectiveAqi).toBe(88);
    expect(m.rawLevel.id).toBe("low");
    expect(m.level.id).toBe("high");
    expect(m.floor).toBe("high");
    expect(m.health.status).toBe("flare");
    expect(m.confidence).toBe("high");
  });

  it("E6: Nadia, AQI 230, no symptoms, PEF 380 → 345 Emergency, stable", () => {
    const m = evaluateMeter({ aqi: 230, profile: nadia, checkIn: checkIn({ pef: 380 }) });
    expect(m.effectiveAqi).toBe(345);
    expect(m.level.id).toBe("emergency");
    expect(m.health.status).toBe("stable");
    expect(m.floor).toBeNull();
    expect(m.urgent).toBe(false); // the meter's Emergency level is about the air, not the urgent-help screen
  });

  it("E7: Nadia, AQI 180, PEF 300, score 3 → 351 Emergency, flare", () => {
    const m = evaluateMeter({ aqi: 180, profile: nadia, checkIn: checkIn({ ...SCORE_3, pef: 300 }) });
    expect(m.effectiveAqi).toBe(351);
    expect(m.level.id).toBe("emergency");
    expect(m.health.status).toBe("flare");
    expect(m.floor).toBeNull();
  });

  it("E8: Rafiq, AQI 140, no check-in → 154 High, stable, Medium confidence", () => {
    const m = evaluateMeter({ aqi: 140, profile: rafiq });
    expect(m.effectiveAqi).toBe(154);
    expect(m.level.id).toBe("high");
    expect(m.health.status).toBe("stable");
    expect(m.confidence).toBe("medium");
    expect(m.mayUnderestimate).toBe(false);
  });

  it("E9: a new user with only Step 1 → 140 Moderate, Low confidence, may underestimate", () => {
    const m = evaluateMeter({ aqi: 140, profile: basicsOnly });
    expect(m.effectiveAqi).toBe(140);
    expect(m.level.id).toBe("moderate");
    expect(m.confidence).toBe("low");
    expect(m.mayUnderestimate).toBe(true);
  });

  it("E10: Nadia can't speak a full sentence → urgent-help screen", () => {
    const m = evaluateMeter({ aqi: 45, profile: nadia, checkIn: checkIn({ redFlags: ["cannotSpeak"] }) });
    expect(m.urgent).toBe(true);
    expect(m.health.status).toBe("urgent");
  });

  it("Nadia's Day 12 without a check-in still shows AQI 140 → 210 Severe", () => {
    const m = evaluateMeter({ aqi: 140, profile: nadia });
    expect(m.effectiveAqi).toBe(210);
    expect(m.level.id).toBe("severe");
    expect(m.health.status).toBe("unknown");
    expect(m.symptomFactor).toBe(1);
    expect(m.confidence).toBe("medium");
  });
});

describe("health factor", () => {
  it("the doctor's approved factor wins over anything computed", () => {
    const p = make(nadia, { smoking: "current", age: 70, reports: [report({ fev1PctPredicted: 40 })] });
    const base = baseHealthFactor(p);
    expect(base.source).toBe("doctor");
    expect(base.factor).toBe(1.5);
  });

  it("conditions add up and stop at 2.2", () => {
    expect(conditionFactor(make(healthyAdult, { conditions: ["asthma"] })).factor).toBe(1.5);
    expect(conditionFactor(make(healthyAdult, { conditions: ["asthma", "copd"] })).factor).toBe(1.5); // asthma or COPD counts once
    expect(conditionFactor(make(healthyAdult, { conditions: ["asthma", "heart"] })).factor).toBe(1.85);
    expect(conditionFactor(make(healthyAdult, { conditions: ["rhinitis"], smoking: "current" })).factor).toBe(1.25);
    const everything = make(healthyAdult, { conditions: ["asthma", "heart", "diabetes", "rhinitis"], smoking: "current" });
    expect(conditionFactor(everything).factor).toBe(2.2); // 2.25 capped
  });

  it("'not sure', past TB, hypertension and 'other' add nothing", () => {
    for (const c of ["notSure", "pastTb", "hypertension", "other", "none"] as const) {
      expect(conditionFactor(make(healthyAdult, { conditions: [c] })).factor).toBe(1);
    }
  });

  it("age and pregnancy groups", () => {
    expect(groupFactor(make(healthyAdult, { age: 3 })).factor).toBe(1.35);
    expect(groupFactor(make(healthyAdult, { age: 8 })).factor).toBe(1.2);
    expect(groupFactor(make(healthyAdult, { age: 12 })).factor).toBe(1.2);
    expect(groupFactor(make(healthyAdult, { age: 13 })).factor).toBe(1);
    expect(groupFactor(make(healthyAdult, { age: 65 })).factor).toBe(1.3);
    expect(groupFactor(make(healthyAdult, { sex: "female", age: 28, pregnant: "yes" })).factor).toBe(1.3);
    // The pregnancy question is hidden for this person, so a stale answer doesn't count.
    expect(groupFactor(make(healthyAdult, { sex: "male", age: 28, pregnant: "yes" })).factor).toBe(1);
  });

  it("the Child sample profile computes to 1.2 (the old switcher used a 1.3 placeholder)", () => {
    expect(baseHealthFactor(child)).toMatchObject({ factor: 1.2, source: "profile" });
    expect(evaluateMeter({ aqi: 140, profile: child }).effectiveAqi).toBe(168);
  });

  it("multiplies condition × group × findings without float noise", () => {
    const p = make(healthyAdult, { conditions: ["asthma"], age: 8 });
    expect(baseHealthFactor(p).factor).toBe(1.8); // 1.5 × 1.2, not 1.7999999999999998
  });
});

describe("report findings (owner: only after a doctor approves)", () => {
  it("count once each, at most 1.25", () => {
    const p = make(healthyAdult, { reports: [report({ fev1PctPredicted: 55 }), report({ fenoPpb: 60 }), report({ spo2: 91 }), report({ fev1PctPredicted: 50 })] });
    const f = findingsFactor(p);
    expect(f.items.sort()).toEqual(["fev1Low", "lowOxygen", "type2Marker"]);
    expect(f.factor).toBe(1.25); // 1.30 capped
    expect(baseHealthFactor(p).factor).toBe(1.25);
  });

  it("findings a doctor hasn't approved change nothing and wait for discussion", () => {
    const p = make(healthyAdult, { reports: [report({ fev1PctPredicted: 55 }, { doctorApproved: false })] });
    const f = findingsFactor(p);
    expect(f.factor).toBe(1);
    expect(f.pending).toEqual(["fev1Low"]);
    expect(evaluateMeter({ aqi: 140, profile: p }).effectiveAqi).toBe(140);
  });

  it("reports that are unconfirmed or older than 12 months don't count", () => {
    const old = make(healthyAdult, { reports: [report({ fev1PctPredicted: 40 }, { date: "2025-11-30" })] });
    const unconfirmed = make(healthyAdult, { reports: [report({ fev1PctPredicted: 40 }, { confirmed: false })] });
    expect(findingsFactor(old).factor).toBe(1);
    expect(findingsFactor(unconfirmed)).toMatchObject({ factor: 1, pending: [] });
  });

  it("FeNO uses the child cut-off under 12", () => {
    expect(findingsFactor(make(healthyAdult, { reports: [report({ fenoPpb: 40 })] })).factor).toBe(1);
    expect(findingsFactor(make(child, { reports: [report({ fenoPpb: 40 })] })).factor).toBe(1.05);
  });

  it("FEV₁/FVC under 0.70 never changes the meter; without asthma or COPD it asks to discuss", () => {
    const ratio = [report({ fev1Fvc: 0.65 })];
    expect(findingsFactor(make(healthyAdult, { reports: ratio }))).toMatchObject({ factor: 1, discussRatio: true });
    expect(findingsFactor(make(healthyAdult, { conditions: ["asthma"], reports: ratio }))).toMatchObject({ factor: 1, discussRatio: false });
  });
});

describe("symptoms, confidence and consent", () => {
  it("symptom factor is 1 + 0.1 × score, and 1.0 without a check-in", () => {
    expect(symptomFactor(null)).toBe(1);
    expect(symptomFactor(0)).toBe(1);
    expect(symptomFactor(3)).toBe(1.3);
    expect(symptomFactor(12)).toBe(2.2);
    expect(symptomFactor(20)).toBe(2.2);
  });

  it("confidence: Low without known conditions, Medium without a check-in, High with one", () => {
    expect(meterConfidence(basicsOnly)).toBe("low");
    expect(meterConfidence(make(healthyAdult, { conditions: ["notSure"] }), checkIn())).toBe("low");
    expect(meterConfidence(make(healthyAdult, { conditions: "preferNot" }), checkIn())).toBe("low");
    expect(meterConfidence(healthyAdult)).toBe("medium");
    expect(meterConfidence(healthyAdult, checkIn())).toBe("high");
  });

  it("declined consent → general population, Low confidence, may underestimate", () => {
    const declined = make(basicsOnly, { consent: false, conditions: ["asthma"] });
    const m = evaluateMeter({ aqi: 140, profile: declined, checkIn: checkIn() });
    expect(m.base.factor).toBe(1);
    expect(m.confidence).toBe("low");
    expect(m.mayUnderestimate).toBe(true);
  });

  it("a missing check-in never raises the meter", () => {
    for (const p of [nadia, rafiq, healthyAdult, child, basicsOnly]) {
      const without = evaluateMeter({ aqi: 140, profile: p });
      const allClear = evaluateMeter({ aqi: 140, profile: p, checkIn: checkIn() });
      expect(without.effectiveAqi).toBeLessThanOrEqual(allClear.effectiveAqi);
    }
  });
});
