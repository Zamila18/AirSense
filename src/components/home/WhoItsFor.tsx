"use client";

// Homepage "Who it's for": three white cards with a colour glow and floating UI pieces.
// A light section like the others (owner, 3 Dec 2026: no dark switch here, same spacing).
// The doctor and organization cards carry the #for-doctors / #for-organizations anchors.
import Link from "next/link";
import { motion, useReducedMotion } from "motion/react";
import { ArrowRight, Camera, Flag, School, ShieldCheck } from "lucide-react";
import { Section, SectionHeading, Reveal, TINT, type GlowTone } from "@/components/site";
import { LevelPill } from "@/components/DangerMeter";
import { useL, useNum, useTx } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import reports from "@/data/reports.json";

const HOTSPOT = reports.hotspots[0];

/** A UI piece that drifts gently up and down (still when reduced motion is on). */
function Float({ className, delay = 0, children }: { className?: string; delay?: number; children: React.ReactNode }) {
  const reduce = useReducedMotion();
  return (
    <motion.div
      className={cn("absolute rounded-2xl bg-card p-3.5 text-sm shadow-[0_18px_40px_-18px_rgb(31_32_37/0.35)]", className)}
      animate={reduce ? undefined : { y: [0, -8, 0] }}
      transition={{ duration: 6, delay, repeat: Infinity, ease: "easeInOut" }}
    >
      {children}
    </motion.div>
  );
}

function Card({ id, tone, label, title, text, stage, children, delay }: {
  id?: string;
  tone: GlowTone;
  label: string;
  title: string;
  text: string;
  stage: React.ReactNode;
  children: React.ReactNode;
  delay: number;
}) {
  return (
    <Reveal delay={delay} className="h-full">
      <article
        id={id}
        className="flex h-full flex-col overflow-hidden rounded-[2rem]"
        // One very light solid colour, no glow (owner, 4 Dec 2026, DESIGN.md #22)
        style={{ backgroundColor: TINT[tone] }}
      >
        <div className="relative h-60 shrink-0">{stage}</div>
        <div className="flex flex-1 flex-col gap-3 p-7 pt-2 sm:p-8 sm:pt-2">
          <span className="eyebrow text-muted-foreground">{label}</span>
          <h3 className="text-card-title">{title}</h3>
          <p className="text-muted-foreground">{text}</p>
          <div className="mt-auto flex flex-wrap gap-2.5 pt-4">{children}</div>
        </div>
      </article>
    </Reveal>
  );
}

