"use client";

import Link from "next/link";
import { ClipboardPlus, LineChart, Flag, BadgeCheck, Video, Gift, ArrowRight } from "lucide-react";
import { PageHero, Section, Reveal } from "@/components/site";
import { Card } from "@/components/kit";

const POINTS = [
  { icon: ClipboardPlus, title: "Start a 30-day plan in minutes", text: "Record the breathing condition, findings and a goal, then pick tasks, levels and checkpoint days." },
  { icon: LineChart, title: "See air exposure beside symptoms", text: "Daily check-ins and peak flow plotted with local AQI for the same dates. Missing days are clearly marked." },
  { icon: Flag, title: "Checkpoint decisions", text: "Move up, adjust tasks, assign a new set, stay, or see sooner, with feedback that goes straight to the patient." },
  { icon: BadgeCheck, title: "You approve every meter change", text: "After the Day-30 review, you approve the health-factor change that sets the patient's new level." },
  { icon: Video, title: "Video consultations", text: "Patients can share their air-health summary with consent before the call." },
  { icon: Gift, title: "Participating doctor programme", text: "Patients can redeem green points for a free follow-up with participating doctors, funded by partner clinics." },
];

export default function ForDoctorsPage() {
  return (
    <>
      <PageHero eyebrow="For doctors" title="Guide your patients' breathing between visits" sub="Assign the tasks, decide when to review, and see how Dhaka's air affects each patient.">
        <div className="flex flex-wrap gap-3 pt-2">
          <Link href="/signup?as=doctor" className="inline-flex h-12 items-center gap-2 rounded-full bg-primary px-6 font-semibold text-primary-foreground">Join as a doctor <ArrowRight className="size-4" /></Link>
          <Link href="/login?as=doctor" className="inline-flex h-12 items-center rounded-full border bg-card px-6 font-semibold">Doctor log in</Link>
        </div>
      </PageHero>
      <Section>
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {POINTS.map(({ icon: Icon, title, text }, i) => (
            <Reveal key={title} delay={i * 0.05}>
              <Card className="h-full">
                <span className="mb-4 grid size-12 place-items-center rounded-2xl bg-secondary text-primary"><Icon className="size-6" /></span>
                <h3 className="mb-1 text-lg font-semibold">{title}</h3>
                <p className="text-sm text-muted-foreground">{text}</p>
              </Card>
            </Reveal>
          ))}
        </div>
        <p className="mt-8 text-center text-sm text-muted-foreground">Doctors are verified by the AirSense admin team (BMDC registration) before they can see patients.</p>
      </Section>
    </>
  );
}
