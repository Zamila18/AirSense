// Community events posted by social-service organizations (owner, 3 Dec 2026: encouragement only).
// The app tells people about events and lets them bookmark ("Interested"), add to a calendar and
// share. It does not run events, keep a list of who joins, or give points. Pure front-end logic.
import data from "@/data/events.json";
import templates from "@/data/notification-templates.json";
import config from "@/data/app-config.json";
import { fill } from "@/lib/bn";
import type { Localized } from "@/lib/profile";

export type EventType = keyof typeof data.types;
export type EventStatus = "upcoming" | "happening" | "past" | "postponed" | "cancelled";

export interface OrgEvent {
  id: string;
  type: EventType;
  org: string;
  title: Localized;
  area: string;
  place: Localized;
  position: [number, number];
  date: string;
  start: string;
  end: string;
  hotspot?: string;
  report?: string;
  description: Localized;
  bring: Localized[];
  forecast: { aqi: number; temp: number };
  interested: number;
  /** Helpers the organizer hopes for */
  goal?: number;
  /** The organizer's posts on the event page, newest first (pinned ones on top) */
  updates?: EventUpdate[];
  status?: "postponed" | "cancelled";
  statusReason?: Localized;
  /** A cover photo: the event's own (/events/…) or one the host uploaded (a data URL). The drawn cover shows otherwise */
  cover?: string;
}

export interface EventUpdate {
  ago: Localized;
  text: Localized;
  /** Set on the host's own posts, which it can pin or delete */
  id?: string;
  photo?: string;
  pinned?: boolean;
}

/** A post the host wrote on its event in this browser */
export interface EventPost {
  id: string;
  text: string;
  photo?: string;
  pinned?: boolean;
}

export const SAMPLE_EVENTS = data.events as unknown as OrgEvent[];
export const EVENT_TYPES = data.types as Record<EventType, Localized>;
/** One line on why each kind of event helps the air */
export const EVENT_WHY = Object.fromEntries(Object.entries(data.types).map(([k, v]) => [k, v.why])) as Record<EventType, Localized>;
export const SAFETY_TIPS = data.safetyTips as Localized[];
export const AREA_POS = data.areas as unknown as Record<string, [number, number]>;
export const EVENT_ORGS = data.orgs as Record<string, Localized & { username: string; kind: Localized; verified: boolean; contact: string; pastEvents: number; helpers: number; about: Localized }>;
export const DEMO_NOW = config.demoNow;

/** Worked out from the clock, not managed: before the start Upcoming, during Happening now, after hidden. */
export function eventStatus(ev: Pick<OrgEvent, "date" | "start" | "end" | "status">, now = DEMO_NOW): EventStatus {
  if (ev.status) return ev.status;
  const start = `${ev.date}T${ev.start}`;
  const end = `${ev.date}T${ev.end}`;
  if (now < start) return "upcoming";
  if (now < end) return "happening";
  return "past";
}

/** Great-circle distance in km */
export function distanceKm(a: [number, number], b: [number, number]) {
  const R = 6371;
  const rad = (d: number) => (d * Math.PI) / 180;
  const dLat = rad(b[0] - a[0]);
  const dLon = rad(b[1] - a[1]);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a[0])) * Math.cos(rad(b[0])) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

export interface ListOptions {
  now?: string;
  home: [number, number];
  radiusKm?: number;
  type?: EventType | "all";
  tab?: "happening" | "upcoming";
}

export interface ListedEvent {
  ev: OrgEvent;
  status: EventStatus;
  km: number;
}

