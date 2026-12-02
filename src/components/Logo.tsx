"use client";

import { Wind } from "lucide-react";
import { useI18n } from "@/lib/i18n";

/** Placeholder logo (DESIGN.md #10): text beside a simple wind icon. */
export function Logo() {
  const { t } = useI18n();
  return (
    <span className="inline-flex items-center gap-2 font-semibold tracking-tight">
      <span className="grid size-9 place-items-center rounded-xl bg-primary text-primary-foreground">
        <Wind className="size-5" aria-hidden />
      </span>
      <span className="text-lg">{t.appName}</span>
    </span>
  );
}
