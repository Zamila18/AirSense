import { describe, expect, it } from "vitest";
import examples from "@/data/org-activity-examples.json";
import {
  aqiDecision,
  decide,
  heatDecision,
  mostProtective,
  suggestSlots,
  unwellRoute,
  windowForecast,
  type ActivityInput,
  type Decision,
  type SiteForecast,
  type UnwellChip,
  type RedFlagChip,
} from "@/lib/activityDecision";
import { evaluateActivity, getInst } from "@/lib/institutions";

describe("worked examples O1–O8", () => {
  it.each(examples.examples)("$id: $about → $expect", (ex) => {
    const r = decide(ex.activity as ActivityInput, ex.forecast);
    expect(r.decision).toBe(ex.expect);
    expect(r.reasons.length).toBeGreaterThan(0);
    if ("cancelToday" in ex) expect(r.cancelToday).toBe(ex.cancelToday);
  });
  it.each(examples.unwell)("$id: $about → $expect", (ex) => {
    expect(unwellRoute(ex.chips as (UnwellChip | RedFlagChip)[])).toBe(ex.expect);
  });
});

const standard: ActivityInput = { minutes: 45, intensity: "moderate", ageMin: 14, indoorPossible: false };
const sensitive: ActivityInput = { ...standard, ageMin: 8 };
const heavy: ActivityInput = { minutes: 120, intensity: "high", ageMin: 18, workload: "heavy", indoorPossible: false };

describe("AQI band edges", () => {
  const edges: [number, Decision, Decision, Decision][] = [
    // aqi, standard, sensitive, heavy
    [50, "continue", "continue", "continue"],
    [51, "continue", "modify", "continue"],
    [100, "continue", "modify", "continue"],
    [101, "modify", "move_indoors", "modify"],
    [150, "modify", "move_indoors", "modify"],
    [151, "move_indoors", "move_indoors", "reschedule"],
    [200, "move_indoors", "move_indoors", "reschedule"],
    [201, "reschedule", "cancel", "reschedule"],
    [300, "reschedule", "cancel", "reschedule"],
    [301, "cancel", "cancel", "cancel"],
  ];
  it.each(edges)("AQI %i → standard %s, sensitive %s, heavy %s", (aqi, s, y, h) => {
    expect(aqiDecision(standard, aqi)).toBe(s);
    expect(aqiDecision(sensitive, aqi)).toBe(y);
    expect(aqiDecision(heavy, aqi)).toBe(h);
  });
  it("a long activity on a Moderate day gets more breaks", () => {
    expect(aqiDecision({ ...standard, minutes: 90 }, 80)).toBe("modify");
  });
  it("a consented extra-care flag makes the group sensitive", () => {
    expect(aqiDecision({ ...standard, extraCare: 1 }, 120)).toBe("move_indoors");
  });
  it("essential heavy work is changed, not moved, on Unhealthy and Very Unhealthy days", () => {
    expect(aqiDecision({ ...heavy, essential: true }, 180)).toBe("modify");
    const r = decide({ ...heavy, essential: true }, { aqi: 250, temp: 20 });
    expect(r.decision).toBe("modify");
    expect(r.signOff).toBe(true);
  });
});

describe("heat band edges", () => {
  const edges: [number, Decision, Decision][] = [
    [35.9, "continue", "continue"],
    [36, "modify", "modify"],
    [37.9, "modify", "modify"],
    [38, "modify", "move_indoors"],
    [39.9, "modify", "move_indoors"],
    [40, "move_indoors", "cancel"],
    [41.9, "move_indoors", "cancel"],
    [42, "cancel", "cancel"],
  ];
  it.each(edges)("%f °C → standard %s, sensitive or heavy %s", (t, s, y) => {
    expect(heatDecision(standard, t)).toBe(s);
    expect(heatDecision(sensitive, t)).toBe(y);
    expect(heatDecision(heavy, t)).toBe(y);
  });
  it("intense activity on a moderate heat-wave day moves indoors", () => {
    expect(heatDecision({ ...standard, intensity: "high" }, 38.5)).toBe("move_indoors");
  });
});

describe("combining", () => {
  it("the most protective decision wins", () => {
    expect(mostProtective("modify", "cancel", "continue")).toBe("cancel");
    expect(decide(standard, { aqi: 40, temp: 40.5 }).decision).toBe("reschedule");
  });
  it("prefers indoors when the activity can be held indoors", () => {
    expect(decide({ ...standard, indoorPossible: true }, { aqi: 250, temp: 20 }).decision).toBe("move_indoors");
    expect(decide({ ...sensitive, indoorPossible: true }, { aqi: 250, temp: 20 }).decision).toBe("move_indoors");
  });
  it("cancels outdoor activity that has no indoor option and no new date", () => {
    expect(decide(sensitive, { aqi: 250, temp: 20 }).decision).toBe("cancel");
  });
  it("always gives reasons, and water-rest-shade advice for heavy work", () => {
    for (const aqi of [20, 90, 140, 180, 260, 350]) {
      const r = decide(heavy, { aqi, temp: 25 });
      expect(r.reasons.length).toBeGreaterThan(0);
      expect(r.measures.some((m) => m.en.includes("shade"))).toBe(true);
    }
  });
});

