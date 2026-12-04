"use client";

// Area-wise (এলাকাভিত্তিক) view for a social-service organization (super prompt 6.2): one row per
// area it covers, sorted by the highest hotspot priority, with the hotspots' 72-hour timers.
import { useState } from "react";
import Link from "next/link";
import { School, Timer, ChevronDown, CalendarPlus } from "lucide-react";
import { PageHeader, Pill, Stagger, StaggerItem, BtnLink } from "@/components/kit";
import { Panel, PanelTitle } from "@/components/dash";
import { AqiChip } from "@/components/org";
import { SocialOrgBar, IntegrationNote, WARDS, SLA_HOURS, hoursOpen } from "@/components/social";
import { useAllEvents } from "@/components/events";
import { useDemo } from "@/lib/demo-store";
import { useL, useNum, useTx } from "@/lib/i18n";
import { eventStatus } from "@/lib/events";
import reports from "@/data/reports.json";
import { cn } from "@/lib/utils";

const PRIORITY = { High: 3, Medium: 2, Low: 1 } as const;
const PRIORITY_TONE = { High: "danger", Medium: "warn", Low: "default" } as const;
const PRIORITY_BN = { High: "বেশি", Medium: "মাঝারি", Low: "কম" } as const;

export default function AreasPage() {
  const { state } = useDemo();
  const l = useL();
  const num = useNum();
  const t = useTx();
  const events = useAllEvents();
  const org = state.community.socialOrg;
  const [open, setOpen] = useState<string | null>(null);

  const rows = WARDS.filter((w) => w.org === org)
    .map((w) => {
      const hotspots = reports.hotspots.filter((h) => h.area === w.area && !state.resolvedHotspots.includes(h.id));
      const top = hotspots.reduce((m, h) => Math.max(m, PRIORITY[h.priority as keyof typeof PRIORITY]), 0);
      const upcoming = events.filter((e) => e.area === w.area && e.org === org && ["upcoming", "happening"].includes(eventStatus(e))).length;
      return { w, hotspots, top, upcoming };
    })
    .sort((a, b) => b.top - a.top || b.w.openReports - a.w.openReports);

  return (
    <>
      <PageHeader eyebrow={l("Area-wise", "এলাকাভিত্তিক")} title={l("Areas you cover", "আপনার এলাকা")} subtitle={l("Air, reports and hotspots in each area, highest priority first.", "প্রতিটি এলাকার বাতাস, রিপোর্ট আর হটস্পট, সবচেয়ে জরুরি আগে।")}>
        <Pill tone="outline">{l("Demo team", "ডেমো দল")}</Pill>
      </PageHeader>
      <SocialOrgBar />

      <Stagger className="flex flex-col gap-4">
        <StaggerItem>
          <Panel className="overflow-hidden p-0">
            <div className="hidden grid-cols-[1.4fr_1.3fr_repeat(5,1fr)_auto] gap-3 bg-muted px-5 py-3 text-xs font-medium text-muted-foreground lg:grid">
              <span>{l("Area", "এলাকা")}</span><span>{l("Air now", "এখন বাতাস")}</span><span>{l("Open reports", "খোলা রিপোর্ট")}</span><span>{l("Hotspots", "হটস্পট")}</span><span>{l("Resolved, 30 days", "সমাধান, ৩০ দিন")}</span><span>{l("Median time", "গড় সময়")}</span><span>{l("Events", "ইভেন্ট")}</span><span className="w-5" />
            </div>
            <ul>
              {rows.map(({ w, hotspots, top, upcoming }) => {
                const expanded = open === w.id;
                const topName = (Object.keys(PRIORITY) as (keyof typeof PRIORITY)[]).find((k) => PRIORITY[k] === top);
                return (
                  <li key={w.id} className="border-t first:border-t-0">
                    <button type="button" onClick={() => setOpen(expanded ? null : w.id)} aria-expanded={expanded} className="grid w-full grid-cols-2 gap-3 px-5 py-4 text-left text-sm transition-colors hover:bg-muted/50 lg:grid-cols-[1.4fr_1.3fr_repeat(5,1fr)_auto] lg:items-center">
                      <span className="col-span-2 font-medium lg:col-span-1">{t(w.area)}</span>
                      <AqiChip aqi={w.aqi} className="justify-self-start" />
                      <span><span className="text-xs text-muted-foreground lg:hidden">{l("Open reports ", "খোলা রিপোর্ট ")}</span>{num(w.openReports)}</span>
                      <span className="flex items-center gap-2"><span className="text-xs text-muted-foreground lg:hidden">{l("Hotspots ", "হটস্পট ")}</span>{num(hotspots.length)} {topName && <Pill tone={PRIORITY_TONE[topName]}>{l(topName, PRIORITY_BN[topName])}</Pill>}</span>
                      <span><span className="text-xs text-muted-foreground lg:hidden">{l("Resolved ", "সমাধান ")}</span>{num(w.resolved30)}</span>
                      <span><span className="text-xs text-muted-foreground lg:hidden">{l("Median ", "গড় ")}</span>{l(`${w.medianHours} h`, `${num(w.medianHours)} ঘণ্টা`)}</span>
                      <span><span className="text-xs text-muted-foreground lg:hidden">{l("Events ", "ইভেন্ট ")}</span>{num(upcoming)}</span>
                      <ChevronDown className={cn("hidden size-5 transition-transform lg:block", expanded && "rotate-180")} />
                    </button>
                    {expanded && (
                      <div className="flex flex-col gap-2 bg-muted/40 px-5 py-4">
                        {hotspots.length === 0 && <p className="text-sm text-muted-foreground">{l("No open hotspots.", "খোলা কোনো হটস্পট নেই।")}</p>}
                        {hotspots.map((h) => {
                          const hrs = hoursOpen(h.id);
                          const late = hrs != null && hrs > SLA_HOURS;
                          return (
                            <div key={h.id} className="flex flex-col gap-2 rounded-2xl bg-card p-3 text-sm shadow-card sm:flex-row sm:items-center sm:justify-between">
                              <span className="flex flex-col gap-1">
                                <span className="font-medium">{h.name}</span>
                                <span className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                                  {h.category} · {l(`${h.reports} reports`, `${num(h.reports)}টি রিপোর্ট`)}
                                  {h.nearSchool && <span className="flex items-center gap-1"><School className="size-3" /> {l("School within 300 m", "৩০০ মিটারের মধ্যে স্কুল")}</span>}
                                </span>
                              </span>
                              <span className="flex flex-wrap items-center gap-2">
                                {hrs != null && (
                                  <Pill tone={late ? "danger" : "default"}><Timer className="size-3.5" /> {late ? l(`${hrs} h open · past ${SLA_HOURS} h, escalated`, `${num(hrs)} ঘণ্টা খোলা · ${num(SLA_HOURS)} ঘণ্টা পার, উপরে জানানো হয়েছে`) : l(`${hrs} h of ${SLA_HOURS} h`, `${num(SLA_HOURS)} ঘণ্টার মধ্যে ${num(hrs)}`)}</Pill>
                                )}
                                <BtnLink size="sm" variant="outline" href={`/org/events?hotspot=${h.id}`}><CalendarPlus /> {l("Post an event", "ইভেন্ট দিন")}</BtnLink>
                              </span>
                            </div>
                          );
                        })}
                        <Link href="/org" className="self-start text-xs font-medium underline underline-offset-4">{l("Open the hotspot board", "হটস্পট বোর্ড খুলুন")}</Link>
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>
          </Panel>
        </StaggerItem>
        <StaggerItem>
          <Panel>
            <PanelTitle sub={l("Public numbers need at least 20 people or reports behind them", "জনসমক্ষে সংখ্যা দেখাতে কমপক্ষে ২০ জন বা রিপোর্ট লাগে")}>{l("How these numbers are made", "এই সংখ্যাগুলো কীভাবে")}</PanelTitle>
            <p className="text-sm text-muted-foreground">{l("Air from the nearest sample station. Reports' exact locations are visible only to the organization responsible for the area; the public map shows about 50 m precision.", "বাতাস কাছের নমুনা স্টেশন থেকে। রিপোর্টের সঠিক অবস্থান শুধু ওই এলাকার দায়িত্বে থাকা সংস্থা দেখে; জনসাধারণের ম্যাপে প্রায় ৫০ মিটার পর্যন্ত দেখায়।")}</p>
          </Panel>
        </StaggerItem>
      </Stagger>
      <IntegrationNote />
    </>
  );
}
