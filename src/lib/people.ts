// Who can open whose profile (owner, 5 Dec 2026):
//   general users (and parents) see doctors' and organizations' profiles;
//   doctors and organizations (schools, employers, social-service orgs) see general users' profiles;
//   doctors and organizations never see each other's.
// A general user's profile is public information only. Health shows only to the person's own doctor.
import data from "@/data/people.json";
import doctors from "@/data/doctors.json";
import type { Role } from "@/lib/demo-store";
import type { Localized } from "@/lib/profile";

export interface Person {
  id: string;
  name: string;
  area: string;
  /** "2026-11-21" */
  joined: string;
  points: number;
  reports: number;
  about?: Localized;
  /** The doctor (data/doctors.json id) whose patient this is */
  doctor?: string;
  /** Key in patients.json and demo-profiles.json */
  health?: string;
}

export type ProfileKind = "user" | "doctor" | "org";

export const PEOPLE = data.people as Person[];

export const findPerson = (id: string) => PEOPLE.find((p) => p.id === id);

const VIEWS: Partial<Record<Role, ProfileKind[]>> = {
  user: ["doctor", "org"],
  parent: ["doctor", "org"],
  doctor: ["user"],
  institution: ["user"],
  org: ["user"],
};

/** Whether someone signed in as `viewer` may open a profile of this kind. Your own is always yours to see. */
export function canViewProfile(viewer: Role | undefined, target: ProfileKind, own = false): boolean {
  if (own) return true;
  return !!viewer && (VIEWS[viewer] ?? []).includes(target);
}

/** The demo doctor id ("farhana") for a signed-in doctor's name, if it is one of the sample doctors */
export const doctorIdByName = (name: string | undefined) => doctors.doctors.find((d) => d.name === name)?.id;

/** Health on a profile: only for the signed-in doctor's own patients */
export function seesHealth(viewer: { role: Role; name: string } | null | undefined, person: Person): boolean {
  return viewer?.role === "doctor" && !!person.doctor && doctorIdByName(viewer.name) === person.doctor;
}

/** Search by name or area, case-insensitive */
export function searchPeople(query: string, people: Person[] = PEOPLE): Person[] {
  const q = query.trim().toLowerCase();
  if (!q) return people;
  return people.filter((p) => p.name.toLowerCase().includes(q) || p.area.toLowerCase().includes(q));
}

/**
 * A steady sample of people for a list (who reported a hotspot, who is interested in an event):
 * the same seed always gives the same people, in the same order.
 */
export function pickPeople(seed: string, count: number, people: Person[] = PEOPLE): Person[] {
  let h = 0;
  for (const c of seed) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  const start = h % people.length;
  // A step with no common factor with the length visits every person once
  const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : a);
  const step = [5, 7, 11, 13].find((s) => gcd(s, people.length) === 1) ?? 1;
  const out: Person[] = [];
  for (let i = 0; i < Math.min(count, people.length); i++) out.push(people[(start + i * step) % people.length]);
  return out;
}
