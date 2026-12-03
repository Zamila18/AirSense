import { describe, expect, it } from "vitest";
import sr from "@/data/suggestion-rules.json";
import { DEMO_PROFILES, type CheckIn, type HealthProfile } from "@/lib/profile";
import { adviseToday, bandFor, buildSuggestions, type BandId, type Row, type SuggestionInput } from "@/lib/suggestions";
import type { HealthStatusId } from "@/lib/healthStatus";
import type { ActivityId, LevelId, ProtectionId } from "@/lib/risk";

const { nadia, rafiq, healthyAdult, child } = DEMO_PROFILES;
const make = (base: HealthProfile, patch: Partial<HealthProfile>): HealthProfile => ({ ...base, ...patch });
const checkIn = (c: Partial<CheckIn> = {}): CheckIn => ({ breathing: 0, coughWheeze: 0, eyeThroat: 0, ...c });
const ids = (list: { id: string }[]) => list.map((s) => s.id);
const items = sr.items as Record<string, { en: string; bn: string; kind: string; source: string; fallback?: string }>;

/** Meets every requirement (reliever, medicines, action plan, a breathing condition) but triggers no add-on or context line. */
const cellProfile = make(nadia, { conditions: ["rhinitis"], homeArea: null, workArea: null });
const BAND_AQI: Record<Exclude<BandId, "hazardous">, number> = { good: 45, usg: 130, unhealthy: 180, veryUnhealthy: 250 };
const base = (patch: Partial<SuggestionInput>): SuggestionInput => ({ profile: cellProfile, status: "stable", aqi: 45, level: "low", hotspots: [], ...patch });

describe("the rules file", () => {
  it("every referenced item exists, with English, Bangla and a known source", () => {
    const m = sr.matrix as Record<string, Record<string, string[]>>;
    const referenced = [...Object.values(m).flatMap((row) => Object.values(row).flat()), ...sr.unknown, ...sr.hazardous];
    for (const id of referenced) expect(items[id], id).toBeDefined();
    for (const [id, def] of Object.entries(items)) {
      expect(def.en.trim(), id).not.toBe("");
      expect(def.bn.trim(), id).not.toBe("");
      expect(Object.keys(sr.sources), id).toContain(def.source);
      if (def.fallback) expect(items[def.fallback], `${id} → ${def.fallback}`).toBeDefined();
    }
  });

  it("no line tells anyone to take or use a medicine", () => {
    for (const [id, def] of Object.entries(items)) {
      expect(def.en, id).not.toMatch(/\b(take|use|puff|dose)\b/i);
      expect(def.bn, id).not.toMatch(/(ওষুধ|ইনহেলার|রিলিভার)[^।]*(খান|নিন|ব্যবহার করুন)/);
    }
  });
});

describe("the matrix", () => {
  it.each([45, 100, 101, 150, 151, 200, 201, 300, 301, 500].map((aqi) => [aqi, bandFor(aqi)]))("AQI %i is in band %s", (aqi, band) => {
    const expected = aqi <= 100 ? "good" : aqi <= 150 ? "usg" : aqi <= 200 ? "unhealthy" : aqi <= 300 ? "veryUnhealthy" : "hazardous";
    expect(band).toBe(expected);
  });

  const cells = (["stable", "watch", "flare"] as Row[]).flatMap((row) => (Object.keys(BAND_AQI) as (keyof typeof BAND_AQI)[]).map((band) => [row, band] as const));
  it.each(cells)("%s × %s gives exactly that cell", (row, band) => {
    const r = buildSuggestions(base({ status: row, aqi: BAND_AQI[band] }));
    expect(r.row).toBe(row);
    expect(new Set(ids(r.all))).toEqual(new Set((sr.matrix as Record<string, Record<string, string[]>>)[row][band]));
  });

  it("Hazardous adds the DoE advice first, on top of the Very Unhealthy cell", () => {
    const r = buildSuggestions(base({ status: "stable", aqi: 350 }));
    expect(r.band).toBe("hazardous");
    expect(r.top[0].id).toBe("doeHazardous");
    expect(ids(r.all)).toEqual(expect.arrayContaining(sr.matrix.stable.veryUnhealthy));
  });

  it("'Not checked in yet' asks for the check-in and uses the Stable row", () => {
    const r = buildSuggestions(base({ status: "unknown", aqi: 130 }));
    expect(r.row).toBe("stable");
    expect(ids(r.all)).toEqual(expect.arrayContaining(["checkInToday", ...sr.matrix.stable.usg]));
  });

  it("urgent shows the urgent-help screen and no list", () => {
    const r = buildSuggestions(base({ status: "urgent", aqi: 45 }));
    expect(r).toMatchObject({ urgent: true, all: [], top: [] });
  });
});

