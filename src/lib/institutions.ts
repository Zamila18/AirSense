// The demo institutions (data/institutions.json) wired to the decision engine: each activity's
// forecast window, decision, better times and the message a teacher or supervisor would send.
import data from "@/data/institutions.json";
import sites from "@/data/forecast-sites.json";
import { decide, suggestSlots, toMinutes, fromMinutes, windowForecast, weekday, type ActivityInput, type Decision, type DecisionResult, type SiteForecast, type Slot, type WindowForecast } from "@/lib/activityDecision";
import { parentMessage, workerMessage, localTime } from "@/lib/notices";
import { bnDigits } from "@/lib/bn";
import type { ShareLevel } from "@/lib/privacy";
import { DEMO_PROFILES, emptyProfile, type HealthProfile, type Localized } from "@/lib/profile";

export type InstId = "gv" | "dg";
type Inst = (typeof data.institutions)[number];
export type Institution = Omit<Inst, "id" | "kind"> & { id: InstId; kind: "school" | "factory" };
export type Activity = Institution["activities"][number] & { oneOff?: boolean; essential?: boolean; tip?: Localized };
export type Group = Institution["groups"][number] & { workload?: "light" | "moderate" | "heavy" };
export type Member = Institution["members"][number] & { reliever?: boolean; note?: Localized; age?: number; smartphone?: boolean; newWorker?: boolean; guardian?: string };

export const INSTITUTIONS = data.institutions as unknown as Institution[];
export const ACTIVITY_TYPES = data.activityTypes as Record<string, Localized>;
export const getInst = (id: InstId) => INSTITUTIONS.find((i) => i.id === id)!;
export const groupOf = (inst: Institution, id: string) => inst.groups.find((g) => g.id === id) as Group;
export const staffOf = (inst: Institution, id: string) => inst.staff.find((s) => s.id === id)!;

const WEEKDAY: Localized[] = [
  { en: "Sunday", bn: "রবিবার" },
  { en: "Monday", bn: "সোমবার" },
  { en: "Tuesday", bn: "মঙ্গলবার" },
  { en: "Wednesday", bn: "বুধবার" },
  { en: "Thursday", bn: "বৃহস্পতিবার" },
  { en: "Friday", bn: "শুক্রবার" },
  { en: "Saturday", bn: "শনিবার" },
];
const MONTH: Localized[] = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"].map((en, i) => ({
  en,
  bn: ["জানুয়ারি", "ফেব্রুয়ারি", "মার্চ", "এপ্রিল", "মে", "জুন", "জুলাই", "আগস্ট", "সেপ্টেম্বর", "অক্টোবর", "নভেম্বর", "ডিসেম্বর"][i],
}));

/** "2026-12-10" → "Thursday 10 December" / "বৃহস্পতিবার, ১০ ডিসেম্বর"; short: "Thu 10 Dec" */
export function dateLabel(iso: string, short = false): Localized {
  const day = WEEKDAY[weekday(iso)];
  const d = Number(iso.slice(8, 10));
  const m = MONTH[Number(iso.slice(5, 7)) - 1];
  if (short) return { en: `${day.en.slice(0, 3)} ${d} ${m.en.slice(0, 3)}`, bn: `${day.bn}, ${bnDigits(d)} ${m.bn}` };
  return { en: `${day.en} ${d} ${m.en}`, bn: `${day.bn}, ${bnDigits(d)} ${m.bn}` };
}

/** "10:00 AM–11:00 AM" / "সকাল ১০টা–সকাল ১১টা" */
export function timeRange(start: string, end: string): Localized {
  const a = localTime(start);
  const b = localTime(end);
  return { en: `${a.en}–${b.en}`, bn: `${a.bn}–${b.bn}` };
}

/** Members whose family (or who themselves) chose to share an extra-care flag, with any changes made in this browser. */
export function shareOf(m: Member, overrides: Record<string, ShareLevel>): ShareLevel {
  return overrides[m.id] ?? (m.share as ShareLevel);
}

