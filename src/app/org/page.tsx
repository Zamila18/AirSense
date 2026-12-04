"use client";

import { useState } from "react";
import { Flame, School, Camera, BadgeCheck, MapPin, X, Users, Megaphone, ShieldAlert, Play, ClipboardCheck, CalendarPlus } from "lucide-react";
import { PageHeader, Pill, Btn, BtnLink, Notice, Stagger, StaggerItem } from "@/components/kit";
import { INSPECTIONS } from "@/components/social";
import { PersonChip } from "@/components/person-chip";
import { ReportTimeline, SitePhotoMock } from "@/components/reports";
import { Panel, PanelTitle, StatCard, Board, BoardCard, BarRow, ShareBar, TipsCard, useToast, NEUTRAL_STEPS, type BoardColumn } from "@/components/dash";
import { useDemo } from "@/lib/demo-store";
import { PEOPLE, pickPeople } from "@/lib/people";
import { cn } from "@/lib/utils";
import reports from "@/data/reports.json";
import accounts from "@/data/accounts.json";

type Hotspot = (typeof reports.hotspots)[number];

// DESIGN.md #30: grey pills; the priority (a risk) shows as a small dot. Categories are grey steps.
const PRIORITY_DOT = { High: "bg-red-600", Medium: "bg-amber-500", Low: "bg-muted-foreground/50" } as const;
const CATEGORY_COLOR: Record<string, string> = { "Construction dust": NEUTRAL_STEPS[1], "Vehicle smoke": NEUTRAL_STEPS[0], "Waste burning": NEUTRAL_STEPS[2] };

