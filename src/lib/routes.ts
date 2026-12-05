// The cleaner-route planner (owner's spec, 5 Dec 2026: docs/route-planner.md). Pure functions over
// sample data: the road network (data/routes.json) between Dhaka areas, each area's position and
// AQI (bd-locations.json), hotspots and open reports (map.json) and the hourly forecast. The
// person's own level for a trip comes from the same engine as Home (evaluateMeter), so the
// profile, today's check-in, the flare floor, urgent help and the admin's overrides all apply.
import data from "@/data/routes.json";
import roadsData from "@/data/route-roads.json";
import mapData from "@/data/map.json";
import forecast from "@/data/forecast.json";
import rules from "@/data/risk-rules.json";
import sr from "@/data/suggestion-rules.json";
import en from "@/locales/en.json";
import bn from "@/locales/bn.json";
import { DATA_BN } from "@/locales/data-bn";
import { kmBetween, placeByName, placeName } from "@/lib/locations";
import { evaluateMeter, type MeterInput, type MeterResult } from "@/lib/meter";
import { hasReliever, isChild, type CheckIn, type HealthProfile, type Localized } from "@/lib/profile";
import { fill, hourLabel } from "@/lib/bn";
import { LEVELS, type ActivityId, type LevelId, type ProtectionId } from "@/lib/risk";

export type ModeId = "walk" | "rickshaw" | "cng" | "bus" | "car";
export type Lens = "recommended" | "fastest" | "lowestAir" | "another";
export type RoadNote = "lake" | "green";

export interface Mode extends Localized {
  id: ModeId;
  kmh: number;
  waitMin: number;
  activity: ActivityId;
  /** Fixed protection for this mode (a car with windows closed); otherwise the person's mask */
  protection?: ProtectionId;
  maskChoice: boolean;
}

export interface Landmark extends Localized {
  /** The graph node it stands for */
  node: string;
}

interface EdgeDef {
  a: string;
  b: string;
  adjust: number;
  note?: RoadNote;
  en?: string;
  bn?: string;
}

export interface RouteEdge {
  a: string;
  b: string;
  km: number;
  aqi: number;
  note?: RoadNote;
  name?: Localized;
}

export interface RouteOption {
  /** Nodes joined by ">" */
  id: string;
  /** English place names, start to end */
  nodes: string[];
  /** 1 decimal */
  km: number;
  /** Whole minutes, wait included */
  minutes: number;
  /** Length-weighted average AQI along the way at the chosen hour */
  avgAqi: number;
  /** avgAqi × minutes × the mode's breathing (activity) factor; only to compare routes */
  exposure: number;
  lenses: Lens[];
  passesReport: boolean;
  usesLakeOrGreen: boolean;
  edges: RouteEdge[];
  /** The first open report near the way, if any */
  report?: { id: string; category: string; near: string };
}

export const MODES = data.modes as Mode[];
export const LANDMARKS = data.landmarks as Landmark[];
const EDGES = data.edges as EdgeDef[];

export const modeById = (id: ModeId): Mode => MODES.find((m) => m.id === id) ?? MODES[0];

/** Every area on the network, in the order it first appears */
export const NODES: string[] = [...new Set(EDGES.flatMap((e) => [e.a, e.b]))];

const place = (name: string) => {
  const p = placeByName(name);
  if (!p) throw new Error(`routes.json: unknown place ${name}`);
  return p;
};
const AT: Record<string, [number, number]> = Object.fromEntries(NODES.map((n) => [n, place(n).at]));
const AQI: Record<string, number> = Object.fromEntries(NODES.map((n) => [n, place(n).aqi]));

// Each road's shape along real streets and its street length (data/route-roads.json, traced once
// from OpenStreetMap; owner, 5 Dec 2026: "the routes will follow the main roads, lanes").
type LatLng = [number, number];
const ROADS = roadsData.roads as unknown as Record<string, { km: number; path: LatLng[] }>;
const POINTS = roadsData.points as unknown as Record<string, LatLng>;
const roadOf = (a: string, b: string) => ROADS[`${a}|${b}`] ?? ROADS[`${b}|${a}`];

/** Where an area meets its road on the map: the start, end and dots sit here */
export const nodeAt = (node: string): LatLng => POINTS[node];

/** The road between two neighbouring areas along the streets, from a to b */
export function roadPath(a: string, b: string): LatLng[] {
  return ROADS[`${a}|${b}`]?.path ?? [...(ROADS[`${b}|${a}`]?.path ?? [])].reverse();
}

