"use client";

// Front-end-only demo state, kept in the browser's localStorage so the
// Patient, Doctor and Authority views stay in step. No server, no database.
import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { DEMO_PROFILES, SCHEMA, emptyProfile, type CheckIn, type HealthProfile } from "@/lib/profile";

export type TaskEntry =
  | { status: "done" }
  | { status: "missed"; reason: string }
  | { status: "question"; text: string };

export type CheckpointDecision = "moveUp" | "adjust" | "newSet" | "stay" | "seeSooner";

export interface SubmittedReport {
  id: string;
  category: string;
  location: string;
  note: string;
  submitted: string;
}

export interface Medicine {
  name: string;
  instructions: string;
}

export interface DemoState {
  /** Urgent guidance is active: tasks and points are paused. */
  emergency: boolean;
  checkInToday: "usual" | "uncomfortable" | null;
  /** Today's check-in details for the health status and the meter: symptoms 0–4 each, night waking, reliever, peak flow, oxygen. */
  todayCheckIn: CheckIn | null;
  taskEntries: Record<string, TaskEntry>;
  /** Latest checkpoint decision made in the doctor dashboard. */
  checkpoint: { decision: CheckpointDecision; feedback: string } | null;
  /** Day-30 review for Nadia. Sample data starts approved at 1.35. */
  day30: { approved: boolean; factor: number };
  booking: { doctorId: string; slot: string; usedPoints: boolean } | null;
  myReports: SubmittedReport[];
  resolvedHotspots: string[];
  startedPlan: { patient: string; goal: string } | null;
  profile: {
    name: string;
    area: string;
    ageBand: string;
    conditions: string[];
    triggers: string[];
    medicines: Medicine[];
  };
  /** The patient's health profile (data/profile-schema.json). The demo account is Nadia's, fictional. */
  health: HealthProfile;
  /**
   * The health onboarding popup, open on the dashboard of a patient who has just signed up:
   * the screen they reached, so it resumes there, and their sign-up entry. null = not shown.
   * `only`: the popup asks this one question (from the Home banner or the Profile page) and closes.
   */
  onboarding: { at: string; accountId?: string; only?: string } | null;
  notifications: Record<string, boolean>;
  quietHours: { from: string; to: string };

  /**
   * Demo sign-in only. No password is checked or stored; this just records
   * which demo dashboard is open (CLAUDE.md 0.4: no auth logic in Round 1).
   */
  session: { role: Role; name: string } | null;
  /** Demo sign-ups, listed in the admin portal (name, role and contact only). */
  signups: DemoAccount[];
  /** Admin portal actions on sample accounts. */
  admin: {
    deleted: string[];
    suspended: string[];
    approvedDoctors: string[];
    rejectedDoctors: string[];
    participating: Record<string, boolean>;
    hiddenReports: string[];
    approvedReports: string[];
    /** Edited scripted assistant answers, keyed by question id. */
    chatAnswers: Record<string, string>;
    /** Edited Danger Meter factors, keyed by activity / protection id. */
    ruleOverrides: RuleOverrides;
  };
}

export type Role = "user" | "doctor" | "org" | "admin";

export interface RuleOverrides {
  activity: Record<string, number>;
  protection: Record<string, number>;
}

export interface DemoAccount {
  id: string;
  role: Exclude<Role, "admin">;
  name: string;
  contact: string;
  detail: string;
  joined: string;
}

export const INITIAL_STATE: DemoState = {
  emergency: false,
  checkInToday: null,
  todayCheckIn: null,
  taskEntries: {},
  checkpoint: null,
  day30: { approved: true, factor: 1.35 },
  booking: null,
  myReports: [],
  resolvedHotspots: [],
  startedPlan: null,
  profile: {
    name: "Nadia Rahman",
    area: "Mohammadpur",
    ageBand: "18–39",
    conditions: ["Asthma"],
    triggers: ["Dust", "Smoke"],
    medicines: [
      { name: "Preventer inhaler", instructions: "Morning 8:00 and evening 9:00, as recorded by the doctor" },
      { name: "Reliever inhaler", instructions: "As written in the action plan" },
    ],
  },
  health: structuredClone(DEMO_PROFILES.nadia),
  onboarding: null,
  notifications: { poorAir: true, carry: true, take: true, checkIn: true, plan: true, reports: true },
  quietHours: { from: "22:00", to: "07:00" },
  session: null,
  signups: [],
  admin: {
    deleted: [],
    suspended: [],
    approvedDoctors: [],
    rejectedDoctors: [],
    participating: {},
    hiddenReports: [],
    approvedReports: [],
    chatAnswers: {},
    ruleOverrides: { activity: {}, protection: {} },
  },
};

