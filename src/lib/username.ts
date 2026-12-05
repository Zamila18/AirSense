// Usernames (owner, 5 Dec 2026): every account picks one when it signs up, and people find each
// other by name or @username in the top search bar. Sample accounts carry theirs in the data files.
import accounts from "@/data/accounts.json";
import people from "@/data/people.json";
import doctors from "@/data/doctors.json";
import events from "@/data/events.json";

/** 3 to 20 characters: starts with a letter, then letters, numbers, dots or underscores */
export const USERNAME_PATTERN = /^[a-z][a-z0-9._]{2,19}$/;

/** "@Nadia.Rahman " → "nadia.rahman" */
export const normalizeUsername = (raw: string) => raw.trim().replace(/^@+/, "").toLowerCase();

/** Every sample account's username, by its display name */
export const SAMPLE_USERNAMES: Record<string, string> = Object.fromEntries([
  ...accounts.accounts.map((a) => [a.name, a.username]),
  ...people.people.map((p) => [p.name, p.username]),
  ...doctors.doctors.map((d) => [d.name, d.username]),
  ...Object.values(events.orgs).map((o) => [o.en, o.username]),
]);

/** The username of a signed-in account: the one it signed up with, else the sample account's */
export function usernameOf(session: { name: string; username?: string } | null | undefined): string | undefined {
  return session?.username ?? (session ? SAMPLE_USERNAMES[session.name] : undefined);
}

export type UsernameProblem = "format" | "taken";

/** Why a username can't be used, or null when it can. `taken` adds the usernames signed up in this browser. */
export function usernameProblem(raw: string, taken: string[] = []): UsernameProblem | null {
  const u = normalizeUsername(raw);
  if (!USERNAME_PATTERN.test(u)) return "format";
  if (Object.values(SAMPLE_USERNAMES).includes(u) || taken.includes(u)) return "taken";
  return null;
}

/** A starting idea from a full name, whole words only: "Dr. Nadia Rahman" → "nadia.rahman" ("" when the name has no Latin letters) */
export function suggestUsername(name: string): string {
  const words = name.toLowerCase().replace(/^dr\.?\s+/, "").split(/[^a-z0-9]+/).filter(Boolean);
  while (words.length && !/^[a-z]/.test(words[0])) words.shift();
  let s = "";
  for (const w of words) {
    const next = s ? `${s}.${w}` : w;
    if (next.length > 20) break;
    s = next;
  }
  if (!s && words[0]) s = words[0].slice(0, 20);
  return USERNAME_PATTERN.test(s) ? s : "";
}
