"use client";

// Build steps 3 and 4 of the owner's core set (3 Dec 2026). Step 3: the profile completion ring
// (the plan ring's style, a check mark at 100%), the missing-info banner under Home's greeting,
// the avatar's ring and amber dot, and the Profile page's sections. Step 4: Home's personal
// Danger Meter with today's health status (Stable / Watch / Flare-up in green, amber and red),
// the meter's confidence, four suggestions and the check-in details.
// 4 Dec 2026, owner: Home goes "Today first" (DESIGN.md #29): the Today card (headline, gauge,
// check-in, folded toggles), the best-time strip, Do today, Your plan today and Tomorrow.
// Front-end only: worked out in the browser from the sample data and the answers saved in this
// browser. Health information, not a diagnosis.
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight, Backpack, Check, CheckCircle2, Clock, CloudSun, Frown, HeartPulse, Info, ListChecks,
  RotateCcw, ShieldCheck, Siren, SlidersHorizontal, Smile,
} from "lucide-react";
import { Card, CardTitle, Dialog, Notice, Pill, Segmented, btnClass, inputClass } from "@/components/kit";
import { CountUp, Ring, useToast } from "@/components/dash";
import { Avatar } from "@/components/avatar";
import { DangerMeter } from "@/components/DangerMeter";
import { useI18n, useNum, useTx } from "@/lib/i18n";
import { askQuestion, useDemo } from "@/lib/demo-store";
import { SCHEMA, isVisible, type CheckIn, type FieldDef, type HealthProfile, type Localized } from "@/lib/profile";
import { placeByName, placeLabel } from "@/lib/locations";
import { profileCompletion } from "@/lib/profileCompletion";
import { pefPercent, type HealthStatusId } from "@/lib/healthStatus";
import { DANGER_SIGNS, EMPTY_CHECK_IN, READINGS, answerCheckIn, readingProblem, saveCheckIn, type CheckInChoice } from "@/lib/checkIn";
import type { MeterResult } from "@/lib/meter";
import { homeOutdoorNote } from "@/lib/dayWords";
import { adviceLevel, type OutdoorResult } from "@/lib/outdoor";
import type { Suggestion, SuggestionAction, SuggestionResult } from "@/lib/suggestions";
import { LEVELS, SCORE_BANDS, type ActivityId, type ProtectionId } from "@/lib/risk";
import { AQI_BN, AQI_SHORT, LEVEL_BN, LEVEL_STYLE, aqiCategory, aqiHex, levelTint } from "@/lib/levels";
import rules from "@/data/risk-rules.json";
import planToday from "@/data/plan-today.json";
import { cn } from "@/lib/utils";

/** "{pct}% complete" with the reader's digits. */
function useFill() {
  const n = useNum();
  return (text: string, params: Record<string, string | number>) => text.replace(/\{(\w+)\}/g, (m: string, k: string) => (params[k] == null ? m : n(params[k])));
}

/** "165" or "১৬৫" → 165. */
function parseNumber(text: string): number | null {
  const ascii = text.trim().replace(/[০-৯]/g, (d) => String(d.charCodeAt(0) - 0x09e6));
  return /^\d+(\.\d+)?$/.test(ascii) ? Number(ascii) : null;
}

// ---------- Step 3: completion ring, banner, avatar, Profile sections ----------

/** How much of the profile is answered, not how healthy someone is. The plan ring's style; a check mark at 100%. */
export function CompletionRing({ percent, size = 56, stroke = 5, label, children }: {
  percent: number;
  size?: number;
  stroke?: number;
  label: string;
  children?: React.ReactNode;
}) {
  const n = useNum();
  return (
    <div role="progressbar" aria-valuenow={percent} aria-valuemin={0} aria-valuemax={100} aria-label={label} className="shrink-0">
      <Ring value={percent} max={100} size={size} stroke={stroke}>
        {children ??
          (percent >= 100 ? (
            <Check aria-hidden className="text-primary" strokeWidth={3} style={{ width: size * 0.38, height: size * 0.38 }} />
          ) : (
            <span className={cn("font-semibold tracking-tight tabular-nums", size >= 90 ? "text-2xl" : size >= 56 ? "text-sm" : "text-xs")}>{n(percent)}%</span>
          ))}
      </Ring>
    </div>
  );
}

/** The header avatar for a patient: a thin completion ring, and an amber dot while conditions or medicine instructions are missing. */
export function ProfileAvatar({ name, className }: { name: string; className?: string }) {
  const { t } = useI18n();
  const fill = useFill();
  const { state } = useDemo();
  const c = profileCompletion(state.health);
  const C = t.health.completion;
  const title = [name, fill(C.ring, { pct: c.percent }), c.importantMissing ? C.important : null].filter(Boolean).join(" · ");
  return (
    <Link href="/dashboard/profile" title={title} aria-label={title} className={cn("relative rounded-full", className)}>
      <Ring value={c.percent} size={40} stroke={2.5}>
        <Avatar src={state.profile.photo} name={name} className="size-8 text-[11px]" />
      </Ring>
      {c.importantMissing && <span aria-hidden className="absolute top-0 right-0 size-3 rounded-full bg-foreground ring-2 ring-background" />}
    </Link>
  );
}

/** Home's banner under the greeting: one missing field at a time, the one that helps the meter most. It never blocks anything. */
export function MissingInfoBanner({ className }: { className?: string }) {
  const { t } = useI18n();
  const fill = useFill();
  const { state, update } = useDemo();
  const c = profileCompletion(state.health);
  const next = c.next;
  if (!next) return null;
  const B = t.health.banner;
  return (
    <div className={cn("flex flex-col gap-3 rounded-[1.4rem] bg-card p-4 shadow-card sm:flex-row sm:items-center sm:gap-4", className)}>
      <div className="flex min-w-0 flex-1 items-center gap-4">
        <CompletionRing percent={c.percent} size={48} stroke={4} label={fill(t.health.completion.ring, { pct: c.percent })} />
        <p className="text-sm leading-snug">
          <span className="font-medium">{(B.fields as Record<string, string>)[next]}</span> <span className="text-muted-foreground">{B.minute}</span>
        </p>
      </div>
      <button type="button" onClick={() => update((s) => askQuestion(s, next))} className="btn-ink glaze h-10 shrink-0 self-start px-4 text-sm sm:self-auto">
        {B.add} <ArrowRight className="size-3.5" />
      </button>
    </div>
  );
}

