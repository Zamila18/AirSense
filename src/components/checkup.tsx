"use client";

import { ArrowRight } from "lucide-react";
import { DangerMeter } from "@/components/DangerMeter";
import { computeEffectiveAqi } from "@/lib/risk";
import { aqiHex } from "@/lib/levels";
import { dailyEntries } from "@/lib/plan";
import { cn } from "@/lib/utils";
import carePlan from "@/data/care-plan.json";
import patients from "@/data/patients.json";

const { nadia } = patients;
export const CHECKUP_AQI = 140;

export function DayZeroVsThirty({ factor }: { factor: number | null }) {
  const rows = [
    { label: "Asthma Control Test", a: String(nadia.dayZero.asthmaControlTest), b: String(nadia.dayThirty.asthmaControlTest) },
    {
      label: "Morning peak flow",
      a: `${nadia.dayZero.morningPeakFlow} L/min (${nadia.dayZero.morningPeakFlowPercent}%)`,
      b: `${nadia.dayThirty.morningPeakFlow} L/min (${nadia.dayThirty.morningPeakFlowPercent}%)`,
    },
    { label: "Breathing", a: nadia.dayZero.breathing, b: "Comfortable on 5 of 6 check-in days in the last week" },
    { label: "Health factor", a: nadia.healthFactor.start.toFixed(2), b: factor === null ? "Waiting for approval" : `${factor.toFixed(2)} (approved)` },
  ];
  return (
    <div className="overflow-hidden rounded-2xl border">
      <div className="grid grid-cols-[1.1fr_1fr_auto_1fr] items-center gap-3 bg-muted px-4 py-3 text-xs font-semibold text-muted-foreground uppercase">
        <span />
        <span>Day 0 · starting record</span>
        <span />
        <span>Day 30 · new report</span>
      </div>
      {rows.map((r) => (
        <div key={r.label} className="grid grid-cols-[1.1fr_1fr_auto_1fr] items-center gap-3 border-t px-4 py-3 text-sm">
          <span className="font-medium">{r.label}</span>
          <span className="text-muted-foreground">{r.a}</span>
          <ArrowRight className="size-4 text-muted-foreground" />
          <span className="font-semibold">{r.b}</span>
        </div>
      ))}
      <div className="border-t px-4 py-2 text-xs text-muted-foreground">Entered by Dr. Farhana Islam (fictional). Peak-flow personal best: {nadia.peakFlowPersonalBest} L/min.</div>
    </div>
  );
}

export function WeeklyTable() {
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[520px] text-sm">
        <thead>
          <tr className="text-left text-xs text-muted-foreground uppercase">
            <th className="py-2 pr-3 font-semibold">Days</th>
            <th className="py-2 pr-3 font-semibold">Check-ins</th>
            <th className="py-2 pr-3 font-semibold">“As usual”</th>
            <th className="py-2 pr-3 font-semibold">Avg morning peak flow</th>
            <th className="py-2 font-semibold">Reliever days</th>
          </tr>
        </thead>
        <tbody>
          {carePlan.weeks.map((w) => (
            <tr key={w.days} className="border-t">
              <td className="py-2.5 pr-3 font-medium">{w.days}</td>
              <td className="py-2.5 pr-3 tabular-nums">{w.checkIns[0]} of {w.checkIns[1]}</td>
              <td className="py-2.5 pr-3 tabular-nums">{w.asUsual[0]} of {w.asUsual[1]}</td>
              <td className="py-2.5 pr-3 tabular-nums">{w.avgMorningPeakFlowPercent}%</td>
              <td className="py-2.5 tabular-nums">{w.relieverDays}</td>
            </tr>
          ))}
          <tr className="border-t font-semibold">
            <td className="py-2.5 pr-3">Total</td>
            <td className="py-2.5 pr-3 tabular-nums">{carePlan.summary.checkInDays[0]} of {carePlan.summary.checkInDays[1]}</td>
            <td className="py-2.5 pr-3 tabular-nums">{carePlan.summary.asUsual[0]} of {carePlan.summary.asUsual[1]}</td>
            <td />
            <td />
          </tr>
        </tbody>
      </table>
    </div>
  );
}

const STATUS_TEXT = { usual: "As usual", uncomfortable: "Uncomfortable", unknown: "Unknown" } as const;

/** Daily entries with local AQI for the same dates. Days without a check-in are marked unknown. */
export function DailyEntries() {
  return (
    <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-5">
      {dailyEntries().map((d) => (
        <div
          key={d.day}
          className={cn(
            "flex flex-col gap-1 rounded-xl p-2.5 text-xs",
            d.status === "unknown" ? "border-2 border-dashed border-muted-foreground/40" : "bg-muted",
          )}
        >
          <div className="flex items-center justify-between">
            <span className="font-semibold">Day {d.day}</span>
            <span className="rounded-md px-1.5 py-0.5 font-semibold tabular-nums" style={{ backgroundColor: `${aqiHex(d.aqi)}33` }}>
              AQI {d.aqi}
            </span>
          </div>
          <span className={cn(d.status === "unknown" && "text-muted-foreground italic", d.status === "uncomfortable" && "text-amber-700 dark:text-amber-300")}>
            {STATUS_TEXT[d.status]}
          </span>
          <span className="text-muted-foreground">
            {d.peakFlowPercent === null ? "No reading" : `Peak flow ${d.peakFlowPercent}%`}
            {d.reliever && " · reliever"}
          </span>
        </div>
      ))}
    </div>
  );
}

export function ThreeMeters() {
  const day0 = computeEffectiveAqi({ aqi: CHECKUP_AQI, healthFactor: 1.5 });
  const day30 = computeEffectiveAqi({ aqi: CHECKUP_AQI, healthFactor: 1.35 });
  const alt = computeEffectiveAqi({ aqi: CHECKUP_AQI, healthFactor: 1.7 });
  const items = [
    { title: "Day 0", sub: `AQI ${CHECKUP_AQI} × 1.50`, r: day0 },
    { title: "Day 30 · improved", sub: `AQI ${CHECKUP_AQI} × 1.35`, r: day30, highlight: true },
    { title: "Alternative: worse", sub: `AQI ${CHECKUP_AQI} × 1.70`, r: alt, note: "Only if symptoms and follow-up findings got worse. Missed tasks alone would not cause this." },
  ];
  return (
    <div className="grid gap-4 sm:grid-cols-3">
      {items.map((i) => (
        <div key={i.title} className={cn("flex flex-col items-center gap-2 rounded-2xl border p-4 text-center", i.highlight && "border-primary bg-secondary/50")}>
          <div className="text-sm font-semibold">{i.title}</div>
          <div className="text-xs text-muted-foreground">{i.sub}</div>
          <DangerMeter value={i.r.effectiveAqi} level={i.r.level} compact />
          {i.note && <p className="text-xs text-muted-foreground">{i.note}</p>}
        </div>
      ))}
    </div>
  );
}
