import { describe, expect, it } from "vitest";
import misc from "@/data/misc.json";
import plan from "@/data/plan-today.json";
import { carryToday, carryTomorrow, dayPhrase, homeOutdoorNote, tomorrowFor } from "@/lib/dayWords";
import { localAir } from "@/lib/localAir";
import { PLACES } from "@/lib/locations";
import { evaluateMeter } from "@/lib/meter";
import { outdoorAt } from "@/lib/outdoor";
import { DEMO_PROFILES, type CheckIn, type HealthProfile } from "@/lib/profile";
import type { LevelId, ProtectionId } from "@/lib/risk";
import { adviseToday } from "@/lib/suggestions";

const { nadia, healthyAdult, child } = DEMO_PROFILES;
const RELIEVER = nadia.medicines;
const withReliever = (p: HealthProfile): HealthProfile => ({ ...p, medicines: RELIEVER });
const noReliever: HealthProfile = { ...nadia, medicines: "none" };
const childReliever = withReliever(child);
const PEOPLE = { nadia, noReliever, healthyAdult, healthyReliever: withReliever(healthyAdult), child, childReliever };
const DANGER: CheckIn = { breathing: 0, coughWheeze: 0, eyeThroat: 0, redFlags: ["cannotSpeak"] };

/** The today line for a person at an AQI, as Home and the Plan page ask for it. */
function today(profile: HealthProfile, aqi: number, more: { checkIn?: CheckIn; emergency?: boolean; protection?: ProtectionId } = {}) {
  const meter = evaluateMeter({ aqi, profile, checkIn: more.checkIn, protection: more.protection });
  const outdoor = outdoorAt({ profile, checkIn: more.checkIn, aqis: [aqi] });
  return carryToday({ profile, aqi, level: meter.level.id, outdoor, urgent: !!more.emergency || meter.urgent, protection: more.protection });
}
const tomorrow = (profile: HealthProfile, urgent = false) => carryTomorrow({ profile, tomorrow: tomorrowFor(profile), urgent });
const RISKY: LevelId[] = ["high", "severe", "emergency"];
const INHALER = /reliever|inhaler|রিলিভার|ইনহেলার/i;
const MASK = /mask|মাস্ক/i;
const both = (t: { en: string; bn: string } | null | undefined) => (t ? `${t.en} ${t.bn}` : "");

describe("the exact words", () => {
  it("Nadia: a mask and her reliever, with her own area, AQI and level", () => {
    expect(today(nadia, 140)).toEqual({
      en: "If you must go out, wear a mask and keep your reliever inhaler with you. Air in Mohammadpur: AQI 140. Your level: Very risky.",
      bn: "বের হতেই হলে মাস্ক পরুন আর রিলিভার ইনহেলার সাথে রাখুন। মোহাম্মদপুর: একিউআই ১৪০। আপনার মাত্রা: খুব ঝুঁকি।",
    });
    expect(tomorrow(nadia)).toEqual({
      en: "Tomorrow: Very risky for you (forecast AQI 150–175). Pack a mask and your reliever tonight.",
      bn: "আগামীকাল আপনার জন্য খুব ঝুঁকি (পূর্বাভাস একিউআই ১৫০–১৭৫)। আজ রাতেই মাস্ক আর রিলিভার ইনহেলার ব্যাগে ভরে রাখুন।",
    });
  });
});

describe("a person with no inhaler", () => {
  it.each([noReliever, healthyAdult, child])("no line ever mentions one", (profile) => {
    for (const aqi of [40, 90, 120, 136, 137, 140, 200, 320]) {
      expect(both(today(profile, aqi))).not.toMatch(INHALER);
      for (const tomorrowLevel of RISKY) {
        const pack = adviseToday({ aqi, profile, tomorrowLevel }).suggestions.all.filter((s) => s.id.startsWith("pack"));
        expect(pack.map((s) => both(s.text)).join()).not.toMatch(INHALER);
      }
    }
    expect(both(tomorrow(profile))).not.toMatch(INHALER);
  });
  it("still gets the mask line", () => {
    expect(today(noReliever, 140)?.en).toMatch(/^If you must go out, wear a mask\. Air in/);
    expect(tomorrow(noReliever)?.en).toMatch(/Pack a mask tonight\.$/);
  });
});

