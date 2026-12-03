"use client";

// Homepage #how-it-works, after bevel.health's auto-playing feature tabs: three steps, each
// with a progress ring, and a large glow card that shows the step. The phone appears in the
// hero only (owner, 3 Dec 2026), so each step here gets its own visual: a profile card,
// the Danger Meter, and the plan's progress.
import { useEffect, useRef, useState } from "react";
import { AnimatePresence, animate, motion, useInView, useMotionValue, useReducedMotion, useTransform, type MotionValue } from "motion/react";
import { Pause, Play, MapPin, Pill, Check, Flag } from "lucide-react";
import { Section, SectionHeading, GlowCard, type GlowTone } from "@/components/site";
import { DangerMeter } from "@/components/DangerMeter";
import { TaskProgressBar, PointsBar } from "@/components/ProgressBars";
import { computeEffectiveAqi } from "@/lib/risk";
import { cn } from "@/lib/utils";
import { useL, useNum, useTx } from "@/lib/i18n";
import rules from "@/data/risk-rules.json";
import aqiData from "@/data/aqi.json";
import carePlan from "@/data/care-plan.json";

const DURATION = 6; // seconds per step
const R = 10;
const C = 2 * Math.PI * R;
const AQI = aqiData.today.aqi;
const ASTHMA = rules.demoProfiles.asthmaPatient.healthFactor;
const ME = computeEffectiveAqi({ aqi: AQI, healthFactor: ASTHMA });
const EASE = [0.22, 1, 0.36, 1] as const;

function Chips({ items, on }: { items: [string, string][]; on: string[] }) {
  const l = useL();
  return (
    <div className="flex flex-wrap gap-1.5">
      {items.map(([c, bn]) => (
        <span
          key={c}
          className={cn(
            "inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-medium",
            on.includes(c) ? "bg-ink text-ink-foreground" : "bg-muted text-muted-foreground",
          )}
        >
          {on.includes(c) && <Check className="size-3" />} {l(c, bn)}
        </span>
      ))}
    </div>
  );
}

function ProfileVisual() {
  const l = useL();
  const tx = useTx();
  return (
    <div className="w-full max-w-sm rounded-[1.5rem] bg-card p-6 text-left shadow-[0_24px_60px_-28px_rgb(31_32_37/0.35)]">
      <div className="text-card-title">{l("Your profile", "আপনার প্রোফাইল")}</div>
      <p className="mt-1 text-sm text-muted-foreground">{l("Everything here is optional.", "কোনোটাই বাধ্যতামূলক নয়।")}</p>
      <div className="mt-5 flex flex-col gap-4">
        <div>
          <div className="text-xs text-muted-foreground">{l("Area", "এলাকা")}</div>
          <div className="mt-1 inline-flex items-center gap-1.5 font-medium"><MapPin className="size-4 text-primary" /> {tx(aqiData.today.area)}</div>
        </div>
        <div>
          <div className="mb-1.5 text-xs text-muted-foreground">{l("Breathing condition", "শ্বাসের সমস্যা")}</div>
          <Chips items={[["Asthma", "হাঁপানি"], ["COPD", "সিওপিডি"], ["None", "নেই"]]} on={["Asthma"]} />
        </div>
        <div>
          <div className="mb-1.5 text-xs text-muted-foreground">{l("Triggers", "কীসে সমস্যা বাড়ে")}</div>
          <Chips items={[["Dust", "ধুলা"], ["Smoke", "ধোঁয়া"], ["Pollen", "ফুলের রেণু"], ["Cold air", "ঠান্ডা বাতাস"]]} on={["Dust", "Smoke"]} />
        </div>
        <div>
          <div className="text-xs text-muted-foreground">{l("Medicine from your doctor", "ডাক্তারের দেওয়া ওষুধ")}</div>
          <div className="mt-1 inline-flex items-center gap-1.5 text-sm font-medium"><Pill className="size-4 text-primary" /> {l("Reliever inhaler", "রিলিভার ইনহেলার")}</div>
        </div>
      </div>
    </div>
  );
}

function LevelVisual() {
  const l = useL();
  const n = useNum();
  return (
    <div className="w-full max-w-sm rounded-[1.5rem] bg-card p-6 shadow-[0_24px_60px_-28px_rgb(31_32_37/0.35)]">
      <DangerMeter value={ME.effectiveAqi} level={ME.level} />
      <div className="mt-4 flex items-center justify-center gap-2 text-sm text-muted-foreground tabular-nums">
        <span className="rounded-full bg-muted px-2.5 py-1">{l("AQI", "একিউআই")} {n(AQI)}</span>×
        <span className="rounded-full bg-muted px-2.5 py-1">{l("asthma", "হাঁপানি")} {n(ASTHMA)}</span>=
        <span className="rounded-full bg-ink px-2.5 py-1 font-semibold text-ink-foreground">{n(ME.effectiveAqi)}</span>
      </div>
    </div>
  );
}

