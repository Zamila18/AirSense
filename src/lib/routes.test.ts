import { describe, expect, it } from "vitest";
import data from "@/data/routes.json";
import roads from "@/data/route-roads.json";
import { kmBetween, placeByName } from "@/lib/locations";
import { DEMO_PROFILES, type CheckIn, type HealthProfile } from "@/lib/profile";
import { LEVELS, type LevelId, type ProtectionId } from "@/lib/risk";
import {
  MODES, NODES, bestLeave, edgeAqi, leaveTimes, modeById, nodeAt, nodeOf, onPath, reachable, roadPath, routeOptions, routePath, tripMeter, tripTips,
  type ModeId, type RouteOption,
} from "@/lib/routes";

const { nadia, rafiq, healthyAdult, child } = DEMO_PROFILES;
const checkIn = (c: Partial<CheckIn> = {}): CheckIn => ({ breathing: 0, coughWheeze: 0, eyeThroat: 0, ...c });
const ids = (list: RouteOption[]) => list.map((o) => o.id);
const rank = (id: LevelId) => LEVELS.findIndex((l) => l.id === id);

/** Everything the page computes for one trip, at one leave hour */
function trip(from: string, to: string, mode: ModeId, profile: HealthProfile, opts: { h?: number; protection?: ProtectionId; checkIn?: CheckIn | null } = {}) {
  const protection = opts.protection ?? "none";
  const ctx = { profile, checkIn: opts.checkIn ?? null };
  const options = routeOptions(from, to, mode, opts.h ?? 0);
  const meter = tripMeter(options[0].avgAqi, modeById(mode), protection, ctx);
  const times = leaveTimes(from, to, mode, protection, ctx);
  const tips = tripTips({ option: options[0], mode: modeById(mode), protection, meter, profile, best: bestLeave(times), chosen: times[opts.h ?? 0] });
  return { options, meter, times, tips };
}

describe("the road network", () => {
  it("uses only places from bd-locations.json", () => {
    for (const n of NODES) expect(placeByName(n)?.name, n).toBe(n);
    for (const l of data.landmarks) expect(NODES).toContain(l.node);
  });

  it("is connected", () => {
    for (const n of NODES) expect(reachable(n).size, n).toBe(NODES.length);
  });

  it("has no duplicate roads", () => {
    const keys = data.edges.map((e) => [e.a, e.b].sort().join("|"));
    expect(new Set(keys).size).toBe(keys.length);
  });

  it("follows real streets: every road has a traced shape from its first area to its second", () => {
    for (const e of data.edges) {
      const road = roads.roads[`${e.a}|${e.b}` as keyof typeof roads.roads];
      expect(road, `${e.a}|${e.b}`).toBeDefined();
      expect(road.path.length, `${e.a}|${e.b}`).toBeGreaterThan(2);
      expect(road.path[0]).toEqual(nodeAt(e.a));
      expect(road.path.at(-1)).toEqual(nodeAt(e.b));
      // Streets are longer than a straight line, but no road takes a wild detour
      const straight = kmBetween(nodeAt(e.a), nodeAt(e.b));
      expect(road.km, `${e.a}|${e.b}`).toBeGreaterThanOrEqual(straight);
      expect(road.km, `${e.a}|${e.b}`).toBeLessThan(straight * 3 + 1);
    }
  });

  it("joins a route's roads end to end, in either direction", () => {
    expect(roadPath("Dhanmondi", "Mohammadpur")).toEqual([...roadPath("Mohammadpur", "Dhanmondi")].reverse());
    const path = routePath(["Mirpur", "Shyamoli", "Mohammadpur", "Dhanmondi", "Shahbagh"]);
    expect(path[0]).toEqual(nodeAt("Mirpur"));
    expect(path.at(-1)).toEqual(nodeAt("Shahbagh"));
    for (let i = 1; i < path.length; i++) expect(path[i], `point ${i}`).not.toEqual(path[i - 1]);
  });

  it("cuts the out-and-back stretch to an area's point down a side street", () => {
    // Dhanmondi's point is on Road 9A, off the way from Mohammadpur to Shahbagh
    const length = (p: [number, number][]) => p.slice(1).reduce((s, x, i) => s + kmBetween(p[i], x), 0);
    const joined = routePath(["Mohammadpur", "Dhanmondi", "Shahbagh"]);
    const plain = [...roadPath("Mohammadpur", "Dhanmondi"), ...roadPath("Dhanmondi", "Shahbagh").slice(1)];
    expect(length(joined)).toBeLessThan(length(plain) - 0.05);
    // The area's dot still lands on the drawn line, near its point
    expect(kmBetween(onPath(joined, nodeAt("Dhanmondi")), nodeAt("Dhanmondi"))).toBeLessThan(0.5);
  });

  it("reads landmarks and area names from the link", () => {
    expect(nodeOf("Dhaka University")).toBe("Shahbagh");
    expect(nodeOf("mirpur")).toBe("Mirpur");
    expect(nodeOf("Sylhet")).toBeNull();
  });
});

