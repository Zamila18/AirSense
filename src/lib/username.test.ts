import { describe, expect, it } from "vitest";
import { SAMPLE_USERNAMES, USERNAME_PATTERN, normalizeUsername, suggestUsername, usernameOf, usernameProblem } from "@/lib/username";
import accounts from "@/data/accounts.json";
import people from "@/data/people.json";
import doctors from "@/data/doctors.json";
import events from "@/data/events.json";

describe("usernames", () => {
  it("gives every sample account a valid username, the same one in every file", () => {
    const all = [
      ...accounts.accounts.map((a) => [a.name, a.username]),
      ...people.people.map((p) => [p.name, p.username]),
      ...doctors.doctors.map((d) => [d.name, d.username]),
      ...Object.values(events.orgs).map((o) => [o.en, o.username]),
    ];
    for (const [name, username] of all) {
      expect(USERNAME_PATTERN.test(username), username).toBe(true);
      expect(SAMPLE_USERNAMES[name]).toBe(username);
    }
  });

  it("never gives two people the same username", () => {
    const owners = new Map<string, string>();
    for (const [name, username] of Object.entries(SAMPLE_USERNAMES)) {
      expect(owners.get(username) ?? name, username).toBe(name);
      owners.set(username, name);
    }
  });

  it("reads what people type: no @, no capitals, no spaces around", () => {
    expect(normalizeUsername("  @Nadia.Rahman ")).toBe("nadia.rahman");
  });

  it("asks for 3 to 20 letters, numbers, dots or underscores, starting with a letter", () => {
    expect(usernameProblem("ab")).toBe("format");
    expect(usernameProblem("1nadia")).toBe("format");
    expect(usernameProblem("nadia rahman")).toBe("format");
    expect(usernameProblem("a".repeat(21))).toBe("format");
    expect(usernameProblem("tania_92")).toBeNull();
  });

  it("refuses a username someone already has", () => {
    expect(usernameProblem("nadia.rahman")).toBe("taken");
    expect(usernameProblem("@Dr.Farhana")).toBe("taken");
    expect(usernameProblem("tania_92", ["tania_92"])).toBe("taken");
  });

  it("knows a signed-in account's username", () => {
    expect(usernameOf({ name: "Nadia Rahman" })).toBe("nadia.rahman");
    expect(usernameOf({ name: "Tania Akter", username: "tania_92" })).toBe("tania_92");
    expect(usernameOf(null)).toBeUndefined();
  });

  it("suggests one from a full name", () => {
    expect(suggestUsername("Dr. Nadia Rahman")).toBe("nadia.rahman");
    expect(suggestUsername("Green Dhaka Volunteers")).toBe("green.dhaka");
    expect(suggestUsername("নাদিয়া")).toBe("");
  });
});
