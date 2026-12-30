"use client";

import Link from "next/link";
import { Sparkles, Camera, FileText, Sun, Home as HomeIcon, Gift, HeartHandshake, CheckCircle2, Sprout, Users, Droplets } from "lucide-react";
import { Card, CardTitle, Pill, Notice, Stagger, StaggerItem, BtnLink } from "@/components/kit";
import { PlanHeader } from "@/components/plan";
import { ActivityProgressBar, PointsBar } from "@/components/ProgressBars";
import { pointsTotal } from "@/lib/plan";
import { useDemo } from "@/lib/demo-store";
import { useL, useTx } from "@/lib/i18n";
import { outdoorToday } from "@/lib/outdoor";
import { useOutdoorPerson } from "@/lib/useOutdoor";
import activities from "@/data/activities.json";
import misc from "@/data/misc.json";

const ICONS: Record<string, React.ComponentType<{ className?: string }>> = {
  sapling: Sprout,
  familyTalk: Users,
  careCheck: Droplets,
};

/** A drawn placeholder standing in for a user's proof photo. Not a real photo. */
function PhotoMock({ label }: { label: string }) {
  return (
    <div className="relative aspect-[4/3] overflow-hidden rounded-xl bg-linear-to-b from-sky-200 to-lime-200">
      <svg viewBox="0 0 120 90" className="absolute inset-0 size-full" aria-hidden>
        <rect x="0" y="62" width="120" height="28" className="fill-amber-800/50" />
        <path d="M60 62 V44" className="stroke-green-800" strokeWidth="2.5" />
        <ellipse cx="52" cy="44" rx="9" ry="5" className="fill-green-600" transform="rotate(-25 52 44)" />
        <ellipse cx="68" cy="40" rx="9" ry="5" className="fill-green-600" transform="rotate(25 68 40)" />
        <ellipse cx="60" cy="34" rx="6" ry="4" className="fill-green-500" />
      </svg>
      <span className="absolute bottom-2 left-2 rounded-full bg-black/55 px-2 py-0.5 text-[10px] font-medium text-white">{label}</span>
    </div>
  );
}

export default function PlanActivitiesPage() {
  const { state } = useDemo();
  const l = useL();
  const tx = useTx();
  const { decision } = outdoorToday(useOutdoorPerson());
  const paused = state.emergency || decision === "cancel";
  const earned = pointsTotal();

  return (
    <>
      <PlanHeader />
      <Stagger className="grid gap-5 lg:grid-cols-3">
        <StaggerItem className="lg:col-span-3">
          <Card className="grid gap-6 md:grid-cols-2">
            <ActivityProgressBar label={activities.progressBar.label} done={activities.progressBar.done} total={activities.progressBar.total} />
            <PointsBar earned={earned} needed={activities.pointsRule.pointsPerFreeFollowUp} paused={paused} />
          </Card>
        </StaggerItem>

        <StaggerItem className="lg:col-span-2">
          <Card>
            <CardTitle icon={Sparkles} action={<Pill><Sparkles className="size-3" /> Suggested by AI</Pill>}>
              Your activities this month
            </CardTitle>
            {paused && <Notice tone="danger" className="mb-4">{l("Activities are paused while urgent guidance is shown.", "জরুরি নির্দেশনা চলার সময় কার্যক্রম বন্ধ আছে।")}</Notice>}
            <ul className="flex flex-col gap-3">
              {activities.activities.map((a) => {
                const Icon = ICONS[a.id] ?? Sprout;
                const home = "indoorAlternative" in a ? a.indoorAlternative : undefined;
                // Outdoor activity is not OK for this person today: the home choice comes first (task 1.2)
                const atHome = a.outdoor && decision === "move_indoors";
                const days = "days" in a && a.days ? a.days.join(", ") : String(a.day);
                return (
                  <li key={a.id} className="flex flex-col gap-3 rounded-2xl border p-4 sm:flex-row sm:items-start">
                    <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-muted text-foreground">
                      <Icon className="size-5" />
                    </span>
                    <div className="flex min-w-0 flex-1 flex-col gap-1.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-semibold">{a.count > 1 ? `${a.count} × ` : ""}{a.title}</span>
                        <Pill tone="leaf"><CheckCircle2 className="size-3" /> Done · Day{a.count > 1 && "days" in a ? "s" : ""} {days}</Pill>
                      </div>
                      {atHome && home && <span className="text-base font-medium">{l("At home today:", "আজ বাসা থেকে:")} {tx(home)}</span>}
                      <div className="flex flex-wrap gap-1.5">
                        <Pill><Gift className="size-3" /> {a.pointsEach} each</Pill>
                        <Pill>{a.confirmedBy === "Photo" ? <Camera className="size-3" /> : <FileText className="size-3" />} {a.confirmedBy}</Pill>
                        {!atHome && !(a.outdoor && paused) && <Pill>{a.outdoor ? <Sun className="size-3" /> : <HomeIcon className="size-3" />} {a.outdoor ? "Outdoor, cleaner air" : "Indoor"}</Pill>}
                      </div>
                      {home && !atHome && !paused && (
                        <span className="text-sm text-muted-foreground">Or at home: {home}</span>
                      )}
                    </div>
                    <span className="shrink-0 text-lg font-semibold text-foreground tabular-nums">+{a.count * a.pointsEach}</span>
                  </li>
                );
              })}
            </ul>
            <div className="mt-4 flex justify-between rounded-xl bg-muted px-4 py-3 text-sm font-medium">
              <span>2 × 30 + 20 + 3 × 10</span>
              <span className="tabular-nums">= {earned} points</span>
            </div>
          </Card>
        </StaggerItem>

        <StaggerItem className="flex flex-col gap-5">
          <Card>
            <CardTitle icon={Camera}>Photo proof</CardTitle>
            <div className="grid grid-cols-2 gap-3">
              <PhotoMock label="Sapling · Day 13" />
              <PhotoMock label="Care check · Day 19" />
            </div>
          </Card>

          <Card>
            <CardTitle icon={Gift}>Free follow-up</CardTitle>
            {paused ? (
              <Notice tone="danger">Points are paused while urgent guidance is shown.</Notice>
            ) : (
              <Notice tone="leaf" icon={CheckCircle2}>{misc.messages.points}</Notice>
            )}
            <p className="mt-3 text-sm text-muted-foreground">
              {activities.pointsRule.pointsPerFreeFollowUp} points = one free follow-up with a participating doctor.
            </p>
            <BtnLink href="/dashboard/consult/farhana" variant="leaf" className="mt-4 w-full">Book with Dr. Farhana</BtnLink>
          </Card>

          <Notice icon={HeartHandshake}>
            Free follow-ups depend on our partner clinic.{" "}
            <Link href="/dashboard/doctors" className="font-semibold underline">Book care any time</Link>
          </Notice>
        </StaggerItem>
      </Stagger>
    </>
  );
}
