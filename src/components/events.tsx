"use client";

// Community events for citizens and parents (owner, 3 Dec 2026: encouragement only), laid out like
// a social events feed (owner, 4 Dec 2026): drawn covers with a date tile, who else is interested,
// the organizer's updates, and one-tap "Interested", invite and share. Joining is the person's own
// choice: "Interested" is the person's bookmark; other people see only a count, the host also sees
// who (owner, 5 Dec 2026), and events earn no points.
import { Fragment, Suspense, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { motion, useReducedMotion } from "motion/react";
import { ArrowLeft, ArrowRight, BadgeCheck, Bell, BellOff, CalendarDays, CalendarPlus, Check, ChevronDown, Clock, Copy, Droplets, Eye, Forward, Globe, Heart, Lightbulb, MapPin, Megaphone, Navigation, Pin, Send, Shield, ShieldAlert, Sprout, Star, Thermometer, Trash2, User, UserPlus, Users } from "lucide-react";
import { PageHeader, Pill, Btn, BtnLink, Notice, Chip, HAIRLINE, inputClass, btnClass, Stagger, StaggerItem } from "@/components/kit";
import { Panel, PanelTitle, useToast } from "@/components/dash";
import { LevelPill } from "@/components/DangerMeter";
import { UrgentCard } from "@/components/health";
import { ReasonList, tx } from "@/components/org";
import { CoverArt, COVER_PALETTE } from "@/components/event-art";
import { CoverEditor, HostActions, PostMenu, UpdateComposer } from "@/components/event-host";
import { useSocialOrg } from "@/components/social";
import { PersonChip, useSelfPerson } from "@/components/person-chip";
import { useDemo } from "@/lib/demo-store";
import { useI18n, useL, useNum, useTx } from "@/lib/i18n";
import { outdoorForEvent, staysIn } from "@/lib/outdoor";
import { useOutdoorPerson } from "@/lib/useOutdoor";
import { addDays } from "@/lib/activityDecision";
import { aqiCategory, aqiHex, AQI_BN } from "@/lib/levels";
import { AREA_POS, DEMO_NOW, EVENT_ORGS, EVENT_TYPES, EVENT_WHY, SAFETY_TIPS, SAMPLE_EVENTS, distanceKm, eventStatus, icsFor, listEvents, nearestEvent, shareLinks, shareText, type EventStatus, type EventType, type ListedEvent, type OrgEvent } from "@/lib/events";
import { dateLabel, timeRange } from "@/lib/institutions";
import { localTime } from "@/lib/notices";
import { PEOPLE, pickPeople, seedNumber, type Person } from "@/lib/people";
import { bnDigits } from "@/lib/bn";
import type { Localized } from "@/lib/profile";
import config from "@/data/app-config.json";
import reports from "@/data/reports.json";
import { accountPhoto, socialOrgAnswers } from "@/lib/account-setup";
import { cn } from "@/lib/utils";

export const TYPE_ICON: Record<EventType, React.ComponentType<{ className?: string }>> = {
  cleanup: Trash2,
  trees: Sprout,
  watering: Droplets,
  awareness: Megaphone,
  masks: Shield,
};

const TODAY = DEMO_NOW.slice(0, 10);

const JUST_NOW: Localized = { en: "Just now", bn: "এইমাত্র" };

/**
 * Sample events plus everything an organization did in this browser: events it posted or edited,
 * cover photos, its own posts (pinned ones first) and postponing or cancelling.
 */
export function useAllEvents(): OrgEvent[] {
  const { state } = useDemo();
  const { posted, eventChanges, eventEdits, eventCovers, eventPosts } = state.community;
  return useMemo(
    () =>
      [...SAMPLE_EVENTS, ...posted].map((base) => {
        const ev: OrgEvent = { ...base, ...eventEdits[base.id] };
        const mine = (eventPosts[ev.id] ?? []).map((p) => ({ id: p.id, ago: JUST_NOW, text: { en: p.text, bn: p.text }, photo: p.photo, pinned: p.pinned }));
        const updates = [...mine, ...(ev.updates ?? [])];
        updates.sort((a, b) => Number(Boolean(b.pinned)) - Number(Boolean(a.pinned)));
        const ch = eventChanges[ev.id];
        // A host's upload wins; "" means the host removed the photo, even one the event came with
        const cover = ev.id in eventCovers ? eventCovers[ev.id] || undefined : ev.cover;
        return { ...ev, updates, cover, ...(ch ? { status: ch.status, statusReason: { en: ch.reason, bn: ch.reason } } : {}) };
      }),
    [posted, eventChanges, eventEdits, eventCovers, eventPosts],
  );
}

/** Citizens and parents open an event under their own dashboard; the host opens its manage view. */
export const eventHref = (base: string, ev: OrgEvent) =>
  base === "/org" ? `/org/events/view?e=${ev.id}` : SAMPLE_EVENTS.some((s) => s.id === ev.id) ? `${base}/events/${ev.id}` : `${base}/events/new?e=${ev.id}`;

/** A photo instead of the drawn scene: the event's own, or one the host uploaded */
function CoverPhoto({ src, className }: { src: string; className?: string }) {
  // eslint-disable-next-line @next/next/no-img-element -- static export (no image optimizer), and uploads are data URLs
  return <img src={src} alt="" className={cn("absolute inset-0 size-full object-cover", className)} />;
}

const STATUS: Record<EventStatus, Localized> = {
  upcoming: { en: "Upcoming", bn: "আসন্ন" },
  happening: { en: "Happening now", bn: "চলমান" },
  past: { en: "Past", bn: "শেষ" },
  postponed: { en: "Postponed", bn: "স্থগিত" },
  cancelled: { en: "Cancelled", bn: "বাতিল" },
};

export function StatusPill({ status }: { status: EventStatus }) {
  const l = useL();
  return <Pill tone={status === "postponed" || status === "cancelled" ? "outline" : "default"}>{status === "happening" && <span aria-hidden className="size-1.5 animate-pulse rounded-full bg-foreground" />}{tx(l, STATUS[status])}</Pill>;
}

/** "Sat 5 Dec, 7:00 AM–9:00 AM", or "Today, …" */
export function whenOf(ev: OrgEvent): Localized {
  const day = ev.date === TODAY ? { en: "Today", bn: "আজ" } : dateLabel(ev.date, true);
  const t = timeRange(ev.start, ev.end);
  return { en: `${day.en}, ${t.en}`, bn: `${day.bn}, ${t.bn}` };
}

/** "Sat 5 Dec · 7:00 AM" for cards */
function shortWhen(ev: OrgEvent): Localized {
  const day = ev.date === TODAY ? { en: "Today", bn: "আজ" } : dateLabel(ev.date, true);
  const t = localTime(ev.start);
  return { en: `${day.en} · ${t.en}`, bn: `${day.bn} · ${t.bn}` };
}

/** "Sat 5 Dec at 7:00 AM" / "Today at 7:00 AM" on the lean cards (owner, 5 Dec 2026: like Facebook's event cards) */
export function cardWhen(ev: OrgEvent): Localized {
  const day = ev.date === TODAY ? { en: "Today", bn: "আজ" } : dateLabel(ev.date, true);
  const t = localTime(ev.start);
  return { en: `${day.en} at ${t.en}`, bn: `${day.bn}, ${t.bn}` };
}

/** "Saturday 5 December · 7:00 AM–9:00 AM" for the event page */
function fullWhen(ev: OrgEvent): Localized {
  const day = dateLabel(ev.date);
  const t = timeRange(ev.start, ev.end);
  return { en: `${day.en} · ${t.en}`, bn: `${day.bn} · ${t.bn}` };
}

/** "Starts in 6 h 30 min", "Tomorrow", "In 5 days", or "Happening now · until 10:00 AM", on the demo clock */
function countdown(ev: OrgEvent, status: EventStatus): Localized {
  if (status !== "upcoming") {
    if (status === "happening") {
      const end = localTime(ev.end);
      return { en: `Happening now · until ${end.en}`, bn: `চলছে · ${end.bn} পর্যন্ত` };
    }
    return STATUS[status];
  }
  const days = Math.round((Date.parse(`${ev.date}T00:00:00Z`) - Date.parse(`${TODAY}T00:00:00Z`)) / 864e5);
  if (days === 0) {
    const mins = Math.round((Date.parse(`${ev.date}T${ev.start}:00Z`) - Date.parse(`${DEMO_NOW}:00Z`)) / 6e4);
    const h = Math.floor(mins / 60);
    const m = mins % 60;
    return h ? { en: `Starts in ${h} h${m ? ` ${m} min` : ""}`, bn: `${bnDigits(h)} ঘণ্টা${m ? ` ${bnDigits(m)} মিনিট` : ""} পরে শুরু` } : { en: `Starts in ${m} min`, bn: `${bnDigits(m)} মিনিট পরে শুরু` };
  }
  if (days === 1) return { en: "Tomorrow", bn: "আগামীকাল" };
  return { en: `In ${days} days`, bn: `${bnDigits(days)} দিন পরে` };
}

/** The shared outdoor decision at the event's time (lib/outdoor); only for people with their own health profile. */
function useForYou(ev: OrgEvent, personal: boolean) {
  const person = useOutdoorPerson();
  return personal ? outdoorForEvent(person, ev) : null;
}

/** The pre-written invite: day and start time, never the person's health or home. */
function invite(ev: OrgEvent) {
  return shareText(ev, ev.date === TODAY ? { en: "today", bn: "আজ" } : dateLabel(ev.date), localTime(ev.start));
}

const MONTH_SHORT = {
  en: ["JAN", "FEB", "MAR", "APR", "MAY", "JUN", "JUL", "AUG", "SEP", "OCT", "NOV", "DEC"],
  bn: ["জানু", "ফেব্রু", "মার্চ", "এপ্রিল", "মে", "জুন", "জুলাই", "আগস্ট", "সেপ্টে", "অক্টো", "নভে", "ডিসে"],
};

/** A small calendar page: the month on an ink band, the day below */
export function DateTile({ date, size = "sm", className }: { date: string; size?: "sm" | "lg"; className?: string }) {
  const { lang } = useI18n();
  const num = useNum();
  const month = MONTH_SHORT[lang][Number(date.slice(5, 7)) - 1];
  const day = Number(date.slice(8, 10));
  return (
    <span className={cn("flex flex-col overflow-hidden bg-card text-center shadow-card", size === "sm" ? "w-11 rounded-xl" : "w-[4.5rem] rounded-2xl ring-4 ring-card", className)} aria-hidden>
      <span className={cn("bg-ink font-semibold tracking-wider text-white", size === "sm" ? "py-0.5 text-[9px]" : "py-1 text-[11px]")}>{month}</span>
      <span className={cn("font-semibold tracking-tight", size === "sm" ? "py-1 text-lg leading-none" : "py-2 text-[2rem] leading-none")}>{num(day)}</span>
    </span>
  );
}

const orgInitials = (id: string) =>
  EVENT_ORGS[id]?.en
    .replace(/\(.*\)/, "")
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0])
    .join("") ?? "?";

