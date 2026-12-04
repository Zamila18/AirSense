"use client";

// Health onboarding (owner, 3 Dec 2026). When a patient creates an account, their dashboard opens
// with this popup, in the style of the first-visit Welcome popup: one question per screen, steps 1
// to 5 of the super prompt (Section 2), and the health-data consent screen before step 3.
// Declining consent skips steps 3 to 5: the meter then treats the person as general population
// and says it may underestimate their risk.
// Required mode (data/app-config.json): there is no Skip, but every sensitive question offers
// "Prefer not to say" or "I don't know". Each answer goes into the demo store as it is given, so it
// is saved in this browser and an unfinished onboarding resumes where it stopped.
// Text-only answers, no icons. The red Urgent help pill stays in the top bar, and the popup never
// covers the emergency page. Questions, options, ranges and who sees which question come from
// data/profile-schema.json; the words from the locale files ("health").
// The same popup asks one question at a time later on: the Home banner's missing field, or a
// section on the Profile page. Save, or a single tap, closes it; Escape and the close button too.
import { useCallback, useEffect, useId, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { ArrowRight, ChevronLeft, Plus, ScanLine, Siren, Trash2, X } from "lucide-react";
import { BreathingOrb, DoneTick, EASE, LanguagePicker, OptionButton, Segmented, type ChoiceLayout } from "@/components/popup";
import { DangerMeter } from "@/components/DangerMeter";
import { LocationPicker } from "@/components/LocationPicker";
import { ReportScanner } from "@/components/report-scan";
import { aqiForPlace, placeByName } from "@/lib/locations";
import { useI18n, useNum, useTx, type Lang } from "@/lib/i18n";
import { useDemo, type DemoState } from "@/lib/demo-store";
import {
  SCHEMA, conditionList, hasCondition, isAnswered, isVisible, medicineList,
  type ConditionId, type ControlCheck, type FieldDef, type HealthProfile, type MedicalReport, type Medicine,
} from "@/lib/profile";
import { profileCompletion } from "@/lib/profileCompletion";
import { evaluateMeter } from "@/lib/meter";
import aqi from "@/data/aqi.json";
import misc from "@/data/misc.json";
import en from "@/locales/en.json";
import { cn } from "@/lib/utils";

type FieldId = keyof HealthProfile;
type ScreenId = "intro" | "consent" | "finish" | FieldId;
type Choice = { id: string; label: string };
type FieldCopy = { title: string; sub: string; unit?: string; followUp?: string; options?: Record<string, string>; items?: Record<string, string> };

/** Medical-report upload (step 6) comes later, if time allows. */
const LAST_STEP = 5;
const STEPS = SCHEMA.steps.filter((s) => s.step <= LAST_STEP);
const CONSENT_STEP = SCHEMA.steps.find((s) => s.consentBefore)?.step ?? 3;
const FIELD = Object.fromEntries(SCHEMA.fields.map((f) => [f.id, f])) as Record<FieldId, FieldDef>;

// One screen per question, in the schema's order. Language is picked on the first screen, and the
// optional follow-ups (how many cigarettes, what kind of dust) open under their question.
const QUESTIONS = SCHEMA.fields.filter((f) => f.step != null && f.step <= LAST_STEP && f.id !== "language" && !f.optional);
const ORDER: ScreenId[] = [
  "intro",
  ...QUESTIONS.filter((f) => f.step! < CONSENT_STEP).map((f) => f.id),
  "consent",
  ...QUESTIONS.filter((f) => f.step! >= CONSENT_STEP).map((f) => f.id),
  "finish",
];

/** Asked one at a time from the banner or the Profile page, never in the sign-up flow: medical reports (upload comes later) and the emergency contact. */
const LATER: FieldId[] = ["reports", "emergencyContact"];
const isScreen = (id: string): id is ScreenId => (ORDER as string[]).includes(id) || (LATER as string[]).includes(id);
const fieldOf = (id: ScreenId): FieldDef | null => (id === "intro" || id === "consent" || id === "finish" ? null : FIELD[id]);
const stepNumber = (id: ScreenId) => (id === "intro" ? 0 : id === "consent" ? CONSENT_STEP : id === "finish" ? LAST_STEP + 1 : (FIELD[id].step ?? 0));

/** Questions hidden for this person (pregnancy for men, the control check without asthma) drop out, and so do steps 3 to 5 after declining consent. */
function shown(id: ScreenId, p: HealthProfile) {
  const f = fieldOf(id);
  if (!f) return true;
  if ((f.step ?? 0) >= CONSENT_STEP && p.consent === false) return false;
  return isVisible(f, p);
}

/** The next (or previous) screen this person sees. */
function neighbour(at: ScreenId, p: HealthProfile, delta: 1 | -1): ScreenId {
  for (let i = ORDER.indexOf(at) + delta; i >= 0 && i < ORDER.length; i += delta) if (shown(ORDER[i], p)) return ORDER[i];
  return at;
}

/** The optional question that opens under one answer, from the schema's showIf (smoking "current" → how many a day). */
function followUpOf(id: FieldId) {
  const f = SCHEMA.fields.find((x) => x.optional && x.step != null && (x.showIf as Record<string, unknown> | undefined)?.[id] != null);
  return f ? { field: f, when: String((f.showIf as Record<string, unknown>)[id]) } : null;
}

/** "Prefer not to say" and "I don't know". Like "None of these", they start a row of their own. */
const ESCAPES = ["preferNot", "unknown"];
/** Area names are short: three to a row. The breathlessness answers are long: one to a row. */
const CHIPS = new Set<FieldId>(["homeArea", "workArea"]);
const ONE_COLUMN = new Set<FieldId>(["mmrc"]);
const MAX_MEDICINES = 8;
const MEDICINE_TYPES: Medicine["type"][] = ["reliever", "preventer", "other"];
const emptyMedicine = (): Medicine => ({ name: "", type: "other", instructions: "" });
const INPUT = "h-12 w-full rounded-2xl border bg-card px-4 outline-none transition-colors focus:border-foreground";

/** Ready to move on. Medicines need a name on every row; the doctor's instructions are asked for, not forced. */
function ready(f: FieldDef, p: HealthProfile) {
  if (f.type !== "medicines") return isAnswered(f, p);
  const v = p.medicines;
  return v === "none" || v === "preferNot" || (Array.isArray(v) && v.length > 0 && v.every((m) => m.name.trim() !== ""));
}

/** The profile with every field that fails `keep` emptied. */
function emptied(p: HealthProfile, keep: (f: FieldDef) => boolean): HealthProfile {
  const out: Record<string, unknown> = { ...p };
  for (const f of SCHEMA.fields) if (!keep(f)) out[f.id] = null;
  return out as unknown as HealthProfile;
}

const LEGACY_CONDITION: Partial<Record<ConditionId, string>> = {
  asthma: "Asthma",
  copd: "COPD",
  rhinitis: "Allergies",
  heart: "Heart condition",
  notSure: "Breathing concern, not diagnosed",
};

/** The older profile fields that the Profile and Plan pages still read. */
function legacyProfile(old: DemoState["profile"], p: HealthProfile): DemoState["profile"] {
  const conditions = conditionList(p).flatMap((c) => LEGACY_CONDITION[c] ?? []);
  if (p.pregnant === "yes") conditions.push("Pregnancy");
  const age = p.age;
  return {
    ...old,
    area: placeByName(p.homeArea) ? p.homeArea! : old.area,
    ageBand: typeof age === "number" ? misc.ageBands[age < 12 ? 0 : age < 18 ? 1 : age < 40 ? 2 : age < 60 ? 3 : 4] : old.ageBand,
    conditions,
    medicines: medicineList(p).map(({ name, instructions }) => ({ name, instructions })),
  };
}

/** The admin list's line for the account, like the sample accounts ("Mirpur · Asthma"). English, like the rest of the admin portal. */
function accountDetail(p: HealthProfile) {
  const area = p.homeArea === "other" ? en.health.fields.homeArea.options.other : (p.homeArea ?? "Area not given");
  const names = en.health.fields.conditions.options as Record<string, string>;
  const health =
    p.consent === false
      ? "Health questions skipped"
      : p.conditions === "preferNot"
        ? "Prefers not to say"
        : hasCondition(p, "none")
          ? "No conditions listed"
          : conditionList(p).map((c) => names[c]).join(", ") || "No health profile";
  return `${area} · ${health}`;
}

/** "Go to my dashboard": answers to questions this person no longer sees are dropped, and the onboarding closes. */
function finished(s: DemoState): DemoState {
  const health = emptied(s.health, (f) => isVisible(f, s.health));
  // After sign-up the popup knows the account; a later one-question popup finds it by name
  const id = s.onboarding?.accountId ?? s.signups.find((a) => a.role === "user" && a.name === s.profile.name && a.id.startsWith("new-"))?.id;
  return {
    ...s,
    health,
    onboarding: null,
    profile: legacyProfile(s.profile, health),
    signups: id ? s.signups.map((a) => (a.id === id ? { ...a, detail: accountDetail(health) } : a)) : s.signups,
  };
}

/** "165" or "১৬৫" → 165. Whole or decimal numbers only. */
function parseNumber(text: string): number | null {
  const ascii = text.trim().replace(/[০-৯]/g, (d) => String(d.charCodeAt(0) - 0x09e6));
  return /^\d+(\.\d+)?$/.test(ascii) ? Number(ascii) : null;
}

export function Onboarding({ open }: { open: boolean }) {
  const { t, lang, setLanguage } = useI18n();
  const n = useNum();
  const tx = useTx();
  const reduce = !!useReducedMotion();
  const router = useRouter();
  const pathname = usePathname();
  const titleId = useId();
  const subId = useId();
  const dialogRef = useRef<HTMLDivElement>(null);
  const { state, update } = useDemo();
  const [dir, setDir] = useState(1);
  /** Bumped by a single choice: the screen moves on by itself a moment later. 0 = nothing pending. */
  const [advance, setAdvance] = useState(0);
  /** A follow-up or a medicine row that has just opened takes the cursor. */
  const [focusNew, setFocusNew] = useState(false);
  // On a computer, number questions put the cursor straight in the box. Phones wait for a tap,
  // so the keyboard doesn't jump up over the question.
  const [finePointer] = useState(() => typeof window !== "undefined" && window.matchMedia("(pointer: fine)").matches);

  const H = t.health;
  const ui = H.onboarding.ui;
  const intro = H.onboarding.intro;
  const C = H.onboarding.consent;
  const F = H.onboarding.finish;
  const p = state.health;
  // The screen asked for and, in a one-question popup, the question. While the popup closes
  // (onboarding is null), the last screen stays on show.
  const live = state.onboarding
    ? { at: isScreen(state.onboarding.at) ? state.onboarding.at : ("intro" as ScreenId), only: state.onboarding.only as FieldId | undefined }
    : null;
  const [last, setLast] = useState<{ at: ScreenId; only?: FieldId }>({ at: "finish" });
  if (live && (live.at !== last.at || live.only !== last.only)) setLast(live);
  const { at: asked, only } = live ?? last;
  const at = only || shown(asked, p) ? asked : neighbour(asked, p, -1);
  const field = fieldOf(at);

  /** "Step {n} of {total}" with the reader's digits. */
  const fill = useCallback(
    (text: string, params: Record<string, string | number>) => text.replace(/\{(\w+)\}/g, (m: string, k: string) => (params[k] == null ? m : n(params[k]))),
    [n],
  );
  const copyOf = (id: FieldId) => (H.fields as unknown as Record<string, FieldCopy>)[id];
  const labelOf = (id: FieldId, option: string) =>
    copyOf(id).options?.[option] ?? (option === "yes" ? H.yes : option === "no" ? H.no : ((H.escapes as Record<string, string>)[option] ?? tx(option)));

  const setField = useCallback(
    (id: FieldId, value: unknown) => update((s) => ({ ...s, health: { ...s.health, [id]: value } as HealthProfile })),
    [update],
  );

  const go = useCallback(
    (delta: 1 | -1) => {
      setAdvance(0);
      setFocusNew(false);
      setDir(delta);
      update((s) => {
        if (!s.onboarding) return s;
        // One question: Save, or a single tap, closes the popup
        if (s.onboarding.only) return finished(s);
        const from = isScreen(s.onboarding.at) ? s.onboarding.at : "intro";
        return { ...s, onboarding: { ...s.onboarding, at: neighbour(from, s.health, delta) } };
      });
    },
    [update],
  );

  // A single choice moves on by itself, once the selection has shown. Closing the popup stops it.
  useEffect(() => {
    if (!open || !advance) return;
    const timer = window.setTimeout(() => go(1), reduce ? 120 : 360);
    return () => window.clearTimeout(timer);
  }, [open, advance, go, reduce]);

  const pickOne = (f: FieldDef, value: string | number) => {
    setField(f.id, value);
    const follow = followUpOf(f.id);
    if (follow && follow.when === String(value)) {
      // The follow-up opens below instead, and takes the cursor
      setAdvance(0);
      setFocusNew(true);
      return;
    }
    setAdvance((a) => a + 1);
  };

  const pickMany = (f: FieldDef, option: string) =>
    update((s) => {
      const cur: unknown = s.health[f.id];
      const list = Array.isArray(cur) ? (cur as string[]) : [];
      const alone = [...(f.exclusive ?? []), ...(f.escapes ?? [])];
      let next: string[] | string | null;
      if ((f.escapes ?? []).includes(option)) next = cur === option ? null : option;
      else if (list.includes(option)) next = list.filter((x) => x !== option);
      else if (alone.includes(option)) next = [option];
      else next = [...list.filter((x) => !alone.includes(x)), option];
      if (Array.isArray(next) && next.length === 0) next = null;
      return { ...s, health: { ...s.health, [f.id]: next } as HealthProfile };
    });

  const answerConsent = (agree: boolean) => {
    setAdvance(0);
    setDir(1);
    update((s) => {
      if (!s.onboarding) return s;
      // Declining also removes any health answers already given
      const health = agree ? { ...s.health, consent: true } : emptied({ ...s.health, consent: false }, (f) => f.step == null || f.step < CONSENT_STEP);
      // One question after a declined consent: agreeing goes on to it, declining again closes
      const { only: one } = s.onboarding;
      if (one) return agree ? { ...s, health, onboarding: { ...s.onboarding, at: one } } : finished({ ...s, health });
      return { ...s, health, onboarding: { ...s.onboarding, at: neighbour("consent", health, 1) } };
    });
  };

  const start = () => {
    if (p.language == null) setField("language", lang);
    go(1);
  };
  const chooseLanguage = (code: Lang) => {
    setLanguage(code);
    setField("language", code);
  };
  const done = () => {
    setAdvance(0);
    update(finished);
    if (pathname !== "/dashboard") router.push("/dashboard");
  };

  // While open: the page behind does not scroll
  useEffect(() => {
    if (!open) return;
    const html = document.documentElement;
    const before = html.style.overflow;
    html.style.overflow = "hidden";
    return () => {
      html.style.overflow = before;
    };
  }, [open]);

  // Each new screen's heading takes focus, so screen readers announce the question
  const focusOnMount = useCallback((el: HTMLElement | null) => el?.focus({ preventScroll: true }), []);

  const onKeyDown = (e: React.KeyboardEvent) => {
    // Escape closes a one-question popup. The sign-up questions are required (owner, 3 Dec 2026):
    // no Escape there, and urgent help stays one tap away.
    if (e.key === "Escape" && only) return go(1);
    if (e.key !== "Tab") return;
    const items = [...(dialogRef.current?.querySelectorAll<HTMLElement>("button:not([disabled]), input, a[href]") ?? [])];
    if (!items.length) return;
    const [first, last] = [items[0], items[items.length - 1]];
    if (e.shiftKey && (document.activeElement === first || !dialogRef.current?.contains(document.activeElement))) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault();
      first.focus();
    }
  };

  // Five bars, one per step; the current step's bar fills question by question
  const current = stepNumber(at);
  const visible = ORDER.filter((id) => shown(id, p));
  const progress = STEPS.map(({ step }) => {
    if (step < current) return 1;
    if (step > current || at === "consent") return 0;
    const inStep = visible.filter((id) => id !== "consent" && stepNumber(id) === step);
    return (inStep.indexOf(at) + 1) / inStep.length;
  });
  const stepId = STEPS.find((s) => s.step === current)?.id;
  const eyebrow = only
    ? (H.sections as Record<string, string>)[FIELD[only].section]
    : stepId
      ? fill(H.stepOf, { n: current, total: STEPS.length, name: (H.steps as Record<string, string>)[stepId] })
      : "";
  const isLast = !!field && neighbour(at, p, 1) === "finish";
  const focusInput = (field?.type === "number" || field?.type === "contact") && finePointer;
  // The air where this person lives (any district or city area in Bangladesh)
  const localAqi = aqiForPlace(p.homeArea, aqi.today.aqi);
  const meter = at === "finish" ? evaluateMeter({ aqi: localAqi, profile: p }) : null;

  const question = (f: FieldDef) => {
    const c = copyOf(f.id);
    const value: unknown = p[f.id];
    const label = (o: string) => labelOf(f.id, o);
    const escapes: Choice[] = (f.escapes ?? []).map((id) => ({ id, label: label(id) }));
    switch (f.type) {
      case "single": {
        const follow = followUpOf(f.id);
        return (
          <>
            <ChoiceGrid f={f} options={f.options ?? []} label={label} isOn={(o) => value === o} onPick={(o) => pickOne(f, o)} titleId={titleId} reduce={reduce} />
            <AnimatePresence initial={false}>
              {follow && value === follow.when && (
                <motion.div
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: "auto", opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  transition={{ duration: 0.25, ease: EASE }}
                  className="overflow-hidden"
                >
                  {follow.field.type === "number" ? (
                    <NumberQuestion
                      value={p[follow.field.id]}
                      min={follow.field.min ?? 0}
                      max={follow.field.max ?? Infinity}
                      label={c.followUp}
                      compact
                      autoFocus={focusNew}
                      rangeText={fill(ui.range, { min: follow.field.min ?? 0, max: follow.field.max ?? 0 })}
                      escapes={[]}
                      reduce={reduce}
                      onValue={(v) => setField(follow.field.id, v)}
                      onEnter={() => go(1)}
                      className="mt-3"
                    />
                  ) : (
                    <input
                      autoFocus={focusNew}
                      value={(p[follow.field.id] as string | null | undefined) ?? ""}
                      onChange={(e) => setField(follow.field.id, e.target.value)}
                      onKeyDown={(e) => e.key === "Enter" && go(1)}
                      placeholder={c.followUp}
                      aria-label={c.followUp}
                      maxLength={60}
                      autoComplete="off"
                      className={cn("mt-3", INPUT)}
                    />
                  )}
                </motion.div>
              )}
            </AnimatePresence>
          </>
        );
      }
      case "multi":
        return (
          <ChoiceGrid
            f={f}
            options={[...(f.options ?? []), ...(f.escapes ?? [])]}
            label={label}
            isOn={(o) => (Array.isArray(value) ? value.includes(o) : value === o)}
            onPick={(o) => pickMany(f, o)}
            multi
            titleId={titleId}
            reduce={reduce}
          />
        );
      case "scale":
        return (
          <ChoiceGrid
            f={f}
            options={[...Array.from({ length: (f.max ?? 0) - (f.min ?? 0) + 1 }, (_, i) => String((f.min ?? 0) + i)), ...(f.escapes ?? [])]}
            label={label}
            isOn={(o) => String(value) === o}
            onPick={(o) => pickOne(f, ESCAPES.includes(o) ? o : Number(o))}
            titleId={titleId}
            reduce={reduce}
          />
        );
      case "number":
        return (
          <NumberQuestion
            value={value}
            min={f.min ?? 0}
            max={f.max ?? Infinity}
            unit={c.unit}
            labelledBy={titleId}
            describedBy={subId}
            autoFocus={focusInput}
            rangeText={fill(ui.range, { min: f.min ?? 0, max: f.max ?? 0 })}
            escapes={escapes}
            reduce={reduce}
            onValue={(v) => setField(f.id, v)}
            onEscape={(id) => pickOne(f, id)}
            onEnter={() => go(1)}
            className="mt-6"
          />
        );
      case "yesNoSet":
        return (
          <ControlCheckQuestion
            value={value}
            items={f.items ?? []}
            labels={c.items ?? {}}
            yes={H.yes}
            no={H.no}
            escapes={escapes}
            labelledBy={titleId}
            reduce={reduce}
            onAnswers={(v) => setField(f.id, v)}
            onEscape={(id) => pickOne(f, id)}
          />
        );
      case "medicines": {
        const rows = Array.isArray(value) ? (value as Medicine[]) : null;
        const pick = (o: string) => {
          if (o !== "yes") return pickOne(f, o);
          setAdvance(0);
          if (rows?.length) return;
          setFocusNew(true);
          setField(f.id, [emptyMedicine()]);
        };
        return (
          <>
            <ChoiceGrid f={f} options={["yes", "none", ...(f.escapes ?? [])]} label={label} isOn={(o) => (o === "yes" ? !!rows : value === o)} onPick={pick} titleId={titleId} reduce={reduce} />
            {rows && (
              <MedicineRows
                rows={rows}
                copy={H.fields.medicines}
                focusNewest={focusNew}
                onChange={(next) => setField(f.id, next)}
                onAdd={() => setFocusNew(true)}
              />
            )}
          </>
        );
      }
      case "reports":
        // Scan a report (simulated, owner, 4 Dec 2026), or say there are none. The scanner saves and moves on by itself.
        return (
          <div className="mt-6 flex flex-col gap-4">
            <ReportScanner
              onSave={(r) => {
                setField(f.id, [...(Array.isArray(value) ? (value as MedicalReport[]) : []), r]);
                go(1);
              }}
            />
            <ChoiceGrid f={f} options={["none"]} label={label} isOn={(o) => value === o} onPick={(o) => pickOne(f, o)} titleId={titleId} reduce={reduce} />
          </div>
        );
      case "place":
        // Any district or city area in Bangladesh (owner, 4 Dec 2026), plus quick answers like "Same as home"
        return (
          <div className="mt-6 flex flex-col gap-4">
            <LocationPicker value={typeof value === "string" && placeByName(value) ? value : null} onChange={(name) => pickOne(f, name)} autoFocus={focusInput} label={c.title} />
            {(f.options ?? []).length > 0 && (
              <ChoiceGrid f={f} options={f.options ?? []} label={label} isOn={(o) => value === o} onPick={(o) => pickOne(f, o)} titleId={titleId} reduce={reduce} />
            )}
          </div>
        );
      case "contact": {
        const contact = (value as { name?: string; phone?: string } | null) ?? {};
        const words = c as unknown as { name: string; phone: string };
        const set = (patch: { name?: string; phone?: string }) => setField(f.id, { name: "", phone: "", ...contact, ...patch });
        return (
          <div className="mt-6 grid gap-3">
            <input
              autoFocus={focusInput}
              value={contact.name ?? ""}
              onChange={(e) => set({ name: e.target.value })}
              placeholder={words.name}
              aria-label={words.name}
              maxLength={60}
              autoComplete="off"
              className={INPUT}
            />
            <input
              value={contact.phone ?? ""}
              onChange={(e) => set({ phone: e.target.value })}
              onKeyDown={(e) => e.key === "Enter" && ready(f, p) && go(1)}
              placeholder={words.phone}
              aria-label={words.phone}
              inputMode="tel"
              maxLength={20}
              autoComplete="off"
              className={INPUT}
            />
          </div>
        );
      }
      default:
        return null;
    }
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          key="onboarding"
          className="fixed inset-0 z-2000 flex items-end justify-center sm:items-center sm:p-6"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.3 }}
        >
          <div aria-hidden className="absolute inset-0 bg-ink/45 backdrop-blur-md" />
          <motion.div
            ref={dialogRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby={titleId}
            onKeyDown={onKeyDown}
            className="relative flex h-[92dvh] w-full flex-col overflow-hidden rounded-t-[2rem] bg-card shadow-[0_40px_120px_-30px_rgb(31_32_37/0.6)] sm:h-[min(44rem,calc(100dvh-3rem))] sm:max-w-152 sm:rounded-[2rem]"
            initial={reduce ? false : { y: 48, opacity: 0, scale: 0.98 }}
            animate={{ y: 0, opacity: 1, scale: 1 }}
            exit={reduce ? { opacity: 0 } : { y: 32, opacity: 0, scale: 0.98 }}
            transition={{ type: "spring", stiffness: 300, damping: 32 }}
          >
            {/* Top bar on every screen: back, the five steps, and urgent help */}
            <div className="relative flex items-center gap-4 px-5 pt-5 sm:px-8 sm:pt-7">
              {/* Back, or close on a one-question popup */}
              <button
                type="button"
                onClick={() => go(only ? 1 : -1)}
                disabled={!only && at === "intro"}
                aria-label={only ? ui.close : ui.back}
                className={cn("grid size-9 shrink-0 place-items-center rounded-full bg-muted text-foreground transition-colors hover:bg-foreground/10", !only && at === "intro" && "invisible")}
              >
                {only ? <X className="size-4.5" /> : <ChevronLeft className="size-4.5" />}
              </button>
              <div className="flex flex-1 gap-1.5" aria-hidden>
                {!only && progress.map((share, i) => (
                  <span key={STEPS[i].id} className="h-1 flex-1 overflow-hidden rounded-full bg-foreground/10">
                    <motion.span
                      className="block h-full rounded-full bg-foreground"
                      initial={false}
                      animate={{ width: `${share * 100}%` }}
                      transition={{ duration: reduce ? 0 : 0.5, ease: EASE }}
                    />
                  </span>
                ))}
              </div>
              {/* The dashboard header's red pill. The onboarding picks up again afterwards. */}
              <Link
                href="/dashboard/emergency"
                className="inline-flex h-10 shrink-0 items-center gap-1.5 rounded-full bg-red-600 px-3.5 text-sm font-medium text-white shadow-[0_6px_16px_-6px_rgb(220_38_38/0.7)] hover:bg-red-700"
              >
                <Siren className="size-4" aria-hidden /> {ui.urgent}
              </Link>
            </div>

            <div className="relative min-h-0 flex-1">
              <AnimatePresence mode="wait" initial={false} custom={dir}>
                <motion.div
                  key={at}
                  custom={dir}
                  className="absolute inset-0 flex flex-col overflow-y-auto"
                  variants={{
                    enter: (d: number) => (reduce ? { opacity: 0 } : { opacity: 0, x: d * 36, filter: "blur(4px)" }),
                    center: { opacity: 1, x: 0, filter: "blur(0px)" },
                    exit: (d: number) => (reduce ? { opacity: 0 } : { opacity: 0, x: d * -36, filter: "blur(4px)" }),
                  }}
                  initial="enter"
                  animate="center"
                  exit="exit"
                  transition={{ duration: 0.28, ease: EASE }}
                >
                  {at === "intro" && (
                    <div className="flex flex-1 flex-col items-center px-6 pt-4 pb-7 text-center sm:justify-center-safe sm:px-12 sm:py-6">
                      <BreathingOrb reduce={reduce} />
                      <h2 id={titleId} ref={focusOnMount} tabIndex={-1} className="mt-6 text-[2rem] leading-[1.05] font-semibold tracking-[-0.03em] text-balance outline-none sm:text-[2.5rem]">
                        {intro.title}
                      </h2>
                      <p className="mt-3 max-w-sm text-lg leading-snug text-muted-foreground">{intro.sub}</p>
                      {/* Language first: the rest of the questions follow it */}
                      <LanguagePicker lang={lang} onChange={chooseLanguage} label={intro.language} layoutId="onboarding-lang" className="mt-7" />
                      <div className="mt-auto flex w-full max-w-sm flex-col items-center gap-3 pt-8 sm:mt-10 sm:pt-0">
                        <button type="button" onClick={start} className="btn-ink glaze h-13 w-full text-base">
                          {intro.start} <ArrowRight className="size-4" />
                        </button>
                      </div>
                    </div>
                  )}

                  {(field || at === "consent") && (
                    <div className="flex flex-1 flex-col px-5 pt-7 pb-6 sm:px-8">
                      <span className="eyebrow text-muted-foreground">{eyebrow}</span>
                      <h2
                        id={titleId}
                        ref={focusInput ? undefined : focusOnMount}
                        tabIndex={-1}
                        className="mt-3 text-[1.75rem] leading-[1.1] font-semibold tracking-[-0.02em] outline-none sm:text-[2rem]"
                      >
                        {field ? copyOf(field.id).title : C.title}
                      </h2>
                      <p id={subId} className="mt-2.5 text-muted-foreground">
                        {field ? copyOf(field.id).sub : C.sub}
                      </p>
                      {field ? (
                        question(field)
                      ) : (
                        <>
                          <dl className="mt-6 grid gap-2.5">
                            {(
                              [
                                [C.whyTitle, C.why],
                                [C.whoTitle, C.who],
                                [C.deleteTitle, C.delete],
                              ] as const
                            ).map(([title, text]) => (
                              <div key={title} className="rounded-2xl bg-muted px-4 py-3.5">
                                <dt className="font-medium">{title}</dt>
                                <dd className="mt-1 text-sm leading-snug text-muted-foreground">{text}</dd>
                              </div>
                            ))}
                          </dl>
                          <p className="mt-4 text-sm text-muted-foreground">{C.declineNote}</p>
                        </>
                      )}
                    </div>
                  )}

                  {meter && (
                    <div className="flex flex-1 flex-col items-center px-6 pt-6 pb-7 text-center sm:justify-center-safe sm:px-12 sm:py-6">
                      <DoneTick reduce={reduce} className="size-20 [&>svg]:size-10" />
                      <h2 id={titleId} ref={focusOnMount} tabIndex={-1} className="mt-6 text-[2rem] leading-[1.05] font-semibold tracking-[-0.03em] text-balance outline-none sm:text-[2.5rem]">
                        {F.title}
                      </h2>
                      {/* The ring comes with the Profile page (build step 3); the percentage is text for now */}
                      <p className="mt-2.5 max-w-sm text-lg leading-snug text-muted-foreground">
                        {fill(F.complete, { pct: profileCompletion(p).percent })} {F.addLater}
                      </p>
                      <div className="mt-5 flex w-full max-w-xs flex-col items-center rounded-[1.5rem] bg-muted px-4 pt-3.5 pb-4">
                        <span className="eyebrow mb-2 text-muted-foreground">{F.reading}</span>
                        <DangerMeter
                          compact
                          value={meter.score}
                          level={meter.level}
                          caption={<span className="text-xs text-muted-foreground">{fill(F.today, { aqi: localAqi, station: tx(placeByName(p.homeArea)?.name ?? aqi.today.station) })}</span>}
                        />
                      </div>
                      {meter.mayUnderestimate && <p className="mt-3 max-w-xs text-sm leading-snug text-amber-800">{F.underestimate}</p>}
                      <div className="mt-auto flex w-full max-w-sm flex-col items-center gap-3 pt-6 sm:mt-7 sm:pt-0">
                        <button type="button" onClick={done} className="btn-ink glaze h-13 w-full text-base">
                          {F.go} <ArrowRight className="size-4" />
                        </button>
                        {/* Optional: scan a recent check-up report now (owner, 4 Dec 2026) */}
                        {!Array.isArray(p.reports) && (
                          <button
                            type="button"
                            onClick={() => update((s) => (s.onboarding ? { ...s, onboarding: { ...s.onboarding, at: "reports", only: "reports" } } : s))}
                            className="inline-flex h-11 items-center gap-2 rounded-full px-4 text-sm font-medium text-foreground/70 transition-colors hover:bg-muted hover:text-foreground"
                          >
                            <ScanLine className="size-4" aria-hidden /> {F.scan}
                          </button>
                        )}
                      </div>
                    </div>
                  )}
                </motion.div>
              </AnimatePresence>
            </div>

            {/* Bottom bar on the question screens (the report scanner has its own Save) */}
            {field && field.type !== "reports" && (
              <div className="relative flex items-center justify-between gap-4 border-t px-5 py-4 sm:px-8">
                <button
                  type="button"
                  onClick={() => go(1)}
                  disabled={!ready(field, p)}
                  className="btn-ink ml-auto h-12 px-6 disabled:pointer-events-none disabled:opacity-35"
                >
                  {only ? ui.save : isLast ? ui.finish : ui.continue} <ArrowRight className="size-4" />
                </button>
              </div>
            )}

            {/* The consent screen's two answers */}
            {at === "consent" && (
              <div className="relative flex flex-col-reverse gap-2 border-t px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:gap-4 sm:px-8">
                <button
                  type="button"
                  onClick={() => answerConsent(false)}
                  className="h-11 rounded-full px-4 text-sm font-medium text-foreground/60 transition-colors hover:text-foreground sm:-ml-4"
                >
                  {C.decline}
                </button>
                <button type="button" onClick={() => answerConsent(true)} className="btn-ink h-12 px-6">
                  {C.agree} <ArrowRight className="size-4" />
                </button>
              </div>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

/** The answers to one question. Exclusive answers ("None of these", "Prefer not to say") start a row of their own. */
function ChoiceGrid({ f, options, label, isOn, onPick, multi = false, titleId, reduce }: {
  f: FieldDef;
  options: string[];
  label: (option: string) => string;
  isOn: (option: string) => boolean;
  onPick: (option: string) => void;
  multi?: boolean;
  titleId: string;
  reduce: boolean;
}) {
  const layout: ChoiceLayout = CHIPS.has(f.id) ? "chips" : "list";
  const alone = [...(f.exclusive ?? []), ...(f.escapes ?? []), ...ESCAPES];
  return (
    <div
      role="group"
      aria-labelledby={titleId}
      className={cn("mt-6 grid gap-2.5", layout === "chips" ? "grid-cols-2 sm:grid-cols-3" : !ONE_COLUMN.has(f.id) && "sm:grid-cols-2")}
    >
      {options.map((o, i) => (
        <OptionButton
          key={o}
          label={label(o)}
          layout={layout}
          multi={multi}
          on={isOn(o)}
          index={i}
          reduce={reduce}
          onClick={() => onPick(o)}
          className={alone.includes(o) && i > 0 && !alone.includes(options[i - 1]) ? "sm:col-start-1" : undefined}
        />
      ))}
    </div>
  );
}

/** A number in a box (with its unit), checked against the schema's range, plus any "I don't know" answers. */
function NumberQuestion({
  value, min, max, unit, label, labelledBy, describedBy, compact, autoFocus, rangeText, escapes, reduce, onValue, onEscape, onEnter, className,
}: {
  value: unknown;
  min: number;
  max: number;
  unit?: string;
  /** For a follow-up with no heading of its own: shown in the empty box and read out. */
  label?: string;
  labelledBy?: string;
  describedBy?: string;
  compact?: boolean;
  autoFocus?: boolean;
  rangeText: string;
  escapes: Choice[];
  reduce: boolean;
  /** The number when it is in range, otherwise null. */
  onValue: (v: number | null) => void;
  onEscape?: (id: string) => void;
  onEnter: () => void;
  className?: string;
}) {
  const n = useNum();
  const errorId = useId();
  const [draft, setDraft] = useState(() => (typeof value === "number" ? n(value) : ""));
  const [touched, setTouched] = useState(false);
  const parsed = parseNumber(draft);
  const valid = parsed != null && parsed >= min && parsed <= max;
  // Shown once the person has left the box (or pressed Enter), not while they are still typing
  const error = touched && draft.trim() !== "" && !valid;
  return (
    <div className={className}>
      <div
        className={cn(
          "flex w-full items-center rounded-2xl border bg-card transition-colors focus-within:border-foreground",
          compact ? "h-12" : "h-14 max-w-xs",
          error && "border-red-600 focus-within:border-red-600",
        )}
      >
        <input
          autoFocus={autoFocus}
          inputMode="decimal"
          autoComplete="off"
          value={draft}
          onChange={(e) => {
            const v = parseNumber(e.target.value);
            setDraft(e.target.value);
            onValue(v != null && v >= min && v <= max ? v : null);
          }}
          onBlur={() => setTouched(true)}
          onKeyDown={(e) => {
            if (e.key !== "Enter") return;
            setTouched(true);
            if (valid) onEnter();
          }}
          placeholder={label}
          aria-label={label}
          aria-labelledby={labelledBy}
          aria-describedby={[describedBy, error ? errorId : null].filter(Boolean).join(" ") || undefined}
          aria-invalid={error || undefined}
          className={cn(
            "h-full min-w-0 flex-1 bg-transparent px-4 outline-none placeholder:text-muted-foreground",
            !compact && "text-xl font-semibold tabular-nums",
          )}
        />
        {unit && <span className="shrink-0 pr-4 text-muted-foreground">{unit}</span>}
      </div>
      {error && (
        <p id={errorId} className="mt-2 text-sm text-red-700">
          {rangeText}
        </p>
      )}
      {escapes.length > 0 && (
        <div role="group" aria-labelledby={labelledBy} className="mt-4 grid gap-2.5 sm:grid-cols-2">
          {escapes.map((o, i) => (
            <OptionButton
              key={o.id}
              label={o.label}
              layout="list"
              multi={false}
              on={value === o.id}
              index={i}
              reduce={reduce}
              onClick={() => {
                setDraft("");
                setTouched(false);
                onEscape?.(o.id);
              }}
            />
          ))}
        </div>
      )}
    </div>
  );
}

/** GINA's four yes/no questions about the past 4 weeks, on one screen. */
function ControlCheckQuestion({ value, items, labels, yes, no, escapes, labelledBy, reduce, onAnswers, onEscape }: {
  value: unknown;
  items: string[];
  labels: Record<string, string>;
  yes: string;
  no: string;
  escapes: Choice[];
  labelledBy: string;
  reduce: boolean;
  /** All four answers, or null while some are still open. */
  onAnswers: (v: ControlCheck | null) => void;
  onEscape: (id: string) => void;
}) {
  // Kept here until all four are answered, so a half-done check never reaches the profile
  const [answers, setAnswers] = useState<Record<string, boolean>>(() => (value && typeof value === "object" ? { ...(value as Record<string, boolean>) } : {}));
  const answer = (k: string, v: boolean) => {
    const next = { ...answers, [k]: v };
    setAnswers(next);
    onAnswers(items.every((i) => typeof next[i] === "boolean") ? (next as unknown as ControlCheck) : null);
  };
  return (
    <>
      <div className="mt-5 flex flex-col">
        {items.map((k, i) => (
          <div
            key={k}
            role="group"
            aria-label={labels[k]}
            className={cn("flex flex-col gap-2.5 py-3.5 sm:flex-row sm:items-center sm:justify-between sm:gap-6", i > 0 && "border-t border-foreground/10")}
          >
            <span className="leading-snug font-medium">{labels[k]}</span>
            <div className="grid shrink-0 grid-cols-2 gap-2 sm:w-56">
              {([true, false] as const).map((v, j) => (
                <OptionButton key={String(v)} label={v ? yes : no} layout="chips" multi={false} on={answers[k] === v} index={i * 2 + j} reduce={reduce} onClick={() => answer(k, v)} />
              ))}
            </div>
          </div>
        ))}
      </div>
      <div role="group" aria-labelledby={labelledBy} className="mt-3 grid gap-2.5 sm:grid-cols-2">
        {escapes.map((o, i) => (
          <OptionButton
            key={o.id}
            label={o.label}
            layout="list"
            multi={false}
            on={value === o.id}
            index={items.length * 2 + i}
            reduce={reduce}
            onClick={() => {
              setAnswers({});
              onEscape(o.id);
            }}
          />
        ))}
      </div>
    </>
  );
}

/** Prescribed medicines: name, type and the doctor's exact instructions, one card each. */
function MedicineRows({ rows, copy: M, focusNewest, onChange, onAdd }: {
  rows: Medicine[];
  copy: typeof en.health.fields.medicines;
  /** A row that has just been added takes the cursor. */
  focusNewest: boolean;
  onChange: (rows: Medicine[]) => void;
  onAdd: () => void;
}) {
  const patch = (i: number, change: Partial<Medicine>) => onChange(rows.map((m, j) => (j === i ? { ...m, ...change } : m)));
  const types = MEDICINE_TYPES.map((id) => ({ id, label: M.types[id] }));
  return (
    <div className="mt-5 flex flex-col gap-3">
      <p className="text-sm text-muted-foreground">{M.typeHint}</p>
      {rows.map((m, i) => (
        <div key={i} className="rounded-2xl border border-foreground/10 bg-card p-4">
          <div className="flex items-end gap-2">
            <label className="flex min-w-0 flex-1 flex-col gap-1.5">
              <span className="text-sm font-medium">{M.name}</span>
              <input
                autoFocus={focusNewest && i === rows.length - 1}
                value={m.name}
                onChange={(e) => patch(i, { name: e.target.value })}
                maxLength={60}
                autoComplete="off"
                className={INPUT}
              />
            </label>
            <button
              type="button"
              onClick={() => onChange(rows.filter((_, j) => j !== i))}
              aria-label={M.remove}
              title={M.remove}
              className="grid size-12 shrink-0 place-items-center rounded-2xl text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
            >
              <Trash2 className="size-4.5" aria-hidden />
            </button>
          </div>
          <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-2">
            <span className="text-sm font-medium">{M.type}</span>
            <Segmented value={m.type} options={types} onChange={(type) => patch(i, { type })} label={M.type} layoutId={`medicine-type-${i}`} compact />
          </div>
          <label className="mt-3 flex flex-col gap-1.5">
            <span className="text-sm font-medium">{M.instructions}</span>
            <input value={m.instructions} onChange={(e) => patch(i, { instructions: e.target.value })} maxLength={160} autoComplete="off" className={INPUT} />
          </label>
          {!m.instructions.trim() && <p className="mt-1.5 text-xs text-muted-foreground">{M.confirm}</p>}
        </div>
      ))}
      {rows.length < MAX_MEDICINES && (
        <button
          type="button"
          onClick={() => {
            onAdd();
            onChange([...rows, emptyMedicine()]);
          }}
          className="inline-flex h-11 items-center gap-2 self-start rounded-full border border-foreground/15 bg-card px-4 text-sm font-medium transition-colors hover:border-foreground/40"
        >
          <Plus className="size-4" aria-hidden /> {M.add}
        </button>
      )}
    </div>
  );
}
