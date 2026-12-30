import { describe, expect, it } from "vitest";
import plan from "@/data/plan-today.json";
import sr from "@/data/suggestion-rules.json";
import config from "@/data/app-config.json";
import { childProfile, evaluateActivity, getInst } from "@/lib/institutions";
import { localAir } from "@/lib/localAir";
import { evaluateMeter } from "@/lib/meter";
import {
  adviceLevel, bestWindowAqi, decisionForLevel, outdoorAt, outdoorForBestTime, outdoorForEvent, outdoorForSapling, outdoorLater, outdoorReason, outdoorToday,
  saplingChoices, staysIn, type OutdoorDecision, type OutdoorPerson,
} from "@/lib/outdoor";
import { DEMO_PROFILES, type CheckIn, type HealthProfile } from "@/lib/profile";
import { PLACES } from "@/lib/locations";
import type { ActivityId, LevelId, ProtectionId } from "@/lib/risk";
import { adviseToday, buildSuggestions } from "@/lib/suggestions";

const { nadia, healthyAdult, rafiq, child } = DEMO_PROFILES;
const TODAY = config.today;
const LATER = "2026-12-05";
const checkIn = (c: Partial<CheckIn> = {}): CheckIn => ({ breathing: 0, coughWheeze: 0, eyeThroat: 0, ...c });
const FLARE = checkIn({ breathing: 3, coughWheeze: 3, eyeThroat: 1 });
const DANGER = checkIn({ redFlags: ["cannotSpeak"] });
const at = (profile: HealthProfile, aqi: number, more: Partial<OutdoorPerson> = {}) => outdoorAt({ profile, ...more, aqis: [aqi] });

describe("the decision for each level", () => {
  it.each<[LevelId, OutdoorDecision, string[]]>([
    ["safe", "continue", ["outdoor", "indoor"]],
    ["low", "continue", ["outdoor", "indoor"]],
    ["moderate", "modify", ["outdoor", "indoor"]],
    ["high", "move_indoors", ["indoor"]],
    ["severe", "move_indoors", ["indoor"]],
    ["emergency", "move_indoors", ["indoor"]],
  ])("%s → %s, sapling choices %j", (level, decision, choices) => {
    expect(decisionForLevel(level)).toBe(decision);
    expect(saplingChoices(decision)).toEqual(choices);
  });

  it("a danger sign cancels everything, even in clean air", () => {
    const r = at(nadia, 20, { checkIn: DANGER });
    expect(r.decision).toBe("cancel");
    expect(staysIn(r.decision)).toBe(true);
    expect(saplingChoices(r.decision)).toEqual([]);
  });
});

describe("the limits for a healthy adult", () => {
  it.each<[number, LevelId, OutdoorDecision]>([
    [136, "moderate", "modify"],
    [137, "high", "move_indoors"],
  ])("a light walk at AQI %i is %s → %s", (aqi, level, decision) => {
    expect(evaluateMeter({ aqi, profile: healthyAdult, activity: "lightWalk" }).level.id).toBe(level);
    expect(at(healthyAdult, aqi)).toEqual({ decision, level });
  });

  it.each<[number, LevelId]>([[150, "moderate"], [151, "high"]])("at rest, AQI %i is %s, and outdoors is already not OK", (aqi, level) => {
    expect(evaluateMeter({ aqi, profile: healthyAdult }).level.id).toBe(level);
    expect(at(healthyAdult, aqi).decision).toBe("move_indoors");
  });
});

describe("which level is used", () => {
  it("rest still counts as a light walk, and a harder activity is stricter", () => {
    expect(at(healthyAdult, 137, { activity: "rest" })).toEqual(at(healthyAdult, 137, { activity: "lightWalk" }));
    expect(at(healthyAdult, 120, { activity: "rest" }).decision).toBe("modify");
    expect(at(healthyAdult, 120, { activity: "exercise" }).decision).toBe("move_indoors");
  });

  it("a mask or purifier never unlocks outdoor activity, and never relaxes the advice line", () => {
    for (const protection of ["surgicalMask", "n95", "indoorsClosed", "purifier"] as ProtectionId[]) {
      const { meter, outdoor, suggestions } = adviseToday({ aqi: 140, profile: nadia, protection });
      expect(outdoor.decision, protection).toBe("move_indoors");
      expect(["high", "severe", "emergency"], protection).toContain(adviceLevel(outdoor, meter.level.id));
      expect(suggestions.all.map((s) => s.id), protection).not.toContain("normalOutdoor");
    }
    // The purifier alone would have said "Outdoor plans are fine"
    expect(adviseToday({ aqi: 140, profile: nadia, protection: "purifier" }).meter.level.id).toBe("low");
  });

  it("a flare on a clean day stays in", () => {
    expect(evaluateMeter({ aqi: 20, profile: nadia, checkIn: FLARE }).health.status).toBe("flare");
    expect(at(nadia, 20).decision).toBe("continue");
    expect(at(nadia, 20, { checkIn: FLARE })).toEqual({ decision: "move_indoors", level: "high" });
  });

  it("a missed check-in changes nothing", () => {
    for (const aqi of [45, 90, 91, 136, 137, 200]) expect(at(nadia, aqi, { checkIn: null })).toEqual(at(nadia, aqi, { checkIn: checkIn() }));
  });

  it("today takes the worse of now and the planned hour", () => {
    // Uttara reads 118 today
    const p = { profile: { ...healthyAdult, homeArea: "Uttara" } };
    expect(outdoorToday(p, 60).level).toBe("moderate");
    expect(outdoorToday(p, 137).level).toBe("high");
  });
});

