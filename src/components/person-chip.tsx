"use client";

// A general user's photo and name, linking to their profile (owner, 5 Dec 2026). Shown on hotspot
// reports, on an event's interested list and under the thanks on an organizer's update.
import Link from "next/link";
import { Avatar } from "@/components/avatar";
import { useDemo } from "@/lib/demo-store";
import { useI18n } from "@/lib/i18n";
import { placeName } from "@/lib/locations";
import { pointsTotal } from "@/lib/plan";
import { usernameOf } from "@/lib/username";
import { findPerson, type Person } from "@/lib/people";
import { cn } from "@/lib/utils";
import reports from "@/data/reports.json";

/** The demo general user's own photo and live numbers, wherever their profile shows */
export function useLivePerson(person: Person): Person & { photo?: string } {
  const { state } = useDemo();
  if (person.id !== "nadia" || state.profile.name !== person.name) return person;
  return { ...person, points: pointsTotal(), reports: reports.reports.length + state.myReports.length, photo: state.profile.photo };
}

/** The signed-in general user as others see them: the sample Nadia, or a new account's own name and area */
export function useSelfPerson(): Person {
  const { state } = useDemo();
  const name = state.session?.name ?? state.profile.name;
  const nadia = findPerson("nadia");
  if (nadia && nadia.name === name) return nadia;
  return { id: "me", name, username: usernameOf(state.session) ?? "", area: state.health.homeArea ?? state.profile.area, joined: "2026-12-03", points: 0, reports: state.myReports.length };
}

/** `href` overrides the profile link; null shows the person without a link */
export function PersonChip({ person, base, sub, href, className }: { person: Person; base: string; sub?: React.ReactNode; href?: string | null; className?: string }) {
  const { lang } = useI18n();
  const p = useLivePerson(person);
  const body = (
    <>
      <Avatar src={p.photo} name={p.name} className="size-9 shrink-0 text-xs" />
      <span className="min-w-0 flex-1">
        <span className="block truncate text-sm font-medium">{p.name}</span>
        <span className="block truncate text-xs text-muted-foreground">{sub ?? placeName(p.area, lang)}</span>
      </span>
    </>
  );
  const box = "flex min-w-0 items-center gap-3 rounded-2xl p-1.5";
  if (href === null) return <div className={cn(box, className)}>{body}</div>;
  return <Link href={href ?? `${base}/people/${p.id}`} className={cn(box, "transition-colors hover:bg-muted/60", className)}>{body}</Link>;
}