function PlanVisual() {
  const l = useL();
  const n = useNum();
  const cps = carePlan.checkpoints;
  return (
    <div className="flex w-full max-w-sm flex-col gap-3">
      <div className="rounded-[1.5rem] bg-card p-5 shadow-[0_24px_60px_-28px_rgb(31_32_37/0.35)]">
        <TaskProgressBar
          label={l("Doctor's tasks", "ডাক্তারের দেওয়া কাজ")}
          done={carePlan.totals.done}
          total={carePlan.totals.total}
          detail={l(
            `${carePlan.totals.done} of ${carePlan.totals.total} · ${carePlan.totals.percent}%`,
            `${n(carePlan.totals.total)}টার মধ্যে ${n(carePlan.totals.done)}টা · ${n(carePlan.totals.percent)}%`,
          )}
        />
      </div>
      <div className="rounded-[1.5rem] bg-card p-5 shadow-[0_24px_60px_-28px_rgb(31_32_37/0.35)]">
        <PointsBar earned={110} needed={100} />
      </div>
      <div className="rounded-[1.5rem] bg-card p-5 text-left shadow-[0_24px_60px_-28px_rgb(31_32_37/0.35)]">
        <div className="mb-3 flex items-center gap-2 text-sm font-medium"><Flag className="size-4 text-primary" /> {l("Checkpoints", "চেকপয়েন্ট")}</div>
        <ol className="flex items-center gap-2">
          {[...cps.map((c) => c.day), 30].filter((d, i, a) => a.indexOf(d) === i).map((day) => {
            const done = day <= carePlan.today;
            return (
              <li key={day} className="flex flex-1 flex-col items-center gap-1.5">
                <span className={cn("grid size-8 place-items-center rounded-full text-xs font-semibold", done ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground")}>
                  {done ? <Check className="size-4" /> : n(day)}
                </span>
                <span className="text-[11px] text-muted-foreground">{l(`Day ${day}`, `${n(day)}তম দিন`)}</span>
              </li>
            );
          })}
        </ol>
      </div>
    </div>
  );
}

const STEPS: { title: string; text: string; bn: [string, string]; tone: GlowTone; Visual: () => React.ReactNode }[] = [
  {
    title: "Tell us a little about you",
    text: "Your area and, if you like, your condition, triggers and medicine. Everything is optional.",
    bn: ["আপনার সম্পর্কে একটু জানান", "আপনার এলাকা, আর চাইলে আপনার অসুখ, কীসে সমস্যা বাড়ে আর কী ওষুধ খান। কোনোটাই বাধ্যতামূলক নয়।"],
    tone: "teal",
    Visual: ProfileVisual,
  },
  {
    title: "See your personal level",
    text: "Today's AQI × your health factor gives your own level on the Danger Meter, with a short plan.",
    bn: ["দেখুন আপনার ঝুঁকি কতটা", "আজকের একিউআই × আপনার স্বাস্থ্যঝুঁকির মান = ঝুঁকি মিটারে আপনার নিজের মাত্রা, সাথে ছোট একটা প্ল্যান।"],
    tone: "orange",
    Visual: LevelVisual,
  },
  {
    title: "Follow a plan with your doctor",
    text: "Small daily tasks, checkpoints, and a Day-30 review with your doctor.",
    bn: ["ডাক্তারের সাথে প্ল্যান মেনে চলুন", "রোজ ছোট ছোট কাজ, মাঝে মাঝে চেকপয়েন্ট, আর ৩০ দিন পর ডাক্তারের সাথে রিভিউ।"],
    tone: "lilac",
    Visual: PlanVisual,
  },
];

function Ring({ progress, state }: { progress: MotionValue<number>; state: "active" | "done" | "idle" }) {
  const offset = useTransform(progress, (v) => C * (1 - v));
  return (
    <svg viewBox="0 0 24 24" className="size-6 shrink-0 -rotate-90" aria-hidden>
      <circle cx="12" cy="12" r={R} fill="none" stroke="currentColor" strokeOpacity={0.15} strokeWidth="2.5" />
      {state === "active" ? (
        <motion.circle cx="12" cy="12" r={R} fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeDasharray={C} style={{ strokeDashoffset: offset }} />
      ) : state === "done" ? (
        <circle cx="12" cy="12" r={R} fill="none" stroke="currentColor" strokeWidth="2.5" />
      ) : null}
    </svg>
  );
}

export function HowItWorks() {
  const l = useL();
  const [active, setActive] = useState(0);
  const [playing, setPlaying] = useState(true);
  const progress = useMotionValue(0);
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { margin: "-20% 0px" });
  const reduce = useReducedMotion();
  const running = playing && inView && !reduce;

  useEffect(() => {
    if (!running) return;
    const controls = animate(progress, 1, {
      duration: DURATION * (1 - progress.get()),
      ease: "linear",
      onComplete: () => {
        progress.set(0);
        setActive((a) => (a + 1) % STEPS.length);
      },
    });
    return () => controls.stop();
  }, [active, running, progress]);

  const pick = (i: number) => {
    progress.set(0);
    setActive(i);
  };

  const { Visual } = STEPS[active];

  return (
    <Section id="how-it-works" flush>
      <div ref={ref} className="grid grid-cols-1 items-center gap-12 lg:grid-cols-2 lg:gap-20">
        <div>
          <SectionHeading
            className="mb-10 lg:mb-12"
            eyebrow={l("How it works", "যেভাবে কাজ করে")}
            title={l("From one AQI number to a plan that fits you", "একটা একিউআই সংখ্যা থেকে আপনার মাপের প্ল্যান")}
          />
          <ol className="flex flex-col gap-2">
            {STEPS.map((s, i) => {
              const on = i === active;
              return (
                <li key={s.title}>
                  <button
                    type="button"
                    onClick={() => pick(i)}
                    aria-current={on ? "step" : undefined}
                    className={cn("flex w-full items-start gap-4 rounded-[1.5rem] p-5 text-left transition-colors", on ? "bg-card shadow-card" : "hover:bg-card/60")}
                  >
                    <span className={cn("mt-0.5", on ? "text-foreground" : "text-muted-foreground")}>
                      <Ring progress={progress} state={on ? "active" : i < active ? "done" : "idle"} />
                    </span>
                    <span className="min-w-0">
                      <span className={cn("text-card-title block transition-colors", !on && "text-muted-foreground")}>{l(s.title, s.bn[0])}</span>
                      <AnimatePresence initial={false}>
                        {on && (
                          <motion.span
                            className="block overflow-hidden text-muted-foreground"
                            initial={{ height: 0, opacity: 0 }}
                            animate={{ height: "auto", opacity: 1 }}
                            exit={{ height: 0, opacity: 0 }}
                            transition={{ duration: 0.35, ease: EASE }}
                          >
                            <span className="block pt-2">{l(s.text, s.bn[1])}</span>
                          </motion.span>
                        )}
                      </AnimatePresence>
                    </span>
                  </button>
                </li>
              );
            })}
          </ol>
          <button
            type="button"
            onClick={() => setPlaying((p) => !p)}
            className="mt-6 ml-5 grid size-10.5 place-items-center rounded-full bg-card text-foreground shadow-card transition-transform hover:scale-105"
            aria-label={playing ? l("Pause the steps", "ধাপগুলো থামান") : l("Play the steps", "ধাপগুলো চালু করুন")}
          >
            {playing ? <Pause className="size-4" /> : <Play className="size-4" />}
          </button>
        </div>

        {/* The stage: one glow card per step, crossfading; the step's visual swaps in on top */}
        <div className="relative min-h-[34rem]">
          {STEPS.map((s, i) => (
            <motion.div
              key={s.tone}
              aria-hidden
              className="absolute inset-0"
              initial={false}
              animate={{ opacity: i === active ? 1 : 0 }}
              transition={{ duration: 0.6, ease: "easeInOut" }}
            >
              <GlowCard tone={s.tone} className="size-full rounded-[2.25rem]">{null}</GlowCard>
            </motion.div>
          ))}
          <div className="relative flex min-h-[34rem] items-center justify-center p-6 sm:p-10">
            <AnimatePresence mode="wait">
              <motion.div
                key={active}
                className="flex w-full justify-center"
                initial={{ opacity: 0, y: 18, filter: "blur(8px)" }}
                animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
                exit={{ opacity: 0, y: -12, filter: "blur(8px)" }}
                transition={{ duration: 0.45, ease: EASE }}
              >
                <Visual />
              </motion.div>
            </AnimatePresence>
          </div>
        </div>
      </div>
    </Section>
  );
}
