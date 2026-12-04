// Outdoor-activity decisions for institutions (schools and employers). Pure front-end logic
// (CLAUDE.md 0.4) over the illustrative rules in data/org-activity-rules.json: for each activity
// it reads the forecast for the activity's time window, works out an air, a heat and a weather
// decision, and takes the most protective. The engine only suggests; a person confirms.
import rules from "@/data/org-activity-rules.json";
import { bnDigits } from "@/lib/bn";
import type { Localized } from "@/lib/profile";

export type Decision = "continue" | "modify" | "move_indoors" | "reschedule" | "cancel";
export type GroupKind = "standard" | "sensitive" | "heavy";

export const DECISIONS = rules.order as Decision[];

export const DECISION_LABEL: Record<Decision, Localized> = {
  continue: { en: "Go ahead", bn: "যথারীতি চলবে" },
  modify: { en: "Go ahead, with changes", bn: "পরিবর্তনসহ চলবে" },
  move_indoors: { en: "Move indoors", bn: "ঘরের ভেতরে নেওয়া হবে" },
  reschedule: { en: "Reschedule to a cleaner time", bn: "পরিষ্কার বাতাসের সময়ে পুনঃনির্ধারণ" },
  cancel: { en: "Cancel today", bn: "আজ বাতিল" },
};
/** Short names for pills and lists */
export const DECISION_SHORT: Record<Decision, Localized> = {
  continue: { en: "Go ahead", bn: "যথারীতি" },
  modify: { en: "With changes", bn: "পরিবর্তনসহ" },
  move_indoors: { en: "Indoors", bn: "ঘরের ভেতরে" },
  reschedule: { en: "Reschedule", bn: "পুনঃনির্ধারণ" },
  cancel: { en: "Cancel", bn: "বাতিল" },
};

export interface ActivityInput {
  /** Length in minutes */
  minutes: number;
  intensity: "low" | "moderate" | "high";
  /** Age of the youngest member in the group */
  ageMin: number;
  /** Members with a consented "extra care on poor-air days" flag */
  extraCare?: number;
  workload?: "light" | "moderate" | "heavy";
  /** Workplace work that has to happen today (it can move in time, never be cancelled) */
  essential?: boolean;
  indoorPossible: boolean;
  /** A sports day or field trip: it cannot simply be dropped, so a cancel proposes a new date */
  oneOff?: boolean;
  fieldTrip?: boolean;
}

/** The forecast for an activity's window: the highest hourly AQI and temperature, plus any warnings. */
export interface WindowForecast {
  aqi: number;
  temp: number;
  storm?: boolean;
  heavyRain?: boolean;
  waterlogging?: boolean;
}

export interface DecisionResult {
  decision: Decision;
  sub: { aqi: Decision; heat: Decision; weather: Decision };
  groups: GroupKind[];
  aqiBand: string;
  heatBand: string;
  /** A one-off whose day is lost: "Cancel today, new date proposed" */
  cancelToday: boolean;
  /** Essential work on a Very Unhealthy day goes ahead only with the strongest measures and a supervisor's sign-off */
  signOff: boolean;
  /** Plain-words reasons, never empty */
  reasons: Localized[];
  /** What changes or what to bring */
  measures: Localized[];
}

const rank = (d: Decision) => DECISIONS.indexOf(d);
export const mostProtective = (...ds: Decision[]): Decision => ds.reduce((a, b) => (rank(b) > rank(a) ? b : a), "continue");

export function aqiBandIndex(aqi: number): number {
  const i = rules.aqi.bands.findIndex((top) => aqi <= top);
  return i === -1 ? rules.aqi.bands.length : i;
}
export function heatBandIndex(temp: number): number {
  let i = 0;
  rules.heat.bands.forEach((low, k) => {
    if (temp >= low) i = k + 1;
  });
  return i;
}

export function groupsFor(a: ActivityInput): GroupKind[] {
  const out: GroupKind[] = [];
  if (a.ageMin < rules.sensitiveUnderAge || (a.extraCare ?? 0) > 0) out.push("sensitive");
  if (a.workload === "heavy") out.push("heavy");
  if (!out.length) out.push("standard");
  return out;
}