describe("urgent help", () => {
  it.each(Object.entries(PEOPLE))("no carry reminder for %s with a danger sign, or while urgent help is on", (_, profile) => {
    for (const aqi of [40, 140, 320]) {
      expect(today(profile, aqi, { checkIn: DANGER })).toBeNull();
      expect(today(profile, aqi, { emergency: true })).toBeNull();
    }
    expect(tomorrow(profile, true)).toBeNull();
  });
});

describe("when today's line shows", () => {
  it("healthy adult: nothing up to AQI 136, a mask from 137", () => {
    expect(today(healthyAdult, 136)).toBeNull();
    expect(today(healthyAdult, 137)?.en).toMatch(/^If you must go out, wear a mask\./);
  });
  it("with a reliever: nothing at Fine, the reliever at Take care, a mask too from 137", () => {
    const p = withReliever(healthyAdult);
    expect(today(p, 90)).toBeNull();
    expect(today(p, 136)?.en).toMatch(/^If you go out, keep your reliever inhaler with you\./);
    expect(today(p, 137)?.en).toMatch(/^If you must go out, wear a mask and keep your reliever inhaler with you\./);
  });
  it.each<ProtectionId>(["surgicalMask", "n95", "indoorsClosed", "purifier"])("with %s picked on Home, it keeps the action, area and AQI, and leaves the level out", (protection) => {
    expect(today(nadia, 140, { protection })).toEqual({
      en: "If you must go out, wear a mask and keep your reliever inhaler with you. Air in Mohammadpur: AQI 140.",
      bn: "বের হতেই হলে মাস্ক পরুন আর রিলিভার ইনহেলার সাথে রাখুন। মোহাম্মদপুর: একিউআই ১৪০।",
    });
  });
});

describe("a child under 13", () => {
  const packLines = (profile: HealthProfile, tomorrowLevel: LevelId) =>
    adviseToday({ aqi: 45, profile, tomorrowLevel }).suggestions.all.filter((s) => s.id.startsWith("pack"));
  it("with a reliever: 'Do today' and the reminders name only the reliever", () => {
    for (const level of RISKY) {
      const lines = packLines(childReliever, level);
      expect(lines).toHaveLength(1);
      expect(lines[0].text.en).toBe(`Tomorrow: ${dayPhrase(level).en}. Pack your reliever tonight.`);
      expect(lines[0].text.bn).toBe(`আগামীকাল ${dayPhrase(level).bn}। আজ রাতেই রিলিভার ইনহেলার ব্যাগে ভরে রাখুন।`);
    }
    expect(today(childReliever, 200)?.en).toMatch(/^If you must go out, keep your reliever inhaler with you\./);
    expect(both(tomorrow(childReliever))).toMatch(INHALER);
    expect(both(today(childReliever, 200)) + both(tomorrow(childReliever))).not.toMatch(MASK);
  });
  it("with no reliever: no line", () => {
    for (const level of RISKY) expect(packLines(child, level)).toEqual([]);
    expect(today(child, 200)).toBeNull();
    expect(tomorrow(child)).toBeNull();
  });
  it("12 is a child, 13 is not", () => {
    expect(both(tomorrow({ ...childReliever, age: 12 }))).not.toMatch(MASK);
    expect(both(tomorrow({ ...childReliever, age: 13 }))).toMatch(MASK);
  });
});

describe("tomorrow", () => {
  it.each(Object.entries(PEOPLE))("for %s, in every area, the line follows the Tomorrow card", (name, base) => {
    for (const place of PLACES) {
      const profile = { ...base, homeArea: place.name };
      const card = tomorrowFor(profile);
      expect(card.level).toBe(evaluateMeter({ aqi: localAir(place.name).scale(175), profile }).level.id);
      const line = tomorrow(profile);
      const lines = adviseToday({ aqi: 45, profile, tomorrowLevel: card.level }).suggestions.all.filter((s) => s.id.startsWith("pack"));
      if (!RISKY.includes(card.level) || name === "child") {
        expect(line, place.name).toBeNull();
        expect(lines, place.name).toEqual([]);
      } else {
        expect(line!.en, place.name).toContain(`Tomorrow: ${dayPhrase(card.level).en} (forecast AQI ${card.low}–${card.high}).`);
        expect(line!.bn, place.name).toContain(`আগামীকাল ${dayPhrase(card.level).bn} (`);
        expect(lines[0].text.en, place.name).toContain(`Tomorrow: ${dayPhrase(card.level).en}.`);
      }
    }
  });
});