export function WhoItsFor() {
  const l = useL();
  const n = useNum();
  const tx = useTx();
  return (
    <Section flush aria-labelledby="who-title">
      <SectionHeading
        center
        eyebrow={l("Who it's for", "কাদের জন্য")}
        title={<span id="who-title">{l("One app for patients, doctors and the city", "রোগী, ডাক্তার আর পুরো শহরের জন্য একটাই অ্যাপ")}</span>}
        sub={l("Each person sees what they need, and nothing more.", "প্রত্যেকে দেখবেন শুধু নিজের দরকারি তথ্য, এর বেশি কিছু নয়।")}
      />
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        <Card
          tone="teal"
          delay={0}
          label={l("For you", "আপনার জন্য")}
          title={l("Your level, every day", "রোজ জানুন আপনার ঝুঁকি")}
          text={l(
            "Today's air, read for your body, with a short plan you can follow.",
            "আজকের বাতাস আপনার শরীরের জন্য কতটা ঝুঁকির, আর কী করবেন তার ছোট্ট একটা প্ল্যান।",
          )}
          stage={
            <>
              <Float className="top-10 left-7 w-48">
                <div className="text-xs text-muted-foreground">{l("Your risk score today", "আজ আপনার ঝুঁকির স্কোর")}</div>
                <div className="mt-1 flex items-center justify-between gap-2">
                  <span className="text-3xl font-semibold tracking-tight tabular-nums">{n(68)}<span className="text-base font-medium text-muted-foreground">/{n(100)}</span></span>
                  <LevelPill level="severe" className="px-2 py-0.5 text-xs" />
                </div>
              </Float>
              <Float delay={1.2} className="top-36 right-7 flex items-center gap-2">
                <ShieldCheck className="size-4 text-primary" /> {l("Fitted N95 outside", "বাইরে ঠিকমতো N95 পরুন")}
              </Float>
            </>
          }
        >
          <Link href="/signup" className="btn-ink">{l("Create free account", "ফ্রি অ্যাকাউন্ট খুলুন")} <ArrowRight className="size-4" /></Link>
        </Card>

        <Card
          id="for-doctors"
          tone="lilac"
          delay={0.08}
          label={l("For doctors", "ডাক্তারদের জন্য")}
          title={l("Guide breathing between visits", "দুই ভিজিটের মাঝেও রোগীর পাশে থাকুন")}
          text={l(
            "Set a 30-day plan, see air exposure beside symptoms, and decide at each checkpoint.",
            "৩০ দিনের প্ল্যান দিন, উপসর্গের পাশেই দেখুন রোগী কতটা দূষণে ছিলেন, আর প্রতিটা চেকপয়েন্টে সিদ্ধান্ত নিন।",
          )}
          stage={
            <>
              <Float className="top-10 left-7 w-52">
                <div className="text-xs text-muted-foreground">{l("30-day plan · tasks done", "৩০ দিনের প্ল্যান · কাজ শেষ")}</div>
                <div className="mt-1.5 font-semibold tabular-nums">{n("180 / 210 · 86%")}</div>
                <div className="mt-2 h-1.5 rounded-full bg-muted"><div className="h-full w-[86%] rounded-full bg-primary" /></div>
              </Float>
              <Float delay={1.2} className="top-38 right-7 flex items-center gap-2">
                <Flag className="size-4 text-primary" /> {l("Day 10: level up", "দিন ১০: পরের লেভেলে")}
              </Float>
            </>
          }
        >
          <Link href="/signup?as=doctor" className="btn-ink">{l("Join as a doctor", "ডাক্তার হিসেবে যোগ দিন")}</Link>
          <Link href="/login?as=doctor" className="btn-outline">{l("Log in", "লগ ইন")}</Link>
        </Card>

        <Card
          id="for-organizations"
          tone="red"
          delay={0.16}
          label={l("For organizations", "প্রতিষ্ঠানের জন্য")}
          title={l("Turn reports into cleaner air", "রিপোর্টকে কাজে লাগিয়ে বাতাস পরিষ্কার করুন")}
          text={l(
            "Citizen reports grouped into hotspots, ranked by people affected and nearby schools.",
            "নাগরিকদের রিপোর্ট মিলিয়ে তৈরি হটস্পট, কত মানুষ ভুগছেন আর কাছে স্কুল আছে কি না দেখে সাজানো।",
          )}
          stage={
            <>
              <Float className="top-10 left-7 w-56">
                <div className="text-xs text-muted-foreground">
                  {l(`Hotspot · ${HOTSPOT.priority} priority`, `হটস্পট · অগ্রাধিকার ${tx(HOTSPOT.priority)}`)}
                </div>
                <div className="mt-1 font-semibold">{tx(HOTSPOT.name)}</div>
                <div className="mt-1.5 flex items-center gap-1.5 text-xs text-muted-foreground">
                  {l(`${HOTSPOT.reports} reports`, `${n(HOTSPOT.reports)}টি রিপোর্ট`)}
                  {HOTSPOT.nearSchool && <><span aria-hidden>·</span><School className="size-3.5" /> {l("near a school", "স্কুলের কাছে")}</>}
                </div>
              </Float>
              <Float delay={1.2} className="top-38 right-7 flex items-center gap-2">
                <Camera className="size-4 text-primary" /> {l("Resolved with photo", "ছবিসহ সমাধান হয়েছে")}
              </Float>
            </>
          }
        >
          <Link href="/signup?as=org" className="btn-ink">{l("Register", "রেজিস্টার করুন")}</Link>
          <Link href="/login?as=org" className="btn-outline">{l("Log in", "লগ ইন")}</Link>
        </Card>
      </div>
      <p className="mt-10 text-center text-sm text-muted-foreground">
        {l(
          "Doctors are verified by the AirSense team (BMDC registration) before they can see patients.",
          "রোগী দেখার আগে AirSense টিম প্রত্যেক ডাক্তারের BMDC রেজিস্ট্রেশন যাচাই করে।",
        )}
      </p>
    </Section>
  );
}