/** One saved answer as text, in the reader's language ("Asthma, Allergic rhinitis", "Mohammadpur, Dhaka city"). */
function useAnswerText() {
  const { t, lang } = useI18n();
  const n = useNum();
  const tx = useTx();
  const H = t.health;
  type Copy = { unit?: string; options?: Record<string, string> };
  const copy = (id: string) => (H.fields as unknown as Record<string, Copy | undefined>)[id];
  const opt = (id: string, o: string) =>
    copy(id)?.options?.[o] ?? (o === "yes" ? H.yes : o === "no" ? H.no : ((H.escapes as Record<string, string>)[o] ?? tx(o)));
  return (f: FieldDef, p: HealthProfile): string | null => {
    const v: unknown = p[f.id];
    if (v == null || v === "") return null;
    if (f.id === "language") return v === "bn" ? "বাংলা" : "English";
    if (typeof v === "string" && (f.escapes ?? []).includes(v)) return opt(f.id, v);
    switch (f.type) {
      case "single":
        return opt(f.id, String(v));
      case "multi":
        return Array.isArray(v) ? v.map((o) => opt(f.id, String(o))).join(", ") : opt(f.id, String(v));
      case "number":
        return typeof v === "number" ? `${n(v)}${copy(f.id)?.unit ? ` ${copy(f.id)!.unit}` : ""}` : opt(f.id, String(v));
      case "scale":
        return typeof v === "number" ? (copy(f.id)?.options?.[String(v)] ?? n(v)) : opt(f.id, String(v));
      case "yesNoSet": {
        const answers = Object.values(v as Record<string, boolean>);
        const yes = answers.filter(Boolean).length;
        return lang === "bn" ? `${n(answers.length)}টির মধ্যে ${n(yes)}টিতে হ্যাঁ` : `Yes to ${yes} of ${answers.length}`;
      }
      case "medicines":
        return Array.isArray(v) ? (v as { name: string }[]).map((m) => m.name).filter(Boolean).join(", ") : opt(f.id, String(v));
      case "reports":
        return Array.isArray(v) ? (lang === "bn" ? `${n(v.length)}টি রিপোর্ট` : `${v.length} report${v.length === 1 ? "" : "s"}`) : opt(f.id, String(v));
      case "place":
        return placeByName(String(v)) ? placeLabel(String(v), lang) : opt(f.id, String(v));
      case "contact": {
        const c = v as { name?: string; phone?: string };
        return [c.name, c.phone].filter(Boolean).join(" · ") || null;
      }
      default:
        return String(v);
    }
  };
}

/**
 * Profile: the ring, and each section's "x of y answered" with a dot while something is missing.
 * Every answer can be changed (owner, 4 Dec 2026): "See answers" opens the section in a popup, one
 * row per question with its answer and Edit, which opens that question in the sign-up popup.
 */
export function HealthProfileCard({ className }: { className?: string }) {
  const { t } = useI18n();
  const fill = useFill();
  const { state, update } = useDemo();
  const answer = useAnswerText();
  const [open, setOpen] = useState<string | null>(null);
  const p = state.health;
  const c = profileCompletion(p);
  const C = t.health.completion;
  const short = C.short as Record<string, string>;
  const sectionName = (id: string) => (t.health.sections as Record<string, string>)[id];
  // Follow-up answers (cigarettes a day, kind of dusty work) are changed with their main question
  const fieldsOf = (id: string) => SCHEMA.fields.filter((f) => f.section === id && !f.optional && isVisible(f, p));
  const edit = (id: FieldDef["id"]) => {
    setOpen(null);
    update((st) => askQuestion(st, id));
  };
  return (
    <Card className={className}>
      <CardTitle icon={HeartPulse}>{C.title}</CardTitle>
      <div className="flex items-center gap-5">
        <CompletionRing percent={c.percent} size={96} stroke={8} label={fill(C.ring, { pct: c.percent })} />
        <div className="min-w-0">
          <p className="text-xl font-semibold tracking-tight">{fill(C.complete, { pct: c.percent })}</p>
        </div>
      </div>
      <ul className="mt-5 flex flex-col divide-y">
        {c.sections.map((s) => {
          const first = s.missing.find((id) => id !== "language");
          return (
            <li key={s.id} className="flex items-center gap-3 py-3">
              <span aria-hidden className={cn("size-2 shrink-0 rounded-full", first ? "bg-foreground" : "bg-transparent")} />
              <div className="min-w-0 flex-1">
                <div className="text-sm font-medium">{sectionName(s.id)}</div>
                <div className="text-xs text-muted-foreground">{fill(C.answered, { x: s.answered, y: s.total })}</div>
              </div>
              {first && (
                <button type="button" onClick={() => update((st) => askQuestion(st, first))} className="btn-ink h-9 shrink-0 px-4 text-xs">
                  {C.answer}
                </button>
              )}
              <button type="button" onClick={() => setOpen(s.id)} aria-haspopup="dialog" className={cn(btnClass("outline", "sm"), "shrink-0")}>
                {C.view}
              </button>
            </li>
          );
        })}
      </ul>
      <Dialog open={open != null} onClose={() => setOpen(null)} title={open ? sectionName(open) : ""} sub={C.sectionSub} closeLabel={t.health.today.close}>
        <dl className="divide-y divide-foreground/8">
          {open &&
            fieldsOf(open).map((f) => {
              const text = answer(f, p);
              return (
                <div key={f.id} className="flex items-center gap-3 py-3 text-sm">
                  <div className="min-w-0 flex-1">
                    <dt className="text-xs text-muted-foreground">{short[f.id] ?? f.id}</dt>
                    <dd className={cn("mt-0.5", text ? "font-medium" : "text-muted-foreground")}>{text ?? C.notAnswered}</dd>
                  </div>
                  <button type="button" onClick={() => edit(f.id)} className={cn(text ? btnClass("ghost", "sm") : "btn-ink h-9 px-4 text-xs", "shrink-0")}>
                    {text ? C.edit : C.answer}
                  </button>
                </div>
              );
            })}
        </dl>
      </Dialog>
    </Card>
  );
}

// ---------- Step 4: health status, personal meter, suggestions, check-in ----------

const STATUS_TONE: Record<Exclude<HealthStatusId, "urgent">, { pill: "leaf" | "warn" | "danger" | "default"; dot: string }> = {
  // DESIGN.md #30: grey pills, the colour is only in the dot
  stable: { pill: "default", dot: "bg-leaf" },
  watch: { pill: "default", dot: "bg-amber-500" },
  flare: { pill: "default", dot: "bg-red-600" },
  unknown: { pill: "default", dot: "bg-muted-foreground/60" },
};

