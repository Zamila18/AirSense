"use client";

// Premium dashboard kit (DESIGN.md #20): warm canvas, soft white cards, count-up numbers,
// smooth charts that draw in when they scroll into view, and spring-driven meters.
import { createContext, useContext, useEffect, useId, useRef, useState } from "react";
import { AnimatePresence, LayoutGroup, animate, motion, useInView } from "motion/react";
import { CheckCircle2 } from "lucide-react";
import { Area, CartesianGrid, ComposedChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { cn } from "@/lib/utils";

const EASE = [0.22, 1, 0.36, 1] as const;

/* ---------- Surfaces ---------- */

export function Panel({ className, children, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div className={cn("rounded-[1.4rem] bg-card p-5 text-card-foreground shadow-card sm:p-6", className)} {...props}>
      {children}
    </div>
  );
}

export function PanelTitle({ children, action, sub, className }: { children: React.ReactNode; action?: React.ReactNode; sub?: React.ReactNode; className?: string }) {
  return (
    <div className={cn("mb-4 flex items-start justify-between gap-3", className)}>
      <div className="min-w-0">
        <h2 className="text-[15px] font-medium tracking-tight">{children}</h2>
        {sub && <p className="mt-0.5 text-xs text-muted-foreground">{sub}</p>}
      </div>
      {action}
    </div>
  );
}

/** Coloured round icon badge, as on the stat cards. */
export function IconBadge({ icon: Icon, tone = "primary", className }: { icon: React.ComponentType<{ className?: string }>; tone?: Tone; className?: string }) {
  return (
    <span className={cn("grid size-8 shrink-0 place-items-center rounded-full", TONE_BG[tone], className)}>
      <Icon className="size-4" />
    </span>
  );
}

export type Tone = "primary" | "leaf" | "sky" | "violet" | "amber" | "rose";
const TONE_BG: Record<Tone, string> = {
  primary: "bg-primary/12 text-primary",
  leaf: "bg-leaf/12 text-leaf",
  sky: "bg-sky-500/12 text-sky-600 dark:text-sky-400",
  violet: "bg-violet-500/12 text-violet-600 dark:text-violet-400",
  amber: "bg-amber-500/14 text-amber-600 dark:text-amber-400",
  rose: "bg-rose-500/12 text-rose-600 dark:text-rose-400",
};
export const TONE_HEX: Record<Tone, string> = {
  primary: "var(--primary)",
  leaf: "var(--leaf)",
  sky: "#3b82f6",
  violet: "#8b5cf6",
  amber: "#f59e0b",
  rose: "#f43f5e",
};

/* ---------- Numbers ---------- */

/** Counts up from 0 the first time it scrolls into view, then eases to new values. */
export function CountUp({ value, decimals = 0, prefix = "", suffix = "", className }: {
  value: number;
  decimals?: number;
  prefix?: string;
  suffix?: string;
  className?: string;
}) {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true, margin: "-40px" });
  const from = useRef(0);
  useEffect(() => {
    if (!inView || !ref.current) return;
    const node = ref.current;
    const controls = animate(from.current, value, {
      duration: 1.1,
      ease: EASE,
      onUpdate: (v) => {
        node.textContent = `${prefix}${v.toLocaleString("en-US", { minimumFractionDigits: decimals, maximumFractionDigits: decimals })}${suffix}`;
      },
    });
    from.current = value;
    return () => controls.stop();
  }, [inView, value, decimals, prefix, suffix]);
  return (
    <span ref={ref} className={cn("tabular-nums", className)}>
      {prefix}0{suffix}
    </span>
  );
}

export function StatCard({ label, icon, tone = "primary", value, decimals, prefix, suffix, foot, footTone = "muted", className }: {
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  tone?: Tone;
  value: number;
  decimals?: number;
  prefix?: string;
  suffix?: string;
  foot?: React.ReactNode;
  footTone?: "muted" | "good" | "warn" | "bad";
  className?: string;
}) {
  return (
    <motion.div whileHover={{ y: -3 }} transition={{ type: "spring", stiffness: 400, damping: 30 }} className={cn("h-full", className)}>
      <Panel className="flex h-full flex-col gap-3 sm:p-5">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs text-muted-foreground">{label}</span>
          <IconBadge icon={icon} tone={tone} />
        </div>
        <div className="text-2xl leading-none font-normal tracking-tight whitespace-nowrap sm:text-[1.75rem]">
          <CountUp value={value} decimals={decimals} prefix={prefix} suffix={suffix} />
        </div>
        {foot && (
          <div
            className={cn(
              "text-xs",
              footTone === "muted" && "text-muted-foreground",
              footTone === "good" && "text-leaf",
              footTone === "warn" && "text-amber-600 dark:text-amber-400",
              footTone === "bad" && "text-rose-600 dark:text-rose-400",
            )}
          >
            {foot}
          </div>
        )}
      </Panel>
    </motion.div>
  );
}

