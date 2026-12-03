"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Smile, Frown, Siren, ArrowRight, CloudSun, NotebookPen, Stethoscope, Megaphone, Backpack, CheckCircle2, Wind, Gauge, Activity, Gift } from "lucide-react";
import { PageHeader, Stagger, StaggerItem, Notice, Pill } from "@/components/kit";
import { MeterCard, ActionPlanCard, useMeter } from "@/components/air";
import { Panel, PanelTitle, StatCard, PeriodSwitch, Legend, DeltaChip, TipsCard, Ring, MiniBars, useToast } from "@/components/dash";
import { AqiFlowCharts, TrendChart, AQI_SERIES, AQI_THRESHOLD } from "@/components/charts";
import { useDemo } from "@/lib/demo-store";
import { aqiCategory } from "@/lib/levels";
import { pointsTotal } from "@/lib/plan";
import aqiData from "@/data/aqi.json";
import daily from "@/data/daily.json";
import forecast from "@/data/forecast.json";
import misc from "@/data/misc.json";

const TODAY = aqiData.today.planDay;
const AQI_COLOR = AQI_SERIES.color;
const FLOW_COLOR = "var(--primary)";

export default function UserDashboardPage() {
  const router = useRouter();
  const toast = useToast();
  const { state, update } = useDemo();
  const meter = useMeter("asthmaPatient");
  const [range, setRange] = useState<"7" | "all">("all");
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

  const checkIn = (choice: "usual" | "uncomfortable" | "severe") => {
    if (choice === "severe") {
      update((s) => ({ ...s, emergency: true }));
      router.push("/dashboard/emergency");
      return;
    }
    update((s) => ({ ...s, checkInToday: choice }));
    toast("Check-in saved", choice === "usual" ? "Breathing as usual" : "Uncomfortable");
  };

  return (
    <>
      <PageHeader eyebrow="Thursday 3 December" title={`Good morning, ${firstName}`} subtitle={`Day ${TODAY} of your breathing plan`}>
        <Pill tone="outline">Demo profile · fictional</Pill>
      </PageHeader>

      <Stagger className="grid gap-4 lg:grid-cols-12">
        {/* Stat row */}
        <StaggerItem className="col-span-full grid grid-cols-2 gap-4 lg:grid-cols-4">
          <StatCard label="Today's AQI · Mohammadpur" icon={Wind} tone="amber" value={aqiData.today.aqi} foot={aqiCategory(aqiData.today.aqi).label} footTone="warn" />
          <StatCard label="Your effective AQI" icon={Gauge} tone="rose" value={meter.result.effectiveAqi} foot={`${meter.result.level.label} for you right now`} footTone="bad" />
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
          <Panel className="flex-1">
            <PanelTitle action={<Link href="/dashboard/diary" className="text-xs font-medium text-primary">Full diary</Link>}>How is your breathing today?</PanelTitle>
            {state.checkInToday ? (
              <Notice tone="leaf" icon={CheckCircle2}>
                You checked in as <b>{state.checkInToday === "usual" ? "breathing as usual" : "uncomfortable"}</b>. Every check-in counts the same.{" "}
                <button type="button" className="font-medium underline" onClick={() => update((s) => ({ ...s, checkInToday: null }))}>Change</button>
              </Notice>
            ) : (
              <div className="grid grid-cols-3 gap-2">
                {[
                  { id: "usual" as const, label: "As usual", icon: Smile, cls: "bg-leaf/10 text-leaf hover:ring-leaf" },
                  { id: "uncomfortable" as const, label: "Uncomfortable", icon: Frown, cls: "bg-amber-500/10 text-amber-600 hover:ring-amber-500" },
                  { id: "severe" as const, label: "Very hard", icon: Siren, cls: "bg-red-500/10 text-red-600 hover:ring-red-600" },
                ].map(({ id, label, icon: Icon, cls }) => (
                  <button key={id} type="button" onClick={() => checkIn(id)} className={`flex flex-col items-center gap-1.5 rounded-2xl p-3 text-xs font-medium ring-1 ring-transparent transition-all hover:-translate-y-0.5 ${cls}`}>
                    <Icon className="size-6" /> <span className="text-foreground">{label}</span>
                  </button>
                ))}
              </div>
            )}
            <Notice className="mt-3 text-xs" icon={Backpack}>{misc.messages.carry}</Notice>
          </Panel>
        </StaggerItem>

        {/* Danger meter + action plan */}
        <StaggerItem className="lg:col-span-7"><MeterCard meter={meter} className="h-full" /></StaggerItem>
        <StaggerItem className="lg:col-span-5"><ActionPlanCard meter={meter} className="h-full" /></StaggerItem>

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
