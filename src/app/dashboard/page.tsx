"use client";

// The patient's Home, "Today first" (owner, 4 Dec 2026: DESIGN.md #29). It answers "is it safe for
// me today, and what do I do?" in plain words before any number: the Today card, the best time to
// go out, Do today, the plan, tomorrow. The charts live on My Breathing & Progress.
import { useState } from "react";
import Link from "next/link";
import { CloudSun, NotebookPen, Stethoscope, Megaphone } from "lucide-react";
import { PageHeader, Stagger, StaggerItem } from "@/components/kit";
import { BestTimeStrip, DoTodayCard, MissingInfoBanner, PlanTodayCard, TodayCard, TomorrowCard, type DayPart } from "@/components/health";
import { NearbyEventCard } from "@/components/events";
import { useDemo } from "@/lib/demo-store";
import { useL, useNum } from "@/lib/i18n";
import { evaluateMeter } from "@/lib/meter";
import { adviseToday } from "@/lib/suggestions";
import { carryToday, tomorrowFor } from "@/lib/dayWords";
import { outdoorForBestTime, staysIn } from "@/lib/outdoor";
import { useOutdoorPerson } from "@/lib/useOutdoor";
import type { ActivityId, ProtectionId } from "@/lib/risk";
import { pointsTotal } from "@/lib/plan";
import { localAir } from "@/lib/localAir";
import { hourLabel } from "@/lib/bn";
import { placeName } from "@/lib/locations";
import { pointName } from "@/lib/routes";
import aqiData from "@/data/aqi.json";
import daily from "@/data/daily.json";
import forecast from "@/data/forecast.json";

const TODAY = aqiData.today.planDay;
const PLAN_DAYS = 30;

