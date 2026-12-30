// The health profile: its shape, and what data/profile-schema.json says about each field.
// Front-end only (CLAUDE.md 0.4): answers are sample data or typed into the demo onboarding, and
// are saved in this browser only, with the rest of the demo state (owner, 3 Dec 2026).
import schema from "@/data/profile-schema.json";
import rules from "@/data/risk-rules.json";
import demo from "@/data/demo-profiles.json";
import empty from "@/data/new-user.json";
import { placeByName } from "@/lib/locations";

export type Lang = "en" | "bn";
export interface Localized {
  en: string;
  bn: string;
}
/** "Prefer not to say" and "I don't know". Both count as answered. */
export type Escape = "preferNot" | "unknown";

export type ConditionId = "asthma" | "copd" | "pastTb" | "rhinitis" | "heart" | "hypertension" | "diabetes" | "other" | "none" | "notSure";
export type FlareUpId = "none" | "oralSteroids" | "er" | "hospital";
/** Check-in answers that open the urgent-help screen at once (Appendix C). */
export type RedFlag = "severeBreathing" | "blueLips" | "chestPain" | "confusion" | "cannotSpeak";

export interface Medicine {
  name: string;
  type: "reliever" | "preventer" | "other";
  /** The doctor's exact instructions. "Take" reminders repeat these and nothing else. */
  instructions: string;
  times?: string[];
}

/** GINA's four questions about the past 4 weeks: true = yes. */
export interface ControlCheck {
  daySymptoms: boolean;
  nightWaking: boolean;
  relieverUse: boolean;
  activityLimit: boolean;
}

export interface MedicalReport {
  id: string;
  /** ISO date of the test. */
  date: string;
  /** The user checked the values on the review screen. Nothing counts before that. */
  confirmed: boolean;
  /** A doctor approved the findings. Only then do they move the meter (owner, 3 Dec 2026). */
  doctorApproved: boolean;
  values: {
    fev1PctPredicted?: number;
    fev1Fvc?: number;
    eosinophilsAboveRange?: boolean;
    fenoPpb?: number;
    spo2?: number;
    pao2?: number;
  };
}

export interface HealthProfile {
  /** Health-data consent, asked before step 3. false = declined: treated as general population. */
  consent: boolean | null;
  language: Lang | null;
  homeArea: string | null;
  workArea: string | null;
  age: number | null;
  sex: "female" | "male" | "preferNot" | null;
  heightCm: number | Escape | null;
  weightKg: number | Escape | null;
  pregnant: "yes" | "no" | "preferNot" | null;
  conditions: ConditionId[] | "preferNot" | null;
  flareUps: FlareUpId[] | Escape | null;
  controlCheck: ControlCheck | Escape | null;
  mmrc: number | Escape | null;
  medicines: Medicine[] | "none" | "preferNot" | null;
  actionPlan: "yes" | "no" | "notSure" | null;
  /** Most separate reliever uses a day that the written action plan allows, if the doctor entered it. */
  relieverLimitPerDay?: number | null;
  personalBestPef: number | "unknown" | null;
  smoking: "never" | "former" | "current" | "vaping" | "preferNot" | null;
  cigarettesPerDay?: number | null;
  secondHandSmoke: "yes" | "no" | "preferNot" | null;
  cookingFuel: "gas" | "electric" | "biomass" | "kerosene" | "other" | "preferNot" | null;
  dustyWork: "yes" | "no" | "preferNot" | null;
  dustyWorkType?: string | null;
  commute: "walk" | "rickshaw" | "bus" | "cng" | "car" | "bike" | "wfh" | null;
  protectionOwned: ("n95" | "surgical" | "cloth" | "purifier" | "none")[] | null;
  reports: MedicalReport[] | "none" | null;
  emergencyContact: { name: string; phone: string } | null;
  linkedDoctor?: string | null;
  /** Set by the doctor (Nadia 1.50, later 1.35; Rafiq 1.10). Always wins over the computed factor. */
  doctorApprovedFactor?: number | null;
}

/** One daily check-in (blueprint 5.4 plus the owner's additions). */
export interface CheckIn {
  /** ISO date. History entries need it; today's check-in may leave it out. */
  date?: string;
  /** 0–4 each. Together they make the symptom score, 0–12. */
  breathing: number;
  coughWheeze: number;
  eyeThroat: number;
  nightWaking?: boolean;
  /** Separate times the reliever was used today. */
  relieverTimes?: number;
  outdoorMinutes?: number;
  /** Today's oxygen reading, 70–100 %. */
  spo2?: number;
  /** Today's peak flow, 50–800 L/min. */
  pef?: number;
  redFlags?: RedFlag[];
  /** For the record only; never changes the level. */
  nearDustOrSmoke?: boolean;
  note?: string;
}

export type SectionId = "basics" | "breathing" | "medicines" | "exposures" | "reports" | "safety";

export interface FieldDef {
  id: keyof HealthProfile;
  step: number | null;
  section: SectionId;
  /** "place": a district or city area anywhere in Bangladesh (lib/locations), plus any quick options */
  type: "single" | "multi" | "number" | "yesNoSet" | "scale" | "medicines" | "reports" | "contact" | "text" | "place";
  options?: string[];
  exclusive?: string[];
  escapes?: string[];
  items?: string[];
  min?: number;
  max?: number;
  unit?: string;
  /** Not counted by the completion ring. */
  optional?: boolean;
  showIf?: { sex?: string; ageFrom?: number; ageTo?: number; conditionsAny?: ConditionId[]; smoking?: string; dustyWork?: string };
}

