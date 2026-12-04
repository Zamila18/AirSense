"use client";

// Leaflet + OpenStreetMap tiles (display only; no data API calls).
import "leaflet/dist/leaflet.css";
import { MapContainer, TileLayer, CircleMarker, Circle, Popup, Tooltip } from "react-leaflet";
import type { LatLngTuple } from "leaflet";
import { aqiCategory, aqiHex, LEVEL_STYLE } from "@/lib/levels";
import mapData from "@/data/map.json";
import { useDemo } from "@/lib/demo-store";

export interface Layers {
  stations: boolean;
  reports: boolean;
  hotspots: boolean;
}

export default function MapView({ layers }: { layers: Layers }) {
  const { state } = useDemo();
  const reports = mapData.reports.filter((r) => !state.admin.hiddenReports.includes(r.id));
  return (
    <MapContainer center={mapData.center as LatLngTuple} zoom={12} scrollWheelZoom className="size-full rounded-2xl">
      <TileLayer
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
      />
      {layers.hotspots &&
        mapData.hotspots.map((h) => (
          <Circle key={h.name} center={h.position as LatLngTuple} radius={h.radius} pathOptions={{ color: LEVEL_STYLE.high.hex, fillColor: LEVEL_STYLE.high.hex, fillOpacity: 0.18, weight: 1.5, dashArray: "4 4" }}>
            <Popup><b>Hotspot: {h.name}</b><br />{h.reports} reports (sample)</Popup>
          </Circle>
        ))}
      {layers.stations &&
        mapData.stations.map((s) => (
          <CircleMarker key={s.name} center={s.position as LatLngTuple} radius={16} pathOptions={{ color: "#fff", weight: 2, fillColor: aqiHex(s.aqi), fillOpacity: 0.95 }}>
            <Tooltip direction="center" permanent className="aqi-label">{s.aqi}</Tooltip>
            <Popup><b>{s.name}</b><br />AQI {s.aqi} · {aqiCategory(s.aqi).label}</Popup>
          </CircleMarker>
        ))}
      {layers.reports &&
        reports.map((r) => (
          <CircleMarker key={r.id} center={r.position as LatLngTuple} radius={7} pathOptions={{ color: "#fff", weight: 2, fillColor: "#6b6d71", fillOpacity: 1 }}>
            <Popup><b>{r.category}</b><br />{r.id}<br />Status: {r.status}</Popup>
          </CircleMarker>
        ))}
      <CircleMarker center={mapData.user.position as LatLngTuple} radius={9} pathOptions={{ color: "#fff", weight: 3, fillColor: "#1f2025", fillOpacity: 1 }}>
        <Popup>{mapData.user.label}</Popup>
      </CircleMarker>
    </MapContainer>
  );
}