describe("medicines (owner, 3 Dec 2026)", () => {
  const statuses: HealthStatusId[] = ["stable", "watch", "flare", "unknown"];
  const levels: LevelId[] = ["safe", "moderate", "high", "severe", "emergency"];

  it("Rafiq has no medicines recorded, so no line mentions one", () => {
    for (const status of statuses)
      for (const aqi of [45, 130, 180, 250, 350])
        for (const level of levels) {
          const r = buildSuggestions({ profile: rafiq, status, aqi, level, tomorrowLevel: "severe" });
          for (const s of r.all) {
            expect(s.text.en, s.id).not.toMatch(/reliever|inhaler|medicine/i);
            expect(s.text.bn, s.id).not.toMatch(/রিলিভার|ইনহেলার|ওষুধ/);
          }
        }
  });

  it("without a written plan, 'follow your action plan' becomes 'ask your doctor'", () => {
    const noPlan = make(cellProfile, { actionPlan: "notSure" });
    expect(ids(buildSuggestions(base({ profile: noPlan, status: "flare", aqi: 180 })).all)).toContain("askDoctorWhatToDo");
    expect(ids(buildSuggestions(base({ profile: noPlan, status: "flare", aqi: 45 })).all)).toContain("breathingNotSettled");
    expect(ids(buildSuggestions(base({ profile: noPlan, status: "watch", aqi: 250 })).all)).toContain("contactDoctorIfSymptoms");
  });

  it("a reliever is a 'keep it with you' reminder at most, whatever the air", () => {
    for (const aqi of [45, 130, 180, 250, 350]) {
      const r = buildSuggestions({ profile: nadia, status: "stable", aqi, level: "emergency" });
      for (const s of r.all) expect(s.text.en, s.id).not.toMatch(/\b(take|use)\b/i);
    }
  });
});

