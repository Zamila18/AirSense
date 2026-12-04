"use client";

// The Day-30 check-up, trimmed to what the patient needs (owner, 4 Dec 2026): the four numbers,
// the meter after the review, the before/after record and the same air on Day 0 and Day 30. The
// week-by-week and daily details open on request.
import { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import {
  CalendarCheck, Smile, ListChecks, Gift, Table2, Columns2, Gauge, BadgeCheck, Hourglass, Wind, MessageSquareQuote, ChevronDown,
} from "lucide-react";
import { Card, CardTitle, Pill, Notice, Stagger, StaggerItem } from "@/components/kit";
import { PlanHeader } from "@/components/plan";
import { DangerMeter } from "@/components/DangerMeter";
import { DayZeroVsThirty, WeeklyTable, DailyEntries, MeterChange, CHECKUP_AQI } from "@/components/checkup";
import { computeEffectiveAqi } from "@/lib/risk";
import { aqiHex, aqiCategory } from "@/lib/levels";
import { planTotals, pointsTotal } from "@/lib/plan";
import { useDemo } from "@/lib/demo-store";
import { cn } from "@/lib/utils";
import carePlan from "@/data/care-plan.json";
import patients from "@/data/patients.json";

const { nadia } = patients;

function Stat({ icon: Icon, label, value, sub }: { icon: React.ComponentType<{ className?: string }>; label: string; value: string; sub?: string }) {
  return (
    <Card className="flex flex-col gap-1">
      <Icon className="mb-1 size-5 text-primary" />
      <span className="text-sm text-muted-foreground">{label}</span>
      <span className="text-2xl font-semibold tabular-nums">{value}</span>
      {sub && <span className="text-xs text-muted-foreground">{sub}</span>}
    </Card>
  );
}

function DailyDetails() {
  const [open, setOpen] = useState(false);
  return (
    <Card className="p-0 sm:p-0">
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
        className="flex w-full items-center gap-3 rounded-[1.5rem] p-5 text-left transition-colors hover:bg-muted/50 sm:p-6"
      >
        <span className="grid size-9 shrink-0 place-items-center rounded-full bg-muted"><Table2 className="size-4.5" /></span>
        <span className="flex-1">
          <span className="block font-semibold">Show daily details</span>
          <span className="block text-sm text-muted-foreground">Week by week, and each day&apos;s check-in beside the local AQI</span>
        </span>
        <ChevronDown className={cn("size-5 text-muted-foreground transition-transform duration-300", open && "rotate-180")} />
      </button>
      <AnimatePresence initial={false}>
        {open && (
          <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }} className="overflow-hidden">
            <div className="flex flex-col gap-6 px-5 pb-6 sm:px-6">
              <WeeklyTable />
              <Notice>You reported comfortable breathing on 3 of 6 check-in days in the first week and 5 of 6 in the last week.</Notice>
              <DailyEntries />
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </Card>
  );
}

export default function PlanCheckupPage() {
  const { state } = useDemo();
  const totals = planTotals();
  const approved = state.day30.approved;
  const before = computeEffectiveAqi({ aqi: CHECKUP_AQI, healthFactor: nadia.healthFactor.start });
  const now = computeEffectiveAqi({ aqi: CHECKUP_AQI, healthFactor: state.day30.factor });
  const changeWord = state.day30.factor < nadia.healthFactor.start ? "lower" : state.day30.factor > nadia.healthFactor.start ? "higher" : "the same";

  return (
    <>
      <PlanHeader />
      <Stagger className="grid gap-5 lg:grid-cols-4">
        <StaggerItem><Stat icon={CalendarCheck} label="Check-in days" value={`${carePlan.summary.checkInDays[0]} / ${carePlan.summary.checkInDays[1]}`} sub="3 days unknown" /></StaggerItem>
        <StaggerItem><Stat icon={Smile} label="“As usual” days" value={`${carePlan.summary.asUsual[0]} / ${carePlan.summary.asUsual[1]}`} sub="of check-in days" /></StaggerItem>
        <StaggerItem><Stat icon={ListChecks} label="Tasks completed" value={`${totals.done} / ${totals.total}`} sub={`${totals.percent}%`} /></StaggerItem>
        <StaggerItem><Stat icon={Gift} label="Green points" value={`${pointsTotal()} / 100`} sub="Next follow-up free" /></StaggerItem>

        <StaggerItem className="lg:col-span-4">
          <Card>
            <CardTitle icon={Gauge} action={approved ? <Pill tone="leaf"><BadgeCheck className="size-3" /> Approved by Dr. Farhana</Pill> : <Pill tone="warn">Review pending</Pill>}>
              Your Danger Meter after the review
            </CardTitle>
            {approved ? (
              <div className="grid items-center gap-6 md:grid-cols-[1fr_1.3fr_auto]">
                <DangerMeter value={now.score} level={now.level} />
                <div className="flex flex-col gap-3 text-sm">
                  <div>
                    <div className="text-xs font-semibold text-muted-foreground uppercase">Now</div>
                    <div className="text-lg font-semibold">{now.level.label} for you (was {before.level.label})</div>
                  </div>
                  <div>
                    <div className="text-xs font-semibold text-muted-foreground uppercase">Why it changed</div>
                    <p>
                      Asthma Control Test {nadia.dayZero.asthmaControlTest} → {nadia.dayThirty.asthmaControlTest}, morning peak flow {nadia.dayZero.morningPeakFlowPercent}% →{" "}
                      {nadia.dayThirty.morningPeakFlowPercent}%. Dr. Farhana approved your new results, so on the same air your risk score is {changeWord}: {before.score} → {now.score} out of 100.
                    </p>
                  </div>
                  <div>
                    <div className="text-xs font-semibold text-muted-foreground uppercase">Next</div>
                    <p>Keep your plan and alerts. Book your free follow-up in about a month.</p>
                  </div>
                </div>
                <div className="flex flex-col items-center gap-1 rounded-2xl p-4 text-center" style={{ backgroundColor: `${aqiHex(CHECKUP_AQI)}22` }}>
                  <Wind className="size-5 text-foreground/70" />
                  <span className="text-xs text-muted-foreground">Local AQI now</span>
                  <span className="text-3xl font-bold tabular-nums">{CHECKUP_AQI}</span>
                  <span className="max-w-28 text-xs">{aqiCategory(CHECKUP_AQI).label}</span>
                </div>
              </div>
            ) : (
              <div className="flex flex-col items-center gap-2 py-8 text-center">
                <Hourglass className="size-8 text-muted-foreground" />
                <div className="text-lg font-semibold">Review pending</div>
                <p className="text-sm text-muted-foreground">Waiting for Dr. Farhana to approve your updated health factor.</p>
              </div>
            )}
          </Card>
        </StaggerItem>

        <StaggerItem className="lg:col-span-2">
          <Card className="h-full">
            <CardTitle icon={Columns2}>Day 0 and Day 30</CardTitle>
            <DayZeroVsThirty factor={approved ? state.day30.factor : null} />
          </Card>
        </StaggerItem>

        <StaggerItem className="lg:col-span-2">
          <Card className="h-full">
            <CardTitle icon={Gauge}>The same air, before and after</CardTitle>
            <MeterChange factor={approved ? state.day30.factor : nadia.healthFactor.start} />
          </Card>
        </StaggerItem>

        <StaggerItem className="lg:col-span-4">
          <DailyDetails />
        </StaggerItem>

        <StaggerItem className="lg:col-span-4">
          <Notice icon={MessageSquareQuote}>Your question for the review: “{nadia.dayThirty.reviewQuestion}”</Notice>
        </StaggerItem>
      </Stagger>
    </>
  );
}