/** Metres between two points (flat-earth, fine within a city) */
function metres(a: LatLng, b: LatLng): number {
  const k = Math.cos((a[0] * Math.PI) / 180);
  return Math.hypot((a[0] - b[0]) * 110540, (a[1] - b[1]) * 111320 * k);
}

/** How far p is from the segment a–b in metres, and where along it (0–1) */
function toSegment(p: LatLng, a: LatLng, b: LatLng): { d: number; t: number } {
  const k = Math.cos((p[0] * Math.PI) / 180);
  const xy = (q: LatLng) => [q[1] * 111320 * k, q[0] * 110540];
  const [px, py] = xy(p);
  const [ax, ay] = xy(a);
  const [bx, by] = xy(b);
  const dx = bx - ax;
  const dy = by - ay;
  const len2 = dx * dx + dy * dy;
  const t = len2 ? Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / len2)) : 0;
  return { d: Math.hypot(px - (ax + t * dx), py - (ay + t * dy)), t };
}

/** Within this, the next road is running back along the last one */
const SPUR_M = 20;

/**
 * Two roads joined at their shared area. When an area's point is down a side street, the next road
 * goes back the way the last one came; that out-and-back stretch is cut, so the line turns where
 * the roads part.
 */
function joinRoads(p: LatLng[], q: LatLng[]): LatLng[] {
  // Metres from each of p's points to its end, so only its last stretch is searched
  const back: number[] = new Array(p.length).fill(0);
  for (let i = p.length - 2; i >= 0; i--) back[i] = back[i + 1] + metres(p[i], p[i + 1]);
  const near = (pt: LatLng, reach: number) => {
    let best = { i: -1, d: Infinity };
    for (let i = p.length - 2; i >= 0 && back[i + 1] <= reach; i--) {
      const { d } = toSegment(pt, p[i], p[i + 1]);
      if (d < best.d) best = { i, d };
    }
    return best;
  };
  let j = 0;
  let along = 0;
  while (j + 1 < q.length) {
    const next = along + metres(q[j], q[j + 1]);
    if (near(q[j + 1], next + SPUR_M).d > SPUR_M) break;
    j++;
    along = next;
  }
  const { i } = j ? near(q[j], along + SPUR_M) : { i: -1 };
  if (i < 0) return [...p, ...q.slice(1)];
  // The cut can land on the corner both roads share; keep it once
  const head = p.slice(0, i + 1);
  const tail = q.slice(j);
  return metres(head[head.length - 1], tail[0]) < 0.5 ? [...head, ...tail.slice(1)] : [...head, ...tail];
}

/** A whole route along the streets */
export function routePath(nodes: string[]): LatLng[] {
  let path = roadPath(nodes[0], nodes[1]);
  for (let k = 2; k < nodes.length; k++) path = joinRoads(path, roadPath(nodes[k - 1], nodes[k]));
  return path;
}

/** The point on a path closest to pt: where an area's dot sits on the drawn route */
export function onPath(path: LatLng[], pt: LatLng): LatLng {
  let best = { d: Infinity, at: path[0] };
  for (let i = 0; i < path.length - 1; i++) {
    const [a, b] = [path[i], path[i + 1]];
    const { d, t } = toSegment(pt, a, b);
    if (d < best.d) best = { d, at: [a[0] + t * (b[0] - a[0]), a[1] + t * (b[1] - a[1])] };
  }
  return best.at;
}

/** A picker value (an area or a landmark's English name) → the area on the network, or null */
export function nodeOf(value: string | null | undefined): string | null {
  if (!value) return null;
  const lm = LANDMARKS.find((l) => l.en.toLowerCase() === value.trim().toLowerCase());
  if (lm) return lm.node;
  const p = placeByName(value);
  return p && NODES.includes(p.name) ? p.name : null;
}

/** "Dhaka University" or "Shahbagh" in the reader's language */
export function pointName(value: string, lang: "en" | "bn"): string {
  const lm = LANDMARKS.find((l) => l.en === value);
  return lm ? lm[lang] : placeName(value, lang);
}

// ---------- Air on the network ----------

/** The hotspot penalty a node adds to each road touching it: half the penalty within radiusKm of a hotspot */
export function hotspotPenalty(node: string, penalty = data.hotspot.penalty): number {
  return mapData.hotspots.some((h) => kmBetween(AT[node], h.position as [number, number]) <= data.hotspot.radiusKm) ? penalty / 2 : 0;
}