/** The organization's logo from its Profile (owner, 4 Dec 2026), or its initials */
export function OrgAvatar({ id, size = "sm" }: { id: string; size?: "xs" | "sm" | "lg" }) {
  const { state } = useDemo();
  const logo = accountPhoto(socialOrgAnswers(state, id));
  const sizing = cn(size === "xs" && "size-5 text-[8px]", size === "sm" && "size-9 text-xs", size === "lg" && "size-14 text-base");
  if (logo) {
    // A data URL from the organization's own device: next/image can't optimize it
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={logo} alt="" aria-hidden className={cn("shrink-0 rounded-full object-cover", sizing)} />;
  }
  return (
    <span aria-hidden className={cn("grid shrink-0 place-items-center rounded-full bg-ink font-semibold text-white", sizing)}>
      {orgInitials(id)}
    </span>
  );
}

export function OrgName({ id, className }: { id: string; className?: string }) {
  const l = useL();
  const org = EVENT_ORGS[id];
  if (!org) return null;
  return (
    <span className={cn("inline-flex min-w-0 items-center gap-1", className)}>
      <span className="truncate">{tx(l, org)}</span>
      {org.verified && <BadgeCheck aria-label={l("Verified organization", "যাচাই করা সংস্থা")} className="size-3.5 shrink-0 text-foreground" />}
    </span>
  );
}

/** Faceless avatars: who's interested stays private, only the number is real */
function Crowd({ going, className }: { going?: boolean; className?: string }) {
  const shades = ["#c9ccd1", "#a4a7ad", "#7d8086"];
  return (
    <span aria-hidden className={cn("flex -space-x-2", className)}>
      {going && <span className="grid size-6 place-items-center rounded-full bg-ink text-white ring-2 ring-card"><Check className="size-3" /></span>}
      {shades.slice(0, going ? 2 : 3).map((c) => (
        <span key={c} className="grid size-6 place-items-center rounded-full ring-2 ring-card" style={{ background: c }}>
          <User className="size-3 text-white" />
        </span>
      ))}
    </span>
  );
}

function useInterested(ev: OrgEvent) {
  const { state } = useDemo();
  const l = useL();
  const num = useNum();
  const going = state.community.going.includes(ev.id);
  const others = ev.interested;
  const who = others === 1 ? "neighbour" : "neighbours";
  const text =
    others === 0
      ? going ? l("You're the first one interested", "আপনিই প্রথম আগ্রহী") : l("No one yet. Be the first", "এখনো কেউ নেই। প্রথম আপনিই হোন")
      : going ? l(`You and ${others} ${who}`, `আপনি আর আরও ${num(others)} জন`) : l(`${others} ${who} interested`, `${num(others)} জন প্রতিবেশী আগ্রহী`);
  // The cards' shorter line: "34 interested", "You and 34 others"
  const short =
    others === 0
      ? going ? l("You're interested", "আপনি আগ্রহী") : l("Be the first", "প্রথম আপনিই হোন")
      : going ? l(`You and ${others} ${others === 1 ? "other" : "others"}`, `আপনি আর আরও ${num(others)} জন`) : l(`${others} interested`, `${num(others)} জন আগ্রহী`);
  return { going, count: others + (going ? 1 : 0), text, short };
}

function useGoing(ev: OrgEvent) {
  const { state, update } = useDemo();
  const l = useL();
  const toast = useToast();
  const going = state.community.going.includes(ev.id);
  const toggle = () => {
    update((s) => ({ ...s, community: { ...s.community, going: going ? s.community.going.filter((x) => x !== ev.id) : [...s.community.going, ev.id] } }));
    if (!going) toast(l("Added to your plans", "আপনার পরিকল্পনায় যোগ হলো"), l("People on this event can see your name. We'll remind you the evening before.", "এই ইভেন্টের সবাই আপনার নাম দেখতে পাবেন। আগের সন্ধ্যায় মনে করিয়ে দেব।"));
  };
  return { going, toggle };
}

/** Share with the phone's own share menu, else copy the invite and link */
function useQuickShare(ev: OrgEvent, base: string) {
  const { lang } = useI18n();
  const l = useL();
  const toast = useToast();
  return async () => {
    const url = `${window.location.origin}${eventHref(base, ev)}`;
    const text = invite(ev)[lang];
    if (navigator.share) {
      try {
        await navigator.share({ title: tx(l, ev.title), text, url });
        return;
      } catch {
        // Closed or not allowed: copy instead
      }
    }
    try {
      await navigator.clipboard.writeText(`${text} ${url}`);
      toast(l("Invite copied", "আমন্ত্রণ কপি হয়েছে"), l("Paste it in any chat", "যেকোনো চ্যাটে পেস্ট করুন"));
    } catch {
      toast(l("Couldn't copy", "কপি হয়নি"), url);
    }
  };
}

function GoingButton({ ev, closed, strong, className }: { ev: OrgEvent; closed?: boolean; strong?: boolean; className?: string }) {
  const l = useL();
  const reduce = useReducedMotion();
  const { going, toggle } = useGoing(ev);
  const variant = going ? (strong ? "secondary" : "primary") : strong ? "primary" : "secondary";
  return (
    <motion.button
      type="button"
      whileTap={reduce ? undefined : { scale: 0.96 }}
      onClick={toggle}
      disabled={closed}
      aria-pressed={going}
      className={cn(btnClass(variant, "md"), strong && !going && "glaze", className)}
    >
      <Star className={cn(going && "fill-current")} />
      {l("Interested", "আগ্রহী")}
    </motion.button>
  );
}

function ShareIconButton({ ev, base }: { ev: OrgEvent; base: string }) {
  const l = useL();
  const share = useQuickShare(ev, base);
  return (
    <button type="button" onClick={share} aria-label={l("Share", "শেয়ার করুন")} className={cn(btnClass("secondary", "md"), "w-11 px-0")}>
      <Forward />
    </button>
  );
}

