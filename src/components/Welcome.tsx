"use client";

// First-visit welcome (owner, 3 Dec 2026): the first time someone opens the homepage, a popup
// asks five quick questions (where they heard of us, age, area, health problems, what they
// want help with), one per screen, then hands over to the homepage.
// Round 1 static mockup: the answers stay in this browser (localStorage) and are sent nowhere.
// Shown once: finishing and skipping both count. Homepage only, so it never stands between
// someone and the emergency page.
import { useCallback, useEffect, useId, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import {
  Activity, ArrowRight, Backpack, Check, ChevronLeft, Ellipsis, Footprints, GraduationCap, HandHeart, Landmark, Lock,
  MapPin, Megaphone, Newspaper, Smartphone, Sparkles, Stethoscope, Sun, Users, Wind, type LucideIcon,
} from "lucide-react";
import { GLOW } from "@/components/site";
import { useI18n, useL, useNum, type Lang } from "@/lib/i18n";
import { DATA_BN } from "@/locales/data-bn";
import { cn } from "@/lib/utils";

export const WELCOME_KEY = "airsense-welcome-v1";
const EASE = [0.22, 1, 0.36, 1] as const;
const AUTO_CLOSE_MS = 5000;

type Pair = readonly [en: string, bn: string];
type QuestionId = "source" | "age" | "area" | "health" | "goals";
type Option = { id: string; label: Pair; hint?: Pair; icon?: LucideIcon; exclusive?: boolean; other?: boolean };
type Question = {
  id: QuestionId;
  multi?: boolean;
  layout: "list" | "tiles" | "chips";
  title: Pair;
  sub: Pair;
  options: Option[];
  otherPlaceholder?: Pair;
};

const AREAS = ["Mohammadpur", "Mirpur", "Dhanmondi", "Uttara", "Gulshan", "Motijheel", "Farmgate", "Baridhara"];

const QUESTIONS: Question[] = [
  {
    id: "source",
    layout: "list",
    title: ["How did you hear about AirSense?", "AirSense-এর কথা কোথায় শুনলেন?"],
    sub: ["Pick the one that fits best.", "যেটা সবচেয়ে মেলে, সেটা বেছে নিন।"],
    otherPlaceholder: ["Where? (optional)", "কোথায়? (না লিখলেও চলবে)"],
    options: [
      { id: "friends", icon: Users, label: ["Friends or family", "বন্ধু বা পরিবার"] },
      { id: "school", icon: GraduationCap, label: ["School or university", "স্কুল, কলেজ বা বিশ্ববিদ্যালয়"] },
      { id: "ngo", icon: HandHeart, label: ["An NGO", "কোনো এনজিও"] },
      { id: "government", icon: Landmark, label: ["A government office", "সরকারি প্রতিষ্ঠান"] },
      { id: "social", icon: Smartphone, label: ["Social media", "সোশ্যাল মিডিয়া"], hint: ["Facebook, YouTube, TikTok…", "ফেসবুক, ইউটিউব, টিকটক…"] },
      { id: "news", icon: Newspaper, label: ["News, TV or radio", "খবর, টিভি বা রেডিও"] },
      { id: "doctor", icon: Stethoscope, label: ["A doctor or clinic", "ডাক্তার বা ক্লিনিক"] },
      { id: "other", icon: Ellipsis, label: ["Somewhere else", "অন্য কোথাও"], other: true },
    ],
  },
  {
    id: "age",
    layout: "tiles",
    title: ["How old are you?", "আপনার বয়স কত?"],
    sub: ["Age changes how polluted air affects the body.", "বয়সভেদে দূষিত বাতাস শরীরে আলাদাভাবে লাগে।"],
    options: [
      { id: "under-13", label: ["Under 13", "১৩-এর কম"], hint: ["Child", "শিশু"] },
      { id: "13-17", label: ["13–17", "১৩–১৭"], hint: ["Teen", "কিশোর-কিশোরী"] },
      { id: "18-24", label: ["18–24", "১৮–২৪"], hint: ["Young adult", "তরুণ"] },
      { id: "25-39", label: ["25–39", "২৫–৩৯"], hint: ["Adult", "প্রাপ্তবয়স্ক"] },
      { id: "40-59", label: ["40–59", "৪০–৫৯"], hint: ["Middle age", "মধ্যবয়সী"] },
      { id: "60-plus", label: ["60+", "৬০+"], hint: ["Older adult", "প্রবীণ"] },
    ],
  },
  {
    id: "area",
    layout: "chips",
    title: ["Which area do you live in?", "আপনি কোন এলাকায় থাকেন?"],
    sub: ["We'll show the air near you first.", "আপনার এলাকার বাতাসের খবর আগে দেখাব।"],
    otherPlaceholder: ["Your area, e.g. Old Dhaka", "আপনার এলাকা, যেমন পুরান ঢাকা"],
    // No icons here: the same pin nine times adds nothing, and the names need the room
    options: [
      ...AREAS.map((a) => ({ id: a.toLowerCase(), label: [a, DATA_BN[a] ?? a] as const })),
      { id: "other", label: ["Other area", "অন্য এলাকা"], other: true },
    ],
  },
  {
    id: "health",
    multi: true,
    layout: "list",
    title: ["Do you have any of these health problems?", "এগুলোর কোনো সমস্যা কি আপনার আছে?"],
    sub: [
      "Choose all that apply. It helps us read the air for your body. This is not a diagnosis.",
      "যতগুলো খাটে, সব বেছে নিন। এতে বাতাসটা আপনার শরীরের হিসাবে বোঝাতে পারব। এটা রোগ নির্ণয় নয়।",
    ],
    options: [
      { id: "asthma", label: ["Asthma", "হাঁপানি (অ্যাজমা)"] },
      { id: "copd", label: ["COPD or chronic bronchitis", "সিওপিডি বা পুরোনো ব্রঙ্কাইটিস"] },
      { id: "allergy", label: ["Allergies or sinus trouble", "অ্যালার্জি বা সাইনাসের সমস্যা"] },
      { id: "breathless", label: ["Frequent cough or breathlessness", "প্রায়ই কাশি বা শ্বাসকষ্ট"] },
      { id: "heart", label: ["Heart disease", "হৃদরোগ"] },
      { id: "diabetes", label: ["Diabetes", "ডায়াবেটিস"] },
      { id: "pregnancy", label: ["Pregnancy", "গর্ভাবস্থা"] },
      { id: "none", label: ["None of these", "এগুলোর কোনোটাই না"], exclusive: true },
      { id: "private", label: ["Prefer not to say", "বলতে চাই না"], exclusive: true },
    ],
  },
  {
    id: "goals",
    multi: true,
    layout: "list",
    title: ["What should AirSense help you with?", "AirSense আপনার কোন কাজে লাগবে?"],
    sub: ["Choose as many as you like.", "যতগুলো ইচ্ছা, বেছে নিন।"],
    options: [
      { id: "outdoors", icon: Sun, label: ["Know when it's safe to go out", "কখন বের হওয়া নিরাপদ, জানা"] },
      { id: "child", icon: Backpack, label: ["Keep my child safe", "সন্তানকে সুরক্ষিত রাখা"] },
      { id: "condition", icon: Wind, label: ["Manage asthma or COPD", "হাঁপানি বা সিওপিডি সামলানো"] },
      { id: "exercise", icon: Footprints, label: ["Plan walks and exercise", "হাঁটা আর ব্যায়ামের সময় ঠিক করা"] },
      { id: "report", icon: Megaphone, label: ["Report pollution near me", "আশপাশের দূষণের খবর দেওয়া"] },
      { id: "curious", icon: Activity, label: ["Just curious", "শুধু জানতে চাই"] },
    ],
  },
];

const WELCOME = 0;
const DONE = QUESTIONS.length + 1;
type Answers = Record<QuestionId, string[]>;
const EMPTY: Answers = { source: [], age: [], area: [], health: [], goals: [] };

/** "Mirpur" → "মিরপুরের", "Uttara" → "উত্তরার": the Bangla possessive ending. */
const bnOf = (name: string) => (/[া-ৌ]$/.test(name) ? `${name}র` : `${name}ের`);

/**
 * Whether to show the welcome: on the homepage, once per browser. Reads the saved record after
 * hydration, like the language choice.
 */
export function useFirstVisit(enabled: boolean) {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    if (!enabled || localStorage.getItem(WELCOME_KEY)) return;
    // Restoring a saved browser record after hydration.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setOpen(true);
  }, [enabled]);
  return [open, useCallback(() => setOpen(false), [])] as const;
}

