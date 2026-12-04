"use client";

// Shared building blocks. DESIGN.md #1 calm medical, #7 rounded (cards 1.5rem) + soft
// shadow + spacious, #11 rich animation (staggered entrances), #22 bevel.health style.
import { useEffect, useId, useRef, useState, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { AnimatePresence, motion, type HTMLMotionProps } from "motion/react";
import { MoreHorizontal, X } from "lucide-react";
import { cn } from "@/lib/utils";

export function Card({ className, children, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div className={cn("rounded-[1.5rem] bg-card p-5 text-card-foreground shadow-card sm:p-6", className)} {...props}>
      {children}
    </div>
  );
}

export function CardTitle({ icon: Icon, children, action, className }: {
  icon?: React.ComponentType<{ className?: string }>;
  children: React.ReactNode;
  action?: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("mb-4 flex items-center justify-between gap-3", className)}>
      <h2 className="flex items-center gap-2.5 text-[15px] font-medium tracking-tight">
        {Icon && (
          <span className="grid size-8 shrink-0 place-items-center rounded-full bg-primary/12 text-primary">
            <Icon className="size-4" />
          </span>
        )}
        {children}
      </h2>
      {action}
    </div>
  );
}

export function PageHeader({ title, subtitle, children, eyebrow }: {
  title: React.ReactNode;
  subtitle?: React.ReactNode;
  eyebrow?: React.ReactNode;
  children?: React.ReactNode;
}) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
      <div className="min-w-0">
        <h1 className="text-subtitle">{title}</h1>
        {(eyebrow || subtitle) && (
          <p className="mt-2 max-w-2xl text-[15px] text-muted-foreground">
            {eyebrow}
            {eyebrow && subtitle && " · "}
            {subtitle}
          </p>
        )}
      </div>
      {children && <div className="flex flex-wrap items-center gap-2">{children}</div>}
    </div>
  );
}

/** A hairline edge for light fills (owner, 4 Dec 2026, DESIGN.md #31) */
export const HAIRLINE = "ring-1 ring-inset ring-foreground/[0.07]";

// DESIGN.md #30: pills are grey; good, warning and danger show only as a small coloured dot.
// #31: every filled pill has a hairline edge.
const PILL_TONES = {
  default: "bg-muted text-foreground",
  primary: "bg-muted text-foreground",
  leaf: "bg-muted text-foreground",
  warn: "bg-muted text-foreground",
  danger: "bg-muted text-foreground",
  outline: "border border-dashed border-muted-foreground/40 text-muted-foreground",
} as const;
const PILL_DOT: Partial<Record<keyof typeof PILL_TONES, string>> = { leaf: "bg-leaf", warn: "bg-amber-500", danger: "bg-red-600" };

export function Pill({ tone = "default", className, children }: {
  tone?: keyof typeof PILL_TONES;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <span className={cn("inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium", PILL_TONES[tone], tone !== "outline" && HAIRLINE, PILL_DOT[tone] && "gap-1.5", className)}>
      {PILL_DOT[tone] && <span aria-hidden className={cn("size-1.5 shrink-0 rounded-full", PILL_DOT[tone])} />}
      {children}
    </span>
  );
}

const BTN = {
  primary: "bg-ink text-ink-foreground hover:bg-black",
  secondary: "bg-secondary text-secondary-foreground hover:bg-accent",
  outline: "border border-foreground/20 bg-transparent hover:border-black hover:bg-black hover:text-[#ebf0f8]",
  ghost: "hover:bg-muted",
  danger: "bg-red-600 text-white hover:bg-red-700",
  leaf: "bg-ink text-ink-foreground hover:bg-black",
} as const;

export type BtnVariant = keyof typeof BTN;

export function btnClass(variant: BtnVariant = "primary", size: "md" | "sm" | "lg" = "md") {
  return cn(
    "inline-flex items-center justify-center gap-2 rounded-full font-medium transition-colors disabled:pointer-events-none disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring [&_svg]:size-4 [&_svg]:shrink-0",
    size === "sm" && "h-9 px-3 text-sm",
    size === "md" && "h-11 px-4 text-sm",
    size === "lg" && "h-14 px-6 text-base",
    BTN[variant],
  );
}

export function Btn({ variant, size, className, ...props }: React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: BtnVariant;
  size?: "md" | "sm" | "lg";
}) {
  return <button type="button" className={cn(btnClass(variant, size), className)} {...props} />;
}

export function BtnLink({ variant, size, className, ...props }: React.ComponentProps<typeof Link> & {
  variant?: BtnVariant;
  size?: "md" | "sm" | "lg";
}) {
  return <Link className={cn(btnClass(variant, size), className)} {...props} />;
}

