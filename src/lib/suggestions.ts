// Personalised suggestions (super prompt 5): the health-by-AQI matrix cell, then condition
// add-ons (blueprint 10.4), then context (saved areas, hotspots, planned activity, tomorrow,
// mask already on). Duplicates are dropped by group, the rest ranked safety → protection →
// plan → timing → comfort, and Home shows the first 4.
// Front-end only: every line is pre-written sample content in data/suggestion-rules.json, to be
// approved by the medical advisor. Nothing here tells anyone to take a medicine (owner,
// 3 Dec 2026): medicine lines are "keep it with you" or "follow your action plan if symptoms
// start", and only for people who recorded a reliever, medicines or a plan.
import sr from "@/data/suggestion-rules.json";
import forecast from "@/data/forecast.json";
import reportsData from "@/data/reports.json";
import { DATA_BN } from "@/locales/data-bn";
import { dayPhrase, packItem } from "@/lib/dayWords";
import { fill, hourLabel, type Params } from "@/lib/bn";
import { LEVELS, type ActivityId, type LevelId, type ProtectionId } from "@/lib/risk";
import { evaluateMeter, type MeterInput, type MeterResult } from "@/lib/meter";
import { decisionForLevel, outdoorAt, staysIn, type OutdoorDecision, type OutdoorResult } from "@/lib/outdoor";
import type { HealthStatusId } from "@/lib/healthStatus";
import { hasCondition, hasMedicines, hasReliever, isChild, isRespiratoryOrHeart, type HealthProfile, type Localized } from "@/lib/profile";

export type Kind = "safety" | "protection" | "plan" | "timing" | "comfort";
/** US EPA AQI bands, which Bangladesh's DoE also reports. */
export type BandId = "good" | "usg" | "unhealthy" | "veryUnhealthy" | "hazardous";
export type Row = "stable" | "watch" | "flare";
export type SuggestionAction = "checkIn" | "planRoute" | "bookTeleconsult";
type Requirement = "reliever" | "medicines" | "actionPlan" | "respiratoryOrHeart";

interface ItemDef extends Localized {
  kind: Kind;
  source: string;
  /** One item per group is kept, the first one added. */
  group?: string;
  requires?: Requirement;
  /** Used instead when the requirement isn't met; without one the item is dropped. */
  fallback?: string;
  /** Mask advice: carries the fitted-mask caution, becomes "check the seal" when an N95 is on. */
  n95?: boolean;
  action?: SuggestionAction;
  /** At most once a week. */
  weekly?: boolean;
  /** Said instead when outdoor activity is not OK for this person today (lib/outdoor, task 1.2). */
  whenIndoors?: Localized;
}

const RULES = sr as unknown as {
  show: number;
  rank: Kind[];
  bands: { id: BandId; max: number }[];
  areaThreshold: { stable: number; sensitive: number };
  addOns: {
    asthmaCopd: { carryRelieverFrom: LevelId; checkEvery4hFrom: LevelId; teleconsultFrom: LevelId };
    sensitiveGroup: { ageFrom: number; limitExertionFromBand: BandId; stayIndoorsFromBand: BandId; pregnancyFromBand: BandId };
    child: { under: number; shortenPlayFrom: LevelId; schoolOutdoorOffFrom: LevelId };
    biomassFuels: string[];
    exerciseIndoorsFromBand: BandId;
    openCommuteFromBand: BandId;
    packTonightFrom: LevelId;
  };
  matrix: Record<Row, Record<Exclude<BandId, "hazardous">, string[]>>;
  unknown: string[];
  hazardous: string[];
  items: Record<string, ItemDef>;
  sources: Record<string, Localized>;
  areaIn: Record<string, string>;
  areaOf: Record<string, string>;
  n95Caution: Localized;
  footer: Localized;
};

export interface Suggestion {
  id: string;
  kind: Kind;
  text: Localized;
  /** The source chip: WHO, US EPA, AirNow, GINA, GOLD, DoE, Your doctor, Citizen reports, Forecast. */
  source: { id: string; label: Localized };
  action?: SuggestionAction;
  n95: boolean;
  /** The saved area an "avoid" line is about, so "Plan a route" can open with it */
  area?: string;
}

