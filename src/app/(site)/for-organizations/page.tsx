"use client";

import Link from "next/link";
import { Flame, Map, Camera, School, BarChart3, Users, ArrowRight } from "lucide-react";
import { PageHero, Section, Reveal } from "@/components/site";
import { Card } from "@/components/kit";

const POINTS = [
  { icon: Flame, title: "Hotspots ranked by priority", text: "Citizen reports grouped into hotspots and ranked by how many people reported them and how close they are to schools." },
  { icon: Map, title: "Live map of your areas", text: "Stations, reports and hotspots for the areas your team covers." },
  { icon: Camera, title: "Close the loop with photos", text: "Mark a report resolved only with an after photo, so citizens can see the result." },
  { icon: School, title: "Protect schools first", text: "Hotspots near schools are flagged so they can be handled sooner." },
  { icon: Users, title: "“Me too” confirmations", text: "Neighbours confirm reports, so your team spends time on real problems." },
  { icon: BarChart3, title: "Track what gets fixed", text: "Status timelines from submitted to resolved for every report." },
];

export default function ForOrganizationsPage() {
  return (
    <>
      <PageHero
        eyebrow="For organizations"
        title="Turn citizen reports into cleaner air"
        sub="For city corporations, the Department of Environment, NGOs and clean-up partners."
      >
        <div className="flex flex-wrap gap-3 pt-2">
          <Link href="/signup?as=org" className="inline-flex h-12 items-center gap-2 rounded-full bg-primary px-6 font-semibold text-primary-foreground">Register your organization <ArrowRight className="size-4" /></Link>
          <Link href="/login?as=org" className="inline-flex h-12 items-center rounded-full border bg-card px-6 font-semibold">Organization log in</Link>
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
      </Section>
    </>
  );
}
