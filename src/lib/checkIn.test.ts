import { describe, expect, it } from "vitest";
import { DANGER_SIGNS, READINGS, answerCheckIn, isUrgentCheckIn, markSafe, readingProblem, saveCheckIn } from "@/lib/checkIn";
import { INITIAL_STATE, withDemoPatient, type DemoState } from "@/lib/demo-store";
import { evaluateMeter } from "@/lib/meter";

// Nadia (fictional): personal best peak flow 400
const start = withDemoPatient(INITIAL_STATE);
const meter = (s: DemoState, aqi = 140) => evaluateMeter({ aqi, profile: s.health, checkIn: s.todayCheckIn });
const full = {
  breathing: 2, coughWheeze: 1, eyeThroat: 3, nightWaking: true, relieverTimes: 2,
  pef: 350, spo2: 97, nearDustOrSmoke: true, note: "মাথাব্যথা, headache",
};

describe("what opens Urgent help", () => {
  it("'Very hard' is saved, is urgent and opens Urgent help", () => {
    const r = answerCheckIn(start, "severe");
    expect(r.openUrgent).toBe(true);
    expect(r.state).toMatchObject({ emergency: true, checkInToday: "severe" });
    expect(meter(r.state).urgent).toBe(true);
  });

  it.each(DANGER_SIGNS.filter((d) => d.id !== "severeBreathing").map((d) => d.id))("danger sign %s", (id) => {
    const r = saveCheckIn(answerCheckIn(start, "usual").state, { redFlags: [id] });
    expect(r.openUrgent).toBe(true);
    expect(r.state.emergency).toBe(true);
    expect(meter(r.state).urgent).toBe(true);
  });

  it.each([
    [{ breathing: 4 }, true], [{ breathing: 3 }, false],
    [{ spo2: 91 }, true], [{ spo2: 92 }, false],
    [{ pef: 199 }, true], [{ pef: 200 }, false],
  ])("limit %o → %s", (patch, urgent) => {
    const r = saveCheckIn(answerCheckIn(start, "uncomfortable").state, patch);
    expect(r.openUrgent).toBe(urgent);
    expect(r.state.emergency).toBe(urgent);
    expect(meter(r.state).urgent).toBe(urgent);
  });
});

describe("one check-in, one level", () => {
  it("'Very hard' and 'Very bad' breathing save the same thing", () => {
    const button = answerCheckIn(start, "severe").state;
    const details = saveCheckIn(answerCheckIn(start, "usual").state, { breathing: 4 }).state;
    expect(details).toEqual(button);
  });

  it("lowering 'Very bad' breathing takes the danger sign away with it", () => {
    const s = saveCheckIn(answerCheckIn(start, "severe").state, { breathing: 2 }).state;
    expect(s.todayCheckIn?.redFlags).toEqual([]);
    expect(s.checkInToday).toBe("uncomfortable");
  });

  it("the note and dust or smoke never change the level", () => {
    const s = answerCheckIn(start, "uncomfortable").state;
    const r = saveCheckIn(s, { note: "headache", nearDustOrSmoke: true });
    expect(meter(r.state)).toEqual(meter(s));
  });
});

describe("nothing is lost", () => {
  it("every field survives a save and a reload", () => {
    const s = saveCheckIn(answerCheckIn(start, "uncomfortable").state, full).state;
    expect(JSON.parse(JSON.stringify(s)).todayCheckIn).toEqual({ ...full, redFlags: [] });
  });

  it("changing the answer keeps the other details", () => {
    const s = saveCheckIn(answerCheckIn(start, "uncomfortable").state, full).state;
    expect(answerCheckIn(s, "usual").state.todayCheckIn).toEqual({ ...full, breathing: 0, redFlags: [] });
  });

  it("a note written while a danger sign is saved does not reopen Urgent help", () => {
    const s = { ...saveCheckIn(start, { redFlags: ["chestPain"] }).state, emergency: false };
    const r = saveCheckIn(s, { note: "x" });
    expect(r.openUrgent).toBe(false);
    expect(meter(r.state).urgent).toBe(true);
  });
});

describe("after 'I'm safe now'", () => {
  const severe = answerCheckIn(start, "severe").state;
  const safe = markSafe(severe);

  it("ends the pause and asks again, but keeps the answer and the urgent card", () => {
    expect(safe).toMatchObject({ emergency: false, askAgain: true });
    expect(safe.todayCheckIn).toEqual(severe.todayCheckIn);
    expect(meter(safe).urgent).toBe(true);
    // Even clean air does not end it
    expect(meter(safe, 20).urgent).toBe(true);
  });

  it.each([["usual"], ["uncomfortable"]] as const)("'%s' ends the urgent card and the question", (choice) => {
    const r = answerCheckIn(safe, choice);
    expect(r.openUrgent).toBe(false);
    expect(r.state).toMatchObject({ askAgain: false, emergency: false });
    expect(meter(r.state).urgent).toBe(false);
  });

  it("'Very hard' opens Urgent help again", () => {
    const r = answerCheckIn(safe, "severe");
    expect(r.openUrgent).toBe(true);
    expect(r.state).toMatchObject({ askAgain: false, emergency: true });
  });

  it.each([[{ spo2: 88 }], [{ pef: 150 }], [{ redFlags: ["chestPain" as const] }]])("'As usual' does not hide %o", (patch) => {
    const s = markSafe(saveCheckIn(start, patch).state);
    const r = answerCheckIn(s, "usual");
    expect(r.openUrgent).toBe(true);
    expect(meter(r.state).urgent).toBe(true);
  });
});

describe("readings too low to be likely", () => {
  it.each([
    ["spo2", 69, "low"], ["spo2", 70, null], ["spo2", 100, null], ["spo2", 101, "range"],
    ["pef", 49, "low"], ["pef", 50, null], ["pef", 800, null], ["pef", 801, "range"],
  ] as const)("%s %d → %s", (k, value, expected) => {
    expect(readingProblem(value, READINGS[k])).toBe(expected);
  });

  it("no check-in is never urgent", () => {
    expect(isUrgentCheckIn(start.health, null)).toBe(false);
  });
});