describe("route choices", () => {
  it("Mohammadpur → Shahbagh by rickshaw: the lake road is fastest and cleanest, with another way to compare", () => {
    const options = routeOptions("Mohammadpur", "Shahbagh", "rickshaw");
    expect(options[0].id).toBe("Mohammadpur>Dhanmondi>Shahbagh");
    expect(options[0].lenses).toEqual(expect.arrayContaining(["recommended", "fastest"]));
    expect(options.length).toBeGreaterThanOrEqual(2);
    // The spec's rules (§4.3) pick the next-lowest exposure, which goes via Azimpur, not Farmgate
    expect(options[1]).toMatchObject({ id: "Mohammadpur>Dhanmondi>Azimpur>Shahbagh", lenses: ["another"] });
  });

  it("Mirpur → Shahbagh: the fastest and the lowest air are different cards", () => {
    const options = routeOptions("Mirpur", "Shahbagh", "rickshaw");
    const fastest = options.find((o) => o.lenses.includes("fastest"))!;
    const lowest = options.find((o) => o.lenses.includes("lowestAir"))!;
    expect(fastest.id).toBe("Mirpur>Shyamoli>Farmgate>Shahbagh");
    expect(lowest.id).toBe("Mirpur>Shyamoli>Mohammadpur>Dhanmondi>Shahbagh");
    expect(fastest.id).not.toBe(lowest.id);
  });

  it("Mirpur → Motijheel: the fastest way by Hatirjheel is also recommended; the lowest air goes by the lake and Shahbagh", () => {
    // With real street lengths (owner, 5 Dec 2026) the way by Shahbagh is long enough that it breathes
    // more air in all, so the spec's "recommended via Dhanmondi and Shahbagh" (§8 test 4) is now the lowest-air card
    const options = routeOptions("Mirpur", "Motijheel", "rickshaw");
    expect(options[0]).toMatchObject({ id: "Mirpur>Mohakhali>Tejgaon>Moghbazar>Malibagh>Paltan>Motijheel", lenses: ["recommended", "fastest"] });
    expect(options.find((o) => o.lenses.includes("lowestAir"))!.nodes).toEqual(expect.arrayContaining(["Dhanmondi", "Shahbagh"]));
  });

  it("shows at most 3 cards, recommended first and never worse on exposure", () => {
    for (const [from, to] of [["Mohammadpur", "Shahbagh"], ["Mirpur", "Shahbagh"], ["Mirpur", "Motijheel"], ["Uttara", "Sadarghat"], ["Savar", "Jatrabari"]]) {
      for (const m of MODES) {
        const options = routeOptions(from, to, m.id);
        expect(options.length, `${from}→${to} ${m.id}`).toBeGreaterThanOrEqual(1);
        expect(options.length).toBeLessThanOrEqual(3);
        expect(options[0].lenses).toContain("recommended");
        for (const o of options.slice(1)) expect(options[0].exposure).toBeLessThanOrEqual(o.exposure);
      }
    }
  });

  it("has nothing to show for the same start and end", () => {
    expect(routeOptions("Mirpur", "Mirpur", "walk")).toEqual([]);
  });

  it("charges hotspot roads: through Farmgate the air is worse with the penalty than without", () => {
    for (const [from, to] of [["Mohammadpur", "Farmgate"], ["Mirpur", "Shahbagh"], ["Shyamoli", "Tejgaon"]]) {
      // The fastest way doesn't depend on the air, so it is the same road with and without the penalty
      const fastest = (penalty?: number) => routeOptions(from, to, "rickshaw", 0, penalty).find((o) => o.lenses.includes("fastest"))!;
      expect(fastest().nodes, `${from}→${to}`).toContain("Farmgate");
      expect(fastest(0).id).toBe(fastest().id);
      expect(fastest().avgAqi, `${from}→${to}`).toBeGreaterThan(fastest(0).avgAqi);
    }
    const edge = { a: "Farmgate", b: "Shahbagh", adjust: 0 };
    expect(edgeAqi(edge)).toBeGreaterThan(edgeAqi(edge, 0, 0));
  });
});

