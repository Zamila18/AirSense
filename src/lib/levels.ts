import type { LevelId } from "@/lib/risk";

/**
 * DESIGN.md #2b. Owner, 3 Dec 2026: the danger palette (green → lime → yellow → orange → red →
 * maroon) replaces the US EPA colours, for the Danger Meter and every AQI level in the app.
 * The owner's palette has seven colours; the six levels use the last six (its darkest green
 * is not a level). Text colour chosen for contrast (AA) on each.
 */
export const LEVEL_STYLE: Record<LevelId, { bg: string; text: string; hex: string }> = {
  safe: { bg: "bg-level-safe", text: "text-black", hex: "#39d121" },
  low: { bg: "bg-level-low", text: "text-black", hex: "#bfe14f" },
  moderate: { bg: "bg-level-moderate", text: "text-black", hex: "#fae385" },
  high: { bg: "bg-level-high", text: "text-black", hex: "#f4a238" },
  severe: { bg: "bg-level-severe", text: "text-white", hex: "#e81f25" },
  emergency: { bg: "bg-level-emergency", text: "text-white", hex: "#84001f" },
};

/** A level's colour as a soft tint on white, for time strips (DESIGN.md #30). Text on it stays black. */
export const levelTint = (id: LevelId) => `color-mix(in oklab, ${LEVEL_STYLE[id].hex} 24%, white)`;

/** The six level colours as one left-to-right band, for scales and legends. */
export const LEVEL_BAND = `linear-gradient(90deg, ${(["safe", "low", "moderate", "high", "severe", "emergency"] as LevelId[])
  .map((id, i) => `${LEVEL_STYLE[id].hex} ${((i / 5) * 100).toFixed(1)}%`)
  .join(", ")})`;

/** US EPA AQI categories, for raw (not personal) AQI numbers. */
export function aqiCategory(aqi: number): { label: string; level: LevelId } {
  if (aqi <= 50) return { label: "Good", level: "safe" };
  if (aqi <= 100) return { label: "Moderate", level: "low" };
  if (aqi <= 150) return { label: "Unhealthy for sensitive groups", level: "moderate" };
  if (aqi <= 200) return { label: "Unhealthy", level: "high" };
  if (aqi <= 300) return { label: "Very unhealthy", level: "severe" };
  return { label: "Hazardous", level: "emergency" };
}

export function aqiHex(aqi: number) {
  return LEVEL_STYLE[aqiCategory(aqi).level].hex;
}

/** Bangla names. Personal levels say how risky the air is for you; AQI categories use the
 *  names Bangladeshi news uses for the same scale. */
export const LEVEL_BN: Record<LevelId, string> = {
  safe: "নিরাপদ",
  low: "কম ঝুঁকি",
  moderate: "মাঝারি ঝুঁকি",
  high: "বেশি ঝুঁকি",
  severe: "মারাত্মক",
  emergency: "জরুরি অবস্থা",
};
export const AQI_BN: Record<LevelId, string> = {
  safe: "ভালো",
  low: "মাঝারি",
  moderate: "সংবেদনশীলদের জন্য অস্বাস্থ্যকর",
  high: "অস্বাস্থ্যকর",
  severe: "খুবই অস্বাস্থ্যকর",
  emergency: "দুর্যোগপূর্ণ",
};
/** Short names that fit a small card. */
export const AQI_SHORT: Record<"en" | "bn", Partial<Record<LevelId, string>>> = {
  en: { moderate: "Sensitive groups" },
  bn: { moderate: "সংবেদনশীলদের জন্য খারাপ" },
};
