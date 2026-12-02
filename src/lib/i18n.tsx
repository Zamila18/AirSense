"use client";

// English-first (DESIGN.md #9) with a বাংলা toggle. Plain JSON dictionaries;
// the choice is kept in localStorage in the browser only.
import { createContext, useCallback, useContext, useEffect, useState } from "react";
import en from "@/locales/en.json";
import bn from "@/locales/bn.json";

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
