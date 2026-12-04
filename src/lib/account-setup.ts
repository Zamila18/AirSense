// Account setup for doctors, schools and employers, and social-service organizations (owner, 4 Dec 2026):
// the sign-up form asks only for name, email and password (plus the BMDC number for doctors); the rest
// is asked in a popup on the dashboard, one question per screen, every one skippable, and can be
// changed later on the account's Profile page. Questions live in data/account-setup.json.
import setup from "@/data/account-setup.json";
import seeds from "@/data/account-profiles.json";
import { DEMO_ORG_ACCOUNTS, type DemoState, type Role } from "@/lib/demo-store";

export type SetupRole = "doctor" | "institution" | "org";
export type QuestionType = "photo" | "single" | "multi" | "text" | "longText" | "place" | "places" | "number" | "hours" | "contact";

export interface Localized {
  en: string;
  bn: string;
}

export interface SetupQuestion {
  id: string;
  type: QuestionType;
  optional?: boolean;
  short: Localized;
  title: Localized;
  sub: Localized;
  options?: Record<string, Localized>;
  unit?: string;
  /** After a number: " years" / " বছর" */
  suffix?: Localized;
  min?: number;
  max?: number;
  placeholder?: Localized;
}

export type Answers = Record<string, unknown>;
export interface Hours {
  from?: string;
  to?: string;
}
export interface Contact {
  name?: string;
  phone?: string;
}

export const SETUP_ROLES: SetupRole[] = ["doctor", "institution", "org"];
export const isSetupRole = (role: Role | undefined | null): role is SetupRole => !!role && (SETUP_ROLES as string[]).includes(role);

const SETUP = setup as unknown as Record<SetupRole, { intro: { sub: Localized }; questions: SetupQuestion[] }>;
const SEEDS = seeds as unknown as Record<string, Answers>;

export const setupQuestions = (role: SetupRole): SetupQuestion[] => SETUP[role].questions;
export const setupIntro = (role: SetupRole): Localized => SETUP[role].intro.sub;
export const questionById = (role: SetupRole, id: string) => SETUP[role].questions.find((q) => q.id === id);

/** One account's answers are kept under "role:name" */
export const accountKey = (role: SetupRole, name: string) => `${role}:${name}`;

/** Saved answers, or the sample answers of the demo accounts when nothing was saved in this browser */
export function accountAnswers(saved: Record<string, Answers> | undefined, role: SetupRole, name: string): Answers {
  const key = accountKey(role, name);
  return saved?.[key] ?? SEEDS[key] ?? {};
}

export function isAnswered(q: SetupQuestion, v: unknown): boolean {
  if (v === undefined || v === null) return false;
  switch (q.type) {
    case "multi":
    case "places":
      return Array.isArray(v) && v.length > 0;
    case "number":
      return typeof v === "number" && Number.isFinite(v);
    case "hours": {
      const h = v as Hours;
      return !!h.from && !!h.to;
    }
    case "contact": {
      const c = v as Contact;
      return !!c.name?.trim() && !!c.phone?.trim();
    }
    default:
      return typeof v === "string" && v.trim() !== "";
  }
}

/** Ready to move on: an answer that is complete and in range (an empty answer is skipped, not wrong) */
export function isValid(q: SetupQuestion, v: unknown): boolean {
  if (!isAnswered(q, v)) return false;
  if (q.type === "number") {
    const n = v as number;
    return n >= (q.min ?? -Infinity) && n <= (q.max ?? Infinity);
  }
  if (q.type === "hours") {
    const h = v as Hours;
    return (h.from ?? "") < (h.to ?? "");
  }
  return true;
}

/** How much of the profile is filled in, 0–100. Optional questions (photo, bio) don't count against it. */
export function accountCompletion(role: SetupRole, answers: Answers) {
  const counted = setupQuestions(role).filter((q) => !q.optional);
  const missing = counted.filter((q) => !isAnswered(q, answers[q.id])).map((q) => q.id);
  return { percent: Math.round(((counted.length - missing.length) / counted.length) * 100), missing };
}

/** The profile picture: a doctor's photo, an organization's logo */
export function accountPhoto(answers: Answers): string | undefined {
  const v = answers.photo ?? answers.logo;
  return typeof v === "string" && v ? v : undefined;
}

/**
 * The answers behind a social-service organization's events. The signed-in organization sees its own;
 * everyone else sees the demo account that runs that organization's events.
 */
export function socialOrgAnswers(state: DemoState, orgId: string): Answers {
  const own = state.session?.role === "org" && state.session.org === orgId ? state.session.name : null;
  const name = own ?? DEMO_ORG_ACCOUNTS.org.find((a) => a.org === orgId)?.name;
  return name ? accountAnswers(state.accountProfiles, "org", name) : {};
}

/** The organization a school or employer, or a social-service organization, is shown as (owner, 4 Dec 2026: one per account) */
export function orgForAnswer(role: SetupRole, id: string, value: unknown): string | null {
  if (role === "institution" && id === "type") return ["office", "factory", "construction"].includes(value as string) ? "dg" : "gv";
  if (role === "org" && id === "kind") return value === "ngo" || value === "volunteers" ? "o-green" : "o-waste";
  return null;
}
