"use client";

import { usePathname } from "next/navigation";
import { motion } from "motion/react";
import { Flag, Stethoscope, PauseCircle } from "lucide-react";
import { LinkTabs, PageHeader, Pill, Notice } from "@/components/kit";
import { dayStatus, type DayStatus } from "@/lib/plan";
import { useDemo } from "@/lib/demo-store";
import { cn } from "@/lib/utils";

export const PLAN_TABS = [
  { href: "/dashboard/plan", label: "Today" },
  { href: "/dashboard/plan/progress", label: "Progress" },
  { href: "/dashboard/plan/activities", label: "Activities" },
  { href: "/dashboard/plan/checkup", label: "Day-30 check-up" },
];

export function PlanHeader({ subtitle }: { subtitle?: string }) {
  const pathname = usePathname();
  const { state } = useDemo();
  return (
    <>
      <PageHeader
        eyebrow="Doctor-guided 30-day breathing plan"
        title="My Breathing & Progress"
        subtitle={subtitle}
      >
        <Pill tone="outline">Nadia &amp; Dr. Farhana are fictional</Pill>
      </PageHeader>
      <LinkTabs tabs={PLAN_TABS} active={pathname} />
      {state.emergency && (
        <Notice tone="danger" icon={PauseCircle} className="mb-5">
          Urgent guidance comes first. Tasks, points and reviews are paused until you tell us you are safe.
        </Notice>
      )}
    </>
  );
}

// DESIGN.md #30: black and grey days; "uncomfortable" adds a small amber dot
const STATUS_STYLE: Record<DayStatus, string> = {
  usual: "bg-foreground text-background",
  uncomfortable: "bg-[#d3d6db] text-foreground",
  unknown: "border-2 border-dashed border-muted-foreground/50 bg-transparent text-muted-foreground",
};

const STATUS_LABEL: Record<DayStatus, string> = {
  usual: "Breathing as usual",
  uncomfortable: "Uncomfortable",
  unknown: "Unknown (no check-in)",
};

/** 30-day grid. Missed days are dashed "unknown" boxes and are never hidden. */
export function DayGrid({ checkpoints = [10, 20], doctorDay = 30, today }: { checkpoints?: number[]; doctorDay?: number; today?: number }) {
  return (
    <div className="flex flex-col gap-4">
      <div className="grid grid-cols-6 gap-2 sm:grid-cols-10">
        {Array.from({ length: 30 }, (_, i) => {
          const day = i + 1;
          const status = dayStatus(day);
          const cp = checkpoints.includes(day);
          const dr = day === doctorDay;
          return (
            <motion.div
              key={day}
              initial={{ opacity: 0, scale: 0.6 }}
              whileInView={{ opacity: 1, scale: 1 }}
              viewport={{ once: true }}
              transition={{ delay: i * 0.015, type: "spring", stiffness: 300, damping: 20 }}
              title={`Day ${day}: ${STATUS_LABEL[status]}`}
              className={cn(
                "relative flex aspect-square flex-col items-center justify-center rounded-xl text-xs font-semibold",
                STATUS_STYLE[status],
                today === day && "ring-3 ring-primary ring-offset-2 ring-offset-card",
              )}
            >
              {day}
              {status === "unknown" && <span className="text-[9px] font-medium">unknown</span>}
              {status === "uncomfortable" && <span aria-hidden className="absolute bottom-1.5 size-1.5 rounded-full bg-amber-500" />}
              {(cp || dr) && (
                <span className="absolute -top-2 -right-1.5 inline-flex items-center gap-0.5 rounded-full bg-primary px-1.5 py-0.5 text-[9px] font-bold text-primary-foreground">
                  {dr ? <Stethoscope className="size-2.5" /> : <Flag className="size-2.5" />}
                  {dr ? "Dr" : "CP"}
                </span>
              )}
            </motion.div>
          );
        })}
      </div>
      <div className="flex flex-wrap gap-x-5 gap-y-2 text-xs text-muted-foreground">
        {(Object.keys(STATUS_LABEL) as DayStatus[]).map((s) => (
          <span key={s} className="flex items-center gap-1.5">
            <span className={cn("relative grid size-3.5 place-items-center rounded", STATUS_STYLE[s])}>
              {s === "uncomfortable" && <span aria-hidden className="size-1 rounded-full bg-amber-500" />}
            </span>{" "}
            {STATUS_LABEL[s]}
          </span>
        ))}
        <span className="flex items-center gap-1.5"><Flag className="size-3.5 text-primary" /> CP = checkpoint</span>
        <span className="flex items-center gap-1.5"><Stethoscope className="size-3.5 text-primary" /> Dr = doctor review</span>
      </div>
    </div>
  );
}