describe("the words", () => {
  it("no old sample text, no old level name, no empty {}, and nobody is told to take a medicine", () => {
    for (const base of Object.values(PEOPLE)) {
      for (const place of PLACES) {
        const profile = { ...base, homeArea: place.name };
        for (const t of [today(profile, localAir(place.name).aqi), tomorrow(profile)]) {
          expect(both(t)).not.toMatch(/campus|ক্যাম্পাস|\b(High|Severe|Emergency|Moderate)\b|বেশি ঝুঁকি|মারাত্মক|[{}]|your mask/);
          expect(t?.en ?? "").not.toMatch(/\b(use|puff|dose)\b|\btake (?!care)/i);
          expect(t?.bn ?? "").not.toMatch(/(ওষুধ|ইনহেলার|রিলিভার)[^।]*(খান|নিন|ব্যবহার করুন)/);
        }
      }
    }
  });
  it("the fixed sample reminders are gone", () => {
    expect(plan).not.toHaveProperty("carryReminders");
    expect(misc.messages).not.toHaveProperty("carry");
    expect(misc.messages).not.toHaveProperty("tomorrow");
  });
});

describe("the line under Home's headline", () => {
  const note = (profile: HealthProfile, protection: ProtectionId, aqi = 140) => {
    const { meter, outdoor } = adviseToday({ aqi, profile, protection });
    return { level: meter.level.id, outdoor, note: homeOutdoorNote(outdoor, meter.level.id, protection) };
  };
  it("Nadia with an N95: the level counts the mask, the outdoor level does not, and both stay as they were", () => {
    expect(note(nadia, "n95")).toEqual({
      level: "moderate",
      outdoor: { decision: "move_indoors", level: "severe" },
      note: {
        en: "This level counts your mask. Outside, don't rely on the mask alone. Walking or working outside today: Very risky for you.",
        bn: "এই মাত্রা মাস্ক ধরে হিসাব করা। বাইরে শুধু মাস্কের ওপর ভরসা করবেন না। আজ বাইরে হাঁটাচলা বা কাজ করা: আপনার জন্য খুব ঝুঁকি।",
      },
    });
  });
  it("a surgical mask uses the mask words, when it needs a line", () => {
    expect(note(healthyAdult, "surgicalMask").note?.en).toBe("This level counts your mask. Outside, don't rely on the mask alone. Walking or working outside today: Risky for you.");
    expect(note(nadia, "surgicalMask").note).toBeNull();
  });
  it.each<[ProtectionId, string, string]>([
    ["indoorsClosed", "This level is for staying in with the windows closed. Walking or working outside today: Very risky for you.", "এই মাত্রা জানালা বন্ধ করে ঘরে থাকার জন্য। আজ বাইরে হাঁটাচলা বা কাজ করা: আপনার জন্য খুব ঝুঁকি।"],
    ["purifier", "This level is for staying in with your air purifier on. Walking or working outside today: Very risky for you.", "এই মাত্রা এয়ার পিউরিফায়ার চালিয়ে ঘরে থাকার জন্য। আজ বাইরে হাঁটাচলা বা কাজ করা: আপনার জন্য খুব ঝুঁকি।"],
  ])("Nadia with %s", (protection, en, bn) => {
    expect(note(nadia, protection).note).toEqual({ en, bn });
  });
  it("nothing picked: a line for a healthy adult at 140, none for Nadia, whose level already says it", () => {
    expect(note(healthyAdult, "none").note).toEqual({
      en: "This level is for resting. Walking or working outside today: Risky for you.",
      bn: "এই মাত্রা বিশ্রামে থাকার জন্য। আজ বাইরে হাঁটাচলা বা কাজ করা: আপনার জন্য ঝুঁকি আছে।",
    });
    expect(note(nadia, "none").note).toBeNull();
  });
});
