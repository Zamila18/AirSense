"use client";

import { EventsPage } from "@/components/events";

export default function Page() {
  return <EventsPage base="/parent" personal={false} />;
}
