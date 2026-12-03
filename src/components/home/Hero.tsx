"use client";

// Homepage hero, with bevel.health's hero animation (owner, 3 Dec 2026): an 18.5-second loop
// in three chapters. In each one, three cards fly in from the left and disappear into the
// phone, three results fly out to the right, and the phone's screen slides to the next view.
// Timings and paths follow Bevel's own timeline; a CSS "tunnel" of light runs behind it all.
// Every number is sample data, computed with the same rules as the app.
import { useRef } from "react";
import Link from "next/link";
import { motion, useAnimationFrame, useInView, useMotionValue, useReducedMotion, useTransform, type MotionValue } from "motion/react";
import {
  ArrowRight, BadgeCheck, Camera, CheckCircle2, Circle, ClipboardList, Clock, Flag, Flame, Gift, HeartPulse, MapPin,
  NotebookPen, Radio, Send, ShieldCheck, Stethoscope, Users,
} from "lucide-react";
import { HeroPanel, PhoneMockup } from "@/components/site";
import { SampleDataBadge } from "@/components/SampleDataBadge";
import { LevelPill } from "@/components/DangerMeter";
import { computeEffectiveAqi, type LevelId } from "@/lib/risk";
import { LEVEL_BN } from "@/lib/levels";
import { bnDigits, useI18n, useL, useNum, useTx } from "@/lib/i18n";
import { DATA_BN } from "@/locales/data-bn";
import { cn } from "@/lib/utils";
import rules from "@/data/risk-rules.json";
import aqiData from "@/data/aqi.json";
import planToday from "@/data/plan-today.json";
import carePlan from "@/data/care-plan.json";
import reports from "@/data/reports.json";

/* ---------- Sample facts, computed ---------- */

const NOW = aqiData.today;
const ASTHMA = rules.demoProfiles.asthmaPatient.healthFactor;
const ME = computeEffectiveAqi({ aqi: NOW.aqi, healthFactor: ASTHMA });
const MASKED = computeEffectiveAqi({ aqi: NOW.aqi, healthFactor: ASTHMA, protection: "n95" });
const TASKS = planToday.tasks;
const DONE_TODAY = 2; // sample: the two morning tasks are ticked on the phone
const NEXT_CHECKPOINT = carePlan.checkpoints.find((c) => c.day > carePlan.today)?.day;
const REPORT = reports.reports[0];
const RESOLVED = reports.reports.find((r) => "resolved" in r && r.resolved);
const HOTSPOT = reports.hotspots.find((h) => h.name === REPORT.location);
const place = (s: string) => s.split(",")[0];
const B = (s: string) => DATA_BN[s] ?? bnDigits(s); // the sample data's words in Bangla

/* ---------- Bevel's timeline (seconds) ---------- */

const LOOP = 18.5;
const FLY = 3.13;
const quadInOut = (p: number) => (p < 0.5 ? 2 * p * p : 1 - (-2 * p + 2) ** 2 / 2);
const quadIn = (p: number) => p * p;
const quartInOut = (p: number) => (p < 0.5 ? 8 * p ** 4 : 1 - (-2 * p + 2) ** 4 / 2);
const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const lerp = (a: number, b: number, p: number) => a + (b - a) * p;

type Card = { icon?: React.ComponentType<{ className?: string }>; level?: LevelId; label: string; value: string; /** Bangla label and value */ bn: [string, string] };
type Flight = Card & { lane: "in" | "out"; at: number; scale: [number, number]; y: [number, number]; rotate: [number, number]; ease: (p: number) => number };

