// Places across Bangladesh (owner, 4 Dec 2026: "use all locations in Bangladesh rather than just a
// few areas in Dhaka. Apply these for all users"): 8 divisions, 64 districts and the main city
// areas, from data/bd-locations.json. A place is saved by its English name, like the areas before
// it ("Mohammadpur"), so the older sample data keeps working.
import data from "@/data/bd-locations.json";

export type Lang = "en" | "bn";

export interface Place {
  /** English name: the saved value */
  name: string;
  bn: string;
  kind: "area" | "district";
  district: string;
  division: string;
  /** A neighbourhood of the district's city (Mohammadpur), not an upazila beside it (Savar) */
  city: boolean;
  /** Sample AQI for today */
  aqi: number;
  at: [number, number];
}

const DIVISION = Object.fromEntries(data.divisions.map((d) => [d.id, d]));
const DISTRICT = Object.fromEntries(data.districts.map((d) => [d.en, d]));

export const PLACES: Place[] = [
  ...data.areas.map((a) => ({ name: a.en, bn: a.bn, kind: "area" as const, district: a.district, division: DISTRICT[a.district].division, city: a.city, aqi: a.aqi, at: a.at as [number, number] })),
  ...data.districts.map((d) => ({ name: d.en, bn: d.bn, kind: "district" as const, district: d.en, division: d.division, city: false, aqi: d.aqi, at: d.at as [number, number] })),
];

const BY_NAME = new Map(PLACES.map((p) => [p.name.toLowerCase(), p]));

export function placeByName(name?: string | null): Place | undefined {
  return name ? BY_NAME.get(name.trim().toLowerCase()) : undefined;
}

/** The place's name in the reader's language; unknown names come back as they are. */
export function placeName(name: string, lang: Lang): string {
  const p = placeByName(name);
  return p ? (lang === "bn" ? p.bn : p.name) : name;
}

/** One level up: "Dhaka city", "Dhaka district" or "Sylhet division". */
export function placeContext(p: Place, lang: Lang): string {
  if (p.kind === "district") {
    const d = DIVISION[p.division];
    return lang === "bn" ? `${d.bn} বিভাগ` : `${d.en} division`;
  }
  const d = DISTRICT[p.district];
  if (p.city) return lang === "bn" ? `${d.bn} শহর` : `${d.en} city`;
  return lang === "bn" ? `${d.bn} জেলা` : `${d.en} district`;
}

/** "Mohammadpur, Dhaka city" */
export function placeLabel(name: string, lang: Lang): string {
  const p = placeByName(name);
  return p ? `${lang === "bn" ? p.bn : p.name}, ${placeContext(p, lang)}` : name;
}

/** Today's sample AQI for a saved place, or the fallback when the place is unknown. */
export function aqiForPlace(name: string | null | undefined, fallback: number): number {
  return placeByName(name)?.aqi ?? fallback;
}

const fold = (s: string) => s.toLowerCase().normalize("NFKD").replace(/[̀-ͯ'’.]/g, "").trim();

/** Shown before anything is typed: Dhaka's busiest areas, then each division's main district. */
export const POPULAR = ["Mohammadpur", "Mirpur", "Dhanmondi", "Uttara", "Gulshan", "Chattogram", "Sylhet", "Rajshahi", "Khulna", "Barishal", "Rangpur", "Mymensingh"];

/**
 * Places matching what was typed, best first: names that start with it, then names with a word
 * that starts with it, then names that contain it, then places inside a matching district or
 * division ("Sylhet" also finds Zindabazar). English or Bangla.
 */
export function searchPlaces(query: string, limit = 8, exclude: string[] = []): Place[] {
  const q = fold(query);
  const skip = new Set(exclude.map((e) => e.toLowerCase()));
  const pool = PLACES.filter((p) => !skip.has(p.name.toLowerCase()));
  if (!q) return POPULAR.flatMap((n) => pool.filter((p) => p.name === n)).slice(0, limit);
  const rank = (p: Place) => {
    const names = [fold(p.name), p.bn];
    if (names.some((n) => n.startsWith(q))) return 0;
    if (names.some((n) => n.split(/[\s-]+/).some((w) => w.startsWith(q)))) return 1;
    if (names.some((n) => n.includes(q))) return 2;
    const d = DISTRICT[p.district];
    const v = DIVISION[p.division];
    if ([fold(d.en), d.bn, fold(v.en), v.bn].some((n) => n.startsWith(q))) return 3;
    return -1;
  };
  return pool
    .map((p, i) => ({ p, r: rank(p), i }))
    .filter((x) => x.r >= 0)
    .sort((a, b) => a.r - b.r || a.i - b.i)
    .slice(0, limit)
    .map((x) => x.p);
}

/** Straight-line distance in km. */
export function kmBetween(a: [number, number], b: [number, number]): number {
  const R = 6371;
  const rad = (d: number) => (d * Math.PI) / 180;
  const dLat = rad(b[0] - a[0]);
  const dLng = rad(b[1] - a[1]);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a[0])) * Math.cos(rad(b[0])) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}