describe("today and later days", () => {
  const clean = { ...nadia, homeArea: PLACES.reduce((a, b) => (b.aqi < a.aqi ? b : a)).name };
  const event = (date: string, aqi: number) => ({ date, forecast: { aqi } });

  it("a flare counts for an event today, not for a later one", () => {
    const now = localAir(clean.homeArea).aqi;
    expect(outdoorForEvent({ profile: clean, checkIn: FLARE }, event(TODAY, 20)).level).toBe(outdoorAt({ profile: clean, checkIn: FLARE, aqis: [now] }).level);
    expect(staysIn(outdoorForEvent({ profile: clean, checkIn: FLARE }, event(TODAY, 20)).decision)).toBe(true);
    expect(outdoorForEvent({ profile: clean, checkIn: FLARE }, event(LATER, 20))).toEqual({ decision: "continue", level: "safe" });
  });

  it("a recorded condition counts on both", () => {
    // 120 × 1.1 is Take care for a healthy adult, 120 × 1.5 × 1.1 is Risky with asthma
    expect(outdoorLater({ profile: healthyAdult }, 120).decision).toBe("modify");
    expect(outdoorLater({ profile: nadia }, 120).decision).toBe("move_indoors");
    const uttara = (p: HealthProfile) => ({ profile: { ...p, homeArea: "Uttara" } });
    expect(outdoorForEvent(uttara(healthyAdult), event(TODAY, 118)).decision).toBe("modify");
    expect(outdoorForEvent(uttara(nadia), event(TODAY, 118)).decision).toBe("move_indoors");
  });

  it("a later event uses its own hours, not the day's highest", () => {
    // Saturday: 120 at 7 AM, 160 at its worst
    expect(outdoorForEvent({ profile: healthyAdult }, event(LATER, 120)).level).toBe("moderate");
  });

  it("tomorrow's best time is never more relaxed than the level shown for tomorrow", () => {
    for (const place of PLACES) {
      const profile = { ...healthyAdult, homeArea: place.name };
      const shown = evaluateMeter({ aqi: localAir(place.name).scale(175), profile }).level.id;
      if (staysIn(decisionForLevel(shown))) expect(staysIn(outdoorForBestTime({ profile }, 1).decision), place.name).toBe(true);
    }
  });
});

describe("every screen gives the same answer for the same person, AQI, hour and activity", () => {
  const people: [string, HealthProfile, CheckIn | null][] = [
    ["Nadia", nadia, null],
    ["a healthy adult", healthyAdult, null],
    ["a flare", nadia, FLARE],
    ["a danger sign", nadia, DANGER],
  ];
  it.each(people)("%s, in every area", (_, base, today) => {
    const seen = new Set<OutdoorDecision>();
    for (const place of PLACES)
      for (const activity of ["rest", "lightWalk", "openCommute", "exercise"] as ActivityId[]) {
        const profile = { ...base, homeArea: place.name };
        const person: OutdoorPerson = { profile, checkIn: today, activity };
        const now = localAir(place.name).aqi;
        // The best window is cleaner than now, so now decides the day; an event then has that window's air
        expect(bestWindowAqi(person, 0)).toBeLessThanOrEqual(now);
        const home = adviseToday({ aqi: now, profile, checkIn: today, activity }).outdoor;
        expect(outdoorForSapling(person), place.name).toEqual(home);
        expect(outdoorForBestTime(person, 0), place.name).toEqual(home);
        expect(outdoorForEvent(person, { date: TODAY, forecast: { aqi: bestWindowAqi(person, 0) } }), place.name).toEqual(home);
        seen.add(home.decision);
      }
    // The healthy adult is tested on both sides of the limit
    if (base === healthyAdult) expect([...seen]).toEqual(expect.arrayContaining(["modify", "move_indoors"]));
  });
});

