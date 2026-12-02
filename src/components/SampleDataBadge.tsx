"use client";

import { Database } from "lucide-react";
import { useI18n } from "@/lib/i18n";
import { cn } from "@/lib/utils";

/** Required on every screen in Round 1: all data is hard-coded sample JSON. */
export function SampleDataBadge({ className }: { className?: string }) {
  const { t } = useI18n();
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border border-dashed border-primary/40 bg-secondary px-2.5 py-1 text-xs font-medium text-secondary-foreground",
        className,
      )}
    >
      <Database className="size-3.5" aria-hidden />
      {t.sampleData}
    </span>
  );
}
