"use client";

import Link from "next/link";
import { Users, Flag, MessageCircleQuestion, AlertTriangle, Hourglass, FilePlus2, Video, BadgeCheck, ChevronRight, CalendarClock } from "lucide-react";
import { PageHeader, Pill, Stagger, StaggerItem } from "@/components/kit";
import { Panel, PanelTitle, StatCard, SmoothAreaChart, Legend, DeltaChip, TipsCard, Board, BoardCard, Initials, type BoardColumn } from "@/components/dash";
import { useDemo } from "@/lib/demo-store";
import { cn } from "@/lib/utils";
import patients from "@/data/patients.json";
import daily from "@/data/daily.json";
import aqiData from "@/data/aqi.json";

const { nadia, rafiq } = patients;
const TODAY = aqiData.today.planDay;

type Flag = { icon: React.ComponentType<{ className?: string }>; label: string; tone: "primary" | "leaf" | "warn" };
type PatientCard = { id: string; name: string; sub: string; plan: string; href?: string; flags: Flag[] };

const FLAG_TONE = {
  primary: "bg-primary/10 text-primary",
  leaf: "bg-leaf/12 text-leaf",
  warn: "bg-amber-500/14 text-amber-700 dark:text-amber-300",
};

export default function DoctorDashboardPage() {
  const { state } = useDemo();
  const newQuestions = Object.values(state.taskEntries).filter((e) => e.status === "question").length;

  const nadiaCard: PatientCard = {
    id: "nadia",
    name: nadia.name,
    sub: `${nadia.age} · ${nadia.condition} · ${nadia.area}`,
    plan: `Day ${TODAY} · Level 2`,
    href: "/doctor/plan/nadia",
    flags: [
      !state.checkpoint && { icon: Flag, label: "Checkpoint waiting", tone: "primary" as const },
      { icon: MessageCircleQuestion, label: `Question${newQuestions ? ` +${newQuestions}` : ""}`, tone: "primary" as const },
      state.day30.approved && { icon: BadgeCheck, label: "Day-30 approved", tone: "leaf" as const },
    ].filter(Boolean) as Flag[],
  };
  const rafiqCard: PatientCard = {
    id: "rafiq",
    name: rafiq.name,
    sub: `${rafiq.age} · No diagnosis · ${rafiq.area}`,
    plan: `Day 30 · ${rafiq.tasksPerDay} tasks a day`,
    href: "/doctor/plan/rafiq",
    flags: [
      { icon: AlertTriangle, label: "Care plan at risk", tone: "warn" },
      { icon: Hourglass, label: "Review pending", tone: "warn" },
    ],
  };
  const started: PatientCard | null = state.startedPlan
    ? { id: "started", name: state.startedPlan.patient, sub: `Goal: ${state.startedPlan.goal}`, plan: "Day 1 · Level 1", flags: [{ icon: FilePlus2, label: "Plan just started", tone: "leaf" }] }
    : null;

  const columns: BoardColumn<PatientCard>[] = [
    { id: "new", label: "New plan", dot: "var(--leaf)", items: started ? [started] : [] },
    { id: "checkpoint", label: "Checkpoint due", dot: "var(--primary)", items: state.checkpoint ? [] : [nadiaCard] },
    { id: "onplan", label: "On plan", dot: "#3b82f6", items: state.checkpoint ? [nadiaCard] : [] },
    { id: "review", label: "Day-30 review", dot: "#f59e0b", items: [rafiqCard] },
  ];

  const soFar = daily.days.filter((d) => d.day <= TODAY);
  const lastWeek = soFar.slice(-7);
  const relieverDays = lastWeek.filter((d) => d.reliever).length;
  const firstFlow = soFar.find((d) => d.peakFlowPercent != null)?.peakFlowPercent ?? 0;
  const lastFlow = [...soFar].reverse().find((d) => d.peakFlowPercent != null)?.peakFlowPercent ?? 0;
  const missing = soFar.filter((d) => d.peakFlowPercent == null).length;

  return (
    <>
      <PageHeader eyebrow="Thursday 3 December" title="Good morning, Dr. Farhana" subtitle="Decisions you make here update the patient's app.">
        <Pill tone="outline">Demo doctor · all patients fictional</Pill>
        <Link href="/doctor/new" className="inline-flex h-9 items-center gap-2 rounded-full bg-foreground px-4 text-xs font-medium text-background transition-opacity hover:opacity-90">
          <FilePlus2 className="size-3.5" /> New plan
        </Link>
      </PageHeader>

      <Stagger className="grid gap-4 lg:grid-cols-12">
        <StaggerItem className="col-span-full grid grid-cols-2 gap-4 lg:grid-cols-4">
          <StatCard label="Patients on a plan" icon={Users} tone="primary" value={2 + (started ? 1 : 0)} foot="All fictional" />
          <StatCard label="Checkpoints due" icon={Flag} tone="violet" value={state.checkpoint ? 0 : 1} foot={state.checkpoint ? "All reviewed" : "Nadia · Day 10 checkpoint"} footTone={state.checkpoint ? "good" : "muted"} />
          <StatCard label="Questions waiting" icon={MessageCircleQuestion} tone="sky" value={1 + newQuestions} foot="From task notes" />
          <StatCard label="Video consults today" icon={Video} tone="amber" value={2} foot="Booked by patients" />
        </StaggerItem>

        <StaggerItem className="col-span-full">
          <Board
            columns={columns}
            className="sm:grid-cols-2 xl:grid-cols-4"
            render={(p, col) => <PatientTile p={p} col={col} />}
          />
        </StaggerItem>

        <StaggerItem className="lg:col-span-8">
          <Panel className="h-full">
            <PanelTitle sub={`${nadia.name} (fictional) · Day 1–${TODAY}. Local AQI beside morning peak flow.`}>Patient trend</PanelTitle>
            <div className="mb-4">
              <Legend
                items={[
                  { label: "AQI", color: "#f97316", value: soFar[soFar.length - 1].aqi, note: <DeltaChip tone="muted">Day {TODAY}</DeltaChip> },
                  { label: "Peak flow", color: "var(--primary)", value: `${lastFlow}%`, note: <DeltaChip tone={lastFlow >= firstFlow ? "good" : "bad"}>{lastFlow >= firstFlow ? "↑" : "↓"} {Math.abs(lastFlow - firstFlow)} pts</DeltaChip> },
                ]}
              />
            </div>
            <SmoothAreaChart
              data={soFar.map((d) => ({ day: `Day ${d.day}`, aqi: d.aqi, flow: d.peakFlowPercent }))}
              xKey="day"
              height={340}
              leftDomain={[80, 180]}
              rightDomain={[60, 100]}
              series={[
                { key: "aqi", label: "AQI", color: "#f97316" },
                { key: "flow", label: "Peak flow", color: "var(--primary)", axis: "right", fill: false, format: (v) => `${v}%` },
              ]}
            />
          </Panel>
        </StaggerItem>

        <StaggerItem className="flex flex-col gap-4 lg:col-span-4">
          <TipsCard
            tips={[
              <>Nadia used her reliever on <b>{relieverDays} of the last 7 days</b>.</>,
              <>Nadia&apos;s peak flow moved from <b>{firstFlow}%</b> to <b>{lastFlow}%</b>; {missing} day{missing === 1 ? "" : "s"} had no reading.</>,
              <>Rafiq&apos;s follow-up report is missing. Missed tasks alone don&apos;t mean he is worse; you decide at review.</>,
            ]}
          />
          <Panel className="flex-1">
            <PanelTitle>Today</PanelTitle>
            <ul className="flex flex-col gap-2 text-sm">
              {[
                { t: "10:00", label: "Nadia · checkpoint review", state: state.checkpoint ? "Done" : "Due", tone: state.checkpoint ? "leaf" : "primary" },
                { t: "12:30", label: "Rafiq · follow-up report", state: "Missing", tone: "warn" },
                { t: "4:00", label: "Video consults", state: "2 booked", tone: "primary" },
              ].map((r) => (
                <li key={r.label} className="flex items-center gap-3 rounded-2xl bg-muted/60 p-3">
                  <span className="flex items-center gap-1.5 text-xs text-muted-foreground tabular-nums"><CalendarClock className="size-3.5" />{r.t}</span>
                  <span className="min-w-0 flex-1 truncate">{r.label}</span>
                  <span className={cn("rounded-full px-2 py-0.5 text-[10px] font-medium", FLAG_TONE[r.tone as keyof typeof FLAG_TONE])}>{r.state}</span>
                </li>
              ))}
            </ul>
          </Panel>
        </StaggerItem>
      </Stagger>
    </>
  );
}

function PatientTile({ p, col }: { p: PatientCard; col: string }) {
  const body = (
    <BoardCard className="group flex flex-col gap-3">
      <div className="flex items-center gap-3">
        <Initials name={p.name} tone={col === "review" ? "amber" : col === "new" ? "leaf" : "primary"} />
        <div className="min-w-0 flex-1 leading-tight">
          <div className="truncate text-sm font-medium">{p.name}</div>
          <div className="truncate text-[11px] text-muted-foreground">{p.sub}</div>
        </div>
        {p.href && <ChevronRight className="size-4 text-muted-foreground transition-transform group-hover:translate-x-0.5" />}
      </div>
      <div className="flex items-center justify-between gap-2 text-[11px] text-muted-foreground">
        <span>{p.plan}</span>
        <span className="rounded-full border border-dashed px-1.5 py-px">Fictional</span>
      </div>
      <div className="flex flex-wrap gap-1.5">
        {p.flags.map(({ icon: Icon, label, tone }) => (
          <span key={label} className={cn("inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-medium", FLAG_TONE[tone])}>
            <Icon className="size-3" /> {label}
          </span>
        ))}
      </div>
    </BoardCard>
  );
  return p.href ? <Link href={p.href} className="block">{body}</Link> : body;
}
