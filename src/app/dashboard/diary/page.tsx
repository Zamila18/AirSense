"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Smile, Frown, Siren, NotebookPen, LineChart as LineIcon, CheckCircle2, Lightbulb } from "lucide-react";
import { TrendChart, BarTrend, AQI_SERIES, AQI_THRESHOLD } from "@/components/charts";
import { Card, CardTitle, PageHeader, Chip, Field, inputClass, Btn, Notice, Stagger, StaggerItem } from "@/components/kit";
import { useDemo } from "@/lib/demo-store";
import misc from "@/data/misc.json";

type Choice = "usual" | "uncomfortable" | "severe";

const SYMPTOMS = { key: "symptoms", label: "Symptoms noted", color: "var(--chart-4)" };

export default function DiaryPage() {
  const router = useRouter();
  const { update } = useDemo();
  const [choice, setChoice] = useState<Choice | null>(null);
  const [symptoms, setSymptoms] = useState<string[]>([]);
  const [exposed, setExposed] = useState(false);
  const [peak, setPeak] = useState("");
  const [note, setNote] = useState("");
  const [saved, setSaved] = useState(false);
  const [hover, setHover] = useState<number | null>(null); // shared by the two charts

  const pick = (c: Choice) => {
    if (c === "severe") {
      update((s) => ({ ...s, emergency: true }));
      router.push("/dashboard/emergency");
      return;
    }
    setChoice(c);
  };

  const options = [
    // Grey with black icons, as on Home (DESIGN.md #30); "Very hard" opens urgent help, so its icon is red
    { id: "usual" as const, label: "Breathing as usual", icon: Smile, cls: "bg-muted text-foreground border-foreground" },
    { id: "uncomfortable" as const, label: "Uncomfortable", icon: Frown, cls: "bg-muted text-foreground border-foreground" },
    { id: "severe" as const, label: "Very hard to breathe", icon: Siren, cls: "bg-muted text-red-600 border-red-600" },
  ];

  return (
    <>
      <PageHeader title="Check-in & diary" subtitle="A quick daily note helps you and your doctor see how air affects your breathing." />
      <Stagger className="grid gap-5 lg:grid-cols-2">
        <StaggerItem>
          <Card className="h-full">
            <CardTitle icon={NotebookPen}>Today&apos;s check-in</CardTitle>
            {saved ? (
              <Notice tone="leaf" icon={CheckCircle2}>
                Saved. Every check-in gets the same credit, whether breathing was good or bad.{" "}
                <button type="button" className="font-medium underline" onClick={() => setSaved(false)}>Edit</button>
              </Notice>
            ) : (
              <div className="flex flex-col gap-5">
                <div className="grid gap-3 sm:grid-cols-3">
                  {options.map(({ id, label, icon: Icon, cls }) => (
                    <button
                      key={id}
                      type="button"
                      aria-pressed={choice === id}
                      onClick={() => pick(id)}
                      className={`flex flex-col items-center gap-2 rounded-2xl border-2 p-4 text-sm font-medium transition-colors ${choice === id ? cls : "border-transparent bg-muted ring-1 ring-foreground/[0.07]"}`}
                    >
                      <Icon className="size-7" /> <span className="text-foreground">{label}</span>
                    </button>
                  ))}
                </div>
                <div className="flex flex-col gap-2">
                  <span className="text-sm font-medium">Any symptoms?</span>
                  <div className="flex flex-wrap gap-2">
                    {misc.symptoms.map((s) => (
                      <Chip key={s} active={symptoms.includes(s)} onClick={() => setSymptoms((l) => (l.includes(s) ? l.filter((x) => x !== s) : [...l, s]))}>{s}</Chip>
                    ))}
                  </div>
                </div>
                <label className="flex items-center justify-between gap-3 rounded-xl bg-muted p-3 text-sm">
                  <span>I was near dust or smoke today</span>
                  <input type="checkbox" className="size-5 accent-[var(--primary)]" checked={exposed} onChange={(e) => setExposed(e.target.checked)} />
                </label>
                <Field label="Peak flow (optional)" hint="Personal best 400 L/min">
                  <input className={inputClass} inputMode="numeric" placeholder="e.g. 340" value={peak} onChange={(e) => setPeak(e.target.value)} />
                </Field>
                <Field label="Note (optional)">
                  <textarea className={inputClass} rows={2} value={note} onChange={(e) => setNote(e.target.value)} />
                </Field>
                <Btn size="lg" className="glaze" disabled={!choice} onClick={() => { update((s) => ({ ...s, checkInToday: choice as "usual" | "uncomfortable" })); setSaved(true); }}>
                  Save check-in
                </Btn>
              </div>
            )}
          </Card>
        </StaggerItem>

        <StaggerItem>
          <Card className="h-full">
            <CardTitle icon={LineIcon}>This week: symptoms and AQI</CardTitle>
            <div className="flex flex-col gap-4">
              <TrendChart
                syncId="diary"
                data={misc.diaryWeek}
                xKey="day"
                height={150}
                hideX
                band
                caption="Local AQI"
                series={[AQI_SERIES]}
                tipSeries={[SYMPTOMS]}
                domain={[0, 200]}
                ticks={[0, 100, 200]}
                threshold={AQI_THRESHOLD}
                onActive={setHover}
              />
              <BarTrend
                syncId="diary"
                data={misc.diaryWeek}
                xKey="day"
                height={130}
                silent
                caption="Symptoms noted"
                series={SYMPTOMS}
                domain={[0, 4]}
                ticks={[0, 2, 4]}
                xTickFormat={(v) => v.split(" ")[0]}
                active={hover}
                onActive={setHover}
              />
            </div>
            <Notice icon={Lightbulb} className="mt-3">
              Insight: you noted symptoms on 4 of the 5 days when AQI was 138 or higher, and on none of the cleaner days (AQI 118–128). Share this with your doctor.
            </Notice>
          </Card>
        </StaggerItem>
      </Stagger>
    </>
  );
}
