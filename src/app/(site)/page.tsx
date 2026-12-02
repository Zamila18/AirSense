"use client";

import Link from "next/link";
import { motion } from "motion/react";
import {
  ArrowRight, Gauge, CalendarRange, HeartPulse, Megaphone, Video, MessageCircle, Stethoscope, Building2, User, Target, ShieldCheck,
  Siren, CheckCircle2,
} from "lucide-react";
import { Section, SectionHeading, Reveal } from "@/components/site";
import { ChromaticBase } from "@/components/LiquidGlass";
import { Card } from "@/components/kit";
import { LevelPill } from "@/components/DangerMeter";
import { TaskProgressBar, ActivityProgressBar, PointsBar } from "@/components/ProgressBars";
import { SampleDataBadge } from "@/components/SampleDataBadge";
import { computeEffectiveAqi } from "@/lib/risk";
import { aqiHex, aqiCategory } from "@/lib/levels";
import rules from "@/data/risk-rules.json";
import aqiData from "@/data/aqi.json";

const AQI = aqiData.today.aqi;
const PEOPLE = [
  { label: "Healthy adult", factor: rules.demoProfiles.healthyAdult.healthFactor },
  { label: "Child", factor: rules.demoProfiles.child.healthFactor },
  { label: "Asthma patient", factor: rules.demoProfiles.asthmaPatient.healthFactor },
].map((p) => ({ ...p, r: computeEffectiveAqi({ aqi: AQI, healthFactor: p.factor }) }));

const FEATURES = [
  { icon: Gauge, title: "Personal Danger Meter", text: "One AQI number, six personal levels. See what today's air means for your body, activity and mask." },
  { icon: CalendarRange, title: "Forecast & risk calendar", text: "Seven days ahead with a likely range, and a 30-day calendar of unhealthy-day chances." },
  { icon: HeartPulse, title: "Doctor-guided breathing plan", text: "A 30-day plan set by your doctor, with clear progress bars and a Day-30 check-up." },
  { icon: Megaphone, title: "Report pollution", text: "Photo-report dust, smoke or burning waste, and follow it until it's cleaned up." },
  { icon: Video, title: "Video doctors", text: "Book a chest specialist in Bangla or English and share your air-health summary." },
  { icon: MessageCircle, title: "Bangla/English assistant", text: "Ask about masks, timing or PM2.5 in your own language, with sources." },
];

const AUDIENCES = [
  { icon: User, title: "For people & families", text: "Asthma, COPD or just a cough that won't go away: get a plan that fits you.", href: "/signup?as=user", cta: "Create free account" },
  { icon: Stethoscope, title: "For doctors", text: "Set 30-day breathing plans, review checkpoints and see air exposure beside symptoms.", href: "/for-doctors", cta: "How it works for doctors" },
  { icon: Building2, title: "For organizations", text: "City teams and clean-up partners get ranked hotspots from citizen reports.", href: "/for-organizations", cta: "How it works for organizations" },
];

