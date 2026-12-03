"use client";

import { CalendarDays, MessageSquareQuote, ArrowUpCircle, ListPlus, MessageCircleQuestion, Info, BellRing } from "lucide-react";
import { Card, CardTitle, Pill, Notice, Stagger, StaggerItem } from "@/components/kit";
import { PlanHeader, DayGrid } from "@/components/plan";
import { TaskProgressBar } from "@/components/ProgressBars";
import { AirBreathingCard, HourlyTrendCard } from "@/components/trends";
import { planTotals } from "@/lib/plan";
import { useDemo, type CheckpointDecision } from "@/lib/demo-store";
import carePlan from "@/data/care-plan.json";
import today from "@/data/plan-today.json";

const DECISION_LABEL: Record<CheckpointDecision, string> = {
  moveUp: "Moved you up to the next level",
  adjust: "Adjusted your current tasks",
  newSet: "Assigned a new set of tasks",
  stay: "You stay at this level for now",
  seeSooner: "Asked to see you sooner",
};

const DOCTOR_REPLY =
  "On days near 200, take a covered ride instead of walking if you can, wear your N95, and keep your reliever with you as your action plan says. We'll look at this together at the Day-20 checkpoint.";

export default function PlanProgressPage() {
  const { state } = useDemo();
  const totals = planTotals();
  const myQuestions = today.tasks
    .map((t) => ({ task: t.title, entry: state.taskEntries[t.id] }))
    .filter((q) => q.entry?.status === "question");

  return (
    <>
      <PlanHeader subtitle="The whole month at a glance. Bars show tasks done, not health; Dr. Farhana assesses improvement at each review." />
      <Notice icon={Info} className="mb-5">
        Demo: this tab shows Nadia&apos;s complete sample month (Days 1–30) so judges can see the full story. Today is Day {carePlan.today}.
      </Notice>

      <Stagger className="grid gap-5 lg:grid-cols-5">
        {state.checkpoint && (
          <StaggerItem className="lg:col-span-5">
            <Notice tone="leaf" icon={BellRing}>
              <b>New from Dr. Farhana:</b> {DECISION_LABEL[state.checkpoint.decision]}.
              {state.checkpoint.feedback && <> “{state.checkpoint.feedback}”</>}
            </Notice>
          </StaggerItem>
        )}

        <StaggerItem className="lg:col-span-3">
          <Card className="h-full">
            <CardTitle icon={CalendarDays} action={<Pill tone="primary">Finished at Level 3 · Steady</Pill>}>
              30-day care plan
            </CardTitle>
            <TaskProgressBar
              label="All doctor-assigned tasks"
              done={totals.done}
              total={totals.total}
              detail={`${totals.done} of ${totals.total} tasks completed · ${totals.percent}%`}
              className="mb-6"
            />
            <DayGrid today={carePlan.today} />
          </Card>
        </StaggerItem>

        <StaggerItem className="lg:col-span-2">
          <Card className="h-full">
            <CardTitle icon={ListPlus}>Levels chosen by Dr. Farhana</CardTitle>
            <div className="flex flex-col gap-5">
              {carePlan.parts.map((p) => (
                <TaskProgressBar key={p.id} label={`${p.label} · Days ${p.days[0]}–${p.days[1]}`} done={p.done} total={p.total} />
              ))}
            </div>
          </Card>
        </StaggerItem>

        {/* The charts that left Home when it went "Today first" (owner, 4 Dec 2026: DESIGN.md #29) */}
        <StaggerItem className="lg:col-span-3">
          <AirBreathingCard className="h-full" />
        </StaggerItem>
        <StaggerItem className="lg:col-span-2">
          <HourlyTrendCard className="h-full" />
        </StaggerItem>

        <StaggerItem className="lg:col-span-3">
          <Card className="h-full">
            <CardTitle icon={MessageSquareQuote}>Checkpoint feedback</CardTitle>
            <div className="flex flex-col gap-4">
              {carePlan.checkpoints.filter((c) => "feedback" in c).map((c) => (
                <div key={c.day} className="rounded-2xl border p-4">
                  <div className="mb-2 flex flex-wrap items-center gap-2">
                    <Pill tone="primary">Checkpoint · Day {c.day}</Pill>
                    {c.decision === "levelUp" ? (
                      <Pill tone="leaf"><ArrowUpCircle className="size-3" /> Level up</Pill>
                    ) : (
                      <Pill tone="warn"><ListPlus className="size-3" /> Another set of 10 tasks</Pill>
                    )}
                  </div>
                  {"notes" in c && c.notes && <p className="mb-2 text-sm text-muted-foreground">{c.notes}</p>}
                  <p className="font-medium">“{c.feedback}” <span className="font-normal text-muted-foreground">– Dr. Farhana</span></p>
                  {"newSet" in c && c.newSet && (
                    <ul className="mt-3 flex flex-wrap gap-2 text-sm">
                      {c.newSet.map((t) => (
                        <li key={t.task} className="rounded-full bg-muted px-3 py-1">
                          {t.count} × {t.task}
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              ))}
              <div className="rounded-2xl border border-dashed p-4 text-sm text-muted-foreground">
                Day 30 · Doctor review with Dr. Farhana. See the Day-30 check-up tab.
              </div>
            </div>
          </Card>
        </StaggerItem>

        <StaggerItem className="lg:col-span-2">
          <Card className="h-full">
            <CardTitle icon={MessageCircleQuestion}>Your notes &amp; questions</CardTitle>
            <div className="flex flex-col gap-4 text-sm">
              {carePlan.missedReasons.map((m) => (
                <div key={m.day} className="rounded-2xl bg-muted p-4">
                  <div className="mb-1 text-xs font-medium text-muted-foreground">Missed-task reason · Day {m.day}</div>
                  “{m.text}”
                </div>
              ))}
              {carePlan.questions.map((q) => (
                <div key={q.day} className="flex flex-col gap-2">
                  <div className="self-end rounded-2xl rounded-br-md bg-ink p-3 text-ink-foreground">
                    <div className="mb-1 text-xs opacity-80">You · Day {q.day}</div>
                    {q.text}
                  </div>
                  <div className="rounded-2xl rounded-bl-md bg-secondary p-3 text-secondary-foreground">
                    <div className="mb-1 text-xs opacity-80">Dr. Farhana replied</div>
                    {DOCTOR_REPLY}
                  </div>
                </div>
              ))}
              {myQuestions.map((q) => (
                <div key={q.task} className="self-end rounded-2xl rounded-br-md bg-ink p-3 text-ink-foreground">
                  <div className="mb-1 text-xs opacity-80">You · Today</div>
                  {q.entry?.status === "question" && q.entry.text}
                  <div className="mt-1 text-xs opacity-80">Waiting for a reply</div>
                </div>
              ))}
            </div>
          </Card>
        </StaggerItem>
      </Stagger>
    </>
  );
}