const shortLight = (a: ActivityInput) => a.minutes <= rules.aqi.shortLightMinutes && a.intensity === "low";

export function aqiDecision(a: ActivityInput, aqi: number): Decision {
  let i = aqiBandIndex(aqi);
  if (shortLight(a) && i > 0 && i <= 4) i -= 1;
  const picks = groupsFor(a).map((g) => {
    if (g === "heavy") return (a.essential ? rules.aqi.heavyEssential : rules.aqi.heavy)[i] as Decision;
    if (g === "sensitive") return rules.aqi.sensitive[i] as Decision;
    if (i === 1 && a.minutes > rules.aqi.moderateLongMinutes) return "modify";
    return rules.aqi.standard[i] as Decision;
  });
  return mostProtective(...picks);
}

export function heatDecision(a: ActivityInput, temp: number): Decision {
  const i = heatBandIndex(temp);
  const groups = groupsFor(a);
  if (groups.includes("sensitive") || groups.includes("heavy")) return rules.heat.sensitive[i] as Decision;
  return (a.intensity === "high" ? rules.heat.standardIntense : rules.heat.standard)[i] as Decision;
}

export function weatherDecision(a: ActivityInput, f: WindowForecast): Decision {
  const ds: Decision[] = [];
  if (f.storm) ds.push(rules.weather.storm as Decision);
  if (f.heavyRain) ds.push(rules.weather.heavyRain as Decision);
  if (f.waterlogging && a.fieldTrip) ds.push(rules.weather.waterlogging as Decision);
  return mostProtective(...ds);
}

const AQI_NAME: Record<string, Localized> = {
  good: { en: "Good", bn: "ভালো" },
  moderate: { en: "Moderate", bn: "মাঝারি" },
  usg: { en: "Unhealthy for sensitive groups", bn: "সংবেদনশীলদের জন্য অস্বাস্থ্যকর" },
  unhealthy: { en: "Unhealthy", bn: "অস্বাস্থ্যকর" },
  veryUnhealthy: { en: "Very unhealthy", bn: "খুবই অস্বাস্থ্যকর" },
  hazardous: { en: "Hazardous", bn: "দুর্যোগপূর্ণ" },
};
const HEAT_NAME: Record<string, Localized> = {
  none: { en: "No heat wave", bn: "তাপপ্রবাহ নেই" },
  mild: { en: "Mild heat wave", bn: "মৃদু তাপপ্রবাহ" },
  moderate: { en: "Moderate heat wave", bn: "মাঝারি তাপপ্রবাহ" },
  severe: { en: "Severe heat wave", bn: "তীব্র তাপপ্রবাহ" },
  verySevere: { en: "Very severe heat wave", bn: "অতি তীব্র তাপপ্রবাহ" },
};
export const aqiBandName = (aqi: number) => AQI_NAME[rules.aqi.names[aqiBandIndex(aqi)]];
export const heatBandName = (temp: number) => HEAT_NAME[rules.heat.names[heatBandIndex(temp)]];

/** Words for the reasons: where and when, and the group's name. Optional; the engine works without them. */
export interface DecisionContext {
  when?: Localized;
  area?: Localized;
  group?: Localized;
  indoorPlace?: Localized;
}