const HOURS = forecast.hourly.points;
const NOW = forecast.hourly.nowIndex;
export const LEAVE_HOURS = 12;

/** The clock label of leave hour h (0 = now): "9 AM" */
export const leaveLabel = (h: number) => HOURS[NOW + h].hour;
/** The same as 0–23, for Bangla words */
export function leaveHour24(h: number): number {
  const [n, ap] = leaveLabel(h).split(" ");
  return (Number(n) % 12) + (ap === "PM" ? 12 : 0);
}
/** How the city's air at hour h compares with now */
export const hourRatio = (h: number) => HOURS[NOW + h].aqi / HOURS[NOW].aqi;
/** An area's AQI at leave hour h */
export const nodeAqi = (node: string, h = 0) => Math.round(AQI[node] * hourRatio(h));

export function edgeAqi(e: { a: string; b: string; adjust: number }, h = 0, penalty = data.hotspot.penalty): number {
  return Math.round(((AQI[e.a] + AQI[e.b]) / 2 + e.adjust + hotspotPenalty(e.a, penalty) + hotspotPenalty(e.b, penalty)) * hourRatio(h));
}

/** The street length of a road */
const edgeKm = (e: EdgeDef) => roadOf(e.a, e.b).km;

/** Every road at hour h, for the map */
export function networkAt(h = 0, penalty = data.hotspot.penalty): RouteEdge[] {
  return EDGES.map((e) => ({ a: e.a, b: e.b, km: edgeKm(e), aqi: edgeAqi(e, h, penalty), note: e.note, name: e.en && e.bn ? { en: e.en, bn: e.bn } : undefined }));
}

const ADJ: Record<string, { to: string; edge: EdgeDef; km: number }[]> = {};
for (const e of EDGES) {
  const km = edgeKm(e);
  (ADJ[e.a] ??= []).push({ to: e.b, edge: e, km });
  (ADJ[e.b] ??= []).push({ to: e.a, edge: e, km });
}

/** Nodes you can reach from a start (for the "the network is connected" check) */
export function reachable(from: string): Set<string> {
  const seen = new Set([from]);
  const queue = [from];
  while (queue.length) {
    for (const n of ADJ[queue.shift()!] ?? []) {
      if (seen.has(n.to)) continue;
      seen.add(n.to);
      queue.push(n.to);
    }
  }
  return seen;
}

/** The shortest road distance (Dijkstra on km) */
function shortestKm(from: string, to: string): number {
  const dist: Record<string, number> = Object.fromEntries(NODES.map((n) => [n, Infinity]));
  dist[from] = 0;
  const open = new Set(NODES);
  while (open.size) {
    let u: string | null = null;
    for (const n of open) if (u === null || dist[n] < dist[u]) u = n;
    if (u === null || dist[u] === Infinity) break;
    if (u === to) break;
    open.delete(u);
    for (const { to: v, km } of ADJ[u] ?? []) if (dist[u] + km < dist[v]) dist[v] = dist[u] + km;
  }
  return dist[to];
}

/** Simple paths within maxDetour × the shortest distance and maxEdges roads */
function candidatePaths(from: string, to: string): string[][] {
  const limit = shortestKm(from, to) * data.maxDetour;
  if (!Number.isFinite(limit)) return [];
  const out: string[][] = [];
  const path = [from];
  const walk = (node: string, km: number) => {
    if (km > limit + 1e-9 || path.length - 1 > data.maxEdges) return;
    if (node === to) {
      out.push([...path]);
      return;
    }
    for (const n of ADJ[node] ?? []) {
      if (path.includes(n.to)) continue;
      path.push(n.to);
      walk(n.to, km + n.km);
      path.pop();
    }
  };
  walk(from, 0);
  return out;
}

const ACTIVITY = rules.activity as Record<ActivityId, { factor: number }>;
const OPEN_REPORTS = mapData.reports.filter((r) => r.status !== "Resolved");

/** The first open report within reportNearKm of a node on the way; `hidden` are reports the admin took down */
export function nearReport(nodes: string[], hidden: string[] = []): RouteOption["report"] {
  for (const node of nodes) {
    const r = OPEN_REPORTS.find((x) => !hidden.includes(x.id) && kmBetween(AT[node], x.position as [number, number]) <= data.reportNearKm);
    if (r) return { id: r.id, category: r.category, near: node };
  }
  return undefined;
}

