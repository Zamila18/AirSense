import { describe, expect, it } from "vitest";
import { can, MATRIX, ROLES, onlyMessage, type Action, type OrgRole } from "@/lib/permissions";
import { formatNumber, formatTime, mayDeliverNow, parentMessage, planDelivery, workerMessage, type QueuedNotice } from "@/lib/notices";
import { aggregateVisible, isManagedChild, visibleToOrg } from "@/lib/privacy";
import { eventNoticeAllowed, eventStatus, icsFor, listEvents, nearestEvent, needsAirTip, SAMPLE_EVENTS, shareLinks, shareText, AREA_POS, type OrgEvent } from "@/lib/events";
import { evaluateActivity, getInst, messageFor } from "@/lib/institutions";

// ---- Permissions: every cell of the section 2.4 matrix ----
const EXPECTED: Record<Action, OrgRole[]> = {
  seeOwnMeter: ROLES,
  seeEvents: ROLES,
  seeChildNotices: ["parent"],
  seeGroupSchedule: ["parent", "student", "worker", "teacher", "supervisor", "health_focal", "inst_admin"],
  decideActivity: ["teacher", "supervisor", "inst_admin"],
  sendParentNotice: ["teacher", "inst_admin"],
  sendWorkerNotice: ["supervisor", "inst_admin"],
  seeExtraCareFlags: ["parent", "student", "worker", "teacher", "supervisor", "health_focal", "inst_admin"],
  seeAggregateHealth: ["health_focal", "inst_admin"],
  logObservation: ["student", "worker", "teacher", "supervisor", "health_focal"],
  manageMembers: ["inst_admin", "social_admin"],
  verifyOrgs: ["admin"],
  seeAreaReports: ["field_officer", "social_admin", "admin"],
  handleReports: ["field_officer", "social_admin"],
  resolveTask: ["field_officer", "social_admin"],
  postEvent: ["field_officer", "event_coord", "social_admin"],
  moderateEvents: ["admin"],
  notifyEvent: ["event_coord", "social_admin"],
  publishAreaReport: ["social_admin"],
};

describe("permissions matrix", () => {
  const cells = (Object.keys(MATRIX) as Action[]).flatMap((action) => ROLES.map((role) => [action, role, EXPECTED[action].includes(role)] as const));
  it.each(cells)("%s by %s → %s", (action, role, allowed) => {
    expect(can(role, action)).toBe(allowed);
  });
  it("a teacher sees only their own class", () => {
    const hasan = { orgId: "gv", groupIds: ["gv-c3a"] };
    expect(can("teacher", "seeExtraCareFlags", hasan, { orgId: "gv", groupId: "gv-c3a" })).toBe(true);
    expect(can("teacher", "seeExtraCareFlags", hasan, { orgId: "gv", groupId: "gv-c4a" })).toBe(false);
    expect(can("teacher", "decideActivity", hasan, { orgId: "dg", groupId: "gv-c3a" })).toBe(false);
  });
  it("a parent sees only their own child", () => {
    const nusrat = { childIds: ["ayaan"] };
    expect(can("parent", "seeChildNotices", nusrat, { childId: "ayaan" })).toBe(true);
    expect(can("parent", "seeChildNotices", nusrat, { childId: "tasnim" })).toBe(false);
  });
  it("an admin of School A cannot read School B", () => {
    expect(can("inst_admin", "seeAggregateHealth", { orgId: "gv" }, { orgId: "gv" })).toBe(true);
    expect(can("inst_admin", "seeAggregateHealth", { orgId: "gv" }, { orgId: "other-school" })).toBe(false);
  });
  it("a member sees only their own flag", () => {
    expect(can("worker", "seeExtraCareFlags", { id: "dg-jamal" }, { personId: "dg-jamal" })).toBe(true);
    expect(can("worker", "seeExtraCareFlags", { id: "dg-jamal" }, { personId: "dg-shapla" })).toBe(false);
  });
  it("explains who can do a denied action", () => {
    expect(onlyMessage("sendParentNotice").en).toBe("Only teachers and institution admins can do this.");
  });
});