describe("the best time to leave", () => {
  it.each([["Mohammadpur", "Shahbagh"], ["Mirpur", "Motijheel"], ["Uttara", "Gulshan"]])("%s → %s is cleanest at 2 PM", (from, to) => {
    const times = leaveTimes(from, to, "rickshaw", "none", { profile: nadia });
    expect(times).toHaveLength(12);
    expect(times[0].label).toBe("9 AM");
    expect(bestLeave(times)?.label).toBe("2 PM");
  });
});

describe("the person's own level", () => {
  it("Nadia by rickshaw, no mask: very risky now, risky at 2 PM; a healthy adult takes care at 2 PM", () => {
    expect(trip("Mohammadpur", "Shahbagh", "rickshaw", nadia).meter.level.id).toBe("severe");
    expect(trip("Mohammadpur", "Shahbagh", "rickshaw", nadia, { h: 5 }).meter.level.id).toBe("high");
    expect(trip("Mohammadpur", "Shahbagh", "rickshaw", healthyAdult, { h: 5 }).meter.level.id).toBe("moderate");
  });

  it("a closed car protects better than an open rickshaw", () => {
    expect(trip("Mohammadpur", "Shahbagh", "car", nadia).meter.score).toBeLessThan(trip("Mohammadpur", "Shahbagh", "rickshaw", nadia).meter.score);
  });
});

describe("safety", () => {
  const flare = checkIn({ breathing: 3, coughWheeze: 3, eyeThroat: 2 });
  const urgent = checkIn({ redFlags: ["severeBreathing"] });

  it("a flare never shows below Risky and puts 'put the trip off' first", () => {
    for (const m of MODES) {
      for (const protection of ["none", "n95"] as ProtectionId[]) {
        const t = trip("Mohammadpur", "Shahbagh", m.id, nadia, { h: 5, protection, checkIn: flare });
        expect(rank(t.meter.level.id), m.id).toBeGreaterThanOrEqual(rank("high"));
        expect(t.tips[0].key).toBe("flarePostpone");
      }
    }
  });

  it("urgent help gives no tips", () => {
    const t = trip("Mohammadpur", "Shahbagh", "rickshaw", nadia, { checkIn: urgent });
    expect(t.meter.urgent).toBe(true);
    expect(t.tips).toEqual([]);
  });

  it("never tells anyone to take a medicine, and keeps the reliever line for people who have one", () => {
    const medicines = /inhaler|salbutamol|tablet|steroid|puff/i;
    for (const p of [nadia, rafiq, healthyAdult, child]) {
      for (const m of MODES) {
        for (const h of [0, 5, 11]) {
          const { tips } = trip("Mirpur", "Motijheel", m.id, p, { h });
          for (const tip of tips) expect(/take/i.test(tip.text.en) && medicines.test(tip.text.en), tip.text.en).toBe(false);
          if (p === rafiq) expect(tips.map((x) => x.key)).not.toContain("reliever");
        }
      }
    }
  });

  it("gives children no N95 advice", () => {
    for (const m of MODES) {
      for (const protection of ["none", "surgicalMask", "n95"] as ProtectionId[]) {
        const { tips } = trip("Mohammadpur", "Shahbagh", m.id, child, { protection });
        expect(tips.some((t) => t.n95), `${m.id} ${protection}`).toBe(false);
      }
    }
  });

  it("keeps at most 4 tips, safety before comfort", () => {
    const { tips } = trip("Mohammadpur", "Shahbagh", "rickshaw", nadia);
    expect(tips.length).toBeLessThanOrEqual(4);
    expect(tips[0].key).toBe("postpone");
    expect(ids(routeOptions("Mohammadpur", "Shahbagh", "rickshaw"))[0]).toBe("Mohammadpur>Dhanmondi>Shahbagh");
  });
});
