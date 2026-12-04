"use client";

// Closing call to action on the gradient panel, bookending the hero.
import Link from "next/link";
import { ArrowRight, Siren } from "lucide-react";
import { HeroPanel, Reveal } from "@/components/site";
import { useL } from "@/lib/i18n";

export function ClosingCta() {
  const l = useL();
  return (
    <HeroPanel className="mb-2">
      <Reveal className="container-wide section-pad flex flex-col items-center gap-6 text-center">
        <span className="eyebrow text-primary">{l("Our goal", "আমাদের লক্ষ্য")}</span>
        <h2 className="text-title max-w-4xl text-balance">
          {l(
            "Fewer illnesses from polluted air, and cleaner air for the whole city.",
            "দূষিত বাতাসে অসুখ কমুক, পুরো শহরের বাতাস হোক পরিষ্কার।",
          )}
        </h2>
        <div className="flex flex-wrap justify-center gap-2 text-sm font-medium">
          <span className="frost rounded-full px-3 py-1.5 shadow-card">{l("SDG 3.9 · Health", "এসডিজি ৩.৯ · স্বাস্থ্য")}</span>
          <span className="frost rounded-full px-3 py-1.5 shadow-card">{l("SDG 11.6 · City air quality", "এসডিজি ১১.৬ · শহরের বাতাসের মান")}</span>
        </div>
        <div className="mt-2 flex flex-wrap justify-center gap-3">
          <Link href="/signup" className="btn-ink glaze">{l("Create free account", "ফ্রি অ্যাকাউন্ট খুলুন")} <ArrowRight className="size-4" /></Link>
          <Link href="/emergency" className="btn-ink border-red-600 bg-red-600 text-white hover:border-red-700 hover:bg-red-700 hover:text-white">
            <Siren className="size-4" /> {l("Need urgent help?", "জরুরি সাহায্য লাগবে?")}
          </Link>
        </div>
        <p className="text-sm text-muted-foreground">
          {l("Health information, not a diagnosis. In an emergency call 999.", "এটা স্বাস্থ্যবিষয়ক তথ্য, রোগ নির্ণয় নয়। জরুরি অবস্থায় ৯৯৯-এ কল করুন।")}
        </p>
      </Reveal>
    </HeroPanel>
  );
}