const FLIGHTS: Flight[] = [
  // Chapter 1: today's air, read for you
  { lane: "in", at: 0, scale: [1, 0.8], y: [-35, 0], rotate: [12, 2], ease: quadInOut, icon: Radio, label: "Station reading", value: `AQI ${NOW.aqi} · ${NOW.mainPollutant}`, bn: ["স্টেশনের রিডিং", `একিউআই ${bnDigits(NOW.aqi)} · ${B(NOW.mainPollutant)}`] },
  { lane: "in", at: 0.65, scale: [1, 0.8], y: [38, 0], rotate: [-21, -2], ease: quadInOut, icon: HeartPulse, label: "Your profile", value: `Asthma · ×${ASTHMA}`, bn: ["আপনার প্রোফাইল", `হাঁপানি · ×${bnDigits(ASTHMA)}`] },
  { lane: "out", at: 0.81, scale: [1, 0.8], y: [0, -30], rotate: [-13, 0], ease: quadIn, level: ME.level.id, label: "For you today", value: `${ME.effectiveAqi}`, bn: ["আজ আপনার জন্য", bnDigits(ME.effectiveAqi)] },
  { lane: "in", at: 1.32, scale: [1.2, 1], y: [12, 0], rotate: [-3, -1], ease: quadInOut, icon: MapPin, label: "Your area", value: NOW.area, bn: ["আপনার এলাকা", B(NOW.area)] },
  { lane: "out", at: 1.34, scale: [0.8, 1], y: [0, 38], rotate: [2, 12], ease: quadIn, icon: ShieldCheck, label: "With a fitted N95", value: `${MASKED.effectiveAqi} · ${MASKED.level.label}`, bn: ["ঠিকমতো N95 পরলে", `${bnDigits(MASKED.effectiveAqi)} · ${LEVEL_BN[MASKED.level.id]}`] },
  { lane: "out", at: 2, scale: [0.8, 1], y: [0, 7], rotate: [0, 6], ease: quadIn, icon: Clock, label: "Best time out", value: "1 PM – 3 PM", bn: ["বের হওয়ার ভালো সময়", B("1 PM – 3 PM")] },
  // Chapter 2: a plan with your doctor
  { lane: "in", at: 5.45, scale: [1, 0.8], y: [-35, 0], rotate: [12, 2], ease: quadInOut, icon: Stethoscope, label: "Your doctor's plan", value: planToday.level, bn: ["ডাক্তারের দেওয়া প্ল্যান", B(planToday.level)] },
  { lane: "in", at: 6.1, scale: [1, 0.8], y: [38, 0], rotate: [-12, -2], ease: quadInOut, icon: ClipboardList, label: TASKS[1].time, value: "Morning peak flow", bn: [B(TASKS[1].time), "সকালের পিক-ফ্লো"] },
  { lane: "in", at: 6.26, scale: [1, 0.8], y: [0, -20], rotate: [-10, 2], ease: quadIn, icon: NotebookPen, label: "Check-in", value: "Breathing as usual", bn: ["চেক-ইন", "শ্বাস স্বাভাবিক"] },
  { lane: "out", at: 6.77, scale: [0.8, 1], y: [12, 0], rotate: [-3, 0], ease: quadInOut, icon: CheckCircle2, label: "Task done", value: "Morning check-in", bn: ["কাজ শেষ", "সকালের চেক-ইন"] },
  { lane: "out", at: 6.79, scale: [0.8, 1], y: [0, 38], rotate: [2, 12], ease: quadIn, icon: Gift, label: "Green points", value: "110 of 100 · follow-up free", bn: ["গ্রিন পয়েন্ট", "১১০/১০০ · ফলো-আপ ফ্রি"] },
  { lane: "out", at: 7.44, scale: [0.8, 1.2], y: [0, -20], rotate: [-13, -9], ease: quadIn, icon: Flag, label: "Next checkpoint", value: `Day ${NEXT_CHECKPOINT}`, bn: ["পরের চেকপয়েন্ট", `${bnDigits(NEXT_CHECKPOINT ?? "")}তম দিন`] },
  // Chapter 3: cleaner air for everyone
  { lane: "in", at: 11.56, scale: [0.8, 1], y: [-35, 0], rotate: [12, 2], ease: quadInOut, icon: Camera, label: "New report", value: REPORT.category, bn: ["নতুন রিপোর্ট", B(REPORT.category)] },
  { lane: "in", at: 12.21, scale: [0.8, 1], y: [38, 0], rotate: [-12, -2], ease: quadInOut, icon: MapPin, label: "Where", value: place(REPORT.location), bn: ["কোথায়", B(place(REPORT.location))] },
  { lane: "in", at: 12.37, scale: [0.8, 1.2], y: [0, 0], rotate: [0, 0], ease: quadIn, icon: Users, label: "Neighbours", value: `${REPORT.meToo} × “me too”`, bn: ["প্রতিবেশীরা", `আরও ${bnDigits(REPORT.meToo)} জন দেখেছেন`] },
  { lane: "out", at: 13.71, scale: [0.8, 1], y: [0, 30], rotate: [2, 11], ease: quadIn, icon: Send, label: "Forwarded to", value: "City corporation team", bn: ["পাঠানো হয়েছে", "সিটি কর্পোরেশনের টিমে"] },
  { lane: "out", at: 13.83, scale: [0.8, 1], y: [0, -24], rotate: [-3, -11], ease: quadInOut, icon: Flame, label: "Hotspot", value: `${HOTSPOT?.priority ?? "Medium"} priority`, bn: ["হটস্পট", `${B(HOTSPOT?.priority ?? "Medium")} অগ্রাধিকার`] },
  { lane: "out", at: 14.37, scale: [0.8, 1], y: [0, 0], rotate: [0, 1], ease: quadIn, icon: BadgeCheck, label: RESOLVED ? place(RESOLVED.location) : "Earlier report", value: "Resolved", bn: [RESOLVED ? B(place(RESOLVED.location)) : "আগের রিপোর্ট", "সমাধান হয়েছে"] },
];