/* ---------- Controls ---------- */

/** Pill switch with a sliding dark knob (Week / Month ...). */
export function PeriodSwitch<T extends string>({ options, value, onChange, label }: {
  options: { value: T; label: string }[];
  value: T;
  onChange: (v: T) => void;
  label: string;
}) {
  const id = useId();
  return (
    <div role="radiogroup" aria-label={label} className="inline-flex rounded-full bg-card p-1 shadow-card">
      {options.map((o) => {
        const active = o.value === value;
        return (
          <button
            key={o.value}
            type="button"
            role="radio"
            aria-checked={active}
            onClick={() => onChange(o.value)}
            className={cn("relative rounded-full px-3.5 py-1.5 text-xs font-medium whitespace-nowrap transition-colors", active ? "text-background" : "text-muted-foreground hover:text-foreground")}
          >
            {active && <motion.span layoutId={`period-${id}`} className="absolute inset-0 rounded-full bg-foreground" transition={{ type: "spring", stiffness: 420, damping: 34 }} />}
            <span className="relative">{o.label}</span>
          </button>
        );
      })}
    </div>
  );
}

/* ---------- Charts ---------- */

export type Series = {
  key: string;
  label: string;
  color: string;
  axis?: "left" | "right";
  /** Draw the shaded fill under the curve (default true). */
  fill?: boolean;
  format?: (v: number) => string;
};

/** Mounts children only once the box scrolls into view, so charts draw in where people see them. */
function InView({ className, children }: { className?: string; children: React.ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { once: true, margin: "-60px" });
  return (
    <div ref={ref} className={className}>
      {inView ? children : null}
    </div>
  );
}

function GlowDot(props: { cx?: number; cy?: number; fill?: string }) {
  const { cx, cy, fill } = props;
  if (cx == null || cy == null) return null;
  return (
    <g>
      <circle cx={cx} cy={cy} r={11} fill={fill} opacity={0.16} />
      <circle cx={cx} cy={cy} r={5.5} fill="var(--card)" stroke={fill} strokeWidth={2.5} />
    </g>
  );
}

type TipPayload = { dataKey?: string | number; value?: number | null; color?: string };

function DarkTooltip({ active, payload, label, series, labelFormat }: {
  active?: boolean;
  payload?: TipPayload[];
  label?: string | number;
  series: Series[];
  labelFormat?: (l: string | number) => string;
}) {
  if (!active || !payload?.length) return null;
  const rows = series
    .map((s) => ({ s, p: payload.find((p) => p.dataKey === s.key) }))
    .filter((r) => r.p);
  return (
    <motion.div
      initial={{ opacity: 0, y: 4, scale: 0.97 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ duration: 0.18, ease: EASE }}
      className="min-w-36 rounded-xl bg-neutral-900/95 px-3 py-2.5 text-[11px] text-white shadow-xl ring-1 ring-black/5 backdrop-blur dark:bg-neutral-700/95 dark:ring-white/15"
    >
      <div className="mb-1.5 text-white/60">{labelFormat && label != null ? labelFormat(label) : label}</div>
      {rows.map(({ s, p }) => (
        <div key={s.key} className="flex items-center justify-between gap-4 py-0.5">
          <span className="flex items-center gap-1.5 text-white/80">
            <span className="size-1.5 rounded-full" style={{ background: s.color }} />
            {s.label}
          </span>
          <span className="font-semibold tabular-nums">{p!.value == null ? "No reading" : s.format ? s.format(p!.value) : p!.value}</span>
        </div>
      ))}
    </motion.div>
  );
}

/**
 * Smooth area chart with a hatched fill under each curve, a dashed hover guide,
 * glowing hover dots and a dark tooltip. Supports a second (right) axis.
 */
