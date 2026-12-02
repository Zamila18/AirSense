"use client";

import Link from "next/link";
import { UserPlus, Gauge, ClipboardList, Flag, Stethoscope, ArrowRight, ShieldCheck, Ban, HeartHandshake, Siren } from "lucide-react";
import { PageHero, Section, SectionHeading, Reveal } from "@/components/site";
import { Card } from "@/components/kit";

const STEPS = [
  { icon: UserPlus, title: "Tell us a little about you", text: "Your area and age group, and if you like, your condition, triggers and the medicine your doctor prescribed. Everything is optional." },
  { icon: Gauge, title: "See your Personal Danger Meter", text: "Live AQI × your health factor × what you're doing × your protection = a level from Safe to Emergency, with a short action plan." },
  { icon: Stethoscope, title: "Start a plan with your doctor", text: "At the first consultation your doctor records your breathing, findings and a 30-day goal, then assigns a manageable set of tasks." },
  { icon: ClipboardList, title: "Do your daily tasks", text: "Mark each task done, explain why you missed it, or leave a question for your doctor. Progress bars show exactly what's done." },
  { icon: Flag, title: "Checkpoints along the way", text: "Your doctor reviews your entries, writes feedback and moves you up, adjusts tasks or adds a new set." },
  { icon: ShieldCheck, title: "Day-30 check-up", text: "Your starting record and new report side by side, with local AQI for the same dates. Your doctor approves any change to your meter." },
];

const PROMISES = [
  { icon: Stethoscope, title: "Your doctor assesses improvement", text: "Progress bars show task completion, not health status." },
  { icon: Ban, title: "Missed tasks are not deterioration", text: "Concern only rises from worsening symptoms or medical findings." },
  { icon: HeartHandshake, title: "Care is never blocked by points", text: "Free follow-ups depend on a funded clinic partnership. You can seek care at any time." },
  { icon: Siren, title: "Urgent guidance comes first", text: "Severe breathing difficulty shows urgent help immediately, ahead of tasks, points or reviews." },
];

export default function HowItWorksPage() {
  return (
    <>
      <PageHero eyebrow="How it works" title="From one AQI number to a plan that fits you" sub="AirSense BD combines live and forecast air quality with your health profile, and connects you with doctors when you need more." />
      <Section>
        <ol className="relative grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {STEPS.map(({ icon: Icon, title, text }, i) => (
            <Reveal key={title} delay={i * 0.05}>
              <Card className="relative h-full">
                <span className="absolute top-5 right-5 text-5xl font-bold text-muted tabular-nums">{i + 1}</span>
                <span className="mb-4 grid size-12 place-items-center rounded-2xl bg-secondary text-primary"><Icon className="size-6" /></span>
                <h3 className="mb-1 text-lg font-semibold">{title}</h3>
                <p className="text-sm text-muted-foreground">{text}</p>
              </Card>
            </Reveal>
          ))}
        </ol>
      </Section>
      <div className="border-y bg-muted/40">
        <Section>
          <SectionHeading eyebrow="Our promises" title="Fair and safe, by design" center />
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {PROMISES.map(({ icon: Icon, title, text }, i) => (
              <Reveal key={title} delay={i * 0.05}>
                <Card className="h-full">
                  <Icon className="mb-3 size-6 text-primary" />
                  <h3 className="mb-1 font-semibold">{title}</h3>
                  <p className="text-sm text-muted-foreground">{text}</p>
                </Card>
              </Reveal>
            ))}
          </div>
        </Section>
      </div>
      <Section className="flex flex-col items-center gap-4 text-center">
        <h2 className="text-3xl font-semibold tracking-tight">Ready to see your level?</h2>
        <div className="flex flex-wrap justify-center gap-3">
          <Link href="/live" className="inline-flex h-12 items-center gap-2 rounded-full bg-primary px-6 font-semibold text-primary-foreground">Try the Danger Meter <ArrowRight className="size-4" /></Link>
          <Link href="/signup" className="inline-flex h-12 items-center rounded-full border px-6 font-semibold">Create free account</Link>
        </div>
      </Section>
    </>
  );
}