/** Where each phone screen sits (in screen widths; 0 = showing) at time t. Slides follow Bevel's. */
function screenX(i: number, t: number) {
  const slide = (from: number, to: number, at: number, dur: number) => (t <= at ? from : t >= at + dur ? to : lerp(from, to, quartInOut((t - at) / dur)));
  if (i === 0) {
    if (t < 11) return slide(0, -1, 5.65, 1.23);
    if (t < 17.29) return -2;
    return slide(1, 0, 17.38, 1.09); // jumps round to the right, then slides back in to close the loop
  }
  if (i === 1) return t < 11 ? slide(1, 0, 5.65, 1.23) : slide(0, -1, 11.83, 1.33);
  if (t < 11) return slide(2, 1, 5.65, 1.23);
  return t < 17 ? slide(1, 0, 11.83, 1.33) : slide(0, -1, 17.38, 1.09);
}

/* ---------- Pieces ---------- */

function FlowCard({ card }: { card: Card }) {
  const { lang } = useI18n();
  const [label, value] = lang === "bn" ? card.bn : [card.label, card.value];
  const Icon = card.icon;
  return (
    <div className="flex w-56 items-center gap-3 rounded-2xl bg-card px-3.5 py-3 text-left shadow-[0_14px_34px_-14px_rgb(31_32_37/0.3)] ring-1 ring-black/[0.04]">
      {card.level ? (
        <LevelPill level={card.level} className="shrink-0 px-2 py-0.5 text-xs" />
      ) : Icon ? (
        <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-secondary text-primary"><Icon className="size-4.5" /></span>
      ) : null}
      <span className="min-w-0 leading-tight">
        <span className="block truncate text-xs text-muted-foreground">{label}</span>
        <span className="block truncate text-sm font-semibold tracking-tight">{value}</span>
      </span>
    </div>
  );
}