export function SmoothAreaChart({ data, xKey, series, height = 280, leftDomain, rightDomain, labelFormat, className }: {
  data: Record<string, unknown>[];
  xKey: string;
  series: Series[];
  height?: number;
  leftDomain?: [number | "auto", number | "auto"];
  rightDomain?: [number | "auto", number | "auto"];
  labelFormat?: (l: string | number) => string;
  className?: string;
}) {
  const uid = useId().replace(/:/g, "");
  const hasRight = series.some((s) => s.axis === "right");
  return (
    <InView className={className}>
      <div className="h-60 sm:h-(--chart-h)" style={{ "--chart-h": `${height}px` } as React.CSSProperties}>
        <ResponsiveContainer width="100%" height="100%">
          <ComposedChart data={data} margin={{ top: 10, right: hasRight ? 0 : 8, left: -14, bottom: 0 }}>
            <defs>
              {series.map((s) => (
                <g key={s.key}>
                  <linearGradient id={`${uid}-g-${s.key}`} x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor={s.color} stopOpacity={0.22} />
                    <stop offset="100%" stopColor={s.color} stopOpacity={0} />
                  </linearGradient>
                  <pattern id={`${uid}-h-${s.key}`} width="6" height="5" patternUnits="userSpaceOnUse">
                    <rect width="6" height="1" fill={s.color} fillOpacity={0.28} />
                  </pattern>
                </g>
              ))}
            </defs>
            <CartesianGrid vertical={false} stroke="var(--border)" strokeDasharray="0" />
            <XAxis dataKey={xKey} tickLine={false} axisLine={false} tick={{ fontSize: 11, fill: "var(--muted-foreground)" }} tickMargin={10} minTickGap={16} />
            <YAxis yAxisId="left" domain={leftDomain} tickLine={false} axisLine={false} tick={{ fontSize: 11, fill: "var(--muted-foreground)" }} width={44} />
            {hasRight && <YAxis yAxisId="right" orientation="right" domain={rightDomain} tickLine={false} axisLine={false} tick={{ fontSize: 11, fill: "var(--muted-foreground)" }} width={44} />}
            <Tooltip
              cursor={{ stroke: "var(--muted-foreground)", strokeOpacity: 0.45, strokeDasharray: "3 4" }}
              content={(p) => <DarkTooltip active={p.active} payload={p.payload as unknown as TipPayload[] | undefined} label={p.label} series={series} labelFormat={labelFormat} />}
            />
            {series.filter((s) => s.fill !== false).map((s) => (
              <Area
                key={`${s.key}-glow`}
                yAxisId={s.axis ?? "left"}
                type="monotone"
                dataKey={s.key}
                stroke="none"
                fill={`url(#${uid}-g-${s.key})`}
                tooltipType="none"
                activeDot={false}
                isAnimationActive
                animationDuration={1500}
                animationEasing="ease-out"
              />
            ))}
            {series.map((s) => (
              <Area
                key={s.key}
                yAxisId={s.axis ?? "left"}
                type="monotone"
                dataKey={s.key}
                name={s.label}
                stroke={s.color}
                strokeWidth={2.25}
                fill={s.fill === false ? "none" : `url(#${uid}-h-${s.key})`}
                dot={false}
                activeDot={<GlowDot fill={s.color} />}
                isAnimationActive
                animationDuration={1500}
                animationEasing="ease-out"
              />
            ))}
          </ComposedChart>
        </ResponsiveContainer>
      </div>
    </InView>
  );
}

export function Legend({ items }: { items: { label: string; color: string; value?: React.ReactNode; note?: React.ReactNode }[] }) {
  return (
    <div className="flex flex-wrap gap-x-8 gap-y-3">
      {items.map((i) => (
        <div key={i.label} className="flex flex-col gap-0.5">
          <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
            <span className="size-2 rounded-full" style={{ background: i.color }} />
            {i.label}
          </span>
          {i.value != null && (
            <span className="flex items-center gap-2 text-xl tracking-tight">
              {i.value}
              {i.note}
            </span>
          )}
        </div>
      ))}
    </div>
  );
}

export function DeltaChip({ children, tone = "good" }: { children: React.ReactNode; tone?: "good" | "bad" | "muted" }) {
  return (
    <span
      className={cn(
        "rounded-full px-1.5 py-0.5 text-[10px] font-medium",
        tone === "good" && "bg-leaf/12 text-leaf",
        tone === "bad" && "bg-rose-500/12 text-rose-600 dark:text-rose-400",
        tone === "muted" && "bg-muted text-muted-foreground",
      )}
    >
      {children}
    </span>
  );
}

