import { OrgProfile } from "@/components/profiles";
import { EVENT_ORGS } from "@/lib/events";

// Static export: one profile per event organization (owner, 5 Dec 2026: general users see organizations' profiles).
export function generateStaticParams() {
  return Object.keys(EVENT_ORGS).map((id) => ({ id }));
}

export const dynamicParams = false;

export default async function Page({ params }: PageProps<"/dashboard/orgs/[id]">) {
  const { id } = await params;
  return <OrgProfile id={id} base="/dashboard" />;
}
