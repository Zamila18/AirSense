"use client";

// Pieces shared by the two full-screen popups, the first-visit Welcome and the health onboarding,
// so both look and move the same.
import { motion } from "motion/react";
import { Check, Wind, type LucideIcon } from "lucide-react";
import type { Lang } from "@/lib/i18n";
import { cn } from "@/lib/utils";

export const EASE = [0.22, 1, 0.36, 1] as const;

export type ChoiceLayout = "list" | "tiles" | "chips";

/** One answer. A radio-style ring for one choice, a rounded square for several. */
export function OptionButton({ label, hint, icon: Icon, layout, multi, on, index, reduce, onClick, className }: {
  label: string;
  hint?: string;
  icon?: LucideIcon;
  layout: ChoiceLayout;
  multi: boolean;
  on: boolean;
  index: number;
  reduce: boolean;
  onClick: () => void;
  className?: string;
}) {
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
            <span className="text-xl font-semibold tracking-tight tabular-nums">{label}</span>
            {mark}
          </span>
          {hint && <span className="text-sm text-muted-foreground">{hint}</span>}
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
            <span className={cn("block font-medium", layout === "chips" && "text-[15px]")}>{label}</span>
            {hint && <span className="mt-0.5 block text-xs text-muted-foreground">{hint}</span>}
          </span>
          {mark}
        </>
      )}
    </motion.button>
  );
}

/** A slow "breathing" orb: in for two seconds, out for two. */
export function BreathingOrb({ reduce }: { reduce: boolean }) {
  return (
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
  );
}

/** A tick that draws itself inside a teal circle. */
export function DoneTick({ reduce, className }: { reduce: boolean; className?: string }) {
  return (
    <motion.div
      aria-hidden
      className={cn(
        "grid size-24 place-items-center rounded-full bg-linear-to-br from-teal-400 to-primary text-primary-foreground shadow-[0_22px_50px_-16px_rgb(13_148_136/0.75)] [&>svg]:size-12",
        className,
      )}
      initial={reduce ? false : { scale: 0.4, opacity: 0 }}
      animate={{ scale: 1, opacity: 1 }}
      transition={{ type: "spring", stiffness: 380, damping: 18 }}
    >
      <svg viewBox="0 0 48 48" fill="none" stroke="currentColor" strokeWidth={4.5} strokeLinecap="round" strokeLinejoin="round">
        <motion.path d="M13 25l7.5 7.5L35 17" initial={reduce ? false : { pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 0.45, delay: 0.25, ease: EASE }} />
      </svg>
    </motion.div>
  );
}

/** A row of short choices in a grey pill, with a white pill that slides to the one picked. `layoutId` must be unique on the page. */
export function Segmented<T extends string>({ value, options, onChange, label, layoutId, compact, className }: {
  value: T | null;
  options: readonly { id: T; label: string; lang?: string }[];
  onChange: (id: T) => void;
  label: string;
  layoutId: string;
  compact?: boolean;
  className?: string;
}) {
  return (
    <div role="group" aria-label={label} className={cn("inline-flex rounded-full bg-muted p-1", className)}>
      {options.map((o) => (
        <button
          key={o.id}
          type="button"
          lang={o.lang}
          aria-pressed={value === o.id}
          onClick={() => onChange(o.id)}
          className={cn(
            "relative rounded-full text-sm font-medium transition-colors",
            compact ? "px-3.5 py-1.5" : "px-5 py-2",
            value === o.id ? "text-foreground" : "text-foreground/55 hover:text-foreground",
          )}
        >
          {value === o.id && <motion.span layoutId={layoutId} className="absolute inset-0 rounded-full bg-card shadow-card" transition={{ type: "spring", stiffness: 500, damping: 38 }} />}
          <span className="relative">{o.label}</span>
        </button>
      ))}
    </div>
  );
}

const LANGUAGES = [
  { id: "en", label: "English", lang: "en" },
  { id: "bn", label: "বাংলা", lang: "bn" },
] as const;

/** English / বাংলা. */
export function LanguagePicker({ lang, onChange, label, layoutId, className }: {
  lang: Lang;
  onChange: (lang: Lang) => void;
  label: string;
  layoutId: string;
  className?: string;
}) {
  return <Segmented value={lang} options={LANGUAGES} onChange={onChange} label={label} layoutId={layoutId} className={className} />;
}