function LiveChip({ label }: { label: string }) {
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full bg-ink px-2.5 py-1 text-[11px] font-semibold text-white shadow-card">
      <span aria-hidden className="relative flex size-1.5">
        <span className="absolute inline-flex size-full animate-ping rounded-full bg-white opacity-70 motion-reduce:animate-none" />
        <span className="relative inline-flex size-1.5 rounded-full bg-white" />
      </span>
      {label}
    </span>
  );
}

/** The drawn cover (or photo) and its status: "card" (2:1), "hero" (the page banner) or "thumb" (square) */
export function EventCover({ ev, status, variant = "card", className }: { ev: OrgEvent; status: EventStatus; variant?: "card" | "hero" | "thumb"; className?: string }) {
  const l = useL();
  const t = useTx();
  const Icon = TYPE_ICON[ev.type];
  const off = status === "postponed" || status === "cancelled";
  const art = "transition-transform duration-700 ease-out group-hover:scale-[1.04] motion-reduce:transition-none";
  const statusChip = status === "happening" ? <LiveChip label={l("Happening now", "এখন চলছে")} /> : off ? <span className="rounded-full bg-card px-2.5 py-1 text-[11px] font-semibold shadow-card">{tx(l, STATUS[status])}</span> : null;

  if (variant === "thumb") {
    return (
      <span className={cn("relative block aspect-square overflow-hidden rounded-2xl", className)} style={{ background: COVER_PALETTE[ev.type].sky }}>
        {ev.cover ? <CoverPhoto src={ev.cover} className={art} /> : <CoverArt type={ev.type} view="100 0 200 200" className={cn("absolute inset-0 size-full", art)} />}
      </span>
    );
  }

  if (variant === "hero") {
    return (
      <div className={cn("relative aspect-[2/1] overflow-hidden sm:aspect-[3/1]", className)} style={{ background: COVER_PALETTE[ev.type].sky }}>
        {ev.cover ? (
          <CoverPhoto src={ev.cover} />
        ) : (
          <>
            <CoverArt type={ev.type} className="absolute inset-0 size-full sm:hidden" />
            <CoverArt type={ev.type} view="-250 0 650 200" className="absolute inset-0 hidden size-full sm:block" />
            <div className="absolute inset-y-0 left-0 hidden w-[36%] flex-col justify-center gap-2 pl-8 lg:pl-10 sm:flex">
              <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold tracking-[0.18em] uppercase"><Icon className="size-3.5" /> {tx(l, EVENT_TYPES[ev.type])}</span>
              <span className="text-[clamp(1.75rem,3.4vw,3rem)] leading-[1.02] font-semibold tracking-tight">{t(ev.area)}</span>
              <span className="text-sm font-medium text-foreground/70">#CleanAirDhaka</span>
            </div>
          </>
        )}
        <span className="absolute top-4 right-4">{statusChip}</span>
        {off && <span aria-hidden className="absolute inset-0 bg-white/35" />}
      </div>
    );
  }

  return (
    <div className={cn("relative aspect-[2/1] overflow-hidden", className)} style={{ background: COVER_PALETTE[ev.type].sky }}>
      {ev.cover ? <CoverPhoto src={ev.cover} className={art} /> : <CoverArt type={ev.type} className={cn("absolute inset-0 size-full", art)} />}
      {off && <span aria-hidden className="absolute inset-0 bg-white/45" />}
      <span className="absolute top-3 right-3">{statusChip}</span>
    </div>
  );
}

function ForYouLine({ ev, personal }: { ev: OrgEvent; personal: boolean }) {
  const l = useL();
  const forYou = useForYou(ev, personal);
  return (
    <span className="flex flex-wrap items-center gap-x-3 gap-y-1.5 text-xs text-muted-foreground">
      <AirDot aqi={ev.forecast.aqi} forecast={personal && ev.date > TODAY} />
      {forYou && forYou.decision !== "cancel" && (
        <span className="inline-flex items-center gap-1.5">
          {l("For you", "আপনার জন্য")} <LevelPill level={forYou.level} className="px-2 py-0.5 text-[11px]" />
        </span>
      )}
    </span>
  );
}

function AirDot({ aqi, forecast }: { aqi: number; forecast: boolean }) {
  const l = useL();
  const num = useNum();
  const cat = aqiCategory(aqi);
  return (
    <span className="inline-flex items-center gap-1.5" title={l(cat.label, AQI_BN[cat.level])}>
      <span aria-hidden className="size-2 rounded-full" style={{ background: aqiHex(aqi) }} />
      {forecast ? l(`Forecast for then: AQI about ${aqi}`, `তখনকার পূর্বাভাস: একিউআই প্রায় ${num(aqi)}`) : l(`Air then: AQI about ${aqi}`, `তখনকার বাতাস: একিউআই প্রায় ${num(aqi)}`)}
    </span>
  );
}

/** The four lines of a lean event card: when, title, place, and how many are interested */
function CardLines({ ev, short }: { ev: OrgEvent; short: React.ReactNode }) {
  const l = useL();
  const t = useTx();
  return (
    <>
      <span className="text-sm font-semibold">{tx(l, cardWhen(ev))}</span>
      <span className="line-clamp-2 text-lg leading-snug font-semibold tracking-tight">{tx(l, ev.title)}</span>
      <span className="truncate text-sm text-muted-foreground">{tx(l, ev.place)}, {t(ev.area)}</span>
      {short}
    </>
  );
}

/** Owner, 5 Dec 2026: "show less info", like a Facebook event card. Everything else is on the event page. */
export function EventCard({ item, base }: { item: ListedEvent; base: string }) {
  const { ev, status } = item;
  const who = useInterested(ev);
  const closed = status === "cancelled";
  return (
    <article className="group flex h-full flex-col overflow-hidden rounded-[1.5rem] bg-card shadow-card transition-all duration-300 hover:-translate-y-1 hover:shadow-card-hover">
      <Link href={eventHref(base, ev)} className="flex flex-1 flex-col outline-none focus-visible:ring-2 focus-visible:ring-foreground focus-visible:ring-inset">
        <EventCover ev={ev} status={status} />
        <span className="flex min-w-0 flex-1 flex-col gap-1 p-4 pb-3">
          <CardLines
            ev={ev}
            short={
              <span className="mt-auto flex items-center gap-2 pt-2 text-sm text-muted-foreground">
                <Crowd going={who.going} /> <span>{who.short}</span>
              </span>
            }
          />
        </span>
      </Link>
      <span className="flex gap-2 px-4 pb-4">
        <GoingButton ev={ev} closed={closed} className="flex-1" />
        <ShareIconButton ev={ev} base={base} />
      </span>
    </article>
  );
}

/** The host's list of who is interested (owner, 5 Dec 2026); everyone else sees only the number */
/** Who tapped Interested, by name: everyone on the event sees the list and can open each profile (owner, 5 Dec 2026) */
function InterestedPeople({ ev, count, base, hosting }: { ev: OrgEvent; count: number; base: string; hosting: boolean }) {
  const l = useL();
  const num = useNum();
  const { state } = useDemo();
  const me = useSelfPerson();
  const role = state.session?.role;
  // Interested in this browser: a general user sees themselves first as "You"; the host sees the demo user by name
  const citizen = !hosting && (role === "user" || role === "parent");
  const going = state.community.going.includes(ev.id);
  const first: { p: Person; you?: boolean }[] = !going ? [] : citizen ? [{ p: me, you: true }] : PEOPLE.filter((p) => p.id === "nadia").map((p) => ({ p }));
  const others = pickPeople(ev.id, 6, PEOPLE.filter((p) => p.id !== "nadia" && p.id !== me.id)).map((p) => ({ p, you: false }));
  const shown = [...first, ...others].slice(0, Math.min(6, count));
  const rest = count - shown.length;
  if (!shown.length) return null;
  return (
    <div className="flex flex-col gap-1 border-t border-foreground/8 pt-4">
      <h3 className="mb-1 text-sm font-semibold">{l("People interested", "আগ্রহী মানুষজন")}</h3>
      <ul className="flex flex-col">
        {shown.map(({ p, you }) => (
          <li key={p.id}>
            {you ? <PersonChip person={p} base={base} href={role === "user" ? "/dashboard/profile/public" : null} sub={l("You", "আপনি")} /> : <PersonChip person={p} base={base} />}
          </li>
        ))}
      </ul>
      {rest > 0 && <p className="px-1.5 pt-1 text-xs text-muted-foreground">{l(`and ${rest} more`, `আরও ${num(rest)} জন`)}</p>}
    </div>
  );
}