export default function LandingPage() {
  return (
    <>
      {/* Hero */}
      <div className="relative -mt-22 overflow-hidden pt-22">
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(60%_50%_at_80%_10%,color-mix(in_oklch,var(--primary)_14%,transparent),transparent)]" />
        {/* Vivid base the liquid-glass navbar refracts */}
        <ChromaticBase className="h-72 dark:opacity-45" />
        <div className="pointer-events-none absolute -top-24 left-1/4 h-56 w-152 rounded-full bg-linear-to-r from-teal-300/30 via-sky-300/25 to-violet-300/25 blur-3xl dark:from-teal-500/15 dark:via-sky-500/10 dark:to-violet-500/15" />
        <div className="pointer-events-none absolute -top-16 right-10 size-72 rounded-full bg-fuchsia-300/20 blur-3xl dark:bg-fuchsia-500/10" />
        <div className="pointer-events-none absolute -left-32 top-40 size-96 rounded-full bg-leaf/10 blur-3xl" />
        <div className="relative mx-auto grid max-w-7xl items-center gap-12 px-4 pt-14 pb-20 sm:px-6 lg:grid-cols-2 lg:pt-24 lg:pb-28">
          <motion.div initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }} className="flex flex-col gap-6">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-2 rounded-full border bg-card px-3 py-1 text-xs font-semibold shadow-soft">
                <span className="size-2 rounded-full bg-leaf" /> Personal air-health for Dhaka
              </span>
              <SampleDataBadge />
            </div>
            <h1 className="text-5xl leading-[1.05] font-semibold tracking-tight sm:text-6xl">
              Same air.
              <br />
              <span className="bg-linear-to-r from-primary to-teal-400 bg-clip-text text-transparent">Different risk.</span>
              <br />
              Know yours.
            </h1>
            <p className="max-w-xl text-lg text-muted-foreground">
              Everyone in Dhaka sees the same AQI, but a child with asthma and a healthy jogger face very different danger. AirSense BD turns today&apos;s air into a personal
              level and a short plan you can act on.
            </p>
            <div className="flex flex-wrap gap-3">
              <Link href="/live" className="inline-flex h-12 items-center gap-2 rounded-full bg-primary px-6 font-semibold text-primary-foreground shadow-soft transition-transform hover:-translate-y-0.5">
                See today&apos;s air <ArrowRight className="size-4" />
              </Link>
              <Link href="/signup" className="inline-flex h-12 items-center rounded-full border bg-card px-6 font-semibold transition-colors hover:bg-muted">
                Create free account
              </Link>
            </div>
            <p className="text-sm text-muted-foreground">Health information, not a diagnosis.</p>
          </motion.div>

          {/* Hero visual: the same AQI for three people */}
          <motion.div initial={{ opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.7, delay: 0.15, ease: [0.22, 1, 0.36, 1] }} className="relative">
            <div className="rounded-[2rem] border bg-card p-6 shadow-2xl sm:p-8">
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-sm text-muted-foreground">Mohammadpur · now</div>
                  <div className="text-xs text-muted-foreground">{aqiData.today.station}</div>
                </div>
                <div className="text-right">
                  <div className="text-5xl font-bold tabular-nums" style={{ color: aqiHex(AQI) }}>{AQI}</div>
                  <div className="text-xs font-medium text-muted-foreground">{aqiCategory(AQI).label}</div>
                </div>
              </div>
              <div className="my-6 h-px bg-border" />
              <div className="mb-3 text-sm font-medium">What AQI {AQI} means for…</div>
              <ul className="flex flex-col gap-3">
                {PEOPLE.map((p, i) => (
                  <motion.li
                    key={p.label}
                    initial={{ opacity: 0, x: 20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: 0.4 + i * 0.12 }}
                    className="flex items-center justify-between gap-3 rounded-2xl bg-muted px-4 py-3"
                  >
                    <div>
                      <div className="font-medium">{p.label}</div>
                      <div className="text-xs text-muted-foreground tabular-nums">{AQI} × {p.factor.toFixed(2)} = {p.r.effectiveAqi}</div>
                    </div>
                    <LevelPill level={p.r.level} />
                  </motion.li>
                ))}
              </ul>
            </div>
            <motion.div
              animate={{ y: [0, -8, 0] }}
              transition={{ repeat: Infinity, duration: 5, ease: "easeInOut" }}
              className="absolute -bottom-6 -left-4 hidden items-center gap-3 rounded-2xl border bg-card px-4 py-3 shadow-xl sm:flex"
            >
              <ShieldCheck className="size-5 text-primary" />
              <div className="text-sm">
                <div className="font-semibold">Fitted N95 on?</div>
                <div className="text-xs text-muted-foreground">Severe → High for asthma</div>
              </div>
            </motion.div>
          </motion.div>
        </div>
      </div>

      {/* Features */}
      <div className="border-y bg-muted/40">
        <Section>
          <SectionHeading eyebrow="What you get" title="Everything between the AQI number and what to do next" />
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {FEATURES.map(({ icon: Icon, title, text }, i) => (
              <Reveal key={title} delay={i * 0.05}>
                <Card className="h-full transition-transform hover:-translate-y-1">
                  <span className="mb-4 grid size-12 place-items-center rounded-2xl bg-secondary text-primary"><Icon className="size-6" /></span>
                  <h3 className="mb-1 text-lg font-semibold">{title}</h3>
                  <p className="text-sm text-muted-foreground">{text}</p>
                </Card>
              </Reveal>
            ))}
          </div>
        </Section>
      </div>

      {/* Breathing plan highlight */}
      <Section>
        <div className="grid items-center gap-12 lg:grid-cols-2">
          <div>
            <SectionHeading
              eyebrow="My Breathing & Progress"
              title="A 30-day plan with your doctor, not a guessing game"
              sub="Your doctor records where you are, sets a goal and assigns manageable tasks. You see exactly what's done; your doctor judges how your breathing is improving."
            />
            <ul className="flex flex-col gap-3 text-sm">
              {[
                "Progress bars count tasks done, never your health.",
                "A missed task is never treated as getting worse.",
                "Optional green activities earn points toward a free follow-up.",
                "Urgent breathing problems always come first.",
              ].map((x) => (
                <li key={x} className="flex items-start gap-3"><CheckCircle2 className="mt-0.5 size-5 shrink-0 text-primary" /> {x}</li>
              ))}
            </ul>
            <Link href="/how-it-works" className="mt-6 inline-flex items-center gap-2 font-semibold text-primary">See how it works <ArrowRight className="size-4" /></Link>
          </div>
          <Reveal>
            <Card className="flex flex-col gap-6 p-6 sm:p-8">
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-sm text-muted-foreground">Nadia (fictional) · Day 30</div>
                  <div className="text-lg font-semibold">Level 3 · Steady</div>
                </div>
                <span className="grid size-11 place-items-center rounded-2xl bg-secondary text-primary"><Target className="size-5" /></span>
              </div>
              <TaskProgressBar label="Doctor-assigned tasks" done={180} total={210} detail="180 of 210 tasks completed · 86%" />
              <ActivityProgressBar label="Personal environmental goal" done={6} total={6} />
              <PointsBar earned={110} needed={100} />
            </Card>
          </Reveal>
        </div>
      </Section>

      {/* Audiences */}
      <div className="border-y bg-muted/40">
        <Section>
          <SectionHeading eyebrow="Who it's for" title="Built for everyone who breathes Dhaka's air" center />
          <div className="grid gap-5 md:grid-cols-3">
            {AUDIENCES.map(({ icon: Icon, title, text, href, cta }, i) => (
              <Reveal key={title} delay={i * 0.08}>
                <Card className="flex h-full flex-col gap-3">
                  <span className="grid size-12 place-items-center rounded-2xl bg-primary text-primary-foreground"><Icon className="size-6" /></span>
                  <h3 className="text-lg font-semibold">{title}</h3>
                  <p className="flex-1 text-sm text-muted-foreground">{text}</p>
                  <Link href={href} className="inline-flex items-center gap-2 text-sm font-semibold text-primary">{cta} <ArrowRight className="size-4" /></Link>
                </Card>
              </Reveal>
            ))}
          </div>
        </Section>
      </div>

      {/* SDG band + CTA */}
      <Section>
        <div className="relative overflow-hidden rounded-[2rem] bg-linear-to-br from-teal-600 to-primary p-8 text-primary-foreground sm:p-12">
          <div className="pointer-events-none absolute -top-20 -right-20 size-72 rounded-full bg-white/10 blur-2xl" />
          <div className="relative grid items-center gap-8 lg:grid-cols-[1.4fr_1fr]">
            <div className="flex flex-col gap-4">
              <span className="text-sm font-semibold tracking-wide uppercase opacity-80">Our goal</span>
              <h2 className="text-3xl font-semibold tracking-tight sm:text-4xl">Fewer illnesses from polluted air, and cleaner air for the whole city.</h2>
              <div className="flex flex-wrap gap-2 text-sm">
                <span className="rounded-full bg-white/15 px-3 py-1">SDG 3.9 · Health</span>
                <span className="rounded-full bg-white/15 px-3 py-1">SDG 11.6 · City air quality</span>
              </div>
            </div>
            <div className="flex flex-col gap-3 sm:flex-row lg:flex-col">
              <Link href="/signup" className="inline-flex h-12 items-center justify-center rounded-full bg-white px-6 font-semibold text-teal-800">Create free account</Link>
              <Link href="/emergency" className="inline-flex h-12 items-center justify-center gap-2 rounded-full bg-white/15 px-6 font-semibold"><Siren className="size-4" /> Need urgent help?</Link>
            </div>
          </div>
        </div>
      </Section>
    </>
  );
}
