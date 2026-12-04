"use client";

import { EventPage } from "@/components/events";
import { useDemo } from "@/lib/demo-store";

/** The host's view of its event: "/org/events/view?e=<id>" */
export default function HostEventPage() {
  // Wait for the signed-in organization so host controls show from the first paint
  const { loaded } = useDemo();
  return loaded ? <EventPage id="new" base="/org" personal={false} host /> : null;
}
