"use client";

// The host's events (owner, 4 Dec 2026: Facebook-style hosting). Each card opens the host view,
// where the organization edits the event, changes the cover, posts updates and manages it.
// Encouragement only: no sign-up list, check-in or points; the host sees how many, never who.
import { useState } from "react";
import Link from "next/link";
import { CalendarPlus, CalendarDays, MessageSquareText, Pencil, Settings2, Users } from "lucide-react";
import { PageHeader, Segmented, BtnLink, Stagger, StaggerItem, btnClass } from "@/components/kit";
import { StatCard } from "@/components/dash";
import { tx } from "@/components/org";
import { useSocialOrg } from "@/components/social";
import { useAllEvents, EventCover, whenOf, eventHref } from "@/components/events";
import { useDemo } from "@/lib/demo-store";
import { useL, useNum, useTx } from "@/lib/i18n";
import { eventStatus, type OrgEvent } from "@/lib/events";
import { cn } from "@/lib/utils";

function HostEventCard({ ev }: { ev: OrgEvent }) {
  const { state } = useDemo();
  const l = useL();
  const t = useTx();
  const num = useNum();
  const status = eventStatus(ev);
  const interested = ev.interested + (state.community.going.includes(ev.id) ? 1 : 0);
  const posts = ev.updates?.length ?? 0;
  return (
    <article className="group flex h-full flex-col overflow-hidden rounded-[1.5rem] bg-card shadow-card transition-all duration-300 hover:-translate-y-1 hover:shadow-card-hover">
      <Link href={eventHref("/org", ev)} className="flex flex-1 flex-col outline-none focus-visible:ring-2 focus-visible:ring-foreground focus-visible:ring-inset">
        <EventCover ev={ev} status={status} />
        <span className="flex flex-1 flex-col gap-1.5 p-4 pb-3">
          <span className="text-xs font-semibold text-muted-foreground">{tx(l, whenOf(ev))}</span>
          <span className="line-clamp-2 text-base leading-snug font-semibold tracking-tight">{tx(l, ev.title)}</span>
          <span className="text-xs text-muted-foreground">{tx(l, ev.place)}, {t(ev.area)}</span>
          {ev.statusReason && <span className="text-xs">{tx(l, ev.statusReason)}</span>}
          <span className="mt-auto flex flex-wrap gap-x-4 gap-y-1 pt-2 text-xs font-medium">
            <span className="inline-flex items-center gap-1.5"><Users className="size-3.5" /> {l(`${interested} interested`, `${num(interested)} জন আগ্রহী`)}</span>
            <span className="inline-flex items-center gap-1.5"><MessageSquareText className="size-3.5" /> {l(`${posts} ${posts === 1 ? "update" : "updates"}`, `${num(posts)}টি আপডেট`)}</span>
          </span>
        </span>
      </Link>
      <span className="flex gap-2 px-4 pb-4">
        <Link href={eventHref("/org", ev)} className={cn(btnClass("primary", "md"), "flex-1")}><Settings2 /> {l("Manage", "পরিচালনা")}</Link>
        <Link href={`/org/events/edit?e=${ev.id}`} className={btnClass("secondary", "md")} aria-label={l("Edit", "সম্পাদনা")}><Pencil /></Link>
      </span>
    </article>
  );
}

export default function OrgEventsPage() {
  const l = useL();
  const num = useNum();
  const { id: org, name: orgName } = useSocialOrg();
  const [tab, setTab] = useState<"upcoming" | "past">("upcoming");
  const mine = useAllEvents().filter((e) => e.org === org);
  const upcoming = mine.filter((e) => eventStatus(e) !== "past").sort((a, b) => `${a.date}${a.start}`.localeCompare(`${b.date}${b.start}`));
  const past = mine.filter((e) => eventStatus(e) === "past");
  const list = tab === "upcoming" ? upcoming : past;
  const interested = upcoming.reduce((n, e) => n + e.interested, 0);
  const posts = mine.reduce((n, e) => n + (e.updates?.length ?? 0), 0);

  return (
    <>
      <PageHeader eyebrow={orgName} title={l("Your events", "আপনার ইভেন্ট")} subtitle={l("Create events, post updates and keep people in the loop.", "ইভেন্ট তৈরি করুন, আপডেট দিন, সবাইকে জানিয়ে রাখুন।")}>
        <BtnLink href="/org/events/new" className="glaze"><CalendarPlus /> {l("Create event", "ইভেন্ট তৈরি করুন")}</BtnLink>
      </PageHeader>

      <Stagger className="mb-5 grid gap-4 sm:grid-cols-3">
        <StaggerItem><StatCard label={l("Upcoming events", "আসন্ন ইভেন্ট")} icon={CalendarDays} value={upcoming.length} /></StaggerItem>
        <StaggerItem><StatCard label={l("People interested", "আগ্রহী মানুষ")} icon={Users} value={interested} /></StaggerItem>
        <StaggerItem><StatCard label={l("Updates posted", "দেওয়া আপডেট")} icon={MessageSquareText} value={posts} /></StaggerItem>
      </Stagger>

      <Segmented
        className="mb-5"
        label={l("Which events", "কোন ইভেন্ট")}
        value={tab}
        onChange={setTab}
        options={[
          { value: "upcoming", label: l(`Upcoming (${upcoming.length})`, `আসন্ন (${num(upcoming.length)})`) },
          { value: "past", label: l(`Past (${past.length})`, `আগের (${num(past.length)})`) },
        ]}
      />

      {list.length === 0 ? (
        <div className="flex flex-col items-center gap-3 rounded-[1.5rem] bg-card px-6 py-12 text-center shadow-card">
          <span className="grid size-14 place-items-center rounded-full bg-muted"><CalendarPlus className="size-6" /></span>
          <p className="font-semibold">{tab === "upcoming" ? l("No upcoming events", "কোনো আসন্ন ইভেন্ট নেই") : l("No past events yet", "এখনো আগের কোনো ইভেন্ট নেই")}</p>
          {tab === "upcoming" && <BtnLink href="/org/events/new" className="glaze"><CalendarPlus /> {l("Create event", "ইভেন্ট তৈরি করুন")}</BtnLink>}
        </div>
      ) : (
        <Stagger className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
          {list.map((ev) => (
            <StaggerItem key={ev.id}>
              <HostEventCard ev={ev} />
            </StaggerItem>
          ))}
        </Stagger>
      )}
    </>
  );
}