function GoalBar({ ev, count }: { ev: OrgEvent; count: number }) {
  const l = useL();
  const num = useNum();
  const reduce = useReducedMotion();
  if (!ev.goal) return null;
  const pct = Math.min(100, Math.round((count / ev.goal) * 100));
  const left = Math.max(0, ev.goal - count);
  return (
    <span className="flex flex-col gap-1.5">
      <span className="h-2 overflow-hidden rounded-full bg-muted" role="progressbar" aria-valuemin={0} aria-valuemax={ev.goal} aria-valuenow={Math.min(count, ev.goal)} aria-label={l("Helpers so far", "এ পর্যন্ত সাহায্যকারী")}>
        <motion.span className="block h-full rounded-full bg-foreground" initial={reduce ? false : { width: 0 }} animate={{ width: `${pct}%` }} transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }} />
      </span>
      <span className="text-xs text-muted-foreground">
        {left > 0 ? l(`${left} more ${left === 1 ? "helper" : "helpers"} to reach the goal of ${ev.goal}`, `${num(ev.goal)} জনের লক্ষ্যে পৌঁছাতে আরও ${num(left)} জন দরকার`) : l(`Goal of ${ev.goal} helpers reached. Thank you!`, `${num(ev.goal)} জনের লক্ষ্য পূরণ। ধন্যবাদ!`)}
      </span>
    </span>
  );
}

/** A happening-now event, wide, with the organizer's latest post */
function FeaturedCard({ item, base }: { item: ListedEvent; base: string }) {
  const l = useL();
  const t = useTx();
  const { ev, status } = item;
  const who = useInterested(ev);
  return (
    <article className="group grid overflow-hidden rounded-[1.75rem] bg-card shadow-card transition-shadow hover:shadow-card-hover grid-cols-1 md:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]">
      <Link href={eventHref(base, ev)} className="relative block outline-none focus-visible:ring-2 focus-visible:ring-foreground focus-visible:ring-inset" aria-label={tx(l, ev.title)}>
        <EventCover ev={ev} status={status} className="h-full md:aspect-auto md:min-h-72" />
      </Link>
      <div className="flex min-w-0 flex-col gap-1.5 p-5 sm:p-6">
        <span className="text-sm font-semibold">{tx(l, countdown(ev, status))}</span>
        <Link href={eventHref(base, ev)} className="text-xl leading-tight font-semibold tracking-tight hover:underline hover:underline-offset-4">{tx(l, ev.title)}</Link>
        <span className="truncate text-sm text-muted-foreground">{tx(l, ev.place)}, {t(ev.area)}</span>
        <span className="flex items-center gap-2 pt-1 text-sm text-muted-foreground"><Crowd going={who.going} /> <span>{who.short}</span></span>
        <span className="mt-auto flex gap-2 pt-3">
          <GoingButton ev={ev} className="flex-1" />
          <ShareIconButton ev={ev} base={base} />
        </span>
      </div>
    </article>
  );
}

/** Where distance is measured from: the person's home area, or the child's school for a parent. */
export function useHome(base: string): [number, number] {
  const { state } = useDemo();
  if (base === "/parent") return AREA_POS.Mohammadpur;
  return AREA_POS[state.health.homeArea ?? ""] ?? AREA_POS[state.profile.area] ?? AREA_POS.Mohammadpur;
}

function FilterSelect<T extends string>({ icon: Icon, label, value, onChange, options }: { icon: React.ComponentType<{ className?: string }>; label: string; value: T; onChange: (v: T) => void; options: { value: T; label: string }[] }) {
  return (
    <label className="relative inline-flex items-center">
      <span className="sr-only">{label}</span>
      <Icon className="pointer-events-none absolute left-3.5 size-4" />
      <select value={value} onChange={(e) => onChange(e.target.value as T)} className={cn("h-11 cursor-pointer appearance-none rounded-full bg-card pr-10 pl-10 text-sm font-medium shadow-card outline-none hover:bg-muted focus-visible:ring-2 focus-visible:ring-foreground", HAIRLINE)}>
        {options.map((o) => (
          <option key={o.value} value={o.value}>{o.label}</option>
        ))}
      </select>
      <ChevronDown className="pointer-events-none absolute right-3.5 size-4" />
    </label>
  );
}

type When = "any" | "today" | "weekend" | "week";

/** Bangladesh's weekend is Friday and Saturday */
function inWhen(date: string, when: When) {
  if (when === "any") return true;
  if (when === "today") return date === TODAY;
  if (date < TODAY || date > addDays(TODAY, when === "week" ? 7 : 6)) return false;
  if (when === "week") return true;
  const wd = new Date(`${date}T00:00:00Z`).getUTCDay();
  return wd === 5 || wd === 6;
}

function SectionTitle({ title, count, live, sub }: { title: string; count?: number; live?: boolean; sub?: string }) {
  const num = useNum();
  return (
    <div className="mb-4 flex flex-wrap items-end justify-between gap-2">
      <h2 className="flex items-center gap-2.5 text-xl font-semibold tracking-tight">
        {live && (
          <span aria-hidden className="relative flex size-2.5">
            <span className="absolute inline-flex size-full animate-ping rounded-full bg-foreground opacity-40 motion-reduce:animate-none" />
            <span className="relative inline-flex size-2.5 rounded-full bg-foreground" />
          </span>
        )}
        {title}
        {count != null && <span className="rounded-full bg-muted px-2 py-0.5 text-xs font-semibold text-muted-foreground">{num(count)}</span>}
      </h2>
      {sub && <p className="text-xs text-muted-foreground">{sub}</p>}
    </div>
  );
}

export function EventsScreen({ base }: { base: string }) {
  const { state } = useDemo();
  const l = useL();
  const num = useNum();
  const events = useAllEvents();
  const home = useHome(base);
  const [radius, setRadius] = useState(String(config.events.defaultRadiusKm));
  const [when, setWhen] = useState<When>("any");
  const [type, setType] = useState<EventType | "all">("all");
  const items = listEvents(events, { home, radiusKm: Number(radius), type }).filter((x) => inWhen(x.ev.date, when));
  const happening = items.filter((x) => x.status === "happening");
  const upcoming = items.filter((x) => x.status !== "happening");
  const plans = listEvents(events, { home, radiusKm: 1000 }).filter((x) => state.community.going.includes(x.ev.id));

  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-col gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <FilterSelect icon={MapPin} label={l("Distance", "দূরত্ব")} value={radius} onChange={setRadius} options={config.events.radiiKm.map((k) => ({ value: String(k), label: base === "/parent" ? l(`Within ${k} km of school`, `স্কুল থেকে ${num(k)} কিমির মধ্যে`) : l(`Within ${k} km of home`, `বাসা থেকে ${num(k)} কিমির মধ্যে`) }))} />
          <FilterSelect<When>
            icon={CalendarDays}
            label={l("When", "কখন")}
            value={when}
            onChange={setWhen}
            options={[
              { value: "any", label: l("Any date", "যেকোনো দিন") },
              { value: "today", label: l("Today", "আজ") },
              { value: "weekend", label: l("This weekend (Fri–Sat)", "এই সপ্তাহান্তে (শুক্র–শনি)") },
              { value: "week", label: l("Next 7 days", "সামনের ৭ দিন") },
            ]}
          />
        </div>
        <div className="-mx-1 flex gap-2 overflow-x-auto px-1 py-1 [&>*]:shrink-0">
          <Chip active={type === "all"} onClick={() => setType("all")}><span className="whitespace-nowrap">{l("All kinds", "সব ধরন")}</span></Chip>
          {(Object.keys(EVENT_TYPES) as EventType[]).map((k) => {
            const Icon = TYPE_ICON[k];
            return (
              <Chip key={k} active={type === k} onClick={() => setType(k)}>
                <span className="inline-flex items-center gap-1.5 whitespace-nowrap"><Icon className="size-3.5" /> {tx(l, EVENT_TYPES[k])}</span>
              </Chip>
            );
          })}
        </div>
        <p className="text-xs text-muted-foreground">{base === "/parent" ? l("Distance from Ayaan's school.", "আয়ানের স্কুল থেকে দূরত্ব।") : l("Distance from your home area. Your location is never shared with organizers.", "আপনার বাসার এলাকা থেকে দূরত্ব। আপনার অবস্থান কখনো আয়োজকদের দেওয়া হয় না।")}</p>
      </div>

      {plans.length > 0 && (
        <section>
          <SectionTitle title={l("Your plans", "আপনার পরিকল্পনা")} count={plans.length} />
          <div className="-mx-1 flex gap-3 overflow-x-auto px-1 pb-2">
            {plans.map(({ ev, status }) => (
              <Link key={ev.id} href={eventHref(base, ev)} className="group flex w-72 shrink-0 items-center gap-3 rounded-[1.25rem] bg-card p-2.5 pr-4 shadow-card transition-all hover:-translate-y-0.5 hover:shadow-card-hover">
                <EventCover ev={ev} status={status} variant="thumb" className="size-14 shrink-0 rounded-xl" />
                <span className="min-w-0">
                  <span className="block text-xs font-semibold text-muted-foreground">{tx(l, countdown(ev, status))}</span>
                  <span className="block truncate text-sm font-semibold">{tx(l, ev.title)}</span>
                  <span className="inline-flex items-center gap-1 text-xs"><Star className="size-3 fill-current" /> {l("Interested", "আগ্রহী")}</span>
                </span>
              </Link>
            ))}
          </div>
        </section>
      )}

      {happening.length > 0 && (
        <section>
          <SectionTitle live title={l("Happening now", "এখন চলছে")} count={happening.length} sub={l("You can still join", "এখনো যোগ দিতে পারেন")} />
          <div className="flex flex-col gap-4">
            {happening.map((x) => <FeaturedCard key={x.ev.id} item={x} base={base} />)}
          </div>
        </section>
      )}

      <section>
        <SectionTitle title={l("Upcoming near you", "সামনে আপনার কাছে")} count={upcoming.length} />
        {upcoming.length === 0 ? (
          <Panel className="text-sm text-muted-foreground">{l("No upcoming events with these filters. Try a wider distance or any date.", "এই বাছাইয়ে আসন্ন কোনো ইভেন্ট নেই। দূরত্ব বাড়িয়ে বা যেকোনো দিন বেছে দেখুন।")}</Panel>
        ) : (
          <Stagger key={`${radius}-${when}-${type}`} className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3">
            {upcoming.map((x) => (
              <StaggerItem key={x.ev.id} className="h-full">
                <EventCard item={x} base={base} />
              </StaggerItem>
            ))}
          </Stagger>
        )}
      </section>

    </div>
  );
}