export default function UserDashboardPage() {
  const { state } = useDemo();
  const l = useL();
  const num = useNum();
  // The patient's own meter, health status and suggestions from their profile and today's
  // check-in (build step 4, owner, 3 Dec 2026). Today's sample AQI keeps Nadia at 140 → 68/100, Severe.
  const [activity, setActivity] = useState<ActivityId>("rest");
  const [protection, setProtection] = useState<ProtectionId>("none");
  const profile = state.health;
  // The air where this person lives, anywhere in Bangladesh (owner, 4 Dec 2026); 140 in Mohammadpur
  const local = localAir(profile.homeArea);
  const aqi = local.aqi;
  const overrides = state.admin.ruleOverrides;
  const tomorrow = tomorrowFor(profile);
  const { meter, suggestions, outdoor } = adviseToday({ aqi, profile, checkIn: state.todayCheckIn, activity, protection, overrides, tomorrowLevel: tomorrow.level });
  const carry = carryToday({ profile, aqi, level: meter.level.id, outdoor, urgent: state.emergency || meter.urgent, protection });
  const person = useOutdoorPerson(activity);
  // Each part of today in the patient's own colour, with the same check-in, activity and mask as the Today card
  const parts: DayPart[] = forecast.today.parts.map((p) => ({
    id: p.id as DayPart["id"],
    low: local.scale(p.low),
    high: local.scale(p.high),
    level: evaluateMeter({ aqi: local.scale(p.high), profile, checkIn: state.todayCheckIn, activity, protection, overrides }).level.id,
  }));
  const firstName = state.session?.name.split(" ")[0] ?? "";
  const relieverDays = daily.days.filter((d) => d.day <= TODAY).slice(-7).filter((d) => d.reliever).length;
  // The trip saved on the route planner, in one line (owner, 5 Dec 2026); hidden while urgent
  const saved = state.plannedTrip;
  const trip = saved && !meter.urgent
    ? {
        text: l(
          `${pointName(saved.to, "en")} at ${hourLabel(saved.hour, "en")}${saved.via.length ? ` via ${placeName(saved.via[0], "en")}` : ""}`,
          `${hourLabel(saved.hour, "bn")}য় ${saved.via.length ? `${placeName(saved.via[0], "bn")} হয়ে ` : ""}${pointName(saved.to, "bn")}`,
        ),
        href: `/dashboard/route?from=${encodeURIComponent(saved.from)}&to=${encodeURIComponent(saved.to)}&mode=${saved.mode}`,
      }
    : undefined;

  return (
    <>
      <PageHeader
        eyebrow={l("Thursday 3 December", "বৃহস্পতিবার, ৩ ডিসেম্বর")}
        title={l(`Good morning, ${firstName || "there"}`, `শুভ সকাল${firstName ? `, ${firstName}` : ""}`)}
        subtitle={l(`Day ${TODAY} of your breathing plan`, `শ্বাসের প্ল্যানের ${num(TODAY)} নম্বর দিন`)}
      />
      {/* The missing-info banner, one field at a time (owner, 3 Dec 2026: under the greeting) */}
      <MissingInfoBanner className="mb-4" />

      <Stagger className="grid gap-4 lg:grid-cols-12">
        <StaggerItem className="col-span-full">
          <TodayCard aqi={aqi} area={local.area} meter={meter} outdoor={outdoor} controls={{ activity, setActivity, protection, setProtection }} />
        </StaggerItem>

        {/* No go-out advice while a danger sign is showing (DESIGN.md #25, #27) */}
        {!meter.urgent && (
          <StaggerItem className="col-span-full">
            <BestTimeStrip parts={parts} window={forecast.bestTimes[0].window} indoors={staysIn(outdoorForBestTime(person, 0).decision)} />
          </StaggerItem>
        )}

        {!suggestions.urgent && (
          <StaggerItem className="lg:col-span-7">
            <DoTodayCard suggestions={suggestions} level={meter.level.id} carry={carry} className="h-full" />
          </StaggerItem>
        )}
        <StaggerItem className={suggestions.urgent ? "col-span-full" : "lg:col-span-5"}>
          <PlanTodayCard day={TODAY} total={PLAN_DAYS} relieverDays={relieverDays} points={pointsTotal()} trip={trip} className="h-full" />
        </StaggerItem>

        <StaggerItem className="col-span-full">
          <TomorrowCard level={tomorrow.level} low={tomorrow.low} high={tomorrow.high} why={forecast.week[0].why} window={meter.urgent ? undefined : forecast.bestTimes[1].window} indoors={staysIn(outdoorForBestTime(person, 1).decision)} />
        </StaggerItem>

        {/* One community event near home (owner, 4 Dec 2026: last on Home, after Tomorrow). Hidden during urgent guidance. */}
        {!meter.urgent && (
          <StaggerItem className="col-span-full empty:hidden">
            <NearbyEventCard />
          </StaggerItem>
        )}

        {/* Shortcuts */}
        <StaggerItem className="col-span-full grid grid-cols-2 gap-4 sm:grid-cols-4">
          {[
            { href: "/dashboard/forecast", label: l("Forecast & risk calendar", "পূর্বাভাস ও ঝুঁকির ক্যালেন্ডার"), icon: CloudSun },
            { href: "/dashboard/diary", label: l("Symptom diary", "উপসর্গের ডায়েরি"), icon: NotebookPen },
            { href: "/dashboard/doctors", label: l("Talk to a doctor", "ডাক্তারের সাথে কথা বলুন"), icon: Stethoscope },
            { href: "/dashboard/report/new", label: l("Report pollution", "দূষণের খবর দিন"), icon: Megaphone },
          ].map(({ href, label, icon: Icon }) => (
            <Link key={href} href={href} className="group flex items-center gap-3 rounded-[1.4rem] bg-card p-4 text-sm shadow-card transition-all hover:-translate-y-0.5 hover:shadow-card-hover">
              <span className="grid size-10 shrink-0 place-items-center rounded-full bg-primary/12 text-primary transition-transform group-hover:scale-110"><Icon className="size-4.5" /></span>
              {label}
            </Link>
          ))}
        </StaggerItem>
      </Stagger>
    </>
  );
}