function evaluatePath(nodes: string[], mode: Mode, h: number, penalty: number, hidden: string[]): RouteOption {
  const edges: RouteEdge[] = [];
  for (let i = 0; i < nodes.length - 1; i++) {
    const link = ADJ[nodes[i]].find((x) => x.to === nodes[i + 1])!;
    const e = link.edge;
    edges.push({ a: nodes[i], b: nodes[i + 1], km: link.km, aqi: edgeAqi(e, h, penalty), note: e.note, name: e.en && e.bn ? { en: e.en, bn: e.bn } : undefined });
  }
  const km = edges.reduce((s, e) => s + e.km, 0);
  const minutes = Math.round((km / mode.kmh) * 60) + mode.waitMin;
  const avgAqi = Math.round(edges.reduce((s, e) => s + e.km * e.aqi, 0) / km);
  const report = nearReport(nodes, hidden);
  return {
    id: nodes.join(">"),
    nodes,
    km: Math.round(km * 10) / 10,
    minutes,
    avgAqi,
    exposure: avgAqi * minutes * ACTIVITY[mode.activity].factor,
    lenses: [],
    passesReport: !!report,
    usesLakeOrGreen: edges.some((e) => e.note),
    edges,
    report,
  };
}

/**
 * The 2 or 3 route cards for a trip (spec §4.3): Recommended (lowest exposure, ties fewer minutes),
 * Fastest and Lowest air on the way when they are other paths, and "Another way" when that leaves
 * fewer than two. A path keeps every lens it wins. Recommended first, then by exposure.
 */
export function routeOptions(from: string, to: string, modeId: ModeId, h = 0, penalty: number = data.hotspot.penalty, hidden: string[] = []): RouteOption[] {
  if (from === to || !ADJ[from] || !ADJ[to]) return [];
  const mode = modeById(modeId);
  const all = candidatePaths(from, to).map((p) => evaluatePath(p, mode, h, penalty, hidden));
  if (!all.length) return [];
  const byExposure = [...all].sort((a, b) => a.exposure - b.exposure || a.minutes - b.minutes);
  const fastest = [...all].sort((a, b) => a.minutes - b.minutes || a.exposure - b.exposure)[0];
  const lowest = [...all].sort((a, b) => a.avgAqi - b.avgAqi || a.exposure - b.exposure)[0];
  const cards = new Map<string, RouteOption>();
  const give = (o: RouteOption, lens: Lens) => {
    if (!cards.has(o.id)) cards.set(o.id, { ...o, lenses: [] });
    cards.get(o.id)!.lenses.push(lens);
  };
  give(byExposure[0], "recommended");
  give(fastest, "fastest");
  give(lowest, "lowestAir");
  if (cards.size < 2) {
    const next = byExposure.find((o) => !cards.has(o.id));
    if (next) give(next, "another");
  }
  const [first, ...rest] = [...cards.values()];
  return [first, ...rest.sort((a, b) => a.exposure - b.exposure)].slice(0, 3);
}

// ---------- The person's own level ----------

export interface TripContext {
  profile: HealthProfile;
  checkIn?: CheckIn | null;
  overrides?: MeterInput["overrides"];
}

/** The person's level and score for a trip, from the same engine as Home */
export function tripMeter(aqi: number, mode: Mode, protection: ProtectionId, ctx: TripContext): MeterResult {
  return evaluateMeter({
    aqi,
    profile: ctx.profile,
    checkIn: ctx.checkIn ?? null,
    activity: mode.activity,
    protection: mode.protection ?? protection,
    overrides: ctx.overrides,
  });
}

export interface LeaveTime {
  h: number;
  /** "2 PM" */
  label: string;
  /** The recommended route at that hour */
  route: RouteOption;
  meter: MeterResult;
}

/** The next 12 hours: the recommended route's air and the person's level if they leave then (spec §4.5) */
export function leaveTimes(from: string, to: string, modeId: ModeId, protection: ProtectionId, ctx: TripContext): LeaveTime[] {
  const mode = modeById(modeId);
  const out: LeaveTime[] = [];
  for (let h = 0; h < LEAVE_HOURS; h++) {
    const route = routeOptions(from, to, modeId, h)[0];
    if (!route) return [];
    out.push({ h, label: leaveLabel(h), route, meter: tripMeter(route.avgAqi, mode, protection, ctx) });
  }
  return out;
}

