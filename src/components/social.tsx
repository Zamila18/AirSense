"use client";

// Shared pieces for the social-service organization screens (super prompt section 6).
import { useDemo, sessionSocialOrg, type SocialOrgId } from "@/lib/demo-store";
import { useL } from "@/lib/i18n";
import { EVENT_ORGS, DEMO_NOW } from "@/lib/events";
import { tx } from "@/components/org";
import wards from "@/data/wards.json";

export type { SocialOrgId };

/** The signed-in account's own organization (a city corporation team or an NGO), fixed at sign-in */
export function useSocialOrg() {
  const { state } = useDemo();
  const l = useL();
  const id = sessionSocialOrg(state);
  return { id, name: tx(l, EVENT_ORGS[id]) };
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
