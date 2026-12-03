// The completion ring: how much of the profile the person has gone through, not how ill they
// are. "Prefer not to say", "I don't know", "None" and "Not applicable" all count as answered,
// and fields the schema hides for this person (pregnancy for men, mMRC without COPD) leave the
// denominator. Weights per section come from data/profile-schema.json.
import { SCHEMA, isAnswered, isVisible, type HealthProfile, type SectionId } from "@/lib/profile";

export interface SectionCompletion {
  id: SectionId;
  weight: number;
  answered: number;
  total: number;
  /** This section's share of the 100, e.g. 16.7 of its 25. */
  score: number;
  missing: (keyof HealthProfile)[];
}

export interface Completion {
  /** 0–100, shown in the ring and as text ("72%"). */
  percent: number;
  sections: SectionCompletion[];
  /** Unanswered fields that help the meter, most useful first (the banner's order). */
  missing: (keyof HealthProfile)[];
  /** The field the Home banner asks for next, or null when nothing useful to the meter is missing. */
  next: keyof HealthProfile | null;
  /** Conditions or medicine instructions are missing: the badge on the avatar. */
  importantMissing: boolean;
}

export function profileCompletion(p: HealthProfile): Completion {
  const sections = SCHEMA.sections.map(({ id, weight }) => {
    const fields = SCHEMA.fields.filter((f) => f.section === id && !f.optional && isVisible(f, p));
    const missing = fields.filter((f) => !isAnswered(f, p)).map((f) => f.id);
    const answered = fields.length - missing.length;
    return { id, weight, answered, total: fields.length, score: fields.length ? (answered / fields.length) * weight : weight, missing };
  });
  const unanswered = new Set(sections.flatMap((s) => s.missing));
  const missing = SCHEMA.bannerOrder.filter((id) => unanswered.has(id));
  return {
    percent: Math.round(sections.reduce((sum, s) => sum + s.score, 0)),
    sections,
    missing,
    next: missing[0] ?? null,
    importantMissing: SCHEMA.important.some((id) => unanswered.has(id)),
  };
}