/** Stable / Watch / Flare-up, or "Not checked in yet". Urgent has no pill: the urgent-help screen opens instead. */
export function StatusPill({ status }: { status: HealthStatusId }) {
  const { t } = useI18n();
  if (status === "urgent") return null;
  const tone = STATUS_TONE[status];
  return (
    <Pill tone={tone.pill} className="gap-1.5">
      <span aria-hidden className={cn("size-1.5 rounded-full", tone.dot)} />
      {t.health.status[status]}
    </Pill>
  );
}

/** Shown instead of the meter, the suggestions and the route planner after a danger sign in today's check-in. */
export function UrgentCard({ meter, className }: { meter?: MeterResult; className?: string }) {
  const { t, lang } = useI18n();
  const M = t.health.home;
  return (
    <Card className={cn("flex flex-col items-start gap-3", className)}>
      <CardTitle icon={Siren}>{M.urgentTitle}</CardTitle>
      <p className="text-base">{M.urgentBody}</p>
      {meter && <p className="text-base">{meter.health.reasons.map((r) => r.text[lang]).join(" ")}</p>}
      <Link href="/dashboard/emergency" className="inline-flex h-10 items-center gap-1.5 rounded-full bg-red-600 px-4 text-sm font-medium text-white hover:bg-red-700">
        <Siren className="size-4" aria-hidden /> {M.urgentLink}
      </Link>
    </Card>
  );
}

const ACTIVITIES = Object.keys(rules.activity) as ActivityId[];
const PROTECTIONS = Object.keys(rules.protection) as ProtectionId[];

export interface MeterControls {
  activity: ActivityId;
  setActivity: (a: ActivityId) => void;
  protection: ProtectionId;
  setProtection: (p: ProtectionId) => void;
}

type LevelId = MeterResult["level"]["id"];

// ---------- "Today first" Home (owner, 4 Dec 2026: DESIGN.md #29) ----------

/**
 * One choice per pill. Slim text pills, no icons (owner, 4 Dec 2026: the icon tiles "look fat") and
 * no multipliers (owner, 4 Dec 2026: no calculations on screen); the picked one is outlined in ink and
 * the risk score in the footer updates live.
 */
function FactorTiles<T extends string>({ title, ids, value, onPick, names, className }: {
  title: string;
  ids: T[];
  value: T;
  onPick: (id: T) => void;
  names: Record<string, string>;
  className?: string;
}) {
  return (
    <fieldset className={className}>
      <legend className="mb-2 text-xs font-medium text-muted-foreground">{title}</legend>
      <div className="flex flex-wrap gap-2">
        {ids.map((id) => {
          const on = id === value;
          return (
            <button
              key={id}
              type="button"
              aria-pressed={on}
              onClick={() => onPick(id)}
              className={cn(
                "inline-flex h-10 items-center gap-2 rounded-full px-4 text-sm font-medium transition-colors outline-none focus-visible:ring-2 focus-visible:ring-foreground",
                on ? "bg-card ring-2 ring-foreground" : "bg-muted hover:bg-foreground/[0.07]",
              )}
            >
              {names[id]}
            </button>
          );
        })}
      </div>
    </fieldset>
  );
}

/** The live risk score, for a popup's footer. */
function ScoreBadge({ meter, label }: { meter: MeterResult; label: string }) {
  const n = useNum();
  return (
    <div aria-live="polite" className="min-w-0">
      <div className="text-[11px] text-muted-foreground">{label}</div>
      <div className="flex items-center gap-1.5 text-2xl leading-none font-semibold tabular-nums">
        <span aria-hidden className="size-2 rounded-full" style={{ background: LEVEL_STYLE[meter.level.id].hex }} />
        <CountUp value={meter.score} />
        <span className="-ml-1 text-sm font-medium text-muted-foreground">/{n(100)}</span>
      </div>
    </div>
  );
}

/**
 * The two numbers that matter most (owner, 4 Dec 2026: "risk score, AQI"): the air in the person's
 * area and their own risk score out of 100. No arithmetic on screen (owner, 4 Dec 2026): the score
 * comes from the health answers, the report values and the air together, so it isn't shown as a sum.
 * The risk tile is outlined in ink; the dots use the risk colours (DESIGN.md #30).
 */
function RiskNumbers({ aqi, area, meter }: { aqi: number; area: string; meter: MeterResult }) {
  const { t, lang } = useI18n();
  const n = useNum();
  const tx = useTx();
  const fill = useFill();
  const E = t.health.today.equation;
  const cat = aqiCategory(aqi);
  const air = lang === "bn" ? AQI_BN[cat.level] : (AQI_SHORT.en[cat.level] ?? cat.label);
  const word = (t.health.today.words as Record<LevelId, string>)[meter.level.id];
  const tile = "relative flex min-w-0 flex-col gap-1 rounded-2xl p-3 sm:p-4";
  const label = "text-[11px] leading-tight font-medium sm:truncate sm:text-xs";
  const value = "text-3xl leading-none font-semibold tracking-tight sm:text-4xl";
  const sub = "flex min-w-0 items-start gap-1.5 text-[11px] leading-tight sm:items-center sm:text-xs [&>span:last-child]:sm:truncate";
  return (
    <dl aria-label={E.label} className="mt-6 grid grid-cols-2 gap-2.5 sm:gap-3.5">
      <div className={cn(tile, "bg-muted")}>
        <dt className={cn(label, "text-muted-foreground")}>{fill(E.air, { area: tx(area) })}</dt>
        <dd className={value}>
          <CountUp value={aqi} />
          <span className="ml-1 text-xs font-medium text-muted-foreground sm:text-sm">AQI</span>
        </dd>
        <dd className={sub}>
          <span aria-hidden className="mt-0.5 size-2 shrink-0 rounded-full sm:mt-0" style={{ background: aqiHex(aqi) }} />
          <span>{air}</span>
        </dd>
      </div>
      <div className={cn(tile, "bg-card ring-2 ring-foreground")}>
        <dt className={cn(label, "text-muted-foreground")}>{E.risk}</dt>
        <dd className={value}>
          <CountUp value={meter.score} />
          <span className="ml-0.5 text-xs font-medium text-muted-foreground sm:text-sm">/{n(100)}</span>
        </dd>
        <dd className={sub}>
          <span aria-hidden className="mt-0.5 size-2 shrink-0 rounded-full sm:mt-0" style={{ background: LEVEL_STYLE[meter.level.id].hex }} />
          <span>{word}</span>
        </dd>
      </div>
    </dl>
  );
}

/**
 * Home's first card: is it safe for me today, and what do I do? A plain-words headline for the
 * patient's own level, the status and confidence, the gauge, the AQI and the risk score out of 100, and the
 * check-in. The activity and mask toggles and "Why this level?" are folded under "Adjust for your plans".
 */
