import { describe, expect, it } from "vitest";
import { PEOPLE, canViewProfile, findPerson, hotspotReporters, pickPeople, searchPeople, seesHealth } from "@/lib/people";
import data from "@/data/people.json";

describe("who can open whose profile", () => {
  it("lets general users and parents see each other, doctors and organizations", () => {
    for (const viewer of ["user", "parent"] as const) {
      expect(canViewProfile(viewer, "user")).toBe(true);
      expect(canViewProfile(viewer, "doctor")).toBe(true);
      expect(canViewProfile(viewer, "org")).toBe(true);
    }
  });

  it("lets doctors and organizations see general users", () => {
    for (const viewer of ["doctor", "org", "institution"] as const) expect(canViewProfile(viewer, "user")).toBe(true);
  });

  it("never lets doctors and organizations see each other", () => {
    expect(canViewProfile("doctor", "org")).toBe(false);
    expect(canViewProfile("org", "doctor")).toBe(false);
    expect(canViewProfile("institution", "doctor")).toBe(false);
  });

  it("always shows you your own profile, and nothing when signed out", () => {
    expect(canViewProfile("user", "user", true)).toBe(true);
    expect(canViewProfile(undefined, "doctor")).toBe(false);
  });
});

describe("health on a profile", () => {
  const nadia = findPerson("nadia")!;
  it("is shown only to the person's own doctor", () => {
    expect(seesHealth({ role: "doctor", name: "Dr. Farhana Islam" }, nadia)).toBe(true);
    expect(seesHealth({ role: "doctor", name: "Dr. Tanvir Ahmed" }, nadia)).toBe(false);
    expect(seesHealth({ role: "org", name: "Dhaka City Waste Team" }, nadia)).toBe(false);
    expect(seesHealth({ role: "user", name: "Sumaiya Akter" }, nadia)).toBe(false);
    expect(seesHealth({ role: "doctor", name: "Dr. Farhana Islam" }, findPerson("sumaiya")!)).toBe(false);
  });

  it("is never part of the public profile data", () => {
    const text = JSON.stringify(data.people);
    for (const word of ["condition", "medicine", "asthma", "inhaler", "score"]) expect(text.toLowerCase()).not.toContain(word);
  });
});

describe("finding people", () => {
  it("searches by name, @username or area, ignoring case", () => {
    expect(searchPeople("mohammadpur").map((p) => p.id)).toEqual(["nadia", "shirin"]);
    expect(searchPeople("KAMAL").map((p) => p.id)).toEqual(["kamal"]);
    expect(searchPeople("@sabbir.dev").map((p) => p.id)).toEqual(["sabbir"]);
    expect(searchPeople("runs").map((p) => p.id)).toEqual(["farzana"]);
    expect(searchPeople("  ")).toHaveLength(PEOPLE.length);
  });

  it("picks the same people for the same list every time, each once", () => {
    const a = pickPeople("ev1", 6);
    expect(pickPeople("ev1", 6)).toEqual(a);
    expect(new Set(a.map((p) => p.id)).size).toBe(6);
    expect(pickPeople("h1", 50)).toHaveLength(PEOPLE.length);
  });

  it("names the same hotspot reporters on the map and the organization's board", () => {
    const board = hotspotReporters("h1", 14);
    const map = hotspotReporters("h1", 14, false, 3);
    expect(map.shown).toEqual(board.shown.slice(0, 3));
    expect(board.shown.length + board.more).toBe(14);
    expect(map.shown.length + map.more).toBe(14);
    expect(hotspotReporters("h4", 3, true).shown[0].id).toBe("nadia");
    expect(hotspotReporters("h5", 2).shown).toHaveLength(2);
  });
});
