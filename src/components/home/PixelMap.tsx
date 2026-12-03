"use client";

// Homepage #map (owner, 3 Dec 2026): Bangladesh as a pixel map, after Framer's "Pixel World Map".
// Land is square pixels, the sea fine dots; the sample stations light a heat glow in the standard
// AQI colours; a square marker with a dotted crosshair and an info card tour the sample items.
// The grid is Natural Earth (public domain), rasterised once into bangladesh-pixels.json.
// Drawn on a canvas (about 7,700 pixels); everything else is plain HTML on top.
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion, useInView, useReducedMotion } from "motion/react";
import { ArrowRight, ChevronLeft, ChevronRight } from "lucide-react";
import { Section, SectionHeading } from "@/components/site";
import { SampleDataBadge } from "@/components/SampleDataBadge";
import { aqiHex, LEVEL_BAND, LEVEL_STYLE } from "@/lib/levels";
import { bnDigits, useI18n, useL } from "@/lib/i18n";
import { DATA_BN } from "@/locales/data-bn";
import { cn } from "@/lib/utils";
import pixels from "@/data/bangladesh-pixels.json";
import mapData from "@/data/map.json";

/* ---------- Grid & projection ---------- */

const { cols: COLS, rows: ROWS, lon0, lat0, lonStep, latStep, grid } = pixels;
type LatLon = [number, number];
const toGrid = ([lat, lon]: LatLon) => ({ c: (lon - lon0) / lonStep, r: (lat0 - lat) / latStep });
const FOCUS = { c: 60, r: 33 }; // the middle of Bangladesh on the grid
const DHAKA = toGrid(mapData.center as LatLon);

type RGB = [number, number, number];
const hexToRgb = (hex: string): RGB => {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
};
const rand = (c: number, r: number) => {
  const v = Math.sin(c * 12.9898 + r * 78.233) * 43758.5453;
  return v - Math.floor(v);
};

/** Heat from the sample stations: a Gaussian glow, coloured by the distance-weighted AQI. */
const SIGMA = 2.4; // in pixels
const STATIONS = mapData.stations.map((s) => ({ ...toGrid(s.position as LatLon), aqi: s.aqi }));

type Cell = { c: number; r: number; type: 0 | 1 | 2; dist: number; heat: number; rgb: RGB | null; phase: number };
const CELLS: Cell[] = [];
grid.forEach((row, r) => {
  for (let c = 0; c < row.length; c++) {
    const type = row[c] === "b" ? 2 : row[c] === "l" ? 1 : 0;
    const cx = c + 0.5;
    const cy = r + 0.5;
    let wsum = 0;
    let asum = 0;
    let heat = 0;
    for (const s of STATIONS) {
      const w = Math.exp(-((cx - s.c) ** 2 + (cy - s.r) ** 2) / (2 * SIGMA * SIGMA));
      wsum += w;
      asum += w * s.aqi;
      heat = Math.max(heat, w);
    }
    const hot = type !== 0 && heat > 0.03;
    CELLS.push({
      c,
      r,
      type,
      dist: Math.hypot(cx - DHAKA.c, cy - DHAKA.r),
      heat: hot ? heat : 0,
      rgb: hot ? hexToRgb(aqiHex(Math.round(asum / wsum))) : null,
      phase: rand(c, r) * Math.PI * 2,
    });
  }
});
const HEAT_CELLS = CELLS.filter((c) => c.rgb);

/* ---------- Painting ---------- */

type Layout = { W: number; H: number; cell: number; ox: number; oy: number };
const SIZE = [0.2, 0.78, 0.82]; // sea dot, other land, Bangladesh (share of a pixel)
const ALPHA = [0.13, 0.075, 0.2];
const BD_BASE: RGB = [59, 60, 64]; // white at 20% over the background
const REVEAL_END = 1.7; // seconds

function rect(L: Layout, cell: Cell, frac: number): [number, number, number] {
  const s = L.cell * frac;
  return [L.ox + (cell.c + 0.5) * L.cell - s / 2, L.oy + (cell.r + 0.5) * L.cell - s / 2, s];
}

function buildPaths(L: Layout) {
  const paths = [new Path2D(), new Path2D(), new Path2D()];
  for (const cell of CELLS) {
    const [x, y, s] = rect(L, cell, SIZE[cell.type]);
    if (x > L.W || y > L.H || x + s < 0 || y + s < 0) continue;
    paths[cell.type].rect(x, y, s, s);
  }
  return paths;
}

