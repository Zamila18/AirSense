"use client";

// "Cleaner route" (owner's spec, 5 Dec 2026: docs/route-planner.md): how do I get there breathing
// the least polluted air, and when should I leave? The person picks where from and to, how they
// travel and their mask; the page shows the air along each way on the map, two or three route
// cards with their own level (the same engine as Home), the best hour to leave in the next 12 and
// up to four tips. Reached from Do today's "Plan a route" and the Map page, not the menu (owner).
// A danger sign in today's check-in shows only the urgent card. Sample data only.
import { Suspense, useMemo, useState } from "react";
import dynamic from "next/dynamic";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowLeft, ArrowRight, ArrowUpDown, Check, Clock, MapPin, Navigation, ShieldCheck } from "lucide-react";
import { Btn, Card, CardTitle, Field, HAIRLINE, Notice, PageHeader, Pill, Segmented, btnClass, inputClass } from "@/components/kit";
import { LevelPill } from "@/components/DangerMeter";
import { UrgentCard } from "@/components/health";
import { useToast } from "@/components/dash";
import { useDemo, type PlannedTrip } from "@/lib/demo-store";
import { useI18n, useL, useNum } from "@/lib/i18n";
import { hourLabel } from "@/lib/bn";
import { LEVEL_BAND, aqiHex, levelTint } from "@/lib/levels";
import { placeName } from "@/lib/locations";
import {
  LANDMARKS, MODES, N95_CAUTION, NODES, bestLeave, leaveHour24, leaveTimes, modeById, nodeOf, pointName, routeOptions, tripMeter, tripTips,
  type Lens, type ModeId, type RouteOption, type TripContext,
} from "@/lib/routes";
import type { LevelId, ProtectionId } from "@/lib/risk";
import { cn } from "@/lib/utils";

// Leaflet needs the browser, so the map loads on the client only.
const RouteMap = dynamic(() => import("@/components/RouteMap"), {
  ssr: false,
  loading: () => <div className="grid size-full place-items-center rounded-2xl bg-muted text-sm text-muted-foreground">Loading map…</div>,
});

/** The owner's default destination (5 Dec 2026) */
const DEFAULT_TO = "Dhaka University";
/** Where a trip starts when the home area isn't on the sample network */
const FALLBACK_FROM = "Mohammadpur";
const DEFAULT_MODE: ModeId = "rickshaw";
const MASKS: ProtectionId[] = ["none", "surgicalMask", "n95"];

/** A link's ?from= or ?to= → a picker value (a landmark's English name or an area), or null */
function pickValue(v: string | null): string | null {
  if (!v) return null;
  const lm = LANDMARKS.find((x) => x.en.toLowerCase() === v.trim().toLowerCase());
  return lm ? lm.en : nodeOf(v);
}

const sameTrip = (a: PlannedTrip | null, b: PlannedTrip) =>
  !!a && a.from === b.from && a.to === b.to && a.mode === b.mode && a.hour === b.hour && a.via.join() === b.via.join();

