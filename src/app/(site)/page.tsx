"use client";

// The public site is one long homepage (DESIGN.md #5). The navbar links scroll to these
// sections; the old pages (/live, /map, ...) redirect here (see HashRedirect).
// The homepage is an overview: one short idea per section (owner, 3 Dec 2026).
// Style: DESIGN.md #22, after bevel.health, section by section. Every section is light, and the
// gap between any two sections is the same, from the hero down (owner, 3 Dec 2026): each
// section pads only its bottom, and the readings strip under the hero pads its top as well.
import { Hero } from "@/components/home/Hero";
import { ReadingsMarquee } from "@/components/home/ReadingsMarquee";
import { LiveNow } from "@/components/home/LiveNow";
import { PixelMapSection } from "@/components/home/PixelMap";
import { WeekForecast } from "@/components/home/WeekForecast";
import { HowItWorks } from "@/components/home/HowItWorks";
import { WhoItsFor } from "@/components/home/WhoItsFor";
import { MoreFeatures, Promises } from "@/components/home/Features";
import { Reviews } from "@/components/home/Reviews";
import { ClosingCta } from "@/components/home/ClosingCta";

export default function HomePage() {
  return (
    <>
      <Hero />
      <ReadingsMarquee />
      <LiveNow />
      <PixelMapSection />
      <WeekForecast />
      <HowItWorks />
      <WhoItsFor />
      <MoreFeatures />
      <Promises />
      <Reviews />
      <ClosingCta />
    </>
  );
}
