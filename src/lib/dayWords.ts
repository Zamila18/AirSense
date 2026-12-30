// The day words that must agree with the person's own card: tomorrow's level, what to carry, and the
// line under Home's headline. Words only: the levels come from lib/meter and the outdoor answer from
// lib/outdoor. Nothing here tells anyone to take a medicine.
//
// WHEN A REMINDER SHOWS IS NOT SIGNED BY A DOCTOR YET (docs/plan/progress.md).
import en from "@/locales/en.json";
import bn from "@/locales/bn.json";
import forecast from "@/data/forecast.json";
import sr from "@/data/suggestion-rules.json";
import { fill } from "@/lib/bn";
import { localAir } from "@/lib/localAir";
import { placeName } from "@/lib/locations";
import { evaluateMeter } from "@/lib/meter";
import { decisionForLevel, outdoorReason, staysIn, type OutdoorResult } from "@/lib/outdoor";
import { hasReliever, isChild, type HealthProfile, type Localized } from "@/lib/profile";
import type { LevelId, ProtectionId } from "@/lib/risk";

/** The Tomorrow card's own phrase: "Very risky for you", "Best to stay indoors". */
export const dayPhrase = (level: LevelId): Localized => ({ en: en.health.today.tomorrow.levels[level], bn: bn.health.today.tomorrow.levels[level] });

export interface TomorrowAir {
  low: number;
  high: number;
  level: LevelId;
}

/** Tomorrow where the person lives, as the Tomorrow card shows it: the forecast range, and their level at its highest. */
export function tomorrowFor(profile: HealthProfile): TomorrowAir {
  const { scale } = localAir(profile.homeArea);
  const [low, high] = [scale(forecast.week[0].low), scale(forecast.week[0].high)];
  return { low, high, level: evaluateMeter({ aqi: high, profile }).level.id };
}

const child = (p: HealthProfile) => isChild(p, sr.addOns.child.under);

/** What to pack tonight. N95 masks aren't made for children, so under 13 it is only the reliever, or nothing. */
export function packItem(p: HealthProfile): "packTonight" | "packMaskTonight" | "packRelieverTonight" | null {
  if (child(p)) return hasReliever(p) ? "packRelieverTonight" : null;
  return hasReliever(p) ? "packTonight" : "packMaskTonight";
}

/**
 * What to carry today, or null when there is nothing to say. `level` and `aqi` are the ones on screen.
 * With a mask, closed windows or a purifier picked, the level is left out: it is not the level outside.
 */
export function carryToday({ profile, aqi, level, outdoor, urgent, protection = "none" }: { profile: HealthProfile; aqi: number; level: LevelId; outdoor: OutdoorResult; urgent: boolean; protection?: ProtectionId }): Localized | null {
  if (urgent || outdoor.decision === "cancel") return null;
  const indoors = staysIn(outdoor.decision);
  const mask = indoors && !child(profile);
  const reliever = hasReliever(profile) && (indoors || decisionForLevel(level) !== "continue");
  const id = mask ? (reliever ? "maskReliever" : "mask") : reliever ? (indoors ? "relieverIfMust" : "reliever") : null;
  if (!id) return null;
  const [E, B] = [en.health.today, bn.health.today];
  const area = localAir(profile.homeArea).area;
  const line = (c: typeof E.carry) => [c[id], c.air, ...(protection === "none" ? [c.level] : [])].join(" ");
  return fill(
    { en: line(E.carry), bn: line(B.carry) },
    { aqi, area: placeName(area, "en"), level: E.words[level] },
    { area: placeName(area, "bn"), level: B.words[level] },
  );
}

/** What to pack for tomorrow: only when the Tomorrow card says Risky or above, with its level and range. */
export function carryTomorrow({ profile, tomorrow, urgent }: { profile: HealthProfile; tomorrow: TomorrowAir; urgent: boolean }): Localized | null {
  const id = packItem(profile);
  if (urgent || !id || !staysIn(decisionForLevel(tomorrow.level))) return null;
  const phrase = dayPhrase(tomorrow.level);
  const range = fill({ en: en.health.today.carry.range, bn: bn.health.today.carry.range }, { low: tomorrow.low, high: tomorrow.high });
  return fill(sr.items[id], { level: `${phrase.en} ${range.en}` }, { level: `${phrase.bn} ${range.bn}` });
}

/** Under Home's headline: what the level shown counts, and the level for being active outside. Only when that one is stricter. */
export function homeOutdoorNote(outdoor: OutdoorResult, shown: LevelId, protection: ProtectionId): Localized | null {
  if (!outdoorReason(outdoor, shown)) return null;
  const id = protection === "surgicalMask" || protection === "n95" ? "mask" : protection;
  const [E, B] = [en.health.today.outdoorNote, bn.health.today.outdoorNote];
  const phrase = dayPhrase(outdoor.level);
  return fill({ en: `${E[id]} ${E.outside}`, bn: `${B[id]} ${B.outside}` }, { level: phrase.en }, { level: phrase.bn });
}
