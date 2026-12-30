// Is outdoor activity OK for this person? (task 1.2, "No conflicting advice".) One rule for every
// patient screen: today's advice, the sapling card, activities, exercise, the best time and events.
//
// HEALTH RULE, NOT SIGNED BY A DOCTOR YET (docs/plan/progress.md).
//
// The level it uses is the safer of these two, both always with no protection:
//   1. the outdoor level: a light walk, or the chosen activity if that is harder
//   2. the level Home shows, for the activity chosen there ("rest" by default)
// A mask, closed windows or a purifier never unlocks outdoor activity. The action-plan floor stays
// in, so a flare is at least Risky on a clean day too, and a missed check-in changes nothing.
//
// Today counts the worse of the AQI now and the AQI at the planned hour, with today's check-in. A
// later day uses the forecast for its own hours, without today's symptoms. Conditions always count.
import sr from "@/data/suggestion-rules.json";
import risk from "@/data/risk-rules.json";
import forecast from "@/data/forecast.json";
import config from "@/data/app-config.json";
import { mostProtective, type Decision } from "@/lib/activityDecision";
import { localAir } from "@/lib/localAir";
import { evaluateMeter, type MeterInput } from "@/lib/meter";
import type { Localized } from "@/lib/profile";
import { LEVELS, type ActivityId, type LevelId } from "@/lib/risk";

export type OutdoorDecision = Extract<Decision, "continue" | "modify" | "move_indoors" | "cancel">;

/** Who is asking: their profile, today's check-in, and the activity chosen on Home, if any. */
export type OutdoorPerson = Pick<MeterInput, "profile" | "checkIn" | "activity" | "overrides">;

export interface OutdoorResult {
  decision: OutdoorDecision;
  /** The level behind the decision */
  level: LevelId;
}

const index = (id: LevelId) => LEVELS.findIndex((l) => l.id === id);
const saferOf = (a: LevelId, b: LevelId) => (index(b) > index(a) ? b : a);
const LIMIT = index(sr.guards.normalOutdoorUpToLevel as LevelId);

/** Good and Fine: go ahead. Take care: keep it short. Above that: only the choice at home. */
export function decisionForLevel(level: LevelId): OutdoorDecision {
  if (index(level) > LIMIT) return "move_indoors";
  return index(level) === LIMIT ? "modify" : "continue";
}

/** Nothing outdoors may be offered, only the choice at home (or, on "cancel", only Urgent help). */
export const staysIn = (d: OutdoorDecision) => d === "move_indoors" || d === "cancel";

export const stricter = (a: OutdoorDecision, b: OutdoorDecision) => a !== b && mostProtective(a, b) === a;

/** A light walk, or the chosen activity if it is harder. */
function atLeastLightWalk(activity: ActivityId = "rest", overrides?: MeterInput["overrides"]): ActivityId {
  const factor = (a: ActivityId) => overrides?.activity?.[a] ?? risk.activity[a].factor;
  return factor(activity) > factor("lightWalk") ? activity : "lightWalk";
}

/** The rule itself: the safest answer over every AQI given. `shown` is a level already on screen for that day. */
export function outdoorAt({ aqis, shown, ...person }: OutdoorPerson & { aqis: number[]; shown?: LevelId }): OutdoorResult {
  let level: LevelId = shown ?? "safe";
  let urgent = false;
  for (const aqi of aqis) {
    for (const activity of [person.activity ?? "rest", atLeastLightWalk(person.activity, person.overrides)]) {
      const meter = evaluateMeter({ ...person, aqi, activity, protection: "none" });
      level = saferOf(level, meter.level.id);
      urgent ||= meter.urgent;
    }
  }
  return { decision: urgent ? "cancel" : decisionForLevel(level), level };
}

/** Today where the person lives: the worse of now and the planned hour. */
export function outdoorToday(person: OutdoorPerson, hourAqi?: number): OutdoorResult {
  const now = localAir(person.profile.homeArea).aqi;
  return outdoorAt({ ...person, aqis: hourAqi == null ? [now] : [now, hourAqi] });
}

/** A later day: the forecast for its own hours. Today's symptoms and today's chosen activity don't carry over. */
export function outdoorLater(person: OutdoorPerson, hourAqi: number, shown?: LevelId): OutdoorResult {
  return outdoorAt({ profile: person.profile, overrides: person.overrides, aqis: [hourAqi], shown });
}

/** The highest AQI in one of the forecast's best windows (0 today, 1 tomorrow, 2 the day after), where the person lives. */
export function bestWindowAqi(person: OutdoorPerson, i: number): number {
  return localAir(person.profile.homeArea).scale(Number(forecast.bestTimes[i].aqi.split("–")[1]));
}

/** The best time to go out. A later day also follows the level already shown for that whole day. */
export function outdoorForBestTime(person: OutdoorPerson, i: number): OutdoorResult {
  const aqi = bestWindowAqi(person, i);
  if (i === 0) return outdoorToday(person, aqi);
  const high = localAir(person.profile.homeArea).scale(forecast.week[i - 1].high);
  return outdoorLater(person, aqi, evaluateMeter({ aqi: high, profile: person.profile }).level.id);
}

/** The sapling card: planned for today's best window. */
export const outdoorForSapling = (person: OutdoorPerson) => outdoorForBestTime(person, 0);

export function saplingChoices(d: OutdoorDecision): ("outdoor" | "indoor")[] {
  if (d === "cancel") return [];
  return d === "move_indoors" ? ["indoor"] : ["outdoor", "indoor"];
}

/** An event, at its own hours: today's check-in counts only if the event is today. */
export function outdoorForEvent(person: OutdoorPerson, ev: { date: string; forecast: { aqi: number } }, today: string = config.today): OutdoorResult {
  return ev.date === today ? outdoorToday(person, ev.forecast.aqi) : outdoorLater(person, ev.forecast.aqi);
}

const WHY: Record<LevelId, Localized | null> = {
  safe: null,
  low: null,
  moderate: { en: "Take some care if you are active outside today.", bn: "আজ বাইরে হাঁটাচলা বা কাজ করলে একটু সাবধানে থাকুন।" },
  high: { en: "Being active outside is Risky for you today.", bn: "আজ বাইরে হাঁটাচলা বা কাজ করা আপনার জন্য ঝুঁকির।" },
  severe: { en: "Being active outside is Very risky for you today.", bn: "আজ বাইরে হাঁটাচলা বা কাজ করা আপনার জন্য খুব ঝুঁকির।" },
  emergency: { en: "Stay indoors today. Being active outside is too risky for you.", bn: "আজ ঘরে থাকুন। বাইরে হাঁটাচলা বা কাজ করা আপনার জন্য খুব বেশি ঝুঁকির।" },
};

/** Why, in one line. */
export const outdoorWhy = (r: OutdoorResult): Localized | null => (r.decision === "cancel" ? null : WHY[r.level]);

/** The same line, only when the outdoor answer is stricter than the level shown on Home. */
export function outdoorReason(r: OutdoorResult, shownOnHome: LevelId): Localized | null {
  return stricter(r.decision, decisionForLevel(shownOnHome)) ? outdoorWhy(r) : null;
}

/** Which level's advice line Home shows: never a more relaxed one than the outdoor decision. */
export function adviceLevel(r: OutdoorResult, shownOnHome: LevelId): LevelId {
  if (!stricter(r.decision, decisionForLevel(shownOnHome))) return shownOnHome;
  return r.decision === "modify" ? "moderate" : "high";
}