// ---- Notices ----
describe("messages", () => {
  const gv = getInst("gv");
  const today = "2026-12-03";
  const hasan = gv.staff.find((s) => s.id === "gv-hasan")!.name;
  const practice = evaluateActivity(gv, gv.activities.find((a) => a.id === "gv-c3-practice")!);
  it("fills the parent message in both languages, with Bangla digits", () => {
    const m = messageFor(gv, practice, "move_indoors", null, today, hasan)!;
    expect(m.en).toContain("moved indoors");
    expect(m.en).toContain("AQI about 165");
    expect(m.en).toContain("10:00 AM");
    expect(m.bn).toContain("১৬৫");
    expect(m.bn).toContain("সকাল ১০টা");
    expect(m.bn).not.toMatch(/\d/);
    expect(m.en).not.toMatch(/\{\w+\}/);
    expect(m.bn).not.toMatch(/\{\w+\}/);
  });
  it("uses one generic reliever line, never a child's name or condition", () => {
    const m = messageFor(gv, practice, "move_indoors", null, today, hasan)!;
    expect(m.en).toContain("If your child has a prescribed reliever");
    for (const child of gv.members) expect(m.en).not.toContain(child.name.en);
    expect(m.en.toLowerCase()).not.toContain("asthma");
  });
  it("sends nothing for Go ahead", () => {
    const base = { group: hasan, activity: hasan, time: "10:00", aqi: 80, teacher: hasan, school: hasan };
    expect(parentMessage({ ...base, decision: "continue" })).toBeNull();
    expect(workerMessage({ ...base, decision: "continue" })).toBeNull();
  });
  it("tells workers about water, rest and shade when work moves", () => {
    const dg = getInst("dg");
    const e = evaluateActivity(dg, dg.activities.find((a) => a.id === "dg-loading-day")!);
    const m = messageFor(dg, e, "reschedule", e.slots[0], today, dg.staff[1].name)!;
    expect(m.en).toMatch(/^Loading and unloading at 12:00 PM today is moved to 3:00 PM–6:00 PM because/);
    expect(m.bn).not.toMatch(/{w+}/);
    expect(m.en).toMatch(/water.*shade/);
  });
  it("formats time and numbers for each language", () => {
    expect(formatTime("07:45", "en")).toBe("7:45 AM");
    expect(formatTime("15:00", "en")).toBe("3:00 PM");
    expect(formatTime("10:00", "bn")).toBe("সকাল ১০টা");
    expect(formatTime("10:20", "bn")).toBe("সকাল ১০:২০");
    expect(formatTime("18:30", "bn")).toBe("সন্ধ্যা ৬:৩০");
    expect(formatNumber(1250, "bn")).toBe("১,২৫০");
  });
});

describe("delivery rules", () => {
  const n = (type: QueuedNotice["type"], entity: string, urgent = false): QueuedNotice => ({ recipient: "nusrat", type, entity, date: "2026-12-03", urgent });
  it("dedupes, caps at 3 a day and bundles the rest", () => {
    const q = [n("activity_changed", "a1"), n("activity_changed", "a1"), n("activity_changed", "a2"), n("prepare_tomorrow", "a3"), n("institution_notice", "x"), n("institution_notice", "y")];
    const r = planDelivery(q);
    expect(r.send).toHaveLength(3);
    expect(r.digest).toHaveLength(2);
  });
  it("urgent messages are never capped", () => {
    const q = [n("activity_changed", "a1"), n("activity_changed", "a2"), n("activity_changed", "a3"), n("urgent_member", "ayaan", true)];
    expect(planDelivery(q).send.map((x) => x.type)).toContain("urgent_member");
  });
  it("quiet hours: urgent always, a change starting within 2 hours, otherwise wait", () => {
    const quiet = { from: "22:00", to: "07:00" };
    expect(mayDeliverNow({ type: "urgent_member", urgent: true }, "23:30", quiet)).toBe(true);
    expect(mayDeliverNow({ type: "activity_changed", startsInMinutes: 90 }, "06:00", quiet)).toBe(true);
    expect(mayDeliverNow({ type: "activity_changed", startsInMinutes: 200 }, "06:00", quiet)).toBe(false);
    expect(mayDeliverNow({ type: "institution_notice" }, "23:00", quiet)).toBe(false);
    expect(mayDeliverNow({ type: "institution_notice" }, "08:00", quiet)).toBe(true);
  });
});

describe("privacy", () => {
  it("share level none exposes nothing", () => {
    expect(visibleToOrg("none")).toEqual({ flag: false, reliever: false, note: false });
    expect(visibleToOrg("extra_care_flag")).toEqual({ flag: true, reliever: true, note: false });
    expect(visibleToOrg("flag_and_plan_note").note).toBe(true);
  });
  it("hides counts below 10 inside an institution and below 20 in public", () => {
    expect(aggregateVisible(9, "internal")).toBe(false);
    expect(aggregateVisible(10, "internal")).toBe(true);
    expect(aggregateVisible(19, "public")).toBe(false);
    expect(aggregateVisible(20, "public")).toBe(true);
  });
  it("under 18 is a managed child", () => {
    expect(isManagedChild(17)).toBe(true);
    expect(isManagedChild(18)).toBe(false);
  });
  it("revoking a flag takes it out of the decision at once", () => {
    const gv = getInst("gv");
    const pe = gv.activities.find((a) => a.id === "gv-c12-pe")!;
    expect(evaluateActivity(gv, pe, { rafi: "extra_care_flag" }).result.groups).toEqual(["sensitive"]);
    expect(evaluateActivity(gv, pe, { rafi: "none" }).result.groups).toEqual(["standard"]);
  });
});