/** Segmented choice control (toggles, profile switcher). */
export function Segmented<T extends string>({ options, value, onChange, label, className }: {
  options: { value: T; label: React.ReactNode }[];
  value: T;
  onChange: (v: T) => void;
  label: string;
  className?: string;
}) {
  return (
    <div role="radiogroup" aria-label={label} className={cn("flex flex-wrap gap-2", className)}>
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          role="radio"
          aria-checked={value === o.value}
          onClick={() => onChange(o.value)}
          className={cn(
            "rounded-full border px-3.5 py-1.5 text-sm font-medium transition-colors",
            value === o.value
              ? "border-ink bg-ink text-ink-foreground"
              : "bg-card text-muted-foreground hover:border-foreground/40 hover:text-foreground",
          )}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

export function Chip({ active, onClick, children }: { active: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={cn(
        "rounded-full border px-3 py-1.5 text-sm transition-colors",
        active ? "border-primary bg-secondary text-secondary-foreground" : "bg-card text-muted-foreground hover:text-foreground",
      )}
    >
      {children}
    </button>
  );
}

export function Notice({ tone = "info", icon: Icon, children, className }: {
  tone?: "info" | "warn" | "danger" | "leaf";
  icon?: React.ComponentType<{ className?: string }>;
  children: React.ReactNode;
  className?: string;
}) {
  const tones = {
    // DESIGN.md #30: neutral, except warnings and danger, which keep a very soft tint
    info: "bg-muted text-foreground",
    warn: "bg-amber-50 text-foreground [&>svg]:text-amber-600",
    danger: "bg-red-50 text-foreground [&>svg]:text-red-600",
    leaf: "bg-muted text-foreground",
  };
  return (
    <div className={cn("flex items-start gap-3 rounded-xl p-3.5 text-sm", tones[tone], HAIRLINE, className)}>
      {Icon && <Icon className="mt-0.5 size-4 shrink-0" />}
      <div>{children}</div>
    </div>
  );
}

export function Stagger({ className, children, ...props }: HTMLMotionProps<"div">) {
  return (
    <motion.div
      className={className}
      initial="hidden"
      animate="show"
      variants={{ hidden: {}, show: { transition: { staggerChildren: 0.06 } } }}
      {...props}
    >
      {children}
    </motion.div>
  );
}

export function StaggerItem({ className, children, ...props }: HTMLMotionProps<"div">) {
  return (
    <motion.div
      className={className}
      variants={{
        hidden: { opacity: 0, y: 16 },
        show: { opacity: 1, y: 0, transition: { duration: 0.4, ease: [0.22, 1, 0.36, 1] } },
      }}
      {...props}
    >
      {children}
    </motion.div>
  );
}

/** Link tabs used for the four My Breathing & Progress tabs. */
export function LinkTabs({ tabs, active }: { tabs: { href: string; label: string }[]; active: string }) {
  return (
    <div className="mb-6 flex gap-1 overflow-x-auto rounded-2xl bg-muted p-1">
      {tabs.map((t) => (
        <Link
          key={t.href}
          href={t.href}
          aria-current={active === t.href ? "page" : undefined}
          className={cn(
            "relative shrink-0 rounded-xl px-4 py-2 text-sm font-medium transition-colors",
            active === t.href ? "text-foreground" : "text-muted-foreground hover:text-foreground",
          )}
        >
          {active === t.href && (
            <motion.span layoutId="plan-tab" className="absolute inset-0 rounded-xl bg-card shadow-soft" transition={{ type: "spring", stiffness: 400, damping: 34 }} />
          )}
          <span className="relative">{t.label}</span>
        </Link>
      ))}
    </div>
  );
}

export function Field({ label, children, hint }: { label: string; children: React.ReactNode; hint?: string }) {
  return (
    <label className="flex flex-col gap-1.5 text-sm">
      <span className="font-medium">{label}</span>
      {children}
      {hint && <span className="text-xs text-muted-foreground">{hint}</span>}
    </label>
  );
}

export const inputClass =
  "w-full rounded-[0.5rem] border bg-background px-3.5 py-3 text-sm outline-none transition-colors focus:border-primary focus:ring-3 focus:ring-ring/30";

export interface MenuItem {
  label: string;
  icon?: React.ComponentType<{ className?: string }>;
  onSelect: () => void;
  disabled?: boolean;
  /** Destructive actions (delete, cancel) */
  danger?: boolean;
}

/**
 * A small pop-up menu: the "⋯" on a task row or a post, or a labelled "Manage" button. Closes on a
 * pick, an outside click or Escape. No library (rules: no new packages).
 */
export function Menu({ label, items, trigger, triggerClassName, align = "right", className }: {
  /** Accessible name of the button */
  label: string;
  items: MenuItem[];
  /** Button content; a "⋯" icon by default */
  trigger?: React.ReactNode;
  triggerClassName?: string;
  align?: "left" | "right";
  className?: string;
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const away = (e: MouseEvent) => {
      if (!ref.current?.contains(e.target as Node)) setOpen(false);
    };
    const esc = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", away);
    document.addEventListener("keydown", esc);
    return () => {
      document.removeEventListener("mousedown", away);
      document.removeEventListener("keydown", esc);
    };
  }, [open]);
  return (
    <div ref={ref} className={cn("relative", className)}>
      <button
        type="button"
        aria-label={trigger ? undefined : label}
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
        className={triggerClassName ?? "grid size-9 place-items-center rounded-full text-muted-foreground transition-colors hover:bg-muted hover:text-foreground aria-expanded:bg-muted aria-expanded:text-foreground"}
      >
        {trigger ?? <MoreHorizontal className="size-4.5" />}
      </button>
      <AnimatePresence>
        {open && (
          <motion.div
            role="menu"
            aria-label={label}
            initial={{ opacity: 0, y: -4, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -4, scale: 0.97 }}
            transition={{ duration: 0.14 }}
            className={cn("absolute top-full z-30 mt-2 flex min-w-48 flex-col rounded-2xl bg-card p-1.5 shadow-card-hover", HAIRLINE, align === "right" ? "right-0 origin-top-right" : "left-0 origin-top-left")}
          >
            {items.map(({ label: text, icon: Icon, onSelect, disabled, danger }) => (
              <button
                key={text}
                type="button"
                role="menuitem"
                disabled={disabled}
                onClick={() => {
                  setOpen(false);
                  onSelect();
                }}
                className={cn("flex items-center gap-2.5 rounded-xl px-3 py-2 text-left text-sm font-medium transition-colors hover:bg-muted disabled:pointer-events-none disabled:opacity-45", danger && "text-red-600")}
              >
                {Icon && <Icon className="size-4 shrink-0" />}
                {text}
              </button>
            ))}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

/* ---------- Dialog ---------- */

const noSubscribe = () => () => {};

/**
 * A popup over the page (owner, 4 Dec 2026: "can these things come as a pop up screen when I click
 * the button?"). Rendered into <body> so animated cards can't clip it; a bottom sheet on phones and
 * a centred card from `sm` up. Closes on Escape, the × button or a click outside; locks page scroll.
 */
export function Dialog({ open, onClose, title, sub, aside, children, footer, closeLabel = "Close", className }: {
  open: boolean;
  onClose: () => void;
  title: React.ReactNode;
  sub?: React.ReactNode;
  /** Beside the title, before the × (a live number, a chip) */
  aside?: React.ReactNode;
  children: React.ReactNode;
  footer?: React.ReactNode;
  closeLabel?: string;
  className?: string;
}) {
  const titleId = useId();
  const panel = useRef<HTMLDivElement>(null);
  const close = useRef(onClose);
  const mounted = useSyncExternalStore(noSubscribe, () => true, () => false);
  useEffect(() => {
    close.current = onClose;
  });
  useEffect(() => {
    if (!open) return;
    const before = document.activeElement as HTMLElement | null;
    const esc = (e: KeyboardEvent) => e.key === "Escape" && close.current();
    document.addEventListener("keydown", esc);
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    panel.current?.focus();
    return () => {
      document.removeEventListener("keydown", esc);
      document.body.style.overflow = overflow;
      before?.focus?.();
    };
  }, [open]);
  if (!mounted) return null;
  return createPortal(
    <AnimatePresence>
      {open && (
        <motion.div
          key="dialog"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-1300 flex items-end justify-center bg-black/40 sm:items-center sm:p-4"
          onMouseDown={(e) => e.target === e.currentTarget && close.current()}
        >
          <motion.div
            ref={panel}
            tabIndex={-1}
            role="dialog"
            aria-modal="true"
            aria-labelledby={titleId}
            initial={{ y: 48, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 48, opacity: 0 }}
            transition={{ type: "spring", stiffness: 340, damping: 32 }}
            className={cn("flex max-h-[92dvh] w-full flex-col rounded-t-[1.75rem] bg-card text-card-foreground shadow-card-hover outline-none sm:max-w-lg sm:rounded-[1.75rem]", className)}
          >
            <div className="flex items-start gap-3 p-5 pb-2 sm:p-6 sm:pb-2">
              <div className="min-w-0 flex-1">
                <h2 id={titleId} className="text-lg font-semibold tracking-tight">{title}</h2>
                {sub && <p className="mt-1 text-sm text-muted-foreground">{sub}</p>}
              </div>
              {aside}
              <button type="button" onClick={() => close.current()} aria-label={closeLabel} className="grid size-9 shrink-0 place-items-center rounded-full outline-none hover:bg-muted focus-visible:ring-2 focus-visible:ring-foreground">
                <X className="size-4.5" />
              </button>
            </div>
            {/* pt-1: the scroll box clips at its edge, so a first item's outline or focus ring needs room */}
            <div className="min-h-0 flex-1 overflow-y-auto px-5 pt-1 pb-5 sm:px-6 sm:pb-6">{children}</div>
            {footer && <div className="flex flex-wrap justify-end gap-2 border-t border-foreground/8 px-5 py-4 sm:px-6">{footer}</div>}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body,
  );
}
