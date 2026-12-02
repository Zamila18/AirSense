"use client";

import { Construction } from "lucide-react";
import { SampleDataBadge } from "@/components/SampleDataBadge";
import { useI18n } from "@/lib/i18n";
import en from "@/locales/en.json";

type PageKey = keyof typeof en.pages;

/** Temporary page body until each page is built and approved. */
export function PagePlaceholder({ page }: { page: PageKey }) {
  const { t } = useI18n();
  return (
    <div className="mx-auto flex max-w-5xl flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-semibold tracking-tight">{t.pages[page]}</h1>
        <SampleDataBadge />
      </div>
      <div className="flex flex-col items-center gap-3 rounded-2xl bg-card p-10 text-center text-muted-foreground shadow-soft">
        <Construction className="size-8 text-primary" aria-hidden />
        <p className="max-w-md">{t.comingNext}</p>
      </div>
    </div>
  );
}
