"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion } from "motion/react";
import { Siren, Phone, Hospital, BellRing, CheckCircle2, PauseCircle } from "lucide-react";
import { Btn } from "@/components/kit";
import { SampleDataBadge } from "@/components/SampleDataBadge";
import { useDemo } from "@/lib/demo-store";
import misc from "@/data/misc.json";

export default function EmergencyPage() {
  const { update, loaded } = useDemo();
  const home = usePathname().startsWith("/dashboard") ? "/dashboard" : "/";
  const [notified, setNotified] = useState(false);

  // Opening this screen pauses tasks and points.
  useEffect(() => {
    if (loaded) update((s) => (s.emergency ? s : { ...s, emergency: true }));
  }, [loaded, update]);

  return (
    <div className="mx-auto flex max-w-2xl flex-col gap-5 px-4 py-8 sm:px-0">
      <motion.div
        initial={{ scale: 0.96, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        className="flex flex-col gap-5 rounded-3xl bg-red-600 p-6 text-white shadow-soft sm:p-8"
      >
        <div className="flex items-center justify-between gap-3">
          <span className="flex items-center gap-3 text-2xl font-bold">
            <motion.span animate={{ scale: [1, 1.15, 1] }} transition={{ repeat: Infinity, duration: 1.4 }}>
              <Siren className="size-8" />
            </motion.span>
            Urgent help
          </span>
          <SampleDataBadge className="border-white/50 bg-white/15 text-white" />
        </div>
        <p className="text-lg leading-relaxed font-medium">{misc.messages.emergency}</p>
        <a href="tel:999" className="flex h-16 items-center justify-center gap-3 rounded-2xl bg-white text-xl font-bold text-red-700 transition-transform hover:scale-[1.01]">
          <Phone className="size-6" /> Call 999
        </a>
        <button
          type="button"
          onClick={() => setNotified(true)}
          className="flex h-12 items-center justify-center gap-2 rounded-2xl bg-white/20 font-semibold hover:bg-white/30"
        >
          {notified ? <><CheckCircle2 className="size-5" /> Emergency contact notified (demo)</> : <><BellRing className="size-5" /> Notify my emergency contact</>}
        </button>
      </motion.div>

      <div className="rounded-2xl bg-card p-5 shadow-soft">
        <h2 className="mb-3 flex items-center gap-2 font-semibold"><Hospital className="size-5 text-red-600" /> Nearest hospitals (sample)</h2>
        <ul className="flex flex-col gap-2 text-sm">
          {misc.hospitals.map((h) => (
            <li key={h.name} className="flex justify-between rounded-xl bg-muted p-3">
              <span>{h.name}</span>
              <span className="text-muted-foreground">{h.distance}</span>
            </li>
          ))}
        </ul>
      </div>

      <div className="flex flex-col gap-3 rounded-2xl bg-card p-5 text-sm shadow-soft">
        <span className="flex items-center gap-2 text-muted-foreground"><PauseCircle className="size-4" /> Tasks, points and reviews are paused while urgent guidance is shown.</span>
        <div className="flex flex-wrap gap-2">
          <Btn variant="outline" onClick={() => update((s) => ({ ...s, emergency: false }))}>I&apos;m safe now: resume</Btn>
          <Link href={home} className="inline-flex h-11 items-center px-2 text-sm font-medium text-primary">Back to Home</Link>
        </div>
      </div>
    </div>
  );
}
