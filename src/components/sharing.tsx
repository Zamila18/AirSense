"use client";

// Health sharing with an organization (rule 8): a separate, specific and revocable choice, with
// who will see it, why, until when, and every access logged.
import { Eye } from "lucide-react";
import { useDemo } from "@/lib/demo-store";
import { useL } from "@/lib/i18n";
import { SHARE_LEVELS, type ShareLevel } from "@/lib/privacy";
import { ACCESS_LOG } from "@/lib/institutions";
import { tx } from "@/components/org";
import type { Localized } from "@/lib/profile";
import { cn } from "@/lib/utils";

export function SharePicker({ subject, current, seenBy, why }: { subject: string; current: ShareLevel; seenBy: Localized; why: Localized }) {
  const { update } = useDemo();
  const l = useL();
  const set = (level: ShareLevel) => update((s) => ({ ...s, community: { ...s.community, shares: { ...s.community.shares, [subject]: level } } }));
  return (
    <div className="flex flex-col gap-3">
      <div role="radiogroup" aria-label={l("What to share", "কী শেয়ার করবেন")} className="flex flex-col gap-2">
        {SHARE_LEVELS.map((o) => (
          <button
            key={o.id}
            type="button"
            role="radio"
            aria-checked={current === o.id}
            onClick={() => set(o.id)}
            className={cn("flex flex-col gap-0.5 rounded-2xl p-3 text-left text-sm ring-1 ring-inset ring-foreground/[0.07]", current === o.id ? "bg-card shadow-card ring-2 ring-foreground" : "bg-muted/60 hover:bg-muted")}
          >
            <span className="font-medium">{tx(l, o.label)}</span>
            <span className="text-xs text-muted-foreground">{tx(l, o.sub)}</span>
          </button>
        ))}
      </div>
      <dl className="grid gap-2 text-sm sm:grid-cols-3">
        <div><dt className="text-xs text-muted-foreground">{l("Who sees it", "কে দেখবেন")}</dt><dd>{tx(l, seenBy)}</dd></div>
        <div><dt className="text-xs text-muted-foreground">{l("Why", "কেন")}</dt><dd>{tx(l, why)}</dd></div>
        <div><dt className="text-xs text-muted-foreground">{l("Until", "কত দিন")}</dt><dd>{l("30 November 2027, or until you change it", "৩০ নভেম্বর ২০২৭, বা আপনি বদলানো পর্যন্ত")}</dd></div>
      </dl>
      <p className="text-xs text-muted-foreground">{l("Changing to “Share nothing” takes effect at once.", "“কিছুই শেয়ার নয়” বাছলে সাথে সাথে কার্যকর হয়।")}</p>
    </div>
  );
}

export function AccessLog({ subject }: { subject: string }) {
  const l = useL();
  const items = ACCESS_LOG.filter((a) => a.subject === subject);
  if (!items.length) return <p className="text-sm text-muted-foreground">{l("Nobody has opened your health information.", "কেউ আপনার স্বাস্থ্যতথ্য খোলেননি।")}</p>;
  return (
    <ul className="flex flex-col gap-2 text-sm">
      {items.map((a, i) => (
        <li key={i} className="flex items-start gap-2">
          <Eye className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
          <span><b className="font-medium">{tx(l, a.who)}</b> · {tx(l, a.what)} <span className="text-xs text-muted-foreground">· {a.when}</span></span>
        </li>
      ))}
    </ul>
  );
}