function heatColor(cell: Cell, time: number, live: boolean) {
  const flicker = live ? 0.86 + 0.14 * Math.sin(time * 1.8 + cell.phase) : 1;
  const k = Math.min(1, cell.heat ** 0.65 * flicker);
  const [r, g, b] = cell.rgb!;
  return `rgb(${Math.round(BD_BASE[0] + (r - BD_BASE[0]) * k)} ${Math.round(BD_BASE[1] + (g - BD_BASE[1]) * k)} ${Math.round(BD_BASE[2] + (b - BD_BASE[2]) * k)})`;
}

function paint(ctx: CanvasRenderingContext2D, L: Layout, paths: Path2D[], time: number, reveal: number, hover: { x: number; y: number } | null, live: boolean) {
  ctx.clearRect(0, 0, L.W, L.H);
  if (reveal < REVEAL_END) {
    // Pixels ripple in from Dhaka
    for (const cell of CELLS) {
      const p = Math.min(1, (reveal - (cell.dist * 0.014 + cell.phase * 0.02)) / 0.35);
      if (p <= 0) continue;
      const e = 1 - (1 - p) ** 3;
      const [x, y, s] = rect(L, cell, SIZE[cell.type] * (0.35 + 0.65 * e));
      ctx.globalAlpha = e;
      ctx.fillStyle = cell.rgb ? heatColor(cell, time, live) : `rgb(255 255 255 / ${ALPHA[cell.type]})`;
      ctx.fillRect(x, y, s, s);
    }
    ctx.globalAlpha = 1;
    return;
  }
  for (const t of [0, 1, 2] as const) {
    ctx.fillStyle = `rgb(255 255 255 / ${ALPHA[t]})`;
    ctx.fill(paths[t]);
  }
  for (const cell of HEAT_CELLS) {
    const [x, y, s] = rect(L, cell, SIZE[cell.type]);
    ctx.fillStyle = heatColor(cell, time, live);
    ctx.fillRect(x, y, s, s);
  }
  // Flashlight: pixels near the pointer brighten
  if (hover) {
    const R = 5.5 * L.cell;
    for (const cell of CELLS) {
      const dx = L.ox + (cell.c + 0.5) * L.cell - hover.x;
      const dy = L.oy + (cell.r + 0.5) * L.cell - hover.y;
      const d = Math.hypot(dx, dy);
      if (d > R) continue;
      const f = (1 - d / R) ** 2;
      const [x, y, s] = rect(L, cell, cell.type === 0 ? SIZE[0] + 0.22 * f : SIZE[cell.type]);
      ctx.fillStyle = `rgb(255 255 255 / ${(cell.type === 0 ? 0.4 : cell.type === 1 ? 0.16 : 0.3) * f})`;
      ctx.fillRect(x, y, s, s);
    }
  }
}

/* ---------- The sample items the card tours ---------- */

type Kind = "stations" | "reports" | "hotspots";
type Text = { tag: string; title: string; desc: string; metric: string; value: string };
type Item = Text & { pos: LatLon; share: number; bar: string; /** the same card in Bangla */ bn: Text };
const B = (s: string) => DATA_BN[s] ?? bnDigits(s);
const AQI_BAR = LEVEL_BAND;
const STATUS_SHARE: Record<string, number> = { "Under review": 0.35, Forwarded: 0.6, Resolved: 1 };
const MAX_REPORTS = Math.max(...mapData.hotspots.map((h) => h.reports));
const ITEMS: Record<Kind, Item[]> = {
  stations: mapData.stations.map((s) => ({
    tag: "Station", title: s.area, desc: s.name, pos: s.position as LatLon, metric: "AQI", value: String(s.aqi), share: Math.min(s.aqi, 300) / 300, bar: AQI_BAR,
    bn: { tag: "স্টেশন", title: B(s.area), desc: B(s.name), metric: "একিউআই", value: bnDigits(s.aqi) },
  })),
  reports: mapData.reports.map((r) => ({
    tag: "Report", title: r.category, desc: r.id, pos: r.position as LatLon, metric: "Status", value: r.status, share: STATUS_SHARE[r.status] ?? 0.2, bar: "#2dd4bf",
    bn: { tag: "রিপোর্ট", title: B(r.category), desc: r.id, metric: "অবস্থা", value: B(r.status) },
  })),
  hotspots: mapData.hotspots.map((h) => ({
    tag: "Hotspot", title: h.name, desc: `About ${h.radius} m across`, pos: h.position as LatLon, metric: "Reports", value: String(h.reports), share: h.reports / MAX_REPORTS, bar: LEVEL_STYLE.high.hex,
    bn: { tag: "হটস্পট", title: B(h.name), desc: `প্রায় ${bnDigits(h.radius)} মিটার জুড়ে`, metric: "রিপোর্ট", value: bnDigits(h.reports) },
  })),
};
const KINDS: { id: Kind; label: string; bn: string }[] = [
  { id: "stations", label: "Stations", bn: "স্টেশন" },
  { id: "reports", label: "Reports", bn: "রিপোর্ট" },
  { id: "hotspots", label: "Hotspots", bn: "হটস্পট" },
];
const fmt = ([lat, lon]: LatLon, bn = false) =>
  bn ? `${bnDigits(lat.toFixed(2))}° উ ${bnDigits(lon.toFixed(2))}° পূ` : `${lat.toFixed(2)}°N ${lon.toFixed(2)}°E`;
