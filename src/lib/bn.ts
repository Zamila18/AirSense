// Bangla digits and time words, kept outside React so the rules engine and its tests can use
// them. lib/i18n re-exports bnDigits for the components.
const BN_DIGITS = "০১২৩৪৫৬৭৮৯";

/** 140 → ১৪০ */
export const bnDigits = (v: string | number) => String(v).replace(/\d/g, (d) => BN_DIGITS[Number(d)]);

/**
 * An hour of the day (0–23) the way people say it: 15 → "3 PM" or "দুপুর ৩টা",
 * 18 → "সন্ধ্যা ৬টা". Same day-part words as the sample times in locales/data-bn.
 */
export function hourLabel(hour: number, lang: "en" | "bn"): string {
  const h = ((hour % 24) + 24) % 24;
  const h12 = h % 12 === 0 ? 12 : h % 12;
  if (lang === "en") return `${h12} ${h < 12 ? "AM" : "PM"}`;
  const part = h >= 5 && h < 12 ? "সকাল" : h < 16 && h >= 12 ? "দুপুর" : h < 18 && h >= 16 ? "বিকেল" : h < 20 && h >= 18 ? "সন্ধ্যা" : "রাত";
  return `${part} ${bnDigits(h12)}টা`;
}

export type Params = Record<string, string | number>;

/**
 * Fills {key} placeholders in an English/Bangla text pair. Bangla takes its own values when
 * given, else the English ones; numbers become Bangla digits.
 */
export function fill(t: { en: string; bn: string }, en: Params = {}, bn: Params = {}) {
  const sub = (s: string, own: Params, other: Params, lang: "en" | "bn") =>
    s.replace(/\{(\w+)\}/g, (m, k: string) => {
      const v = own[k] ?? other[k];
      if (v == null) return m;
      return lang === "bn" && typeof v === "number" ? bnDigits(v) : String(v);
    });
  return { en: sub(t.en, en, {}, "en"), bn: sub(t.bn, bn, en, "bn") };
}
