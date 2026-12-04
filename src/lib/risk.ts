// "Controller" helpers for the Personal Danger Meter. Front-end only: reads
// the sample rules in data/risk-rules.json and does the arithmetic in the browser.
import rules from "@/data/risk-rules.json";

export type ActivityId = keyof typeof rules.activity;
export type ProtectionId = keyof typeof rules.protection;
export type LevelId = "safe" | "low" | "moderate" | "high" | "severe" | "emergency";

export interface Level {
  id: LevelId;
  label: string;
  min: number;
  max: number;
}

export const LEVELS = rules.levels as Level[];

export interface RiskInput {
  aqi: number;
  healthFactor: number;
  /** Today's symptom factor, 1 + 0.1 × symptom score. Leave out for the old meters (no symptoms step). */
  symptomFactor?: number;
  activity?: ActivityId;
  protection?: ProtectionId;
  /** Factors edited in the admin portal (demo); fall back to risk-rules.json. */
  overrides?: { activity?: Record<string, number>; protection?: Record<string, number> };
}

export interface RiskResult {
  effectiveAqi: number;
  /** The number the Danger Meter shows: a 1–100 risk score (see riskScore) */
  score: number;
  level: Level;
  /** Each factor that was multiplied in, for the "Why this level?" panel. */
  steps: { label: string; factor: number }[];
}

/** effectiveAQI = min(cap, aqi × healthFactor × symptoms × activity × protection), rounded. */
export function computeEffectiveAqi({
  aqi,
  healthFactor,
  symptomFactor,
  activity = "rest",
  protection = "none",
  overrides,
}: RiskInput): RiskResult {
  const a = { ...rules.activity[activity], factor: overrides?.activity?.[activity] ?? rules.activity[activity].factor };
  const p = { ...rules.protection[protection], factor: overrides?.protection?.[protection] ?? rules.protection[protection].factor };
  const raw = aqi * healthFactor * (symptomFactor ?? 1) * a.factor * p.factor;
  // toFixed(6) first, so float noise can't round a true .5 down (145 × 0.7 is 101.49999… in floats).
  const effectiveAqi = Math.min(rules.cap, Math.round(Number(raw.toFixed(6))));
  return {
    effectiveAqi,
    score: riskScore(effectiveAqi),
    level: levelFor(effectiveAqi),
    steps: [
      { label: "Health factor", factor: healthFactor },
      ...(symptomFactor == null ? [] : [{ label: "Symptoms", factor: symptomFactor }]),
      { label: a.label, factor: a.factor },
      { label: p.label, factor: p.factor },
    ],
  };
}

export function levelFor(effectiveAqi: number): Level {
  return LEVELS.find((l) => effectiveAqi <= l.max) ?? LEVELS[LEVELS.length - 1];
}

/**
 * The Danger Meter's number (owner, 4 Dec 2026): a risk score out of 100 instead of the effective
 * AQI. Each level gets an equal band, the same slices as the dial, so over 50 always means Risky or
 * worse. A score, not a chance of an attack.
 */
export const SCORE_BANDS: Record<LevelId, [number, number]> = {
  safe: [1, 16],
  low: [17, 33],
  moderate: [34, 50],
  high: [51, 66],
  severe: [67, 83],
  emergency: [84, 100],
};

/**
 * Effective AQI → 1–100, linear inside each level's band. Pass the level shown when an action-plan
 * floor raised it, so the score never sits below that level's band.
 */
export function riskScore(effectiveAqi: number, shown?: Level | LevelId): number {
  const raw = levelFor(effectiveAqi);
  const [lo, hi] = SCORE_BANDS[raw.id];
  const f = Math.min(1, Math.max(0, (effectiveAqi - raw.min) / Math.max(1, raw.max - raw.min)));
  const score = Math.round(lo + f * (hi - lo));
  const id = typeof shown === "string" ? shown : shown?.id;
  return id ? Math.max(SCORE_BANDS[id][0], score) : score;
}

/**
 * The meter never shows a lower level than the patient's own action-plan zone.
 * Pass the zone's level id as a floor.
 */
export function withFloor(level: Level, floor?: LevelId): Level {
  if (!floor) return level;
  const floorIndex = LEVELS.findIndex((l) => l.id === floor);
  const index = LEVELS.findIndex((l) => l.id === level.id);
  return index < floorIndex ? LEVELS[floorIndex] : level;
}
