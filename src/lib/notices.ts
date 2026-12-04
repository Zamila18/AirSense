// Messages from institutions to parents and workers, and the delivery rules: one message per
// (recipient, type, activity, date), at most 3 non-urgent institution messages a day (extras go
// into one digest), and quiet hours that only urgent messages skip. Round 1 shows them in an
// in-app "Sent (simulation)" list; no SMS, push or email is sent.
import templates from "@/data/notification-templates.json";
import config from "@/data/app-config.json";
import { fill, hourLabel, bnDigits, type Params } from "@/lib/bn";
import { aqiBandName, type Decision } from "@/lib/activityDecision";
import type { Localized } from "@/lib/profile";

/** "10:00" → "10:00 AM" / "সকাল ১০টা"; "10:20" → "10:20 AM" / "সকাল ১০:২০" */
export function formatTime(hhmm: string, lang: "en" | "bn") {
  const [h, m] = hhmm.split(":").map(Number);
  if (lang === "en") {
    const h12 = h % 12 === 0 ? 12 : h % 12;
    return `${h12}:${String(m).padStart(2, "0")} ${h < 12 ? "AM" : "PM"}`;
  }
  if (!m) return hourLabel(h, "bn");
  const label = hourLabel(h, "bn").replace(/টা$/, "");
  return `${label}:${bnDigits(String(m).padStart(2, "0"))}`;
}

/** 1250 → "1,250" / "১,২৫০" */
export function formatNumber(n: number, lang: "en" | "bn") {
  const s = n.toLocaleString("en-US");
  return lang === "bn" ? bnDigits(s) : s;
}

export const localTime = (hhmm: string): Localized => ({ en: formatTime(hhmm, "en"), bn: formatTime(hhmm, "bn") });

export interface MessageInput {
  decision: Decision;
  group: Localized;
  activity: Localized;
  /** Start time "10:00" */
  time: string;
  aqi: number;
  place?: Localized;
  teacher: Localized;
  school: Localized;
  /** The activity's day in words ("today" / "আজ", or a date) and as a phrase after the activity ("today" / "on Sun 6 Dec"; Bangla "আজকের" / "…-এর") */
  day?: Localized;
  onDay?: Localized;
  /** For reschedule: the new slot, in words */
  newSlot?: Localized;
  newAqi?: number;
  tip?: Localized;
}

const lower = (l: Localized): Localized => ({ en: l.en.charAt(0).toLowerCase() + l.en.slice(1), bn: l.bn });
const upper = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

function params(i: MessageInput, reliever: Localized | null): [Params, Params] {
  const band = aqiBandName(i.aqi);
  const t = localTime(i.time);
  const en: Params = { group: i.group.en, activity: lower(i.activity).en, Activity: upper(i.activity.en), onDay: i.onDay?.en ?? "today", time: t.en, aqi: i.aqi, band: band.en.toLowerCase(), teacher: i.teacher.en, school: i.school.en, place: i.place?.en ?? "", day: i.day?.en ?? "today", newSlot: i.newSlot?.en ?? "", newAqi: i.newAqi ?? "", tip: i.tip?.en ?? "", reliever: reliever?.en ?? "" };
  const bn: Params = { group: i.group.bn, activity: i.activity.bn, Activity: i.activity.bn, onDay: i.onDay?.bn ?? "আজকের", time: t.bn, band: band.bn, teacher: i.teacher.bn, school: i.school.bn, place: i.place?.bn ?? "", day: i.day?.bn ?? "আজ", newSlot: i.newSlot?.bn ?? "", tip: i.tip?.bn ?? "", reliever: reliever?.bn ?? "" };
  return [en, bn];
}

/**
 * The class-wide parent message for a confirmed decision. Everyone gets the same generic reliever
 * line ("If your child has a prescribed reliever…"), so it never reveals which child has a condition.
 * Nothing is sent for "Go ahead".
 */
export function parentMessage(i: MessageInput): Localized | null {
  if (i.decision === "continue") return null;
  const t = templates.parent[i.decision];
  return fill(t, ...params(i, templates.parent.reliever));
}

/** The notice to a team's workers. Nothing is sent for "Go ahead". */
export function workerMessage(i: MessageInput): Localized | null {
  if (i.decision === "continue") return null;
  return fill(templates.worker[i.decision], ...params(i, null));
}

// ---- Delivery rules ----

export type NoticeType =
  | "activity_changed"
  | "prepare_tomorrow"
  | "health_update"
  | "urgent_member"
  | "unwell_alert"
  | "decision_needed"
  | "slot_worse"
  | "institution_notice";

export interface QueuedNotice {
  recipient: string;
  type: NoticeType;
  /** The activity or child the notice is about */
  entity: string;
  date: string;
  urgent?: boolean;
}

/** Dedupe by (recipient, type, entity, date); then each recipient gets at most `dailyCap` non-urgent messages a day, the rest bundled into one digest. */
export function planDelivery(queue: QueuedNotice[], dailyCap = config.notices.dailyCap) {
  const seen = new Set<string>();
  const send: QueuedNotice[] = [];
  const digest: QueuedNotice[] = [];
  const count = new Map<string, number>();
  for (const n of queue) {
    const key = `${n.recipient}|${n.type}|${n.entity}|${n.date}`;
    if (seen.has(key)) continue;
    seen.add(key);
    if (n.urgent) {
      send.push(n);
      continue;
    }
    const day = `${n.recipient}|${n.date}`;
    const c = count.get(day) ?? 0;
    if (c < dailyCap) {
      send.push(n);
      count.set(day, c + 1);
    } else digest.push(n);
  }
  return { send, digest };
}

const inQuiet = (now: string, q: { from: string; to: string }) => (q.from <= q.to ? now >= q.from && now < q.to : now >= q.from || now < q.to);

/**
 * May this message go out now? Urgent messages always; an "I feel unwell" alert during the school
 * or work day; an activity change starting within 2 hours (owner, 4 Dec 2026); anything else waits
 * for the end of quiet hours.
 */
export function mayDeliverNow(n: { type: NoticeType; urgent?: boolean; startsInMinutes?: number; duringWorkDay?: boolean }, now: string, quiet: { from: string; to: string }) {
  if (n.urgent || n.type === "urgent_member") return true;
  if (!inQuiet(now, quiet)) return true;
  if (n.type === "unwell_alert" && n.duringWorkDay) return true;
  if (n.type === "activity_changed" && n.startsInMinutes != null && n.startsInMinutes <= config.notices.bypassQuietWithinMinutes) return true;
  return false;
}
