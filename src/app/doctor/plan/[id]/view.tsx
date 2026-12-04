"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ArrowLeft, LineChart as LineIcon, Flag, MessageCircleQuestion, ArrowUpCircle, SlidersHorizontal, ListPlus, PauseCircle, CalendarClock,
  ClipboardCheck, BadgeCheck, Pencil, Undo2, Hourglass, CheckCircle2, Send,
} from "lucide-react";
import { BarTrend, TrendChart, AQI_SERIES, FLOW_SERIES } from "@/components/charts";
import { Card, CardTitle, PageHeader, Pill, Btn, Notice, inputClass, Stagger, StaggerItem } from "@/components/kit";
import { TaskProgressBar } from "@/components/ProgressBars";
import { DangerMeter } from "@/components/DangerMeter";
import { DayZeroVsThirty } from "@/components/checkup";
import { dailyEntries, planTotals } from "@/lib/plan";
import { computeEffectiveAqi } from "@/lib/risk";
import { aqiHex } from "@/lib/levels";
import { useDemo, type CheckpointDecision } from "@/lib/demo-store";
import carePlan from "@/data/care-plan.json";
import patients from "@/data/patients.json";
import today from "@/data/plan-today.json";

const { nadia, rafiq } = patients;

const DECISIONS: { id: CheckpointDecision; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: "moveUp", label: "Move up", icon: ArrowUpCircle },
  { id: "adjust", label: "Adjust tasks", icon: SlidersHorizontal },
  { id: "newSet", label: "Assign new set (10 more tasks)", icon: ListPlus },
  { id: "stay", label: "Stay", icon: PauseCircle },
  { id: "seeSooner", label: "See sooner", icon: CalendarClock },
];

/** Local AQI per day (bars in the AQI category colours) above morning peak flow; one shared hover. */
function MonthChart() {
  const [hover, setHover] = useState<number | null>(null);
  const data = dailyEntries().map((d) => ({ day: d.day, aqi: d.aqi, flow: d.peakFlowPercent }));
  return (
    <div className="flex flex-col gap-4">
      <BarTrend
        syncId="month"
        data={data}
        xKey="day"
        height={190}
        hideX
        caption="Local AQI · bar colour is the AQI category"
        series={AQI_SERIES}
        colorFor={(r) => aqiHex(r.aqi as number)}
        tipSeries={[FLOW_SERIES]}
        domain={[0, 200]}
        ticks={[0, 100, 200]}
        labelFormat={(l) => `Day ${l}`}
        active={hover}
        onActive={setHover}
      />
      <TrendChart
        syncId="month"
        data={data}
        xKey="day"
        height={120}
        band
        silent
        caption="Morning peak flow · % of personal best"
        series={[FLOW_SERIES]}
        domain={[60, 100]}
        ticks={[60, 80, 100]}
        yFormat={(v) => `${v}%`}
        xTickFormat={(v) => `Day ${v}`}
        onActive={setHover}
      />
    </div>
  );
}

function CheckpointPanel() {
  const { state, update } = useDemo();
  const [decision, setDecision] = useState<CheckpointDecision>(state.checkpoint?.decision ?? "newSet");
  const [feedback, setFeedback] = useState(state.checkpoint?.feedback ?? "Let's get more readings before Level 3.");
  const cp = carePlan.checkpoints[1];

  return (
    <Card>
      <CardTitle icon={Flag} action={state.checkpoint ? <Pill tone="leaf"><CheckCircle2 className="size-3" /> Sent</Pill> : <Pill tone="primary">Waiting</Pill>}>
        Checkpoint · Day {cp.day}
      </CardTitle>
      <p className="mb-4 text-sm text-muted-foreground">{"notes" in cp ? cp.notes : ""}</p>
      <div className="mb-4 flex flex-wrap gap-2">
        {DECISIONS.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            type="button"
            onClick={() => setDecision(id)}
            aria-pressed={decision === id}
            className={`inline-flex items-center gap-2 rounded-full border px-3.5 py-2 text-sm font-medium transition-colors ${decision === id ? "border-ink bg-ink text-ink-foreground" : "bg-card hover:bg-muted"}`}
          >
            <Icon className="size-4" /> {label}
          </button>
        ))}
      </div>
      <textarea className={inputClass} rows={2} value={feedback} onChange={(e) => setFeedback(e.target.value)} aria-label="Feedback for the patient" />
      <div className="mt-3 flex flex-wrap items-center gap-3">
        <Btn onClick={() => update((s) => ({ ...s, checkpoint: { decision, feedback } }))}><Send /> Send to Nadia</Btn>
        {state.checkpoint && (
          <Link href="/dashboard/plan/progress" className="text-sm font-medium text-primary">See it in Nadia&apos;s Progress tab →</Link>
        )}
      </div>
    </Card>
  );
}