const WATER_REST_SHADE: Localized = {
  en: "Cool water for everyone, and drinks with electrolytes for jobs over 2 hours. Don't wait to feel thirsty. Rest in the shade every hour. New workers (less than 1–2 weeks on the job) need extra care.",
  bn: "সবার জন্য ঠান্ডা পানি, আর ২ ঘণ্টার বেশি কাজে স্যালাইন বা ইলেক্ট্রোলাইট পানীয়। পিপাসার অপেক্ষা করবেন না। প্রতি ঘণ্টায় ছায়ায় বিশ্রাম। নতুন কর্মীদের (কাজে ১–২ সপ্তাহের কম) বাড়তি খেয়াল রাখুন।",
};
const INDOOR_AIR: Localized = {
  en: "Indoor air is cleaner only with windows and doors closed and, for particles, a working filter or purifier.",
  bn: "জানালা-দরজা বন্ধ রাখলে আর চালু ফিল্টার বা পিউরিফায়ার থাকলে তবেই ঘরের ভেতরের বাতাস পরিষ্কার থাকে।",
};
export const MASK_CAUTION: Localized = {
  en: "Choose a fitted mask with two head straps. If you have heart or lung disease, ask your doctor before using one. Not for children under 2.",
  bn: "দুই ফিতার ভালোভাবে বসে এমন মাস্ক বেছে নিন। হৃদরোগ বা ফুসফুসের রোগ থাকলে ব্যবহারের আগে ডাক্তারকে জিজ্ঞেস করুন। ২ বছরের কম বয়সী শিশুদের জন্য নয়।",
};

const n = (v: number) => ({ en: String(v), bn: bnDigits(v) });

