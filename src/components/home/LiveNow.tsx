"use client";

// Homepage #live: only the AQI right now (owner, 3 Dec 2026: the homepage is an overview).
import Link from "next/link";
import { motion } from "motion/react";
import { ArrowRight, MapPin } from "lucide-react";
import { Section, SectionHeading, Reveal, GlowCard } from "@/components/site";
import { CountUp } from "@/components/dash";
import { aqiCategory, aqiHex, LEVEL_BAND, AQI_BN } from "@/lib/levels";
import { useL, useNum, useTx } from "@/lib/i18n";
import aqiData from "@/data/aqi.json";

const NOW = aqiData.today;
const SCALE_MAX = 300; // the bar shows 0–300; anything above sits at the end
const BAND = LEVEL_BAND;

export function LiveNow() {
  const l = useL();
  const n = useNum();
  const tx = useTx();
  const cat = aqiCategory(NOW.aqi);
  return (
    <Section id="live" flush>
      <div className="grid items-center gap-12 lg:grid-cols-[1fr_1.15fr] lg:gap-20">
        <div>
          <SectionHeading
            className="mb-8 lg:mb-10"
            eyebrow={l("Live air", "এখনকার বাতাস")}
            sample
            title={l(`The air in ${NOW.area}, right now`, `${tx(NOW.area)}ের বাতাস, এই মুহূর্তে`)}
            sub={l(
              "One number from the nearest station. Sign up to see what it means for your body, your plans and your mask.",
              "কাছের স্টেশন থেকে একটা সংখ্যা। সাইন আপ করলে জানবেন এটা আপনার শরীর, আজকের কাজকর্ম আর মাস্কের জন্য কী বোঝায়।",
            )}
          />
          <Link href="/signup" className="btn-ink">{l("See what it means for you", "আপনার জন্য এর মানে দেখুন")} <ArrowRight className="size-4" /></Link>
        </div>

        <Reveal>
          <GlowCard tone="orange" className="p-8 sm:p-12">
            <div className="flex flex-wrap items-center justify-between gap-3 text-sm text-muted-foreground">
              <span className="inline-flex items-center gap-1.5"><MapPin className="size-4" /> {tx(NOW.station)}</span>
              <span className="inline-flex items-center gap-2">
                <span className="relative flex size-2">
                  <span className="absolute inline-flex size-full animate-ping rounded-full bg-leaf opacity-60" />
                  <span className="relative inline-flex size-2 rounded-full bg-leaf" />
                </span>
                {l(`Updated ${NOW.updatedMinutesAgo} min ago`, `${n(NOW.updatedMinutesAgo)} মিনিট আগে আপডেট`)}
              </span>
            </div>

            <div className="mt-10 flex flex-wrap items-end gap-x-6 gap-y-2">
              <span className="text-[clamp(6rem,12vw,10rem)] leading-[0.8] font-semibold tracking-[-0.05em] tabular-nums">
                <CountUp value={NOW.aqi} />
              </span>
              <span className="pb-2">
                <span className="block text-sm text-muted-foreground">{l("AQI", "একিউআই")} · {tx(NOW.mainPollutant)}</span>
                <span className="text-card-title inline-flex items-center gap-2">
                  <span aria-hidden className="size-3 shrink-0 rounded-full" style={{ background: aqiHex(NOW.aqi) }} />
                  {l(cat.label, AQI_BN[cat.level])}
                </span>
              </span>
            </div>

            {/* Where today sits on the AQI scale */}
            <div className="mt-10">
              <div className="relative h-2.5 rounded-full" style={{ background: BAND }}>
                <motion.span
                  className="absolute top-1/2 size-5 -translate-x-1/2 -translate-y-1/2 rounded-full border-4 border-white shadow-card"
                  style={{ backgroundColor: aqiHex(NOW.aqi) }}
                  initial={{ left: "0%" }}
                  whileInView={{ left: `${Math.min(NOW.aqi, SCALE_MAX) / SCALE_MAX * 100}%` }}
                  viewport={{ once: true }}
                  transition={{ duration: 1.4, ease: [0.22, 1, 0.36, 1] }}
                />
              </div>
              <div className="mt-2 flex justify-between text-xs text-muted-foreground tabular-nums">
                <span>{n(0)}</span><span>{n(100)}</span><span>{n(200)}</span><span>{n("300+")}</span>
              </div>
            </div>
          </GlowCard>
        </Reveal>
      </div>
    </Section>
  );
}