export function TodayCard({ aqi, area, meter, outdoor, controls, className }: { aqi: number; area: string; meter: MeterResult; outdoor: OutdoorResult; controls: MeterControls; className?: string }) {
  const { t, lang } = useI18n();
  const n = useNum();
  const fill = useFill();
  const tx = useTx();
  const { state } = useDemo();
  const [dialog, setDialog] = useState<"adjust" | "why" | null>(null);
  // Urgent replaces the meter; the check-in stays under it so a mistyped reading can still be changed
  if (meter.urgent) {
    return (
      <div className={cn("flex flex-col gap-4", className)}>
        <UrgentCard meter={meter} />
        <Card>
          <CheckInBody meter={meter} />
        </Card>
      </div>
    );
  }
  const H = t.health;
  const M = H.home;
  const T = H.today;
  const copy = T.levels[meter.level.id];
  // The advice never says more than the outdoor decision allows (task 1.2), whatever mask or purifier is picked
  const advice = T.levels[adviceLevel(outdoor, meter.level.id)].advice;
  const outdoorNote = homeOutdoorNote(outdoor, meter.level.id, controls.protection);
  const levelName = lang === "bn" ? LEVEL_BN[meter.level.id] : meter.level.label;
  const reasons = meter.health.reasons.map((r) => r.text[lang]).join(" ");
  const confidence = fill(H.status.confidence, { level: H.status.levels[meter.confidence] });
  const word = (T.words as Record<string, string>)[meter.level.id];
  // "Why this level?" lists what the score is based on, never how it's multiplied (owner, 4 Dec 2026)
  const B = M.basis;
  const p = state.health;
  const conditionNames = (Array.isArray(p.conditions) ? p.conditions : [])
    .filter((c) => c !== "none" && c !== "notSure" && c !== "other")
    .map((c) => (H.fields.conditions.options as Record<string, string>)[c]);
  if (p.smoking === "current") conditionNames.push(B.smoker);
  const reportList = Array.isArray(p.reports) ? p.reports : [];
  const basis: [string, string][] = [
    [fill(B.air, { area: tx(area) }), `${lang === "bn" ? "একিউআই" : "AQI"} ${n(aqi)}`],
    [B.health, [conditionNames.length ? conditionNames.join(", ") : B.noConditions, meter.base.source === "doctor" ? B.byDoctor : null].filter(Boolean).join(" · ")],
    [
      B.reports,
      meter.base.findings.items.length
        ? B.reportsApproved
        : meter.base.findings.pending.length
          ? B.reportsPending
          : reportList.length
            ? fill(B.reportsOnFile, { n: n(reportList.length) })
            : B.reportsNone,
    ],
    [B.checkIn, H.status[meter.health.status]],
    [B.plans, `${(M.activity as Record<string, string>)[controls.activity]} · ${(M.protection as Record<string, string>)[controls.protection]}`],
  ];

  return (
    <Card className={cn("overflow-hidden", className)}>
      <div className="grid items-center gap-6 md:grid-cols-[minmax(0,1fr)_auto]">
        <div className="min-w-0">
          <span className="eyebrow text-muted-foreground">{T.eyebrow}</span>
          <h2 className="mt-2 text-3xl leading-tight font-semibold tracking-tight text-balance sm:text-4xl">{copy.headline}</h2>
          <p className="mt-2 text-base text-pretty">{advice}</p>
          {outdoorNote && <p className="mt-1 text-base text-pretty">{outdoorNote[lang]}</p>}
          <div className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-1.5" title={confidence}>
            <StatusPill status={meter.health.status} />
          </div>
          {reasons && meter.health.status !== "unknown" && <p className="mt-2 text-sm text-muted-foreground">{reasons}</p>}
          {meter.floor && <p className="mt-2 text-sm">{fill(M.floor, { level: levelName })}</p>}
          {meter.mayUnderestimate && <p className="mt-2 text-sm text-amber-800">{H.onboarding.finish.underestimate}</p>}
        </div>
        <DangerMeter compact hideValue value={meter.score} level={meter.level} className="w-44 justify-self-center sm:w-52" />
      </div>
      <RiskNumbers aqi={aqi} area={area} meter={meter} />

      <div className="mt-3 flex flex-wrap gap-2">
        <button type="button" onClick={() => setDialog("adjust")} aria-haspopup="dialog" className={btnClass("outline", "sm")}>
          <SlidersHorizontal /> {T.adjust}
        </button>
        <button type="button" onClick={() => setDialog("why")} aria-haspopup="dialog" className={btnClass("ghost", "sm")}>
          <Info /> {M.why}
        </button>
      </div>

      <div className="mt-6 border-t border-foreground/8 pt-5">
        <CheckInBody meter={meter} />
      </div>

      {/* Popups, not drop-downs (owner, 4 Dec 2026). The score in each updates live. */}
      <Dialog
        open={dialog === "adjust"}
        onClose={() => setDialog(null)}
        title={T.adjust}
        sub={T.adjustSub}
        closeLabel={T.close}
        footer={
          <div className="flex w-full items-center gap-3">
            <ScoreBadge meter={meter} label={T.equation.risk} />
            <button type="button" onClick={() => { controls.setActivity("rest"); controls.setProtection("none"); }} className={cn(btnClass("ghost", "sm"), "ml-auto")}>
              <RotateCcw /> {T.reset}
            </button>
            <button type="button" onClick={() => setDialog(null)} className="btn-ink h-10 px-5 text-sm">{T.detailsDone}</button>
          </div>
        }
      >
        <FactorTiles title={M.doing} ids={ACTIVITIES} value={controls.activity} onPick={controls.setActivity} names={M.activity as Record<string, string>} />
        <FactorTiles title={M.protectionLabel} ids={PROTECTIONS} value={controls.protection} onPick={controls.setProtection} names={M.protection as Record<string, string>} className="mt-5" />
      </Dialog>

      <Dialog open={dialog === "why"} onClose={() => setDialog(null)} title={M.why} sub={confidence} closeLabel={T.close}>
        <div className="flex items-center justify-between gap-4 rounded-2xl border-2 border-foreground p-4">
          <span className="text-sm font-medium">{T.equation.risk}</span>
          <span className="flex items-center gap-2.5">
            <span className="text-3xl leading-none font-semibold tabular-nums">{n(meter.score)}<span className="text-base font-medium text-muted-foreground">/{n(100)}</span></span>
            <span className="flex items-center gap-1.5 text-sm"><span aria-hidden className="size-2 rounded-full" style={{ background: LEVEL_STYLE[meter.level.id].hex }} />{word}</span>
          </span>
        </div>
        {/* The 1–100 bands, one per level, the same slices as the dial */}
        <ol className="mt-4 grid grid-cols-6 gap-1 text-center text-[11px] leading-tight">
          {LEVELS.map((lv) => {
            const on = lv.id === meter.level.id;
            const [lo, hi] = SCORE_BANDS[lv.id];
            return (
              <li key={lv.id} className={on ? "font-semibold text-foreground" : "text-muted-foreground"}>
                <span aria-hidden className={cn("mb-1.5 block rounded-full", on ? "h-2" : "h-1.5 opacity-60")} style={{ background: LEVEL_STYLE[lv.id].hex }} />
                <span className="block">{(T.words as Record<string, string>)[lv.id]}</span>
                <span className="block tabular-nums">{n(lo)}–{n(hi)}</span>
              </li>
            );
          })}
        </ol>
        <h3 className="mt-6 text-xs font-medium text-muted-foreground">{B.title}</h3>
        <dl className="mt-1 divide-y divide-foreground/8 text-sm">
          {basis.map(([k, v]) => (
            <div key={k} className="flex items-baseline justify-between gap-4 py-2.5">
              <dt className="shrink-0 text-muted-foreground">{k}</dt>
              <dd className="text-right font-medium">{v}</dd>
            </div>
          ))}
        </dl>
      </Dialog>
    </Card>
  );

}

