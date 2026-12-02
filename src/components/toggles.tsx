"use client";

import { useEffect, useState } from "react";
import { Languages, Moon, Sun } from "lucide-react";
import { useI18n } from "@/lib/i18n";
import { cn } from "@/lib/utils";

const THEME_KEY = "airsense-theme";

/** Runs before paint (see root layout) so a saved dark choice doesn't flash white. */
export const THEME_SCRIPT = `try{if(localStorage.getItem("${THEME_KEY}")==="dark")document.documentElement.classList.add("dark")}catch(e){}`;

/** DESIGN.md #2a: premium white by default, with a dark toggle. */
export function ThemeToggle({ className }: { className?: string }) {
  const [dark, setDark] = useState(false);

  useEffect(() => {
    // Read the class set by THEME_SCRIPT after hydration.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setDark(document.documentElement.classList.contains("dark"));
  }, []);

  const toggle = () => {
    const next = !dark;
    document.documentElement.classList.toggle("dark", next);
    localStorage.setItem(THEME_KEY, next ? "dark" : "light");
    setDark(next);
  };

  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={dark ? "Switch to white theme" : "Switch to dark theme"}
      className={cn("grid size-10 place-items-center rounded-full bg-card text-muted-foreground shadow-card transition-colors hover:text-foreground", className)}
    >
      {dark ? <Sun className="size-4" /> : <Moon className="size-4" />}
    </button>
  );
}

/** Sun / moon segmented switch for the glass navbar. */
export function ThemeSwitch({ className }: { className?: string }) {
  const [dark, setDark] = useState(false);

  useEffect(() => {
    // Read the class set by THEME_SCRIPT after hydration.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setDark(document.documentElement.classList.contains("dark"));
  }, []);

  const set = (next: boolean) => {
    document.documentElement.classList.toggle("dark", next);
    localStorage.setItem(THEME_KEY, next ? "dark" : "light");
    setDark(next);
  };

  return (
    <div role="radiogroup" aria-label="Theme" className={cn("relative flex items-center gap-0.5 rounded-full p-0.5", className)}>
      {[
        { value: false, icon: Sun, label: "White theme" },
        { value: true, icon: Moon, label: "Dark theme" },
      ].map(({ value, icon: Icon, label }) => (
        <button
          key={label}
          type="button"
          role="radio"
          aria-checked={dark === value}
          aria-label={label}
          onClick={() => set(value)}
          className={cn(
            "relative grid size-8 place-items-center rounded-full transition-colors",
            dark === value ? "glass-knob text-primary" : "text-muted-foreground hover:text-foreground",
          )}
        >
          <Icon className="size-4" />
        </button>
      ))}
    </div>
  );
}

export function LanguageToggle({ className }: { className?: string }) {
  const { t, toggle } = useI18n();
  return (
    <button
      type="button"
      onClick={toggle}
      className={cn("inline-flex h-10 items-center gap-1.5 rounded-full bg-card px-3.5 text-sm font-medium text-muted-foreground shadow-card transition-colors hover:text-foreground", className)}
    >
      <Languages className="size-4" aria-hidden />
      {t.language}
    </button>
  );
}
