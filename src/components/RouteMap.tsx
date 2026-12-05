"use client";

// The route planner's map (owner's spec, 5 Dec 2026: docs/route-planner.md). Every road in the
// sample network follows its real streets (owner, 5 Dec 2026), in its AQI colour at the chosen hour;
// the other route options are grey dots (click one to pick it), and the chosen route is ink on a
// white casing, drawn in once. Start and end are ringed in ink; hotspots and open pollution reports
// sit on top. The street tiles are grey here, so the only colour on the map is the air
// (DESIGN.md #30). Loaded on the client only.
import "leaflet/dist/leaflet.css";
import { useEffect, useMemo, useRef } from "react";
import { MapContainer, TileLayer, Polyline, CircleMarker, Circle, Marker, Tooltip, useMap } from "react-leaflet";
import { divIcon, latLngBounds, type LatLngTuple, type Polyline as LeafletPolyline } from "leaflet";
import { AqiDot } from "@/components/MapView";
import { useDemo } from "@/lib/demo-store";
import { useI18n, useL, useTx } from "@/lib/i18n";
import { AQI_BN, LEVEL_STYLE, aqiCategory, aqiHex } from "@/lib/levels";
import { placeName } from "@/lib/locations";
import { networkAt, nodeAqi, nodeAt, onPath, roadPath, routePath, type RouteOption } from "@/lib/routes";
import mapData from "@/data/map.json";

const INK = "#1f2025";
const OTHER = "#6b6d71";

const REPORT_ICON = divIcon({
  className: "",
  html: `<span style="display:grid;place-items:center;width:20px;height:20px;border-radius:9999px;background:#fff;box-shadow:0 1px 3px rgb(0 0 0 / .3);color:${INK};font-size:11px;line-height:1">▲</span>`,
  iconSize: [20, 20],
  iconAnchor: [10, 10],
});

/** A route along the streets (data/route-roads.json) */
const line = (nodes: string[]) => routePath(nodes) as LatLngTuple[];

/** Fit the map to every option shown, again whenever the trip changes */
function FitBounds({ options }: { options: RouteOption[] }) {
  const map = useMap();
  const key = options.map((o) => o.id).join("|");
  useEffect(() => {
    const points = options.flatMap((o) => line(o.nodes));
    // Room at the sides for the Start and End labels, less on a phone
    const narrow = map.getSize().x < 520;
    if (points.length) map.fitBounds(latLngBounds(points), { padding: narrow ? [36, 28] : [72, 40] });
    // eslint-disable-next-line react-hooks/exhaustive-deps -- refit only when the shown routes change
  }, [map, key]);
  return null;
}

