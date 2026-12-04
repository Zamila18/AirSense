"use client";

// Doctors, schools and employers, and social-service organizations (owner, 4 Dec 2026): a short sign-up
// form, then this popup on the dashboard, one question per screen, every screen skippable; and a Profile
// page with the completion ring, every answer editable, and "See how others see you".
import { useCallback, useEffect, useId, useRef, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { ArrowRight, Check, ChevronLeft, X } from "lucide-react";
import { Card, CardTitle, PageHeader, Stagger, StaggerItem, btnClass } from "@/components/kit";
import { Ring } from "@/components/dash";
import { CompletionRing } from "@/components/health";
import { Avatar, PhotoField } from "@/components/avatar";
import { DoctorCard, HostCard, InstitutionCard, useOptionLabel, type DoctorEntry } from "@/components/profile-cards";
import { LocationMultiPicker, LocationPicker } from "@/components/LocationPicker";
import { DoneTick, EASE } from "@/components/popup";
import { useDemo, ROLE_HOME, type DemoState } from "@/lib/demo-store";
import { useI18n, useL, useNum } from "@/lib/i18n";
import {
  accountAnswers, accountCompletion, accountKey, accountPhoto, isAnswered, isSetupRole, isValid, orgForAnswer, setupIntro, setupQuestions,
  type Answers, type Contact, type Hours, type SetupQuestion, type SetupRole,
} from "@/lib/account-setup";
import { placeLabel, placeName } from "@/lib/locations";
import doctors from "@/data/doctors.json";
import { cn } from "@/lib/utils";

const INPUT = "h-12 w-full rounded-2xl border bg-card px-4 outline-none transition-colors focus:border-foreground";
const PILL = "inline-flex h-11 items-center gap-1.5 rounded-full border px-4 text-[15px] font-medium transition-[border-color,box-shadow] duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-foreground";

/** One answer saved on the signed-in account. Choosing a school/employer type or an organization kind picks its dashboard. */
export function withAnswer(s: DemoState, id: string, value: unknown): DemoState {
  const role = s.session?.role;
  if (!s.session || !isSetupRole(role)) return s;
  const next = { ...accountAnswers(s.accountProfiles, role, s.session.name) };
  if (value === undefined) delete next[id];
  else next[id] = value;
  const org = orgForAnswer(role, id, value);
  return {
    ...s,
    accountProfiles: { ...s.accountProfiles, [accountKey(role, s.session.name)]: next },
    session: org ? { ...s.session, org } : s.session,
  };
}

/** The signed-in doctor, school or employer, or social-service organization, with its answers */
export function useAccount() {
  const { state, update } = useDemo();
  const role = isSetupRole(state.session?.role) ? (state.session!.role as SetupRole) : null;
  const name = state.session?.name ?? "";
  const answers = role ? accountAnswers(state.accountProfiles, role, name) : {};
  const set = useCallback((id: string, v: unknown) => update((s) => withAnswer(s, id, v)), [update]);
  return { role, name, answers, set };
}

const profileHref = (role: SetupRole) => `${ROLE_HOME[role]}/profile`;

/** A saved answer as text ("Pulmonologist", "Sat, Sun · 16:00–21:00", "Mohammadpur, Dhaka city") */
function useAnswerText() {
  const l = useL();
  const { lang } = useI18n();
  const num = useNum();
  const opt = useOptionLabel();
  return (role: SetupRole, q: SetupQuestion, v: unknown): string => {
    if (!isAnswered(q, v)) return "";
    switch (q.type) {
      case "photo":
        return l("Added", "দেওয়া হয়েছে");
      case "single":
        return opt(role, q.id, v);
      case "multi":
        return (v as string[]).map((x) => opt(role, q.id, x)).join(", ");
      case "place":
        return placeLabel(v as string, lang);
      case "places":
        return (v as string[]).map((x) => placeName(x, lang)).join(", ");
      case "number":
        return `${q.unit ?? ""}${num((v as number).toLocaleString("en-US"))}${q.suffix?.[lang] ?? ""}`;
      case "hours": {
        const h = v as Hours;
        return `${num(h.from ?? "")}–${num(h.to ?? "")}`;
      }
      case "contact": {
        const c = v as Contact;
        return `${c.name} · ${c.phone}`;
      }
      default:
        return String(v);
    }
  };
}

/** One question's answer control, in the popup */
function AccountQuestion({ q, name, value, onChange, onEnter }: {
  q: SetupQuestion;
  name: string;
  value: unknown;
  onChange: (v: unknown) => void;
  onEnter: () => void;
}) {
  const l = useL();
  const { lang } = useI18n();
  const num = useNum();
  const placeholder = q.placeholder?.[lang];
  const enter = (e: React.KeyboardEvent) => {
    if (e.key === "Enter") onEnter();
  };
  switch (q.type) {
    case "photo":
      return <PhotoField src={value as string | undefined} name={name} logo={q.id === "logo"} size="lg" onChange={onChange} className="py-2" />;
    case "single":
    case "multi": {
      const multi = q.type === "multi";
      const picked = multi ? ((value as string[] | undefined) ?? []) : [value];
      return (
        <div role="group" aria-label={q.title[lang]} className="flex flex-wrap gap-2">
          {Object.entries(q.options ?? {}).map(([id, o]) => {
            const on = picked.includes(id);
            return (
              <button
                key={id}
                type="button"
                aria-pressed={on}
                onClick={() => onChange(multi ? (on ? picked.filter((x) => x !== id) : [...picked, id]) : on ? undefined : id)}
                className={cn(PILL, on ? "border-foreground bg-card ring-1 ring-foreground" : "border-foreground/15 bg-card hover:border-foreground/40")}
              >
                {on && <Check className="size-4" strokeWidth={2.5} aria-hidden />}
                {o[lang]}
              </button>
            );
          })}
        </div>
      );
    }
    case "text":
      return (
        <input value={(value as string) ?? ""} onChange={(e) => onChange(e.target.value || undefined)} onKeyDown={enter} placeholder={placeholder} aria-label={q.title[lang]} maxLength={80} autoComplete="off" className={INPUT} />
      );
    case "longText": {
      const text = (value as string) ?? "";
      const max = q.max ?? 200;
      return (
        <div className="flex flex-col gap-1.5">
          <textarea
            value={text}
            onChange={(e) => onChange(e.target.value || undefined)}
            placeholder={placeholder}
            aria-label={q.title[lang]}
            maxLength={max}
            rows={4}
            className="w-full resize-none rounded-2xl border bg-card px-4 py-3 outline-none transition-colors focus:border-foreground"
          />
          <span className="self-end text-xs text-muted-foreground tabular-nums">{num(text.length)}/{num(max)}</span>
        </div>
      );
    }
    case "place":
      return <LocationPicker value={(value as string) ?? null} onChange={(v) => onChange(v)} label={q.title[lang]} />;
    case "places":
      return <LocationMultiPicker values={(value as string[]) ?? []} onChange={(v) => onChange(v.length ? v : undefined)} />;
    case "number": {
      const bad = typeof value === "number" && !isValid(q, value);
      return (
        <div className="flex flex-col gap-1.5">
          <div className="flex items-center gap-3">
            {q.unit && <span className="text-2xl font-semibold">{q.unit}</span>}
            <input
              value={typeof value === "number" ? String(value) : ""}
              onChange={(e) => {
                const digits = e.target.value.replace(/[^\d]/g, "");
                onChange(digits === "" ? undefined : Number(digits));
              }}
              onKeyDown={enter}
              inputMode="numeric"
              aria-label={q.title[lang]}
              aria-invalid={bad}
              maxLength={6}
              autoComplete="off"
              className={cn(INPUT, "max-w-48 text-lg font-semibold tabular-nums")}
            />
            {q.suffix && <span className="text-lg font-semibold text-muted-foreground">{q.suffix[lang].trim()}</span>}
          </div>
          {bad && <span className="text-sm text-red-700">{l(`Enter a number from ${q.min ?? 0} to ${(q.max ?? 0).toLocaleString("en-US")}.`, `${num(q.min ?? 0)} থেকে ${num((q.max ?? 0).toLocaleString("en-US"))}-এর মধ্যে একটি সংখ্যা লিখুন।`)}</span>}
        </div>
      );
    }
    case "hours": {
      const h = (value as Hours) ?? {};
      const set = (patch: Hours) => {
        const next = { ...h, ...patch };
        onChange(next.from || next.to ? next : undefined);
      };
      const bad = !!h.from && !!h.to && h.from >= h.to;
      return (
        <div className="flex flex-col gap-1.5">
          <div className="grid grid-cols-2 gap-3">
            <label className="flex flex-col gap-1.5 text-sm font-medium">
              {l("From", "শুরু")}
              <input type="time" value={h.from ?? ""} onChange={(e) => set({ from: e.target.value })} className={INPUT} />
            </label>
            <label className="flex flex-col gap-1.5 text-sm font-medium">
              {l("To", "শেষ")}
              <input type="time" value={h.to ?? ""} onChange={(e) => set({ to: e.target.value })} className={INPUT} />
            </label>
          </div>
          {bad && <span className="text-sm text-red-700">{l("The end time must be after the start time.", "শেষের সময় শুরুর পরে হতে হবে।")}</span>}
        </div>
      );
    }
    case "contact": {
      const c = (value as Contact) ?? {};
      const set = (patch: Contact) => {
        const next = { ...c, ...patch };
        onChange(next.name || next.phone ? next : undefined);
      };
      return (
        <div className="flex flex-col gap-3">
          <input value={c.name ?? ""} onChange={(e) => set({ name: e.target.value })} placeholder={l("Name or role", "নাম বা পদবি")} aria-label={l("Name or role", "নাম বা পদবি")} maxLength={60} autoComplete="off" className={INPUT} />
          <input value={c.phone ?? ""} onChange={(e) => set({ phone: e.target.value })} onKeyDown={enter} placeholder={l("Phone number", "ফোন নম্বর")} aria-label={l("Phone number", "ফোন নম্বর")} inputMode="tel" maxLength={20} autoComplete="off" className={INPUT} />
        </div>
      );
    }
    default:
      return null;
  }
}

/** The card other people see: patients (doctor), people on events (organization), members and parents (school or employer) */
export function AccountPreview({ role, name, answers, noAction }: { role: SetupRole; name: string; answers: Answers; noAction?: boolean }) {
  if (role === "doctor") {
    const doctor = (doctors.doctors as DoctorEntry[]).find((d) => d.name === name);
    return <DoctorCard name={name} answers={answers} doctor={doctor} preview noAction={noAction} />;
  }
  if (role === "org") return <HostCard name={name} answers={answers} />;
  return <InstitutionCard name={name} answers={answers} />;
}

function usePreviewTitle() {
  const l = useL();
  return (role: SetupRole) =>
    role === "doctor"
      ? l("How patients see you", "রোগীরা আপনাকে যেভাবে দেখেন")
      : role === "org"
        ? l("How people see you on events", "ইভেন্টে সবাই আপনাকে যেভাবে দেখেন")
        : l("How members and parents see you", "সদস্য ও অভিভাবকেরা আপনাকে যেভাবে দেখেন");
}

/** The setup popup: open on the dashboard right after sign-up, or for one question from the Profile page */
export function AccountSetup() {
  const { state, update } = useDemo();
  const { lang } = useI18n();
  const l = useL();
  const num = useNum();
  const reduce = !!useReducedMotion();
  const titleId = useId();
  const dialogRef = useRef<HTMLDivElement>(null);
  const previewTitle = usePreviewTitle();
  const acc = useAccount();
  const [dir, setDir] = useState(1);
  const setup = state.setup;
  const open = !!setup && !!acc.role && setup.role === acc.role;
  const role = acc.role ?? "doctor";
  const questions = setupQuestions(role);
  const at = setup?.at ?? "intro";
  const only = setup?.only;
  const q = typeof at === "number" ? questions[at] : undefined;
  const value = q ? acc.answers[q.id] : undefined;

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

  const close = () => update((s) => ({ ...s, setup: null }));
  const goTo = (next: number | "intro" | "finish") => update((s) => (s.setup ? { ...s, setup: { ...s.setup, at: next } } : s));
  const go = (d: 1 | -1) => {
    setDir(d);
    if (only) return close();
    if (at === "intro") return d > 0 ? goTo(0) : undefined;
    if (at === "finish") return d < 0 ? goTo(questions.length - 1) : close();
    const i = (at as number) + d;
    goTo(i < 0 ? "intro" : i >= questions.length ? "finish" : i);
  };
  const canContinue = !!q && isValid(q, value);

  const onKeyDown = (e: React.KeyboardEvent) => {
    // Every screen can be skipped, so Escape always closes; the popup comes back from Profile
    if (e.key === "Escape") return close();
    if (e.key !== "Tab") return;
    const items = [...(dialogRef.current?.querySelectorAll<HTMLElement>("button:not([disabled]), input, textarea, a[href]") ?? [])];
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

  const progress = at === "intro" ? 0 : at === "finish" ? 1 : ((at as number) + 1) / questions.length;
  const completion = accountCompletion(role, acc.answers);
  const isLast = typeof at === "number" && at === questions.length - 1;

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          key="account-setup"
          className="fixed inset-0 z-2000 flex items-end justify-center sm:items-center sm:p-6"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.3 }}
        >
          <div aria-hidden className="absolute inset-0 bg-ink/45 backdrop-blur-md" onClick={close} />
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
            {/* Top bar: back (or close on a one-question popup), progress, and "finish later" */}
            <div className="relative flex items-center gap-4 px-5 pt-5 sm:px-8 sm:pt-7">
              <button
                type="button"
                onClick={() => go(-1)}
                disabled={!only && at === "intro"}
                aria-label={only ? l("Close", "বন্ধ করুন") : l("Back", "পেছনে")}
                className={cn("grid size-9 shrink-0 place-items-center rounded-full bg-muted text-foreground transition-colors hover:bg-foreground/10", !only && at === "intro" && "invisible")}
              >
                {only ? <X className="size-4.5" /> : <ChevronLeft className="size-4.5" />}
              </button>
              <span className="h-1 flex-1 overflow-hidden rounded-full bg-foreground/10" aria-hidden>
                {!only && (
                  <motion.span className="block h-full rounded-full bg-foreground" initial={false} animate={{ width: `${progress * 100}%` }} transition={{ duration: reduce ? 0 : 0.5, ease: EASE }} />
                )}
              </span>
              {!only && (
                <button type="button" onClick={close} aria-label={l("Finish later", "পরে শেষ করব")} className="grid size-9 shrink-0 place-items-center rounded-full bg-muted text-foreground transition-colors hover:bg-foreground/10">
                  <X className="size-4.5" />
                </button>
              )}
            </div>

            <div className="relative min-h-0 flex-1">
              <AnimatePresence mode="wait" initial={false} custom={dir}>
                <motion.div
                  key={String(at)}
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
                    <div className="flex flex-1 flex-col items-center px-6 pt-6 pb-7 text-center sm:justify-center-safe sm:px-12 sm:py-6">
                      <Avatar src={accountPhoto(acc.answers)} name={acc.name} className="size-24 text-3xl shadow-[0_22px_50px_-16px_rgb(31_32_37/0.5)]" />
                      <h2 id={titleId} ref={focusOnMount} tabIndex={-1} className="mt-6 text-[2rem] leading-[1.05] font-semibold tracking-[-0.03em] text-balance outline-none sm:text-[2.5rem]">
                        {l(`Welcome, ${acc.name}`, `স্বাগতম, ${acc.name}`)}
                      </h2>
                      <p className="mt-3 max-w-sm text-lg leading-snug text-muted-foreground">{setupIntro(role)[lang]}</p>
                      <div className="mt-auto flex w-full max-w-sm flex-col items-center gap-2 pt-8 sm:mt-10 sm:pt-0">
                        <button type="button" onClick={() => go(1)} className="btn-ink glaze h-13 w-full text-base">
                          {l("Get started", "শুরু করি")} <ArrowRight className="size-4" />
                        </button>
                        <button type="button" onClick={close} className="rounded-full px-4 py-2 text-sm font-medium text-foreground/60 transition-colors hover:text-foreground">
                          {l("Later", "পরে")}
                        </button>
                      </div>
                    </div>
                  )}

                  {q && (
                    <div className="flex flex-1 flex-col px-5 pt-7 pb-6 sm:px-8">
                      {!only && (
                        <span className="eyebrow text-muted-foreground">
                          {l(`${(at as number) + 1} of ${questions.length}`, `${num((at as number) + 1)} / ${num(questions.length)}`)}
                        </span>
                      )}
                      <h2 id={titleId} ref={focusOnMount} tabIndex={-1} className="mt-2 text-[1.75rem] leading-[1.1] font-semibold tracking-[-0.03em] text-balance outline-none sm:text-[2rem]">
                        {q.title[lang]}
                      </h2>
                      <p className="mt-2 text-base leading-snug text-muted-foreground">{q.sub[lang]}</p>
                      <div className="mt-6">
                        <AccountQuestion q={q} name={acc.name} value={value} onChange={(v) => acc.set(q.id, v)} onEnter={() => canContinue && go(1)} />
                      </div>
                    </div>
                  )}

                  {at === "finish" && (
                    <div className="flex flex-1 flex-col items-center px-6 pt-6 pb-7 text-center sm:px-10">
                      <DoneTick reduce={reduce} className="size-20 [&>svg]:size-10" />
                      <h2 id={titleId} ref={focusOnMount} tabIndex={-1} className="mt-5 text-[2rem] leading-[1.05] font-semibold tracking-[-0.03em] text-balance outline-none">
                        {l("Your profile is ready", "আপনার প্রোফাইল তৈরি")}
                      </h2>
                      <p className="mt-2 text-base text-muted-foreground">
                        {l(`${completion.percent}% complete.`, `${num(completion.percent)}% সম্পূর্ণ।`)} {completion.missing.length > 0 && l("Add the rest any time on Profile.", "বাকিটা যেকোনো সময় প্রোফাইলে যোগ করুন।")}
                      </p>
                      <div className="mt-6 w-full max-w-sm text-left">
                        <span className="mb-2 block text-sm font-semibold">{previewTitle(role)}</span>
                        <AccountPreview role={role} name={acc.name} answers={acc.answers} noAction />
                      </div>
                      <div className="mt-6 flex w-full max-w-sm flex-col items-center gap-2">
                        <button type="button" onClick={close} className="btn-ink glaze h-13 w-full text-base">
                          {l("Go to my dashboard", "আমার ড্যাশবোর্ডে যাই")} <ArrowRight className="size-4" />
                        </button>
                        <Link href={profileHref(role)} onClick={close} className="rounded-full px-4 py-2 text-sm font-medium text-foreground/60 transition-colors hover:text-foreground">
                          {l("See my profile", "আমার প্রোফাইল দেখি")}
                        </Link>
                      </div>
                    </div>
                  )}
                </motion.div>
              </AnimatePresence>
            </div>

            {/* Bottom bar on the question screens: every question can be skipped */}
            {q && (
              <div className="relative flex items-center justify-between gap-4 border-t px-5 py-4 sm:px-8">
                {only ? (
                  <span />
                ) : (
                  <button type="button" onClick={() => go(1)} className="h-12 rounded-full px-4 text-sm font-medium text-foreground/60 transition-colors hover:bg-muted hover:text-foreground">
                    {l("Skip", "বাদ দিন")}
                  </button>
                )}
                <button type="button" onClick={() => go(1)} disabled={!canContinue} className="btn-ink h-12 px-6 disabled:pointer-events-none disabled:opacity-35">
                  {only ? l("Save", "সংরক্ষণ") : isLast ? l("Finish", "শেষ") : l("Continue", "চালিয়ে যান")} <ArrowRight className="size-4" />
                </button>
              </div>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

/** The header's picture for these accounts: the photo or logo inside the completion ring, linking to Profile */
export function AccountAvatar({ className }: { className?: string }) {
  const acc = useAccount();
  const l = useL();
  if (!acc.role) return null;
  const c = accountCompletion(acc.role, acc.answers);
  const title = `${acc.name} · ${l(`Profile ${c.percent}% complete`, `প্রোফাইল ${c.percent}% সম্পূর্ণ`)}`;
  return (
    <Link href={profileHref(acc.role)} title={title} aria-label={title} className={cn("relative rounded-full", className)}>
      <Ring value={c.percent} size={40} stroke={2.5}>
        <Avatar src={accountPhoto(acc.answers)} name={acc.name} className="size-8 text-[11px]" />
      </Ring>
    </Link>
  );
}

/** /doctor/profile, /institution/profile and /org/profile */
export function AccountProfilePage() {
  const acc = useAccount();
  const { update } = useDemo();
  const { lang } = useI18n();
  const l = useL();
  const text = useAnswerText();
  const previewTitle = usePreviewTitle();
  if (!acc.role) return null;
  const role = acc.role;
  const questions = setupQuestions(role);
  const c = accountCompletion(role, acc.answers);
  const photoQ = questions.find((q) => q.type === "photo");
  const ask = (at: number, only?: string) => update((s) => ({ ...s, setup: { role, at, ...(only ? { only } : {}) } }));
  const firstMissing = questions.findIndex((q) => c.missing.includes(q.id));

  return (
    <>
      <PageHeader title={l("Profile", "প্রোফাইল")} subtitle={acc.name} />
      <Stagger className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <StaggerItem className="flex flex-col gap-5 lg:col-span-7">
          <Card className="flex flex-wrap items-center justify-between gap-5">
            {photoQ && <PhotoField src={acc.answers[photoQ.id] as string | undefined} name={acc.name} logo={photoQ.id === "logo"} onChange={(v) => acc.set(photoQ.id, v)} />}
            <div className="flex items-center gap-3">
              <CompletionRing percent={c.percent} size={64} stroke={5} label={l(`Profile ${c.percent}% complete`, `প্রোফাইল ${c.percent}% সম্পূর্ণ`)} />
              {firstMissing >= 0 && (
                <button type="button" onClick={() => ask(firstMissing)} className="btn-ink glaze h-10 px-4 text-sm">
                  {l("Answer the rest", "বাকিগুলোর উত্তর দিন")} <ArrowRight className="size-3.5" />
                </button>
              )}
            </div>
          </Card>
          <Card>
            <CardTitle>{l("Your answers", "আপনার উত্তর")}</CardTitle>
            <dl className="divide-y divide-foreground/[0.07]">
              {questions.map((q, i) => {
                if (q.type === "photo") return null;
                const answer = text(role, q, acc.answers[q.id]);
                return (
                  <div key={q.id} className="flex items-center gap-4 py-3">
                    <div className="min-w-0 flex-1">
                      <dt className="text-xs text-muted-foreground">{q.short[lang]}</dt>
                      <dd className={cn("mt-0.5 text-sm", answer ? "font-medium" : "text-muted-foreground")}>{answer || l("Not answered", "উত্তর দেওয়া হয়নি")}</dd>
                    </div>
                    <button
                      type="button"
                      onClick={() => ask(i, q.id)}
                      aria-label={`${answer ? l("Edit", "বদলান") : l("Answer", "উত্তর দিন")}: ${q.short[lang]}`}
                      className={cn(btnClass(answer ? "outline" : "primary", "sm"), "shrink-0")}
                    >
                      {answer ? l("Edit", "বদলান") : l("Answer", "উত্তর দিন")}
                    </button>
                  </div>
                );
              })}
            </dl>
          </Card>
        </StaggerItem>
        <StaggerItem className="lg:col-span-5">
          <div className="flex flex-col gap-3 lg:sticky lg:top-24">
            <h2 className="text-sm font-semibold">{previewTitle(role)}</h2>
            <AccountPreview role={role} name={acc.name} answers={acc.answers} />
          </div>
        </StaggerItem>
      </Stagger>
    </>
  );
}
