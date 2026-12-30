"use client";

// Front-end-only demo state, kept in the browser's localStorage so the
// Patient, Doctor and Authority views stay in step. No server, no database.
import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { DEMO_PROFILES, SCHEMA, emptyProfile, type CheckIn, type HealthProfile } from "@/lib/profile";
import type { Decision } from "@/lib/activityDecision";
import type { EventPost, OrgEvent } from "@/lib/events";
import type { InstId } from "@/lib/institutions";
import type { ShareLevel } from "@/lib/privacy";
import type { ModeId } from "@/lib/routes";
import type { LevelId } from "@/lib/risk";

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

export interface PlannedTrip {
  /** Picker values: an area or a landmark's English name */
  from: string;
  to: string;
  /** The areas in between */
  via: string[];
  mode: ModeId;
  /** Leave hour, 0–23 */
  hour: number;
  level: LevelId;
}

export interface DemoState {
  /** Urgent guidance is active: tasks and points are paused. */
  emergency: boolean;
  checkInToday: "usual" | "uncomfortable" | "severe" | null;
  /** "I'm safe now" was pressed: ask "How is your breathing now?" until there is a new answer. */
  askAgain: boolean;
  /** Today's check-in details for the health status and the meter: symptoms 0–4 each, night waking, reliever, peak flow, oxygen, danger signs, note. Saved only through lib/checkIn. */
  todayCheckIn: CheckIn | null;
  taskEntries: Record<string, TaskEntry>;
  /** Today's AI-suggested activity on Plan › Today: how the person chose to do it, and how far they got. */
  aiPick: { choice: "outdoor" | "indoor"; status: "planned" | "done" | "skipped"; photo?: string } | null;
  /** Latest checkpoint decision made in the doctor dashboard. */
  checkpoint: { decision: CheckpointDecision; feedback: string } | null;
  /** Day-30 review for Nadia. Sample data starts approved at 1.35. */
  day30: { approved: boolean; factor: number };
  booking: { doctorId: string; slot: string; usedPoints: boolean } | null;
  myReports: SubmittedReport[];
  resolvedHotspots: string[];
  startedPlan: { patient: string; goal: string } | null;
  /** The trip saved on the route planner ("Start this route"), shown on Home's plan card. Area names in English. */
  plannedTrip: PlannedTrip | null;
  profile: {
    name: string;
    area: string;
    ageBand: string;
    conditions: string[];
    triggers: string[];
    medicines: Medicine[];
    /** Profile picture, downscaled in the browser (a data URL) */
    photo?: string;
  };
  /** The patient's health profile (data/profile-schema.json). The demo account is Nadia's, fictional. */
  health: HealthProfile;
  /**
   * The health onboarding popup, open on the dashboard of a patient who has just signed up:
   * the screen they reached, so it resumes there, and their sign-up entry. null = not shown.
   * `only`: the popup asks this one question (from the Home banner or the Profile page) and closes.
   */
  onboarding: { at: string; accountId?: string; only?: string } | null;
  /**
   * Doctors, schools and employers, and social-service organizations (owner, 4 Dec 2026): their profile
   * answers (data/account-setup.json), keyed "role:name", and the setup popup that asks for them after
   * sign-up: the screen reached (a question's index), or one question from the Profile page (`only`).
   */
  accountProfiles: Record<string, Record<string, unknown>>;
  setup: { role: "doctor" | "institution" | "org"; at: number | "intro" | "finish"; only?: string } | null;
  notifications: Record<string, boolean>;
  quietHours: { from: string; to: string };

