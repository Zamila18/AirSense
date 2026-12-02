"use client";

import { useState } from "react";
import dynamic from "next/dynamic";
import { Layers as LayersIcon, Radio, Megaphone, Flame } from "lucide-react";
import { Card, PageHeader, Chip } from "@/components/kit";
import type { Layers } from "@/components/MapView";
import { LEVEL_STYLE } from "@/lib/levels";
import { LEVELS } from "@/lib/risk";

// Leaflet needs the browser, so the map loads on the client only.
const MapView = dynamic(() => import("@/components/MapView"), {
  ssr: false,
  loading: () => <div className="grid size-full place-items-center rounded-2xl bg-muted text-sm text-muted-foreground">Loading map…</div>,
});

const AQI_BANDS = ["0–50", "51–100", "101–150", "151–200", "201–300", "301+"];

export default function MapPage() {
  const [layers, setLayers] = useState<Layers>({ stations: true, reports: true, hotspots: true });
  const toggle = (k: keyof Layers) => setLayers((l) => ({ ...l, [k]: !l[k] }));

  return (
    <>
      <PageHeader title="Map" subtitle="Air-quality stations across Dhaka, citizen reports and pollution hotspots. Tap a marker for details." />
      <Card className="flex flex-col gap-4 p-3 sm:p-4">
        <div className="flex flex-wrap items-center gap-2">
          <LayersIcon className="size-4 text-muted-foreground" />
          <Chip active={layers.stations} onClick={() => toggle("stations")}><span className="inline-flex items-center gap-1.5"><Radio className="size-3.5" /> Stations</span></Chip>
          <Chip active={layers.reports} onClick={() => toggle("reports")}><span className="inline-flex items-center gap-1.5"><Megaphone className="size-3.5" /> Reports</span></Chip>
          <Chip active={layers.hotspots} onClick={() => toggle("hotspots")}><span className="inline-flex items-center gap-1.5"><Flame className="size-3.5" /> Hotspots</span></Chip>
        </div>
        <div className="relative z-0 h-[60dvh] min-h-96">
          <MapView layers={layers} />
        </div>
        <div className="flex flex-wrap gap-x-4 gap-y-2 text-xs text-muted-foreground">
          {LEVELS.map((l, i) => (
            <span key={l.id} className="flex items-center gap-1.5">
              <span className={`size-3 rounded-full ${LEVEL_STYLE[l.id].bg}`} /> AQI {AQI_BANDS[i]}
            </span>
          ))}
          <span className="flex items-center gap-1.5"><span className="size-3 rounded-full bg-blue-600" /> You</span>
          <span className="flex items-center gap-1.5"><span className="size-3 rounded-full bg-teal-700" /> Report</span>
          <span className="flex items-center gap-1.5"><span className="size-3 rounded-full border border-dashed border-orange-500 bg-orange-500/20" /> Hotspot</span>
        </div>
      </Card>
    </>
  );
}