describe("add-ons and context", () => {
  it("asthma: carry the reliever from Moderate, check every 4 hours from High, offer a video call from Severe", () => {
    const at = (level: LevelId) => ids(buildSuggestions({ profile: nadia, status: "stable", aqi: 45, level, hotspots: [] }).all);
    expect(at("low")).toContain("carryReliever"); // the Good cell already has it
    expect(at("high")).toContain("checkEvery4h");
    expect(at("moderate")).not.toContain("checkEvery4h");
    expect(at("severe")).toContain("offerTeleconsult");
    expect(at("high")).not.toContain("offerTeleconsult");
  });

  it("children: no N95 lines, staying indoors instead; shorter play and no school sports", () => {
    const r = buildSuggestions({ profile: child, status: "stable", aqi: 180, level: "severe" });
    expect(r.all.some((s) => s.n95)).toBe(false);
    expect(ids(r.all)).toEqual(expect.arrayContaining(["childIndoors", "childShortenPlay", "childSchoolOutdoorOff"]));
    expect(r.n95Caution).toBeNull();
  });

  it("an N95 already on swaps 'wear a mask' for 'check the seal'", () => {
    const r = buildSuggestions({ profile: nadia, status: "stable", aqi: 180, level: "high", protection: "n95" });
    expect(ids(r.all)).toContain("checkSeal");
    expect(ids(r.all)).not.toContain("n95Outdoors");
  });

  it("the fitted-mask caution comes with every N95 line", () => {
    const sweep: [HealthProfile, HealthStatusId, number, ProtectionId, ActivityId][] = [];
    for (const p of [nadia, rafiq, healthyAdult, child])
      for (const s of ["stable", "watch", "flare", "unknown"] as HealthStatusId[])
        for (const aqi of [45, 130, 180, 250, 350]) for (const prot of ["none", "n95"] as ProtectionId[]) for (const act of ["rest", "openCommute"] as ActivityId[]) sweep.push([p, s, aqi, prot, act]);
    for (const [profile, status, aqi, protection, activity] of sweep) {
      const r = buildSuggestions({ profile, status, aqi, level: "high", protection, activity });
      expect(r.n95Caution !== null).toBe(r.all.some((s) => s.n95));
      for (const s of r.all) expect(`${s.text.en} ${s.text.bn}`, s.id).not.toMatch(/[{}]/); // every placeholder filled
    }
    expect(buildSuggestions({ profile: rafiq, status: "stable", aqi: 180, level: "high" }).n95Caution?.en).toMatch(/two head straps/);
  });

  it("biomass cooking gets the stove-smoke line every day", () => {
    const p = make(healthyAdult, { cookingFuel: "biomass" });
    expect(ids(buildSuggestions({ profile: p, status: "stable", aqi: 45, level: "safe" }).all)).toContain("biomassCooking");
  });

  it("the smoke line shows at most once a week", () => {
    const p = make(healthyAdult, { secondHandSmoke: "yes" });
    expect(ids(buildSuggestions({ profile: p, status: "stable", aqi: 130, level: "moderate" }).all)).toContain("smokeIndoors");
    expect(ids(buildSuggestions({ profile: p, status: "stable", aqi: 130, level: "moderate", shownThisWeek: ["smokeIndoors"] }).all)).not.toContain("smokeIndoors");
  });

  it("planned exercise moves indoors from Sensitive groups; an open commute gets the windows tip", () => {
    expect(ids(buildSuggestions({ profile: healthyAdult, status: "stable", aqi: 130, level: "moderate", activity: "exercise" }).all)).toContain("exerciseIndoors");
    expect(ids(buildSuggestions({ profile: healthyAdult, status: "stable", aqi: 45, level: "safe", activity: "exercise" }).all)).not.toContain("exerciseIndoors");
    expect(ids(buildSuggestions({ profile: healthyAdult, status: "stable", aqi: 130, level: "moderate", activity: "openCommute" }).all)).toContain("openCommuteTip");
  });

  it("tomorrow at High or above: pack the mask (and the reliever, if there is one) tonight", () => {
    const nadiaR = buildSuggestions({ profile: nadia, status: "stable", aqi: 45, level: "low", tomorrowLevel: "high" });
    expect(nadiaR.all.find((s) => s.id === "packTonight")?.text).toEqual({
      en: "Tomorrow looks High for you. Pack your mask and reliever tonight.",
      bn: "কাল আপনার মাত্রা “বেশি ঝুঁকি” থাকতে পারে। আজ রাতেই মাস্ক আর রিলিভার ইনহেলার ব্যাগে ভরে রাখুন।",
    });
    expect(ids(buildSuggestions({ profile: rafiq, status: "stable", aqi: 45, level: "low", tomorrowLevel: "severe" }).all)).toContain("packMaskTonight");
    expect(ids(buildSuggestions({ profile: nadia, status: "stable", aqi: 45, level: "low", tomorrowLevel: "moderate" }).all)).not.toContain("packTonight");
  });

  it("'enjoy your usual outdoor activities' never sits beside a High meter", () => {
    expect(ids(buildSuggestions({ profile: healthyAdult, status: "stable", aqi: 90, level: "low" }).all)).toContain("normalOutdoor");
    expect(ids(buildSuggestions({ profile: healthyAdult, status: "stable", aqi: 90, level: "high" }).all)).not.toContain("normalOutdoor");
  });
});

describe("areas and hotspots (sample outlook, scaled so home reads the meter's AQI)", () => {
  it("Rafiq at 160: avoid Farmgate until about 12 PM, when it drops to about 142", () => {
    const s = buildSuggestions({ profile: rafiq, status: "stable", aqi: 160, level: "high" }).all.find((x) => x.id === "avoidAreaUntil");
    expect(s?.text).toEqual({
      en: "Avoid going out in Farmgate until about 12 PM, when the forecast drops to about 142.",
      bn: "দুপুর ১২টা পর্যন্ত ফার্মগেটে বের না হওয়াই ভালো; পূর্বাভাস বলছে তখন একিউআই নেমে প্রায় ১৪২ হবে।",
    });
  });

  it("a stable Nadia at 160: avoid Mohammadpur until noon, and her study area is cleaner now", () => {
    const r = buildSuggestions({ profile: nadia, status: "stable", aqi: 160, level: "severe" });
    expect(r.all.find((x) => x.id === "avoidAreaUntil")?.text.en).toBe("Avoid going out in Mohammadpur until about 12 PM, when the forecast drops to about 142.");
    expect(r.all.find((x) => x.id === "cleanerAreaNow")?.text).toEqual({ en: "Dhanmondi is cleaner right now (AQI 141).", bn: "এই মুহূর্তে ধানমন্ডির বাতাস তুলনামূলক পরিষ্কার (একিউআই ১৪১)।" });
  });

  it("below the threshold there is no area advice: Stable and 'not checked in' wait for Unhealthy", () => {
    expect(ids(buildSuggestions({ profile: rafiq, status: "stable", aqi: 140, level: "high" }).all)).not.toContain("avoidAreaToday");
    expect(ids(buildSuggestions({ profile: nadia, status: "unknown", aqi: 140, level: "severe" }).all).filter((id) => id.startsWith("avoidArea"))).toEqual([]);
    expect(ids(buildSuggestions({ profile: nadia, status: "watch", aqi: 140, level: "severe" }).all)).toContain("avoidAreaToday");
  });

  it("a hotspot in a saved area, in Bangla too", () => {
    const s = buildSuggestions({ profile: rafiq, status: "stable", aqi: 45, level: "low" }).all.find((x) => x.id === "hotspotNear");
    expect(s?.text).toEqual({ en: "Vehicle smoke reported near Farmgate junction.", bn: "দূষণের খবর পাওয়া গেছে: গাড়ির কালো ধোঁয়া, ফার্মগেট মোড়।" });
  });
});