const DOTS_H = "repeating-linear-gradient(90deg, rgb(255 255 255 / 0.32) 0 1px, transparent 1px 6px)";
const DOTS_V = "repeating-linear-gradient(180deg, rgb(255 255 255 / 0.32) 0 1px, transparent 1px 6px)";
const SPRING = { type: "spring", stiffness: 140, damping: 22 } as const;

function Filters({ kind, onKind, className }: { kind: Kind; onKind: (k: Kind) => void; className?: string }) {
  const l = useL();
  return (
    <div className={cn("rounded-xl border border-white/10 bg-[#15161a]/90 p-2.5 font-mono text-[11px] text-white/70 backdrop-blur", className)}>
      <div className="flex flex-wrap gap-1.5" role="radiogroup" aria-label={l("What the map shows", "ম্যাপে কী দেখাবে")}>
        {KINDS.map((k) => (
          <button
            key={k.id}
            type="button"
            role="radio"
            aria-checked={kind === k.id}
            onClick={() => onKind(k.id)}
            className={cn(
              "inline-flex items-center gap-1.5 rounded-md border px-2 py-1 transition-colors",
              kind === k.id ? "border-white/40 bg-white/10 text-white" : "border-white/10 hover:text-white",
            )}
          >
            <span className="size-1.5 bg-current" /> {l(k.label, k.bn)}
          </button>
        ))}
      </div>
      <div className="mt-2.5 px-0.5">
        <div className="h-1.5 w-40 rounded-full" style={{ background: AQI_BAR }} />
        <div className="mt-1 flex w-40 justify-between text-white/50"><span>{l("AQI 0", "একিউআই ০")}</span><span>{l("300+", "৩০০+")}</span></div>
      </div>
    </div>
  );
}

