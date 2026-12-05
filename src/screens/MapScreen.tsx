"use client";

import { useState } from "react";
import dynamic from "next/dynamic";
import { Layers as LayersIcon, Radio, Megaphone, Flame, Route } from "lucide-react";
import { BtnLink, Card, PageHeader } from "@/components/kit";
import { useDemo } from "@/lib/demo-store";
import type { Layers } from "@/components/MapView";
import { LEVEL_STYLE } from "@/lib/levels";
import { LEVELS } from "@/lib/risk";
import { cn } from "@/lib/utils";

// Leaflet needs the browser, so the map loads on the client only.
const MapView = dynamic(() => import("@/components/MapView"), {
  ssr: false,
  loading: () => <div className="grid size-full place-items-center rounded-2xl bg-muted text-sm text-muted-foreground">Loading map…</div>,
});

const AQI_BANDS = ["0–50", "51–100", "101–150", "151–200", "201–300", "301+"];

export default function MapPage() {
  const [layers, setLayers] = useState<Layers>({ stations: true, reports: true, hotspots: true });
  const toggle = (k: keyof Layers) => setLayers((l) => ({ ...l, [k]: !l[k] }));
  // The route planner is a patient page (owner's spec, 5 Dec 2026); organizations see the map only
  const { state } = useDemo();
  const patient = state.session?.role === "user";

  return (
    <>
      <PageHeader title="Map" subtitle="Air quality across Bangladesh, with reports and hotspots near you.">
        {patient && <BtnLink href="/dashboard/route" variant="secondary"><Route /> Plan a route</BtnLink>}
      </PageHeader>
      <Card className="p-2 sm:p-2.5">
        <div className="relative isolate h-[68dvh] min-h-112 overflow-hidden rounded-[1.1rem]">
          <div className="absolute inset-0 z-0">
            <MapView layers={layers} />
          </div>

          {/* Frosted layer switches, floating over the tiles */}
          <div className="frost absolute top-3 right-3 z-1000 flex flex-wrap items-center gap-1 rounded-full p-1 shadow-card">
            <LayersIcon className="mx-1.5 size-4 text-foreground/70" aria-hidden />
            {([
              { key: "stations", label: "Stations", icon: Radio },
              { key: "reports", label: "Reports", icon: Megaphone },
              { key: "hotspots", label: "Hotspots", icon: Flame },
            ] as const).map(({ key, label, icon: Icon }) => (
              <button
                key={key}
                type="button"
                aria-pressed={layers[key]}
                onClick={() => toggle(key)}
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium transition-colors",
                  layers[key] ? "bg-ink text-ink-foreground" : "text-foreground/70 hover:text-foreground",
                )}
              >
                <Icon className="size-3.5" /> {label}
              </button>
            ))}
          </div>

          {/* Frosted legend */}
          <div className="frost-panel absolute bottom-3 left-3 z-1000 flex max-w-[calc(100%-1.5rem)] flex-wrap gap-x-3.5 gap-y-1.5 rounded-2xl px-3.5 py-2.5 text-[11px] text-muted-foreground sm:max-w-md">
            {LEVELS.map((l, i) => (
              <span key={l.id} className="flex items-center gap-1.5">
                <span className={`size-2.5 rounded-full ${LEVEL_STYLE[l.id].bg}`} /> {AQI_BANDS[i]}
              </span>
            ))}
            <span className="flex items-center gap-1.5"><span className="size-2.5 rounded-full bg-foreground" /> You</span>
            <span className="flex items-center gap-1.5"><span className="size-2.5 rounded-full bg-muted-foreground" /> Report</span>
            <span className="flex items-center gap-1.5"><span className="size-2.5 rounded-full border border-dashed border-orange-500 bg-orange-500/20" /> Hotspot</span>
          </div>
        </div>
      </Card>
    </>
  );
}
