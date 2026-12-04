// Who may do what in organizations: one table, one function (super prompt section 2.4). Round 1
// uses it to show or hide actions in the demo views; Phase 2 runs the same table on the server
// for every call. A denied action shows "Only … can do this", never a blank screen.
import type { Localized } from "@/lib/profile";

export type OrgRole =
  | "citizen"
  | "parent"
  | "student"
  | "worker"
  | "teacher"
  | "supervisor"
  | "health_focal"
  | "inst_admin"
  | "field_officer"
  | "event_coord"
  | "social_admin"
  | "admin";

export type Action =
  | "seeOwnMeter"
  | "seeEvents"
  | "seeChildNotices"
  | "seeGroupSchedule"
  | "decideActivity"
  | "sendParentNotice"
  | "sendWorkerNotice"
  | "seeExtraCareFlags"
  | "seeAggregateHealth"
  | "logObservation"
  | "manageMembers"
  | "verifyOrgs"
  | "seeAreaReports"
  | "handleReports"
  | "resolveTask"
  | "postEvent"
  | "moderateEvents"
  | "notifyEvent"
  | "publishAreaReport";

/** any: always · ownChild: the target is their child · ownGroup: one of their groups in their organization · self: themselves · org: anything in their organization · capped: allowed, with the notice caps */
export type Scope = "any" | "ownChild" | "ownGroup" | "self" | "org" | "capped";

export const ROLES: OrgRole[] = ["citizen", "parent", "student", "worker", "teacher", "supervisor", "health_focal", "inst_admin", "field_officer", "event_coord", "social_admin", "admin"];
const EVERYONE = Object.fromEntries(ROLES.map((r) => [r, "any"])) as Record<OrgRole, Scope>;

export const MATRIX: Record<Action, Partial<Record<OrgRole, Scope>>> = {
  seeOwnMeter: EVERYONE,
  seeEvents: EVERYONE,
  seeChildNotices: { parent: "ownChild" },
  seeGroupSchedule: { parent: "ownChild", student: "ownGroup", worker: "ownGroup", teacher: "ownGroup", supervisor: "ownGroup", health_focal: "org", inst_admin: "org" },
  decideActivity: { teacher: "ownGroup", supervisor: "ownGroup", inst_admin: "org" },
  sendParentNotice: { teacher: "ownGroup", inst_admin: "org" },
  sendWorkerNotice: { supervisor: "ownGroup", inst_admin: "org" },
  seeExtraCareFlags: { parent: "ownChild", student: "self", worker: "self", teacher: "ownGroup", supervisor: "ownGroup", health_focal: "org", inst_admin: "org" },
  seeAggregateHealth: { health_focal: "org", inst_admin: "org" },
  logObservation: { student: "self", worker: "self", teacher: "ownGroup", supervisor: "ownGroup", health_focal: "org" },
  manageMembers: { inst_admin: "org", social_admin: "org" },
  verifyOrgs: { admin: "any" },
  seeAreaReports: { field_officer: "org", social_admin: "org", admin: "any" },
  handleReports: { field_officer: "org", social_admin: "org" },
  resolveTask: { field_officer: "org", social_admin: "org" },
  postEvent: { field_officer: "org", event_coord: "org", social_admin: "org" },
  moderateEvents: { admin: "any" },
  notifyEvent: { event_coord: "capped", social_admin: "capped" },
  publishAreaReport: { social_admin: "org" },
};

export interface Actor {
  id?: string;
  orgId?: string;
  groupIds?: string[];
  childIds?: string[];
}
export interface Target {
  personId?: string;
  orgId?: string;
  groupId?: string;
  childId?: string;
}

/** May this role do this? With an actor and a target, the scope is checked too (a teacher of Class 3 cannot open Class 4). */
export function can(role: OrgRole, action: Action, actor?: Actor, target?: Target): boolean {
  const scope = MATRIX[action][role];
  if (!scope) return false;
  if (!target) return true;
  const sameOrg = !target.orgId || target.orgId === actor?.orgId;
  switch (scope) {
    case "any":
    case "capped":
      return true;
    case "ownChild":
      return !!target.childId && !!actor?.childIds?.includes(target.childId);
    case "ownGroup":
      return sameOrg && !!target.groupId && !!actor?.groupIds?.includes(target.groupId);
    case "self":
      return !!target.personId && target.personId === actor?.id;
    case "org":
      return !!target.orgId && target.orgId === actor?.orgId;
  }
}

export const ROLE_NAME: Record<OrgRole, Localized> = {
  citizen: { en: "Citizens", bn: "নাগরিক" },
  parent: { en: "Parents", bn: "অভিভাবক" },
  student: { en: "Students", bn: "শিক্ষার্থী" },
  worker: { en: "Workers", bn: "কর্মী" },
  teacher: { en: "Teachers", bn: "শিক্ষক" },
  supervisor: { en: "Supervisors", bn: "সুপারভাইজার" },
  health_focal: { en: "Health focal persons", bn: "স্বাস্থ্য সমন্বয়ক" },
  inst_admin: { en: "Institution admins", bn: "প্রতিষ্ঠান প্রশাসক" },
  field_officer: { en: "Field officers", bn: "মাঠ কর্মকর্তা" },
  event_coord: { en: "Event coordinators", bn: "ইভেন্ট সমন্বয়ক" },
  social_admin: { en: "Organization admins", bn: "সংস্থা প্রশাসক" },
  admin: { en: "Platform admins", bn: "প্ল্যাটফর্ম প্রশাসক" },
};

/** "Only teachers, supervisors and institution admins can do this." */
export function onlyMessage(action: Action, among: OrgRole[] = ROLES): Localized {
  const who = among.filter((r) => MATRIX[action][r]).map((r) => ROLE_NAME[r]);
  const join = (xs: string[], and: string) => (xs.length <= 1 ? xs.join("") : `${xs.slice(0, -1).join(", ")} ${and} ${xs[xs.length - 1]}`);
  return {
    en: `Only ${join(who.map((w) => w.en.toLowerCase()), "and")} can do this.`,
    bn: `শুধু ${join(who.map((w) => w.bn), "ও")} এটা করতে পারেন।`,
  };
}