/** The chosen route in ink, drawn from start to end over 600 ms (not with reduced motion) */
function ChosenLine({ nodes }: { nodes: string[] }) {
  const ref = useRef<LeafletPolyline>(null);
  useEffect(() => {
    const path = ref.current?.getElement() as SVGPathElement | undefined;
    if (!path || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const length = path.getTotalLength();
    path.style.transition = "none";
    path.style.strokeDasharray = `${length}`;
    path.style.strokeDashoffset = `${length}`;
    path.getBoundingClientRect();
    path.style.transition = "stroke-dashoffset 600ms cubic-bezier(0.22, 1, 0.36, 1)";
    path.style.strokeDashoffset = "0";
    // The dash would break when the map zooms and the path's length changes, so it goes once drawn
    const done = setTimeout(() => {
      path.style.transition = "";
      path.style.strokeDasharray = "";
      path.style.strokeDashoffset = "";
    }, 650);
    return () => clearTimeout(done);
  }, []);
  const at = line(nodes);
  return (
    <>
      <Polyline positions={at} pathOptions={{ color: "#fff", weight: 9, opacity: 1, lineCap: "round", lineJoin: "round" }} interactive={false} />
      <Polyline ref={ref} positions={at} pathOptions={{ color: INK, weight: 5, opacity: 1, lineCap: "round", lineJoin: "round" }} interactive={false} />
    </>
  );
}

export default function RouteMap({ options, chosen, onChoose, hour, start, end, startLabel, endLabel }: {
  options: RouteOption[];
  /** The chosen option's id */
  chosen: string;
  onChoose: (id: string) => void;
  /** Leave hour, 0 = now */
  hour: number;
  /** Network areas */
  start: string;
  end: string;
  /** What the person picked, in their language ("Dhaka University") */
  startLabel: string;
  endLabel: string;
}) {
  const l = useL();
  const tx = useTx();
  const { lang } = useI18n();
  const { state } = useDemo();
  const roads = useMemo(() => networkAt(hour), [hour]);
  const reports = mapData.reports.filter((r) => r.status !== "Resolved" && !state.admin.hiddenReports.includes(r.id));
  const picked = options.find((o) => o.id === chosen) ?? options[0];
  const pickedPath = useMemo(() => (picked ? routePath(picked.nodes) : []), [picked]);
  // One-finger drag would trap the page's scroll on a phone; two fingers still pan and zoom there
  const touch = typeof window !== "undefined" && window.matchMedia("(pointer: coarse)").matches;
  const category = (aqi: number) => (lang === "bn" ? AQI_BN[aqiCategory(aqi).level] : undefined);

  return (
    <MapContainer center={nodeAt(start)} zoom={12} scrollWheelZoom={false} dragging={!touch} className="route-map size-full rounded-2xl">
      <TileLayer
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
      />
      {mapData.hotspots.map((h) => (
        <Circle key={h.name} center={h.position as LatLngTuple} radius={h.radius} interactive={false} pathOptions={{ color: LEVEL_STYLE.high.hex, fillColor: LEVEL_STYLE.high.hex, fillOpacity: 0.14, weight: 1.5, dashArray: "4 4" }} />
      ))}
      {roads.map((e) => (
        <Polyline key={`${e.a}|${e.b}`} positions={roadPath(e.a, e.b) as LatLngTuple[]} interactive={false} pathOptions={{ color: aqiHex(e.aqi), weight: 5, opacity: 0.75, lineCap: "round" }} />
      ))}
      {options
        .filter((o) => o.id !== picked?.id)
        .map((o) => (
          <Polyline
            key={o.id}
            positions={line(o.nodes)}
            pathOptions={{ color: OTHER, weight: 4, opacity: 1, dashArray: "2 9", lineCap: "round" }}
            eventHandlers={{ click: () => onChoose(o.id) }}
          >
            <Tooltip sticky>{l("Choose this way", "এই পথটি বেছে নিন")}</Tooltip>
          </Polyline>
        ))}
      {picked && <ChosenLine key={`${picked.id}@${hour}`} nodes={picked.nodes} />}
      {picked?.nodes.slice(1, -1).map((n) => {
        const aqi = nodeAqi(n, hour);
        // On the drawn line, where the route passes the area
        return <AqiDot key={n} at={onPath(pickedPath, nodeAt(n))} aqi={aqi} name={placeName(n, lang)} sub={l("On the way", "পথে")} radius={12} category={category(aqi)} />;
      })}
      {reports.map((r) => (
        <Marker key={r.id} position={r.position as LatLngTuple} icon={REPORT_ICON} keyboard={false}>
          <Tooltip direction="top" offset={[0, -10]}>{l("Report", "রিপোর্ট")}: {tx(r.category)}</Tooltip>
        </Marker>
      ))}
      {[
        { node: start, label: startLabel, word: l("Start", "শুরু") },
        { node: end, label: endLabel, word: l("End", "গন্তব্য") },
      ].map((p) => (
        <CircleMarker key={p.word} center={nodeAt(p.node)} radius={9} pathOptions={{ color: INK, weight: 4, fillColor: "#fff", fillOpacity: 1 }}>
          <Tooltip direction="top" offset={[0, -10]} permanent>
            <span className="font-semibold">{p.word}</span> · {p.label}
          </Tooltip>
        </CircleMarker>
      ))}
      <FitBounds options={options} />
    </MapContainer>
  );
}
