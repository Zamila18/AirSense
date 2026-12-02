import type { LevelId } from "@/lib/risk";

/** DESIGN.md #2b: standard AQI colours. Text colour chosen for contrast. */
export const LEVEL_STYLE: Record<LevelId, { bg: string; text: string; hex: string }> = {
  safe: { bg: "bg-level-safe", text: "text-black", hex: "#00e400" },
  low: { bg: "bg-level-low", text: "text-black", hex: "#ffff00" },
  moderate: { bg: "bg-level-moderate", text: "text-black", hex: "#ff7e00" },
  high: { bg: "bg-level-high", text: "text-white", hex: "#ff0000" },
  severe: { bg: "bg-level-severe", text: "text-white", hex: "#8f3f97" },
  emergency: { bg: "bg-level-emergency", text: "text-white", hex: "#7e0023" },
};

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
