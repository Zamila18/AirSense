"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowRight, CloudSun, NotebookPen, Stethoscope, Megaphone, Wind, Gauge, Activity, Gift } from "lucide-react";
import { PageHeader, Stagger, StaggerItem, Pill } from "@/components/kit";
import { CheckInCard, MissingInfoBanner, PersonalMeterCard, SuggestionsCard } from "@/components/health";
import { Panel, PanelTitle, StatCard, PeriodSwitch, Legend, DeltaChip, TipsCard, Ring, MiniBars } from "@/components/dash";
import { AqiFlowCharts, TrendChart, AQI_SERIES, AQI_THRESHOLD } from "@/components/charts";
import { useDemo } from "@/lib/demo-store";
import { aqiCategory } from "@/lib/levels";
import { evaluateMeter } from "@/lib/meter";
import { adviseToday } from "@/lib/suggestions";
import type { ActivityId, ProtectionId } from "@/lib/risk";
import { pointsTotal } from "@/lib/plan";
import aqiData from "@/data/aqi.json";
import daily from "@/data/daily.json";
import forecast from "@/data/forecast.json";

const TODAY = aqiData.today.planDay;
const AQI_COLOR = AQI_SERIES.color;
const FLOW_COLOR = "var(--primary)";

export default function UserDashboardPage() {
  const { state } = useDemo();
  const [range, setRange] = useState<"7" | "all">("all");
  // The patient's own meter, health status and suggestions from their profile and today's
  // check-in (build step 4, owner, 3 Dec 2026). Today's sample AQI keeps Nadia at 140 → 210 Severe.
  const [activity, setActivity] = useState<ActivityId>("rest");
  const [protection, setProtection] = useState<ProtectionId>("none");
  const aqi = aqiData.today.aqi;
  const tomorrowLevel = evaluateMeter({ aqi: forecast.week[0].high, profile: state.health }).level.id;
  const { meter, suggestions } = adviseToday({ aqi, profile: state.health, checkIn: state.todayCheckIn, activity, protection, overrides: state.admin.ruleOverrides, tomorrowLevel });
  const area = !state.health.homeArea || state.health.homeArea === aqiData.today.area ? aqiData.today.area : "Dhaka";
  const firstName = state.session?.name.split(" ")[0] ?? "there";

  const soFar = daily.days.filter((d) => d.day <= TODAY);
  const shown = range === "7" ? soFar.slice(-7) : soFar;
  const chartData = shown.map((d) => ({ day: `Day ${d.day}`, aqi: d.aqi, flow: d.peakFlowPercent }));
  const lastWeek = soFar.slice(-7);
  const relieverDays = lastWeek.filter((d) => d.reliever).length;
  const lastFlow = [...soFar].reverse().find((d) => d.peakFlowPercent != null)?.peakFlowPercent ?? 0;
  const firstFlow = soFar.find((d) => d.peakFlowPercent != null)?.peakFlowPercent ?? 0;
  const best = forecast.bestTimes[0];
  const tomorrow = forecast.week[0];
  const hourly = forecast.hourly.points;

  return (
    <>
      <PageHeader eyebrow="Thursday 3 December" title={`Good morning, ${firstName}`} subtitle={`Day ${TODAY} of your breathing plan`}>
        <Pill tone="outline">Demo profile · fictional</Pill>
      </PageHeader>
      {/* The missing-info banner, one field at a time (owner, 3 Dec 2026: under the greeting) */}
      <MissingInfoBanner className="mb-4" />

      <Stagger className="grid gap-4 lg:grid-cols-12">
        {/* Stat row */}
        <StaggerItem className="col-span-full grid grid-cols-2 gap-4 lg:grid-cols-4">
          <StatCard label={`Today's AQI · ${area}`} icon={Wind} tone="amber" value={aqi} foot={aqiCategory(aqi).label} footTone="warn" />
          <StatCard label="Your effective AQI" icon={Gauge} tone="rose" value={meter.effectiveAqi} foot={`${meter.level.label} for you right now`} footTone="bad" />
          <StatCard label="Breathing plan" icon={Activity} tone="primary" value={TODAY} prefix="Day " suffix=" / 30" foot="Level 2 · Building" />
          <StatCard label="Green points" icon={Gift} tone="leaf" value={pointsTotal()} suffix=" / 100" foot="Next follow-up is free" footTone="good" />
        </StaggerItem>

        {/* Main chart */}
        <StaggerItem className="lg:col-span-8">
          <Panel className="h-full">
            <PanelTitle
              sub="Daily AQI near you beside your morning peak flow (% of personal best)."
              action={<PeriodSwitch label="Chart range" value={range} onChange={setRange} options={[{ value: "7", label: "7 days" }, { value: "all", label: `Day 1–${TODAY}` }]} />}
            >
              Air and your breathing
            </PanelTitle>
            <div className="mb-4">
              <Legend
                items={[
                  { label: "AQI", color: AQI_COLOR, value: aqiData.today.aqi, note: <DeltaChip tone="muted">today</DeltaChip> },
                  { label: "Peak flow", color: FLOW_COLOR, value: `${lastFlow}%`, note: <DeltaChip tone={lastFlow >= firstFlow ? "good" : "bad"}>{lastFlow >= firstFlow ? "↑" : "↓"} {Math.abs(lastFlow - firstFlow)} pts since Day 1</DeltaChip> },
                ]}
              />
            </div>
            <AqiFlowCharts data={chartData} aqiHeight={210} flowHeight={130} />
            <p className="mt-2 text-xs text-muted-foreground">Gaps are days without a reading. Health information, not a diagnosis.</p>
          </Panel>
        </StaggerItem>

        {/* Tips + check-in */}
        <StaggerItem className="flex flex-col gap-4 lg:col-span-4">
          <TipsCard
            tips={[
              <>Cleanest air today is <b>{best.window}</b> (AQI {best.aqi}). Plan errands then.</>,
              <>Tomorrow looks like AQI <b>{tomorrow.low}–{tomorrow.high}</b>. {tomorrow.why}</>,
              <>You used your reliever on <b>{relieverDays} of the last 7 days</b>. Mention it at your next checkpoint.</>,
            ]}
            action={<Link href="/dashboard/forecast" className="inline-flex h-9 items-center gap-2 rounded-full bg-foreground px-4 text-xs font-medium text-background transition-opacity hover:opacity-90">Open forecast <ArrowRight className="size-3.5" /></Link>}
          />
          <CheckInCard className="flex-1" />
        </StaggerItem>

        {/* The patient's Danger Meter with today's health status and confidence, and four suggestions */}
        <StaggerItem className="lg:col-span-7">
          <PersonalMeterCard aqi={aqi} meter={meter} controls={{ activity, setActivity, protection, setProtection }} className="h-full" />
        </StaggerItem>
        <StaggerItem className="lg:col-span-5"><SuggestionsCard suggestions={suggestions} level={meter.level.id} className="h-full" /></StaggerItem>

        {/* Hourly */}
        <StaggerItem className="lg:col-span-8">
          <Panel className="h-full">
            <PanelTitle sub="Past 12 hours and next 12 hours (sample forecast)." action={<Link href="/dashboard/forecast" className="text-xs font-medium text-primary">7-day forecast</Link>}>
              Hour by hour
            </PanelTitle>
            <TrendChart
              data={hourly}
              xKey="hour"
              height={210}
              series={[AQI_SERIES]}
              domain={[0, 200]}
              ticks={[0, 100, 200]}
              threshold={AQI_THRESHOLD}
              marker={{ index: forecast.hourly.nowIndex, label: "Now" }}
              forecastFrom={forecast.hourly.nowIndex}
              dots="none"
              xInterval={3}
            />
            <p className="mt-2 text-xs text-muted-foreground">Cleanest window today: <b className="text-foreground">{best.window}</b> (AQI {best.aqi}).</p>
          </Panel>
        </StaggerItem>

        {/* Plan ring */}
        <StaggerItem className="lg:col-span-4">
          <Link href="/dashboard/plan" className="group block h-full">
            <Panel className="flex h-full flex-col gap-4 transition-shadow group-hover:shadow-card-hover">
              <PanelTitle sub="Guided by Dr. Farhana Islam (fictional)">My Breathing &amp; Progress</PanelTitle>
              <div className="flex items-center gap-5">
                <Ring value={TODAY} max={30} size={112} stroke={9}>
                  <div>
                    <div className="text-2xl tracking-tight tabular-nums">{TODAY}</div>
                    <div className="text-[10px] text-muted-foreground">of 30 days</div>
                  </div>
                </Ring>
                <div className="flex min-w-0 flex-1 flex-col gap-2">
                  <span className="text-xs text-muted-foreground">Peak flow, last 7 days</span>
                  <MiniBars data={lastWeek.map((d) => d.peakFlowPercent ?? 0)} highlight={lastWeek.length - 1} height={56} labels={lastWeek.map((d) => String(d.day))} />
                </div>
              </div>
              <span className="mt-auto inline-flex items-center gap-2 text-sm font-medium text-primary">
                Open today&apos;s tasks <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" />
              </span>
            </Panel>
          </Link>
        </StaggerItem>

        {/* Shortcuts */}
        <StaggerItem className="col-span-full grid grid-cols-2 gap-4 sm:grid-cols-4">
          {[
            { href: "/dashboard/forecast", label: "Forecast & risk calendar", icon: CloudSun },
            { href: "/dashboard/diary", label: "Symptom diary", icon: NotebookPen },
            { href: "/dashboard/doctors", label: "Talk to a doctor", icon: Stethoscope },
            { href: "/dashboard/report/new", label: "Report pollution", icon: Megaphone },
          ].map(({ href, label, icon: Icon }) => (
            <Link key={href} href={href} className="group flex items-center gap-3 rounded-[1.4rem] bg-card p-4 text-sm shadow-card transition-all hover:-translate-y-0.5 hover:shadow-card-hover">
              <span className="grid size-10 place-items-center rounded-full bg-primary/12 text-primary transition-transform group-hover:scale-110"><Icon className="size-4.5" /></span>
              {label}
            </Link>
          ))}
        </StaggerItem>
      </Stagger>
    </>
  );
}
