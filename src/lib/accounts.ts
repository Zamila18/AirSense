// "Controller" helpers for the admin portal: sample accounts plus demo sign-ups,
// with the admin's actions (stored in the browser) applied on top.
import data from "@/data/accounts.json";
import type { DemoAccount, DemoState } from "@/lib/demo-store";

export type AccountStatus = "active" | "suspended";
export type DoctorStatus = "verified" | "pending" | "rejected";

export function allAccounts(state: DemoState): (DemoAccount & { status: AccountStatus })[] {
  const sample = data.accounts as DemoAccount[];
  return [...state.signups, ...sample]
    .filter((a) => !state.admin.deleted.includes(a.id))
    .map((a) => ({ ...a, status: state.admin.suspended.includes(a.id) ? "suspended" : "active" }));
}

export function doctorStatus(id: string, state: DemoState): DoctorStatus {
  if (state.admin.approvedDoctors.includes(id)) return "verified";
  if (state.admin.rejectedDoctors.includes(id)) return "rejected";
  const v = data.verification.find((x) => x.id === id);
  return (v?.status as DoctorStatus | undefined) ?? "pending";
}

export function isParticipating(id: string, state: DemoState): boolean {
  if (id in state.admin.participating) return state.admin.participating[id];
  return data.verification.find((x) => x.id === id)?.participating ?? false;
}
