"use client";

// Plan › Today's AI suggestion (owner, 4 Dec 2026: "give it a proper value … this is the AI
// suggestion part"; white like every card, 4 Dec 2026). Pre-written: no AI runs in Round 1. It shows why it was picked (the
// person's own level hour by hour, and today's window against tomorrow), offers outdoors or from
// home for the same points, and follows through: planned, photo, done. Always optional.
// Task 1.2: lib/outdoor decides if "Outdoors" is offered at all. If not, only the home choice shows.
import { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import {
  Sparkles, Camera, Check, ChevronDown, CloudSun, HeartPulse, CalendarClock, ShieldCheck, Undo2, PauseCircle,
} from "lucide-react";
import { useToast } from "@/components/dash";
import { usePhotoInput } from "@/components/event-host";
import { evaluateMeter } from "@/lib/meter";
import { LEVEL_STYLE } from "@/lib/levels";
import { LEVELS, type LevelId } from "@/lib/risk";
import { outdoorForSapling, outdoorReason, outdoorWhy, saplingChoices, staysIn } from "@/lib/outdoor";
import { useOutdoorPerson } from "@/lib/useOutdoor";
import { localAir } from "@/lib/localAir";
import { useI18n, useL } from "@/lib/i18n";
import { useDemo, type DemoState } from "@/lib/demo-store";
import { cn } from "@/lib/utils";
import forecast from "@/data/forecast.json";
import today from "@/data/plan-today.json";
import activities from "@/data/activities.json";
import en from "@/locales/en.json";

const S = today.aiSuggestion;
const ACT = activities.activities.find((a) => a.id === S.activity)!;
const WORDS = en.health.today.words as Record<LevelId, string>;
/** Today from 9 AM to 8 PM, one bar an hour */
const HOURS = forecast.hourly.points.slice(forecast.hourly.points.findIndex((p) => p.hour === "9 AM"));
const FROM = HOURS.findIndex((h) => h.hour === S.window.from);
const TO = HOURS.findIndex((h) => h.hour === S.window.to);
const TOMORROW = forecast.week[0];
/** Bar heights: AQI on a fixed scale, so the dip in the afternoon is easy to see */
const SCALE = { min: 90, max: 170 };

type Choice = NonNullable<DemoState["aiPick"]>["choice"];
type Hour = { hour: string; aqi: number; level: LevelId; best: boolean };

const CHOICES: Record<Choice, { label: string; detail: string; safety: string }> = {
  outdoor: S.outdoor,
  indoor: S.indoor,
};

function Dot({ level }: { level: LevelId }) {
  return <span aria-hidden className="size-2 shrink-0 rounded-full" style={{ background: LEVEL_STYLE[level].hex }} />;
}

/** Today's hours in the person's own level colours; the suggested window stands out, the rest fades. */
function HourStrip({ hours, scale }: { hours: Hour[]; scale: { min: number; max: number } }) {
  const [hover, setHover] = useState<number | null>(null);
  const n = hours.length;
  const best = hours.filter((h) => h.best);
  const summary = `Today from ${hours[0].hour} to ${hours[n - 1].hour}: ${WORDS[best[0].level]} for you from ${S.window.label}, ${WORDS[hours.find((h) => !h.best)!.level].toLowerCase()} at most other hours.`;
  return (
    <figure className="mt-5">
      <div role="img" aria-label={summary} className="relative pt-7">
        <span
          aria-hidden
          className="absolute top-7 bottom-0 rounded-lg bg-muted"
          style={{ left: `calc(${(FROM / n) * 100}% - 2px)`, width: `calc(${((TO - FROM + 1) / n) * 100}% + 4px)` }}
        />
        <span
          aria-hidden
          className="absolute top-0 -translate-x-1/2 rounded-full bg-foreground px-2 py-0.5 text-[11px] font-semibold whitespace-nowrap text-background"
          style={{ left: `${((FROM + TO + 1) / 2 / n) * 100}%` }}
        >
          Best · {S.window.label}
        </span>
        <div className="relative flex h-20 items-end gap-1">
          {hours.map((h, i) => (
            <div key={h.hour} className="relative flex h-full flex-1 items-end" onMouseEnter={() => setHover(i)} onMouseLeave={() => setHover(null)}>
              <motion.span
                initial={{ scaleY: 0 }}
                animate={{ scaleY: 1 }}
                transition={{ delay: 0.1 + i * 0.035, type: "spring", stiffness: 220, damping: 24 }}
                style={{ height: `${Math.max(8, ((h.aqi - scale.min) / (scale.max - scale.min)) * 100)}%`, background: LEVEL_STYLE[h.level].hex, transformOrigin: "bottom" }}
                className={cn("block w-full rounded-t-[4px] rounded-b-[2px] transition-opacity", h.best || hover === i ? "opacity-100" : "opacity-40")}
              />
              {hover === i && (
                <span
                  className={cn(
                    "pointer-events-none absolute bottom-full z-10 mb-1.5 rounded-full bg-foreground px-2 py-0.5 text-[11px] font-medium whitespace-nowrap text-background shadow-card",
                    i < 2 ? "left-0" : i > n - 3 ? "right-0" : "left-1/2 -translate-x-1/2",
                  )}
                >
                  {h.hour} · AQI {h.aqi} · {WORDS[h.level]}
                </span>
              )}
            </div>
          ))}
        </div>
      </div>
      <div aria-hidden className="mt-1.5 flex gap-1 text-[10px] text-muted-foreground">
        {hours.map((h, i) => (
          <span key={h.hour} className="flex-1 whitespace-nowrap">{i % 3 === 0 ? h.hour : ""}</span>
        ))}
      </div>
    </figure>
  );
}

/** Today's window against tomorrow, one slim line each (owner, 4 Dec 2026: the tiles looked "too fat") */
function Compare({ rows }: { rows: { label: string; aqi: string; level: LevelId; best?: boolean }[] }) {
  return (
    <dl className="mt-4 divide-y divide-foreground/8 rounded-2xl ring-1 ring-foreground/10">
      {rows.map((r) => (
        <div key={r.label} className="flex items-center gap-3 px-3.5 py-2.5 text-sm">
          <dt className={cn("min-w-0 flex-1 truncate", r.best ? "font-semibold" : "text-muted-foreground")}>{r.label}</dt>
          <dd className="flex shrink-0 items-center gap-2 tabular-nums">
            <span className="font-semibold">AQI {r.aqi}</span>
            <span className="flex items-center gap-1.5 text-xs"><Dot level={r.level} /> {WORDS[r.level]}<span className="sr-only"> for you</span></span>
          </dd>
        </div>
      ))}
    </dl>
  );
}

function WhyThis({ area, tomorrowWord }: { area: string; tomorrowWord: string }) {
  const [open, setOpen] = useState(false);
  const reasons = [
    { icon: CloudSun, title: `Forecast for ${area}`, text: `${S.window.label} is the cleanest part of today.` },
    { icon: HeartPulse, title: "Your health profile", text: `Tomorrow is ${tomorrowWord.toLowerCase()} for you all day.` },
    { icon: CalendarClock, title: "Your plan", text: `Planting a sapling is due tomorrow, Day ${ACT.day}.` },
    { icon: ShieldCheck, title: "Always optional", text: "Same points from home. Your doctor's tasks come first." },
  ];
  return (
    <div className="mt-4 border-t border-foreground/8 pt-3">
      <button type="button" aria-expanded={open} onClick={() => setOpen((o) => !o)} className="flex w-full items-center justify-between gap-2 rounded-lg text-left text-xs font-medium text-muted-foreground outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-foreground">
        Why this suggestion
        <ChevronDown className={cn("size-4 transition-transform duration-300", open && "rotate-180")} />
      </button>
      <AnimatePresence initial={false}>
        {open && (
          <motion.ul initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }} className="overflow-hidden">
            {reasons.map(({ icon: Icon, title, text }) => (
              <li key={title} className="flex gap-3 pt-3">
                <span className="grid size-8 shrink-0 place-items-center rounded-full bg-muted"><Icon className="size-4" /></span>
                <span className="text-sm">
                  <span className="block text-xs text-muted-foreground">{title}</span>
                  {text}
                </span>
              </li>
            ))}
          </motion.ul>
        )}
      </AnimatePresence>
    </div>
  );
}

