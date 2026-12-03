"use client";

import { useState } from "react";
import Link from "next/link";
import { ClipboardPlus, CheckCircle2, ArrowLeft } from "lucide-react";
import { Card, CardTitle, PageHeader, Field, inputClass, Btn, Chip, Pill, Notice } from "@/components/kit";
import { useDemo } from "@/lib/demo-store";
import patients from "@/data/patients.json";

const { nadia } = patients;

const TASK_OPTIONS = [
  "Morning breathing check-in",
  "Morning peak-flow reading",
  "Evening peak-flow reading",
  "Check Danger Meter before leaving",
  "Plan a lower-traffic route",
  "Breathing practice (10 min)",
  "Evening breathing note",
  "Inhaler-technique video check",
];

export default function StartPlanPage() {
  const { state, update } = useDemo();
  const [breathing, setBreathing] = useState(nadia.dayZero.breathing);
  const [act, setAct] = useState(String(nadia.dayZero.asthmaControlTest));
  const [peak, setPeak] = useState(String(nadia.dayZero.morningPeakFlow));
  const [goal, setGoal] = useState(nadia.dayZero.goal);
  const [tasks, setTasks] = useState<string[]>(TASK_OPTIONS.slice(0, 7));
  const [levels, setLevels] = useState(3);
  const [checkpoints, setCheckpoints] = useState<number[]>([10, 20]);
  const [saved, setSaved] = useState(false);

  const toggle = <T,>(list: T[], v: T) => (list.includes(v) ? list.filter((x) => x !== v) : [...list, v]);

  return (
    <>
      <Link href="/doctor" className="mb-4 inline-flex items-center gap-1 text-sm font-medium text-primary"><ArrowLeft className="size-4" /> Patients</Link>
      <PageHeader eyebrow="Doctor view · first consultation" title="Start a 30-day breathing plan" subtitle="Prefilled with Nadia's Day 0 sample record.">
        <Pill tone="outline">Demo doctor · fictional patient</Pill>
      </PageHeader>

      {saved ? (
        <Card className="flex flex-col items-center gap-3 py-12 text-center">
          <CheckCircle2 className="size-12 text-primary" />
          <div className="text-xl font-semibold">Plan started for {nadia.name}</div>
          <p className="max-w-md text-sm text-muted-foreground">
            {tasks.length} tasks a day · {levels} levels · checkpoints on Days {checkpoints.sort((a, b) => a - b).join(" and ")} · doctor review on Day 30.
          </p>
          <div className="flex gap-2">
            <Btn variant="outline" onClick={() => setSaved(false)}>Edit</Btn>
            <Link href="/dashboard/plan" className="inline-flex h-11 items-center rounded-full bg-ink px-5 text-sm font-medium text-ink-foreground hover:bg-black">See patient&apos;s view</Link>
          </div>
        </Card>
      ) : (
        <form
          className="grid gap-5 lg:grid-cols-2"
          onSubmit={(e) => {
            e.preventDefault();
            update((s) => ({ ...s, startedPlan: { patient: nadia.name, goal } }));
            setSaved(true);
          }}
        >
          <Card>
            <CardTitle icon={ClipboardPlus}>Condition and findings</CardTitle>
            <div className="flex flex-col gap-4">
              <Field label="Patient"><input className={inputClass} value={`${nadia.name} (fictional) · ${nadia.age} · ${nadia.condition}`} readOnly /></Field>
              <Field label="Current breathing condition"><textarea className={inputClass} rows={2} value={breathing} onChange={(e) => setBreathing(e.target.value)} /></Field>
              <div className="grid grid-cols-2 gap-3">
                <Field label="Asthma Control Test"><input className={inputClass} inputMode="numeric" value={act} onChange={(e) => setAct(e.target.value)} /></Field>
                <Field label="Morning peak flow (L/min)" hint={`${Math.round((Number(peak) / nadia.peakFlowPersonalBest) * 100) || 0}% of personal best ${nadia.peakFlowPersonalBest}`}>
                  <input className={inputClass} inputMode="numeric" value={peak} onChange={(e) => setPeak(e.target.value)} />
                </Field>
              </div>
              <Field label="Goal for the next 30 days"><textarea className={inputClass} rows={2} value={goal} onChange={(e) => setGoal(e.target.value)} /></Field>
            </div>
          </Card>

          <Card>
            <CardTitle icon={CheckCircle2}>Tasks and review dates</CardTitle>
            <div className="flex flex-col gap-5">
              <div className="flex flex-col gap-2">
                <span className="text-sm font-medium">Daily tasks ({tasks.length} chosen; keep it manageable)</span>
                <div className="flex flex-wrap gap-2">
                  {TASK_OPTIONS.map((t) => <Chip key={t} active={tasks.includes(t)} onClick={() => setTasks((l) => toggle(l, t))}>{t}</Chip>)}
                </div>
              </div>
              <div className="flex flex-col gap-2">
                <span className="text-sm font-medium">Number of levels</span>
                <div className="flex gap-2">
                  {[2, 3, 4].map((n) => <Chip key={n} active={levels === n} onClick={() => setLevels(n)}>{n} levels</Chip>)}
                </div>
              </div>
              <div className="flex flex-col gap-2">
                <span className="text-sm font-medium">Checkpoint days</span>
                <div className="flex flex-wrap gap-2">
                  {[7, 10, 14, 20, 25].map((d) => <Chip key={d} active={checkpoints.includes(d)} onClick={() => setCheckpoints((l) => toggle(l, d))}>Day {d}</Chip>)}
                </div>
                <span className="text-xs text-muted-foreground">Doctor review is always on Day 30.</span>
              </div>
              <Notice>Medicine instructions stay exactly as prescribed. The plan never adds medicine because of air quality.</Notice>
              <Btn type="submit" size="lg">Start plan</Btn>
              {state.startedPlan && <span className="text-xs text-muted-foreground">A plan was already started in this demo; saving again replaces it.</span>}
            </div>
          </Card>
        </form>
      )}
    </>
  );
}