function Day30Review() {
  const { state, update } = useDemo();
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(state.day30.factor);
  const preview = computeEffectiveAqi({ aqi: 140, healthFactor: editing ? draft : state.day30.factor });

  return (
    <Card>
      <CardTitle icon={ClipboardCheck} action={state.day30.approved ? <Pill tone="leaf"><BadgeCheck className="size-3" /> Approved</Pill> : <Pill tone="warn"><Hourglass className="size-3" /> Pending</Pill>}>
        Day-30 review
      </CardTitle>
      <div className="grid gap-5 lg:grid-cols-[1.4fr_1fr]">
        <DayZeroVsThirty factor={state.day30.approved ? state.day30.factor : null} />
        <div className="flex flex-col items-center gap-3 rounded-2xl bg-muted p-4 text-center">
          <span className="text-sm font-medium">Health factor {nadia.healthFactor.start.toFixed(2)} → {(editing ? draft : state.day30.factor).toFixed(2)}</span>
          <DangerMeter value={preview.effectiveAqi} level={preview.level} compact />
          {editing ? (
            <div className="flex flex-col items-center gap-2">
              <div className="flex flex-wrap justify-center gap-2">
                {[1.35, 1.5, 1.7].map((f) => (
                  <button key={f} type="button" onClick={() => setDraft(f)} className={`rounded-full border px-3 py-1 text-sm ${draft === f ? "border-primary bg-card font-semibold" : ""}`}>
                    {f.toFixed(2)}
                  </button>
                ))}
              </div>
              <Btn size="sm" onClick={() => { update((s) => ({ ...s, day30: { approved: true, factor: draft } })); setEditing(false); }}>
                <BadgeCheck /> Approve {draft.toFixed(2)}
              </Btn>
            </div>
          ) : (
            <div className="flex flex-wrap justify-center gap-2">
              {!state.day30.approved && (
                <Btn size="sm" onClick={() => update((s) => ({ ...s, day30: { ...s.day30, approved: true } }))}><BadgeCheck /> Approve</Btn>
              )}
              <Btn size="sm" variant="outline" onClick={() => { setDraft(state.day30.factor); setEditing(true); }}><Pencil /> Edit</Btn>
              {state.day30.approved && (
                <Btn size="sm" variant="ghost" onClick={() => update((s) => ({ ...s, day30: { ...s.day30, approved: false } }))}><Undo2 /> Undo approval</Btn>
              )}
            </div>
          )}
        </div>
      </div>
      <Notice className="mt-4">
        Ask Nadia: “{nadia.dayThirty.reviewQuestion}” · Missed tasks alone never raise the level; only symptoms or medical findings do.
      </Notice>
      <Link href="/dashboard/plan/checkup" className="mt-3 inline-block text-sm font-medium text-primary">See Nadia&apos;s Day-30 check-up →</Link>
    </Card>
  );
}

