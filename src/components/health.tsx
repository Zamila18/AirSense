"use client";

// Build steps 3 and 4 of the owner's core set (3 Dec 2026). Step 3: the profile completion ring
// (the plan ring's style, a check mark at 100%), the missing-info banner under Home's greeting,
// the avatar's ring and amber dot, and the Profile page's sections. Step 4: Home's personal
// Danger Meter with today's health status (Stable / Watch / Flare-up in green, amber and red),
// the meter's confidence, four suggestions and the check-in details.
// Front-end only: worked out in the browser from the sample data and the answers saved in this
// browser. Health information, not a diagnosis.
import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import { ArrowRight, Backpack, Check, CheckCircle2, ChevronDown, Frown, Gauge, HeartPulse, ShieldCheck, Siren, Smile } from "lucide-react";
import { Card, CardTitle, Notice, Pill, Segmented } from "@/components/kit";
import { Panel, PanelTitle, Ring, useToast } from "@/components/dash";
import { DangerMeter } from "@/components/DangerMeter";
import { useI18n, useNum, useTx } from "@/lib/i18n";
import { askQuestion, useDemo } from "@/lib/demo-store";
import type { CheckIn } from "@/lib/profile";
import { profileCompletion } from "@/lib/profileCompletion";
import { healthStatus, pefPercent, type HealthStatusId } from "@/lib/healthStatus";
import type { MeterResult } from "@/lib/meter";
import type { SuggestionAction, SuggestionResult } from "@/lib/suggestions";
import type { ActivityId, ProtectionId } from "@/lib/risk";
import { LEVEL_BN, LEVEL_STYLE } from "@/lib/levels";
import rules from "@/data/risk-rules.json";
import misc from "@/data/misc.json";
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
        <span className="grid size-8 place-items-center rounded-full bg-linear-to-br from-primary to-teal-400 text-sm font-medium text-primary-foreground">{name[0]}</span>
      </Ring>
      {c.importantMissing && <span aria-hidden className="absolute top-0 right-0 size-3 rounded-full bg-amber-500 ring-2 ring-background" />}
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
      <button type="button" onClick={() => update((s) => askQuestion(s, next))} className="btn-ink h-10 shrink-0 self-start px-4 text-sm sm:self-auto">
        {B.add} <ArrowRight className="size-3.5" />
      </button>
    </div>
  );
}

/** Profile: the ring, and each section's "x of y answered" with an amber dot while something is missing. "Answer" opens the first missing question in the popup. */
export function HealthProfileCard({ className }: { className?: string }) {
  const { t } = useI18n();
  const fill = useFill();
  const { state, update } = useDemo();
  const c = profileCompletion(state.health);
  const C = t.health.completion;
  return (
    <Card className={className}>
      <CardTitle icon={HeartPulse}>{C.title}</CardTitle>
      <div className="flex items-center gap-5">
        <CompletionRing percent={c.percent} size={96} stroke={8} label={fill(C.ring, { pct: c.percent })} />
        <div className="min-w-0">
          <p className="text-xl font-semibold tracking-tight">{fill(C.complete, { pct: c.percent })}</p>
          <p className="mt-1 text-sm text-muted-foreground">{C.sub}</p>
        </div>
      </div>
      <ul className="mt-5 flex flex-col divide-y">
        {c.sections.map((s) => {
          const first = s.missing.find((id) => id !== "language");
          return (
            <li key={s.id} className="flex items-center gap-3 py-3">
              <span aria-hidden className={cn("size-2 shrink-0 rounded-full", first ? "bg-amber-500" : "bg-transparent")} />
              <div className="min-w-0 flex-1">
                <div className="text-sm font-medium">{(t.health.sections as Record<string, string>)[s.id]}</div>
                <div className="text-xs text-muted-foreground">{fill(C.answered, { x: s.answered, y: s.total })}</div>
              </div>
              {first ? (
                <button type="button" onClick={() => update((st) => askQuestion(st, first))} className="btn-ink h-9 shrink-0 px-4 text-xs">
                  {C.answer}
                </button>
              ) : (
                <span className="inline-flex shrink-0 items-center gap-1 text-xs font-medium text-primary">
                  <Check className="size-3.5" aria-hidden /> {C.done}
                </span>
              )}
            </li>
          );
        })}
      </ul>
    </Card>
  );
}

// ---------- Step 4: health status, personal meter, suggestions, check-in ----------