export function AiSuggestionCard({ paused: pausedByPlan }: { paused?: boolean }) {
  const { state, update } = useDemo();
  const { lang } = useI18n();
  const l = useL();
  const person = useOutdoorPerson();
  const outdoor = outdoorForSapling(person);
  const choices = saplingChoices(outdoor.decision);
  const indoors = staysIn(outdoor.decision);
  const paused = pausedByPlan || outdoor.decision === "cancel";
  const toast = useToast();
  const pick = state.aiPick;
  const set = (p: DemoState["aiPick"]) => update((s) => ({ ...s, aiPick: p }));
  const { input, open } = usePhotoInput((photo) => {
    if (!pick) return;
    set({ ...pick, status: "done", photo });
    toast(`+${ACT.pointsEach} green points`, "Thank you for one more tree in Dhaka.");
  }, "post");

  // The air where the person lives, and their own level for light activity outdoors, hour by hour (DESIGN.md #25, #30)
  const local = localAir(state.health.homeArea);
  const level = (aqi: number, later = false) => evaluateMeter({ ...person, aqi, checkIn: later ? null : person.checkIn, activity: "lightWalk" }).level.id;
  const hours: Hour[] = HOURS.map((h, i) => ({ ...h, aqi: local.scale(h.aqi), level: level(local.scale(h.aqi)), best: i >= FROM && i <= TO }));
  const win = hours.filter((h) => h.best).map((h) => h.aqi);
  const winLow = Math.min(...win);
  const winHigh = Math.max(...win);
  const tomorrow = { low: local.scale(TOMORROW.low), high: local.scale(TOMORROW.high) };
  const tomorrowLevel = level(tomorrow.low, true);
  const rank = (id: LevelId) => LEVELS.findIndex((x) => x.id === id);
  const saferToday = rank(level(winHigh)) < rank(tomorrowLevel);
  // "Outdoors" picked earlier, then the level rose: the card moves to the home choice and says so
  const switched = indoors && pick?.status === "planned" && pick.choice === "outdoor";
  const choice = pick ? CHOICES[switched ? "indoor" : pick.choice] : null;
  const homeLevel = evaluateMeter({ ...person, aqi: local.aqi }).level.id;
  const why = indoors ? outdoorWhy(outdoor) : outdoorReason(outdoor, homeLevel);
  const active = !paused && (!pick || pick.status === "planned");

  const plan = (c: Choice) => {
    set({ choice: c, status: "planned" });
    toast("Added to today", c === "outdoor" ? `${S.window.label}. Add a photo when you're done.` : "Add a photo of your order when it's placed.");
  };

  return (
    <section aria-labelledby="ai-suggestion-title" className="relative overflow-hidden rounded-[1.5rem] bg-card p-5 text-card-foreground shadow-card sm:p-6">
      {input}
      <div className="flex items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-muted px-2.5 py-1 text-xs font-medium"><Sparkles className="size-3.5" /> Suggested by AI</span>
        <span className="rounded-full bg-muted px-2.5 py-1 text-xs font-semibold tabular-nums">+{ACT.pointsEach} points</span>
      </div>
      <h2 id="ai-suggestion-title" className="mt-4 text-xl leading-snug font-semibold tracking-tight">{paused ? l("Activities are paused", "কার্যক্রম এখন বন্ধ আছে") : indoors ? S.indoorTitle[lang] : S.title}</h2>
      {active && why && <p className="mt-1 text-base">{why[lang]}</p>}
      {active && switched && <p className="mt-1 text-base">{l("You chose outdoors, so this now shows the home choice.", "আপনি বাইরে করার কথা বেছেছিলেন, তাই এখন বাসা থেকে করার উপায় দেখানো হচ্ছে।")}</p>}
      {active && !indoors && saferToday && (
        <p className="mt-1 text-sm text-muted-foreground">
          Tomorrow is {WORDS[tomorrowLevel].toLowerCase()} for you all day. This afternoon is safer.
        </p>
      )}

      {paused ? (
        <p className="mt-3 flex items-center gap-2 text-sm text-foreground/80"><PauseCircle className="size-4 shrink-0" /> Paused while urgent guidance is on.</p>
      ) : (
        <>
          {active && !indoors && (
            <>
              <HourStrip hours={hours} scale={{ min: local.scale(SCALE.min), max: local.scale(SCALE.max) }} />
              <Compare
                rows={[
                  { label: `Today, ${S.window.label}`, aqi: `${winLow}–${winHigh}`, level: level(winHigh), best: true },
                  { label: `Tomorrow, ${TOMORROW.day}`, aqi: `${tomorrow.low}–${tomorrow.high}`, level: tomorrowLevel },
                ]}
              />
            </>
          )}

          <AnimatePresence mode="wait" initial={false}>
            {!pick ? (
              <motion.div key="choose" initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} className="mt-5">
                <div className="mb-2 text-xs font-medium text-muted-foreground">How would you like to do it?</div>
                <div className="flex flex-col gap-2">
                  {choices.map((c) => {
                    const { label, detail } = CHOICES[c];
                    return (
                      <button
                        key={c}
                        type="button"
                        onClick={() => plan(c)}
                        className="flex h-11 items-center justify-between gap-3 rounded-full border border-foreground/12 bg-card px-4 text-left text-sm transition-colors hover:border-foreground/40 hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-foreground"
                      >
                        <span className="font-semibold">{label}</span>
                        <span className="truncate text-xs text-muted-foreground">{detail}</span>
                      </button>
                    );
                  })}
                </div>
                <button type="button" onClick={() => set({ choice: "indoor", status: "skipped" })} className="mt-3 rounded text-xs text-muted-foreground underline-offset-4 outline-none hover:text-foreground hover:underline focus-visible:ring-2 focus-visible:ring-foreground">
                  Not today
                </button>
              </motion.div>
            ) : pick.status === "planned" && choice ? (
              <motion.div key="planned" initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} className="mt-5 rounded-2xl bg-muted p-4">
                <div className="flex items-center gap-3">
                  <span className="min-w-0 flex-1">
                    <span className="block text-xs text-muted-foreground">Added to today</span>
                    <span className="block text-sm font-semibold">{choice.label} · {choice.detail}</span>
                  </span>
                  <button type="button" onClick={() => set(null)} className="rounded text-xs text-muted-foreground underline-offset-4 outline-none hover:text-foreground hover:underline focus-visible:ring-2 focus-visible:ring-foreground">Change</button>
                </div>
                <p className="mt-3 text-sm text-foreground/80">{choice.safety}</p>
                <button type="button" onClick={open} className="glaze mt-4 inline-flex h-11 w-full items-center justify-center gap-2 rounded-full bg-foreground text-sm font-semibold text-background transition-transform hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-foreground">
                  <Camera className="size-4" /> Add a photo when done
                </button>
              </motion.div>
            ) : pick.status === "done" ? (
              <motion.div key="done" initial={{ opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }} className="mt-4 flex items-center gap-3 rounded-2xl bg-muted p-3">
                {pick.photo ? (
                  // eslint-disable-next-line @next/next/no-img-element -- the person's own photo, kept as a data URL in this browser
                  <img src={pick.photo} alt="Your photo" className="size-16 shrink-0 rounded-xl object-cover" />
                ) : (
                  <span className="grid size-16 shrink-0 place-items-center rounded-xl bg-muted"><Check className="size-6" /></span>
                )}
                <span className="min-w-0 flex-1">
                  <motion.span initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: "spring", stiffness: 300, damping: 15, delay: 0.1 }} className="mb-1 inline-grid size-5 place-items-center rounded-full bg-foreground text-background"><Check className="size-3.5" strokeWidth={3} /></motion.span>
                  <span className="block text-sm font-semibold">Done · +{ACT.pointsEach} green points</span>
                  <span className="block text-xs text-muted-foreground">Thank you for one more tree in Dhaka.</span>
                </span>
                <button type="button" aria-label="Undo" title="Undo" onClick={() => set({ choice: pick.choice, status: "planned" })} className="grid size-9 shrink-0 place-items-center rounded-full bg-muted outline-none hover:bg-foreground/10 focus-visible:ring-2 focus-visible:ring-foreground"><Undo2 className="size-4" /></button>
              </motion.div>
            ) : (
              <motion.div key="skipped" initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="mt-3 flex items-center justify-between gap-3 text-sm text-foreground/80">
                Skipped for today. No points lost.
                <button type="button" onClick={() => set(null)} className="inline-flex items-center gap-1.5 rounded text-xs font-medium text-foreground outline-none hover:underline focus-visible:ring-2 focus-visible:ring-foreground"><Undo2 className="size-3.5" /> Undo</button>
              </motion.div>
            )}
          </AnimatePresence>

          {active && !indoors && <WhyThis area={local.area} tomorrowWord={WORDS[tomorrowLevel]} />}
        </>
      )}
    </section>
  );
}
