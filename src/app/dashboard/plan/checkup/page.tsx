"use client";

import { useState } from "react";
import {
  ClipboardCheck, CalendarCheck, Smile, ListChecks, Gift, Table2, Layers, Columns2, CalendarDays, Gauge, BadgeCheck, Hourglass, Wind, MessageSquareQuote,
} from "lucide-react";
import { Card, CardTitle, Pill, Notice, Segmented, Stagger, StaggerItem } from "@/components/kit";
import { PlanHeader } from "@/components/plan";
import { TaskProgressBar } from "@/components/ProgressBars";
import { DangerMeter } from "@/components/DangerMeter";
import { DayZeroVsThirty, WeeklyTable, DailyEntries, ThreeMeters, CHECKUP_AQI } from "@/components/checkup";
import { computeEffectiveAqi } from "@/lib/risk";
import { aqiHex, aqiCategory } from "@/lib/levels";
import { planTotals, pointsTotal } from "@/lib/plan";
import { useDemo } from "@/lib/demo-store";
import carePlan from "@/data/care-plan.json";
import patients from "@/data/patients.json";

const { nadia, rafiq } = patients;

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

function RafiqView() {
  return (
    <Stagger className="grid gap-5">
      <StaggerItem>
        <Card>
          <CardTitle icon={ClipboardCheck} action={<Pill tone="outline">Fictional</Pill>}>
            {rafiq.name} · Day-30 check-up
          </CardTitle>
          <div className="flex flex-col gap-1 text-sm text-muted-foreground">
            <span>{rafiq.age}, {rafiq.occupation.toLowerCase()} in {rafiq.area} · No diagnosis · No medicine · Trigger: {rafiq.triggers?.join(", ")}</span>
            <span>Health factor {rafiq.healthFactor.start.toFixed(2)} · {rafiq.tasksPerDay} tasks a day</span>
          </div>
        </Card>
      </StaggerItem>
      <StaggerItem>
        <Card className="flex flex-col items-center gap-3 py-10 text-center">
          <span className="grid size-14 place-items-center rounded-2xl bg-amber-500/15 text-amber-600">
            <Hourglass className="size-7" />
          </span>
          <div className="text-xl font-semibold">Review pending</div>
          <div className="text-sm text-muted-foreground">
            Missing: {rafiq.dayThirty.missing?.join(", ").toLowerCase()}
          </div>
          <p className="max-w-md text-sm text-muted-foreground">
            No new Danger Meter level is shown until the review is complete. Rafiq&apos;s current level and poor-air alerts stay as they are.
          </p>
        </Card>
      </StaggerItem>
    </Stagger>
  );
}

