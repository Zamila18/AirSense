// Today's check-in: the one place that saves an answer (task 1.1). Home, the Check-in page, Urgent
// help and later the pop-up all use these functions, so the same answer always gives the same level.
//
// WAITING FOR A DOCTOR'S SIGN-OFF (docs/plan/06-decisions.md, 26 Dec 2026):
//  - "Very bad" shortness of breath opens Urgent help, the same as the "Very hard" button;
//  - after "I'm safe now" the app asks again, and only the person's new answer can end the urgent card;
//  - a reading too low to be likely is not saved, and asks the person to check it or get urgent help.
import { healthStatus } from "@/lib/healthStatus";
import type { CheckIn, HealthProfile, Localized, RedFlag } from "@/lib/profile";
import type { DemoState } from "@/lib/demo-store";

export type CheckInChoice = "usual" | "uncomfortable" | "severe";

/** "Very bad" on the 0–4 breathing scale. Unsigned rule, see above. */
export const URGENT_BREATHING = 4;

/** Possible readings. Below `min` the person is asked to check the number or get urgent help. */
export const READINGS = { pef: { min: 50, max: 800 }, spo2: { min: 70, max: 100 } } as const;

export const DANGER_SIGNS: { id: RedFlag; label: Localized }[] = [
  { id: "severeBreathing", label: { en: "Severe breathing difficulty", bn: "তীব্র শ্বাসকষ্ট" } },
  { id: "blueLips", label: { en: "Blue lips", bn: "ঠোঁট নীল" } },
  { id: "chestPain", label: { en: "Chest pain", bn: "বুকে ব্যথা" } },
  { id: "confusion", label: { en: "Confused", bn: "বিভ্রান্ত লাগছে" } },
  { id: "cannotSpeak", label: { en: "Can't speak a full sentence", bn: "পুরো বাক্য বলতে পারছি না" } },
];

export const EMPTY_CHECK_IN: CheckIn = { breathing: 0, coughWheeze: 0, eyeThroat: 0 };

export interface SaveResult {
  state: DemoState;
  /** Open Urgent help now. */
  openUrgent: boolean;
}

/** "Very bad" breathing and the severe-breathing danger sign are one answer, so they always go together. */
function withBreathingSign(c: CheckIn): CheckIn {
  const others = (c.redFlags ?? []).filter((f) => f !== "severeBreathing");
  return { ...c, redFlags: c.breathing >= URGENT_BREATHING ? ["severeBreathing", ...others] : others };
}

export function isUrgentCheckIn(profile: HealthProfile, checkIn: CheckIn | null): boolean {
  return checkIn != null && healthStatus({ profile, checkIn }).status === "urgent";
}

/** What is wrong with a typed reading: "low" needs a second look or urgent help, "range" is a typing error. */
export function readingProblem(value: number, { min, max }: { min: number; max: number }): "low" | "range" | null {
  if (value < 0 || value > max) return "range";
  return value < min ? "low" : null;
}

/** Saves one or more details. Urgent help opens when this answer is itself urgent, so fixing a note never reopens it. */
export function saveCheckIn(s: DemoState, patch: Partial<CheckIn>): SaveResult {
  const checkIn = withBreathingSign({ ...EMPTY_CHECK_IN, ...s.todayCheckIn, ...patch });
  const openUrgent = isUrgentCheckIn(s.health, withBreathingSign({ ...EMPTY_CHECK_IN, ...patch }));
  const before = s.checkInToday;
  const choice: CheckInChoice =
    checkIn.breathing >= URGENT_BREATHING ? "severe"
    : before && before !== "severe" ? before
    : checkIn.breathing > 0 ? "uncomfortable"
    : "usual";
  return { state: { ...s, checkInToday: choice, todayCheckIn: checkIn, ...(openUrgent ? { emergency: true } : {}) }, openUrgent };
}

/**
 * The one-tap answer. It replaces the breathing answer and keeps every other detail, so a low oxygen
 * reading or a danger sign still counts after "As usual" until the person changes it.
 */
export function answerCheckIn(s: DemoState, choice: CheckInChoice): SaveResult {
  const old = s.todayCheckIn?.breathing ?? 0;
  const breathing =
    choice === "severe" ? URGENT_BREATHING
    : choice === "usual" ? 0
    // "Uncomfortable" means some breathing trouble; a more exact answer already given stays
    : old > 0 && old < URGENT_BREATHING ? old : 2;
  const { state } = saveCheckIn(s, { breathing });
  const openUrgent = isUrgentCheckIn(s.health, state.todayCheckIn);
  return { state: { ...state, checkInToday: choice, askAgain: false, emergency: openUrgent || s.emergency }, openUrgent };
}

/** "I'm safe now": ends the pause and asks "How is your breathing now?". It never changes the saved answer or the level. */
export function markSafe(s: DemoState): DemoState {
  return { ...s, emergency: false, askAgain: s.session?.role === "user" };
}