function Flying({ flight, t }: { flight: Flight; t: MotionValue<number> }) {
  const p = (v: number) => flight.ease(clamp01((v - flight.at) / FLY));
  const raw = (v: number) => clamp01((v - flight.at) / FLY);
  const x = useTransform(t, (v) => `${lerp(-75, 75, p(v))}%`);
  const y = useTransform(t, (v) => `${lerp(flight.y[0], flight.y[1], p(v))}%`);
  const rotate = useTransform(t, (v) => lerp(flight.rotate[0], flight.rotate[1], p(v)));
  const scale = useTransform(t, (v) => lerp(flight.scale[0], flight.scale[1], p(v)));
  // Visible only while in flight, with soft fades at both ends
  const opacity = useTransform(t, (v) => {
    const q = raw(v);
    if (q <= 0 || q >= 1) return 0;
    return Math.min(1, q / 0.12, (1 - q) / 0.12);
  });
  return (
    <motion.div className="absolute inset-0 flex items-center justify-center" style={{ x, y, rotate, scale, opacity }}>
      <FlowCard card={flight} />
    </motion.div>
  );
}

function Lane({ lane, t }: { lane: "in" | "out"; t: MotionValue<number> }) {
  // Cards fade in at the outer edge and vanish behind the phone at the inner one.
  const mask = lane === "in" ? "linear-gradient(90deg, transparent, #000 22%)" : "linear-gradient(270deg, transparent, #000 22%)";
  return (
    <div className="relative h-full w-[45%] overflow-hidden" style={{ maskImage: mask, WebkitMaskImage: mask }}>
      {FLIGHTS.filter((f) => f.lane === lane).map((f) => <Flying key={`${f.at}-${f.label}`} flight={f} t={t} />)}
    </div>
  );
}

/** Bevel's tunnel video, redrawn in CSS: a pastel horizon with light streaks rushing outward. */
const STREAKS = [
  { dir: -1, y: "-9vh", dur: 2.8, delay: 0, c: "rgb(255 255 255 / 0.95)" },
  { dir: 1, y: "-7vh", dur: 3.2, delay: 0.4, c: "rgb(255 255 255 / 0.95)" },
  { dir: -1, y: "5vh", dur: 3.6, delay: 0.9, c: "rgb(120 214 226 / 0.9)" },
  { dir: 1, y: "8vh", dur: 2.9, delay: 1.3, c: "rgb(120 214 226 / 0.9)" },
  { dir: -1, y: "-3vh", dur: 3.1, delay: 1.7, c: "rgb(255 180 205 / 0.9)" },
  { dir: 1, y: "2vh", dur: 3.4, delay: 2.1, c: "rgb(255 180 205 / 0.9)" },
  { dir: -1, y: "11vh", dur: 3.9, delay: 0.6, c: "rgb(150 232 196 / 0.9)" },
  { dir: 1, y: "-12vh", dur: 3.7, delay: 1.1, c: "rgb(255 255 255 / 0.9)" },
  { dir: -1, y: "-14vh", dur: 4.1, delay: 2.4, c: "rgb(255 255 255 / 0.85)" },
  { dir: 1, y: "13vh", dur: 4, delay: 2.8, c: "rgb(150 232 196 / 0.9)" },
  { dir: -1, y: "1vh", dur: 2.6, delay: 3.1, c: "rgb(255 255 255 / 0.95)" },
  { dir: 1, y: "-2vh", dur: 2.7, delay: 3.4, c: "rgb(120 214 226 / 0.9)" },
];
const BAND =
  "linear-gradient(180deg, transparent 0%, rgb(255 190 210 / 0.55) 30%, rgb(140 212 236 / 0.62) 50%, rgb(160 236 206 / 0.55) 66%, rgb(255 236 200 / 0.3) 80%, transparent 100%)";
const EDGE_FADE = "linear-gradient(90deg, transparent, #000 10% 90%, transparent)";

