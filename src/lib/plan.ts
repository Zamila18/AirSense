// "Controller" helpers for My Breathing & Progress. Pure functions over sample data.
import carePlan from "@/data/care-plan.json";
import daily from "@/data/daily.json";
import activities from "@/data/activities.json";

export type DayStatus = "usual" | "uncomfortable" | "unknown";

export function dayStatus(day: number): DayStatus {
  if (carePlan.dayGrid.missed.includes(day)) return "unknown";
  if (carePlan.dayGrid.asUsual.includes(day)) return "usual";
  return "uncomfortable";
}

export function dailyEntries() {
  return daily.days.map((d) => ({ ...d, status: dayStatus(d.day) }));
}

export function percent(done: number, total: number) {
  return total === 0 ? 0 : Math.round((done / total) * 100);
}

/** Sum of the care-plan parts; must equal 180 / 210 (86%). */
export function planTotals() {
  const done = carePlan.parts.reduce((s, p) => s + p.done, 0);
  const total = carePlan.parts.reduce((s, p) => s + p.total, 0);
  return { done, total, percent: percent(done, total) };
}

/** Points from completed activities; must equal 110. */
export function pointsTotal() {
  return activities.activities.reduce((s, a) => s + a.count * a.pointsEach, 0);
}

export function activityCount() {
  return activities.activities.reduce((s, a) => s + a.count, 0);
}