/** Labelled bar that slides to its value (like the utilisation rows). */
export function BarRow({ label, value, max = 100, color, display, lead, delay = 0 }: {
  label: React.ReactNode;
  value: number;
  max?: number;
  color: string;
  display?: React.ReactNode;
  lead?: React.ReactNode;
  delay?: number;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { once: true, margin: "-40px" });
  const pct = Math.max(0, Math.min(100, (value / max) * 100));
  return (
    <div ref={ref} className="flex items-center gap-3">
      {lead}
      <div className="flex min-w-0 flex-1 flex-col gap-1.5">
        <div className="flex items-center justify-between gap-2 text-xs">
          <span className="truncate">{label}</span>
          <span className="text-muted-foreground tabular-nums">{display ?? value}</span>
        </div>
        <div className="h-1.5 overflow-hidden rounded-full bg-muted">
          <motion.div
            className="h-full rounded-full"
            style={{ background: color }}
            initial={{ width: 0 }}
            animate={{ width: inView ? `${pct}%` : 0 }}
            transition={{ duration: 1.1, delay, ease: EASE }}
          />
        </div>
      </div>
    </div>
  );
}

/** Small column chart with one highlighted bar; bars grow from the bottom one after another. */
export function MiniBars({ data, highlight, color = "var(--primary)", height = 72, labels }: {
  data: number[];
  highlight?: number;
  color?: string;
  height?: number;
  labels?: string[];
}) {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { once: true, margin: "-40px" });
  const max = Math.max(...data, 1);
  return (
    <div ref={ref} className="flex flex-col gap-1.5">
      <div className="flex items-end gap-1.5" style={{ height }}>
        {data.map((v, i) => (
          <div key={i} className="relative flex h-full flex-1 items-end overflow-hidden rounded-md bg-muted">
            <motion.div
              className="w-full rounded-md"
              style={{ background: i === highlight ? color : `color-mix(in oklch, ${color} 35%, transparent)`, height: `${(v / max) * 100}%`, transformOrigin: "bottom" }}
              initial={{ scaleY: 0 }}
              animate={{ scaleY: inView ? 1 : 0 }}
              transition={{ duration: 0.8, delay: i * 0.05, ease: EASE }}
            />
          </div>
        ))}
      </div>
      {labels && (
        <div className="flex gap-1.5">
          {labels.map((l, i) => (
            <span key={i} className={cn("flex-1 text-center text-[10px]", i === highlight ? "font-medium text-foreground" : "text-muted-foreground")}>{l}</span>
          ))}
        </div>
      )}
    </div>
  );
}

/** Circular progress ring that fills on a spring. */
export function Ring({ value, max = 100, size = 120, stroke = 10, color = "var(--primary)", children }: {
  value: number;
  max?: number;
  size?: number;
  stroke?: number;
  color?: string;
  children?: React.ReactNode;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { once: true, margin: "-40px" });
  const r = (size - stroke) / 2;
  const pct = Math.max(0, Math.min(1, value / max));
  return (
    <div ref={ref} className="relative grid place-items-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--muted)" strokeWidth={stroke} />
        <motion.circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={color}
          strokeWidth={stroke}
          strokeLinecap="round"
          initial={{ pathLength: 0 }}
          animate={{ pathLength: inView ? pct : 0 }}
          transition={{ duration: 1.3, ease: EASE }}
        />
      </svg>
      <div className="absolute inset-0 grid place-items-center text-center">{children}</div>
    </div>
  );
}

/** Stacked share bar (e.g. accounts by role), segments slide in left to right. */
export function ShareBar({ parts }: { parts: { label: string; value: number; color: string }[] }) {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { once: true, margin: "-40px" });
  const total = parts.reduce((s, p) => s + p.value, 0) || 1;
  return (
    <div ref={ref} className="flex flex-col gap-3">
      <div className="flex h-2.5 gap-1 overflow-hidden rounded-full">
        {parts.map((p, i) => (
          <motion.div
            key={p.label}
            className="h-full rounded-full"
            style={{ background: p.color }}
            initial={{ width: 0 }}
            animate={{ width: inView ? `${(p.value / total) * 100}%` : 0 }}
            transition={{ duration: 1, delay: i * 0.12, ease: EASE }}
          />
        ))}
      </div>
      <div className="flex flex-wrap gap-x-5 gap-y-1.5">
        {parts.map((p) => (
          <span key={p.label} className="flex items-center gap-1.5 text-xs text-muted-foreground">
            <span className="size-2 rounded-full" style={{ background: p.color }} />
            {p.label} <span className="font-medium text-foreground tabular-nums">{p.value}</span>
          </span>
        ))}
      </div>
    </div>
  );
}

/* ---------- Board ---------- */

export type BoardColumn<T> = { id: string; label: string; dot: string; items: T[] };