function Tunnel() {
  return (
    <div aria-hidden className="pointer-events-none absolute inset-x-0 top-[34%] h-[70%] -translate-y-1/2" style={{ maskImage: EDGE_FADE, WebkitMaskImage: EDGE_FADE }}>
      {/* Bow-tie glow: narrow at the centre, flaring out to both edges (blurred after clipping) */}
      <div className="absolute inset-0" style={{ filter: "blur(26px)" }}>
        <div className="absolute inset-0" style={{ background: BAND, clipPath: "polygon(0 4%, 50% 40%, 100% 4%, 100% 96%, 50% 60%, 0 96%)" }} />
      </div>
      {/* The bright horizon line */}
      <div className="absolute inset-x-[6%] top-1/2 h-px -translate-y-1/2 bg-white/90 blur-[1px]" />
      {STREAKS.map((s, i) => (
        <span
          key={i}
          className="tunnel-streak"
          style={{ "--dir": s.dir, "--y": s.y, "--dur": `${s.dur}s`, "--delay": `${s.delay}s`, "--c": s.c } as React.CSSProperties}
        />
      ))}
    </div>
  );
}

/* ---------- Phone screens ---------- */

function ScreenHeader({ children }: { children: React.ReactNode }) {
  const l = useL();
  return (
    <div className="flex items-center justify-between px-1 text-[11px] font-medium text-muted-foreground">
      {children}
      <span>{l("Sample", "নমুনা")}</span>
    </div>
  );
}

function LevelScreen() {
  const l = useL();
  const n = useNum();
  const tx = useTx();
  return (
    <>
      <ScreenHeader><span className="inline-flex items-center gap-1"><MapPin className="size-3" /> {tx(NOW.area)} · {l("now", "এখন")}</span></ScreenHeader>
      <div className="rounded-2xl bg-card p-4 shadow-card">
        <div className="text-xs text-muted-foreground">{l("Your level today", "আজ আপনার ঝুঁকি")}</div>
        <div className="mt-1 flex items-end justify-between gap-3">
          <span className="text-5xl leading-none font-semibold tracking-tight">{n(ME.effectiveAqi)}</span>
          <LevelPill level={ME.level} className="px-2.5 py-0.5 text-xs" />
        </div>
        <div className="mt-2 text-[11px] text-muted-foreground tabular-nums">
          {l(`AQI ${NOW.aqi} × ${ASTHMA} (asthma) = ${ME.effectiveAqi}`, `একিউআই ${n(NOW.aqi)} × ${n(ASTHMA)} (হাঁপানি) = ${n(ME.effectiveAqi)}`)}
        </div>
      </div>
      <div className="flex items-center justify-between gap-3 rounded-2xl bg-card p-3.5 shadow-card">
        <span className="flex items-center gap-2 text-sm"><ShieldCheck className="size-4 text-primary" /> {l("With a fitted N95", "ঠিকমতো N95 পরলে")}</span>
        <span className="flex items-center gap-2">
          <span className="text-sm font-semibold">{n(MASKED.effectiveAqi)}</span>
          <LevelPill level={MASKED.level} className="px-2 py-0.5 text-[11px]" />
        </span>
      </div>
      <div className="flex items-center gap-2.5 rounded-2xl bg-ink p-3.5 text-sm text-ink-foreground">
        <Clock className="size-4 shrink-0" /> {l("Best time out:", "বের হওয়ার ভালো সময়:")} <b className="font-semibold">{tx("1 PM – 3 PM")}</b>
      </div>
    </>
  );
}