function PixelMap() {
  const { lang } = useI18n();
  const l = useL();
  const bn = lang === "bn";
  const wrap = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const inView = useInView(wrap, { margin: "-10% 0px" });
  const reduce = useReducedMotion();
  const [layout, setLayout] = useState<Layout | null>(null);
  const hover = useRef<{ x: number; y: number } | null>(null);
  const revealAt = useRef<number | null>(null);
  const redraw = useRef<() => void>(() => {});
  const [kind, setKind] = useState<Kind>("stations");
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);

  // Fit the grid to the box: cover it, but always keep the whole of Bangladesh in view
  useEffect(() => {
    const el = wrap.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => {
      const W = e.contentRect.width;
      const H = e.contentRect.height;
      const cell = Math.min(Math.max(W / COLS, H / ROWS), W / 46, H / 60);
      setLayout({ W, H, cell, ox: W / 2 - FOCUS.c * cell, oy: H / 2 - FOCUS.r * cell });
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // Paint: a ripple-in the first time it's seen, then a live loop while on screen
  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx || !layout) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(layout.W * dpr);
    canvas.height = Math.round(layout.H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const paths = buildPaths(layout);
    if (inView && revealAt.current === null) revealAt.current = reduce ? -1e9 : performance.now();
    const live = inView && !reduce;
    let raf = 0;
    const render = (now: number) => {
      const reveal = revealAt.current === null ? 0 : (now - revealAt.current) / 1000;
      paint(ctx, layout, paths, now / 1000, reveal, hover.current, !reduce);
      if (live) raf = requestAnimationFrame(render);
    };
    raf = requestAnimationFrame(render);
    redraw.current = () => {
      if (!live) raf = requestAnimationFrame(render);
    };
    return () => cancelAnimationFrame(raf);
  }, [layout, inView, reduce]);

  // The tour: the card moves to the next sample item every few seconds
  const items = ITEMS[kind];
  const item = items[index % items.length];
  useEffect(() => {
    if (!inView || reduce || paused) return;
    const id = setTimeout(() => setIndex((i) => (i + 1) % items.length), 3800);
    return () => clearTimeout(id);
  }, [index, kind, inView, reduce, paused, items.length]);

  const pick = (k: Kind) => {
    setKind(k);
    setIndex(0);
  };
  const step = (d: number) => setIndex((i) => (i + d + items.length) % items.length);

  // Marker position, snapped to the pixel it falls in
  const g = toGrid(item.pos);
  const at = layout ? { x: layout.ox + (Math.floor(g.c) + 0.5) * layout.cell, y: layout.oy + (Math.floor(g.r) + 0.5) * layout.cell } : null;
  const m = layout ? Math.max(14, layout.cell * 1.5) : 14;
  const CARD_W = 272;
  const cardLeft = at && layout ? (at.x + m + CARD_W + 16 > layout.W ? at.x - m - CARD_W : at.x + m) : 0;
  const cardTop = at && layout ? Math.min(Math.max(12, at.y - 64), layout.H - 180) : 0;

  return (
    <div className="flex flex-col gap-3">
      <div
        ref={wrap}
        className="relative h-[clamp(30rem,50vw,45rem)] overflow-hidden rounded-[2.25rem] bg-[#0e0f12] text-white"
        onPointerMove={(e) => {
          const r = e.currentTarget.getBoundingClientRect();
          hover.current = { x: e.clientX - r.left, y: e.clientY - r.top };
          redraw.current();
        }}
        onPointerLeave={() => {
          hover.current = null;
          redraw.current();
        }}
      >
        <canvas
          ref={canvasRef}
          className="absolute inset-0 size-full"
          role="img"
          aria-label={l(
            `Pixel map of Bangladesh. Sample readings glow around Dhaka: ${mapData.stations.map((s) => `${s.area} AQI ${s.aqi}`).join(", ")}.`,
            `বাংলাদেশের পিক্সেল ম্যাপ। ঢাকার চারপাশে নমুনা রিডিং: ${mapData.stations.map((s) => `${B(s.area)} একিউআই ${bnDigits(s.aqi)}`).join(", ")}।`,
          )}
        />

        {at && (
          <>
            {/* Dotted crosshair through the active place */}
            <motion.div aria-hidden className="pointer-events-none absolute inset-x-0 h-px" style={{ backgroundImage: DOTS_H }} initial={false} animate={{ top: at.y }} transition={SPRING} />
            <motion.div aria-hidden className="pointer-events-none absolute inset-y-0 w-px" style={{ backgroundImage: DOTS_V }} initial={false} animate={{ left: at.x }} transition={SPRING} />
            {/* Square marker */}
            <motion.div
              aria-hidden
              className="pointer-events-none absolute"
              style={{ width: m, height: m, marginLeft: -m / 2, marginTop: -m / 2 }}
              initial={false}
              animate={{ left: at.x, top: at.y }}
              transition={SPRING}
            >
              {!reduce && <span className="absolute -inset-1.5 animate-ping rounded-[5px] border border-white/40" />}
              <span className="absolute inset-0 rounded-[3px] border-[1.5px] border-white bg-[#0e0f12]/80" />
              <span className="absolute inset-[28%] rounded-[2px] bg-white" />
            </motion.div>
            {/* Info card (beside the marker on wider screens) */}
            <motion.div
              className="absolute hidden w-68 rounded-xl border border-white/10 bg-[#15161a]/95 p-4 shadow-[0_24px_60px_-20px_rgb(0_0_0/0.6)] backdrop-blur sm:block"
              initial={false}
              animate={{ left: cardLeft, top: cardTop }}
              transition={SPRING}
              onPointerEnter={() => setPaused(true)}
              onPointerLeave={() => setPaused(false)}
            >
              <InfoCard item={item} onStep={step} />
            </motion.div>
          </>
        )}

        {/* HUD */}
        <div className="pointer-events-none absolute top-4 left-4 flex items-center gap-2 rounded-lg border border-white/10 bg-[#15161a]/90 px-2.5 py-1.5 font-mono text-[11px] text-white/70 backdrop-blur sm:top-5 sm:left-5">
          <span className="size-1.5" style={{ background: LEVEL_STYLE.high.hex }} /> {fmt(item.pos, bn)} <span className="text-white/35">·</span> {l((s: string) => s, bnDigits)(String((index % items.length) + 1).padStart(2, "0"))}
        </div>
        <div className="absolute top-4 right-4 sm:top-5 sm:right-5">
          <SampleDataBadge className="border-white/25 bg-white/10 text-white" />
        </div>
        <Filters kind={kind} onKind={pick} className="absolute bottom-5 left-5 hidden sm:block" />
        <Link
          href="/signup"
          className="absolute right-5 bottom-5 hidden items-center gap-1.5 rounded-full border border-white/15 bg-white/10 px-3.5 py-2 text-xs font-medium text-white backdrop-blur transition-colors hover:bg-white/20 sm:inline-flex"
        >
          {l("Street-level map in the app", "অ্যাপে বিস্তারিত ম্যাপ দেখুন")} <ArrowRight className="size-3.5" />
        </Link>
      </div>

      {/* Phones: the card and the filters sit under the map */}
      <div className="flex flex-col gap-3 sm:hidden">
        <div className="rounded-[1.5rem] bg-[#15161a] p-4 text-white">
          <InfoCard item={item} onStep={step} />
        </div>
        <Filters kind={kind} onKind={pick} />
      </div>
    </div>
  );
}