export function activityInput(inst: Institution, a: Activity, shares: Record<string, ShareLevel> = {}): ActivityInput {
  const g = groupOf(inst, a.group);
  const extraCare = inst.members.filter((m) => m.group === a.group && shareOf(m as Member, shares) !== "none").length;
  return {
    minutes: toMinutes(a.end) - toMinutes(a.start),
    intensity: a.intensity as ActivityInput["intensity"],
    ageMin: g.ageMin,
    extraCare,
    workload: g.workload,
    essential: a.essential,
    indoorPossible: a.indoorPossible,
    oneOff: a.oneOff,
  };
}

export interface Evaluated {
  activity: Activity;
  group: Group;
  forecast: WindowForecast;
  result: DecisionResult;
  slots: Slot[];
}

export function evaluateActivity(inst: Institution, a: Activity, shares: Record<string, ShareLevel> = {}): Evaluated {
  const site = sites.sites[inst.site as keyof typeof sites.sites];
  const siteForecast: SiteForecast = { hours: sites.hours, days: site.days };
  const input = activityInput(inst, a, shares);
  const forecast = windowForecast(siteForecast, a.date, toMinutes(a.start), toMinutes(a.end)) ?? { aqi: 0, temp: 0 };
  const group = groupOf(inst, a.group);
  const result = decide(input, forecast, { when: timeRange(a.start, a.end), area: inst.area, group: group.name, indoorPlace: inst.indoorPlace ?? undefined });
  const slots =
    result.decision === "reschedule"
      ? suggestSlots(input, siteForecast, {
          date: a.date,
          start: toMinutes(a.start),
          open: [toMinutes(inst.open[0]), toMinutes(inst.open[1])],
          workDays: inst.workDays,
          blackout: inst.blackout,
          busy: inst.activities.filter((b) => b.group === a.group && b.id !== a.id).map((b) => ({ date: b.date, start: toMinutes(b.start), end: toMinutes(b.end) })),
        })
      : [];
  return { activity: a, group, forecast, result, slots };
}

export const slotLabel = (s: Slot, today: string): Localized => {
  const day = s.date === today ? { en: "Today", bn: "আজ" } : dateLabel(s.date, true);
  const t = timeRange(fromMinutes(s.start), fromMinutes(s.end));
  return { en: `${day.en}, ${t.en}`, bn: `${day.bn}, ${t.bn}` };
};

/** The message a teacher (to parents) or supervisor (to workers) sends once a decision is confirmed. */
export function messageFor(inst: Institution, e: Evaluated, decision: Decision, slot: Slot | null, today: string, from: Localized): Localized | null {
  const sameDay = e.activity.date === today;
  const date = dateLabel(e.activity.date);
  const input = {
    decision,
    group: e.group.name,
    activity: ACTIVITY_TYPES[e.activity.type],
    time: e.activity.start,
    aqi: e.forecast.aqi,
    place: inst.indoorPlace ?? undefined,
    teacher: from,
    school: inst.name,
    day: sameDay ? { en: "today", bn: "আজ" } : date,
    onDay: sameDay ? { en: "today", bn: "আজকের" } : { en: `on ${date.en}`, bn: `${date.bn}-এর` },
    // A slot later the same day reads as just its time range ("moved to 3:00 PM–6:00 PM")
    newSlot: slot ? (slot.date === today ? timeRange(fromMinutes(slot.start), fromMinutes(slot.end)) : slotLabel(slot, today)) : undefined,
    newAqi: slot?.aqi,
    tip: e.activity.tip,
  };
  return inst.kind === "school" ? parentMessage(input) : workerMessage(input);
}

/** A child's health profile for the parent's view: the sample child plus what the parent recorded. */
export const CHILD_PROFILES = data.childProfiles as Record<string, Record<string, unknown>>;
export const childProfile = (id: string): HealthProfile => ({ ...emptyProfile(), ...DEMO_PROFILES.child, ...CHILD_PROFILES[id] }) as HealthProfile;
export const WELLBEING = data.wellbeing;
export const SAMPLE_NOTICES = data.notices;
export const ACCESS_LOG = data.accessLog;
