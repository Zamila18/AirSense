"use client";

import { Suspense } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { EventForm } from "@/components/event-form";
import { useAllEvents } from "@/components/events";
import { useSocialOrg } from "@/components/social";
import { Panel } from "@/components/dash";
import { useDemo } from "@/lib/demo-store";
import { useL } from "@/lib/i18n";

function EditEvent() {
  const l = useL();
  const params = useSearchParams();
  const { id: org } = useSocialOrg();
  const ev = useAllEvents().find((e) => e.id === params.get("e"));
  // Only the host edits its own event
  if (!ev || ev.org !== org)
    return (
      <Panel className="text-sm text-muted-foreground">
        {l("Only the host can edit this event.", "শুধু আয়োজক এই ইভেন্ট সম্পাদনা করতে পারেন।")} <Link href="/org/events" className="underline">{l("Your events", "আপনার ইভেন্ট")}</Link>
      </Panel>
    );
  return <EventForm key={ev.id} ev={ev} />;
}

/** "/org/events/edit?e=<id>" (static export: the id is a query) */
export default function EditEventPage() {
  // Wait for this browser's saved edits so the form starts from them
  const { loaded } = useDemo();
  return <Suspense>{loaded && <EditEvent />}</Suspense>;
}
