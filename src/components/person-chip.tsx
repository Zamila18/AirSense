"use client";

// A general user's photo and name, linking to their profile (owner, 5 Dec 2026). Doctors and
// organizations see these on People, on hotspot reports and on their events' interested lists.
import Link from "next/link";
import { Avatar } from "@/components/avatar";
import { useDemo } from "@/lib/demo-store";
import { useI18n } from "@/lib/i18n";
import { placeName } from "@/lib/locations";
import { pointsTotal } from "@/lib/plan";
import type { Person } from "@/lib/people";
import { cn } from "@/lib/utils";
import reports from "@/data/reports.json";

/** The demo general user's own photo and live numbers, wherever their profile shows */
export function useLivePerson(person: Person): Person & { photo?: string } {
  const { state } = useDemo();
  if (person.id !== "nadia" || state.profile.name !== person.name) return person;
  return { ...person, points: pointsTotal(), reports: reports.reports.length + state.myReports.length, photo: state.profile.photo };
}

export function PersonChip({ person, base, sub, className }: { person: Person; base: string; sub?: React.ReactNode; className?: string }) {
  const { lang } = useI18n();
  const p = useLivePerson(person);
  return (
    <Link href={`${base}/people/${p.id}`} className={cn("group flex min-w-0 items-center gap-3 rounded-2xl p-1.5 transition-colors hover:bg-muted/60", className)}>
      <Avatar src={p.photo} name={p.name} className="size-9 shrink-0 text-xs" />
      <span className="min-w-0 flex-1">
        <span className="block truncate text-sm font-medium">{p.name}</span>
        <span className="block truncate text-xs text-muted-foreground">{sub ?? placeName(p.area, lang)}</span>
      </span>
    </Link>
  );
}