function DetailRow({ icon: Icon, children }: { icon: React.ComponentType<{ className?: string }>; children: React.ReactNode }) {
  return (
    <li className="flex items-start gap-3">
      <Icon className="mt-0.5 size-4.5 shrink-0" />
      <span>{children}</span>
    </li>
  );
}

/** A simple drawn street map with the meeting point; not a real map */
function MiniMap() {
  return (
    <svg viewBox="0 0 400 150" preserveAspectRatio="xMidYMid slice" className="block h-36 w-full" aria-hidden>
      <rect width="400" height="150" fill="#eef1f4" />
      <path d="M0 95h400M0 30h400M120 0v150M280 0v150" stroke="#fff" strokeWidth={14} />
      <path d="M0 60h400M60 0v150M200 0v150M340 0v150M0 125h400" stroke="#fff" strokeWidth={6} />
      <path d="M-10 150L150 -10" stroke="#fff" strokeWidth={9} />
      <rect x={214} y={70} width={52} height={16} rx={3} fill="#e1e5ea" />
      <rect x={300} y={100} width={34} height={18} rx={3} fill="#e1e5ea" />
      <circle cx={200} cy={78} r={22} fill="#1f2025" opacity={0.08} />
      <path d="M200 50c-11 0-19 8-19 19 0 14 19 31 19 31s19-17 19-31c0-11-8-19-19-19z" fill="#1f2025" />
      <circle cx={200} cy={69} r={6.5} fill="#fff" />
    </svg>
  );
}

/** "Say thanks" under an organizer's update, with who already did, by name (owner, 5 Dec 2026) */
function Thanks({ seed, base }: { seed?: string; base: string }) {
  const l = useL();
  const num = useNum();
  const [on, setOn] = useState(false);
  // A sample update comes with a steady few thanks; a post made in this browser starts with none
  const total = seed ? 4 + (seedNumber(seed) % 18) : 0;
  const named = seed ? pickPeople(seed, on ? 1 : 2, PEOPLE.filter((p) => p.id !== "nadia")) : [];
  const more = total - named.length;
  const parts: React.ReactNode[] = [
    ...(on ? [<span key="you" className="font-medium text-foreground">{l("You", "আপনি")}</span>] : []),
    ...named.map((p) => <Link key={p.id} href={`${base}/people/${p.id}`} className="font-medium text-foreground">{p.name}</Link>),
    ...(more > 0 ? [<span key="more">{l(`${more} others`, `আরও ${num(more)} জন`)}</span>] : []),
  ];
  return (
    <footer className="mx-5 mt-3 mb-3">
      {parts.length > 0 && (
        <p className="mb-2 flex items-start gap-1.5 text-sm text-muted-foreground">
          <Heart aria-hidden className="mt-0.5 size-3.5 shrink-0 fill-current" />
          <span>{parts.map((x, i) => <Fragment key={i}>{i > 0 && (i === parts.length - 1 ? l(" and ", " ও ") : ", ")}{x}</Fragment>)}</span>
        </p>
      )}
      <div className="border-t border-foreground/[0.07] pt-2">
        <button type="button" onClick={() => setOn(!on)} aria-pressed={on} className={cn("inline-flex h-9 items-center gap-1.5 rounded-full px-3 text-sm font-medium transition-colors", on ? "bg-ink text-white" : "hover:bg-muted")}>
          <Heart className={cn("size-4", on && "fill-current")} /> {on ? l("Thanked", "ধন্যবাদ জানানো হয়েছে") : l("Say thanks", "ধন্যবাদ দিন")}
        </button>
      </div>
    </footer>
  );
}

function AskOrganizer({ ev }: { ev: OrgEvent }) {
  const l = useL();
  const toast = useToast();
  const [text, setText] = useState("");
  return (
    <Panel className="flex flex-col gap-3">
      <PanelTitle className="mb-0" sub={l("Only the organizer sees it. Your name is not shown publicly.", "শুধু আয়োজক দেখবেন। আপনার নাম প্রকাশ্যে দেখানো হয় না।")}>{l("Ask the organizer", "আয়োজককে জিজ্ঞেস করুন")}</PanelTitle>
      <span className="flex items-center gap-2 text-sm"><OrgAvatar id={ev.org} size="xs" /> <OrgName id={ev.org} /></span>
      <textarea className={cn(inputClass, "h-24 py-2")} value={text} maxLength={300} onChange={(e) => setText(e.target.value)} placeholder={l("Can children join? Is there water on site?", "শিশুরা কি আসতে পারবে? সেখানে কি পানি থাকবে?")} aria-label={l("Your question", "আপনার প্রশ্ন")} />
      <Btn
        className="self-start"
        disabled={!text.trim()}
        onClick={() => {
          setText("");
          toast(l("Question sent", "প্রশ্ন পাঠানো হয়েছে"), l("The organizer usually replies here within a day", "আয়োজক সাধারণত এক দিনের মধ্যে এখানে উত্তর দেন"));
        }}
      >
        <Send /> {l("Send", "পাঠান")}
      </Btn>
    </Panel>
  );
}

export function EventDetail({ id, base, personal, host }: { id: string; base: string; personal: boolean; host?: boolean }) {
  const l = useL();
  const events = useAllEvents();
  const ev = events.find((e) => e.id === id);
  if (!ev) return <Panel className="text-sm text-muted-foreground">{l("This event is no longer available.", "এই ইভেন্টটি আর নেই।")} <Link href={`${base}/events`} className="underline">{l("All events", "সব ইভেন্ট")}</Link></Panel>;
  return <EventDetailBody key={ev.id} ev={ev} events={events} base={base} personal={personal} host={host} />;
}