export interface DayPart {
  id: "morning" | "midday" | "afternoon" | "evening" | "night";
  low: number;
  high: number;
  level: LevelId;
}

/** "Best time to go out today": five parts of the day in the patient's own level colours, with a word and the best one ticked. Tap one for its AQI. */
export function BestTimeStrip({ parts, window, indoors, className }: { parts: DayPart[]; window: string; /** Outdoor activity is not OK today (lib/outdoor) */ indoors: boolean; className?: string }) {
  const { t } = useI18n();
  const tx = useTx();
  const fill = useFill();
  const [picked, setPicked] = useState<DayPart["id"] | null>(null);
  const B = t.health.today.best;
  const words = t.health.today.words;
  const best = parts.reduce((a, b) => (b.high < a.high ? b : a), parts[0]);
  const shown = parts.find((p) => p.id === picked);
  return (
    <Card className={className}>
      <CardTitle icon={Clock}>{fill(indoors ? B.titleIndoors : B.title, { window: tx(window) })}</CardTitle>
      <div role="group" aria-label={`${B.group}. ${B.sub}`} className="mt-1 grid grid-cols-5 gap-1.5 sm:gap-2">
        {parts.map((p) => {
          const isBest = p.id === best.id;
          const on = p.id === picked;
          return (
            <button
              key={p.id}
              type="button"
              aria-pressed={on}
              title={`${B.parts[p.id]} · ${B.hours[p.id]} · AQI ${p.low}–${p.high}`}
              onClick={() => setPicked(on ? null : p.id)}
              className="group flex min-w-0 flex-col items-stretch gap-1.5 rounded-2xl text-left outline-none"
            >
              <span
                style={{ background: levelTint(p.level) }}
                className={cn(
                  "relative grid h-16 place-items-center rounded-xl px-1 text-center text-[11px] leading-tight font-semibold text-foreground transition-all sm:h-20 sm:text-sm",
                  isBest && "ring-2 ring-foreground",
                  on ? "-translate-y-1 shadow-card-hover" : "group-hover:-translate-y-0.5 group-focus-visible:outline-2 group-focus-visible:outline-offset-2 group-focus-visible:outline-foreground",
                )}
              >
                {words[p.level]}
                {isBest && (
                  <span className="absolute -top-2 left-1/2 inline-flex -translate-x-1/2 items-center gap-0.5 rounded-full bg-foreground px-1.5 py-0.5 text-[10px] font-medium whitespace-nowrap text-background">
                    <Check className="size-3" aria-hidden /> {indoors ? B.tagIndoors : B.tag}
                  </span>
                )}
              </span>
              <span className="truncate text-center text-[11px] font-medium sm:text-xs">{B.parts[p.id]}</span>
              <span className="hidden truncate text-center text-[11px] text-muted-foreground sm:block">{B.hours[p.id]}</span>
            </button>
          );
        })}
      </div>
      <p className="text-sm" aria-live="polite">
        {shown && <span className="mt-4 block">{fill(B.detail, { part: B.parts[shown.id], hours: B.hours[shown.id], low: shown.low, high: shown.high })}</span>}
      </p>
    </Card>
  );
}

const ACTION_HREF: Record<SuggestionAction, string> = { checkIn: "#check-in", planRoute: "/dashboard/route", bookTeleconsult: "/dashboard/doctors" };
/** "Plan a route" about a saved area opens the planner with it: from home, or to work or study */
function actionHref(s: Suggestion, home: string | null): string {
  if (s.action !== "planRoute" || !s.area) return ACTION_HREF[s.action!];
  return `${ACTION_HREF.planRoute}?${s.area === home ? "from" : "to"}=${encodeURIComponent(s.area)}`;
}