/** A 12-hour outlook per area: AQI every `stepHours` from `startHour` (data/forecast.json → areas). */
export interface AreaOutlook {
  startHour: number;
  stepHours: number;
  aqi: Record<string, number[]>;
}

export interface Hotspot {
  id: string;
  area: string;
  name: string;
  category: string;
}

export interface SuggestionInput {
  profile: HealthProfile;
  status: HealthStatusId;
  /** The air's AQI where the person is (not their personal level). Picks the matrix column. */
  aqi: number;
  /** The Danger Meter level after the action-plan floor. The condition add-ons key on it. */
  level: LevelId;
  /** Is outdoor activity OK today (lib/outdoor)? Worked out from `level` when left out. */
  outdoor?: OutdoorDecision;
  activity?: ActivityId;
  protection?: ProtectionId;
  /** Tomorrow's personal level, for "pack your mask tonight". */
  tomorrowLevel?: LevelId | null;
  /** Hour of the day (0–23) for the area outlook. Defaults to the outlook's first hour. */
  hour?: number;
  /** Weekly items already shown in the last 7 days. */
  shownThisWeek?: string[];
  outlook?: AreaOutlook;
  hotspots?: Hotspot[];
}

export interface SuggestionResult {
  /** A red flag: show the urgent-help screen and no list. */
  urgent: boolean;
  /** The matrix row used: "Not checked in yet" uses the Stable row. */
  row: Row | null;
  band: BandId;
  /** Every suggestion, most important first ("See all"). */
  all: Suggestion[];
  /** The first four, for Home. */
  top: Suggestion[];
  /** Shown whenever the list suggests a fitted mask (safety rule 8). */
  n95Caution: Localized | null;
  /** "This is health information, not a diagnosis." Always ends the list. */
  footer: Localized;
}

interface Candidate {
  id: string;
  en?: Params;
  bn?: Params;
}

const BAND_ORDER = RULES.bands.map((b) => b.id);
const bandAtLeast = (band: BandId, from: BandId) => BAND_ORDER.indexOf(band) >= BAND_ORDER.indexOf(from);
const levelIndex = (id: LevelId) => LEVELS.findIndex((l) => l.id === id);
const tx = (s: string) => DATA_BN[s] ?? s;

export function bandFor(aqi: number): BandId {
  return RULES.bands.find((b) => aqi <= b.max)?.id ?? "hazardous";
}

function meets(req: Requirement | undefined, p: HealthProfile): boolean {
  switch (req) {
    case undefined:
      return true;
    case "reliever":
      return hasReliever(p);
    case "medicines":
      return hasMedicines(p);
    case "actionPlan":
      return p.actionPlan === "yes";
    case "respiratoryOrHeart":
      return isRespiratoryOrHeart(p);
  }
}

/** Requirement → fallback, then the swaps: children get "stay indoors" (no N95 sizes for them), an N95 already on gets "check the seal". */
function resolve(id: string, p: HealthProfile, child: boolean, protection: ProtectionId): string | null {
  let cur: string | undefined = id;
  while (cur && !meets(RULES.items[cur].requires, p)) cur = RULES.items[cur].fallback;
  if (!cur) return null;
  const def = RULES.items[cur];
  if (def.n95 && child) return "childIndoors";
  if (def.n95 && def.group === "mask" && protection === "n95") return "checkSeal";
  return cur;
}

/**
 * Saved areas (home, then work or study) at or above the person's threshold: "avoid until"
 * when the outlook clears later, else "avoid today"; plus a saved area that is cleaner now. The
 * outlook is scaled so the home area reads `aqi` now, the same number the meter uses.
 */
