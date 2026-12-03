import { describe, expect, it } from "vitest";
import { DEMO_PROFILES, emptyProfile, type HealthProfile } from "@/lib/profile";
import { profileCompletion } from "@/lib/profileCompletion";

const { nadia, rafiq, healthyAdult } = DEMO_PROFILES;
const make = (base: HealthProfile, patch: Partial<HealthProfile>): HealthProfile => ({ ...base, ...patch });
const section = (p: HealthProfile, id: string) => profileCompletion(p).sections.find((s) => s.id === id)!;

describe("profileCompletion", () => {
  it("a new user starts at 0%, with conditions first in the banner", () => {
    const c = profileCompletion(emptyProfile());
    expect(c.percent).toBe(0);
    expect(c.next).toBe("conditions");
    expect(c.importantMissing).toBe(true);
  });

  it("Nadia: 72%, and the banner asks for the control check next", () => {
    const c = profileCompletion(nadia);
    expect(c.percent).toBe(72); // 20 + 25 × 2/3 + 20 + 15 + 0 + 0
    expect(c.next).toBe("controlCheck");
    expect(c.missing).toEqual(["controlCheck", "reports"]);
    expect(c.importantMissing).toBe(false);
  });

  it("Rafiq: 80% (no reports and no emergency contact yet)", () => {
    expect(profileCompletion(rafiq).percent).toBe(80);
  });

  it("'Prefer not to say' and 'I don't know' count as answered", () => {
    const p = make(nadia, { heightCm: "preferNot", weightKg: "unknown", controlCheck: "unknown", personalBestPef: "unknown" });
    expect(section(p, "basics").missing).toEqual([]);
    expect(section(p, "breathing").missing).toEqual([]);
    expect(section(p, "medicines").missing).toEqual([]);
  });

  it("fields hidden for this person leave the denominator", () => {
    expect(section(rafiq, "basics").total).toBe(7); // no pregnancy question for men
    expect(section(make(rafiq, { sex: "female", age: 30 }), "basics").total).toBe(8);
    expect(section(make(rafiq, { sex: "female", age: 60 }), "basics").total).toBe(7); // shown for ages 12 to 55 only
    expect(section(rafiq, "breathing").total).toBe(2); // no control check or mMRC without asthma or COPD
    expect(section(make(rafiq, { conditions: ["copd"] }), "breathing").total).toBe(3);
    expect(section(rafiq, "medicines").total).toBe(2); // personal best PEF is for asthma only
  });

  it("'I don't have any reports' completes the reports section; an unconfirmed report doesn't", () => {
    expect(section(make(nadia, { reports: "none" }), "reports").score).toBe(10);
    const unconfirmed = { id: "r1", date: "2026-11-01", confirmed: false, doctorApproved: false, values: {} };
    expect(section(make(nadia, { reports: [unconfirmed] }), "reports").score).toBe(0);
    expect(section(make(nadia, { reports: [{ ...unconfirmed, confirmed: true }] }), "reports").score).toBe(10);
  });

  it("medicines count only when each has the doctor's instructions, or 'None'", () => {
    const blank = make(nadia, { medicines: [{ name: "Reliever inhaler", type: "reliever", instructions: " " }] });
    expect(section(blank, "medicines").missing).toContain("medicines");
    expect(profileCompletion(blank).importantMissing).toBe(true);
    expect(section(make(nadia, { medicines: "none" }), "medicines").missing).not.toContain("medicines");
  });

  it("the linked doctor is a bonus: the emergency contact completes the safety section", () => {
    const p = make(healthyAdult, { emergencyContact: { name: "Sample contact", phone: "01700-000000" }, linkedDoctor: null });
    expect(section(p, "safety").score).toBe(10);
  });

  it("a complete profile is 100% with nothing to ask", () => {
    const p = make(nadia, {
      controlCheck: { daySymptoms: false, nightWaking: false, relieverUse: false, activityLimit: false },
      reports: "none",
      emergencyContact: { name: "Sample contact", phone: "01700-000000" },
    });
    const c = profileCompletion(p);
    expect(c.percent).toBe(100);
    expect(c.next).toBeNull();
    expect(c.missing).toEqual([]);
  });

  it("measures answers, not health: 'none' everywhere still completes", () => {
    const p = make(healthyAdult, { emergencyContact: { name: "Sample contact", phone: "01700-000000" } });
    expect(profileCompletion(p).percent).toBe(100);
  });
});
