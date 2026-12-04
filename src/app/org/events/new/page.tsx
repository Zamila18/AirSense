"use client";

import { Suspense } from "react";
import { EventForm } from "@/components/event-form";
import { useDemo } from "@/lib/demo-store";

/** Create an event. "?hotspot=<id>" fills it in from a hotspot. */
export default function NewEventPage() {
  const { loaded } = useDemo();
  return <Suspense>{loaded && <EventForm />}</Suspense>;
}
