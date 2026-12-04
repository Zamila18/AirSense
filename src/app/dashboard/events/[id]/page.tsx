import { EventPage } from "@/components/events";
import { SAMPLE_EVENTS } from "@/lib/events";

// Static export: one page per sample event, plus "new" for events posted in this browser (?e=<id>).
export function generateStaticParams() {
  return [...SAMPLE_EVENTS.map((e) => ({ id: e.id })), { id: "new" }];
}

export const dynamicParams = false;

export default async function Page({ params }: PageProps<"/dashboard/events/[id]">) {
  const { id } = await params;
  return <EventPage id={id} base="/dashboard" personal={true} />;
}
