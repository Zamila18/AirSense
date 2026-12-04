"use client";

import { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import {
  Target, CheckCircle2, XCircle, HelpCircle, Clock, Sparkles, Home as HomeIcon, Sun, Backpack, Pill as PillIcon, Undo2,
} from "lucide-react";
import { Card, CardTitle, Pill, Btn, Notice, Stagger, StaggerItem, inputClass } from "@/components/kit";
import { PlanHeader } from "@/components/plan";
import { TaskProgressBar } from "@/components/ProgressBars";
import { useDemo, type TaskEntry } from "@/lib/demo-store";
import today from "@/data/plan-today.json";
import patients from "@/data/patients.json";

const { nadia } = patients;

function TaskRow({ task, paused }: { task: (typeof today.tasks)[number]; paused: boolean }) {
  const { state, update } = useDemo();
  const entry = state.taskEntries[task.id];
  const [mode, setMode] = useState<"missed" | "question" | null>(null);
  const [reason, setReason] = useState(today.missedReasons[0]);
  const [text, setText] = useState("");

  const save = (e: TaskEntry) => {
    update((s) => ({ ...s, taskEntries: { ...s.taskEntries, [task.id]: e } }));
    setMode(null);
    setText("");
  };
  const clear = () =>
    update((s) => {
      const next = { ...s.taskEntries };
      delete next[task.id];
      return { ...s, taskEntries: next };
    });

  return (
    <motion.li layout className="rounded-2xl border p-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          {entry?.status === "done" ? (
            <CheckCircle2 className="size-6 shrink-0 text-primary" />
          ) : entry?.status === "missed" ? (
            <XCircle className="size-6 shrink-0 text-muted-foreground" />
          ) : entry?.status === "question" ? (
            <HelpCircle className="size-6 shrink-0 text-primary" />
          ) : (
            <span className="size-6 shrink-0 rounded-full border-2" />
          )}
          <div className="min-w-0">
            <div className={`font-medium ${entry?.status === "done" ? "text-muted-foreground line-through" : ""}`}>{task.title}</div>
            <div className="flex items-center gap-1 text-xs text-muted-foreground">
              <Clock className="size-3" /> {task.time}
            </div>
          </div>
        </div>
        {entry ? (
          <Btn variant="ghost" size="sm" onClick={clear} disabled={paused}>
            <Undo2 /> Undo
          </Btn>
        ) : (
          <div className="flex flex-wrap gap-2">
            <Btn size="sm" onClick={() => save({ status: "done" })} disabled={paused}>
              <CheckCircle2 /> Completed
            </Btn>
            <Btn size="sm" variant="outline" onClick={() => setMode(mode === "missed" ? null : "missed")} disabled={paused}>
              Missed
            </Btn>
            <Btn size="sm" variant="outline" onClick={() => setMode(mode === "question" ? null : "question")} disabled={paused}>
              Ask doctor
            </Btn>
          </div>
        )}
      </div>

      {entry?.status === "missed" && <p className="mt-3 rounded-xl bg-muted p-3 text-sm">Missed: {entry.reason}. Thanks for telling us; Dr. Farhana will see this.</p>}
      {entry?.status === "question" && (
        <p className="mt-3 rounded-xl bg-secondary p-3 text-sm text-secondary-foreground">Your question: “{entry.text}” · Waiting for Dr. Farhana&apos;s reply</p>
      )}

      <AnimatePresence>
        {mode && !entry && (
          <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden">
            <div className="mt-3 flex flex-col gap-3 rounded-xl bg-muted p-3">
              {mode === "missed" ? (
                <>
                  <span className="text-sm font-medium">Why did you miss it? (No judgement; this helps your doctor adjust the plan.)</span>
                  <div className="flex flex-wrap gap-2">
                    {today.missedReasons.map((r) => (
                      <button
                        key={r}
                        type="button"
                        onClick={() => setReason(r)}
                        className={`rounded-full border px-3 py-1 text-sm ${reason === r ? "border-primary bg-card font-medium" : "bg-card/60"}`}
                      >
                        {r}
                      </button>
                    ))}
                  </div>
                  <input className={inputClass} placeholder="Add a short note (optional)" value={text} onChange={(e) => setText(e.target.value)} />
                  <Btn size="sm" className="self-start" onClick={() => save({ status: "missed", reason: text ? `${reason}: ${text}` : reason })}>
                    Save reason
                  </Btn>
                </>
              ) : (
                <>
                  <span className="text-sm font-medium">Leave a question for Dr. Farhana</span>
                  <textarea className={inputClass} rows={2} placeholder="e.g. Should I still walk to class when AQI is near 200?" value={text} onChange={(e) => setText(e.target.value)} />
                  <Btn size="sm" className="self-start" disabled={!text.trim()} onClick={() => save({ status: "question", text: text.trim() })}>
                    Send question
                  </Btn>
                </>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.li>
  );
}

export default function PlanTodayPage() {
  const { state } = useDemo();
  const paused = state.emergency;
  const doneToday = today.tasks.filter((t) => state.taskEntries[t.id]?.status === "done").length;
  const bar = today.tasks[0].bar!;
  const meds = state.profile.medicines;

  return (
    <>
      <PlanHeader subtitle="Your tasks for today, set by your doctor. Progress bars count tasks done; only your doctor assesses how your breathing is improving." />
      <Stagger className="grid gap-5 lg:grid-cols-3">
        <StaggerItem className="lg:col-span-3">
          <Card className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-4">
              <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-secondary text-primary">
                <Target className="size-6" />
              </span>
              <div>
                <div className="text-sm text-muted-foreground">Your 30-day goal · from Dr. Farhana</div>
                <div className="text-lg font-semibold">“{nadia.dayZero.goal}”</div>
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              <Pill tone="primary">Day {today.day} of 30</Pill>
              <Pill tone="primary">{today.level}</Pill>
            </div>
          </Card>
        </StaggerItem>

        <StaggerItem className="lg:col-span-2">
          <Card>
            <CardTitle icon={CheckCircle2} action={<span className="text-sm text-muted-foreground">{doneToday} of {today.tasks.length} done</span>}>
              Today&apos;s tasks
            </CardTitle>
            <TaskProgressBar
              className="mb-5"
              label="Morning check-ins"
              done={bar.done}
              total={bar.total}
              detail={`${bar.done} of ${bar.total} ${bar.label} completed · ${Math.round((bar.done / bar.total) * 100)}%`}
            />
            <ul className="flex flex-col gap-3">
              {today.tasks.map((t) => (
                <TaskRow key={t.id} task={t} paused={paused} />
              ))}
            </ul>
            <p className="mt-4 text-xs text-muted-foreground">
              A missed task is not a sign your breathing is worse. Only worsening symptoms or medical findings raise concern, and your doctor reviews them.
            </p>
          </Card>
        </StaggerItem>

        <StaggerItem className="flex flex-col gap-5">
          <Card>
            <CardTitle icon={Sparkles} action={<Pill><Sparkles className="size-3" /> Suggested by AI</Pill>}>
              Optional activity
            </CardTitle>
            <div className="font-medium">{today.aiSuggestion.title}</div>
            <p className="mt-1 text-sm text-muted-foreground">{today.aiSuggestion.detail}</p>
            <div className="mt-3 flex flex-col gap-2 text-sm">
              <span className="flex items-center gap-2"><Sun className="size-4 text-muted-foreground" /> Outdoor: {today.aiSuggestion.outdoorWindow}</span>
              <span className="flex items-center gap-2"><HomeIcon className="size-4 text-muted-foreground" /> Indoor: {today.aiSuggestion.indoorAlternative}</span>
            </div>
            <div className="mt-3"><Pill>+{today.aiSuggestion.points} points either way</Pill></div>
            <p className="mt-3 text-xs text-muted-foreground">Pre-written sample suggestion. Outdoor activities only appear on cleaner-air slots.</p>
          </Card>

          <Card>
            <CardTitle icon={Backpack}>Carry reminders</CardTitle>
            <ul className="flex flex-col gap-2 text-sm">
              {today.carryReminders.map((r) => (
                <li key={r} className="rounded-xl bg-muted p-3">{r}</li>
              ))}
            </ul>
          </Card>

          <Card>
            <CardTitle icon={PillIcon}>Take reminders</CardTitle>
            <p className="mb-3 text-xs text-muted-foreground">These follow only your recorded prescription, not the air quality.</p>
            <ul className="flex flex-col gap-2 text-sm">
              {meds.map((m) => (
                <li key={m.name} className="rounded-xl border p-3">
                  <div className="font-medium">{m.name}</div>
                  {m.instructions.trim() ? (
                    <div className="text-muted-foreground">{m.instructions}</div>
                  ) : (
                    <Notice tone="warn" className="mt-2">Please confirm instructions from your prescription.</Notice>
                  )}
                </li>
              ))}
            </ul>
          </Card>
        </StaggerItem>
      </Stagger>
    </>
  );
}