export const ROLE_HOME: Record<Role, string> = {
  user: "/dashboard",
  doctor: "/doctor",
  org: "/org",
  admin: "/admin",
};

export const ROLE_LABEL: Record<Role, string> = {
  user: "General user",
  doctor: "Doctor",
  org: "Organization",
  admin: "Admin",
};

export const DEMO_NAMES: Record<Role, string> = {
  user: "Nadia Rahman",
  doctor: "Dr. Farhana Islam",
  org: "Dhaka City Waste Team (sample)",
  admin: "Platform admin (demo)",
};

/**
 * A patient who has just created an account (owner, 3 Dec 2026): an empty health profile, and the
 * onboarding popup opens on their dashboard. There is no separate "New user" sign-in.
 */
export function newPatient(name: string, accountId: string): Pick<DemoState, "profile" | "health" | "onboarding" | "checkInToday" | "todayCheckIn"> {
  return {
    profile: { ...INITIAL_STATE.profile, name, conditions: [], triggers: [], medicines: [] },
    health: emptyProfile(),
    onboarding: { at: "intro", accountId },
    checkInToday: null,
    todayCheckIn: null,
  };
}

/**
 * Opens the demo patient account (Nadia, fictional). If this browser holds a patient who signed up
 * here instead, Nadia's sample profile comes back in its place and no onboarding shows.
 */
export function withDemoPatient(s: DemoState): DemoState {
  const someoneElse = s.profile.name !== DEMO_NAMES.user || s.onboarding !== null;
  return {
    ...s,
    session: { role: "user", name: DEMO_NAMES.user },
    ...(someoneElse ? { profile: INITIAL_STATE.profile, health: INITIAL_STATE.health, onboarding: null, checkInToday: null, todayCheckIn: null } : {}),
  };
}

/**
 * Opens the health popup on one question: the Home banner's missing field, or a Profile section.
 * A health question after a declined consent asks for consent first (owner, 3 Dec 2026).
 */
export function askQuestion(s: DemoState, id: keyof HealthProfile): DemoState {
  const f = SCHEMA.fields.find((x) => x.id === id);
  const consentStep = SCHEMA.steps.find((x) => x.consentBefore)?.step ?? 3;
  const needsConsent = (f?.step ?? 0) >= consentStep && s.health.consent !== true;
  return { ...s, onboarding: { at: needsConsent ? "consent" : id, only: id } };
}

const STORAGE_KEY = "airsense-demo-v2";

interface StoreValue {
  state: DemoState;
  /** True once saved state has been read from localStorage. */
  loaded: boolean;
  update: (fn: (s: DemoState) => DemoState) => void;
  reset: () => void;
}

const StoreContext = createContext<StoreValue | null>(null);

export function DemoStoreProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<DemoState>(INITIAL_STATE);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        // Restoring saved demo state after hydration.
        // eslint-disable-next-line react-hooks/set-state-in-effect
        setState({
          ...INITIAL_STATE,
          ...parsed,
          // Fields added to the profile later start empty, not missing
          health: parsed.health ? { ...emptyProfile(), ...parsed.health } : INITIAL_STATE.health,
          admin: { ...INITIAL_STATE.admin, ...parsed.admin },
        });
      }
    } catch {
      // Ignore broken saved state and start fresh.
    }
    setLoaded(true);
  }, []);

  useEffect(() => {
    if (loaded) localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  }, [state, loaded]);

  const update = useCallback((fn: (s: DemoState) => DemoState) => setState(fn), []);
  const reset = useCallback(() => setState((s) => ({ ...INITIAL_STATE, session: s.session })), []);

  return <StoreContext.Provider value={{ state, loaded, update, reset }}>{children}</StoreContext.Provider>;
}

export function useDemo() {
  const value = useContext(StoreContext);
  if (!value) throw new Error("useDemo must be used inside DemoStoreProvider");
  return value;
}