function EventDetailBody({ ev, events, base, personal, host }: { ev: OrgEvent; events: OrgEvent[]; base: string; personal: boolean; host?: boolean }) {
  const { state, update } = useDemo();
  const l = useL();
  const t = useTx();
  const num = useNum();
  const home = useHome(base);
  const myOrg = useSocialOrg().id;
  const owner = Boolean(host) && ev.org === myOrg;
  const [preview, setPreview] = useState(false);
  // The host edits and posts; "See as a guest" shows the page as everyone else sees it
  const hosting = owner && !preview;
  const [sharing, setSharing] = useState(false);
  const [tab, setTab] = useState<"about" | "updates">(owner ? "updates" : "about");
  const forYou = useForYou(ev, personal);
  const reminderOff = state.community.reminderOff;
  const { lang } = useI18n();
  const who = useInterested(ev);
  const status = eventStatus(ev);
  const org = EVENT_ORGS[ev.org];
  // What the organization wrote on its Profile replaces the sample text once it is changed
  const hostAnswers = socialOrgAnswers(state, ev.org);
  const hostAbout = typeof hostAnswers.about === "string" && hostAnswers.about.trim() && hostAnswers.about !== org.en && hostAnswers.about !== org.about.en ? hostAnswers.about : undefined;
  const hostPhone = (hostAnswers.contact as { phone?: string } | undefined)?.phone?.trim() || undefined;
  const reminder = !reminderOff.includes(ev.id);
  const km = distanceKm(home, ev.position);
  const closed = status === "cancelled" || status === "past";
  const updates = ev.updates ?? [];
  const hotspot = ev.hotspot ? reports.hotspots.find((h) => h.id === ev.hotspot) : undefined;
  const more = listEvents(events, { home, radiusKm: 10 }).filter((x) => x.ev.id !== ev.id).slice(0, 3);
  const cat = aqiCategory(ev.forecast.aqi);
  const pageUrl = () => (typeof window === "undefined" ? "" : window.location.href);
  // General users and parents open the host's profile; organizations don't open each other's (owner, 5 Dec 2026)
  const orgProfile = !owner && (base === "/dashboard" || base === "/parent") ? `${base}/orgs/${ev.org}` : undefined;

  const toggleReminder = () =>
    update((s) => ({ ...s, community: { ...s.community, reminderOff: reminder ? [...s.community.reminderOff, ev.id] : s.community.reminderOff.filter((x) => x !== ev.id) } }));
  const calendar = () => {
    const blob = new Blob([icsFor(ev, pageUrl())], { type: "text/calendar" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `${ev.id}.ics`;
    a.click();
    URL.revokeObjectURL(a.href);
  };
  const share = async () => {
    const text = invite(ev)[lang];
    if (navigator.share) {
      try {
        await navigator.share({ title: tx(l, ev.title), text, url: pageUrl() });
        return;
      } catch {
        // Closed or not allowed: fall back to the sheet
      }
    }
    setSharing(true);
  };

  return (
    <div className="flex flex-col gap-5">
      <Link href={`${base}/events`} className="inline-flex items-center gap-1.5 self-start text-sm font-medium text-muted-foreground transition-colors hover:text-foreground">
        <ArrowLeft className="size-4" /> {owner ? l("Your events", "আপনার ইভেন্ট") : l("All events", "সব ইভেন্ট")}
      </Link>

      {owner && preview && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-[1.25rem] bg-ink px-5 py-3 text-sm text-white">
          <span className="inline-flex items-center gap-2"><Eye className="size-4" /> {l("You're seeing this page as a guest.", "আপনি পাতাটি অতিথির চোখে দেখছেন।")}</span>
          <button type="button" onClick={() => setPreview(false)} className="rounded-full bg-white px-4 py-1.5 text-sm font-semibold text-foreground">{l("Back to host view", "হোস্ট ভিউতে ফিরুন")}</button>
        </div>
      )}

      {/* No overflow-hidden here: the host's menus open past the card's edge */}
      <section className="rounded-[2rem] bg-card shadow-card">
        <div className="relative">
          <EventCover ev={ev} status={status} variant="hero" className="rounded-t-[2rem]" />
          {hosting && <CoverEditor ev={ev} className="absolute right-4 bottom-4 z-10" />}
        </div>
        <div className="px-5 sm:px-8">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:gap-4">
            <DateTile date={ev.date} size="lg" className="relative -mt-9 shrink-0 sm:-mt-11" />
            <div className="min-w-0 sm:pt-4">
              {hosting && <span className="mb-2 inline-flex items-center gap-1.5 rounded-full bg-ink px-2.5 py-1 text-[11px] font-semibold text-white"><Star className="size-3" /> {l("You're hosting", "আপনি আয়োজক")}</span>}
              <p className="text-xs font-semibold tracking-wide text-muted-foreground uppercase sm:text-[13px]">{tx(l, fullWhen(ev))}</p>
              <h1 className="mt-1 text-2xl leading-tight font-semibold tracking-tight sm:text-[2rem]">{tx(l, ev.title)}</h1>
              <p className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-muted-foreground">
                <span className="inline-flex min-w-0 items-center gap-1.5"><OrgAvatar id={ev.org} size="xs" /> <OrgName id={ev.org} className="font-medium text-foreground" /></span>
                <span className="inline-flex items-center gap-1"><MapPin className="size-3.5" /> {l(`${t(ev.area)}, ${km.toFixed(1)} km away`, `${t(ev.area)}, ${num(km.toFixed(1))} কিমি দূরে`)}</span>
              </p>
              <div className="mt-2"><ForYouLine ev={ev} personal={personal} /></div>
            </div>
          </div>
          {ev.statusReason && <Notice className="mt-4">{tx(l, ev.statusReason)}</Notice>}
          <div className="mt-5 flex flex-col-reverse gap-3 border-t border-foreground/[0.07] py-3 sm:flex-row sm:items-center sm:justify-between">
            <div role="tablist" aria-label={l("Event sections", "ইভেন্টের অংশ")} className="flex gap-1">
              {(
                [
                  ["about", l("About", "বিস্তারিত")],
                  ["updates", l(`Updates (${updates.length})`, `আপডেট (${num(updates.length)})`)],
                ] as const
              ).map(([k, label]) => (
                <button key={k} type="button" role="tab" aria-selected={tab === k} onClick={() => setTab(k)} className={cn("relative h-10 rounded-full px-4 text-sm font-medium transition-colors", tab === k ? "bg-muted text-foreground" : "text-muted-foreground hover:text-foreground")}>
                  {label}
                </button>
              ))}
            </div>
            {hosting ? (
              <div className="flex flex-wrap items-center gap-2">
                <Btn variant="secondary" onClick={share}><UserPlus /> {l("Invite", "আমন্ত্রণ")}</Btn>
                <HostActions ev={ev} status={status} onPreview={() => setPreview(true)} />
              </div>
            ) : (
              <div className="flex flex-wrap items-center gap-2">
                <GoingButton ev={ev} closed={closed} strong className="flex-1 sm:flex-none" />
                <Btn variant="secondary" onClick={share}><UserPlus /> {l("Invite", "আমন্ত্রণ")}</Btn>
                <Btn variant="secondary" onClick={calendar} disabled={closed} aria-label={l("Add to calendar", "ক্যালেন্ডারে যোগ")}><CalendarPlus /> <span className="hidden sm:inline">{l("Calendar", "ক্যালেন্ডার")}</span></Btn>
              </div>
            )}
          </div>
        </div>
      </section>

      {sharing && <ShareSheet ev={ev} url={pageUrl()} onClose={() => setSharing(false)} />}

      <div className="grid gap-5 lg:grid-cols-12">
        <div className="flex flex-col gap-5 lg:col-span-7">
          {tab === "about" ? (
            <>
              <Panel className="flex flex-col gap-4">
                <PanelTitle className="mb-0">{l("Details", "বিস্তারিত")}</PanelTitle>
                <ul className="flex flex-col gap-3 text-sm">
                  <DetailRow icon={Users}>{who.text}{ev.goal ? l(` · ${ev.goal} helpers wanted`, ` · ${num(ev.goal)} জন সাহায্যকারী দরকার`) : ""}</DetailRow>
                  <DetailRow icon={BadgeCheck}>{l("Event by ", "আয়োজক: ")}<b className="font-semibold">{tx(l, org)}</b> · {tx(l, org.kind)}</DetailRow>
                  <DetailRow icon={MapPin}>{tx(l, ev.place)}</DetailRow>
                  <DetailRow icon={Clock}>{tx(l, whenOf(ev))} · <b className="font-semibold">{tx(l, countdown(ev, status))}</b></DetailRow>
                  <DetailRow icon={Globe}>{l("Public · free · anyone can join", "সবার জন্য · বিনামূল্যে · যে কেউ যোগ দিতে পারেন")}</DetailRow>
                </ul>
                <p className="text-[15px] leading-relaxed">{tx(l, ev.description)}</p>
                <div className="flex flex-wrap gap-2">
                  <Pill>{t(ev.area)}</Pill>
                  <Pill>{tx(l, EVENT_TYPES[ev.type])}</Pill>
                  <Pill>#CleanAirDhaka</Pill>
                </div>
              </Panel>

              <Panel className="flex flex-col gap-4">
                <PanelTitle className="mb-0">{l("Why it matters", "কেন জরুরি")}</PanelTitle>
                <p className="flex items-start gap-3 text-[15px] leading-relaxed">
                  <span className="grid size-10 shrink-0 place-items-center rounded-full bg-muted"><Lightbulb className="size-4.5" /></span>
                  {tx(l, EVENT_WHY[ev.type])}
                </p>
                {hotspot && (
                  <div className={cn("flex flex-col gap-1 rounded-2xl bg-muted/60 p-4 text-sm", HAIRLINE)}>
                    <span className="font-semibold">{l("Started by neighbours' reports", "প্রতিবেশীদের রিপোর্ট থেকে শুরু")}</span>
                    <span className="text-muted-foreground">
                      {l(`${hotspot.reports} reports from this spot`, `এই জায়গা থেকে ${num(hotspot.reports)}টি রিপোর্ট`)}
                      {ev.report ? l(`, the first one ${ev.report}.`, `, প্রথমটি ${ev.report}।`) : "."}
                    </span>
                    {base === "/dashboard" && <Link href="/dashboard/map" className="mt-1 inline-flex items-center gap-1 self-start text-sm font-medium underline underline-offset-4">{l("See it on the map", "ম্যাপে দেখুন")} <ArrowRight className="size-3.5" /></Link>}
                  </div>
                )}
              </Panel>

              <Panel className="flex flex-col gap-4">
                <PanelTitle className="mb-0">{l("What to bring", "সঙ্গে আনুন")}</PanelTitle>
                <div className="flex flex-wrap gap-2">
                  {ev.bring.map((b) => (
                    <span key={b.en} className={cn("inline-flex items-center gap-1.5 rounded-full bg-muted px-3 py-1.5 text-sm", HAIRLINE)}><Check className="size-3.5" /> {tx(l, b)}</span>
                  ))}
                </div>
                <h3 className="mt-1 flex items-center gap-2 text-sm font-semibold"><ShieldAlert className="size-4" /> {l("Stay safe", "নিরাপদ থাকুন")}</h3>
                <ReasonList items={SAFETY_TIPS} />
              </Panel>

              <Panel className="flex flex-col gap-4">
                <PanelTitle className="mb-0">{l("Meet your host", "আয়োজকের সাথে পরিচয়")}</PanelTitle>
                <div className="flex items-center gap-4">
                  {orgProfile ? <Link href={orgProfile} aria-hidden tabIndex={-1}><OrgAvatar id={ev.org} size="lg" /></Link> : <OrgAvatar id={ev.org} size="lg" />}
                  <div className="min-w-0">
                    {orgProfile ? (
                      <Link href={orgProfile}><OrgName id={ev.org} className="text-base font-semibold" /></Link>
                    ) : (
                      <OrgName id={ev.org} className="text-base font-semibold" />
                    )}
                    <p className="text-xs text-muted-foreground">{tx(l, org.kind)} · {l(`${org.pastEvents} past events · ${org.helpers.toLocaleString("en-US")} helpers`, `${num(org.pastEvents)}টি আগের ইভেন্ট · ${num(org.helpers.toLocaleString("en-US"))} জন সাহায্যকারী`)}</p>
                  </div>
                </div>
                <p className="text-sm text-muted-foreground">{hostAbout ?? tx(l, org.about)}</p>
                <div className="flex flex-wrap items-center gap-2">
                  {orgProfile && <BtnLink href={orgProfile} variant="secondary">{l("View profile", "প্রোফাইল দেখুন")}</BtnLink>}
                  {!hosting && <Btn variant="secondary" onClick={() => setTab("updates")}><Send /> {l("Ask a question", "প্রশ্ন করুন")}</Btn>}
                  <span className="text-xs text-muted-foreground">{l("Contact", "যোগাযোগ")}: {hostPhone ?? org.contact}</span>
                </div>
              </Panel>
            </>
          ) : (
            <>
              {hosting && <UpdateComposer ev={ev} avatar={<OrgAvatar id={ev.org} />} />}
              {updates.length === 0 && <Panel className="text-sm text-muted-foreground">{hosting ? l("Nothing posted yet. Share news, reminders or photos with the people coming.", "এখনো কিছু দেওয়া হয়নি। যারা আসছেন তাদের সাথে খবর, রিমাইন্ডার বা ছবি শেয়ার করুন।") : l("No updates yet. The organizer posts news here.", "এখনো কোনো আপডেট নেই। আয়োজক এখানে খবর দেন।")}</Panel>}
              {updates.map((u) => (
                <motion.article layout key={u.id ?? u.text.en} className="overflow-hidden rounded-[1.5rem] bg-card shadow-card">
                  <div className="p-5 pb-0">
                    <header className="flex items-center gap-3">
                      <OrgAvatar id={ev.org} />
                      <div className="min-w-0 flex-1">
                        <OrgName id={ev.org} className="text-sm font-semibold" />
                        <p className="text-xs text-muted-foreground">{l("Organizer", "আয়োজক")} · {tx(l, u.ago)}</p>
                      </div>
                      {u.pinned && <span className="inline-flex items-center gap-1 rounded-full bg-muted px-2.5 py-1 text-[11px] font-semibold"><Pin className="size-3" /> {l("Pinned", "পিন করা")}</span>}
                      {hosting && u.id && <PostMenu evId={ev.id} postId={u.id} pinned={u.pinned} />}
                    </header>
                    <p className="mt-3 text-[15px] leading-relaxed whitespace-pre-line">{tx(l, u.text)}</p>
                  </div>
                  {u.photo && (
                    // eslint-disable-next-line @next/next/no-img-element -- a local data URL, not a served image
                    <img src={u.photo} alt={l("Photo from the organizer", "আয়োজকের দেওয়া ছবি")} className="mt-3 max-h-[28rem] w-full object-cover" />
                  )}
                  <Thanks seed={u.id ? undefined : u.text.en} base={base} />
                </motion.article>
              ))}
              {!hosting && <AskOrganizer ev={ev} />}
            </>
          )}
        </div>

        <div className="flex flex-col gap-5 lg:col-span-5">
          <Panel className="flex flex-col gap-4">
            <PanelTitle className="mb-0" sub={l(`Forecast for ${shortWhen(ev).en}`, `${shortWhen(ev).bn}-এর পূর্বাভাস`)}>{l("Air at that time", "সে সময়ের বাতাস")}</PanelTitle>
            <div className="flex items-end gap-4">
              <span className="flex items-baseline gap-1.5">
                <span className="text-5xl font-semibold tracking-tight">{num(ev.forecast.aqi)}</span>
                <span className="text-sm text-muted-foreground">{l("AQI", "একিউআই")}</span>
              </span>
              <span className="flex flex-col gap-1 pb-1.5 text-sm">
                <span className="inline-flex items-center gap-1.5"><span aria-hidden className="size-2.5 rounded-full" style={{ background: aqiHex(ev.forecast.aqi) }} /> {l(cat.label, AQI_BN[cat.level])}</span>
                <span className="inline-flex items-center gap-1.5 text-muted-foreground"><Thermometer className="size-3.5" /> {num(ev.forecast.temp)} °C</span>
              </span>
            </div>
            {forYou?.decision === "cancel" && <UrgentCard />}
            {forYou && forYou.decision !== "cancel" && (
              <div className={cn("flex flex-col gap-2 rounded-2xl bg-muted/60 p-4 text-sm", HAIRLINE)}>
                <span className="flex flex-wrap items-center gap-2">{ev.date > TODAY ? l("For you at that time (forecast)", "সে সময় আপনার জন্য (পূর্বাভাস)") : l("For you at that time", "সে সময় আপনার জন্য")} <LevelPill level={forYou.level} className="text-xs" /></span>
                {staysIn(forYou.decision) ? (
                  <span className="text-base">{l("Risky for you then. You can help from home by sharing it.", "তখন আপনার জন্য ঝুঁকি আছে। বাসা থেকেই শেয়ার করে সাহায্য করতে পারেন।")}</span>
                ) : (
                  <span className="text-muted-foreground">{l("Fine for you to join. Take water and short breaks.", "আপনি যোগ দিতে পারেন। পানি সঙ্গে রাখুন আর মাঝে মাঝে বিরতি নিন।")}</span>
                )}
              </div>
            )}
          </Panel>

          <Panel className="flex flex-col gap-4">
            <PanelTitle className="mb-0">{l("Who's coming", "কারা আসছেন")}</PanelTitle>
            <div className="grid grid-cols-2 gap-3 text-center">
              <div className={cn("rounded-2xl bg-muted/60 py-3", HAIRLINE)}>
                <p className="text-2xl font-semibold tracking-tight">{num(who.count)}</p>
                <p className="text-xs text-muted-foreground">{l("Interested", "আগ্রহী")}</p>
              </div>
              <div className={cn("rounded-2xl bg-muted/60 py-3", HAIRLINE)}>
                <p className="text-2xl font-semibold tracking-tight">{ev.goal ? num(ev.goal) : "–"}</p>
                <p className="text-xs text-muted-foreground">{l("Helpers wanted", "সাহায্যকারী দরকার")}</p>
              </div>
            </div>
            <GoalBar ev={ev} count={who.count} />
            <InterestedPeople ev={ev} count={who.count} base={base} hosting={hosting} />
            <Btn variant="secondary" onClick={share} disabled={closed}><UserPlus /> {l("Bring a friend", "একজন বন্ধুকে আনুন")}</Btn>
            {who.going && (
              <button type="button" onClick={toggleReminder} className="inline-flex items-center gap-1.5 self-start text-sm" aria-pressed={reminder}>
                {reminder ? <Bell className="size-4" /> : <BellOff className="size-4" />} {reminder ? l("Reminder the evening before: on", "আগের সন্ধ্যার রিমাইন্ডার: চালু") : l("Reminder: off", "রিমাইন্ডার: বন্ধ")}
              </button>
            )}
          </Panel>

          <Panel className="flex flex-col overflow-hidden p-0">
            <MiniMap />
            <div className="flex flex-col gap-1 p-5">
              <p className="font-semibold">{tx(l, ev.place)}</p>
              <p className="text-xs text-muted-foreground">{l(`${t(ev.area)} · ${km.toFixed(1)} km away`, `${t(ev.area)} · ${num(km.toFixed(1))} কিমি দূরে`)}</p>
              <a href={`https://www.google.com/maps/search/?api=1&query=${ev.position[0]},${ev.position[1]}`} target="_blank" rel="noopener noreferrer" className={cn(btnClass("secondary", "sm"), "mt-3 self-start")}>
                <Navigation /> {l("Directions", "পথ দেখুন")}
              </a>
            </div>
          </Panel>

          {more.length > 0 && !owner && (
            <Panel className="flex flex-col gap-3">
              <PanelTitle className="mb-1">{l("More events near you", "কাছের আরও ইভেন্ট")}</PanelTitle>
              <ul className="flex flex-col gap-3">
                {more.map((x) => (
                  <li key={x.ev.id}>
                    <Link href={eventHref(base, x.ev)} className="group flex items-center gap-3 rounded-2xl p-1 transition-colors hover:bg-muted/60">
                      <EventCover ev={x.ev} status={x.status} variant="thumb" className="size-16 shrink-0" />
                      <span className="min-w-0">
                        <span className="block text-xs font-semibold text-muted-foreground">{tx(l, shortWhen(x.ev))}</span>
                        <span className="block truncate text-sm font-semibold">{tx(l, x.ev.title)}</span>
                        <span className="text-xs text-muted-foreground">{l(`${x.km.toFixed(1)} km · ${x.ev.interested} interested`, `${num(x.km.toFixed(1))} কিমি · ${num(x.ev.interested)} জন আগ্রহী`)}</span>
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
              <Link href={`${base}/events`} className="inline-flex items-center gap-1 self-start text-sm font-medium underline underline-offset-4">{l("See all events", "সব ইভেন্ট দেখুন")} <ArrowRight className="size-3.5" /></Link>
            </Panel>
          )}
        </div>
      </div>
    </div>
  );
}

/** The share sheet: an editable invite (no health data, never posted for you) and plain share links. */
function ShareSheet({ ev, url, onClose }: { ev: OrgEvent; url: string; onClose: () => void }) {
  const { lang } = useI18n();
  const l = useL();
  const toast = useToast();
  const [text, setText] = useState(() => invite(ev)[lang]);
  const links = shareLinks(url, text);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(`${text} ${url}`);
      toast(l("Copied", "কপি হয়েছে"), l("Paste it anywhere", "যেকোনো জায়গায় পেস্ট করুন"));
    } catch {
      toast(l("Couldn't copy", "কপি হয়নি"), url);
    }
  };
  return (
    <Panel className="flex flex-col gap-3">
      <PanelTitle className="mb-0" sub={l("Nothing is posted for you, and we don't track shares.", "আপনার হয়ে কিছু পোস্ট হয় না, আর শেয়ার ট্র্যাক করা হয় না।")}>{l("Invite friends", "বন্ধুদের আমন্ত্রণ জানান")}</PanelTitle>
      <label className="flex flex-col gap-1 text-sm">
        <span className="font-medium">{l("Your invite (edit before sharing)", "আপনার আমন্ত্রণ (শেয়ারের আগে বদলাতে পারেন)")}</span>
        <textarea className={cn(inputClass, "h-28 py-2")} value={text} onChange={(e) => setText(e.target.value)} />
      </label>
      <div className="flex flex-wrap gap-2">
        {([["Facebook", links.facebook], ["WhatsApp", links.whatsapp], ["Messenger", links.messenger], ["X", links.x]] as const).map(([name, href]) => (
          <a key={name} href={href} target="_blank" rel="noopener noreferrer" className={btnClass("secondary", "sm")}>{name}</a>
        ))}
        <Btn size="sm" variant="outline" onClick={copy}><Copy /> {l("Copy link", "লিংক কপি")}</Btn>
      </div>
      <button type="button" onClick={onClose} className="self-start text-xs font-medium underline underline-offset-4">{l("Close", "বন্ধ")}</button>
    </Panel>
  );
}

/** Home's "Near you" card (owner, 4 Dec 2026: last on Home, after Tomorrow). */
export function NearbyEventCard({ className }: { className?: string }) {
  const events = useAllEvents();
  const home = useHome("/dashboard");
  const near = nearestEvent(events, { home });
  const person = useOutdoorPerson();
  // Not offered when going would be risky for this person (task 1.2); it stays on the Events page
  return near && !staysIn(outdoorForEvent(person, near.ev).decision) ? <NearbyEvent item={near} className={className} /> : null;
}

function NearbyEvent({ item, className }: { item: ListedEvent; className?: string }) {
  const l = useL();
  const t = useTx();
  const { ev, status } = item;
  const who = useInterested(ev);
  return (
    <Link href={eventHref("/dashboard", ev)} className={cn("group grid overflow-hidden rounded-[1.5rem] bg-card shadow-card transition-all hover:-translate-y-0.5 hover:shadow-card-hover grid-cols-1 sm:grid-cols-[minmax(0,15rem)_minmax(0,1fr)]", className)}>
      <EventCover ev={ev} status={status} className="sm:aspect-auto sm:h-full sm:min-h-48" />
      <span className="flex min-w-0 flex-col gap-1.5 p-5">
        <span className="text-sm font-semibold">{l("Near you", "আপনার কাছে")} · {tx(l, cardWhen(ev))}</span>
        <span className="line-clamp-2 text-lg leading-snug font-semibold tracking-tight">{tx(l, ev.title)}</span>
        <span className="truncate text-sm text-muted-foreground">{tx(l, ev.place)}, {t(ev.area)}</span>
        <span className="mt-auto flex flex-wrap items-center justify-between gap-2 pt-2">
          <span className="flex items-center gap-2 text-sm text-muted-foreground"><Crowd going={who.going} /> <span>{who.short}</span></span>
          <span className="inline-flex items-center gap-1 text-sm font-semibold">{l("See event", "ইভেন্ট দেখুন")} <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" /></span>
        </span>
      </span>
    </Link>
  );
}

/** A whole event page; events posted in this browser open as /events/new?e=<id> (static export). */
export function EventPage({ id, base, personal, host }: { id: string; base: string; personal: boolean; host?: boolean }) {
  return (
    <Suspense>
      <EventPageInner id={id} base={base} personal={personal} host={host} />
    </Suspense>
  );
}

function EventPageInner({ id, base, personal, host }: { id: string; base: string; personal: boolean; host?: boolean }) {
  const params = useSearchParams();
  const realId = id === "new" ? (params.get("e") ?? "") : id;
  return <EventDetail id={realId} base={base} personal={personal} host={host} />;
}

/** The list page */
export function EventsPage({ base }: { base: string }) {
  const l = useL();
  return (
    <>
      <PageHeader eyebrow={l("Thursday 3 December", "বৃহস্পতিবার, ৩ ডিসেম্বর")} title={l("Discover events", "ইভেন্ট খুঁজুন")} subtitle={l("Clean-ups, tree planting and clean-air walks near you.", "আপনার কাছে পরিচ্ছন্নতা, বৃক্ষরোপণ আর নির্মল বাতাসের হাঁটা।")} />
      {base === "/dashboard" && <p className="mb-5 text-base">{l("You can also help from home by sharing an event.", "ইভেন্ট শেয়ার করে বাসা থেকেও সাহায্য করতে পারেন।")}</p>}
      <EventsScreen base={base} />
    </>
  );
}
