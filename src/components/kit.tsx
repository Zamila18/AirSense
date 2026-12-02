"use client";

// Shared building blocks. DESIGN.md #1 calm medical, #7 rounded + soft shadow +
// spacious, #11 rich animation (staggered entrances).
import Link from "next/link";
import { motion, type HTMLMotionProps } from "motion/react";
import { SampleDataBadge } from "@/components/SampleDataBadge";
import { cn } from "@/lib/utils";

export function Card({ className, children, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div className={cn("rounded-[1.4rem] bg-card p-5 text-card-foreground shadow-card sm:p-6", className)} {...props}>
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
        <h1 className="text-2xl font-normal tracking-tight sm:text-[1.75rem]">{title}</h1>
        {(eyebrow || subtitle) && (
          <p className="mt-1 max-w-2xl text-sm text-muted-foreground">
            {eyebrow}
            {eyebrow && subtitle && " · "}
            {subtitle}
          </p>
        )}
      </div>
      <div className="flex flex-wrap items-center gap-2">
        {children}
        <SampleDataBadge />
      </div>
    </div>
  );
}

const PILL_TONES = {
  default: "bg-muted text-foreground",
  primary: "bg-secondary text-secondary-foreground",
  leaf: "bg-leaf/15 text-leaf",
  warn: "bg-amber-500/15 text-amber-700 dark:text-amber-300",
  danger: "bg-red-500/15 text-red-700 dark:text-red-300",
  outline: "border border-dashed border-muted-foreground/40 text-muted-foreground",
} as const;

export function Pill({ tone = "default", className, children }: {
  tone?: keyof typeof PILL_TONES;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <span className={cn("inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium", PILL_TONES[tone], className)}>
      {children}
    </span>
  );
}

/** "Fictional" / "Demo doctor" labels required on every person. */
export function FictionalTag({ label = "Fictional" }: { label?: string }) {
  return <Pill tone="outline">{label}</Pill>;
}

const BTN = {
  primary: "bg-primary text-primary-foreground hover:bg-primary/90",
  secondary: "bg-secondary text-secondary-foreground hover:bg-accent",
  outline: "border bg-card hover:bg-muted",
  ghost: "hover:bg-muted",
  danger: "bg-red-600 text-white hover:bg-red-700",
  leaf: "bg-leaf text-white hover:bg-leaf/90",
} as const;

export type BtnVariant = keyof typeof BTN;

export function btnClass(variant: BtnVariant = "primary", size: "md" | "sm" | "lg" = "md") {
  return cn(
    "inline-flex items-center justify-center gap-2 rounded-xl font-medium transition-colors disabled:pointer-events-none disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring [&_svg]:size-4 [&_svg]:shrink-0",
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
              ? "border-primary bg-primary text-primary-foreground"
              : "bg-card text-muted-foreground hover:border-primary/50 hover:text-foreground",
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
    info: "bg-secondary text-secondary-foreground",
    warn: "bg-amber-500/10 text-amber-800 dark:text-amber-200",
    danger: "bg-red-500/10 text-red-800 dark:text-red-200",
    leaf: "bg-leaf/10 text-foreground",
  };
  return (
    <div className={cn("flex items-start gap-3 rounded-xl p-3.5 text-sm", tones[tone], className)}>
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
  "w-full rounded-xl border bg-background px-3.5 py-2.5 text-sm outline-none transition-colors focus:border-primary focus:ring-3 focus:ring-ring/30";
