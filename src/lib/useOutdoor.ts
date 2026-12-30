"use client";

// The signed-in patient, as lib/outdoor needs them, so each screen asks the same question.
import { useDemo } from "@/lib/demo-store";
import type { OutdoorPerson } from "@/lib/outdoor";
import type { ActivityId } from "@/lib/risk";

export function useOutdoorPerson(activity?: ActivityId): OutdoorPerson {
  const { state } = useDemo();
  return { profile: state.health, checkIn: state.todayCheckIn, activity, overrides: state.admin.ruleOverrides };
}
