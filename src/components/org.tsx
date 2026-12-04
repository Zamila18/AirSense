"use client";

// Shared pieces for the institution and parent views (owner, 4 Dec 2026). Decisions are grey pills
// with an icon (DESIGN.md #30: colour only for risk); the AQI keeps its level colour as a small dot.
import { CheckCircle2, SlidersHorizontal, House, CalendarClock, CalendarX2, Lock, School, Factory } from "lucide-react";
import { Pill, Notice, Segmented, HAIRLINE } from "@/components/kit";
import { useDemo, type ViewAs } from "@/lib/demo-store";
import { useL, useNum } from "@/lib/i18n";
import { DECISION_LABEL, DECISION_SHORT, type Decision } from "@/lib/activityDecision";
import { getInst, type Institution, type InstId, type Member } from "@/lib/institutions";
import { onlyMessage, type Action, type Actor, type OrgRole } from "@/lib/permissions";
import { aqiCategory, aqiHex, AQI_BN } from "@/lib/levels";
import type { Localized } from "@/lib/profile";
import config from "@/data/app-config.json";
import { cn } from "@/lib/utils";

export const DECISION_ICON: Record<Decision, React.ComponentType<{ className?: string }>> = {
  continue: CheckCircle2,
  modify: SlidersHorizontal,
  move_indoors: House,
  reschedule: CalendarClock,
  cancel: CalendarX2,
};

export function DecisionPill({ decision, full, className }: { decision: Decision; full?: boolean; className?: string }) {
  const l = useL();
  const Icon = DECISION_ICON[decision];
  const label = (full ? DECISION_LABEL : DECISION_SHORT)[decision];
  return (
    <Pill className={cn("gap-1.5", className)}>
      <Icon className="size-3.5" /> {l(label.en, label.bn)}
    </Pill>
  );
}

/** The AQI with its level colour as a small dot: risk keeps its colour (DESIGN.md #30). */
export function AqiChip({ aqi, about, className }: { aqi: number; about?: boolean; className?: string }) {
  const l = useL();
  const num = useNum();
  const cat = aqiCategory(aqi);
  return (
    <span className={cn("inline-flex items-center gap-1.5 rounded-full bg-muted px-2.5 py-0.5 text-xs font-medium", HAIRLINE, className)} title={l(cat.label, AQI_BN[cat.level])}>
      <span aria-hidden className="size-2 rounded-full" style={{ background: aqiHex(aqi) }} />
      {l(`AQI ${about ? "about " : ""}${aqi}`, `একিউআই ${about ? "প্রায় " : ""}${num(aqi)}`)}
      <span className="text-muted-foreground">· {l(cat.label, AQI_BN[cat.level])}</span>
    </span>
  );
}

export const tx = (l: <T>(en: T, bn: T) => T, s: Localized) => l(s.en, s.bn);

/** Who the institution demo is showing, worked out from the "View as" switch. */
export interface InstView {
  inst: Institution;
  viewAs: ViewAs;
  role: OrgRole;
  /** The staff member or member being shown */
  who: Localized;
  personId: string;
  actor: Actor;
  me: Member;
}

const ROLE_FOR: Record<"school" | "factory", Record<ViewAs, OrgRole>> = {
  school: { admin: "inst_admin", lead: "teacher", health: "health_focal", member: "student" },
  factory: { admin: "inst_admin", lead: "supervisor", health: "health_focal", member: "worker" },
};

export function useInstView(): InstView {
  const { state } = useDemo();
  const inst = getInst(state.community.inst);
  const viewAs = state.community.viewAs;
  const role = ROLE_FOR[inst.kind][viewAs];
  const me = inst.members.find((m) => m.id === inst.me) as Member;
  const staff = inst.staff.find((s) => s.role === role);
  const who = viewAs === "member" ? me.name : staff!.name;
  const personId = viewAs === "member" ? me.id : staff!.id;
  const groupIds = viewAs === "member" ? [me.group] : (staff?.groups ?? []);
  return { inst, viewAs, role, who, personId, actor: { id: personId, orgId: inst.id, groupIds }, me };
}

export const TODAY = config.today;
export const NOW_TIME = config.demoNow.slice(11);

/** The institution picker and the "View as" switch, so a judge can see each person's screen. */
export function InstitutionBar() {
  const { state, update } = useDemo();
  const l = useL();
  const v = useInstView();
  const school = v.inst.kind === "school";
  const set = (patch: Partial<typeof state.community>) => update((s) => ({ ...s, community: { ...s.community, ...patch } }));
  return (
    <div className={cn("mb-5 flex flex-col gap-3 rounded-[1.5rem] bg-card p-4 shadow-card md:flex-row md:items-center md:justify-between")}>
      <div className="flex flex-col gap-2">
        <span className="text-xs font-medium text-muted-foreground">{l("Demo institution", "ডেমো প্রতিষ্ঠান")}</span>
        <Segmented<InstId>
          label={l("Demo institution", "ডেমো প্রতিষ্ঠান")}
          value={state.community.inst}
          onChange={(inst) => set({ inst })}
          options={[
            { value: "gv", label: <span className="inline-flex items-center gap-1.5"><School className="size-3.5" /> {l("School", "স্কুল")}</span> },
            { value: "dg", label: <span className="inline-flex items-center gap-1.5"><Factory className="size-3.5" /> {l("Factory", "কারখানা")}</span> },
          ]}
        />
      </div>
      <div className="flex flex-col gap-2 md:items-end">
        <span className="text-xs font-medium text-muted-foreground">{l("View as", "যার চোখে দেখছেন")} · {tx(l, v.who)}</span>
        <Segmented<ViewAs>
          label={l("View as", "যার চোখে দেখছেন")}
          value={v.viewAs}
          onChange={(viewAs) => set({ viewAs })}
          options={[
            { value: "admin", label: l("Admin", "প্রশাসক") },
            { value: "lead", label: school ? l("Teacher", "শিক্ষক") : l("Supervisor", "সুপারভাইজার") },
            { value: "health", label: l("Health focal", "স্বাস্থ্য সমন্বয়ক") },
            { value: "member", label: school ? l("Student", "শিক্ষার্থী") : l("Worker", "কর্মী") },
          ]}
        />
      </div>
    </div>
  );
}

/** A denied action: a friendly "Only … can do this", never a blank screen. */
export function Denied({ action, among, className }: { action: Action; among?: OrgRole[]; className?: string }) {
  const l = useL();
  return (
    <Notice icon={Lock} className={className}>
      {tx(l, onlyMessage(action, among))}
    </Notice>
  );
}

export function ReasonList({ items, className }: { items: Localized[]; className?: string }) {
  const l = useL();
  return (
    <ul className={cn("flex flex-col gap-1.5 text-sm", className)}>
      {items.map((r, i) => (
        <li key={i} className="flex gap-2">
          <span aria-hidden className="mt-2 size-1 shrink-0 rounded-full bg-foreground/50" />
          <span>{tx(l, r)}</span>
        </li>
      ))}
    </ul>
  );
}

/** The roles an institution has, for "Only … can do this" */
export const INSTITUTION_ROLES: OrgRole[] = ["parent", "student", "worker", "teacher", "supervisor", "health_focal", "inst_admin"];
