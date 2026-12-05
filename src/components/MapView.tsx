"use client";

// Leaflet + OpenStreetMap tiles (display only; no data API calls). All of Bangladesh (owner, 4 Dec
// 2026): zoomed out, the 64 districts with today's sample AQI; zoomed in to a city, the stations,
// the city areas, reports and hotspots. It opens on the person's own area. A hotspot names who
// reported it, linking to their profiles (owner, 5 Dec 2026).
import "leaflet/dist/leaflet.css";
import { useState } from "react";
import { MapContainer, TileLayer, CircleMarker, Circle, Popup, Tooltip, useMap, useMapEvents } from "react-leaflet";
import type { LatLngTuple } from "leaflet";
import { Globe2 } from "lucide-react";
import { aqiCategory, aqiHex, LEVEL_STYLE } from "@/lib/levels";
import { PLACES, placeByName } from "@/lib/locations";
import mapData from "@/data/map.json";
import reportsData from "@/data/reports.json";
import { useDemo } from "@/lib/demo-store";
import { hotspotReporters } from "@/lib/people";
import { PersonChip } from "@/components/person-chip";

export interface Layers {
  stations: boolean;
  reports: boolean;
  hotspots: boolean;
}

/** Below this zoom the map shows districts; from it up, a city's stations and areas. */
const CITY_ZOOM = 10;
const BANGLADESH: LatLngTuple = [23.7, 90.35];
const STATION_AREAS = new Set(mapData.stations.map((s) => s.area));
const DISTRICTS = PLACES.filter((p) => p.kind === "district");
/** City areas without a station of their own (the seven Dhaka stations already cover theirs) */
const AREAS = PLACES.filter((p) => p.kind === "area" && !STATION_AREAS.has(p.name));

/** A place's AQI as a coloured dot with the number on it; `category` replaces the English category name (Bangla) */
export function AqiDot({ at, aqi, name, sub, radius, category }: { at: LatLngTuple; aqi: number; name: string; sub: string; radius: number; category?: string }) {
  return (
    <CircleMarker center={at} radius={radius} pathOptions={{ color: "#fff", weight: 2, fillColor: aqiHex(aqi), fillOpacity: 0.95 }}>
      <Tooltip direction="center" permanent className="aqi-label">{aqi}</Tooltip>
      <Popup><b>{name}</b><br />{sub}<br />AQI {aqi} · {category ?? aqiCategory(aqi).label}</Popup>
    </CircleMarker>
  );
}

function ZoomLayers({ layers }: { layers: Layers }) {
  const map = useMap();
  const [zoom, setZoom] = useState(map.getZoom());
  useMapEvents({ zoomend: () => setZoom(map.getZoom()) });
  if (!layers.stations) return null;
  if (zoom < CITY_ZOOM) {
    return <>{DISTRICTS.map((d) => <AqiDot key={d.name} at={d.at} aqi={d.aqi} name={d.name} sub={`${d.division[0].toUpperCase()}${d.division.slice(1)} division`} radius={zoom < 8 ? 11 : 14} />)}</>;
  }
  return (
    <>
      {AREAS.map((a) => <AqiDot key={a.name} at={a.at} aqi={a.aqi} name={a.name} sub={a.city ? `${a.district} city` : `${a.district} district`} radius={14} />)}
      {mapData.stations.map((s) => <AqiDot key={s.name} at={s.position as LatLngTuple} aqi={s.aqi} name={s.name} sub="Monitoring station" radius={16} />)}
    </>
  );
}

/** The same people the organization's hotspot board names, first three */
function HotspotPopup({ name, total, base }: { name: string; total: number; base: string }) {
  const id = reportsData.hotspots.find((h) => h.name === name)?.id ?? name;
  const withMe = reportsData.reports.some((r) => r.location === name);
  const { shown, more } = hotspotReporters(id, total, withMe, 3);
  return (
    <div className="w-56">
      <b>Hotspot: {name}</b>
      <div>{total} reports</div>
      <div className="mt-2.5 mb-0.5 text-xs font-medium text-muted-foreground">Reported by</div>
      <ul className="flex flex-col">
        {/* Leaflet colours every link blue; names stay ink */}
        {shown.map((p) => <li key={p.id}><PersonChip person={p} base={base} className="-mx-1.5 text-foreground!" /></li>)}
      </ul>
      {more > 0 && <div className="pt-0.5 text-xs text-muted-foreground">and {more} more</div>}
    </div>
  );
}

/** Zoom out to the whole country */
function CountryButton() {
  const map = useMap();
  return (
    <button
      type="button"
      onClick={() => map.flyTo(BANGLADESH, 7, { duration: 0.8 })}
      className="frost absolute bottom-3 left-3 z-1000 inline-flex items-center gap-1.5 rounded-full px-3 py-2 text-xs font-medium shadow-card"
    >
      <Globe2 className="size-4" aria-hidden /> All of Bangladesh
    </button>
  );
}

export default function MapView({ layers }: { layers: Layers }) {
  const { state } = useDemo();
  const reports = mapData.reports.filter((r) => !state.admin.hiddenReports.includes(r.id));
  const home = placeByName(state.health.homeArea);
  const center = (home?.at ?? mapData.center) as LatLngTuple;
  const you = (home?.at ?? mapData.user.position) as LatLngTuple;
  const base = state.session?.role === "org" ? "/org" : "/dashboard";
  return (
    <MapContainer center={center} zoom={home?.kind === "district" ? 11 : 12} scrollWheelZoom className="size-full rounded-2xl">
      <TileLayer
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
      />
      {layers.hotspots &&
        mapData.hotspots.map((h) => (
          <Circle key={h.name} center={h.position as LatLngTuple} radius={h.radius} pathOptions={{ color: LEVEL_STYLE.high.hex, fillColor: LEVEL_STYLE.high.hex, fillOpacity: 0.18, weight: 1.5, dashArray: "4 4" }}>
            <Popup><HotspotPopup name={h.name} total={h.reports} base={base} /></Popup>
          </Circle>
        ))}
      <ZoomLayers layers={layers} />
      {layers.reports &&
        reports.map((r) => (
          <CircleMarker key={r.id} center={r.position as LatLngTuple} radius={7} pathOptions={{ color: "#fff", weight: 2, fillColor: "#6b6d71", fillOpacity: 1 }}>
            <Popup><b>{r.category}</b><br />{r.id}<br />Status: {r.status}</Popup>
          </CircleMarker>
        ))}
      <CircleMarker center={you} radius={9} pathOptions={{ color: "#fff", weight: 3, fillColor: "#1f2025", fillOpacity: 1 }}>
        <Popup>{home ? `You (${home.name})` : mapData.user.label}</Popup>
      </CircleMarker>
      <CountryButton />
    </MapContainer>
  );
}
