"use client";

import { useState } from "react";
import Link from "next/link";
import { motion } from "motion/react";
import { Camera, MapPin, CheckCircle2, ArrowLeft, Construction, Flame, Car, Factory, HelpCircle, X, LocateFixed } from "lucide-react";
import { Card, CardTitle, PageHeader, Field, inputClass, Btn, BtnLink, Notice } from "@/components/kit";
import { ReportTimeline } from "@/components/reports";
import { useDemo } from "@/lib/demo-store";
import reports from "@/data/reports.json";

const ICONS: Record<string, React.ComponentType<{ className?: string }>> = {
  dust: Construction,
  burning: Flame,
  smoke: Car,
  industry: Factory,
  other: HelpCircle,
};

export default function NewReportPage() {
  const { state, update } = useDemo();
  const [category, setCategory] = useState("burning");
  const [photo, setPhoto] = useState<string | null>(null);
  const [location, setLocation] = useState("Krishi Market back road, Mohammadpur");
  const [note, setNote] = useState("");
  const [submittedId, setSubmittedId] = useState<string | null>(null);

  const submit = () => {
    // Sample tracking IDs continue after the sample reports. Nothing leaves the browser.
    const id = `AS-2026-${String(200 + state.myReports.length).padStart(6, "0")}`;
    const label = reports.categories.find((c) => c.id === category)!.label;
    update((s) => ({
      ...s,
      myReports: [{ id, category: label, location, note, submitted: "Today, just now" }, ...s.myReports],
    }));
    setSubmittedId(id);
  };

  if (submittedId) {
    return (
      <>
        <PageHeader title="Report sent" subtitle="Thank you for helping clean Dhaka's air." />
        <div className="grid gap-5 lg:grid-cols-2">
          <Card className="flex flex-col items-center gap-3 py-10 text-center">
            <motion.span initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: "spring", stiffness: 260, damping: 14 }}>
              <CheckCircle2 className="size-16 text-primary" />
            </motion.span>
            <div className="text-sm text-muted-foreground">Your tracking ID</div>
            <div className="font-mono text-2xl font-semibold">{submittedId}</div>
            <p className="max-w-sm text-sm text-muted-foreground">
              Sample: in the real app, reports are checked and forwarded to the right team, such as the city corporation waste team.
            </p>
            <div className="flex gap-2">
              <BtnLink href="/dashboard/reports">My reports</BtnLink>
              <Btn variant="outline" onClick={() => { setSubmittedId(null); setPhoto(null); setNote(""); }}>Report another</Btn>
            </div>
          </Card>
          <Card>
            <CardTitle icon={CheckCircle2}>What happens next</CardTitle>
            <ReportTimeline step={0} events={[{ label: "Submitted", date: "Today, just now" }]} />
          </Card>
        </div>
      </>
    );
  }

  return (
    <>
      <Link href="/dashboard/reports" className="mb-4 inline-flex items-center gap-1 text-sm font-medium text-primary"><ArrowLeft className="size-4" /> My reports</Link>
      <PageHeader title="Report pollution" subtitle="Takes under a minute. Pick what you see, add a photo and where it is." />
      <div className="grid gap-5 lg:grid-cols-2">
        <Card>
          <CardTitle>1. What do you see?</CardTitle>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            {reports.categories.map((c) => {
              const Icon = ICONS[c.id];
              const active = category === c.id;
              return (
                <button
                  key={c.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setCategory(c.id)}
                  className={`flex flex-col items-center gap-2 rounded-2xl border-2 p-4 text-center text-sm font-medium transition-colors ${active ? "border-primary bg-secondary" : "border-transparent bg-muted hover:border-primary/40"}`}
                >
                  <Icon className={`size-7 ${active ? "text-primary" : "text-muted-foreground"}`} />
                  {c.label}
                </button>
              );
            })}
          </div>
        </Card>

        <Card className="flex flex-col gap-4">
          <CardTitle className="mb-0">2. Photo, place and note</CardTitle>
          {photo ? (
            <div className="relative">
              {/* eslint-disable-next-line @next/next/no-img-element -- local preview of the user's own file */}
              <img src={photo} alt="Your photo preview" className="aspect-video w-full rounded-2xl object-cover" />
              <button type="button" onClick={() => setPhoto(null)} className="absolute top-2 right-2 grid size-8 place-items-center rounded-full bg-black/60 text-white" aria-label="Remove photo">
                <X className="size-4" />
              </button>
            </div>
          ) : (
            <label className="flex cursor-pointer flex-col items-center gap-2 rounded-2xl border-2 border-dashed p-8 text-sm text-muted-foreground transition-colors hover:border-primary hover:text-foreground">
              <Camera className="size-8" />
              Add a photo
              <span className="text-xs">Preview only: the photo stays on your device in this demo</span>
              <input
                type="file"
                accept="image/*"
                className="sr-only"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) setPhoto(URL.createObjectURL(f));
                }}
              />
            </label>
          )}
          <Field label="Location">
            <div className="flex gap-2">
              <div className="relative flex-1">
                <MapPin className="absolute top-3 left-3 size-4 text-muted-foreground" />
                <input className={`${inputClass} pl-9`} value={location} onChange={(e) => setLocation(e.target.value)} />
              </div>
              <Btn variant="outline" aria-label="Use my area" onClick={() => setLocation("Near you, Mohammadpur (sample)")}><LocateFixed /></Btn>
            </div>
          </Field>
          <Field label="Note (optional)">
            <textarea className={inputClass} rows={2} placeholder="e.g. Burning every evening around 7 PM" value={note} onChange={(e) => setNote(e.target.value)} />
          </Field>
          <Notice>Reports are about places, not people. Don&apos;t include faces or number plates.</Notice>
          <Btn size="lg" onClick={submit} disabled={!location.trim()}>Submit report</Btn>
        </Card>
      </div>
    </>
  );
}