function areaPicks(p: HealthProfile, status: HealthStatusId, aqi: number, outlook: AreaOutlook, hour?: number): Candidate[] {
  const home = p.homeArea;
  const homeSeries = home ? outlook.aqi[home] : undefined;
  if (!home || !homeSeries?.length) return [];
  const work = p.workArea === "same" ? home : p.workArea;
  const areas = [...new Set([home, work])].filter((a): a is string => !!a && !!outlook.aqi[a]?.length);
  const now = Math.min(homeSeries.length - 1, Math.max(0, Math.floor(((hour ?? outlook.startHour) - outlook.startHour) / outlook.stepHours)));
  const ratio = aqi / homeSeries[now];
  const series = (a: string) => outlook.aqi[a].map((v) => Math.round(v * ratio));
  const threshold = status === "stable" || status === "unknown" ? RULES.areaThreshold.stable : RULES.areaThreshold.sensitive;
  const bnArea = (a: string) => ({ areaIn: RULES.areaIn[a] ?? tx(a), areaOf: RULES.areaOf[a] ?? tx(a) });

  const picks: Candidate[] = [];
  for (const area of areas) {
    const s = series(area);
    if (s[now] < threshold) continue;
    const clears = s.findIndex((v, i) => i > now && v < threshold);
    if (clears > now) {
      const at = outlook.startHour + clears * outlook.stepHours;
      picks.push({ id: "avoidAreaUntil", en: { area, time: hourLabel(at, "en"), aqi: s[clears] }, bn: { ...bnArea(area), time: hourLabel(at, "bn") } });
    } else {
      picks.push({ id: "avoidAreaToday", en: { area, aqi: s[now] }, bn: bnArea(area) });
    }
  }
  if (picks.length) {
    const cleaner = areas
      .map((area) => ({ area, v: series(area)[now] }))
      .filter((x) => x.v < threshold)
      .sort((x, y) => x.v - y.v)[0];
    if (cleaner) picks.push({ id: "cleanerAreaNow", en: { area: cleaner.area, aqi: cleaner.v }, bn: bnArea(cleaner.area) });
  }
  return picks;
}

