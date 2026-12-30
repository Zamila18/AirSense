"use client";

// Plan › Today (owner, 4 Dec 2026): tap the circle to tick a task done; "Missed" and "Ask doctor"
// live in a small ⋯ menu, so each row is one line instead of three buttons.
import { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import {
  Target, CheckCircle2, Check, Minus, HelpCircle, Clock, Backpack, Pill as PillIcon, Undo2, XCircle, MessageCircleQuestion,
} from "lucide-react";
import { Card, CardTitle, Pill, Btn, Notice, Stagger, StaggerItem, Menu, inputClass, type MenuItem } from "@/components/kit";
import { PlanHeader } from "@/components/plan";
import { TaskProgressBar } from "@/components/ProgressBars";
import { AiSuggestionCard } from "@/components/ai-suggestion";
import { useDemo, type TaskEntry } from "@/lib/demo-store";
import { useI18n } from "@/lib/i18n";
import { carryToday, carryTomorrow, tomorrowFor } from "@/lib/dayWords";
import { localAir } from "@/lib/localAir";
import { evaluateMeter } from "@/lib/meter";
import { outdoorToday } from "@/lib/outdoor";
import { useOutdoorPerson } from "@/lib/useOutdoor";
import { cn } from "@/lib/utils";
import today from "@/data/plan-today.json";
import patients from "@/data/patients.json";

const { nadia } = patients;

function TaskRow({ task, paused }: { task: (typeof today.tasks)[number]; paused: boolean }) {
  const { state, update } = useDemo();
  const entry = state.taskEntries[task.id];
  const [mode, setMode] = useState<"missed" | "question" | null>(null);
  const [reason, setReason] = useState(today.missedReasons[0]);
  const [text, setText] = useState("");
  const done = entry?.status === "done";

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

  const items: MenuItem[] = [
    { label: "I missed it", icon: XCircle, onSelect: () => setMode("missed"), disabled: paused || entry?.status === "missed" },
    { label: "Ask Dr. Farhana", icon: MessageCircleQuestion, onSelect: () => setMode("question"), disabled: paused || entry?.status === "question" },
    ...(entry ? [{ label: "Undo", icon: Undo2, onSelect: clear, disabled: paused }] : []),
  ];

  return (
    <motion.li layout className={cn("rounded-2xl border px-3 py-3 transition-colors sm:px-4", done && "bg-muted/50")}>
      <div className="flex items-center gap-3">
        <button
          type="button"
          aria-pressed={done}
          aria-label={done ? `Mark “${task.title}” as not done` : `Mark “${task.title}” as done`}
          disabled={paused}
          onClick={() => (done ? clear() : save({ status: "done" }))}
          className={cn(
            "grid size-8 shrink-0 place-items-center rounded-full border-2 transition-all duration-200 hover:scale-105 active:scale-95 disabled:opacity-50",
            done ? "border-foreground bg-foreground text-background" : "border-foreground/25 hover:border-foreground",
          )}
        >
          <AnimatePresence initial={false}>
            {done && (
              <motion.span key="tick" initial={{ scale: 0, rotate: -30 }} animate={{ scale: 1, rotate: 0 }} exit={{ scale: 0 }} transition={{ type: "spring", stiffness: 500, damping: 22 }}>
                <Check className="size-4" strokeWidth={3} />
              </motion.span>
            )}
            {entry?.status === "missed" && <Minus key="miss" className="size-4 text-muted-foreground" />}
            {entry?.status === "question" && <HelpCircle key="ask" className="size-4 text-muted-foreground" />}
          </AnimatePresence>
        </button>
        <div className="min-w-0 flex-1">
          <div className={cn("font-medium transition-colors", done && "text-muted-foreground line-through")}>{task.title}</div>
          <div className="flex items-center gap-1 text-xs text-muted-foreground">
            <Clock className="size-3" /> {task.time}
            {done && <span>· Done</span>}
            {entry?.status === "missed" && <span>· Missed</span>}
            {entry?.status === "question" && <span>· Question sent</span>}
          </div>
        </div>
        <Menu label={`More for “${task.title}”`} items={items} />
      </div>

      {entry?.status === "missed" && <p className="mt-2 pl-11 text-sm text-muted-foreground">{entry.reason}</p>}
      {entry?.status === "question" && <p className="mt-2 pl-11 text-sm text-muted-foreground">“{entry.text}”</p>}

      <AnimatePresence>
        {mode && (
          <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden">
            <div className="mt-3 flex flex-col gap-3 rounded-xl bg-muted p-3">
              {mode === "missed" ? (
                <>
                  <span className="text-sm font-medium">What got in the way?</span>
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
                  <input className={inputClass} placeholder="Add a note (optional)" value={text} onChange={(e) => setText(e.target.value)} />
                  <div className="flex gap-2">
                    <Btn size="sm" onClick={() => save({ status: "missed", reason: text ? `${reason}: ${text}` : reason })}>Save</Btn>
                    <Btn size="sm" variant="ghost" onClick={() => setMode(null)}>Cancel</Btn>
                  </div>
                </>
              ) : (
                <>
                  <span className="text-sm font-medium">Your question for Dr. Farhana</span>
                  <textarea className={inputClass} rows={2} placeholder="e.g. Should I still walk to class when AQI is near 200?" value={text} onChange={(e) => setText(e.target.value)} />
                  <div className="flex gap-2">
                    <Btn size="sm" disabled={!text.trim()} onClick={() => save({ status: "question", text: text.trim() })}>Send</Btn>
                    <Btn size="sm" variant="ghost" onClick={() => setMode(null)}>Cancel</Btn>
                  </div>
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
  // What to carry follows the person's own level, as on Home. None while urgent help is on
  const { t, lang } = useI18n();
  const person = useOutdoorPerson();
  const { profile } = person;
  const aqi = localAir(profile.homeArea).aqi;
  const meter = evaluateMeter({ ...person, aqi });
  const urgent = state.emergency || meter.urgent;
  const carry = [
    carryToday({ profile, aqi, level: meter.level.id, outdoor: outdoorToday(person), urgent }),
    carryTomorrow({ profile, tomorrow: tomorrowFor(profile), urgent }),
  ].filter((r) => r != null);

  return (
    <>
      <PlanHeader />
      <Stagger className="grid gap-5 lg:grid-cols-3">
        <StaggerItem className="lg:col-span-3">
          <Card className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-4">
              <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-secondary text-primary">
                <Target className="size-6" />
              </span>
              <div>
                <div className="text-sm text-muted-foreground">Your goal · from Dr. Farhana</div>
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
            <TaskProgressBar className="mb-5" label="Morning check-ins" done={bar.done} total={bar.total} />
            <ul className="flex flex-col gap-2.5">
              {today.tasks.map((t) => (
                <TaskRow key={t.id} task={t} paused={paused} />
              ))}
            </ul>
          </Card>
        </StaggerItem>

        <StaggerItem className="flex flex-col gap-5">
          <AiSuggestionCard paused={paused} />

          {carry.length > 0 && (
            <Card>
              <CardTitle icon={Backpack}>{t.health.today.carry.title}</CardTitle>
              <ul className="flex flex-col gap-2 text-base">
                {carry.map((r) => (
                  <li key={r.en} className="rounded-xl bg-muted p-3">{r[lang]}</li>
                ))}
              </ul>
            </Card>
          )}

          <Card>
            <CardTitle icon={PillIcon}>Take reminders</CardTitle>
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
