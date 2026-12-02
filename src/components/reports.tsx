"use client";

import { motion } from "motion/react";
import { Check } from "lucide-react";
import { cn } from "@/lib/utils";
import reports from "@/data/reports.json";

/** Status timeline: steps up to `step` are done; the rest are pending. */
export function ReportTimeline({ step, events }: { step: number; events?: { label: string; date: string }[] }) {
  return (
    <ol className="flex flex-col">
      {reports.statusSteps.map((label, i) => {
        const done = i <= step;
        const ev = events?.[i];
        return (
          <motion.li
            key={label}
            initial={{ opacity: 0, x: -8 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: i * 0.08 }}
            className="relative flex gap-3 pb-5 last:pb-0"
          >
            {i < reports.statusSteps.length - 1 && (
              <span className={cn("absolute top-7 left-[13px] h-[calc(100%-24px)] w-0.5", i < step ? "bg-primary" : "bg-border")} />
            )}
            <span
              className={cn(
                "relative z-10 grid size-7 shrink-0 place-items-center rounded-full border-2 text-xs font-bold",
                done ? "border-primary bg-primary text-primary-foreground" : "border-border bg-card text-muted-foreground",
                i === step && "ring-4 ring-primary/20",
              )}
            >
              {done ? <Check className="size-3.5" /> : i + 1}
            </span>
            <div className="pt-0.5">
              <div className={cn("text-sm font-medium", !done && "text-muted-foreground")}>{ev?.label ?? label}</div>
              {ev && <div className="text-xs text-muted-foreground">{ev.date}</div>}
            </div>
          </motion.li>
        );
      })}
    </ol>
  );
}

/** Drawn placeholder for a before/after photo. Not a real photo. */
export function SitePhotoMock({ after, label }: { after?: boolean; label: string }) {
  return (
    <div className={cn("relative aspect-[4/3] overflow-hidden rounded-xl", after ? "bg-linear-to-b from-sky-300 to-sky-100 dark:from-sky-800 dark:to-sky-950" : "bg-linear-to-b from-stone-400 to-amber-200 dark:from-stone-700 dark:to-amber-900")}>
      <svg viewBox="0 0 120 90" className="absolute inset-0 size-full" aria-hidden>
        <rect x="14" y="34" width="36" height="40" className={after ? "fill-slate-500" : "fill-stone-600"} />
        <rect x="58" y="22" width="30" height="52" className={after ? "fill-slate-400" : "fill-stone-500"} />
        {after ? (
          <rect x="54" y="18" width="38" height="58" className="fill-emerald-700/40 stroke-emerald-800" strokeDasharray="3 2" />
        ) : (
          <>
            <circle cx="40" cy="30" r="14" className="fill-stone-300/70" />
            <circle cx="62" cy="20" r="12" className="fill-stone-300/60" />
            <circle cx="82" cy="28" r="16" className="fill-stone-200/60" />
          </>
        )}
        <rect x="0" y="74" width="120" height="16" className="fill-stone-700/60" />
      </svg>
      <span className="absolute bottom-2 left-2 rounded-full bg-black/55 px-2 py-0.5 text-[10px] font-medium text-white">{label}</span>
    </div>
  );
}