/** Column board; cards glide between columns when their status changes. */
export function Board<T extends { id: string }>({ columns, render, className }: {
  columns: BoardColumn<T>[];
  render: (item: T, column: string) => React.ReactNode;
  className?: string;
}) {
  return (
    <LayoutGroup>
      <div className={cn("grid items-start gap-4", className)}>
        {columns.map((c) => (
          <div key={c.id} className="flex min-h-40 flex-col gap-3 rounded-[1.4rem] bg-card/60 p-3 shadow-card">
            <div className="flex items-center justify-between px-1.5 pt-1 text-xs font-medium">
              <span className="flex items-center gap-2">
                <span className="size-2 rounded-full" style={{ background: c.dot }} />
                {c.label}
              </span>
              <span className="grid min-w-5 place-items-center rounded-full bg-muted px-1.5 text-[10px] text-muted-foreground tabular-nums">{c.items.length}</span>
            </div>
            <AnimatePresence mode="popLayout" initial={false}>
              {c.items.map((item) => (
                <motion.div
                  key={item.id}
                  layout
                  layoutId={`board-${item.id}`}
                  initial={{ opacity: 0, scale: 0.96 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.96 }}
                  transition={{ type: "spring", stiffness: 380, damping: 34 }}
                >
                  {render(item, c.id)}
                </motion.div>
              ))}
            </AnimatePresence>
            {c.items.length === 0 && <div className="grid flex-1 place-items-center rounded-2xl border border-dashed p-4 text-center text-xs text-muted-foreground">Nothing here</div>}
          </div>
        ))}
      </div>
    </LayoutGroup>
  );
}

export function BoardCard({ className, children }: { className?: string; children: React.ReactNode }) {
  return <div className={cn("rounded-2xl bg-card p-3.5 shadow-card transition-shadow hover:shadow-card-hover", className)}>{children}</div>;
}

export function Initials({ name, tone = "primary", size = "md" }: { name: string; tone?: Tone; size?: "sm" | "md" }) {
  const letters = name
    .replace(/^Dr\.?\s+/, "")
    .split(/\s+/)
    .map((p) => p[0])
    .slice(0, 2)
    .join("");
  return <span className={cn("grid shrink-0 place-items-center rounded-full font-medium", size === "md" ? "size-9 text-xs" : "size-7 text-[10px]", TONE_BG[tone])}>{letters}</span>;
}

/* ---------- Tips (scripted, not AI) ---------- */

export function TipsCard({ title = "Sample insights", tips, action }: { title?: string; tips: React.ReactNode[]; action?: React.ReactNode }) {
  return (
    <Panel className="bg-linear-to-br from-secondary/70 via-card to-card">
      <PanelTitle sub="Written from the sample data on this page. Not AI.">{title}</PanelTitle>
      <ol className="flex flex-col gap-2">
        {tips.map((t, i) => (
          <motion.li
            key={i}
            initial={{ opacity: 0, x: -8 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.15 + i * 0.08, duration: 0.4, ease: EASE }}
            className="flex gap-3 rounded-xl bg-card/80 p-3 text-xs leading-relaxed shadow-card"
          >
            <span className="font-medium text-primary tabular-nums">0{i + 1}</span>
            <span>{t}</span>
          </motion.li>
        ))}
      </ol>
      {action && <div className="mt-4">{action}</div>}
    </Panel>
  );
}

/* ---------- Toast ---------- */

const ToastContext = createContext<(msg: string, detail?: string) => void>(() => {});

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toast, setToast] = useState<{ id: number; msg: string; detail?: string } | null>(null);
  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 3200);
    return () => clearTimeout(t);
  }, [toast]);
  return (
    <ToastContext.Provider value={(msg, detail) => setToast({ id: Date.now(), msg, detail })}>
      {children}
      <div aria-live="polite" className="pointer-events-none fixed inset-x-0 bottom-6 z- flex justify-center px-4">
        <AnimatePresence>
          {toast && (
            <motion.div
              key={toast.id}
              initial={{ opacity: 0, y: 24, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 16, scale: 0.98 }}
              transition={{ type: "spring", stiffness: 420, damping: 32 }}
              className="flex items-center gap-3 rounded-2xl bg-neutral-900 px-4 py-3 text-sm text-white shadow-2xl dark:bg-neutral-800"
            >
              <CheckCircle2 className="size-5 text-emerald-400" />
              <span className="font-medium">{toast.msg}</span>
              {toast.detail && <span className="text-white/60">{toast.detail}</span>}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  return useContext(ToastContext);
}