/** "Do today": the first three of today's suggestions from the health-by-AQI matrix, each with its source, and "See all". */
export function DoTodayCard({ suggestions, level, carry, className }: { suggestions: SuggestionResult; level: LevelId; /** What to carry today (lib/dayWords), if anything */ carry: Localized | null; className?: string }) {
  const { t, lang } = useI18n();
  const n = useNum();
  const fill = useFill();
  const { state } = useDemo();
  const [all, setAll] = useState(false);
  if (suggestions.urgent) return null;
  const S = t.health.home;
  const T = t.health.today;
  const first = suggestions.top.slice(0, 3);
  // Numbered steps on white rows, so they read as things to do; the carry reminder below is a
  // separate amber callout at full text size (owner, 4 Dec 2026: "I can not differentiate the tasks
  // and the notice"). "See all" opens a popup rather than growing the card.
  const steps = (items: SuggestionResult["all"]) => (
    <ol className="flex flex-col divide-y divide-foreground/8">
      {items.map((s, i) => (
        <li key={s.id} title={s.source.label[lang]} className="flex items-start gap-3 py-3 first:pt-0 last:pb-0">
          <span aria-hidden className="grid size-6 shrink-0 place-items-center rounded-full bg-foreground text-xs font-semibold text-background tabular-nums">{n(i + 1)}</span>
          <span className="min-w-0 flex-1 text-[15px] leading-snug">{s.text[lang]}</span>
          {s.action && (
            <Link href={actionHref(s, state.health.homeArea)} className={cn(btnClass("outline", "sm"), "h-8 shrink-0 px-3 text-xs")}>
              {(S.actions as Record<string, string>)[s.action]} <ArrowRight />
            </Link>
          )}
        </li>
      ))}
    </ol>
  );
  return (
    <Card className={className}>
      <CardTitle
        icon={ShieldCheck}
        action={
          suggestions.all.length > first.length && (
            <button type="button" onClick={() => setAll(true)} aria-haspopup="dialog" className="text-sm font-medium text-primary hover:underline">
              {fill(S.seeAll, { n: suggestions.all.length })}
            </button>
          )
        }
      >
        <span className="inline-flex items-center gap-2">
          {T.doToday}
          <span aria-hidden className={cn("size-2.5 rounded-full", LEVEL_STYLE[level].bg)} />
        </span>
      </CardTitle>
      {steps(first)}
      {carry && (
        <div className="mt-5 flex items-start gap-3 rounded-2xl bg-amber-50 p-4 ring-1 ring-amber-200/70">
          <span className="grid size-10 shrink-0 place-items-center rounded-full bg-card shadow-card"><Backpack className="size-5 text-amber-700" aria-hidden /></span>
          <div className="min-w-0">
            <div className="text-sm font-semibold">{T.beforeLeave}</div>
            <p className="mt-0.5 text-base leading-relaxed">{carry[lang]}</p>
          </div>
        </div>
      )}
      {suggestions.n95Caution && <p className="mt-3 text-[13px] leading-relaxed text-muted-foreground">{suggestions.n95Caution[lang]}</p>}
      <Dialog open={all} onClose={() => setAll(false)} title={T.doToday} closeLabel={T.close}>
        {steps(suggestions.all)}
      </Dialog>
    </Card>
  );
}

/** "Your plan today": the day ring and the next task, then three numbers: today's tasks done, green points and reliever days in the last 7. */
export function PlanTodayCard({ day, total, relieverDays, points, trip, className }: {
  day: number;
  total: number;
  relieverDays: number;
  points: number;
  /** The trip saved on the route planner, in one line */
  trip?: { text: string; href: string };
  className?: string;
}) {
  const { t } = useI18n();
  const n = useNum();
  const tx = useTx();
  const fill = useFill();
  const { state } = useDemo();
  const P = t.health.today.plan;
  const done = planToday.tasks.filter((task) => state.taskEntries[task.id]?.status === "done").length;
  const next = planToday.tasks.find((task) => !state.taskEntries[task.id]);
  return (
    <Card className={cn("flex flex-col", className)}>
      <CardTitle icon={ListChecks}>{P.title}</CardTitle>
      <div className="flex items-center gap-5">
        <Ring value={day} max={total} size={96} stroke={8}>
          <div>
            <div className="text-xl tracking-tight tabular-nums">{n(day)}</div>
            <div className="text-[10px] text-muted-foreground">/ {n(total)}</div>
          </div>
        </Ring>
        <div className="min-w-0 flex-1">
          <p className="text-sm font-medium">{fill(P.day, { day, total })}</p>
          <p className="mt-2 text-sm">
            {next ? (
              <>
                <span className="text-muted-foreground">{P.next}</span> <span className="font-medium">{tx(next.title)}</span>{" "}
                <span className="text-muted-foreground">· {tx(next.time)}</span>
              </>
            ) : (
              P.allDone
            )}
          </p>
          {trip && (
            <p className="mt-1.5 text-sm">
              <span className="text-muted-foreground">{P.trip}</span>{" "}
              <Link href={trip.href} className="font-medium hover:text-primary">{trip.text}</Link>
            </p>
          )}
        </div>
      </div>
      {/* One slim row of three numbers on the white card (owner, 5 Dec 2026: the grey tiles were "fat" and hard to read) */}
      <dl className="mt-5 grid grid-cols-[1fr_1.3fr_1fr] divide-x divide-foreground/10 border-t border-foreground/8 pt-4">
        {[
          { label: P.statTasks, value: <>{n(done)}<span className="text-base leading-none font-medium text-muted-foreground">/{n(planToday.tasks.length)}</span></> },
          {
            label: P.statPoints,
            value: <CountUp value={points} />,
            title: fill(P.points, { points }),
            extra: points >= 100 && (
              <span className="order-3 flex items-center gap-1.5 text-xs font-medium whitespace-nowrap">
                <span aria-hidden className="size-1.5 shrink-0 rounded-full bg-leaf" />
                {P.statPointsFree}
              </span>
            ),
          },
          { label: P.statReliever, value: <>{n(relieverDays)}<span className="text-base leading-none font-medium text-muted-foreground">/{n(7)}</span></>, title: fill(P.reliever, { n: relieverDays }) },
        ].map((s) => (
          <div key={s.label} title={s.title} className="flex min-w-0 flex-col gap-1.5 px-3 first:pl-0 last:pr-0">
            <dt className="order-2 text-xs text-muted-foreground">{s.label}</dt>
            <dd className="order-1 text-[1.75rem] leading-none font-semibold tracking-tight tabular-nums">{s.value}</dd>
            {s.extra}
          </div>
        ))}
      </dl>
      <Link href="/dashboard/plan" className="mt-auto inline-flex items-center gap-2 pt-4 text-sm font-medium text-primary">
        {P.open} <ArrowRight className="size-4" />
      </Link>
    </Card>
  );
}

/** Tomorrow in one line: the patient's own level for tomorrow, why, the best time to go out, and tomorrow's AQI as a large number. */
export function TomorrowCard({ level, low, high, why, window, indoors, className }: { level: LevelId; low: number; high: number; why: string; /** Left out while a danger sign is showing: no go-out advice then */ window?: string; /** Outdoor activity is not OK tomorrow (lib/outdoor) */ indoors: boolean; className?: string }) {
  const { t } = useI18n();
  const n = useNum();
  const tx = useTx();
  const fill = useFill();
  const W = t.health.today.tomorrow;
  return (
    <Card className={cn("flex flex-col gap-4 sm:flex-row sm:items-center", className)}>
      <span className="grid size-12 shrink-0 place-items-center rounded-full bg-muted">
        <CloudSun className="size-5 text-foreground" aria-hidden />
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-xs text-muted-foreground">{W.title}</p>
        <p className="flex flex-wrap items-center gap-2 text-lg font-semibold tracking-tight">
          <span aria-hidden className={cn("size-2.5 rounded-full", LEVEL_STYLE[level].bg)} />
          {W.levels[level]}
        </p>
        <p className="mt-1 text-sm text-muted-foreground">
          {tx(why)} {window && fill(indoors ? W.bestIndoors : W.best, { window: tx(window) })}
        </p>
      </div>
      <div className="shrink-0 sm:px-2 sm:text-right">
        <div className="text-3xl leading-none font-semibold tracking-tight tabular-nums">{n(low)}–{n(high)}</div>
        <div className="mt-1 text-xs text-muted-foreground">{W.aqi}</div>
      </div>
      <Link href="/dashboard/forecast" className="btn-ink h-10 shrink-0 self-start px-4 text-sm sm:self-auto">
        {W.link} <ArrowRight className="size-3.5" />
      </Link>
    </Card>
  );
}