function NadiaView() {
  const { state } = useDemo();
  const totals = planTotals();
  const approved = state.day30.approved;
  const before = computeEffectiveAqi({ aqi: CHECKUP_AQI, healthFactor: nadia.healthFactor.start });
  const now = computeEffectiveAqi({ aqi: CHECKUP_AQI, healthFactor: state.day30.factor });
  const changeWord = state.day30.factor < nadia.healthFactor.start ? "lower" : state.day30.factor > nadia.healthFactor.start ? "higher" : "the same";

  return (
    <Stagger className="grid gap-5 lg:grid-cols-4">
      <StaggerItem><Stat icon={CalendarCheck} label="Check-in days" value={`${carePlan.summary.checkInDays[0]} / ${carePlan.summary.checkInDays[1]}`} sub="3 days unknown" /></StaggerItem>
      <StaggerItem><Stat icon={Smile} label="“As usual” days" value={`${carePlan.summary.asUsual[0]} / ${carePlan.summary.asUsual[1]}`} sub="of check-in days" /></StaggerItem>
      <StaggerItem><Stat icon={ListChecks} label="Tasks completed" value={`${totals.done} / ${totals.total}`} sub={`${totals.percent}% · tasks, not health`} /></StaggerItem>
      <StaggerItem><Stat icon={Gift} label="Green points" value={`${pointsTotal()} / 100`} sub="Next follow-up free" /></StaggerItem>

      {/* Meter card: current concern, why, what next, local AQI beside it */}
      <StaggerItem className="lg:col-span-4">
        <Card>
          <CardTitle icon={Gauge} action={approved ? <Pill tone="leaf"><BadgeCheck className="size-3" /> Approved by Dr. Farhana</Pill> : <Pill tone="warn">Review pending</Pill>}>
            Your personal Danger Meter after the review
          </CardTitle>
          {approved ? (
            <div className="grid items-center gap-6 md:grid-cols-[1fr_1.3fr_auto]">
              <DangerMeter value={now.effectiveAqi} level={now.level} />
              <div className="flex flex-col gap-3 text-sm">
                <div>
                  <div className="text-xs font-semibold text-muted-foreground uppercase">Current level of concern</div>
                  <div className="text-lg font-semibold">{now.level.label} for you (was {before.level.label})</div>
                </div>
                <div>
                  <div className="text-xs font-semibold text-muted-foreground uppercase">Why it changed</div>
                  <p>
                    Dr. Farhana confirmed from your follow-up findings (Asthma Control Test {nadia.dayZero.asthmaControlTest} → {nadia.dayThirty.asthmaControlTest}, morning peak
                    flow {nadia.dayZero.morningPeakFlowPercent}% → {nadia.dayThirty.morningPeakFlowPercent}%) and approved a {changeWord} health factor:{" "}
                    {nadia.healthFactor.start.toFixed(2)} → {state.day30.factor.toFixed(2)}. AQI {CHECKUP_AQI} × {state.day30.factor.toFixed(2)} = {now.effectiveAqi}.
                  </p>
                </div>
                <div>
                  <div className="text-xs font-semibold text-muted-foreground uppercase">What to do next</div>
                  <p>Keep your updated plan and alerts. Poor-air warnings continue. Book your free follow-up with Dr. Farhana in about a month.</p>
                </div>
              </div>
              <div className="flex flex-col items-center gap-1 rounded-2xl p-4 text-center" style={{ backgroundColor: `${aqiHex(CHECKUP_AQI)}22` }}>
                <Wind className="size-5" style={{ color: aqiHex(CHECKUP_AQI) }} />
                <span className="text-xs text-muted-foreground">Local AQI now</span>
                <span className="text-3xl font-bold tabular-nums" style={{ color: aqiHex(CHECKUP_AQI) }}>{CHECKUP_AQI}</span>
                <span className="max-w-28 text-xs">{aqiCategory(CHECKUP_AQI).label}</span>
              </div>
            </div>
          ) : (
            <div className="flex flex-col items-center gap-2 py-8 text-center">
              <Hourglass className="size-8 text-amber-600" />
              <div className="text-lg font-semibold">Review pending</div>
              <p className="text-sm text-muted-foreground">Missing: Dr. Farhana&apos;s approval of the updated health factor. No new level is shown yet.</p>
            </div>
          )}
          <p className="mt-4 text-xs text-muted-foreground">
            In this mockup the doctor&apos;s update is shown as an approved health-factor change. Skipped tasks alone never change the meter.
          </p>
        </Card>
      </StaggerItem>

      <StaggerItem className="lg:col-span-2">
        <Card className="h-full">
          <CardTitle icon={Columns2}>Starting record and new report</CardTitle>
          <DayZeroVsThirty factor={approved ? state.day30.factor : null} />
        </Card>
      </StaggerItem>

      <StaggerItem className="lg:col-span-2">
        <Card className="h-full">
          <CardTitle icon={Layers}>Care-plan tasks</CardTitle>
          <div className="flex flex-col gap-4">
            {carePlan.parts.map((p) => (
              <TaskProgressBar key={p.id} label={p.label} done={p.done} total={p.total} />
            ))}
            <TaskProgressBar label="Total" done={totals.done} total={totals.total} detail={`${totals.done} of ${totals.total} completed · ${totals.percent}%`} />
          </div>
        </Card>
      </StaggerItem>

      <StaggerItem className="lg:col-span-4">
        <Card>
          <CardTitle icon={Table2}>Week by week</CardTitle>
          <WeeklyTable />
          <Notice className="mt-4">You reported comfortable breathing on 3 of 6 check-in days in the first week and 5 of 6 in the last week.</Notice>
        </Card>
      </StaggerItem>

      <StaggerItem className="lg:col-span-4">
        <Card>
          <CardTitle icon={CalendarDays}>Daily entries with local AQI for the same dates</CardTitle>
          <DailyEntries />
        </Card>
      </StaggerItem>

      <StaggerItem className="lg:col-span-4">
        <Card>
          <CardTitle icon={Gauge}>Same air, three outcomes</CardTitle>
          <ThreeMeters />
        </Card>
      </StaggerItem>

      <StaggerItem className="lg:col-span-4">
        <Notice icon={MessageSquareQuote}>
          Question shown to Dr. Farhana for the review: “{nadia.dayThirty.reviewQuestion}”
        </Notice>
      </StaggerItem>
    </Stagger>
  );
}

export default function PlanCheckupPage() {
  const [who, setWho] = useState<"nadia" | "rafiq">("nadia");
  return (
    <>
      <PlanHeader subtitle="At Day 30 you return to your doctor. Only your doctor assesses whether your breathing has improved." />
      <Segmented
        className="mb-5"
        label="Sample patient"
        value={who}
        onChange={setWho}
        options={[
          { value: "nadia", label: "Nadia (review complete)" },
          { value: "rafiq", label: "Rafiq (review pending)" },
        ]}
      />
      {who === "nadia" ? <NadiaView /> : <RafiqView />}
    </>
  );
}