function PlanScreen() {
  const l = useL();
  const n = useNum();
  const tx = useTx();
  return (
    <>
      <ScreenHeader><span>{l(`Day ${planToday.day}`, `${n(planToday.day)}তম দিন`)} · {tx(planToday.level)}</span></ScreenHeader>
      <div className="px-1 text-lg font-semibold tracking-tight">{l("Today's plan", "আজকের প্ল্যান")}</div>
      <ul className="flex flex-col gap-2">
        {TASKS.slice(0, 4).map((task, i) => (
          <li key={task.id} className="flex items-center gap-2.5 rounded-2xl bg-card px-3.5 py-3 shadow-card">
            {i < DONE_TODAY ? <CheckCircle2 className="size-4.5 shrink-0 text-primary" /> : <Circle className="size-4.5 shrink-0 text-muted-foreground/50" />}
            <span className="min-w-0 flex-1">
              <span className={cn("block truncate text-[13px] font-medium", i < DONE_TODAY && "text-muted-foreground line-through")}>{tx(task.title)}</span>
              <span className="block text-[11px] text-muted-foreground">{tx(task.time)}</span>
            </span>
          </li>
        ))}
      </ul>
      <div className="rounded-2xl bg-card p-3.5 shadow-card">
        <div className="flex justify-between text-xs">
          <span className="font-medium">{l("Today", "আজ")}</span>
          <span className="text-muted-foreground">{l(`${DONE_TODAY} of ${TASKS.length} done`, `${n(TASKS.length)}টার মধ্যে ${n(DONE_TODAY)}টা শেষ`)}</span>
        </div>
        <div className="mt-2 h-1.5 rounded-full bg-muted"><div className="h-full rounded-full bg-primary" style={{ width: `${(DONE_TODAY / TASKS.length) * 100}%` }} /></div>
      </div>
    </>
  );
}

function ReportScreen() {
  const l = useL();
  const n = useNum();
  const tx = useTx();
  return (
    <>
      <ScreenHeader><span>{l("Your report", "আপনার রিপোর্ট")}</span></ScreenHeader>
      <div className="rounded-2xl bg-card p-4 shadow-card">
        <div className="flex items-center gap-2 text-sm font-semibold"><Camera className="size-4 text-primary" /> {tx(REPORT.category)}</div>
        <div className="mt-1 text-xs text-muted-foreground">{tx(REPORT.location)}</div>
        <div className="mt-1 text-[11px] text-muted-foreground tabular-nums">
          {REPORT.id} · {l(`${REPORT.meToo} × “me too”`, `আরও ${n(REPORT.meToo)} জন দেখেছেন`)}
        </div>
      </div>
      <ol className="flex flex-col gap-0 rounded-2xl bg-card p-4 shadow-card">
        {reports.statusSteps.map((step, i) => {
          const done = i <= REPORT.step;
          return (
            <li key={step} className="flex gap-3">
              <span className="flex flex-col items-center">
                <span className={cn("mt-0.5 size-3 rounded-full", done ? "bg-primary" : "border-2 border-muted-foreground/30")} />
                {i < reports.statusSteps.length - 1 && <span className={cn("w-px flex-1", done && i < REPORT.step ? "bg-primary" : "bg-border")} />}
              </span>
              <span className={cn("pb-3 text-[13px]", done ? "font-medium" : "text-muted-foreground")}>{tx(step)}</span>
            </li>
          );
        })}
      </ol>
    </>
  );
}

const SCREENS = [LevelScreen, PlanScreen, ReportScreen];

function PhoneScreens({ t }: { t: MotionValue<number> }) {
  return (
    // text-left: the hero panel centres its text, the phone's screens don't
    <div className="absolute inset-0 overflow-hidden text-left">
      {SCREENS.map((Screen, i) => (
        <PhoneScreen key={i} i={i} t={t}>
          <Screen />
        </PhoneScreen>
      ))}
    </div>
  );
}

function PhoneScreen({ i, t, children }: { i: number; t: MotionValue<number>; children: React.ReactNode }) {
  const x = useTransform(t, (v) => `${screenX(i, v) * 100}%`);
  return (
    <motion.div className="absolute inset-0 flex flex-col gap-2.5 px-3.5 pt-12 pb-6" style={{ x }}>
      {children}
    </motion.div>
  );
}

/* ---------- Hero ---------- */