describe("better times", () => {
  const site: SiteForecast = {
    hours: [8, 9, 10, 11],
    days: {
      "2026-12-06": { aqi: [210, 210, 210, 210], temp: [20, 20, 20, 20] },
      "2026-12-07": { aqi: [40, 45, 48, 90], temp: [20, 21, 22, 22] },
      "2026-12-08": { aqi: [30, 35, 40, 50], temp: [20, 21, 22, 22] },
      "2026-12-09": { aqi: [20, 20, 20, 20], temp: [20, 20, 20, 20] },
    },
  };
  const opts = { date: "2026-12-06", start: 480, open: [480, 720] as [number, number] };
  it("takes the highest hour in the window", () => {
    expect(windowForecast(site, "2026-12-07", 480, 600)).toMatchObject({ aqi: 45, temp: 21 });
  });
  it("skips blackout dates and clashes, returns at most 3 sorted slots", () => {
    const a: ActivityInput = { ...standard, minutes: 120 };
    const slots = suggestSlots(a, site, { ...opts, blackout: ["2026-12-09"], busy: [{ date: "2026-12-08", start: 540, end: 600 }] });
    expect(slots.length).toBeLessThanOrEqual(3);
    expect(slots.map((s) => s.date)).not.toContain("2026-12-09");
    expect(slots.every((s) => s.date !== "2026-12-08" || s.end <= 540 || s.start >= 600)).toBe(true);
    expect(slots[0]).toMatchObject({ date: "2026-12-07", start: 480, aqi: 45, decision: "continue", bestAvailable: false });
    expect(slots.find((s) => s.date === "2026-12-08")).toMatchObject({ start: 600, aqi: 50 });
  });
  it("falls back to the best available slot when nothing is all clear", () => {
    const hazy: SiteForecast = { hours: site.hours, days: { "2026-12-07": { aqi: [60, 70, 80, 90], temp: [20, 20, 20, 20] } } };
    const slots = suggestSlots({ ...sensitive, minutes: 120 }, hazy, opts);
    expect(slots.length).toBeGreaterThan(0);
    expect(slots.every((s) => s.bestAvailable && s.decision === "modify")).toBe(true);
  });
  it("respects working days", () => {
    const slots = suggestSlots({ ...standard, minutes: 60 }, site, { ...opts, workDays: [1] });
    expect(slots.every((s) => s.date === "2026-12-07")).toBe(true);
  });
});

describe("the demo institutions", () => {
  const gv = getInst("gv");
  const dg = getInst("dg");
  const decisionOf = (inst: typeof gv, id: string) => evaluateActivity(inst, inst.activities.find((a) => a.id === id)!).result.decision;
  it("Green Valley School's day follows O1, O2, O4", () => {
    expect(decisionOf(gv, "gv-c3-practice")).toBe("move_indoors");
    expect(decisionOf(gv, "gv-c9-pe")).toBe("modify");
    expect(decisionOf(gv, "gv-assembly")).toBe("continue");
  });
  it("the sports day (O3) is rescheduled to a cleaner school day, skipping the exam day and clashes", () => {
    const e = evaluateActivity(gv, gv.activities.find((a) => a.id === "gv-c3-sportsday")!);
    expect(e.result.decision).toBe("reschedule");
    expect(e.result.cancelToday).toBe(true);
    expect(e.slots[0]).toMatchObject({ date: "2026-12-10", start: 480, aqi: 92, bestAvailable: true });
    expect(e.slots.map((s) => s.date)).not.toContain("2026-12-09");
    expect(e.slots.map((s) => s.date)).not.toContain("2026-12-08");
  });
  it("Nilachol Garments moves heavy loading to the afternoon and changes the canteen walk (O6)", () => {
    const e = evaluateActivity(dg, dg.activities.find((a) => a.id === "dg-loading-day")!);
    expect(e.result.decision).toBe("reschedule");
    expect(e.slots[0]).toMatchObject({ date: "2026-12-03", start: 900, decision: "continue" });
    expect(decisionOf(dg, "dg-walk")).toBe("modify");
  });
  it("a worker's new extra-care flag makes the team's decision more protective, never less", () => {
    const loading = dg.activities.find((a) => a.id === "dg-loading-day")!;
    const before = evaluateActivity(dg, loading);
    const after = evaluateActivity(dg, loading, { "dg-jamal": "extra_care_flag" });
    expect(after.result.groups).toContain("sensitive");
    expect(after.slots.every((s) => s.decision === "modify" || s.decision === "continue")).toBe(true);
    expect(before.result.decision).toBe(after.result.decision);
  });
});