function InfoCard({ item: base, onStep }: { item: Item; onStep: (d: number) => void }) {
  const { lang } = useI18n();
  const l = useL();
  const item = { ...base, ...(lang === "bn" ? base.bn : {}) };
  return (
    <>
      <div className="flex items-center justify-between gap-2 font-mono text-[11px] text-white/60">
        <span className="inline-flex items-center gap-1.5"><span className="size-1.5 bg-white" /> {item.tag}</span>
        <span className="flex items-center gap-1">
          <button type="button" onClick={() => onStep(-1)} className="grid size-6 place-items-center rounded-md border border-white/10 hover:bg-white/10" aria-label={l("Previous place", "আগের জায়গা")}>
            <ChevronLeft className="size-3.5" />
          </button>
          <button type="button" onClick={() => onStep(1)} className="grid size-6 place-items-center rounded-md border border-white/10 hover:bg-white/10" aria-label={l("Next place", "পরের জায়গা")}>
            <ChevronRight className="size-3.5" />
          </button>
        </span>
      </div>
      <AnimatePresence mode="wait" initial={false}>
        <motion.div
          key={item.title + item.desc}
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -4 }}
          transition={{ duration: 0.25 }}
        >
          <div className="mt-2.5 text-lg leading-tight font-medium">{item.title}</div>
          <div className="mt-1 text-sm text-white/55">{item.desc} · <span className="font-mono text-xs">{fmt(item.pos, lang === "bn")}</span></div>
          <div className="mt-3.5 flex items-center gap-2.5 font-mono text-[11px]">
            <span className="text-white/50">{item.metric}</span>
            <span className="relative h-1 flex-1 overflow-hidden rounded-full bg-white/10">
              <motion.span
                className="absolute inset-y-0 left-0 rounded-full"
                style={{ background: item.bar, backgroundSize: "10rem 100%" }}
                initial={{ width: 0 }}
                animate={{ width: `${item.share * 100}%` }}
                transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
              />
            </span>
            <span className="text-white">{item.value}</span>
          </div>
        </motion.div>
      </AnimatePresence>
    </>
  );
}

export function PixelMapSection() {
  const l = useL();
  return (
    <Section id="map" flush>
      <SectionHeading
        eyebrow={l("Map", "ম্যাপ")}
        sample
        title={l("Dhaka's air, on the map of Bangladesh", "বাংলাদেশের ম্যাপে ঢাকার বাতাস")}
        sub={l(
          "Sample stations, citizen reports and pollution hotspots. Hover the map, or pick what to show.",
          "নমুনা স্টেশন, মানুষের পাঠানো রিপোর্ট আর দূষণের হটস্পট। ম্যাপে ঘুরে দেখুন, বা কী দেখবেন বেছে নিন।",
        )}
      />
      <PixelMap />
    </Section>
  );
}
