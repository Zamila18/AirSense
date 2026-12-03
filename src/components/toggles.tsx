"use client";

// DESIGN.md #2a: the site is light only, so the only toggle left is the language.
import { Languages } from "lucide-react";
import { useI18n } from "@/lib/i18n";
import { cn } from "@/lib/utils";

export function LanguageToggle({ className }: { className?: string }) {
  const { t, lang, toggle } = useI18n();
  return (
    <button
      type="button"
      onClick={toggle}
      className={cn("frost inline-flex h-10 items-center gap-1.5 rounded-full px-3.5 text-sm font-medium text-muted-foreground shadow-card transition-colors hover:text-foreground", className)}
    >
      <Languages className="size-4" aria-hidden />
      <span lang={lang === "en" ? "bn" : "en"}>{t.language}</span>
    </button>
  );
}
