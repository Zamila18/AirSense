import { describe, expect, it } from "vitest";
import { accountAnswers, accountCompletion, accountKey, accountPhoto, isAnswered, isValid, orgForAnswer, questionById, setupQuestions, socialOrgAnswers } from "@/lib/account-setup";
import { INITIAL_STATE } from "@/lib/demo-store";

describe("account setup questions", () => {
  it("asks each kind of account for a picture first, and it is optional", () => {
    for (const role of ["doctor", "institution", "org"] as const) {
      const [first] = setupQuestions(role);
      expect(first.type).toBe("photo");
      expect(first.optional).toBe(true);
    }
  });

  it("has English and Bangla for every question and option", () => {
    for (const role of ["doctor", "institution", "org"] as const) {
      for (const q of setupQuestions(role)) {
        for (const text of [q.title, q.sub, q.short]) expect(text.en && text.bn).toBeTruthy();
        for (const o of Object.values(q.options ?? {})) expect(o.en && o.bn).toBeTruthy();
      }
    }
  });
});

describe("answers", () => {
  const fee = questionById("doctor", "fee")!;
  const hours = questionById("doctor", "hours")!;
  const contact = questionById("org", "contact")!;

  it("counts an answer only when it is complete", () => {
    expect(isAnswered(questionById("doctor", "consult")!, [])).toBe(false);
    expect(isAnswered(hours, { from: "16:00" })).toBe(false);
    expect(isAnswered(contact, { name: "Desk", phone: " " })).toBe(false);
    expect(isAnswered(contact, { name: "Desk", phone: "01900-000002" })).toBe(true);
  });

  it("checks ranges and that hours end after they start", () => {
    expect(isValid(fee, 800)).toBe(true);
    expect(isValid(fee, 20000)).toBe(false);
    expect(isValid(hours, { from: "21:00", to: "16:00" })).toBe(false);
    expect(isValid(hours, { from: "16:00", to: "21:00" })).toBe(true);
  });

  it("leaves optional questions out of the completion", () => {
    const empty = accountCompletion("doctor", {});
    expect(empty.percent).toBe(0);
    expect(empty.missing).not.toContain("photo");
    expect(empty.missing).not.toContain("bio");
    expect(accountCompletion("doctor", accountAnswers({}, "doctor", "Dr. Farhana Islam")).percent).toBe(100);
  });

  it("asks doctors for qualifications and years of experience without counting them against the profile", () => {
    const years = questionById("doctor", "experience")!;
    expect(questionById("doctor", "qualifications")!.optional).toBe(true);
    expect(years.optional).toBe(true);
    expect(years.suffix?.en && years.suffix?.bn).toBeTruthy();
    expect(isValid(years, 12)).toBe(true);
    expect(isValid(years, 75)).toBe(false);
    expect(accountCompletion("doctor", { ...accountAnswers({}, "doctor", "Dr. Farhana Islam"), experience: undefined, qualifications: undefined }).percent).toBe(100);
  });
});

describe("saved and sample answers", () => {
  it("falls back to the demo account's sample answers", () => {
    expect(accountAnswers({}, "doctor", "Dr. Farhana Islam").fee).toBe(800);
    expect(accountAnswers({}, "doctor", "Dr. Someone New")).toEqual({});
  });

  it("uses what was saved in this browser, even when it is empty (a new sign-up)", () => {
    const key = accountKey("doctor", "Dr. Farhana Islam");
    expect(accountAnswers({ [key]: {} }, "doctor", "Dr. Farhana Islam")).toEqual({});
  });

  it("finds the picture whether it is a photo or a logo", () => {
    expect(accountPhoto({ photo: "data:image/jpeg;base64,x" })).toBe("data:image/jpeg;base64,x");
    expect(accountPhoto({ logo: "data:image/jpeg;base64,y" })).toBe("data:image/jpeg;base64,y");
    expect(accountPhoto({})).toBeUndefined();
  });

  it("shows an event organization's own logo to itself and the demo account's to everyone else", () => {
    const own = { ...INITIAL_STATE, session: { role: "org" as const, name: "New Volunteers", org: "o-green" }, accountProfiles: { "org:New Volunteers": { logo: "mine" } } };
    expect(accountPhoto(socialOrgAnswers(own, "o-green"))).toBe("mine");
    expect(socialOrgAnswers(INITIAL_STATE, "o-green").kind).toBe("ngo");
  });
});

describe("which dashboard an account opens", () => {
  it("maps a school or employer type, and an organization kind, to its sample data", () => {
    expect(orgForAnswer("institution", "type", "factory")).toBe("dg");
    expect(orgForAnswer("institution", "type", "university")).toBe("gv");
    expect(orgForAnswer("org", "kind", "volunteers")).toBe("o-green");
    expect(orgForAnswer("org", "kind", "city")).toBe("o-waste");
    expect(orgForAnswer("doctor", "fee", 800)).toBeNull();
  });
});