  /**
   * Demo sign-in only. No password is checked or stored; this just records
   * which demo dashboard is open (CLAUDE.md 0.4: no auth logic in Round 1).
   */
  session: { role: Role; name: string; /** Picked at sign-up (sample accounts: data files, see lib/username.ts) */ username?: string; /** School, employer or social-service accounts: the one organization the account belongs to */ org?: string } | null;
  /** Institutions, parents and community events (owner, 4 Dec 2026). Front-end only. */
  community: Community;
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

export type Role = "user" | "parent" | "doctor" | "institution" | "org" | "admin";

/** Whose eyes the institution demo shows: the admin, the class teacher or supervisor, the health focal person, or a student or worker. */
export type ViewAs = "admin" | "lead" | "health" | "member";

export interface Community {
  viewAs: ViewAs;
  /** The morning check has been run today (demo button) */
  morningCheck: boolean;
  /** Confirmed activity decisions; nothing reaches parents or workers before this */
  decisions: Record<string, { final: Decision; suggested: Decision; reason?: string; slot?: number; by: string; at: string }>;
  /** Teacher or health-focal observations, and "I feel unwell" reports */
  wellbeing: { id: string; subject: string; kind: "observation" | "self"; chips: string[]; text: string; by?: string; at: string; urgent?: boolean }[];
  /** Notices a parent or member tapped "Got it" on, and their replies */
  acks: string[];
  replies: Record<string, string>;
  /** "Briefed in person" per notice and worker, for workers without smartphones */
  briefed: string[];
  /** Health-sharing levels changed in this browser, by member id */
  shares: Record<string, ShareLevel>;
  /** Members who left their organization in this browser */
  left: string[];
  /** "Interested": the person's own bookmark; the host sees who, everyone else only a count */
  going: string[];
  reminderOff: string[];
  /** Events posted, postponed or cancelled by the social-service org in this browser */
  posted: OrgEvent[];
  eventChanges: Record<string, { status: "postponed" | "cancelled"; reason: string }>;
  /** Events whose one "new event near you" notice was sent */
  notified: string[];
  /** The host's edits to its events (Facebook-style hosting, owner, 4 Dec 2026) */
  eventEdits: Record<string, Partial<OrgEvent>>;
  /** Cover photos the host uploaded, as downscaled JPEG data URLs; "" when it removed the photo */
  eventCovers: Record<string, string>;
  /** The host's own posts on each event, newest first */
  eventPosts: Record<string, EventPost[]>;
}

export interface RuleOverrides {
  activity: Record<string, number>;
  protection: Record<string, number>;
}

export interface DemoAccount {
  id: string;
  role: Exclude<Role, "admin">;
  name: string;
  username?: string;
  contact: string;
  detail: string;
  joined: string;
}

export const INITIAL_STATE: DemoState = {
  emergency: false,
  checkInToday: null,
  askAgain: false,
  todayCheckIn: null,
  taskEntries: {},
  aiPick: null,
  checkpoint: null,
  day30: { approved: true, factor: 1.35 },
  booking: null,
  myReports: [],
  resolvedHotspots: [],
  startedPlan: null,
  plannedTrip: null,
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
  accountProfiles: {},
  setup: null,
  notifications: { poorAir: true, carry: true, take: true, checkIn: true, plan: true, reports: true },
  quietHours: { from: "22:00", to: "07:00" },
  session: null,
  community: {
    viewAs: "admin",
    morningCheck: false,
    decisions: {},
    wellbeing: [],
    acks: [],
    replies: {},
    briefed: [],
    shares: {},
    left: [],
    going: [],
    reminderOff: [],
    posted: [],
    eventChanges: {},
    notified: [],
    eventEdits: {},
    eventCovers: {},
    eventPosts: {},
  },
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
  parent: "/parent",
  doctor: "/doctor",
  institution: "/institution",
  org: "/org",
  admin: "/admin",
};

export const ROLE_LABEL: Record<Role, string> = {
  user: "General user",
  parent: "Parent",
  doctor: "Doctor",
  institution: "School or employer",
  org: "Social-service org",
  admin: "Admin",
};

export type SocialOrgId = "o-waste" | "o-green";

/**
 * Demo organization accounts (owner, 4 Dec 2026): each account belongs to exactly one organization,
 * chosen at sign-in, so a school's account never shows the factory and the reverse.
 */
export const DEMO_ORG_ACCOUNTS = {
  institution: [
    { org: "gv" as InstId, name: "Green Valley School", kind: "school", contact: "principal@greenvalley.example" },
    { org: "dg" as InstId, name: "Nilachol Garments Ltd", kind: "employer", contact: "hr@nilachol.example" },
  ],
  org: [
    { org: "o-waste" as SocialOrgId, name: "Dhaka City Waste Team", kind: "city team", contact: "waste-team@example.org" },
    { org: "o-green" as SocialOrgId, name: "Green Dhaka Volunteers", kind: "NGO", contact: "hello@greendhaka.example" },
  ],
};
export type OrgAccount = (typeof DEMO_ORG_ACCOUNTS)["institution" | "org"][number];

/** The signed-in account's institution (the demo school if none is recorded) */
export function sessionInst(s: DemoState): InstId {
  return DEMO_ORG_ACCOUNTS.institution.find((a) => a.org === s.session?.org)?.org ?? "gv";
}

/** The signed-in account's social-service organization (the demo city team if none is recorded) */
export function sessionSocialOrg(s: DemoState): SocialOrgId {
  return DEMO_ORG_ACCOUNTS.org.find((a) => a.org === s.session?.org)?.org ?? "o-waste";
}

export const DEMO_NAMES: Record<Role, string> = {
  user: "Nadia Rahman",
  parent: "Nusrat Akter",
  doctor: "Dr. Farhana Islam",
  institution: "Green Valley School",
  org: "Dhaka City Waste Team",
  admin: "Platform admin",
};

/**
 * A patient who has just created an account (owner, 3 Dec 2026): an empty health profile, and the
 * onboarding popup opens on their dashboard. There is no separate "New user" sign-in.
 */
export function newPatient(name: string, accountId: string): Pick<DemoState, "profile" | "health" | "onboarding" | "checkInToday" | "todayCheckIn" | "askAgain"> {
  return {
    profile: { ...INITIAL_STATE.profile, name, conditions: [], triggers: [], medicines: [] },
    health: emptyProfile(),
    onboarding: { at: "intro", accountId },
    checkInToday: null,
    todayCheckIn: null,
    askAgain: false,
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
    ...(someoneElse ? { profile: INITIAL_STATE.profile, health: INITIAL_STATE.health, onboarding: null, checkInToday: null, todayCheckIn: null, askAgain: false } : {}),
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
          community: { ...INITIAL_STATE.community, ...parsed.community },
        });
      }
    } catch {
      // Ignore broken saved state and start fresh.
    }
    setLoaded(true);
  }, []);

  useEffect(() => {
    if (!loaded) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // The browser's storage is full (large photos): keep working in memory.
    }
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