const SYMPTOMS = ["breathing", "coughWheeze", "eyeThroat"] as const;
const COMPACT = "gap-1.5 [&>button]:px-2.5 [&>button]:py-1 [&>button]:text-xs";

/**
 * The one check-in (task 1.1), used by Home, the Check-in page and Urgent help: a one-tap answer, then
 * its details. What is saved and what opens Urgent help is decided in lib/checkIn, not here.
 */
export function CheckInBody({ meter, diaryLink = true }: { meter?: MeterResult; diaryLink?: boolean }) {
  const { t } = useI18n();
  const router = useRouter();
  const toast = useToast();
  const { state, update } = useDemo();
  const n = useNum();
  const [detailsOpen, setDetailsOpen] = useState(false);
  const [changing, setChanging] = useState(false);
  // Kept here too, so the warning is still on screen after the details popup closes
  const [low, setLow] = useState<Partial<Record<keyof typeof READINGS, boolean>>>({});
  const K = t.health.checkIn;
  const T = t.health.today;
  const chosen = state.checkInToday;
  const asking = !chosen || changing || state.askAgain;

  const answer = (choice: CheckInChoice) => {
    const { openUrgent } = answerCheckIn(state, choice);
    update((s) => answerCheckIn(s, choice).state);
    setChanging(false);
    if (openUrgent) router.push("/dashboard/emergency");
    else toast(K.saved, K.choices[choice]);
  };

  // Each detail saves at once and moves the meter
  const save = (patch: Partial<CheckIn>) => {
    const { openUrgent } = saveCheckIn(state, patch);
    update((s) => saveCheckIn(s, patch).state);
    if (openUrgent) router.push("/dashboard/emergency");
  };

  return (
    <div id="check-in" className="scroll-mt-24">
      <div className="mb-3 flex items-center justify-between gap-3">
        <h3 className="text-base font-medium tracking-tight">{state.askAgain ? K.nowTitle : K.title}</h3>
        {diaryLink && <Link href="/dashboard/diary" className="text-xs font-medium text-primary">{K.diary}</Link>}
      </div>
      {!asking ? (
        <>
          <Notice tone="leaf" icon={CheckCircle2}>
            {K.doneLead} <b>{K.chosen[chosen]}</b>
            {K.doneTail}{" "}
            <button type="button" className="font-medium underline" onClick={() => setChanging(true)}>
              {K.change}
            </button>
          </Notice>
          {(low.pef || low.spo2) && !detailsOpen && <LowReading className="mt-3" />}
          <button type="button" onClick={() => { setLow({}); setDetailsOpen(true); }} aria-haspopup="dialog" className="mt-1 inline-flex min-h-11 items-center gap-1.5 text-sm font-medium text-primary">
            {T.addDetails} <ArrowRight className="size-4" />
          </button>
          {/* The details open in a popup (owner, 4 Dec 2026), with the risk score updating live as each answer saves */}
          <Dialog
            open={detailsOpen}
            onClose={() => setDetailsOpen(false)}
            title={T.detailsTitle}
            sub={K.details}
            closeLabel={T.close}
            aside={
              meter && !meter.urgent && (
                <div className="shrink-0 rounded-2xl px-3 py-2 text-right ring-2 ring-foreground" aria-live="polite">
                  <div className="text-[11px] text-muted-foreground">{T.equation.risk}</div>
                  <div className="flex items-center justify-end gap-1.5 text-2xl leading-none font-semibold tabular-nums">
                    <span aria-hidden className="size-2 rounded-full" style={{ background: LEVEL_STYLE[meter.level.id].hex }} />
                    {n(meter.score)}<span className="text-sm font-medium text-muted-foreground">/{n(100)}</span>
                  </div>
                </div>
              )
            }
            footer={
              <button type="button" onClick={() => setDetailsOpen(false)} className="btn-ink h-11 px-5 text-sm">
                {T.detailsDone}
              </button>
            }
          >
            <CheckInDetails checkIn={state.todayCheckIn ?? EMPTY_CHECK_IN} onChange={save} onLow={(k, on) => setLow((v) => ({ ...v, [k]: on }))} />
          </Dialog>
        </>
      ) : (
        // After "I'm safe now" the buttons stack on phones: bigger, and the longest word fits
        <div className={cn("grid gap-2", state.askAgain ? "sm:grid-cols-3" : "grid-cols-3")}>
          {[
            // Grey with black icons (DESIGN.md #30); "Very hard" opens urgent help, so its icon is red
            { id: "usual" as const, icon: Smile, cls: "bg-muted text-foreground hover:ring-foreground" },
            { id: "uncomfortable" as const, icon: Frown, cls: "bg-muted text-foreground hover:ring-foreground" },
            { id: "severe" as const, icon: Siren, cls: "bg-muted text-red-600 hover:ring-red-600" },
          ].map(({ id, icon: Icon, cls }) => (
            <button key={id} type="button" onClick={() => answer(id)} className={cn("flex items-center rounded-2xl py-3 font-medium ring-1 ring-foreground/[0.07] transition-all hover:-translate-y-0.5 sm:flex-row sm:justify-center sm:gap-2 sm:px-3 sm:text-sm", state.askAgain ? "min-h-14 gap-3 px-4 text-base" : "flex-col gap-1.5 px-1 text-xs", cls)}>
              <Icon className="size-6" /> <span className="text-foreground">{K.choices[id]}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

/** A reading too low to be likely: never saved, never called just a typing error. */
function LowReading({ className }: { className?: string }) {
  const { t } = useI18n();
  const K = t.health.checkIn;
  return (
    <div role="alert" className={cn("rounded-xl bg-red-50 p-3.5 text-base", className)}>
      <p className="font-medium">{K.lowReading}</p>
      <Link href="/dashboard/emergency" className="mt-2 inline-flex min-h-11 items-center gap-1.5 rounded-full bg-red-600 px-4 font-medium text-white hover:bg-red-700">
        <Siren className="size-4" aria-hidden /> {K.lowLink}
      </Link>
    </div>
  );
}

function CheckInDetails({ checkIn: c, onChange, onLow }: { checkIn: CheckIn; onChange: (patch: Partial<CheckIn>) => void; onLow: (k: keyof typeof READINGS, on: boolean) => void }) {
  const { t, lang } = useI18n();
  const n = useNum();
  const fill = useFill();
  const { state } = useDemo();
  const K = t.health.checkIn;
  const pct = pefPercent(c.pef, state.health.personalBestPef);
  return (
    <div className="flex flex-col gap-4">
      {/* Severe breathing is the "Very hard" button and "Very bad" below, so it isn't listed twice */}
      <fieldset>
        <legend className="text-base font-medium">{K.signs}</legend>
        <p className="mt-0.5 mb-2 text-sm text-muted-foreground">{K.signsHint}</p>
        <div className="flex flex-wrap gap-2">
          {DANGER_SIGNS.filter((d) => d.id !== "severeBreathing").map((d) => {
            const flags = c.redFlags ?? [];
            const on = flags.includes(d.id);
            return (
              <button
                key={d.id}
                type="button"
                aria-pressed={on}
                onClick={() => onChange({ redFlags: on ? flags.filter((f) => f !== d.id) : [...flags, d.id] })}
                className={cn("inline-flex min-h-11 items-center gap-2 rounded-full px-4 text-base font-medium", on ? "bg-card ring-2 ring-red-600" : "bg-muted hover:bg-foreground/[0.07]")}
              >
                {on ? <Check className="size-4 text-red-600" aria-hidden /> : <Siren className="size-4 text-red-600" aria-hidden />} {d.label[lang]}
              </button>
            );
          })}
        </div>
      </fieldset>
      {SYMPTOMS.map((k) => (
        <div key={k} className="flex flex-col gap-1.5">
          <span className="text-xs font-medium">{K.symptoms[k]}</span>
          <Segmented label={K.symptoms[k]} value={String(c[k])} onChange={(v) => onChange({ [k]: Number(v) })} options={K.scale.map((label, i) => ({ value: String(i), label }))} className={COMPACT} />
        </div>
      ))}
      <div className="flex flex-col gap-1.5">
        <span className="text-xs font-medium">{K.night}</span>
        <Segmented
          label={K.night}
          value={c.nightWaking ? "yes" : "no"}
          onChange={(v) => onChange({ nightWaking: v === "yes" })}
          options={[
            { value: "no", label: t.health.no },
            { value: "yes", label: t.health.yes },
          ]}
          className={COMPACT}
        />
      </div>
      <div className="flex flex-col gap-1.5">
        <span className="text-xs font-medium">{K.reliever}</span>
        <Segmented
          label={K.reliever}
          value={String(Math.min(c.relieverTimes ?? 0, 3))}
          onChange={(v) => onChange({ relieverTimes: Number(v) })}
          options={["0", "1", "2", "3"].map((v) => ({ value: v, label: v === "3" ? `${n(3)}+` : n(v) }))}
          className={COMPACT}
        />
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <NumberBox label={K.pef} unit={K.pefUnit} {...READINGS.pef} onLow={(on) => onLow("pef", on)} value={c.pef} onCommit={(v) => onChange({ pef: v })} hint={pct != null ? fill(K.pefPct, { pct: Math.round(pct) }) : undefined} />
        <NumberBox label={K.spo2} unit="%" {...READINGS.spo2} onLow={(on) => onLow("spo2", on)} value={c.spo2} onCommit={(v) => onChange({ spo2: v })} />
      </div>
      <label className="flex min-h-11 items-center justify-between gap-3 rounded-xl bg-muted px-3 text-sm">
        <span>{K.dust}</span>
        <input type="checkbox" className="size-5 accent-[var(--primary)]" checked={!!c.nearDustOrSmoke} onChange={(e) => onChange({ nearDustOrSmoke: e.target.checked })} />
      </label>
      <label className="flex flex-col gap-1.5">
        <span className="text-xs font-medium">{K.note}</span>
        <textarea rows={2} maxLength={500} value={c.note ?? ""} onChange={(e) => onChange({ note: e.target.value })} className={cn(inputClass, "text-base")} />
      </label>
    </div>
  );
}

/**
 * An optional reading. Saved when the person leaves the box or presses Enter, so a half-typed number
 * never counts. A very low number shows its warning then too, or after a second without typing.
 */
function NumberBox({ label, unit, min, max, value, onCommit, onLow, hint }: {
  label: string;
  unit: string;
  min: number;
  max: number;
  value: number | undefined;
  onCommit: (v: number | undefined) => void;
  onLow: (on: boolean) => void;
  hint?: string;
}) {
  const { t } = useI18n();
  const n = useNum();
  const fill = useFill();
  const [draft, setDraft] = useState(value == null ? "" : n(value));
  const [low, setLow] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);
  const problemOf = (text: string) => {
    if (text.trim() === "") return null;
    const v = parseNumber(text);
    return v == null ? "range" : readingProblem(v, { min, max });
  };
  const warn = (on: boolean) => {
    setLow(on);
    onLow(on);
  };
  const type = (text: string) => {
    clearTimeout(timer.current);
    setDraft(text);
    if (low) warn(false);
    if (problemOf(text) === "low") timer.current = setTimeout(() => warn(true), 1000);
  };
  const commit = () => {
    clearTimeout(timer.current);
    const problem = problemOf(draft);
    warn(problem === "low");
    const next = draft.trim() === "" ? undefined : (parseNumber(draft) ?? undefined);
    if (!problem && next !== value) onCommit(next);
  };
  const bad = problemOf(draft) === "range";
  return (
    <div className="flex min-w-0 flex-col gap-1.5">
      <label className="flex min-w-0 flex-col gap-1.5">
        <span className="text-xs font-medium">{label}</span>
        <span className={cn("flex h-11 items-center gap-2 rounded-xl border bg-card px-3 transition-colors focus-within:border-foreground", (bad || low) && "border-red-600 focus-within:border-red-600")}>
          <input
            inputMode="decimal"
            autoComplete="off"
            value={draft}
            onChange={(e) => type(e.target.value)}
            onBlur={commit}
            onKeyDown={(e) => e.key === "Enter" && commit()}
            aria-invalid={bad || low || undefined}
            className="min-w-0 flex-1 bg-transparent text-base tabular-nums outline-none"
          />
          <span className="shrink-0 text-xs text-muted-foreground">{unit}</span>
        </span>
      </label>
      {low ? <LowReading /> : bad ? <span className="text-sm text-red-700">{fill(t.health.onboarding.ui.range, { min, max })}</span> : hint && <span className="text-[11px] text-muted-foreground">{hint}</span>}
    </div>
  );
}
