"use client";

// English-first (DESIGN.md #9) with a বাংলা toggle. Plain JSON dictionaries;
// the choice is kept in localStorage in the browser only.
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import en from "@/locales/en.json";
import bn from "@/locales/bn.json";
import { DATA_BN, DAY_BN, MONTH_BN } from "@/locales/data-bn";

export type Lang = "en" | "bn";
type Dict = typeof en;

const dictionaries: Record<Lang, Dict> = { en, bn };
const STORAGE_KEY = "airsense-lang";

interface I18nValue {
  lang: Lang;
  t: Dict;
  toggle: () => void;
  setLanguage: (lang: Lang) => void;
}

const I18nContext = createContext<I18nValue | null>(null);

export function I18nProvider({ children }: { children: React.ReactNode }) {
  const [lang, setLang] = useState<Lang>("en");

  useEffect(() => {
    const saved = localStorage.getItem(STORAGE_KEY);
    // Restoring a saved browser preference after hydration.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (saved === "bn" || saved === "en") setLang(saved);
  }, []);

  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  const toggle = useCallback(() => {
    setLang((current) => {
      const next = current === "en" ? "bn" : "en";
      localStorage.setItem(STORAGE_KEY, next);
      return next;
    });
  }, []);

  const setLanguage = useCallback((next: Lang) => {
    localStorage.setItem(STORAGE_KEY, next);
    setLang(next);
  }, []);

  return (
    <I18nContext.Provider value={{ lang, t: dictionaries[lang], toggle, setLanguage }}>
      {children}
    </I18nContext.Provider>
  );
}

export function useI18n() {
  const value = useContext(I18nContext);
  if (!value) throw new Error("useI18n must be used inside I18nProvider");
  return value;
}

/**
 * Page copy in both languages, side by side. Owner, 3 Dec 2026: Bangla mode reads like everyday
 * Dhaka Bangla, written for each screen, not translated word for word. Familiar loanwords stay
 * as people say them (একিউআই, N95 মাস্ক, ইনহেলার, অ্যাপ, ডাক্তার).
 *   const l = useL();  l("Log in", "লগ ইন")
 */
export function useL() {
  const { lang } = useI18n();
  return useCallback(<T,>(en: T, bn: T): T => (lang === "bn" ? bn : en), [lang]);
}

const BN_DIGITS = "০১২৩৪৫৬৭৮৯";
/** 140 → ১৪০ */
export const bnDigits = (v: string | number) => String(v).replace(/\d/g, (d) => BN_DIGITS[Number(d)]);

/** Numbers in the reader's digits: ১৪০ in Bangla mode. */
export function useNum() {
  const { lang } = useI18n();
  return useCallback((v: string | number) => (lang === "bn" ? bnDigits(v) : String(v)), [lang]);
}

/** The sample data's own words (places, tasks, notes) in the reader's language. */
export function useTx() {
  const { lang } = useI18n();
  return useCallback((s: string) => (lang === "bn" ? (DATA_BN[s] ?? bnDigits(s)) : s), [lang]);
}

/** "4 Dec" → "৪ ডিসেম্বর"; "Fri" → "শুক্র" (or "শুক্রবার" with long). */
export function useDates() {
  const { lang } = useI18n();
  return useMemo(
    () => ({
      date: (d: string) => {
        if (lang !== "bn") return d;
        const [day, mon] = d.split(" ");
        return `${bnDigits(day)} ${MONTH_BN[mon] ?? mon}`;
      },
      day: (d: string, long = false) => (lang !== "bn" ? d : (DAY_BN[d]?.[long ? "long" : "short"] ?? d)),
    }),
    [lang],
  );
}