export default function OrgDashboardPage() {
  const { state, update } = useDemo();
  const toast = useToast();
  const [selected, setSelected] = useState(reports.hotspots[3].id);
  const [started, setStarted] = useState<string[]>([]);
  const [afterPhoto, setAfterPhoto] = useState<string | null>(null);
  const hotspot = reports.hotspots.find((h) => h.id === selected)!;
  const resolved = state.resolvedHotspots.includes(selected);
  const linked = reports.reports.find((r) => r.location === hotspot.name);
  const inspection = INSPECTIONS.find((i) => i.hotspot === selected);
  // Who reported it (owner, 5 Dec 2026: organizations open general users' profiles). The demo user's own reports (data/reports.json) name her.
  const reporters = [...(linked ? PEOPLE.filter((p) => p.id === "nadia") : []), ...pickPeople(hotspot.id, 6, PEOPLE.filter((p) => p.id !== "nadia"))].slice(0, Math.min(6, hotspot.reports));

  const isResolved = (h: Hotspot) => state.resolvedHotspots.includes(h.id);
  const columns: BoardColumn<Hotspot>[] = [
    { id: "new", label: "New", dot: NEUTRAL_STEPS[0], items: reports.hotspots.filter((h) => !isResolved(h) && !started.includes(h.id)) },
    { id: "started", label: "Clean-up started", dot: NEUTRAL_STEPS[1], items: reports.hotspots.filter((h) => !isResolved(h) && started.includes(h.id)) },
    { id: "resolved", label: "Resolved", dot: NEUTRAL_STEPS[2], items: reports.hotspots.filter(isResolved) },
  ];

  const totalReports = reports.hotspots.reduce((s, h) => s + h.reports, 0);
  const high = reports.hotspots.filter((h) => h.priority === "High" && !isResolved(h)).length;
  const byCategory = Object.entries(
    reports.hotspots.reduce<Record<string, number>>((acc, h) => ({ ...acc, [h.category]: (acc[h.category] ?? 0) + h.reports }), {}),
  ).map(([label, value]) => ({ label, value, color: CATEGORY_COLOR[label] ?? "var(--primary)" }));
  const areas = accounts.stats.reportsByArea;
  const maxArea = Math.max(...areas.map((a) => a.reports));

  const start = (h: Hotspot) => {
    setStarted((s) => [...s, h.id]);
    toast("Clean-up started", h.name);
  };
  const markResolved = () => {
    update((s) => ({ ...s, resolvedHotspots: [...s.resolvedHotspots, selected] }));
    toast("Marked resolved", hotspot.name);
  };

  return (
    <>
      <PageHeader eyebrow="Organization view" title="City clean-up" subtitle="Hotspots in your areas, ranked from citizen reports.">
      </PageHeader>

      <Stagger className="grid gap-4 lg:grid-cols-12">
        <StaggerItem className="col-span-full grid grid-cols-2 gap-4 lg:grid-cols-4">
          <StatCard label="Open hotspots" icon={Flame} tone="rose" value={columns[0].items.length + columns[1].items.length} foot={`${columns[1].items.length} with clean-up started`} />
          <StatCard label="High priority open" icon={ShieldAlert} tone="amber" value={high} foot="Act on these first" footTone={high ? "warn" : "good"} />
          <StatCard label="Citizen reports" icon={Megaphone} tone="sky" value={totalReports} foot="Across all hotspots" />
          <StatCard label="Resolved" icon={BadgeCheck} tone="leaf" value={columns[2].items.length} foot="With an after photo" footTone="good" />
        </StaggerItem>

        <StaggerItem className="col-span-full">
          <Board
            columns={columns}
            className="md:grid-cols-3"
            render={(h, col) => (
              <BoardCard className={cn("flex cursor-pointer flex-col gap-2.5 ring-2 ring-transparent", selected === h.id && "ring-primary/50")}>
                <button type="button" onClick={() => { setSelected(h.id); setAfterPhoto(null); }} className="flex flex-col gap-2 text-left">
                  <span className="flex items-start justify-between gap-2">
                    <span className="text-sm leading-snug font-medium">{h.name}</span>
                    <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-muted px-2 py-0.5 text-[10px] font-medium">
                      {col !== "resolved" && <span aria-hidden className={cn("size-1.5 rounded-full", PRIORITY_DOT[h.priority as keyof typeof PRIORITY_DOT])} />}
                      {col === "resolved" ? "Resolved" : h.priority}
                    </span>
                  </span>
                  <span className="flex flex-wrap gap-x-3 gap-y-1 text-[11px] text-muted-foreground">
                    <span className="flex items-center gap-1"><span className="size-1.5 rounded-full" style={{ background: CATEGORY_COLOR[h.category] }} />{h.category}</span>
                    <span className="flex items-center gap-1"><Users className="size-3" /> {h.reports}</span>
                    {h.nearSchool && <span className="flex items-center gap-1"><School className="size-3" /> School nearby</span>}
                  </span>
                </button>
                {col === "new" && (
                  <button type="button" onClick={() => start(h)} className="inline-flex h-8 items-center justify-center gap-1.5 rounded-full bg-foreground text-[11px] font-medium text-background transition-opacity hover:opacity-90">
                    <Play className="size-3" /> Start clean-up
                  </button>
                )}
                {col === "started" && (
                  <button type="button" onClick={() => { setSelected(h.id); setAfterPhoto(null); document.getElementById("hotspot-detail")?.scrollIntoView({ behavior: "smooth", block: "start" }); }} className="inline-flex h-8 items-center justify-center gap-1.5 rounded-full border text-[11px] font-medium transition-colors hover:bg-muted">
                    <Camera className="size-3" /> Add after photo
                  </button>
                )}
              </BoardCard>
            )}
          />
        </StaggerItem>

        <StaggerItem className="scroll-mt-24 lg:col-span-7" id="hotspot-detail">
          <Panel>
            <PanelTitle
              sub={<span className="flex flex-wrap items-center gap-x-3"><span className="flex items-center gap-1"><MapPin className="size-3" /> {hotspot.category}</span><span>{hotspot.reports} citizen reports</span>{linked && <span className="font-mono">{linked.id}</span>}</span>}
              action={resolved ? <Pill tone="leaf"><BadgeCheck className="size-3" /> Resolved</Pill> : <Pill tone="primary">Open</Pill>}
            >
              {hotspot.name}
            </PanelTitle>
            <div className="grid gap-5 md:grid-cols-2">
              <div>
                <div className="mb-3 text-xs font-medium text-muted-foreground">Status</div>
                <ReportTimeline step={resolved ? 4 : (linked?.step ?? 1)} events={linked?.timeline} />
              </div>
              <div className="flex flex-col gap-3">
                <div className="text-xs font-medium text-muted-foreground">Photos</div>
                <div className="grid grid-cols-2 gap-3">
                  <SitePhotoMock label="Before (citizen)" />
                  {afterPhoto || resolved ? (
                    <div className="relative">
                      {afterPhoto && afterPhoto !== "sample" ? (
                        // eslint-disable-next-line @next/next/no-img-element -- local preview only
                        <img src={afterPhoto} alt="After photo preview" className="aspect-[4/3] w-full rounded-xl object-cover" />
                      ) : (
                        <SitePhotoMock after label="After (team)" />
                      )}
                      {!resolved && (
                        <button type="button" onClick={() => setAfterPhoto(null)} className="absolute top-1.5 right-1.5 grid size-6 place-items-center rounded-full bg-black/60 text-white" aria-label="Remove photo">
                          <X className="size-3" />
                        </button>
                      )}
                    </div>
                  ) : (
                    <label className="flex aspect-[4/3] cursor-pointer flex-col items-center justify-center gap-1 rounded-xl border-2 border-dashed text-xs text-muted-foreground hover:border-primary">
                      <Camera className="size-6" /> Add after photo
                      <input type="file" accept="image/*" className="sr-only" onChange={(e) => { const f = e.target.files?.[0]; if (f) setAfterPhoto(URL.createObjectURL(f)); }} />
                    </label>
                  )}
                </div>
                {!afterPhoto && !resolved && (
                  <Btn variant="ghost" size="sm" className="self-start" onClick={() => setAfterPhoto("sample")}>Add after photo</Btn>
                )}
                {resolved ? (
                  <Notice tone="leaf" icon={BadgeCheck}>Marked resolved. The people who reported it can see the after photo.</Notice>
                ) : (
                  <>
                    <Btn variant="leaf" disabled={!afterPhoto} onClick={markResolved}>
                      <BadgeCheck /> Mark resolved
                    </Btn>
                    {!afterPhoto && <span className="text-xs text-muted-foreground">An after photo is required before marking resolved.</span>}
                  </>
                )}
              </div>
            </div>
            <div className="mt-5 flex flex-col gap-1 border-t border-foreground/8 pt-4">
              <div className="mb-1 text-xs font-medium text-muted-foreground">Reported by</div>
              <ul className="grid gap-1 sm:grid-cols-2">
                {reporters.map((p) => <li key={p.id}><PersonChip person={p} base="/org" /></li>)}
              </ul>
              {hotspot.reports > reporters.length && <p className="px-1.5 pt-1 text-xs text-muted-foreground">and {hotspot.reports - reporters.length} more</p>}
            </div>
            {inspection && (
              <div className="mt-5 flex flex-col gap-3 rounded-2xl bg-muted/60 p-4 ring-1 ring-inset ring-foreground/[0.07]">
                <span className="flex items-center gap-2 text-sm font-medium"><ClipboardCheck className="size-4" /> Inspection · {inspection.by} · {inspection.when}</span>
                <dl className="grid gap-2 text-sm sm:grid-cols-2">
                  <div><dt className="text-xs text-muted-foreground">Source</dt><dd>{inspection.source}</dd></div>
                  <div><dt className="text-xs text-muted-foreground">Severity</dt><dd>{inspection.severity} of 5 · about {inspection.areaM2} m²</dd></div>
                  <div><dt className="text-xs text-muted-foreground">Sensitive sites</dt><dd>{inspection.sensitive}</dd></div>
                  <div><dt className="text-xs text-muted-foreground">Recommended action</dt><dd>{inspection.action}</dd></div>
                </dl>
                <p className="text-sm text-muted-foreground">{inspection.notes}</p>
              </div>
            )}
            {!resolved && (
              <BtnLink variant="outline" size="sm" className="mt-4" href={`/org/events/new?hotspot=${hotspot.id}`}>
                <CalendarPlus /> Post an event about this hotspot
              </BtnLink>
            )}
          </Panel>
        </StaggerItem>

        <StaggerItem className="flex flex-col gap-4 lg:col-span-5">
          <Panel>
            <PanelTitle sub="Citizen reports this month">Reports by area</PanelTitle>
            <div className="flex flex-col gap-3.5">
              {areas.map((a, i) => (
                <BarRow key={a.area} label={a.area} value={a.reports} max={maxArea} color={i === 0 ? "var(--primary)" : "color-mix(in oklch, var(--primary) 55%, transparent)"} delay={i * 0.06} />
              ))}
            </div>
          </Panel>
          <Panel>
            <PanelTitle sub="Share of hotspot reports">What people report</PanelTitle>
            <ShareBar parts={byCategory} />
          </Panel>
          <TipsCard
            tips={[
              <><b>{reports.hotspots[0].name}</b> has the most reports ({reports.hotspots[0].reports}) and a school nearby.</>,
              <>{reports.hotspots.filter((h) => h.nearSchool).length} hotspots are near schools. Clean those before school hours.</>,
            ]}
          />
        </StaggerItem>
      </Stagger>
    </>
  );
}
