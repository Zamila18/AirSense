"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Smile, Frown, Siren, NotebookPen, LineChart as LineIcon, CheckCircle2, Lightbulb } from "lucide-react";
import { ComposedChart, Bar, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, Legend } from "recharts";
import { Card, CardTitle, PageHeader, Chip, Field, inputClass, Btn, Notice, Stagger, StaggerItem } from "@/components/kit";
import { useDemo } from "@/lib/demo-store";
import misc from "@/data/misc.json";

type Choice = "usual" | "uncomfortable" | "severe";

export default function DiaryPage() {
  const router = useRouter();
  const { update } = useDemo();
  const [choice, setChoice] = useState<Choice | null>(null);
  const [symptoms, setSymptoms] = useState<string[]>([]);
  const [exposed, setExposed] = useState(false);
  const [peak, setPeak] = useState("");
  const [note, setNote] = useState("");
  const [saved, setSaved] = useState(false);

  const pick = (c: Choice) => {
    if (c === "severe") {
      update((s) => ({ ...s, emergency: true }));
      router.push("/dashboard/emergency");
      return;
    }
    setChoice(c);
  };

  const options = [
    { id: "usual" as const, label: "Breathing as usual", icon: Smile, cls: "bg-leaf/10 text-leaf border-leaf" },
    { id: "uncomfortable" as const, label: "Uncomfortable", icon: Frown, cls: "bg-amber-500/10 text-amber-600 border-amber-500" },
    { id: "severe" as const, label: "Very hard to breathe", icon: Siren, cls: "bg-red-500/10 text-red-600 border-red-600" },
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
                      className={`flex flex-col items-center gap-2 rounded-2xl border-2 p-4 text-sm font-medium transition-colors ${choice === id ? cls : "border-transparent bg-muted"}`}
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
                <Btn size="lg" disabled={!choice} onClick={() => { update((s) => ({ ...s, checkInToday: choice as "usual" | "uncomfortable" })); setSaved(true); }}>
                  Save check-in
                </Btn>
              </div>
            )}
          </Card>
        </StaggerItem>

        <StaggerItem>
          <Card className="h-full">
            <CardTitle icon={LineIcon}>This week: symptoms and AQI</CardTitle>
            <div className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <ComposedChart data={misc.diaryWeek} margin={{ left: -10, right: -10, top: 8 }}>
                  <XAxis dataKey="day" tick={{ fontSize: 10 }} stroke="var(--muted-foreground)" tickFormatter={(v: string) => v.split(" ")[0]} />
                  <YAxis yAxisId="s" allowDecimals={false} domain={[0, 4]} tick={{ fontSize: 11 }} stroke="var(--muted-foreground)" />
                  <YAxis yAxisId="a" orientation="right" domain={[0, 200]} tick={{ fontSize: 11 }} stroke="var(--muted-foreground)" />
                  <Tooltip contentStyle={{ borderRadius: 12, border: "none", background: "var(--popover)", color: "var(--popover-foreground)" }} />
                  <Legend wrapperStyle={{ fontSize: 12 }} />
                  <Bar yAxisId="s" dataKey="symptoms" name="Symptoms noted" fill="var(--chart-3)" radius={[6, 6, 0, 0]} />
                  <Line yAxisId="a" dataKey="aqi" name="Local AQI" stroke="var(--primary)" strokeWidth={2.5} dot={{ r: 3 }} />
                </ComposedChart>
              </ResponsiveContainer>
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