/** Events within the radius, past ones hidden. "Upcoming" also lists postponed and cancelled ones, with their reason. */
export function listEvents(events: OrgEvent[], o: ListOptions): ListedEvent[] {
  const radius = o.radiusKm ?? config.events.defaultRadiusKm;
  return events
    .map((ev) => ({ ev, status: eventStatus(ev, o.now), km: distanceKm(o.home, ev.position) }))
    .filter((x) => x.status !== "past" && x.km <= radius)
    .filter((x) => !o.type || o.type === "all" || x.ev.type === o.type)
    .filter((x) => !o.tab || (o.tab === "happening" ? x.status === "happening" : x.status !== "happening"))
    .sort((a, b) => `${a.ev.date}${a.ev.start}`.localeCompare(`${b.ev.date}${b.ev.start}`) || a.km - b.km);
}

/** Home's "Near you" card: the nearest event happening now, else the next upcoming one (not postponed or cancelled). */
export function nearestEvent(events: OrgEvent[], o: ListOptions): ListedEvent | null {
  const all = listEvents(events, { ...o, tab: undefined, type: "all" });
  const now = all.filter((x) => x.status === "happening").sort((a, b) => a.km - b.km);
  return now[0] ?? all.find((x) => x.status === "upcoming") ?? null;
}

/** The organizer's gentle tip when the air or heat may be poor. Information only: it never blocks posting. */
export const needsAirTip = (f: { aqi: number; temp: number }) => f.aqi >= 151 || f.temp >= 38;

/** Pre-written invite text. Never holds the person's health, profile or home location. */
export function shareText(ev: OrgEvent, day: Localized, time: Localized) {
  const org = EVENT_ORGS[ev.org];
  const type = EVENT_TYPES[ev.type];
  return fill(
    templates.eventInvite,
    { type: type.en.toLowerCase(), place: ev.place.en, day: day.en, time: time.en, org: org.en },
    { type: type.bn, place: ev.place.bn, day: day.bn, time: time.bn, org: org.bn },
  );
}

/** Plain share links: they open a page, they are not API calls. */
export function shareLinks(url: string, text: string) {
  const u = encodeURIComponent(url);
  const t = encodeURIComponent(text);
  return {
    facebook: `https://www.facebook.com/sharer/sharer.php?u=${u}`,
    whatsapp: `https://wa.me/?text=${encodeURIComponent(`${text} ${url}`)}`,
    messenger: `fb-messenger://share?link=${u}`,
    x: `https://twitter.com/intent/tweet?text=${t}&url=${u}`,
  };
}

/** A calendar file made in the browser. Times are Dhaka time (UTC+6). */
export function icsFor(ev: OrgEvent, url: string) {
  const stamp = (date: string, hhmm: string) => {
    const d = new Date(`${date}T${hhmm}:00+06:00`);
    return d.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
  };
  const esc = (s: string) => s.replace(/[\\;,]/g, (c) => `\\${c}`).replace(/\n/g, "\\n");
  return [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//AirSense//Community events//EN",
    "BEGIN:VEVENT",
    `UID:${ev.id}@airsense.local`,
    `DTSTAMP:${stamp(ev.date, ev.start)}`,
    `DTSTART:${stamp(ev.date, ev.start)}`,
    `DTEND:${stamp(ev.date, ev.end)}`,
    `SUMMARY:${esc(ev.title.en)}`,
    `LOCATION:${esc(ev.place.en)}`,
    `DESCRIPTION:${esc(`${ev.description.en} ${url}`)}`,
    "END:VEVENT",
    "END:VCALENDAR",
  ].join("\r\n");
}

export interface EventNoticeInput {
  /** A managed child profile (under the child age limit) */
  isChild: boolean;
  optedIn: boolean;
  /** Event notices this person already got this week, from any organization */
  sentThisWeek: number;
  alreadyForThisEvent: boolean;
  km: number;
}

/** "New event near you": adults who kept Event updates on, within the radius, one per event, at most 2 a week. Never to a child. */
export function eventNoticeAllowed(i: EventNoticeInput) {
  return !i.isChild && i.optedIn && !i.alreadyForThisEvent && i.sentThisWeek < config.events.maxPromosPerWeek && i.km <= config.events.defaultRadiusKm;
}
