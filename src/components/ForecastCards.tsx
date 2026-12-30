"use client";

// The seven-day forecast as cards: today and the next six days, like a weather app's daily
// forecast. Owner, 3 Dec 2026: "premium rectangular cards", the same on the homepage (#forecast)
// and in the dashboard (Forecast page), with a hover jump. Each card has the sky, the likely AQI
// range, a mini bar that places the range on one shared scale (with a mark at AQI 150, where the
// air turns Unhealthy), the peak level and the wind. Today's card is dark and shows the reading
// now. Tap a card to see why, and the best time to go out.
//
// The layout follows the space it gets, not the screen: seven columns when the row is at least
// 56rem wide, otherwise a swipeable row with arrow buttons (the dashboard's sidebar takes room).
import { useEffect, useId, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { ChevronLeft, ChevronRight, Clock, CloudFog, CloudSun, Haze, MapPin, Sparkles, Sun, Wind, type LucideIcon } from "lucide-react";
import { aqiCategory, LEVEL_STYLE, AQI_BN, AQI_SHORT } from "@/lib/levels";
import { useDates, useI18n, useL, useNum, useTx } from "@/lib/i18n";
import type { LevelId } from "@/lib/risk";
import { outdoorForBestTime, outdoorToday, staysIn } from "@/lib/outdoor";
import { useOutdoorPerson } from "@/lib/useOutdoor";
import { cn } from "@/lib/utils";
import forecast from "@/data/forecast.json";
import aqiData from "@/data/aqi.json";

const EASE = [0.22, 1, 0.36, 1] as const;
/** The hover jump: a quick lift that overshoots a little and settles. */
const JUMP = { type: "spring", stiffness: 520, damping: 15, mass: 0.7 } as const;

type Sky = "haze" | "fog" | "sun" | "partly";
const SKY: Record<Sky, { icon: LucideIcon; label: string }> = {
  haze: { icon: Haze, label: "Haze" },
  fog: { icon: CloudFog, label: "Fog" },
  sun: { icon: Sun, label: "Sunny" },
  partly: { icon: CloudSun, label: "Partly cloudy" },
};
const DAY_NAME: Record<string, string> = { Mon: "Monday", Tue: "Tuesday", Wed: "Wednesday", Thu: "Thursday", Fri: "Friday", Sat: "Saturday", Sun: "Sunday" };

type Day = {
  id: string;
  day: string;
  date: string;
  low: number;
  high: number;
  sky: Sky;
  wind: number;
  why: string;
  best?: { window: string; aqi: string };
  now?: number;
};

// Today runs from midnight: the hours so far plus the forecast hours
const HOURS = forecast.hourly.points;
const TODAY_AQI = HOURS.slice(HOURS.findIndex((p) => p.hour === "12 AM")).map((p) => p.aqi);
const [bestToday, bestTomorrow, ...bestLater] = forecast.bestTimes;
const [, ...TODAY_DATE] = new Date(`${forecast.calendar.startDate}T12:00:00`).toDateString().split(" "); // "Thu Dec 03 2026"

const DAYS: Day[] = [
  {
    id: "today",
    day: "Today",
    date: `${Number(TODAY_DATE[1])} ${TODAY_DATE[0]}`,
    low: Math.min(...TODAY_AQI),
    high: Math.max(...TODAY_AQI),
    sky: forecast.today.sky as Sky,
    wind: forecast.today.windKmh,
    why: forecast.today.why,
    best: bestToday,
    now: aqiData.today.aqi,
  },
  ...forecast.week.slice(0, 6).map((w, i) => ({
    id: w.date,
    day: w.day,
    date: w.date,
    low: w.low,
    high: w.high,
    sky: w.sky as Sky,
    wind: w.windKmh,
    why: w.why,
    best: i === 0 ? bestTomorrow : bestLater.find((b) => b.day.startsWith(w.day)),
  })),
];

// One scale for every card, in steps of 50 around the readings
const LO = Math.floor(Math.min(...DAYS.map((d) => d.low)) / 50) * 50;
const HI = Math.ceil(Math.max(...DAYS.map((d) => d.high)) / 50) * 50;
const pct = (v: number) => ((v - LO) / (HI - LO)) * 100;
const UNHEALTHY = 150;

/** The level colours along the scale, blending over a few points at each boundary. */
const LEVELS: LevelId[] = ["safe", "low", "moderate", "high", "severe", "emergency"];
const BOUNDS = [50, 100, 150, 200, 300];
const GRADIENT = `linear-gradient(90deg, ${BOUNDS.flatMap((b, i) => [
  `${LEVEL_STYLE[LEVELS[i]].hex} ${pct(b - 5).toFixed(1)}%`,
  `${LEVEL_STYLE[LEVELS[i + 1]].hex} ${pct(b + 5).toFixed(1)}%`,
]).join(", ")})`;
const clip = (from: number, to: number) => `inset(0% ${(100 - pct(to)).toFixed(2)}% 0% ${pct(from).toFixed(2)}% round 999px)`;

// The headline, over the seven days shown
const UNHEALTHY_DAYS = DAYS.filter((d) => d.high > UNHEALTHY).length;
const CLEANEST = DAYS.reduce((a, b) => (b.high < a.high || (b.high === a.high && b.low < a.low) ? b : a));

/** One sentence on the week, for a section heading or a page subtitle. */
export function useForecastSummary() {
  const l = useL();
  const n = useNum();
  const dates = useDates();
  return l(
    `Unhealthy air (AQI above ${UNHEALTHY}) is likely on ${UNHEALTHY_DAYS} of these ${DAYS.length} days. ${DAY_NAME[CLEANEST.day] ?? CLEANEST.day} looks cleanest, at ${CLEANEST.low}–${CLEANEST.high}.`,
    `এই ${n(DAYS.length)} দিনের ${n(UNHEALTHY_DAYS)} দিনই বাতাস অস্বাস্থ্যকর থাকতে পারে (একিউআই ${n(UNHEALTHY)}-এর বেশি)। সবচেয়ে পরিষ্কার থাকবে ${dates.day(CLEANEST.day, true)}, ${n(CLEANEST.low)}–${n(CLEANEST.high)}।`,
  );
}

function MiniBar({ d, index, reduce }: { d: Day; index: number; reduce: boolean }) {
  return (
    <div className="relative mt-4 h-1.5 rounded-full bg-muted">
      <span
        aria-hidden
        className="absolute -top-1 -bottom-1 w-0.5 -translate-x-1/2 rounded-full"
        style={{ left: `${pct(UNHEALTHY)}%`, background: LEVEL_STYLE.high.hex }}
      />
      {reduce ? (
        <span className="absolute inset-0 rounded-full" style={{ background: GRADIENT, clipPath: clip(d.low, d.high) }} />
      ) : (
        <motion.span
          className="absolute inset-0 rounded-full"
          style={{ background: GRADIENT }}
          initial={{ clipPath: clip(d.low, d.low) }}
          whileInView={{ clipPath: clip(d.low, d.high) }}
          viewport={{ once: true, margin: "-40px" }}
          transition={{ duration: 0.9, delay: 0.25 + index * 0.06, ease: EASE }}
        />
      )}
      {d.now != null && (
        <motion.span
          aria-hidden
          className="absolute top-1/2 size-3 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-card bg-foreground"
          style={{ left: `${pct(d.now)}%` }}
          initial={reduce ? false : { scale: 0 }}
          whileInView={{ scale: 1 }}
          viewport={{ once: true }}
          transition={{ duration: 0.35, delay: reduce ? 0 : 1, ease: EASE }}
        />
      )}
    </div>
  );
}

function DayCard({ d, index, selected, onSelect, reduce, controls, flat }: {
  d: Day;
  /** On the white public site: no shadow at rest, like bevel.health's cards */
  flat: boolean;
  index: number;
  selected: boolean;
  onSelect: () => void;
  reduce: boolean;
  controls: string;
}) {
  const { lang } = useI18n();
  const l = useL();
  const n = useNum();
  const tx = useTx();
  const dates = useDates();
  const peak = aqiCategory(d.high);
  const hex = LEVEL_STYLE[peak.level].hex;
  const sky = SKY[d.sky];
  const today = d.now != null;
  return (
    <motion.li
      className="min-w-39 flex-1 snap-start @min-[56rem]:min-w-0"
      initial={reduce ? false : { opacity: 0, y: 18 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-40px" }}
      transition={{ duration: 0.55, delay: index * 0.06, ease: EASE }}
    >
      {/* The button carries the jump and the selection ring; the card inside carries the look,
          so the ring keeps the page's colours even on today's dark card. */}
      <motion.button
        type="button"
        onClick={onSelect}
        aria-pressed={selected}
        aria-controls={controls}
        whileHover={reduce ? undefined : { y: -8 }}
        whileTap={reduce ? undefined : { scale: 0.97 }}
        transition={JUMP}
        className={cn(
          "group block h-full w-full rounded-[1.25rem] text-left",
          selected && "ring-2 ring-foreground ring-offset-2 ring-offset-background",
        )}
      >
        <span
          className={cn(
            "@container relative flex h-full flex-col overflow-hidden rounded-[1.25rem] p-4 transition-shadow duration-300",
            !flat && "shadow-card",
            today
              ? "theme-dark group-hover:shadow-[0_0_0_1px_rgb(255_255_255/0.14),0_22px_40px_-18px_rgb(31_32_37/0.6)]"
              : "group-hover:shadow-card-hover",
          )}
          // Other days: one very light solid tint of the day's peak level (owner, 4 Dec 2026, DESIGN.md #22)
          style={today ? undefined : { backgroundColor: `color-mix(in oklab, ${hex} 13%, white)` }}
        >
          {/* Today's dark card keeps a soft glow in the colour of its peak level, brighter on hover */}
          {today && (
            <span
              aria-hidden
              className="pointer-events-none absolute inset-0 opacity-75 transition-opacity duration-300 group-hover:opacity-100"
              style={{ background: `radial-gradient(120% 70% at 50% 115%, ${hex}4d, transparent 70%)` }}
            />
          )}
          <span className="relative flex items-start justify-between gap-2">
            <span>
              <span className="block font-medium">{today ? l("Today", "আজ") : dates.day(d.day)}</span>
              <span className="block text-xs text-muted-foreground">{dates.date(d.date)}</span>
            </span>
            <sky.icon
              className="size-6 shrink-0 text-muted-foreground transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:scale-110"
              aria-label={tx(sky.label)}
            />
          </span>

          {/* The range shrinks a little on narrow cards instead of wrapping */}
          <span className="relative mt-6 block text-[clamp(1.25rem,23cqi,1.65rem)] leading-none font-semibold tracking-tight whitespace-nowrap tabular-nums">
            {n(d.low)}
            <span className="text-muted-foreground">–</span>
            {n(d.high)}
          </span>
          <span className="relative mt-1.5 block text-[11px] text-muted-foreground">
            {today ? (
              <>
                {l("Likely AQI · now", "সম্ভাব্য একিউআই · এখন")} <b className="font-semibold text-foreground tabular-nums">{n(d.now ?? "")}</b>
              </>
            ) : (
              l("Likely AQI", "সম্ভাব্য একিউআই")
            )}
          </span>
          <span className="relative block">
            <MiniBar d={d} index={index} reduce={reduce} />
          </span>

          <span className="relative mt-4 mb-4 flex flex-col items-start gap-1.5">
            <span className="inline-flex items-center gap-1.5 text-xs font-medium">
              <span aria-hidden className="size-2 shrink-0 rounded-full" style={{ background: hex }} />
              {AQI_SHORT[lang][peak.level] ?? l(peak.label, AQI_BN[peak.level])}
            </span>
            {d.id === CLEANEST.id && (
              <span className="inline-flex items-center gap-1 rounded-full bg-foreground px-2 py-0.5 text-[10px] font-medium whitespace-nowrap text-background">
                <Sparkles className="size-3" /> {l("Cleanest day", "সেরা দিন")}
              </span>
            )}
          </span>

          {/* Wind and sky on one line when the card has room, else on two (Bangla needs more room) */}
          <span
            className={cn(
              "relative mt-auto flex flex-col gap-0.5 border-t pt-3 text-[11px] text-muted-foreground",
              lang === "bn" ? "@min-[9.75rem]:flex-row @min-[9.75rem]:items-center @min-[9.75rem]:gap-1.5" : "@min-[8.25rem]:flex-row @min-[8.25rem]:items-center @min-[8.25rem]:gap-1.5",
            )}
          >
            <span className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap tabular-nums">
              <Wind className="size-3.5" aria-hidden />
              {l(`${d.wind} km/h`, `${n(d.wind)} কিমি/ঘণ্টা`)}
            </span>
            <span aria-hidden className={cn("hidden", lang === "bn" ? "@min-[9.75rem]:inline" : "@min-[8.25rem]:inline")}>·</span>
            <span className="min-w-0 truncate" title={tx(sky.label)}>{tx(sky.label)}</span>
          </span>
        </span>
      </motion.button>
    </motion.li>
  );
}

/** Whether a horizontal scroller overflows, and whether it sits at either end. */
function useScrollEdges(ref: React.RefObject<HTMLElement | null>) {
  const [edges, setEdges] = useState({ overflow: false, start: true, end: false });
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const update = () => {
      const max = el.scrollWidth - el.clientWidth;
      const next = { overflow: max > 1, start: el.scrollLeft <= 1, end: el.scrollLeft >= max - 1 };
      setEdges((prev) => (prev.overflow === next.overflow && prev.start === next.start && prev.end === next.end ? prev : next));
    };
    // A ResizeObserver reports once as soon as it starts, so this also sets the first state
    const ro = new ResizeObserver(update);
    ro.observe(el);
    el.addEventListener("scroll", update, { passive: true });
    return () => {
      ro.disconnect();
      el.removeEventListener("scroll", update);
    };
  }, [ref]);
  return edges;
}

/** `flat`: on the white public site, the cards, arrows and detail panel are flat (bg-pale, no shadow). */
export function ForecastCards({ className, flat = false }: { className?: string; flat?: boolean }) {
  const l = useL();
  const n = useNum();
  const tx = useTx();
  const dates = useDates();
  const reduce = !!useReducedMotion();
  const detailId = useId();
  const listRef = useRef<HTMLOListElement>(null);
  const edges = useScrollEdges(listRef);
  const [selected, setSelected] = useState(DAYS[0].id);
  const d = DAYS.find((x) => x.id === selected) ?? DAYS[0];
  const peak = aqiCategory(d.high);
  // In the app the words follow the person's own outdoor decision; the public site has no person to ask about
  const person = useOutdoorPerson();
  const urgent = !flat && outdoorToday(person).decision === "cancel";
  const bestIndex = forecast.bestTimes.findIndex((b) => b === d.best);
  const indoors = !flat && bestIndex >= 0 && staysIn(outdoorForBestTime(person, bestIndex).decision);
  const page = (dir: 1 | -1) => {
    const el = listRef.current;
    if (el) el.scrollBy({ left: dir * el.clientWidth * 0.75, behavior: reduce ? "auto" : "smooth" });
  };

  return (
    <div className={cn("@container", className)}>
      <div className="mb-1 flex min-h-8 flex-wrap items-center justify-between gap-3 text-sm text-muted-foreground">
        <span className="inline-flex items-center gap-1.5">
          <MapPin className="size-4" /> {tx(aqiData.today.area)} · {l("today and the next 6 days", "আজ আর পরের ৬ দিন")}
        </span>
        <span className="flex items-center gap-3">
          <span className="hidden sm:inline">{l("Tap a day to see why", "কেন এমন, জানতে একটা দিন বেছে নিন")}</span>
          {edges.overflow && (
            <span className="flex gap-1.5">
              {([-1, 1] as const).map((dir) => {
                const Icon = dir < 0 ? ChevronLeft : ChevronRight;
                return (
                  <button
                    key={dir}
                    type="button"
                    onClick={() => page(dir)}
                    disabled={dir < 0 ? edges.start : edges.end}
                    aria-label={dir < 0 ? l("Earlier days", "আগের দিনগুলো") : l("Later days", "পরের দিনগুলো")}
                    className={cn("grid size-8 place-items-center rounded-full text-foreground transition-[opacity,box-shadow] hover:shadow-card-hover disabled:opacity-40 disabled:shadow-none", flat ? "bg-pale" : "bg-card shadow-card")}
                  >
                    <Icon className="size-4" />
                  </button>
                );
              })}
            </span>
          )}
        </span>
      </div>

      {/* Seven cards: one row when there is room, else a swipeable row. The top padding leaves
          room for the hover jump inside the scroller. */}
      <ol
        ref={listRef}
        className="-mx-4 flex snap-x snap-mandatory scroll-px-4 gap-3 overflow-x-auto px-4 pt-3 pb-4 scrollbar-none @min-[56rem]:mx-0 @min-[56rem]:grid @min-[56rem]:grid-cols-7 @min-[56rem]:overflow-visible @min-[56rem]:px-0 [&::-webkit-scrollbar]:hidden"
      >
        {DAYS.map((day, i) => (
          <DayCard key={day.id} d={day} index={i} flat={flat} reduce={reduce} controls={detailId} selected={day.id === selected} onSelect={() => setSelected(day.id)} />
        ))}
      </ol>

      {/* The chosen day: why, and when to go out */}
      <div id={detailId} aria-live="polite" className={cn("rounded-[1.5rem] p-5 sm:p-6", flat ? "bg-pale" : "bg-card shadow-card")}>
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={d.id}
            className="grid gap-4 sm:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)] sm:gap-8"
            initial={reduce ? false : { opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.25, ease: EASE }}
          >
            <div>
              <div className="mb-1.5 text-xs text-muted-foreground">
                {l("Why", "কেন")} · {d.day === "Today" ? l("today", "আজ") : l(DAY_NAME[d.day] ?? d.day, dates.day(d.day, true))}
              </div>
              <p className="text-lg leading-snug">{tx(d.why)}</p>
            </div>
            <div className="flex flex-col justify-center gap-1 border-t pt-4 sm:border-t-0 sm:border-l sm:pt-0 sm:pl-8">
              {d.best && !urgent ? (
                <>
                  <span className={cn("flex items-center gap-1.5", indoors ? "text-base" : "text-xs text-muted-foreground")}>
                    <Clock className="size-3.5" /> {indoors ? l("If you must go out, the cleanest time is", "বের হতেই হলে সবচেয়ে পরিষ্কার সময়") : l("Best time to go out", "বের হওয়ার ভালো সময়")}
                  </span>
                  <span className="text-lg font-medium">{tx(d.best.window)}</span>
                  <span className="text-sm text-muted-foreground">{l("AQI", "একিউআই")} {n(d.best.aqi)}</span>
                </>
              ) : (
                <>
                  <span className="text-xs text-muted-foreground">{l("Peak level", "সর্বোচ্চ মাত্রা")}</span>
                  <span className="inline-flex items-center gap-2 text-lg font-medium">
                    <span aria-hidden className="size-2.5 rounded-full" style={{ background: LEVEL_STYLE[peak.level].hex }} />
                    {l(peak.label, AQI_BN[peak.level])}
                  </span>
                  <span className="text-sm text-muted-foreground">{l(`Up to AQI ${d.high}`, `একিউআই ${n(d.high)} পর্যন্ত`)}</span>
                </>
              )}
            </div>
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  );
}
