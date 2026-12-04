"use client";

// Shared pieces for the social-service organization screens (super prompt section 6).
import { Building2, Info } from "lucide-react";
import { Notice, Segmented } from "@/components/kit";
import { useDemo } from "@/lib/demo-store";
import { useL } from "@/lib/i18n";
import { EVENT_ORGS, DEMO_NOW } from "@/lib/events";
import { tx } from "@/components/org";
import wards from "@/data/wards.json";

export type SocialOrgId = "o-waste" | "o-green";

/** The demo social-service org: a city corporation team or an NGO. */
export function SocialOrgBar() {
  const { state, update } = useDemo();
  const l = useL();
  return (
    <div className="mb-5 flex flex-col gap-2 rounded-[1.5rem] bg-card p-4 shadow-card sm:flex-row sm:items-center sm:justify-between">
      <span className="flex items-center gap-2 text-xs font-medium text-muted-foreground"><Building2 className="size-4" /> {l("Demo organization", "ডেমো সংস্থা")}</span>
      <Segmented<SocialOrgId>
        label={l("Demo organization", "ডেমো সংস্থা")}
        value={state.community.socialOrg}
        onChange={(socialOrg) => update((s) => ({ ...s, community: { ...s.community, socialOrg } }))}
        options={(["o-waste", "o-green"] as SocialOrgId[]).map((id) => ({ value: id, label: tx(l, EVENT_ORGS[id]) }))}
      />
    </div>
  );
}

/** Blueprint 12.3: AirSense has no official link to government systems yet. */
export function IntegrationNote() {
  const l = useL();
  return (
    <Notice icon={Info} className="mt-6">
      {l("A design for a partner pilot. Formal integration with city corporations is the next step.", "পার্টনার পাইলটের জন্য একটি নকশা। সিটি কর্পোরেশনের সাথে আনুষ্ঠানিক সংযোগ পরের ধাপ।")}
    </Notice>
  );
}

export const WARDS = wards.wards;
export const SLA_HOURS = wards.slaHours;
export const INSPECTIONS = wards.inspections;
const OPENED = wards.hotspotOpened as Record<string, string>;

/** Hours since a hotspot was first reported, on the demo clock */
export function hoursOpen(hotspotId: string) {
  const at = OPENED[hotspotId];
  if (!at) return null;
  return Math.round((new Date(`${DEMO_NOW}:00+06:00`).getTime() - new Date(`${at}:00+06:00`).getTime()) / 36e5);
}

export const coverage = (org: SocialOrgId) => WARDS.filter((w) => w.org === org).map((w) => w.area);