export function decide(a: ActivityInput, f: WindowForecast, ctx: DecisionContext = {}): DecisionResult {
  const groups = groupsFor(a);
  const sub = { aqi: aqiDecision(a, f.aqi), heat: heatDecision(a, f.temp), weather: weatherDecision(a, f) };
  let decision = mostProtective(sub.aqi, sub.heat, sub.weather);
  const weatherReschedule = sub.weather === "reschedule" && decision === "reschedule";
  let cancelToday = false;
  const adjust: Localized[] = [];

  // Indoors first when the activity can be held indoors; a one-off or essential job is moved, never dropped
  if (decision === "cancel" && a.indoorPossible) decision = "move_indoors";
  if (decision === "cancel" && (a.oneOff || a.essential)) {
    decision = "reschedule";
    cancelToday = !!a.oneOff;
    if (a.oneOff) adjust.push({ en: "It can't simply be dropped: cancel today, new date proposed.", bn: "এটা বাদ দেওয়া যায় না: আজ বাতিল, নতুন তারিখ প্রস্তাব করা হলো।" });
  }
  if (decision === "reschedule" && a.indoorPossible && !weatherReschedule) decision = "move_indoors";
  if (decision === "move_indoors" && !a.indoorPossible) {
    decision = "reschedule";
    adjust.push({ en: "There is no indoor option, so it moves to a cleaner time.", bn: "ঘরের ভেতরে করার সুযোগ নেই, তাই পরিষ্কার বাতাসের সময়ে সরানো হচ্ছে।" });
  }
  if (decision === "move_indoors" && ctx.indoorPlace) {
    adjust.push({ en: `The ${ctx.indoorPlace.en} is free.`, bn: `${ctx.indoorPlace.bn} খালি আছে।` });
  }
  const aqiI = aqiBandIndex(f.aqi);
  const signOff = groups.includes("heavy") && !!a.essential && aqiI === 4 && decision === "modify";

  const reasons: Localized[] = [];
  const at = ctx.when ? { en: ` at ${ctx.when.en}`, bn: ` ${ctx.when.bn}` } : { en: "", bn: "" };
  const where = ctx.area ? { en: ` in ${ctx.area.en}`, bn: `, ${ctx.area.bn}` } : { en: "", bn: "" };
  const band = aqiBandName(f.aqi);
  reasons.push({ en: `Forecast AQI ${f.aqi} (${band.en})${at.en}${where.en}`, bn: `পূর্বাভাসে একিউআই ${n(f.aqi).bn} (${band.bn})${at.bn}${where.bn}` });
  if (groups.includes("sensitive")) {
    if (a.ageMin < rules.sensitiveUnderAge) {
      reasons.push(ctx.group ? { en: `${ctx.group.en} is a young group`, bn: `${ctx.group.bn} ছোটদের দল` } : { en: "A young group (under 13)", bn: "ছোটদের দল (১৩ বছরের কম)" });
    }
    if (a.extraCare) reasons.push({ en: `${a.extraCare} member${a.extraCare > 1 ? "s" : ""} with an extra-care flag`, bn: `${n(a.extraCare).bn} জনের বাড়তি যত্নের চিহ্ন আছে` });
  }
  if (groups.includes("heavy")) reasons.push({ en: "Heavy outdoor work", bn: "বাইরে ভারী কাজ" });
  if (sub.aqi !== "continue") {
    // Work groups have no school guidance to cite; their rule is labelled as illustrative
    const src = a.workload ? rules.sources.aqiWork : rules.sources.aqi;
    reasons.push({ en: `Rule: ${band.en} → ${DECISION_SHORT[sub.aqi].en.toLowerCase()} (${src.en})`, bn: `নিয়ম: ${band.bn} → ${DECISION_SHORT[sub.aqi].bn} (${src.bn})` });
  }
  if (heatBandIndex(f.temp) > 0) {
    const h = heatBandName(f.temp);
    reasons.push({ en: `Up to ${f.temp} °C: ${h.en.toLowerCase()} (${rules.sources.heat.en})`, bn: `সর্বোচ্চ ${n(f.temp).bn}°সে: ${h.bn} (${rules.sources.heat.bn})` });
  }
  if (f.storm) reasons.push({ en: "Thunderstorm or lightning warning", bn: "বজ্রঝড় বা বজ্রপাতের সতর্কতা" });
  if (f.heavyRain) reasons.push({ en: "Heavy rain forecast", bn: "ভারী বৃষ্টির পূর্বাভাস" });
  if (f.waterlogging && a.fieldTrip) reasons.push({ en: "Waterlogging reported in the area", bn: "এলাকায় জলাবদ্ধতার খবর" });
  reasons.push(...adjust);

  const measures: Localized[] = [];
  if (decision === "modify") {
    measures.push({ en: "Shorter, with more breaks and lower intensity.", bn: "কম সময়, বেশি বিরতি, হালকা কাজ।" });
  }
  if (decision === "move_indoors") measures.push(INDOOR_AIR);
  if (groups.includes("heavy") || heatBandIndex(f.temp) > 0) measures.push(WATER_REST_SHADE);
  if (groups.includes("heavy") && aqiI >= 2) {
    measures.push({ en: "Rotate tasks and offer fitted N95/KN95 masks.", bn: "কাজ পালা করে দিন, ভালোভাবে বসে এমন N95/KN95 মাস্ক দিন।" });
    measures.push(MASK_CAUTION);
  }
  if (signOff) measures.push({ en: "Only with the strongest measures and a supervisor's sign-off.", bn: "শুধু সবচেয়ে কড়া সুরক্ষা আর সুপারভাইজারের অনুমতি নিয়ে।" });
  if (aqiI === 5) measures.push({ en: "DoE advice for hazardous air: masks outdoors for everyone.", bn: "দুর্যোগপূর্ণ বাতাসে পরিবেশ অধিদপ্তরের পরামর্শ: বাইরে সবাই মাস্ক পরুন।" });

  return {
    decision,
    sub,
    groups,
    aqiBand: rules.aqi.names[aqiI],
    heatBand: rules.heat.names[heatBandIndex(f.temp)],
    cancelToday,
    signOff,
    reasons,
    measures,
  };
}

// ---- The forecast for a window, and better times ----

/** Hourly forecast per site and day: value k covers hours[k]:00 to hours[k]+1:00 (data/forecast-sites.json). */
export interface SiteForecast {
  hours: number[];
  days: Record<string, { aqi: number[]; temp: number[]; storm?: number[]; rain?: number[] }>;
}

/** "10:30" → 630 */
export const toMinutes = (hhmm: string) => {
  const [h, m] = hhmm.split(":").map(Number);
  return h * 60 + (m || 0);
};
/** 630 → "10:30" */
export const fromMinutes = (min: number) => `${String(Math.floor(min / 60)).padStart(2, "0")}:${String(min % 60).padStart(2, "0")}`;