function RoutePlanner() {
  const router = useRouter();
  const params = useSearchParams();
  const { state, update } = useDemo();
  const { t, lang } = useI18n();
  const l = useL();
  const n = useNum();
  const toast = useToast();
  const words = t.health.today.words as Record<LevelId, string>;
  const hl = (h: number) => hourLabel(leaveHour24(h), lang);
  // The first block is "Now" (spec §5.1); later hours are clock times
  const hourWord = (x: number) => (x === 0 ? l("Now", "এখন") : hl(x));

  // The home area, if it is on the network, starts the trip. Until the person picks, the link and
  // the saved profile decide, so the page follows the profile once it has loaded.
  const home = nodeOf(state.health.homeArea);
  const [fromPick, setFrom] = useState<string | null>(null);
  const [toPick, setTo] = useState<string | null>(null);
  const from = fromPick ?? pickValue(params.get("from")) ?? home ?? FALLBACK_FROM;
  const to = toPick ?? pickValue(params.get("to")) ?? DEFAULT_TO;
  const [modeId, setMode] = useState<ModeId>(() => MODES.find((m) => m.id === params.get("mode"))?.id ?? DEFAULT_MODE);
  const [protection, setProtection] = useState<ProtectionId>("none");
  const [h, setH] = useState(0);
  const [chosenId, setChosen] = useState<string | null>(null);

  const mode = modeById(modeId);
  const start = nodeOf(from) ?? FALLBACK_FROM;
  const end = nodeOf(to) ?? start;
  const same = start === end;
  const ctx: TripContext = useMemo(
    () => ({ profile: state.health, checkIn: state.todayCheckIn, overrides: state.admin.ruleOverrides }),
    [state.health, state.todayCheckIn, state.admin.ruleOverrides],
  );
  const hidden = state.admin.hiddenReports;
  const times = useMemo(() => (same ? [] : leaveTimes(start, end, modeId, protection, ctx)), [same, start, end, modeId, protection, ctx]);
  const options = useMemo(() => (same ? [] : routeOptions(start, end, modeId, h, undefined, hidden)), [same, start, end, modeId, h, hidden]);
  const picked = options.find((o) => o.id === chosenId) ?? options[0];
  const meterOf = (o: RouteOption) => tripMeter(o.avgAqi, mode, protection, ctx);
  // Urgent help comes from today's danger signs, whatever the air
  const urgent = tripMeter(0, mode, protection, ctx).urgent;
  const best = bestLeave(times);
  const meter = picked && meterOf(picked);
  const tips = picked && meter ? tripTips({ option: picked, mode, protection, meter, profile: state.health, best, chosen: times[h] }) : [];

  const back = () => (window.history.length > 1 ? router.back() : router.push("/dashboard"));
  const header = (
    <PageHeader
      eyebrow={l("Plan a trip", "যাত্রার পরিকল্পনা")}
      title={l("Cleaner route", "পরিষ্কার বাতাসের পথ")}
      subtitle={l("Less polluted air on the way, at the best time to leave.", "পথে কম দূষিত বাতাস, বের হওয়ার সবচেয়ে ভালো সময়ে।")}
    >
      <Btn variant="ghost" onClick={back}><ArrowLeft /> {l("Back", "ফিরে যান")}</Btn>
    </PageHeader>
  );

  // No go-out advice while a danger sign is showing (DESIGN.md #25, #27)
  if (urgent) {
    return (
      <>
        {header}
        <UrgentCard />
      </>
    );
  }

  const choices = [
    ...(home ? [{ value: home, label: `${placeName(home, lang)} · ${l("Home", "বাসা")}` }] : []),
    ...LANDMARKS.map((lm) => ({ value: lm.en, label: `${lm[lang]} · ${placeName(lm.node, lang)}` })),
    ...NODES.filter((x) => x !== home)
      .map((x) => ({ value: x, label: placeName(x, lang) }))
      .sort((a, b) => a.label.localeCompare(b.label, lang)),
  ];
  const pick = (set: (v: string) => void) => (v: string) => {
    set(v);
    setChosen(null);
  };
  const swap = () => {
    setFrom(to);
    setTo(from);
    setChosen(null);
  };

  const via = (o: RouteOption) => {
    const mid = o.nodes.slice(1, -1).map((x) => placeName(x, lang));
    if (!mid.length) return l("Direct", "সরাসরি");
    return l(`via ${mid.join(", ")}`, `${mid.join(", ")} হয়ে`);
  };

  // What the map shows, in words (spec §5.9)
  const mapLabel = picked && meter
    ? l(
        `Route from ${pointName(from, "en")} to ${pointName(to, "en")}, ${picked.nodes.length > 2 ? via(picked) : "direct"}, ${picked.minutes} minutes, ${words[meter.level.id]} for you`,
        `${pointName(from, "bn")} থেকে ${pointName(to, "bn")}, ${via(picked)}, ${n(picked.minutes)} মিনিট, আপনার জন্য ${words[meter.level.id]}`,
      )
    : l("Map of the trip", "যাত্রার মানচিত্র");
  const trip: PlannedTrip | null = picked && meter ? { from, to, via: picked.nodes.slice(1, -1), mode: modeId, hour: leaveHour24(h), level: meter.level.id } : null;
  const saved = !!trip && sameTrip(state.plannedTrip, trip);
  const startTrip = () => {
    if (!trip) return;
    update((s) => ({ ...s, plannedTrip: trip }));
    const title = l("Trip saved", "যাত্রা সেভ হয়েছে");
    if (h === 0) toast(title);
    else toast(title, l(`We'll remind you 15 minutes before ${hl(h)}.`, `${hl(h)}র ১৫ মিনিট আগে মনে করিয়ে দেব।`));
  };

  return (
    <>
      {header}
      <div className="grid gap-4 lg:grid-cols-12">
        {/* Where from and to, how, and the mask */}
        <Card className="lg:col-span-5 lg:col-start-1 lg:row-start-1">
          <CardTitle icon={MapPin}>{l("Where are you going?", "কোথায় যাবেন?")}</CardTitle>
          <div className="grid grid-cols-[1fr_auto] items-end gap-x-3 gap-y-3">
            <Field label={l("From", "কোথা থেকে")}>
              <select className={inputClass} value={from} onChange={(e) => pick(setFrom)(e.target.value)}>
                {choices.map((c) => <option key={c.value} value={c.value}>{c.label}</option>)}
              </select>
            </Field>
            <button
              type="button"
              onClick={swap}
              aria-label={l("Swap start and destination", "শুরু আর গন্তব্য অদলবদল করুন")}
              className="row-span-2 mt-[1.625rem] grid size-10 place-items-center self-center rounded-full bg-card ring-1 ring-foreground/15 transition-colors hover:bg-muted focus-visible:outline-2 focus-visible:outline-foreground"
            >
              <ArrowUpDown className="size-4" />
            </button>
            <Field label={l("To", "কোথায়")}>
              <select className={inputClass} value={to} onChange={(e) => pick(setTo)(e.target.value)}>
                {choices.map((c) => <option key={c.value} value={c.value}>{c.label}</option>)}
              </select>
            </Field>
          </div>
          <div className="mt-5">
            <p className="mb-2 text-xs font-medium text-muted-foreground">{l("How you travel", "কীভাবে যাবেন")}</p>
            <Segmented
              label={l("How you travel", "কীভাবে যাবেন")}
              options={MODES.map((m) => ({ value: m.id, label: m[lang] }))}
              value={modeId}
              onChange={(v) => { setMode(v); setChosen(null); }}
            />
          </div>
          {mode.maskChoice && (
            <div className="mt-5">
              <p className="mb-2 text-xs font-medium text-muted-foreground">{l("Mask", "মাস্ক")}</p>
              <Segmented
                label={l("Mask", "মাস্ক")}
                options={MASKS.map((m) => ({ value: m, label: (t.health.home.protection as Record<string, string>)[m] }))}
                value={protection}
                onChange={setProtection}
              />
            </div>
          )}
        </Card>

        {/* The air along each way. Desktop: beside the trip; phones: under it. */}
        <Card className="flex flex-col p-2 sm:p-2.5 lg:col-span-7 lg:col-start-6 lg:row-span-2 lg:row-start-1">
          <figure aria-label={mapLabel} className="relative isolate h-72 overflow-hidden rounded-[1.1rem] sm:h-96 lg:h-auto lg:min-h-[26rem] lg:flex-1">
            <div className="absolute inset-0 z-0">
              <RouteMap
                options={options}
                chosen={picked?.id ?? ""}
                onChoose={setChosen}
                hour={h}
                start={start}
                end={end}
                startLabel={pointName(from, lang)}
                endLabel={pointName(to, lang)}
              />
            </div>
            <span className="frost pointer-events-none absolute top-3 right-3 z-1000 inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium shadow-card">
              <Clock className="size-3.5" aria-hidden /> {h === 0 ? l("Leaving now", "এখনই রওনা") : l(`Leaving ${hl(h)}`, `${hl(h)}য় রওনা`)}
            </span>
            <figcaption className="sr-only">
              {options.map((o, i) => `${o.id === picked?.id ? l("Your route", "আপনার পথ") : l("Another way", "আরেকটি পথ")} ${i + 1}: ${via(o)}, ${n(o.minutes)} ${l("min", "মিনিট")}, AQI ${n(o.avgAqi)}.`).join(" ")}
            </figcaption>
          </figure>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 px-2 pt-3 pb-1.5 text-[11px] text-muted-foreground">
            <span className="flex items-center gap-1.5"><span aria-hidden className="h-1 w-5 rounded-full bg-ink" /> {l("Your route", "আপনার পথ")}</span>
            <span className="flex items-center gap-1.5"><span aria-hidden className="w-5 border-t-2 border-dotted border-[#6b6d71]" /> {l("Other ways", "অন্য পথ")}</span>
            <span className="flex items-center gap-1.5"><span aria-hidden className="h-1 w-8 rounded-full opacity-70" style={{ background: LEVEL_BAND }} /> {l("Road colour: AQI", "রাস্তার রং: AQI")}</span>
            <span className="flex items-center gap-1.5"><span aria-hidden className="text-foreground">▲</span> {l("Pollution report", "দূষণের রিপোর্ট")}</span>
          </div>
        </Card>

        {/* The next 12 hours in the person's own level colours */}
        {!same && times.length > 0 && (
          <Card className="lg:col-span-5 lg:col-start-1 lg:row-start-2">
            <CardTitle icon={Clock}>{l("When to leave", "কখন বের হবেন")}</CardTitle>
            <div role="group" aria-label={l("Leave time", "বের হওয়ার সময়")} className="grid grid-cols-6 gap-1.5">
              {times.map((x) => {
                const isBest = x.h === best?.h;
                const on = x.h === h;
                return (
                  <button
                    key={x.h}
                    type="button"
                    aria-pressed={on}
                    aria-label={l(`${x.h === 0 ? "Leave now" : `Leave at ${hl(x.h)}`}, ${words[x.meter.level.id]} for you${isBest ? ", the cleanest time" : ""}`, `${x.h === 0 ? "এখন" : `${hl(x.h)}য়`} বের হলে আপনার জন্য ${words[x.meter.level.id]}${isBest ? ", সবচেয়ে পরিষ্কার সময়" : ""}`)}
                    onClick={() => setH(x.h)}
                    style={{ background: levelTint(x.meter.level.id) }}
                    className={cn(
                      "relative grid h-11 place-items-center rounded-xl px-0.5 text-center text-[11px] leading-tight font-medium text-foreground transition-all outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-foreground sm:text-xs",
                      on ? "ring-2 ring-foreground" : "hover:-translate-y-0.5",
                    )}
                  >
                    {hourWord(x.h)}
                    {isBest && (
                      <span aria-hidden className="absolute -top-1.5 -right-1 grid size-4 place-items-center rounded-full bg-foreground text-background">
                        <Check className="size-2.5" strokeWidth={3} />
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
            {best && times[h] && (
              <p className="mt-4 text-sm" aria-live="polite">
                {best.h === h ? (
                  <span className="font-medium">{l("You picked the cleanest time today.", "আপনি আজকের সবচেয়ে পরিষ্কার সময়টাই বেছে নিয়েছেন।")}</span>
                ) : best.meter.level.id !== times[h].meter.level.id ? (
                  <>
                    <span className="font-medium">{l(`Best time: ${hourWord(best.h)}`, `সবচেয়ে ভালো সময়: ${hourWord(best.h)}`)}</span>{" "}
                    <span className="text-muted-foreground">· {l(`${words[best.meter.level.id]} instead of ${words[times[h].meter.level.id]}`, `“${words[times[h].meter.level.id]}” না হয়ে “${words[best.meter.level.id]}”`)}</span>
                  </>
                ) : (
                  <>
                    <span className="font-medium">{l(`Best time: ${hourWord(best.h)}`, `সবচেয়ে ভালো সময়: ${hourWord(best.h)}`)}</span>{" "}
                    <span className="text-muted-foreground">· {l("slightly cleaner air", "বাতাস একটু পরিষ্কার")}</span>
                  </>
                )}
              </p>
            )}
          </Card>
        )}

        {same || !picked || !meter ? (
          <Notice icon={MapPin} className="col-span-full">{l("Pick a different destination.", "অন্য একটি গন্তব্য বেছে নিন।")}</Notice>
        ) : (
          <>
            {/* Two or three ways there, each with the person's own level */}
            <section aria-label={l("Ways to get there", "যাওয়ার পথ")} className="col-span-full">
              <div className={cn("grid gap-4 sm:grid-cols-2", options.length > 2 ? "lg:grid-cols-3" : "lg:grid-cols-2")}>
                {options.map((o, i) => (
                  <OptionCard key={o.id} option={o} first={options[0]} others={options} index={i} on={o.id === picked.id} onPick={() => setChosen(o.id)} level={meterOf(o)} via={via(o)} />
                ))}
              </div>
              {meter.mayUnderestimate && <p className="mt-3 text-sm text-amber-800">{t.health.onboarding.finish.underestimate}</p>}
            </section>

            {/* Up to four tips, safety first */}
            <Card className="lg:col-span-7">
              <CardTitle icon={ShieldCheck}>{l("For this trip", "এই যাত্রার জন্য")}</CardTitle>
              <ol className="flex flex-col divide-y divide-foreground/8">
                {tips.map((tip, i) => (
                  <li key={tip.key} title={tip.source[lang]} className="flex items-start gap-3 py-3 first:pt-0 last:pb-0">
                    <span aria-hidden className="grid size-6 shrink-0 place-items-center rounded-full bg-foreground text-xs font-semibold text-background tabular-nums">{n(i + 1)}</span>
                    <span className="min-w-0 flex-1 text-[15px] leading-snug">{tip.text[lang]}</span>
                    {tip.action === "reminder" && best && (
                      <button
                        type="button"
                        onClick={() => toast(l(`Reminder set for ${hl(best.h)}`, `${hl(best.h)}র জন্য রিমাইন্ডার সেট হয়েছে`), l("We'll remind you 15 minutes before.", "১৫ মিনিট আগে মনে করিয়ে দেব।"))}
                        className={cn(btnClass("outline", "sm"), "h-8 shrink-0 px-3 text-xs")}
                      >
                        {l("Set reminder", "রিমাইন্ডার দিন")}
                      </button>
                    )}
                  </li>
                ))}
              </ol>
              {tips.some((x) => x.n95) && <p className="mt-3 text-[13px] leading-relaxed text-muted-foreground">{N95_CAUTION[lang]}</p>}
            </Card>

            {/* Start: saves the trip for Home's plan card */}
            <Card className="flex flex-col lg:col-span-5">
              <CardTitle icon={Navigation}>{l("Ready to go", "রওনা দিতে প্রস্তুত")}</CardTitle>
              <p className="text-2xl font-semibold tracking-tight">{h === 0 ? l("Leave now", "এখনই রওনা") : l(`Leave at ${hl(h)}`, `${hl(h)}য় রওনা`)}</p>
              <p className="mt-1.5 flex flex-wrap items-center gap-x-1.5 text-sm text-muted-foreground">
                {pointName(from, lang)} <ArrowRight className="size-3.5" aria-hidden /> {pointName(to, lang)}
              </p>
              <p className="mt-1 text-sm text-muted-foreground">{via(picked)} · {n(picked.minutes)} {l("min", "মিনিট")}</p>
              <div className="mt-auto flex flex-wrap items-center gap-2 pt-5">
                <Btn size="lg" className="glaze" onClick={startTrip}>
                  {saved ? <Check /> : <Navigation />} {saved ? l("Trip saved", "যাত্রা সেভ হয়েছে") : l("Start this route", "এই পথে রওনা দিন")}
                </Btn>
                {saved && (
                  <Btn variant="ghost" onClick={() => update((s) => ({ ...s, plannedTrip: null }))}>{l("Remove trip", "যাত্রা মুছুন")}</Btn>
                )}
              </div>
            </Card>
          </>
        )}
      </div>
    </>
  );
}

const LENS: Record<Lens, { en: string; bn: string }> = {
  recommended: { en: "Recommended", bn: "সুপারিশকৃত" },
  fastest: { en: "Fastest", bn: "সবচেয়ে দ্রুত" },
  lowestAir: { en: "Lowest air on the way", bn: "পথে সবচেয়ে কম দূষণ" },
  another: { en: "Another way", bn: "আরেকটি পথ" },
};

/** One way there: what it is, its numbers, the person's own level and how it compares */
function OptionCard({ option: o, first, others, index, on, onPick, level, via }: {
  option: RouteOption;
  first: RouteOption;
  others: RouteOption[];
  index: number;
  on: boolean;
  onPick: () => void;
  level: ReturnType<typeof tripMeter>;
  via: string;
}) {
  const l = useL();
  const n = useNum();
  const { lang } = useI18n();
  const road = o.edges.find((e) => e.note)?.note;

  // One plain comparison (spec §5.5): the recommended way against the next one; any other against
  // the recommended way, by time when it is faster, otherwise by the polluted air
  let compare: string | null = null;
  if (index === 0 && others[1]) {
    const other = others[1];
    const p = Math.round((1 - o.exposure / other.exposure) * 100);
    const x = other.nodes.slice(1, -1).find((node) => !o.nodes.includes(node));
    if (p > 0) {
      compare = x
        ? l(`${p}% less polluted air than via ${placeName(x, "en")}`, `${placeName(x, "bn")} হয়ে যাওয়ার চেয়ে ${n(p)}% কম দূষিত বাতাস`)
        : l(`${p}% less polluted air than the other way`, `অন্য পথের চেয়ে ${n(p)}% কম দূষিত বাতাস`);
    }
  } else if (index > 0) {
    const d = first.minutes - o.minutes;
    const p = Math.round((o.exposure / first.exposure - 1) * 100);
    if (d > 0) compare = l(`${d} min faster than the recommended route`, `সুপারিশকৃত পথের চেয়ে ${n(d)} মিনিট কম সময়`);
    else if (p > 0) compare = l(`${p}% more polluted air than the recommended route`, `সুপারিশকৃত পথের চেয়ে ${n(p)}% বেশি দূষিত বাতাস`);
  }

  return (
    <button
      type="button"
      aria-pressed={on}
      onClick={onPick}
      className={cn(
        "flex h-full flex-col items-stretch gap-4 rounded-[1.5rem] bg-card p-5 text-left text-card-foreground shadow-card transition-all outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-foreground sm:p-6",
        on ? "ring-2 ring-foreground" : "hover:-translate-y-0.5 hover:shadow-card-hover",
      )}
    >
      <span className="flex flex-wrap gap-1.5">
        {o.lenses.map((lens) => (
          <span key={lens} className={cn("inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium", lens === "recommended" ? "bg-ink text-ink-foreground" : cn("bg-muted", HAIRLINE))}>
            {LENS[lens][lang]}
          </span>
        ))}
        {o.passesReport && <Pill tone="danger">{l("Passes a report", "রিপোর্টের জায়গা দিয়ে")}</Pill>}
        {road && <Pill>{road === "lake" ? l("Lake road", "লেকের রাস্তা") : l("Past a park", "পার্কের পাশ দিয়ে")}</Pill>}
      </span>
      <span className="line-clamp-2 text-[15px] font-medium">{via}</span>
      <span className="grid grid-cols-3 divide-x divide-foreground/10">
        <span className="flex flex-col gap-1 pr-3">
          <span className="text-xl leading-none font-semibold tabular-nums">{n(o.minutes)}</span>
          <span className="text-xs text-muted-foreground">{l("min", "মিনিট")}</span>
        </span>
        <span className="flex flex-col gap-1 px-3">
          <span className="text-xl leading-none font-semibold tabular-nums">{n(o.km)}</span>
          <span className="text-xs text-muted-foreground">{l("km", "কিমি")}</span>
        </span>
        <span className="flex flex-col gap-1 pl-3">
          <span className="flex items-center gap-1.5 text-xl leading-none font-semibold tabular-nums">
            <span aria-hidden className="size-2 shrink-0 rounded-full" style={{ background: aqiHex(o.avgAqi) }} />
            {n(o.avgAqi)}
          </span>
          <span className="text-xs text-muted-foreground">{l("AQI on the way", "পথের AQI")}</span>
        </span>
      </span>
      <span className="flex flex-wrap items-center gap-x-2.5 gap-y-1.5 border-t border-foreground/8 pt-4">
        <LevelPill level={level.level.id} className="px-2.5 py-0.5 text-xs" />
        <span className="text-sm text-muted-foreground">
          {l("Risk score", "ঝুঁকি স্কোর")} <span className="font-semibold text-foreground tabular-nums">{n(level.score)}</span>/{n(100)}
        </span>
      </span>
      {compare && <span className="-mt-1 text-sm text-muted-foreground">{compare}</span>}
    </button>
  );
}

export default function RouteScreen() {
  return (
    <Suspense>
      <RoutePlanner />
    </Suspense>
  );
}
