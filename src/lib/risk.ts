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
  activity?: ActivityId;
  protection?: ProtectionId;
  /** Factors edited in the admin portal (demo); fall back to risk-rules.json. */
  overrides?: { activity?: Record<string, number>; protection?: Record<string, number> };
}

export interface RiskResult {
  effectiveAqi: number;
  level: Level;
  /** Each factor that was multiplied in, for the "Why this level?" panel. */
  steps: { label: string; factor: number }[];
}

/** effectiveAQI = min(cap, aqi × healthFactor × activity × protection), rounded. */
export function computeEffectiveAqi({
  aqi,
  healthFactor,
  activity = "rest",
  protection = "none",
  overrides,
}: RiskInput): RiskResult {
  const a = { ...rules.activity[activity], factor: overrides?.activity?.[activity] ?? rules.activity[activity].factor };
  const p = { ...rules.protection[protection], factor: overrides?.protection?.[protection] ?? rules.protection[protection].factor };
  const raw = aqi * healthFactor * a.factor * p.factor;
  const effectiveAqi = Math.min(rules.cap, Math.round(raw));
  return {
    effectiveAqi,
    level: levelFor(effectiveAqi),
    steps: [
      { label: "Health factor", factor: healthFactor },
      { label: a.label, factor: a.factor },
      { label: p.label, factor: p.factor },
    ],
  };
}

export function levelFor(effectiveAqi: number): Level {
  return LEVELS.find((l) => effectiveAqi <= l.max) ?? LEVELS[LEVELS.length - 1];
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