export function windowForecast(site: SiteForecast, date: string, start: number, end: number): WindowForecast | null {
  const day = site.days[date];
  if (!day) return null;
  const idx = site.hours.map((h, k) => [h, k] as const).filter(([h]) => h * 60 < end && (h + 1) * 60 > start).map(([, k]) => k);
  if (!idx.length) return null;
  const hoursIn = idx.map((k) => site.hours[k]);
  return {
    aqi: Math.max(...idx.map((k) => day.aqi[k])),
    temp: Math.max(...idx.map((k) => day.temp[k])),
    storm: hoursIn.some((h) => day.storm?.includes(h)),
    heavyRain: hoursIn.some((h) => day.rain?.includes(h)),
  };
}

export function addDays(iso: string, days: number) {
  const d = new Date(`${iso}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}
export const weekday = (iso: string) => new Date(`${iso}T00:00:00Z`).getUTCDay();

export interface Slot {
  date: string;
  start: number;
  end: number;
  aqi: number;
  temp: number;
  decision: Decision;
  /** No slot was fully clear, so this is the best available (go ahead with changes) */
  bestAvailable: boolean;
}

export interface SlotOptions {
  /** The activity's own date and start; the search covers that day and the next `days` days */
  date: string;
  start: number;
  /** Allowed hours, in minutes from midnight: [7:30, 13:00] → [450, 780] */
  open: [number, number];
  /** Days of the week the institution works (0 = Sunday) */
  workDays?: number[];
  blackout?: string[];
  /** The same group's other activities */
  busy?: { date: string; start: number; end: number }[];
  days?: number;
  top?: number;
  onePerDay?: boolean;
}

/** Up to three better times in the next week: all-clear slots first, else the best available ones. */
export function suggestSlots(a: ActivityInput, site: SiteForecast, o: SlotOptions): Slot[] {
  const days = o.days ?? rules.slots.days;
  const out: Slot[] = [];
  for (let k = 0; k <= days; k++) {
    const date = addDays(o.date, k);
    if (o.blackout?.includes(date)) continue;
    if (o.workDays && !o.workDays.includes(weekday(date))) continue;
    for (let start = Math.ceil(o.open[0] / 60) * 60; start + a.minutes <= o.open[1]; start += 60) {
      const end = start + a.minutes;
      if (date === o.date && start === o.start) continue;
      if (o.busy?.some((b) => b.date === date && b.start < end && b.end > start)) continue;
      const f = windowForecast(site, date, start, end);
      if (!f) continue;
      const d = decide(a, f).decision;
      if (d === "continue" || d === "modify") out.push({ date, start, end, aqi: f.aqi, temp: f.temp, decision: d, bestAvailable: false });
    }
  }
  const clear = out.filter((s) => s.decision === "continue");
  const pool = clear.length ? clear : out.map((s) => ({ ...s, bestAvailable: true }));
  pool.sort((x, y) => x.aqi - y.aqi || x.temp - y.temp || `${x.date}${x.start}`.localeCompare(`${y.date}${y.start}`));
  const picked: Slot[] = [];
  for (const s of pool) {
    if ((o.onePerDay ?? rules.slots.onePerDay) && picked.some((p) => p.date === s.date)) continue;
    picked.push(s);
    if (picked.length === (o.top ?? rules.slots.top)) break;
  }
  return picked;
}

// ---- "I feel unwell" ----

export type UnwellChip = "cough" | "shortBreath" | "wheeze" | "irritation" | "headache" | "dizzy" | "veryHot" | "other";
export type RedFlagChip = "severeBreathing" | "blueLips" | "chestPain" | "confusion" | "cannotSpeak";

/** A red-flag symptom opens the urgent-help screen at once (safety rule 3); anything else notifies the group lead and health focal person. */
export function unwellRoute(chips: (UnwellChip | RedFlagChip)[]): "urgent" | "notify" | "none" {
  const red: RedFlagChip[] = ["severeBreathing", "blueLips", "chestPain", "confusion", "cannotSpeak"];
  if (chips.some((c) => (red as string[]).includes(c))) return "urgent";
  return chips.length ? "notify" : "none";
}