export function Welcome({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { lang, setLanguage } = useI18n();
  const l = useL();
  const n = useNum();
  const reduce = !!useReducedMotion();
  const titleId = useId();
  const dialogRef = useRef<HTMLDivElement>(null);
  const otherRef = useRef<HTMLInputElement>(null);
  const timer = useRef(0);
  const [step, setStep] = useState(WELCOME);
  const [dir, setDir] = useState(1);
  const [answers, setAnswers] = useState<Answers>(EMPTY);
  const [other, setOther] = useState<Partial<Record<QuestionId, string>>>({});

  const q = step > WELCOME && step < DONE ? QUESTIONS[step - 1] : null;
  const picked = q ? answers[q.id] : [];
  const otherOn = !!q && picked.some((id) => q.options.find((o) => o.id === id)?.other);

  const go = useCallback((delta: 1 | -1) => {
    window.clearTimeout(timer.current);
    setDir(delta);
    setStep((s) => Math.min(DONE, Math.max(WELCOME, s + delta)));
  }, []);

  const finish = useCallback(
    (skipped: boolean) => {
      window.clearTimeout(timer.current);
      localStorage.setItem(WELCOME_KEY, JSON.stringify({ version: 1, at: new Date().toISOString(), skipped, answers, other }));
      onClose();
    },
    [answers, other, onClose],
  );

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

  // The last screen hands over to the homepage by itself after a few seconds
  useEffect(() => {
    if (step !== DONE) return;
    const t = window.setTimeout(() => finish(false), AUTO_CLOSE_MS);
    return () => window.clearTimeout(t);
  }, [step, finish]);

  useEffect(() => () => window.clearTimeout(timer.current), []);

  // Each new screen's heading takes focus, so screen readers announce the question
  const focusOnMount = useCallback((el: HTMLElement | null) => el?.focus({ preventScroll: true }), []);

  const pick = (o: Option) => {
    if (!q) return;
    if (q.multi) {
      setAnswers((a) => {
        const cur = a[q.id];
        const on = cur.includes(o.id);
        const exclusive = q.options.filter((x) => x.exclusive).map((x) => x.id);
        const next = on ? cur.filter((id) => id !== o.id) : o.exclusive ? [o.id] : [...cur.filter((id) => !exclusive.includes(id)), o.id];
        return { ...a, [q.id]: next };
      });
      return;
    }
    setAnswers((a) => ({ ...a, [q.id]: [o.id] }));
    window.clearTimeout(timer.current);
    if (o.other) {
      requestAnimationFrame(() => otherRef.current?.focus());
      return;
    }
    // A single choice moves on by itself, after the selection has shown
    timer.current = window.setTimeout(() => go(1), reduce ? 120 : 360);
  };

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Escape") {
      e.preventDefault();
      finish(step !== DONE);
      return;
    }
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

  const label = (qid: QuestionId, id: string) => {
    const o = QUESTIONS.find((x) => x.id === qid)?.options.find((x) => x.id === id);
    if (!o) return "";
    const typed = other[qid]?.trim();
    return o.other && typed ? typed : l(o.label[0], o.label[1]);
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          key="welcome"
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
            {/* A soft colour wash in the corner, like the homepage cards */}
            <span
              aria-hidden
              className="pointer-events-none absolute inset-0"
              style={{ background: `radial-gradient(70% 45% at 100% 0%, rgb(${GLOW.blue} / 0.14), transparent 70%), radial-gradient(60% 40% at 0% 100%, rgb(${GLOW.green} / 0.12), transparent 70%)` }}
            />

            {/* Top bar on the question screens: back, progress, skip */}
            {q && (
              <div className="relative flex items-center gap-4 px-5 pt-5 sm:px-8 sm:pt-7">
                <button
                  type="button"
                  onClick={() => go(-1)}
                  aria-label={l("Back", "পেছনে")}
                  className="grid size-9 shrink-0 place-items-center rounded-full bg-muted text-foreground transition-colors hover:bg-foreground/10"
                >
                  <ChevronLeft className="size-4.5" />
                </button>
                <div className="flex flex-1 gap-1.5" aria-hidden>
                  {QUESTIONS.map((x, i) => (
                    <span key={x.id} className="h-1 flex-1 overflow-hidden rounded-full bg-foreground/10">
                      <motion.span
                        className="block h-full rounded-full bg-foreground"
                        initial={false}
                        animate={{ width: i < step ? "100%" : "0%" }}
                        transition={{ duration: reduce ? 0 : 0.5, ease: EASE }}
                      />
                    </span>
                  ))}
                </div>
                <button type="button" onClick={() => finish(true)} className="shrink-0 text-sm font-medium text-foreground/60 transition-colors hover:text-foreground">
                  {l("Skip", "এড়িয়ে যান")}
                </button>
              </div>
            )}

            <div className="relative min-h-0 flex-1">
              <AnimatePresence mode="wait" initial={false} custom={dir}>
                <motion.div
                  key={step}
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
                  {step === WELCOME && (
                    <WelcomeScreen
                      titleId={titleId}
                      focusRef={focusOnMount}
                      lang={lang}
                      setLanguage={setLanguage}
                      onStart={() => go(1)}
                      onSkip={() => finish(true)}
                      reduce={reduce}
                    />
                  )}

                  {q && (
                    <div className="flex flex-1 flex-col px-5 pt-7 pb-6 sm:px-8">
                      <span className="eyebrow text-muted-foreground">
                        {l(`Question ${step} of ${QUESTIONS.length}`, `প্রশ্ন ${n(step)}/${n(QUESTIONS.length)}`)}
                      </span>
                      <h2 id={titleId} ref={focusOnMount} tabIndex={-1} className="mt-3 text-[1.75rem] leading-[1.1] font-semibold tracking-[-0.02em] outline-none sm:text-[2rem]">
                        {l(q.title[0], q.title[1])}
                      </h2>
                      <p className="mt-2.5 text-muted-foreground">{l(q.sub[0], q.sub[1])}</p>

                      <div
                        role="group"
                        aria-labelledby={titleId}
                        className={cn(
                          "mt-6 grid gap-2.5",
                          q.layout === "list" && "sm:grid-cols-2",
                          q.layout === "tiles" && "grid-cols-2 sm:grid-cols-3",
                          q.layout === "chips" && "grid-cols-2 sm:grid-cols-3",
                        )}
                      >
                        {q.options.map((o, i) => (
                          <OptionButton
                            key={o.id}
                            option={o}
                            layout={q.layout}
                            multi={!!q.multi}
                            on={picked.includes(o.id)}
                            index={i}
                            reduce={reduce}
                            onClick={() => pick(o)}
                            // The "none" choices sit on a row of their own, under the rest
                            className={o.exclusive && q.options[i - 1] && !q.options[i - 1].exclusive ? "sm:col-start-1" : undefined}
                          />
                        ))}
                      </div>

                      <AnimatePresence initial={false}>
                        {otherOn && q.otherPlaceholder && (
                          <motion.div
                            initial={{ height: 0, opacity: 0 }}
                            animate={{ height: "auto", opacity: 1 }}
                            exit={{ height: 0, opacity: 0 }}
                            transition={{ duration: 0.25, ease: EASE }}
                            className="overflow-hidden"
                          >
                            <input
                              ref={otherRef}
                              value={other[q.id] ?? ""}
                              onChange={(e) => setOther((o) => ({ ...o, [q.id]: e.target.value }))}
                              onKeyDown={(e) => e.key === "Enter" && go(1)}
                              placeholder={l(q.otherPlaceholder[0], q.otherPlaceholder[1])}
                              aria-label={l(q.otherPlaceholder[0], q.otherPlaceholder[1])}
                              maxLength={60}
                              className="mt-3 h-12 w-full rounded-2xl border bg-card px-4 outline-none transition-colors focus:border-foreground"
                            />
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </div>
                  )}

                  {step === DONE && (
                    <DoneScreen
                      titleId={titleId}
                      focusRef={focusOnMount}
                      reduce={reduce}
                      onFinish={() => finish(false)}
                      area={answers.area[0]}
                      areaLabel={answers.area[0] ? label("area", answers.area[0]) : ""}
                      chips={[
                        answers.area[0] && { icon: MapPin, text: label("area", answers.area[0]) },
                        answers.age[0] && { text: label("age", answers.age[0]) },
                        answers.health.length > 0 && {
                          text:
                            answers.health[0] === "none"
                              ? l("No health problems", "কোনো সমস্যা নেই")
                              : answers.health[0] === "private"
                                ? l("Health kept private", "স্বাস্থ্যের তথ্য গোপন")
                                : `${label("health", answers.health[0])}${answers.health.length > 1 ? ` +${n(answers.health.length - 1)}` : ""}`,
                        },
                      ].filter((c): c is { icon?: LucideIcon; text: string } => !!c)}
                    />
                  )}
                </motion.div>
              </AnimatePresence>
            </div>

            {/* Bottom bar on the question screens */}
            {q && (
              <div className="relative flex items-center justify-between gap-4 border-t px-5 py-4 sm:px-8">
                <span className="hidden items-center gap-1.5 text-xs text-muted-foreground sm:inline-flex">
                  <Lock className="size-3.5" aria-hidden /> {l("Your answers stay in this browser", "উত্তর শুধু এই ব্রাউজারেই থাকে")}
                </span>
                <button
                  type="button"
                  onClick={() => go(1)}
                  disabled={picked.length === 0}
                  className="btn-ink ml-auto h-12 px-6 disabled:pointer-events-none disabled:opacity-35"
                >
                  {step === QUESTIONS.length ? l("Finish", "শেষ করুন") : l("Continue", "পরের প্রশ্ন")} <ArrowRight className="size-4" />
                </button>
              </div>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

function OptionButton({ option: o, layout, multi, on, index, reduce, onClick, className }: {
  option: Option;
  layout: Question["layout"];
  multi: boolean;
  on: boolean;
  index: number;
  reduce: boolean;
  onClick: () => void;
  className?: string;
}) {
  const l = useL();
  const Icon = o.icon;
  // Radio-style ring for one choice, a rounded square for several
  const mark = (
    <span
      aria-hidden
      className={cn(
        "grid size-5 shrink-0 place-items-center border transition-all duration-200",
        multi ? "rounded-md" : "rounded-full",
        on ? "border-foreground bg-foreground text-background" : "border-foreground/20 bg-card",
      )}
    >
      <motion.span initial={false} animate={{ scale: on ? 1 : 0, opacity: on ? 1 : 0 }} transition={{ type: "spring", stiffness: 600, damping: 30 }}>
        <Check className="size-3" strokeWidth={3.5} />
      </motion.span>
    </span>
  );
  return (
    <motion.button
      type="button"
      aria-pressed={on}
      onClick={onClick}
      initial={reduce ? false : { opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, delay: 0.04 * index, ease: EASE }}
      className={cn(
        "relative flex rounded-2xl border bg-card text-left transition-[border-color,background-color,box-shadow,translate] duration-200 hover:-translate-y-0.5 hover:shadow-card-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-foreground",
        on ? "border-foreground shadow-card" : "border-foreground/10 hover:border-foreground/25",
        layout === "tiles" ? "flex-col items-start gap-1 px-4 pt-4 pb-3.5" : "items-center gap-3 px-4",
        layout === "list" && "min-h-14 py-3",
        layout === "chips" && "min-h-12 py-2.5",
        className,
      )}
    >
      {layout === "tiles" ? (
        <>
          <span className="flex w-full items-start justify-between gap-2">
            <span className="text-xl font-semibold tracking-tight tabular-nums">{l(o.label[0], o.label[1])}</span>
            {mark}
          </span>
          {o.hint && <span className="text-sm text-muted-foreground">{l(o.hint[0], o.hint[1])}</span>}
        </>
      ) : (
        <>
          {Icon && (
            <span
              aria-hidden
              className={cn(
                "grid shrink-0 place-items-center rounded-xl transition-colors duration-200",
                layout === "chips" ? "size-7" : "size-9",
                on ? "bg-foreground text-background" : "bg-muted text-foreground/70",
              )}
            >
              <Icon className={layout === "chips" ? "size-3.5" : "size-4.5"} />
            </span>
          )}
          <span className="min-w-0 flex-1 leading-tight">
            <span className={cn("block font-medium", layout === "chips" && "text-[15px]")}>{l(o.label[0], o.label[1])}</span>
            {o.hint && <span className="mt-0.5 block text-xs text-muted-foreground">{l(o.hint[0], o.hint[1])}</span>}
          </span>
          {mark}
        </>
      )}
    </motion.button>
  );
}

function WelcomeScreen({ titleId, focusRef, lang, setLanguage, onStart, onSkip, reduce }: {
  titleId: string;
  focusRef: (el: HTMLElement | null) => void;
  lang: Lang;
  setLanguage: (lang: Lang) => void;
  onStart: () => void;
  onSkip: () => void;
  reduce: boolean;
}) {
  const l = useL();
  return (
    // Phones keep the buttons at the bottom, in thumb reach; larger screens centre everything
    <div className="flex flex-1 flex-col items-center px-6 pt-10 pb-7 text-center sm:justify-center-safe sm:px-12 sm:py-10">
      {/* A slow "breathing" orb: in for two seconds, out for two */}
      <div aria-hidden className="relative grid size-40 place-items-center">
        {[0, 1, 2].map((i) => (
          <motion.span
            key={i}
            className="absolute inset-0 rounded-full bg-primary/12"
            initial={false}
            animate={reduce ? { scale: 0.7 + i * 0.15, opacity: 0.5 } : { scale: [0.62 + i * 0.12, 0.86 + i * 0.14, 0.62 + i * 0.12], opacity: [0.55, 0.25, 0.55] }}
            transition={{ duration: 4, repeat: Infinity, ease: "easeInOut", delay: i * 0.25 }}
          />
        ))}
        <motion.span
          className="relative grid size-20 place-items-center rounded-full bg-linear-to-br from-teal-400 to-primary text-primary-foreground shadow-[0_18px_40px_-14px_rgb(13_148_136/0.7)]"
          initial={reduce ? false : { scale: 0.6, opacity: 0 }}
          animate={reduce ? { scale: 1, opacity: 1 } : { scale: [1, 1.07, 1], opacity: 1 }}
          transition={reduce ? { duration: 0 } : { scale: { duration: 4, repeat: Infinity, ease: "easeInOut" }, opacity: { duration: 0.4 } }}
        >
          <Wind className="size-9" />
        </motion.span>
      </div>

      <h2 id={titleId} ref={focusRef} tabIndex={-1} className="mt-6 text-[2rem] leading-[1.05] font-semibold tracking-[-0.03em] text-balance outline-none sm:text-[2.5rem]">
        {l("Welcome to AirSense", "AirSense-এ স্বাগতম")}
      </h2>
      <p className="mt-3 max-w-sm text-lg leading-snug text-muted-foreground">
        {l(
          "Five quick questions, so we can show what Dhaka's air means for you. About a minute.",
          "পাঁচটা ছোট প্রশ্ন, যাতে ঢাকার বাতাস আপনার জন্য কী বোঝায় তা দেখাতে পারি। এক মিনিটের মতো লাগবে।",
        )}
      </p>

      {/* Language first: many visitors will want Bangla from the start */}
      <div role="group" aria-label={l("Language", "ভাষা")} className="mt-7 inline-flex rounded-full bg-muted p-1">
        {(["en", "bn"] as const).map((code) => (
          <button
            key={code}
            type="button"
            lang={code}
            aria-pressed={lang === code}
            onClick={() => setLanguage(code)}
            className={cn("relative rounded-full px-5 py-2 text-sm font-medium transition-colors", lang === code ? "text-foreground" : "text-foreground/55 hover:text-foreground")}
          >
            {lang === code && (
              <motion.span layoutId="welcome-lang" className="absolute inset-0 rounded-full bg-card shadow-card" transition={{ type: "spring", stiffness: 500, damping: 38 }} />
            )}
            <span className="relative">{code === "en" ? "English" : "বাংলা"}</span>
          </button>
        ))}
      </div>

      <div className="mt-auto flex w-full max-w-sm flex-col items-center gap-3 pt-8 sm:mt-10 sm:pt-0">
        <button type="button" onClick={onStart} className="btn-ink h-13 w-full text-base">
          {l("Get started", "শুরু করি")} <ArrowRight className="size-4" />
        </button>
        <button type="button" onClick={onSkip} className="rounded-full px-4 py-2 text-sm font-medium text-foreground/60 transition-colors hover:text-foreground">
          {l("Not now", "এখন না")}
        </button>
        <span className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
          <Lock className="size-3.5" aria-hidden /> {l("Your answers stay in this browser.", "আপনার উত্তর শুধু এই ব্রাউজারেই থাকে।")}
        </span>
      </div>
    </div>
  );
}

function DoneScreen({ titleId, focusRef, reduce, onFinish, area, areaLabel, chips }: {
  titleId: string;
  focusRef: (el: HTMLElement | null) => void;
  reduce: boolean;
  onFinish: () => void;
  area?: string;
  areaLabel: string;
  chips: { icon?: LucideIcon; text: string }[];
}) {
  const l = useL();
  const listed = !!area && area !== "other";
  const where = listed ? areaLabel : "";
  return (
    <div className="flex flex-1 flex-col items-center px-6 pt-14 pb-7 text-center sm:justify-center-safe sm:px-12 sm:py-10">
      {/* A tick that draws itself inside a teal circle */}
      <motion.div
        aria-hidden
        className="grid size-24 place-items-center rounded-full bg-linear-to-br from-teal-400 to-primary text-primary-foreground shadow-[0_22px_50px_-16px_rgb(13_148_136/0.75)]"
        initial={reduce ? false : { scale: 0.4, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ type: "spring", stiffness: 380, damping: 18 }}
      >
        <svg viewBox="0 0 48 48" className="size-12" fill="none" stroke="currentColor" strokeWidth={4.5} strokeLinecap="round" strokeLinejoin="round">
          <motion.path d="M13 25l7.5 7.5L35 17" initial={reduce ? false : { pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 0.45, delay: 0.25, ease: EASE }} />
        </svg>
      </motion.div>

      <h2 id={titleId} ref={focusRef} tabIndex={-1} className="mt-8 text-[2rem] leading-[1.05] font-semibold tracking-[-0.03em] outline-none sm:text-[2.5rem]">
        {l("You're all set", "ধন্যবাদ! সব তৈরি")}
      </h2>
      <p className="mt-3 max-w-sm text-lg leading-snug text-muted-foreground">
        {where
          ? l(`Next, see today's air in ${where}, and what it means for you.`, `এবার দেখুন ${bnOf(where)} আজকের বাতাস, আর আপনার জন্য তার মানে।`)
          : l("Next, see today's air in Dhaka, and what it means for you.", "এবার দেখুন ঢাকার আজকের বাতাস, আর আপনার জন্য তার মানে।")}
      </p>

      {chips.length > 0 && (
        <ul className="mt-6 flex flex-wrap justify-center gap-2" aria-label={l("Your answers", "আপনার উত্তর")}>
          {chips.map(({ icon: Icon, text }) => (
            <li key={text} className="inline-flex items-center gap-1.5 rounded-full bg-muted px-3 py-1.5 text-sm font-medium">
              {Icon && <Icon className="size-3.5 text-foreground/60" aria-hidden />}
              {text}
            </li>
          ))}
        </ul>
      )}

      <div className="mt-auto flex w-full max-w-sm flex-col items-center gap-3 pt-8 sm:mt-10 sm:pt-0">
        <button type="button" onClick={onFinish} className="btn-ink h-13 w-full text-base">
          {l("Go to the homepage", "হোমপেজে যান")} <ArrowRight className="size-4" />
        </button>
        {/* How long until it moves on by itself */}
        <span aria-hidden className="h-1 w-24 overflow-hidden rounded-full bg-foreground/10">
          <motion.span
            className="block h-full rounded-full bg-foreground/50"
            initial={{ width: "0%" }}
            animate={{ width: "100%" }}
            transition={{ duration: AUTO_CLOSE_MS / 1000, ease: "linear" }}
          />
        </span>
        <span className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
          <Sparkles className="size-3.5" aria-hidden /> {l("Taking you to the homepage…", "হোমপেজে নিয়ে যাচ্ছি…")}
        </span>
      </div>
    </div>
  );
}