const EASE = [0.22, 1, 0.36, 1] as const;
const STAGE_FADE = "linear-gradient(#000 63%, transparent)";

export function Hero() {
  const l = useL();
  const stage = useRef<HTMLDivElement>(null);
  const inView = useInView(stage);
  const reduce = useReducedMotion();
  const t = useMotionValue(0);
  useAnimationFrame((_, delta) => {
    if (!inView || reduce) return;
    t.set((t.get() + Math.min(delta, 100) / 1000) % LOOP);
  });

  return (
    // -mt-20 slides the panel up under the floating navbar, leaving Bevel's 0.5rem gap at the top.
    <HeroPanel className="-mt-20 flex min-h-[calc(100svh-1rem)] flex-col items-center pt-32 text-center sm:pt-36">
      <motion.div
        initial={{ opacity: 0, y: 24 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.7, ease: EASE }}
        className="container-wide relative z-10 flex flex-col items-center gap-6"
      >
        <div className="flex flex-wrap items-center justify-center gap-2">
          <span className="frost inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-sm font-medium shadow-card">
            <span className="size-2 rounded-full bg-leaf" /> {l("Personal air-health for Dhaka", "ঢাকার বাতাস, আপনার শরীরের মাপে")}
          </span>
          <SampleDataBadge frost />
        </div>
        <h1 className="text-display max-w-4xl text-balance">
          {l("Same air. Different risk.", "বাতাস একই, ঝুঁকি আলাদা।")} <span className="text-primary">{l("Know yours.", "জেনে নিন আপনারটা।")}</span>
        </h1>
        <p className="text-lead max-w-2xl text-muted-foreground">
          {l(
            "Everyone in Dhaka sees the same AQI, but a child with asthma and a healthy jogger face very different danger. AirSense turns today's air into a personal level and a short plan you can act on.",
            "ঢাকায় সবাই একই একিউআই দেখেন, কিন্তু হাঁপানিতে ভোগা একটা শিশু আর রোজ সকালে দৌড়ানো একজন সুস্থ মানুষের ঝুঁকি এক নয়। AirSense আজকের বাতাস দেখে বলে দেয় আপনার ঝুঁকি কতটা, সাথে দেয় ছোট একটা প্ল্যান, যা মেনে চলা সহজ।",
          )}
        </p>
        <div className="flex flex-wrap justify-center gap-3">
          <Link href="#live" className="btn-ink">{l("See today's air", "আজকের বাতাস দেখুন")} <ArrowRight className="size-4" /></Link>
          <Link href="/signup" className="btn-outline">{l("Create free account", "ফ্রি অ্যাকাউন্ট খুলুন")}</Link>
        </div>
        <p className="text-sm text-muted-foreground">{l("Health information, not a diagnosis.", "এটা স্বাস্থ্যবিষয়ক তথ্য, রোগ নির্ণয় নয়।")}</p>
      </motion.div>

      {/* Stage: tunnel behind, card lanes on both sides, the phone in front; fades into the panel */}
      <div
        ref={stage}
        className="relative mt-6 w-full overflow-hidden"
        style={{ height: "clamp(34rem, 52vw, 46rem)", maskImage: STAGE_FADE, WebkitMaskImage: STAGE_FADE }}
      >
        <Tunnel />
        <div aria-hidden className="absolute inset-x-0 top-[11%] mx-auto hidden h-[46%] max-w-6xl justify-between px-4 md:flex">
          <Lane lane="in" t={t} />
          <Lane lane="out" t={t} />
        </div>
        <motion.div
          className="relative z-10 pt-14"
          initial={{ opacity: 0, y: "10%" }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.9, delay: 0.2, ease: EASE }}
        >
          <PhoneMockup className="w-[min(23rem,78vw)]">
            <PhoneScreens t={t} />
          </PhoneMockup>
        </motion.div>
      </div>
    </HeroPanel>
  );
}