// ---- Events ----
describe("events", () => {
  const home = AREA_POS.Mohammadpur;
  const ev = (id: string) => SAMPLE_EVENTS.find((e) => e.id === id)!;
  it("works out the status from the clock", () => {
    expect(eventStatus(ev("ev2"), "2026-12-03T08:30")).toBe("happening");
    expect(eventStatus(ev("ev1"), "2026-12-03T08:30")).toBe("upcoming");
    expect(eventStatus(ev("ev2"), "2026-12-03T10:00")).toBe("past");
    expect(eventStatus(ev("ev4"), "2026-12-03T08:30")).toBe("postponed");
  });
  it("lists happening-now and upcoming events near home, hiding past ones", () => {
    const now = listEvents(SAMPLE_EVENTS, { home, tab: "happening" });
    expect(now.map((x) => x.ev.id)).toEqual(["ev2"]);
    const later = listEvents(SAMPLE_EVENTS, { home, tab: "upcoming" });
    expect(later.map((x) => x.ev.id)).toEqual(["ev5", "ev1", "ev3", "ev7", "ev4", "ev8"]);
    expect(listEvents(SAMPLE_EVENTS, { home, radiusKm: 1 }).map((x) => x.ev.id)).toEqual(["ev5", "ev1"]);
    expect(listEvents(SAMPLE_EVENTS, { home, radiusKm: 10 }).map((x) => x.ev.id)).toContain("ev6");
    expect(listEvents(SAMPLE_EVENTS, { home, now: "2026-12-12T00:00" }).map((x) => x.ev.id)).toEqual(["ev4", "ev8"]);
  });
  it("Home shows the nearest event happening now first", () => {
    expect(nearestEvent(SAMPLE_EVENTS, { home })?.ev.id).toBe("ev2");
    expect(nearestEvent(SAMPLE_EVENTS, { home, now: "2026-12-03T11:00" })?.ev.id).toBe("ev5");
    expect(nearestEvent(SAMPLE_EVENTS, { home, now: "2026-12-03T19:00" })?.ev.id).toBe("ev1");
  });
  it("the air tip is information only, from AQI 151 or 38 °C", () => {
    expect(needsAirTip(ev("ev3").forecast)).toBe(true);
    expect(needsAirTip(ev("ev1").forecast)).toBe(false);
    expect(needsAirTip({ aqi: 90, temp: 38 })).toBe(true);
  });
  it("share text has no health data and links are encoded", () => {
    const t = shareText(ev("ev1"), { en: "Saturday", bn: "শনিবার" }, { en: "7:00 AM", bn: "সকাল ৭টা" });
    expect(t.en).toContain("Krishi Market");
    expect(t.en).not.toMatch(/asthma|risk|level|AQI/i);
    const links = shareLinks("https://example.org/e?id=1", t.en);
    expect(links.x).toContain(encodeURIComponent("https://example.org/e?id=1"));
    expect(links.whatsapp.startsWith("https://wa.me/?text=")).toBe(true);
  });
  it("makes a calendar file in Dhaka time", () => {
    const ics = icsFor(ev("ev1") as OrgEvent, "https://example.org");
    expect(ics).toContain("DTSTART:20261205T010000Z");
    expect(ics).toContain("SUMMARY:Krishi Market back road clean-up");
  });
  it("event notices: never to children, one per event, at most 2 a week", () => {
    const base = { isChild: false, optedIn: true, sentThisWeek: 0, alreadyForThisEvent: false, km: 2 };
    expect(eventNoticeAllowed(base)).toBe(true);
    expect(eventNoticeAllowed({ ...base, isChild: true })).toBe(false);
    expect(eventNoticeAllowed({ ...base, sentThisWeek: 2 })).toBe(false);
    expect(eventNoticeAllowed({ ...base, alreadyForThisEvent: true })).toBe(false);
    expect(eventNoticeAllowed({ ...base, optedIn: false })).toBe(false);
  });
});