/** The hour with the lowest score; on a tie the cleaner air, then the earliest */
export const bestLeave = (times: LeaveTime[]): LeaveTime | undefined =>
  times.reduce<LeaveTime | undefined>((best, t) => {
    if (!best) return t;
    const d = t.meter.score - best.meter.score || t.meter.effectiveAqi - best.meter.effectiveAqi;
    return d < 0 ? t : best;
  }, undefined);

// ---------- Tips ----------

type TipKind = "safety" | "protection" | "medicine" | "timing" | "comfort";
const KIND_ORDER: TipKind[] = ["safety", "protection", "medicine", "timing", "comfort"];
interface TipDef extends Localized {
  kind: TipKind;
  source: string;
  n95?: boolean;
  action?: "reminder";
}
const TIPS = data.tips as Record<string, TipDef>;
const SOURCES: Record<string, Localized> = { ...(sr.sources as Record<string, Localized>), ...data.sources };
const WORDS = { en: en.health.today.words, bn: bn.health.today.words } as Record<"en" | "bn", Record<LevelId, string>>;
const rank = (id: LevelId) => LEVELS.findIndex((l) => l.id === id);

export interface TripTip {
  key: string;
  kind: TipKind;
  text: Localized;
  source: Localized;
  n95: boolean;
  action?: "reminder";
}

/** The fixed note that goes with any N95 advice */
export const N95_CAUTION = sr.n95Caution as Localized;

/**
 * Up to 4 plain-words tips for this trip (spec §4.6), safety first, then protection, medicine,
 * timing and comfort. Never a medicine because of the air: only "keep your reliever with you",
 * and only if one is recorded. Children get no N95 advice. Urgent help: no tips at all.
 */
export function tripTips({ option, mode, protection, meter, profile, best, chosen }: {
  option: RouteOption;
  mode: Mode;
  protection: ProtectionId;
  meter: MeterResult;
  profile: HealthProfile;
  best?: LeaveTime;
  chosen?: LeaveTime;
}): TripTip[] {
  if (meter.urgent) return [];
  const out: TripTip[] = [];
  const add = (key: string, enP: Record<string, string | number> = {}, bnP: Record<string, string | number> = {}) => {
    const d = TIPS[key];
    out.push({ key, kind: d.kind, text: fill(d, enP, bnP), source: SOURCES[d.source], n95: !!d.n95, action: d.action });
  };
  const level = meter.level.id;
  const risky = rank(level) >= rank("high");
  const child = isChild(profile);

  if (meter.health.status === "flare") add("flarePostpone");
  if (level === "severe" || level === "emergency") add("postpone", { level: WORDS.en[level].toLowerCase() }, { level: WORDS.bn[level] });
  if (option.report) {
    const { category, near } = option.report;
    add("report", { category, area: near }, { category: DATA_BN[category] ?? category, area: placeName(near, "bn") });
  }
  if (mode.maskChoice && risky && protection !== "n95") add(child ? "childShort" : "mask");
  if (mode.maskChoice && protection === "n95" && !child) add("maskSeal");
  if (hasReliever(profile)) add("reliever");
  if (best && chosen && best.h !== chosen.h) {
    const lower = rank(best.meter.level.id) < rank(chosen.meter.level.id) || chosen.meter.score - best.meter.score >= 10;
    if (lower) {
      const b = best.meter.level.id;
      const c = chosen.meter.level.id;
      add("leaveLater", { time: best.label, level: WORDS.en[b].toLowerCase(), levelNow: WORDS.en[c].toLowerCase() }, { time: hourLabel(leaveHour24(best.h), "bn"), level: WORDS.bn[b], levelNow: WORDS.bn[c] });
    }
  }
  if (mode.id === "rickshaw" || mode.id === "cng") add("openVehicle");
  if (mode.id === "bus") add("bus");
  if (mode.id === "car") add("car");
  if (mode.id === "walk") add("walkPace");
  const road = option.edges.find((e) => e.note && e.name);
  if (road?.name) add("lake", { roadName: road.name.en }, { roadName: road.name.bn });

  return out
    .map((t, i) => ({ t, i }))
    .sort((x, y) => KIND_ORDER.indexOf(x.t.kind) - KIND_ORDER.indexOf(y.t.kind) || x.i - y.i)
    .map(({ t }) => t)
    .slice(0, data.maxTips);
}
