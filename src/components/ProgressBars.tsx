"use client";

// DESIGN.md #14: the two bars must look clearly different.
// Doctor's tasks = black bar + stethoscope. Personal activities = grey segments + leaf.
// Both measure tasks done, never health. The count sits beside the %, so no caption repeats it.
import { motion } from "motion/react";
import { Stethoscope, Leaf, Gift } from "lucide-react";
import { cn } from "@/lib/utils";
import { percent } from "@/lib/plan";
import { useL, useNum } from "@/lib/i18n";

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
  const l = useL();
  const n = useNum();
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
        <span className="flex items-baseline gap-2 tabular-nums">
          <span className="text-xs text-muted-foreground">{l(`${done} of ${total}`, `${n(total)}টার ${n(done)}টা`)}</span>
          <span className="font-semibold text-primary">{n(p)}%</span>
        </span>
      </div>
      <Track value={p} color="bg-primary" />
      {detail && <span className="text-xs text-muted-foreground">{detail}</span>}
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
          <span className="grid size-7 place-items-center rounded-lg bg-muted text-foreground">
            <Leaf className="size-4" aria-hidden />
          </span>
          {label}
        </span>
        <span className="flex items-baseline gap-2 tabular-nums">
          <span className="text-xs text-muted-foreground">{done} of {total}</span>
          <span className="font-semibold text-foreground">{p}%</span>
        </span>
      </div>
      {/* One segment per activity, in grey (DESIGN.md #14, #30) */}
      <div className="flex gap-1.5">
        {Array.from({ length: total }, (_, i) => (
          <Track key={i} value={i < done ? 100 : 0} color="bg-muted-foreground" className="h-3 flex-1" />
        ))}
      </div>
    </div>
  );
}

export function PointsBar({ earned, needed, paused }: { earned: number; needed: number; paused?: boolean }) {
  const l = useL();
  const n = useNum();
  const remaining = Math.max(0, needed - earned);
  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center justify-between gap-3 text-sm">
        <span className="flex items-center gap-2 font-medium">
          <span className="grid size-7 place-items-center rounded-lg bg-muted text-foreground">
            <Gift className="size-4" aria-hidden />
          </span>
          {l("Green points", "গ্রিন পয়েন্ট")}
        </span>
        <span className="font-semibold tabular-nums">
          {n(earned)} / {n(needed)}
        </span>
      </div>
      <Track value={percent(earned, needed)} color={paused ? "bg-muted-foreground/35" : "bg-muted-foreground"} />
      <span className="text-xs text-muted-foreground">
        {paused
          ? l("Points are paused while urgent guidance is shown.", "জরুরি পরামর্শ দেখানোর সময় পয়েন্ট জমা বন্ধ থাকে।")
          : remaining === 0
            ? l("Your next follow-up is free.", "আপনার পরের ফলো-আপ ফ্রি।")
            : l(`${remaining} more points to a free follow-up`, `ফ্রি ফলো-আপের জন্য আর ${n(remaining)} পয়েন্ট`)}
      </span>
    </div>
  );
}
