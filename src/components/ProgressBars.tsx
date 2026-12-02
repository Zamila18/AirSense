"use client";

// DESIGN.md #14: the two bars must look clearly different.
// Doctor's tasks = teal + stethoscope. Personal activities = leaf green + leaf.
// Both measure tasks done, never health.
import { motion } from "motion/react";
import { Stethoscope, Leaf, Gift } from "lucide-react";
import { cn } from "@/lib/utils";
import { percent } from "@/lib/plan";

function Track({ value, color, className }: { value: number; color: string; className?: string }) {
  return (
    <div className={cn("h-3 w-full overflow-hidden rounded-full bg-muted", className)}>
      <motion.div
        className={cn("h-full rounded-full", color)}
        initial={{ width: 0 }}
        whileInView={{ width: `${Math.min(100, value)}%` }}
        viewport={{ once: true }}
        transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
      />
    </div>
  );
}

export function TaskProgressBar({ label, done, total, detail, className }: {
  label: string;
  done: number;
  total: number;
  detail?: string;
  className?: string;
}) {
  const p = percent(done, total);
  return (
    <div className={cn("flex flex-col gap-2", className)}>
      <div className="flex items-center justify-between gap-3 text-sm">
        <span className="flex items-center gap-2 font-medium">
          <span className="grid size-7 place-items-center rounded-lg bg-primary/15 text-primary">
            <Stethoscope className="size-4" aria-hidden />
          </span>
          {label}
        </span>
        <span className="font-semibold tabular-nums text-primary">{p}%</span>
      </div>
      <Track value={p} color="bg-primary" />
      <span className="text-xs text-muted-foreground">
        {detail ?? `${done} of ${total} completed · ${p}%`}
      </span>
    </div>
  );
}

export function ActivityProgressBar({ label, done, total, className }: {
  label: string;
  done: number;
  total: number;
  className?: string;
}) {
  const p = percent(done, total);
  return (
    <div className={cn("flex flex-col gap-2", className)}>
      <div className="flex items-center justify-between gap-3 text-sm">
        <span className="flex items-center gap-2 font-medium">
          <span className="grid size-7 place-items-center rounded-lg bg-leaf/15 text-leaf">
            <Leaf className="size-4" aria-hidden />
          </span>
          {label}
        </span>
        <span className="font-semibold tabular-nums text-leaf">{p}%</span>
      </div>
      {/* One segment per activity, in leaf green */}
      <div className="flex gap-1.5">
        {Array.from({ length: total }, (_, i) => (
          <Track key={i} value={i < done ? 100 : 0} color="bg-leaf" className="h-3 flex-1" />
        ))}
      </div>
      <span className="text-xs text-muted-foreground">
        {label} · {done} of {total} activities completed
      </span>
    </div>
  );
}

export function PointsBar({ earned, needed, paused }: { earned: number; needed: number; paused?: boolean }) {
  const remaining = Math.max(0, needed - earned);
  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center justify-between gap-3 text-sm">
        <span className="flex items-center gap-2 font-medium">
          <span className="grid size-7 place-items-center rounded-lg bg-leaf/15 text-leaf">
            <Gift className="size-4" aria-hidden />
          </span>
          Green points
        </span>
        <span className="font-semibold tabular-nums">
          {earned} / {needed}
        </span>
      </div>
      <Track value={percent(earned, needed)} color={paused ? "bg-muted-foreground" : "bg-leaf"} />
      <span className="text-xs text-muted-foreground">
        {paused
          ? "Points are paused while urgent guidance is shown."
          : remaining === 0
            ? `${earned} / ${needed} – next consultation free · 0 points remaining`
            : `${remaining} points remaining before your free follow-up`}
      </span>
    </div>
  );
}