export const SCHEMA = schema as unknown as {
  sections: { id: SectionId; weight: number }[];
  steps: { step: number; id: string; alwaysRequired?: boolean; consentBefore?: boolean }[];
  fields: FieldDef[];
  bannerOrder: (keyof HealthProfile)[];
  important: (keyof HealthProfile)[];
};

export type DemoProfileId = "nadia" | "rafiq" | "healthyAdult" | "child";
/** Fictional sample profiles (data/demo-profiles.json). */
export const DEMO_PROFILES = Object.fromEntries(Object.entries(demo).filter(([key]) => key !== "_note")) as unknown as Record<DemoProfileId, HealthProfile>;

/** A fresh, empty profile for a patient who has just signed up. Nothing sensitive is pre-filled. */
export function emptyProfile(): HealthProfile {
  const p = structuredClone(empty) as Record<string, unknown>;
  delete p._note;
  return p as unknown as HealthProfile;
}

const RESPIRATORY_OR_HEART = rules.healthStatus.respiratoryOrHeart as ConditionId[];

/** The conditions picked, or [] if the question was skipped or declined. */
export const conditionList = (p: HealthProfile): ConditionId[] => (Array.isArray(p.conditions) ? p.conditions : []);
export const hasCondition = (p: HealthProfile, ...ids: ConditionId[]) => conditionList(p).some((c) => ids.includes(c));
/** Known when the person picked anything, "none" included; "not sure" and "prefer not to say" are not known. */
export const conditionsKnown = (p: HealthProfile) => conditionList(p).length > 0 && !hasCondition(p, "notSure");
export const isRespiratoryOrHeart = (p: HealthProfile) => hasCondition(p, ...RESPIRATORY_OR_HEART);
export const medicineList = (p: HealthProfile): Medicine[] => (Array.isArray(p.medicines) ? p.medicines : []);
export const hasMedicines = (p: HealthProfile) => medicineList(p).length > 0;
export const hasReliever = (p: HealthProfile) => medicineList(p).some((m) => m.type === "reliever");
export const isChild = (p: HealthProfile, under = 13) => typeof p.age === "number" && p.age < under;

/** Whether the schema shows this field for this person (pregnancy only for women 12–55, and so on). */
export function isVisible(f: FieldDef, p: HealthProfile): boolean {
  const s = f.showIf;
  if (!s) return true;
  if (s.sex && p.sex !== s.sex) return false;
  if (s.ageFrom != null && !(typeof p.age === "number" && p.age >= s.ageFrom)) return false;
  if (s.ageTo != null && !(typeof p.age === "number" && p.age <= s.ageTo)) return false;
  if (s.conditionsAny && !hasCondition(p, ...s.conditionsAny)) return false;
  if (s.smoking && p.smoking !== s.smoking) return false;
  if (s.dustyWork && p.dustyWork !== s.dustyWork) return false;
  return true;
}

/** Whether the person has gone through this field. Escapes, "none" and "not applicable" count. */
export function isAnswered(f: FieldDef, p: HealthProfile): boolean {
  const v = p[f.id] as unknown;
  if (v == null || v === "") return false;
  const escape = typeof v === "string" && (f.escapes ?? []).includes(v);
  switch (f.type) {
    case "single":
      return typeof v === "string" && (escape || (f.options ?? []).includes(v));
    case "text":
      return typeof v === "string" && v.trim() !== "";
    case "place":
      // "other" was the answer for anywhere outside the seven Dhaka areas before 4 Dec 2026
      return typeof v === "string" && ((f.options ?? []).includes(v) || v === "other" || placeByName(v) != null);
    case "multi":
      return escape || (Array.isArray(v) && v.length > 0);
    case "number":
    case "scale":
      return escape || (typeof v === "number" && v >= (f.min ?? -Infinity) && v <= (f.max ?? Infinity));
    case "yesNoSet":
      return escape || (typeof v === "object" && (f.items ?? []).every((k) => typeof (v as Record<string, unknown>)[k] === "boolean"));
    case "medicines":
      return v === "none" || escape || (Array.isArray(v) && v.length > 0 && (v as Medicine[]).every((m) => m.instructions.trim() !== ""));
    case "reports":
      return v === "none" || (Array.isArray(v) && (v as MedicalReport[]).some((r) => r.confirmed));
    case "contact": {
      const c = v as { name?: string; phone?: string };
      return !!c.name?.trim() && !!c.phone?.trim();
    }
  }
}

/** "2026-12-03" moved by whole days or months, as an ISO date. */
export function isoAdd(iso: string, { days = 0, months = 0 }: { days?: number; months?: number }) {
  const d = new Date(`${iso}T00:00:00Z`);
  d.setUTCMonth(d.getUTCMonth() + months);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

/** Confirmed reports from the last `months` months. Older ones show "Older than 12 months" and stop counting. */
export function recentReports(p: HealthProfile, today: string, months = 12): MedicalReport[] {
  if (!Array.isArray(p.reports)) return [];
  const since = isoAdd(today, { months: -months });
  return p.reports.filter((r) => r.confirmed && r.date >= since && r.date <= today);
}