const STATUS_TONE: Record<Exclude<HealthStatusId, "urgent">, { pill: "leaf" | "warn" | "danger" | "default"; dot: string }> = {
  stable: { pill: "leaf", dot: "bg-leaf" },
  watch: { pill: "warn", dot: "bg-amber-500" },
  flare: { pill: "danger", dot: "bg-red-500" },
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

/** Shown instead of the meter and the suggestions after a danger sign in today's check-in. */
function UrgentCard({ className }: { className?: string }) {
  const { t } = useI18n();
  const M = t.health.home;
  return (
    <Card className={cn("flex flex-col items-start gap-3 bg-red-50", className)}>
      <CardTitle icon={Siren}>{M.urgentTitle}</CardTitle>
      <p className="text-sm">{M.urgentBody}</p>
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

/** The patient's own Danger Meter: today's health status and confidence, then the gauge, the activity and mask toggles and "Why this level?". */
export function PersonalMeterCard({ aqi, meter, controls, className }: { aqi: number; meter: MeterResult; controls: MeterControls; className?: string }) {
  const { t, lang } = useI18n();
  const n = useNum();
  const fill = useFill();
  const [whyOpen, setWhyOpen] = useState(false);
  if (meter.urgent) return <UrgentCard className={className} />;
  const H = t.health;
  const M = H.home;
  const levelName = lang === "bn" ? LEVEL_BN[meter.level.id] : meter.level.label;
  const reasons = meter.health.reasons.map((r) => r.text[lang]).join(" ");
  // The engine's factors in order: health, symptoms, activity, protection
  const labels = [
    `${M.healthFactor} (${meter.base.source === "doctor" ? M.fromDoctor : M.fromProfile})`,
    M.symptoms,
    (M.activity as Record<string, string>)[controls.activity],
    (M.protection as Record<string, string>)[controls.protection],
  ];
  return (
    <Card className={className}>
      <CardTitle icon={Gauge} action={<Pill tone="primary">{M.meterPill}</Pill>}>{M.meterTitle}</CardTitle>
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
        <StatusPill status={meter.health.status} />
        <span className="text-xs text-muted-foreground">{fill(H.status.confidence, { level: H.status.levels[meter.confidence] })}</span>
      </div>
      {reasons && <p className="mt-2 text-sm text-muted-foreground">{reasons}</p>}
      <div className="mt-4 grid items-center gap-5 sm:grid-cols-2">
        <DangerMeter value={meter.effectiveAqi} level={meter.level} />
        <div className="flex flex-col gap-4">
          <div className="flex flex-col gap-2">
            <span className="text-xs font-medium text-muted-foreground">{M.doing}</span>
            <Segmented label={M.doing} value={controls.activity} onChange={controls.setActivity} options={ACTIVITIES.map((id) => ({ value: id, label: (M.activity as Record<string, string>)[id] }))} />
          </div>
          <div className="flex flex-col gap-2">
            <span className="text-xs font-medium text-muted-foreground">{M.protectionLabel}</span>
            <Segmented label={M.protectionLabel} value={controls.protection} onChange={controls.setProtection} options={PROTECTIONS.map((id) => ({ value: id, label: (M.protection as Record<string, string>)[id] }))} />
          </div>
        </div>
      </div>
      {meter.floor && <p className="mt-4 text-sm">{fill(M.floor, { level: levelName })}</p>}
      {meter.mayUnderestimate && <p className="mt-4 text-sm text-amber-800">{H.onboarding.finish.underestimate}</p>}

      <button type="button" onClick={() => setWhyOpen((o) => !o)} aria-expanded={whyOpen} className="mt-5 flex w-full items-center justify-between rounded-xl bg-muted px-4 py-3 text-sm font-medium">
        {M.why}
        <ChevronDown className={cn("size-4 transition-transform", whyOpen && "rotate-180")} />
      </button>
      <AnimatePresence initial={false}>
        {whyOpen && (
          <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden">
            <div className="mt-3 flex flex-col gap-2 rounded-xl border p-4 text-sm">
              <div className="flex justify-between gap-4">
                <span>{M.localAqi}</span>
                <span className="tabular-nums">{n(aqi)}</span>
              </div>
              {meter.steps.map((s, i) => (
                <div key={i} className="flex justify-between gap-4 text-muted-foreground">
                  <span>× {labels[i] ?? s.label}</span>
                  <span className="tabular-nums">{n(s.factor.toFixed(2))}</span>
                </div>
              ))}
              <div className="flex justify-between gap-4 border-t pt-2 font-semibold">
                <span>{M.effective}</span>
                <span className="tabular-nums">
                  {n(meter.effectiveAqi)} → {levelName}
                </span>
              </div>
              <p className="text-xs text-muted-foreground">
                {n(aqi)} × {meter.steps.map((s) => n(s.factor.toFixed(2))).join(" × ")} = {n(meter.effectiveAqi)}. {fill(H.status.confidence, { level: H.status.levels[meter.confidence] })}. {H.onboarding.intro.note}
              </p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </Card>
  );
}

const ACTION_HREF: Record<SuggestionAction, string> = { checkIn: "#check-in", planRoute: "/dashboard/map", bookTeleconsult: "/dashboard/doctors" };

/** Today's four suggestions from the health-by-AQI matrix, each with its source, and "See all". */
export function SuggestionsCard({ suggestions, level, className }: { suggestions: SuggestionResult; level: MeterResult["level"]["id"]; className?: string }) {
  const { t, lang } = useI18n();
  const fill = useFill();
  const [all, setAll] = useState(false);
  if (suggestions.urgent) return <UrgentCard className={className} />;
  const S = t.health.home;
  const list = all ? suggestions.all : suggestions.top;
  return (
    <Card className={className}>
      <CardTitle icon={ShieldCheck} action={<span className={cn("size-3 rounded-full", LEVEL_STYLE[level].bg)} />}>{S.suggestionsTitle}</CardTitle>
      <ul className="flex flex-col gap-3">
        {list.map((s) => (
          <motion.li key={s.id} layout className="flex items-start gap-3 text-sm">
            <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden />
            <span className="min-w-0 flex-1">
              {s.text[lang]} <span className="text-xs whitespace-nowrap text-muted-foreground">· {s.source.label[lang]}</span>
              {s.action && (
                <Link href={ACTION_HREF[s.action]} className="ml-2 text-xs font-medium whitespace-nowrap text-primary">
                  {(S.actions as Record<string, string>)[s.action]}
                </Link>
              )}
            </span>
          </motion.li>
        ))}
      </ul>
      {suggestions.all.length > suggestions.top.length && (
        <button type="button" onClick={() => setAll((v) => !v)} aria-expanded={all} className="mt-3 text-xs font-medium text-primary">
          {all ? S.fewer : fill(S.seeAll, { n: suggestions.all.length })}
        </button>
      )}
      {suggestions.n95Caution && <p className="mt-4 text-xs text-muted-foreground">{suggestions.n95Caution[lang]}</p>}
      <p className="mt-2 text-xs text-muted-foreground">{suggestions.footer[lang]}</p>
    </Card>
  );
}

type Quick = "usual" | "uncomfortable" | "severe";
const SYMPTOMS = ["breathing", "coughWheeze", "eyeThroat"] as const;
const COMPACT = "gap-1.5 [&>button]:px-2.5 [&>button]:py-1 [&>button]:text-xs";

/** "How is your breathing today?": the one-tap check-in, then its details for today's health status. A danger sign opens the urgent-help screen. */
export function CheckInCard({ className }: { className?: string }) {
  const { t } = useI18n();
  const tx = useTx();
  const router = useRouter();
  const toast = useToast();
  const { state, update } = useDemo();
  const K = t.health.checkIn;

  const quick = (choice: Quick) => {
    if (choice === "severe") {
      update((s) => ({ ...s, emergency: true }));
      router.push("/dashboard/emergency");
      return;
    }
    // A starting point the details below can change: "Uncomfortable" means some breathing trouble
    update((s) => ({ ...s, checkInToday: choice, todayCheckIn: { breathing: choice === "usual" ? 0 : 2, coughWheeze: 0, eyeThroat: 0 } }));
    toast(K.saved, K.choices[choice]);
  };

  // Each detail saves at once and moves the meter. A red-zone peak flow or low oxygen opens urgent help.
  const save = (patch: Partial<CheckIn>) => {
    const checkIn: CheckIn = { breathing: 0, coughWheeze: 0, eyeThroat: 0, ...state.todayCheckIn, ...patch };
    const urgent = healthStatus({ profile: state.health, checkIn }).status === "urgent";
    update((s) => ({ ...s, todayCheckIn: checkIn, ...(urgent ? { emergency: true } : {}) }));
    if (urgent) router.push("/dashboard/emergency");
  };

  return (
    <Panel id="check-in" className={cn("scroll-mt-24", className)}>
      <PanelTitle action={<Link href="/dashboard/diary" className="text-xs font-medium text-primary">{K.diary}</Link>}>{K.title}</PanelTitle>
      {state.checkInToday ? (
        <>
          <Notice tone="leaf" icon={CheckCircle2}>
            {K.doneLead} <b>{K.chosen[state.checkInToday]}</b>
            {K.doneTail}{" "}
            <button type="button" className="font-medium underline" onClick={() => update((s) => ({ ...s, checkInToday: null, todayCheckIn: null }))}>
              {K.change}
            </button>
          </Notice>
          <CheckInDetails checkIn={state.todayCheckIn ?? { breathing: 0, coughWheeze: 0, eyeThroat: 0 }} onChange={save} />
        </>
      ) : (
        <div className="grid grid-cols-3 gap-2">
          {[
            { id: "usual" as const, icon: Smile, cls: "bg-leaf/10 text-leaf hover:ring-leaf" },
            { id: "uncomfortable" as const, icon: Frown, cls: "bg-amber-500/10 text-amber-600 hover:ring-amber-500" },
            { id: "severe" as const, icon: Siren, cls: "bg-red-500/10 text-red-600 hover:ring-red-600" },
          ].map(({ id, icon: Icon, cls }) => (
            <button key={id} type="button" onClick={() => quick(id)} className={cn("flex flex-col items-center gap-1.5 rounded-2xl p-3 text-xs font-medium ring-1 ring-transparent transition-all hover:-translate-y-0.5", cls)}>
              <Icon className="size-6" /> <span className="text-foreground">{K.choices[id]}</span>
            </button>
          ))}
        </div>
      )}
      <Notice className="mt-3 text-xs" icon={Backpack}>{tx(misc.messages.carry)}</Notice>
    </Panel>
  );
}

function CheckInDetails({ checkIn: c, onChange }: { checkIn: CheckIn; onChange: (patch: Partial<CheckIn>) => void }) {
  const { t } = useI18n();
  const n = useNum();
  const fill = useFill();
  const { state } = useDemo();
  const K = t.health.checkIn;
  const pct = pefPercent(c.pef, state.health.personalBestPef);
  return (
    <div className="mt-4 flex flex-col gap-3">
      <span className="text-xs text-muted-foreground">{K.details}</span>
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
      <div className="grid grid-cols-2 gap-3">
        <NumberBox label={K.pef} unit={K.pefUnit} min={50} max={800} value={c.pef} onCommit={(v) => onChange({ pef: v })} hint={pct != null ? fill(K.pefPct, { pct: Math.round(pct) }) : undefined} />
        <NumberBox label={K.spo2} unit="%" min={70} max={100} value={c.spo2} onCommit={(v) => onChange({ spo2: v })} />
      </div>
    </div>
  );
}

/** An optional reading. Saved when the person leaves the box or presses Enter, so a half-typed number never counts. */
function NumberBox({ label, unit, min, max, value, onCommit, hint }: {
  label: string;
  unit: string;
  min: number;
  max: number;
  value: number | undefined;
  onCommit: (v: number | undefined) => void;
  hint?: string;
}) {
  const { t } = useI18n();
  const n = useNum();
  const fill = useFill();
  const [draft, setDraft] = useState(value == null ? "" : n(value));
  const parsed = parseNumber(draft);
  const bad = draft.trim() !== "" && (parsed == null || parsed < min || parsed > max);
  const commit = () => {
    if (draft.trim() === "") onCommit(undefined);
    else if (!bad && parsed != null) onCommit(parsed);
  };
  return (
    <label className="flex min-w-0 flex-col gap-1.5">
      <span className="text-xs font-medium">{label}</span>
      <span className={cn("flex h-10 items-center gap-2 rounded-xl border bg-card px-3 transition-colors focus-within:border-foreground", bad && "border-red-600 focus-within:border-red-600")}>
        <input
          inputMode="decimal"
          autoComplete="off"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onBlur={commit}
          onKeyDown={(e) => e.key === "Enter" && commit()}
          aria-invalid={bad || undefined}
          className="min-w-0 flex-1 bg-transparent text-sm tabular-nums outline-none"
        />
        <span className="shrink-0 text-xs text-muted-foreground">{unit}</span>
      </span>
      {bad ? <span className="text-[11px] text-red-700">{fill(t.health.onboarding.ui.range, { min, max })}</span> : hint && <span className="text-[11px] text-muted-foreground">{hint}</span>}
    </label>
  );
}