export function buildSuggestions(input: SuggestionInput): SuggestionResult {
  const {
    profile: p,
    status,
    aqi,
    level,
    outdoor = decisionForLevel(level),
    activity = "rest",
    protection = "none",
    tomorrowLevel = null,
    hour,
    shownThisWeek = [],
    outlook = forecast.areas,
    hotspots = reportsData.hotspots,
  } = input;
  const band = bandFor(aqi);
  const footer = RULES.footer;
  // Urgent guidance comes first: the urgent-help screen only, whatever the air.
  if (status === "urgent") return { urgent: true, row: null, band, all: [], top: [], n95Caution: null, footer };

  const A = RULES.addOns;
  const lvl = levelIndex(level);
  const indoors = staysIn(outdoor);
  const row: Row = status === "unknown" ? "stable" : status;
  const picks: Candidate[] = [];
  const add = (id: string, en?: Params, bn?: Params) => picks.push({ id, en, bn });

  // 1. Not checked in yet: ask for today's check-in, then the Stable advice (owner, 3 Dec 2026).
  if (status === "unknown") RULES.unknown.forEach((id) => add(id));
  // 2. The matrix cell. Hazardous is the Very Unhealthy cell plus the DoE advice.
  if (band === "hazardous") RULES.hazardous.forEach((id) => add(id));
  RULES.matrix[row][band === "hazardous" ? "veryUnhealthy" : band].forEach((id) => add(id));

  // 3. Condition add-ons.
  if (hasCondition(p, "asthma", "copd")) {
    if (lvl >= levelIndex(A.asthmaCopd.carryRelieverFrom)) add("carryReliever");
    if (lvl >= levelIndex(A.asthmaCopd.checkEvery4hFrom)) add("checkEvery4h");
    if (lvl >= levelIndex(A.asthmaCopd.teleconsultFrom)) add("offerTeleconsult");
  }
  const pregnant = p.pregnant === "yes";
  if (hasCondition(p, "heart") || (typeof p.age === "number" && p.age >= A.sensitiveGroup.ageFrom) || pregnant) {
    if (bandAtLeast(band, A.sensitiveGroup.limitExertionFromBand)) add("limitExertion");
    if (bandAtLeast(band, A.sensitiveGroup.stayIndoorsFromBand)) add("stayIndoors");
  }
  if (pregnant && bandAtLeast(band, A.sensitiveGroup.pregnancyFromBand)) add("pregnancyAskDoctor");
  const child = isChild(p, A.child.under);
  if (child) {
    if (lvl >= levelIndex(A.child.shortenPlayFrom)) add("childShortenPlay");
    if (lvl >= levelIndex(A.child.schoolOutdoorOffFrom)) add("childSchoolOutdoorOff");
  }
  if (p.cookingFuel && A.biomassFuels.includes(p.cookingFuel)) add("biomassCooking");
  if ((p.smoking === "current" || p.secondHandSmoke === "yes") && !shownThisWeek.includes("smokeIndoors")) add("smokeIndoors");

  // 4. Context: saved areas, hotspots, planned activity, tomorrow.
  picks.push(...areaPicks(p, status, aqi, outlook, hour));
  const work = p.workArea === "same" ? p.homeArea : p.workArea;
  const spot = hotspots.find((h) => h.area === p.homeArea) ?? hotspots.find((h) => h.area === work);
  if (spot) add("hotspotNear", { category: spot.category, place: spot.name }, { category: tx(spot.category), place: tx(spot.name) });
  // In a flare the action plan leads, so there is no exercise line at all
  if (activity === "exercise" && status !== "flare" && (indoors || bandAtLeast(band, A.exerciseIndoorsFromBand))) add("exerciseIndoors");
  if (activity === "openCommute" && bandAtLeast(band, A.openCommuteFromBand)) add("openCommuteTip");
  if (tomorrowLevel && levelIndex(tomorrowLevel) >= levelIndex(A.packTonightFrom)) {
    // The Tomorrow card's own words. A child with no reliever gets no line
    const pack = packItem(p);
    const phrase = dayPhrase(tomorrowLevel);
    if (pack) add(pack, { level: phrase.en }, { level: phrase.bn });
  }

  // 5. Resolve, drop duplicates (by id, then by group: the first one wins), rank, cut to 4.
  const ids = new Set<string>();
  const groups = new Set<string>();
  const list: Suggestion[] = [];
  for (const pick of picks) {
    const id = resolve(pick.id, p, child, protection);
    if (!id || ids.has(id)) continue;
    if (id === "normalOutdoor" && indoors) continue;
    const def = RULES.items[id];
    if (def.group && groups.has(def.group)) continue;
    ids.add(id);
    if (def.group) groups.add(def.group);
    list.push({ id, kind: def.kind, text: fill(indoors && def.whenIndoors ? def.whenIndoors : def, pick.en, pick.bn), source: { id: def.source, label: RULES.sources[def.source] }, action: def.action, n95: !!def.n95, ...(typeof pick.en?.area === "string" ? { area: pick.en.area } : {}) });
  }
  const rank = (k: Kind) => RULES.rank.indexOf(k);
  const all = list
    .map((s, i) => ({ s, i }))
    .sort((a, b) => rank(a.s.kind) - rank(b.s.kind) || a.i - b.i)
    .map(({ s }) => s);
  return { urgent: false, row, band, all, top: all.slice(0, RULES.show), n95Caution: all.some((s) => s.n95) ? RULES.n95Caution : null, footer };
}

export type AdviceInput = MeterInput & Partial<Pick<SuggestionInput, "tomorrowLevel" | "hour" | "shownThisWeek" | "outlook" | "hotspots">>;

/** The meter and the suggestions from the same inputs, as Home shows them. */
export function adviseToday(input: AdviceInput): { meter: MeterResult; suggestions: SuggestionResult; outdoor: OutdoorResult } {
  const meter = evaluateMeter(input);
  const { profile, checkIn, activity, overrides, aqi } = input;
  const outdoor = outdoorAt({ profile, checkIn, activity, overrides, aqis: [aqi] });
  const suggestions = buildSuggestions({ ...input, status: meter.health.status, level: meter.level.id, outdoor: outdoor.decision });
  return { meter, suggestions, outdoor };
}