function NadiaDetail() {
  const { state } = useDemo();
  const totals = planTotals();
  const todayQuestions = today.tasks.map((t) => state.taskEntries[t.id]).filter((e) => e?.status === "question");
  const todayMissed = today.tasks.map((t) => ({ t, e: state.taskEntries[t.id] })).filter((x) => x.e?.status === "missed");

  return (
    <Stagger className="grid gap-5 lg:grid-cols-3">
      <StaggerItem className="lg:col-span-2">
        <Card>
          <CardTitle icon={LineIcon}>Month at a glance: peak flow and local AQI</CardTitle>
          <MonthChart />
          <p className="mt-2 text-xs text-muted-foreground">Gaps in the peak-flow line are days without a check-in (Days 5, 16, 27), shown as unknown.</p>
        </Card>
      </StaggerItem>
      <StaggerItem>
        <Card className="h-full">
          <CardTitle icon={MessageCircleQuestion}>Patient notes</CardTitle>
          <div className="flex flex-col gap-3 text-sm">
            {carePlan.missedReasons.map((m) => (
              <div key={m.day} className="rounded-xl bg-muted p-3"><div className="text-xs text-muted-foreground">Missed task · Day {m.day}</div>“{m.text}”</div>
            ))}
            {todayMissed.map(({ t, e }) => (
              <div key={t.id} className="rounded-xl bg-muted p-3"><div className="text-xs text-muted-foreground">Missed today · {t.title}</div>{e?.status === "missed" && e.reason}</div>
            ))}
            {carePlan.questions.map((q) => (
              <div key={q.day} className="rounded-xl bg-secondary p-3 text-secondary-foreground"><div className="text-xs opacity-80">Question · Day {q.day}</div>“{q.text}”</div>
            ))}
            {todayQuestions.map((q, i) => (
              <div key={i} className="rounded-xl bg-secondary p-3 text-secondary-foreground"><div className="text-xs opacity-80">New question · today</div>“{q?.status === "question" && q.text}”</div>
            ))}
          </div>
        </Card>
      </StaggerItem>
      <StaggerItem className="lg:col-span-3">
        <Card>
          <TaskProgressBar label="Care-plan tasks" done={totals.done} total={totals.total} detail={`${totals.done} of ${totals.total} tasks completed · ${totals.percent}% (tasks, not health)`} />
        </Card>
      </StaggerItem>
      <StaggerItem className="lg:col-span-3"><CheckpointPanel /></StaggerItem>
      <StaggerItem className="lg:col-span-3"><Day30Review /></StaggerItem>
    </Stagger>
  );
}

function RafiqDetail() {
  return (
    <Stagger className="grid gap-5 lg:grid-cols-2">
      <StaggerItem>
        <Card className="h-full">
          <CardTitle icon={ClipboardCheck}>Plan summary</CardTitle>
          <ul className="flex flex-col gap-2 text-sm">
            <li>No diagnosis · no medicine recorded (medicine features are hidden)</li>
            <li>Trigger: {rafiq.triggers.join(", ")}</li>
            <li>Health factor {rafiq.healthFactor.start.toFixed(2)}</li>
            <li>{rafiq.tasksPerDay} tasks a day</li>
          </ul>
        </Card>
      </StaggerItem>
      <StaggerItem>
        <Card className="flex h-full flex-col items-center justify-center gap-2 text-center">
          <Hourglass className="size-8 text-muted-foreground" />
          <div className="text-lg font-semibold">Review pending</div>
          <p className="text-sm text-muted-foreground">Missing: {rafiq.dayThirty.missing.join(", ").toLowerCase()}. No new meter level is shown to Rafiq.</p>
        </Card>
      </StaggerItem>
    </Stagger>
  );
}

export function DoctorPatientView({ id }: { id: string }) {
  const p = id === "rafiq" ? rafiq : nadia;
  return (
    <>
      <Link href="/doctor" className="mb-4 inline-flex items-center gap-1 text-sm font-medium text-primary"><ArrowLeft className="size-4" /> Patients</Link>
      <PageHeader
        eyebrow="Doctor view · patient detail"
        title={p.name}
        subtitle={id === "rafiq" ? `${rafiq.age} · ${rafiq.occupation} · ${rafiq.area}` : `${nadia.age} · ${nadia.occupation} · ${nadia.condition} · ${nadia.area} · Day 12 · Level 2`}
      >
        <Pill tone="outline">Fictional patient</Pill>
      </PageHeader>
      {id === "rafiq" ? <RafiqDetail /> : <NadiaDetail />}
    </>
  );
}
