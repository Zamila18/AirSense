"use client";

import Link from "next/link";
import { ArrowRight, Sparkles } from "lucide-react";
import { PageHero } from "@/components/site";
import { Stagger, StaggerItem } from "@/components/kit";
import { AqiCard, MeterCard, ActionPlanCard, HourlyCard, useMeter } from "@/components/air";

export default function LiveAirPage() {
  const meter = useMeter("asthmaPatient");
  return (
    <>
      <PageHero
        eyebrow="Live air"
        title="Today's air, and what it means for you"
        sub="Pick who you are and what you're doing. The Personal Danger Meter shows how the same AQI turns into a different risk."
      />
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
        <Stagger className="grid gap-5 lg:grid-cols-12">
          <StaggerItem className="lg:col-span-5"><AqiCard className="h-full" /></StaggerItem>
          <StaggerItem className="lg:col-span-7"><MeterCard meter={meter} className="h-full" /></StaggerItem>
          <StaggerItem className="lg:col-span-5"><ActionPlanCard meter={meter} className="h-full" /></StaggerItem>
          <StaggerItem className="lg:col-span-7"><HourlyCard forecastHref="/forecast" className="h-full" /></StaggerItem>
          <StaggerItem className="lg:col-span-12">
            <div className="flex flex-col items-start justify-between gap-4 rounded-3xl border bg-secondary/60 p-6 sm:flex-row sm:items-center">
              <div className="flex items-start gap-3">
                <Sparkles className="mt-1 size-5 shrink-0 text-primary" />
                <div>
                  <div className="font-semibold">Get a meter built on your own health profile</div>
                  <p className="text-sm text-muted-foreground">Add your condition, triggers and doctor&apos;s plan for alerts, a daily check-in and a 30-day breathing plan.</p>
                </div>
              </div>
              <Link href="/signup" className="inline-flex h-11 shrink-0 items-center gap-2 rounded-full bg-primary px-5 font-semibold text-primary-foreground">
                Create free account <ArrowRight className="size-4" />
              </Link>
            </div>
          </StaggerItem>
        </Stagger>
      </div>
    </>
  );
}