describe("the one-line reason", () => {
  it("shows only when the outdoor answer is stricter than Home's level", () => {
    const line = (profile: HealthProfile, aqi: number) => outdoorReason(at(profile, aqi), evaluateMeter({ aqi, profile }).level.id);
    expect(line(healthyAdult, 140)).toEqual({ en: "Being active outside is Risky for you today.", bn: "আজ বাইরে হাঁটাচলা বা কাজ করা আপনার জন্য ঝুঁকির।" });
    expect(line(healthyAdult, 95)?.en).toBe("Take some care if you are active outside today.");
    expect(line(healthyAdult, 136)).toBeNull();
    expect(line(healthyAdult, 151)).toBeNull();
    expect(line(nadia, 140)).toBeNull();
  });
});

describe("the advice list when outdoor activity is not OK", () => {
  it("no line offers something outdoors, and every indoor wording has both languages and no medicine", () => {
    const items = sr.items as Record<string, { en: string; bn: string; whenIndoors?: { en: string; bn: string } }>;
    const changed = Object.entries(items).filter(([, d]) => d.whenIndoors);
    expect(changed.map(([id]) => id).sort()).toEqual(["childShortenPlay", "cutExertion", "exerciseIndoors", "limitExertion", "preferCleanerHours", "shortenExertion"]);
    for (const [id, d] of changed) {
      expect(d.whenIndoors!.en.trim(), id).not.toBe("");
      expect(d.whenIndoors!.bn, id).toMatch(/[\u0980-\u09ff]/);
      expect(d.whenIndoors!.en, id).not.toMatch(/\b(take|use|puff|dose)\b|medicine|inhaler/i);
      expect(d.whenIndoors!.bn, id).not.toMatch(/ওষুধ|ইনহেলার|রিলিভার/);
    }
    const old = changed.map(([, d]) => d.en);
    for (const profile of [nadia, rafiq, healthyAdult, child, { ...healthyAdult, age: 70 }])
      for (const status of [null, checkIn(), checkIn({ breathing: 2, coughWheeze: 1 }), FLARE])
        for (const activity of ["rest", "exercise"] as ActivityId[])
          for (const aqi of [45, 90, 136, 137, 151, 201, 301]) {
            const { outdoor, suggestions } = adviseToday({ aqi, profile, checkIn: status, activity });
            if (!staysIn(outdoor.decision)) continue;
            for (const s of suggestions.all) {
              expect(s.id).not.toBe("normalOutdoor");
              expect(old, s.id).not.toContain(s.text.en);
            }
          }
  });

  it("exercise moves indoors in fair air when the person's level is Risky, and is left out in a flare", () => {
    const line = (c: CheckIn | null) => adviseToday({ aqi: 90, profile: nadia, checkIn: c, activity: "exercise" }).suggestions.all.find((s) => s.id === "exerciseIndoors");
    expect(line(null)?.text.en).toBe("Do your exercise indoors today.");
    expect(line(FLARE)).toBeUndefined();
  });

  it("below the limit the usual words stay", () => {
    const r = buildSuggestions({ profile: healthyAdult, status: "stable", aqi: 130, level: "moderate", activity: "exercise" });
    expect(r.all.find((s) => s.id === "exerciseIndoors")?.text.en).toBe("Move your exercise indoors, or to the cleanest hour of the day.");
  });
});

describe("the words on screen", () => {
  it("the home title for the sapling exists in both languages", () => {
    expect(plan.aiSuggestion.indoorTitle).toEqual({ en: "Order your sapling from home today", bn: "আজ বাসা থেকেই চারা অর্ডার করুন" });
  });

  it("the parent page keeps its three lines for Ayaan", () => {
    const gv = getInst("gv");
    const peak = Math.max(...gv.activities.filter((a) => ["gv-c3a", "gv-all"].includes(a.group) && a.date === TODAY).map((a) => evaluateActivity(gv, a).forecast.aqi));
    const { meter, suggestions } = adviseToday({ aqi: peak, profile: childProfile("ayaan"), activity: "rest" });
    expect([peak, meter.level.id]).toEqual([165, "severe"]);
    expect(suggestions.top.slice(0, 3).map((s) => s.text.en)).toEqual([
      "A video call with a doctor is available if you need one.",
      "Avoid long or hard exertion outdoors.",
      "N95 masks aren't made for children's faces, so staying indoors protects your child best.",
    ]);
  });
});