describe("the owner's examples, end to end", () => {
  it("E5: the air is good but Nadia's breathing hasn't settled", () => {
    const { meter, suggestions } = adviseToday({ aqi: 45, profile: nadia, checkIn: checkIn({ breathing: 1, coughWheeze: 1, eyeThroat: 1, pef: 290 }) });
    expect(meter.level.id).toBe("high");
    expect(suggestions.row).toBe("flare");
    expect(ids(suggestions.top)).toEqual(["contactDoctorIfNoImprovement", "avoidIndoorSmoke", "maskNearDust", "followYellowZone"]);
    expect(suggestions.top[3].text.en).toMatch(/^The air is good, but your breathing hasn't settled\./);
    expect(suggestions.n95Caution).not.toBeNull();
  });

  it("E7: stay indoors, with an area to avoid", () => {
    const { suggestions } = adviseToday({ aqi: 180, profile: nadia, checkIn: checkIn({ breathing: 1, coughWheeze: 1, eyeThroat: 1, pef: 300 }) });
    expect(ids(suggestions.top)).toEqual(["messageDoctorToday", "stayIndoors", "avoidAreaToday", "followPlan"]);
    expect(suggestions.top[2].text.en).toBe("Avoid going out in Mohammadpur today if you can (AQI 180).");
    expect(suggestions.top[2].text.bn).toBe("পারলে আজ মোহাম্মদপুরে বের হবেন না (একিউআই ১৮০)।");
  });

  it("E10: urgent, no list", () => {
    const { meter, suggestions } = adviseToday({ aqi: 45, profile: nadia, checkIn: checkIn({ redFlags: ["cannotSpeak"] }) });
    expect(meter.urgent).toBe(true);
    expect(suggestions.urgent).toBe(true);
    expect(suggestions.all).toEqual([]);
  });

  it("Nadia on Day 12, not checked in: four lines, check-in among them", () => {
    const { meter, suggestions } = adviseToday({ aqi: 140, profile: nadia });
    expect(meter.health.status).toBe("unknown");
    expect(ids(suggestions.top)).toEqual(["offerTeleconsult", "shortenExertion", "checkInToday", "carryReliever"]);
  });

  it("the top 4 follow the ranking: safety, protection, plan, timing, comfort", () => {
    const order = sr.rank;
    for (const p of [nadia, rafiq, healthyAdult, child])
      for (const aqi of [45, 140, 230]) {
        const { suggestions } = adviseToday({ aqi, profile: p });
        expect(suggestions.top.length).toBeLessThanOrEqual(4);
        const ranks = suggestions.all.map((s) => order.indexOf(s.kind));
        expect(ranks).toEqual([...ranks].sort((a, b) => a - b));
        expect(suggestions.footer.en).toBe("This is health information, not a diagnosis.");
      }
  });

  it("switching the AQI sample changes everyone's advice; switching profile changes it on polluted days", () => {
    const top = (profile: HealthProfile, aqi: number) => ids(adviseToday({ aqi, profile }).suggestions.top).join();
    for (const p of [nadia, healthyAdult, child]) expect(new Set([45, 140, 230].map((aqi) => top(p, aqi))).size).toBe(3);
    for (const aqi of [140, 230]) expect(new Set([nadia, healthyAdult, child].map((p) => top(p, aqi))).size).toBe(3);
    // Good air (45) is fine for a healthy adult and a child alike, so their advice matches; Nadia's doesn't.
    expect(top(healthyAdult, 45)).toBe(top(child, 45));
    expect(top(nadia, 45)).not.toBe(top(healthyAdult, 45));
  });
});
