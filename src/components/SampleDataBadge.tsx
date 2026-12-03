"use client";

import { Database } from "lucide-react";
import { useI18n } from "@/lib/i18n";
import { cn } from "@/lib/utils";

/** Required on every screen in Round 1: all data is hard-coded sample JSON. */
export function SampleDataBadge({ className, frost }: { className?: string; frost?: boolean }) {
  const { t } = useI18n();
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium",
        frost ? "frost shadow-card" : "border border-dashed border-primary/40 bg-secondary text-secondary-foreground",
        className,
      )}
    >
      <Database className="size-3.5" aria-hidden />
      {t.sampleData}
    </span>
  );
}
