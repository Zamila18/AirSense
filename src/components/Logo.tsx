"use client";

import Link from "next/link";
import { Wind } from "lucide-react";
import { useI18n } from "@/lib/i18n";

/** Placeholder logo (DESIGN.md #10): text beside a simple wind icon. */
export function Logo({ href = "/" }: { href?: string }) {
  const { t } = useI18n();
  return (
    <Link href={href} className="inline-flex items-center gap-2.5 font-semibold tracking-tight">
      <span className="grid size-9 place-items-center rounded-xl bg-linear-to-br from-teal-400 to-primary text-primary-foreground shadow-soft">
        <Wind className="size-5" aria-hidden />
      </span>
      <span className="text-lg">{t.appName}</span>
    </Link>
  );
}
