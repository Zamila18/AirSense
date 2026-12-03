import { describe, expect, it } from "vitest";
import { computeEffectiveAqi, levelFor, withFloor, LEVELS } from "@/lib/risk";

describe("computeEffectiveAqi: the CLAUDE.md worked examples (E1 to E4)", () => {
  it.each([
    ["E1, Day 0: 140 × 1.50", { aqi: 140, healthFactor: 1.5 }, 210, "severe"],
    ["E2, after the month: 140 × 1.35", { aqi: 140, healthFactor: 1.35 }, 189, "high"],
    ["E3, the alternative: 140 × 1.70", { aqi: 140, healthFactor: 1.7 }, 238, "severe"],
    ["E4: 140 × 1.50 × open commute 1.2 × N95 0.7", { aqi: 140, healthFactor: 1.5, activity: "openCommute", protection: "n95" }, 176, "high"],
  ] as const)("%s", (_, input, effectiveAqi, level) => {
    const r = computeEffectiveAqi(input);
    expect(r.effectiveAqi).toBe(effectiveAqi);
    expect(r.level.id).toBe(level);
  });
});

describe("computeEffectiveAqi: cap and rounding", () => {
  it("never goes above 500", () => {
    const r = computeEffectiveAqi({ aqi: 400, healthFactor: 2.2, activity: "exercise" });
    expect(r.effectiveAqi).toBe(500);
    expect(r.level.id).toBe("emergency");
  });

  it("rounds halves up: 33 × 1.5 = 49.5 → 50, still Safe", () => {
    const r = computeEffectiveAqi({ aqi: 33, healthFactor: 1.5 });
    expect(r.effectiveAqi).toBe(50);
    expect(r.level.id).toBe("safe");
  });

  it("float noise can't round a true half down: 165 × 0.7 = 115.5 → 116", () => {
    expect(165 * 0.7).toBeLessThan(115.5); // 115.49999999999999 in floats
    expect(computeEffectiveAqi({ aqi: 165, healthFactor: 1, protection: "n95" }).effectiveAqi).toBe(116);
  });

  it("multiplies in today's symptom factor and lists it as a step only when given", () => {
    const withSymptoms = computeEffectiveAqi({ aqi: 45, healthFactor: 1.5, symptomFactor: 1.3 });
    expect(withSymptoms.effectiveAqi).toBe(88); // 87.75
    expect(withSymptoms.steps.map((s) => s.label)).toEqual(["Health factor", "Symptoms", "Rest", "No mask"]);
    const old = computeEffectiveAqi({ aqi: 45, healthFactor: 1.5 });
    expect(old.steps.map((s) => s.label)).toEqual(["Health factor", "Rest", "No mask"]);
  });
});

describe("levels", () => {
  it.each([
    [0, "safe"],
    [50, "safe"],
    [51, "low"],
    [100, "low"],
    [101, "moderate"],
    [150, "moderate"],
    [151, "high"],
    [200, "high"],
    [201, "severe"],
    [300, "severe"],
    [301, "emergency"],
    [500, "emergency"],
  ] as const)("%i is %s", (aqi, id) => {
    expect(levelFor(aqi).id).toBe(id);
  });

  it("a floor raises a lower level and never lowers a higher one", () => {
    const high = LEVELS.find((l) => l.id === "high")!;
    expect(withFloor(levelFor(88), "high").id).toBe("high");
    expect(withFloor(levelFor(351), "high").id).toBe("emergency");
    expect(withFloor(high).id).toBe("high");
  });
});
