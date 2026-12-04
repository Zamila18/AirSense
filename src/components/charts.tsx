"use client";

/*
 * Charts, after Framer's "Animated Chart" (owner, 3 Dec 2026: "smooth and premium").
 * - One y-axis per chart. Two measures (AQI and peak flow) are two stacked charts that share
 *   the hover (syncId), never one chart with two scales.
 * - Smooth monotone lines (they never overshoot a reading), 2px, with white-centred dots.
 * - A soft gradient wash under a line whose axis starts at zero; a plain line otherwise.
 * - Rounded bars that grow from the baseline; hovering one fades the others.
 * - A hairline grid, one dark tooltip, and charts that draw in when they scroll into view
 *   (shown finished at once when reduced motion is on). Reference levels (AQI 150) are a neutral
 *   dashed line, so they never read as a data series.
 */
import { useId, useRef, useState } from "react";
import { useInView, useReducedMotion } from "motion/react";
import { useL, useTx } from "@/lib/i18n";
import {
  Area,
  Bar,
  CartesianGrid,
  Cell,
  ComposedChart,
  LabelList,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
  type ActiveDotProps,
  type DotItemDotProps,
  type MouseHandlerDataParam,
} from "recharts";
import { cn } from "@/lib/utils";
import { LEVEL_STYLE } from "@/lib/levels";

export type ChartSeries = {
  key: string;
  label: string;
  color: string;
  /** A plain line without the wash: for an axis that doesn't start at zero. */
  line?: boolean;
  format?: (v: number) => string;
};

type Row = Record<string, unknown>;
type Domain = [number | "auto", number | "auto"];

const AXIS_W = 36; // the same in every chart, so stacked charts line up
const TICK = { fontSize: 11, fill: "var(--muted-foreground)" };
const DURATION = 1100;
const MARGIN = { top: 10, right: 10, bottom: 0, left: 0 };

type Common = {
  data: Row[];
  xKey: string;
  height?: number;
  domain?: Domain;
  ticks?: number[];
  yFormat?: (v: number) => string;
  /** Charts with the same syncId share the crosshair and tooltip. */
  syncId?: string;
  /** No x-axis labels: the upper chart of a stack. */
  hideX?: boolean;
  /** Put points in the middle of each day's slot, to line up with a bar chart above or below. */
  band?: boolean;
  xInterval?: number | "preserveStartEnd";
  xTickFormat?: (v: string) => string;
  labelFormat?: (label: string) => string;
  /** The other charts' series, also named in this chart's tooltip. */
  tipSeries?: ChartSeries[];
  /** No tooltip box here (another chart in the stack shows it); the crosshair stays. */
  silent?: boolean;
  /** The hovered index, for a stack that fades bars together. */
  onActive?: (index: number | null) => void;
  /** Names the measure, at the top left. */
  caption?: React.ReactNode;
  className?: string;
};

/** Draws the chart once its box scrolls into view; at once, and still, with reduced motion. */
function useDrawIn() {
  const ref = useRef<HTMLDivElement>(null);
  const seen = useInView(ref, { once: true, margin: "-40px" });
  const reduce = !!useReducedMotion();
  return { ref, show: seen || reduce, animate: !reduce };
}

const toIndex = (s: MouseHandlerDataParam) => {
  const i = s.activeTooltipIndex;
  return i == null || i === "" ? null : Number(i);
};

function Caption({ color, children, aside }: { color?: string; children?: React.ReactNode; aside?: React.ReactNode }) {
  return (
    <div className="mb-2 flex flex-wrap items-center justify-between gap-x-4 gap-y-1 text-xs font-medium text-muted-foreground">
      <span className="flex items-center gap-2">
        {color && children && <span className="h-0.5 w-3 rounded-full" style={{ background: color }} />}
        {children}
      </span>
      {aside}
    </div>
  );
}

/** Where the tooltip pill sits: below the curve when the readings sit high, above it otherwise. */
function tipY(data: Row[], keys: string[], domain: Domain | undefined, height: number, rows: number, hideX?: boolean) {
  const vals = data.flatMap((r) => keys.map((k) => r[k])).filter((v): v is number => typeof v === "number");
  if (!vals.length) return 0;
  const lo = typeof domain?.[0] === "number" ? domain[0] : Math.min(...vals);
  const hi = typeof domain?.[1] === "number" ? domain[1] : Math.max(...vals);
  const mean = vals.reduce((a, b) => a + b, 0) / vals.length;
  if ((mean - lo) / (hi - lo || 1) <= 0.5) return 0;
  const pill = 30 + rows * 22;
  return Math.max(0, height - (hideX ? 4 : 30) - pill);
}

/** The dark tooltip pill: the value leads, its label follows. */
function TipCard({ active, payload, label, series, labelFormat }: {
  active?: boolean;
  payload?: ReadonlyArray<{ payload?: Row }>;
  label?: string | number;
  series: ChartSeries[];
  labelFormat?: (label: string) => string;
}) {
  const l = useL();
  const tx = useTx();
  const row = payload?.[0]?.payload;
  if (!active || !row) return null;
  return (
    <div className="frost-dark pointer-events-none min-w-32 rounded-xl px-3 py-2 text-[11px] shadow-[0_14px_30px_-14px_rgb(0_0_0/0.55)]">
      <div className="mb-1 flex items-center gap-1.5 text-white/60">
        {label != null && tx(labelFormat ? labelFormat(String(label)) : String(label))}
        {row.__forecast === true && <span className="rounded-full bg-white/15 px-1.5 text-[10px] text-white/85">{l("Forecast", "পূর্বাভাস")}</span>}
      </div>
      {series.map((s) => {
        const v = row[s.key];
        return (
          <div key={s.key} className="flex items-center gap-2 py-0.5">
            <span className="text-sm font-semibold tabular-nums">{typeof v === "number" ? tx(s.format ? s.format(v) : String(v)) : "–"}</span>
            <span className="flex items-center gap-1.5 text-white/70">
              <span className="h-0.5 w-2.5 rounded-full" style={{ background: s.color }} />
              {tx(s.label)}
              {typeof v !== "number" && l(" · no reading", " · মাপা হয়নি")}
            </span>
          </div>
        );
      })}
    </div>
  );
}

function activeDot(color: string) {
  return function ActiveDot({ cx, cy }: ActiveDotProps) {
    if (cx == null || cy == null) return null;
    return (
      <g>
        <circle cx={cx} cy={cy} r={11} fill={color} fillOpacity={0.16} />
        <circle cx={cx} cy={cy} r={5} fill="var(--card)" stroke={color} strokeWidth={2.5} />
      </g>
    );
  };
}

type Dots = "auto" | "all" | "end" | "none";

/** White-centred dots: on every reading, or only the latest one, plus an emphasised marker. */
function dots(color: string, mode: Dots, data: Row[], key: string, marker?: number) {
  const lastWithValue = data.findLastIndex((r) => typeof r[key] === "number");
  const every = mode === "all" || (mode === "auto" && data.length <= 14);
  const end = every || mode === "end" || mode === "auto";
  return function Dot({ cx, cy, index }: DotItemDotProps) {
    if (cx == null || cy == null || typeof data[index]?.[key] !== "number") return null;
    if (index === marker || (end && !every && index === lastWithValue)) {
      return (
        <g key={index}>
          <circle cx={cx} cy={cy} r={10} fill={color} fillOpacity={0.16} />
          <circle cx={cx} cy={cy} r={4.5} fill="var(--card)" stroke={color} strokeWidth={2.5} />
        </g>
      );
    }
    if (!every) return null;
    return <circle key={index} cx={cx} cy={cy} r={4} fill="var(--card)" stroke={color} strokeWidth={2} />;
  };
}

/** The "Now" pill at the top of the marker line. */
function NowPill({ viewBox, text }: { viewBox?: { x?: number; y?: number }; text: string }) {
  const x = viewBox?.x ?? 0;
  const y = viewBox?.y ?? 0;
  const w = text.length * 6.2 + 14;
  return (
    <g>
      <rect x={x - w / 2} y={y - 9} width={w} height={18} rx={9} fill="#1f2025" />
      <text x={x} y={y + 3.5} textAnchor="middle" fontSize={10} fontWeight={600} fill="#ffffff">{text}</text>
    </g>
  );
}

// tx: the reader's words and digits for tick labels ("Day 5" → "দিন ৫", "9 PM" → "রাত ৯টা").
function Axes({ xKey, hideX, band, xInterval, xTickFormat, domain, ticks, yFormat, tx }: Pick<Common, "xKey" | "hideX" | "band" | "xInterval" | "xTickFormat" | "domain" | "ticks" | "yFormat"> & { tx: (s: string) => string }) {
  // Lines run edge to edge (a point scale); bars, and lines stacked with bars, use day slots.
  const x = band ? ({ scale: "band" } as const) : ({ scale: "point", padding: { left: 12, right: 12 } } as const);
  return (
    <>
      <CartesianGrid vertical={false} stroke="var(--border)" />
      {hideX ? (
        <XAxis dataKey={xKey} hide {...x} />
      ) : (
        <XAxis
          {...x}
          dataKey={xKey}
          tickLine={false}
          axisLine={false}
          tick={TICK}
          tickMargin={10}
          minTickGap={18}
          interval={xInterval ?? "preserveStartEnd"}
          tickFormatter={(v) => tx(xTickFormat ? xTickFormat(v) : String(v))}
        />
      )}
      <YAxis
        width={AXIS_W}
        domain={domain}
        ticks={ticks}
        allowDecimals={false}
        tickLine={false}
        axisLine={false}
        tick={TICK}
        tickFormatter={(v) => tx(yFormat ? yFormat(v) : String(v))}
      />
    </>
  );
}

/**
 * A smooth line chart for one measure (or a few on the same scale). With `forecastFrom`, the
 * points after it are a forecast: a dashed line and a lighter wash. `marker` adds a "Now" line.
 */
export function TrendChart({
  series,
  dots: dotMode = "auto",
  threshold,
  marker,
  forecastFrom,
  height = 220,
  ...c
}: Common & {
  series: ChartSeries[];
  dots?: Dots;
  /** A reference level, such as AQI 150 (Unhealthy). */
  threshold?: { value: number; label: string; color?: string };
  marker?: { index: number; label: string };
  forecastFrom?: number;
}) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, "");
  const tx = useTx();
  const { ref, show, animate } = useDrawIn();
  const data =
    forecastFrom == null
      ? c.data
      : c.data.map((r, i) => {
          const out: Row = { ...r, __forecast: i > forecastFrom };
          for (const s of series) {
            out[`${s.key}__past`] = i <= forecastFrom ? r[s.key] : null;
            out[`${s.key}__next`] = i >= forecastFrom ? r[s.key] : null;
          }
          return out;
        });

  return (
    <div className={c.className}>
      {(c.caption || threshold) && (
        <Caption
          color={series.length === 1 ? series[0].color : undefined}
          aside={
            threshold && (
              <span className="flex items-center gap-2">
                <span className="w-3.5 border-t-[1.5px] border-dashed" style={{ borderColor: threshold.color ?? "var(--foreground)" }} />
                {tx(threshold.label)}
              </span>
            )
          }
        >
          {typeof c.caption === "string" ? tx(c.caption) : c.caption}
        </Caption>
      )}
      <div ref={ref} style={{ height }}>
        {show && (
          <ResponsiveContainer width="100%" height="100%">
            <ComposedChart
              data={data}
              syncId={c.syncId}
              margin={{ ...MARGIN, top: marker ? 18 : MARGIN.top }}
              onMouseMove={c.onActive ? (s) => c.onActive!(toIndex(s)) : undefined}
              onMouseLeave={c.onActive ? () => c.onActive!(null) : undefined}
            >
              <defs>
                {series.map((s) => (
                  <linearGradient key={s.key} id={`${uid}-${s.key}`} x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" style={{ stopColor: s.color, stopOpacity: 0.28 }} />
                    <stop offset="65%" style={{ stopColor: s.color, stopOpacity: 0.07 }} />
                    <stop offset="100%" style={{ stopColor: s.color, stopOpacity: 0 }} />
                  </linearGradient>
                ))}
              </defs>
              {Axes({ ...c, tx })}
              {threshold && (
                <ReferenceLine y={threshold.value} stroke={threshold.color ?? "var(--foreground)"} strokeOpacity={0.45} strokeDasharray="4 4" />
              )}
              {marker && (
                <ReferenceLine
                  x={c.data[marker.index]?.[c.xKey] as string}
                  stroke="var(--foreground)"
                  strokeOpacity={0.3}
                  label={(p: { viewBox?: { x?: number; y?: number } }) => <NowPill viewBox={p.viewBox} text={tx(marker.label)} />}
                />
              )}
              <Tooltip
                cursor={{ stroke: "var(--foreground)", strokeOpacity: 0.16, strokeWidth: 1 }}
                position={{ y: tipY(c.data, series.map((s) => s.key), c.domain, height, series.length + (c.tipSeries?.length ?? 0), c.hideX) }}
                offset={16}
                isAnimationActive={false}
                content={(p) =>
                  c.silent ? null : (
                    <TipCard
                      active={p.active}
                      payload={p.payload as unknown as ReadonlyArray<{ payload?: Row }>}
                      label={p.label}
                      series={[...series, ...(c.tipSeries ?? [])]}
                      labelFormat={c.labelFormat}
                    />
                  )
                }
              />
              {series.flatMap((s) => {
                const parts =
                  forecastFrom == null
                    ? [{ key: s.key, next: false }]
                    : [
                        { key: `${s.key}__past`, next: false },
                        { key: `${s.key}__next`, next: true },
                      ];
                return parts.map((part) => (
                  <Area
                    key={part.key}
                    type="monotone"
                    dataKey={part.key}
                    name={s.label}
                    stroke={s.color}
                    strokeWidth={2}
                    strokeDasharray={part.next ? "5 5" : undefined}
                    strokeLinecap="round"
                    fill={s.line ? "none" : `url(#${uid}-${s.key})`}
                    fillOpacity={part.next ? 0.45 : 1}
                    dot={dots(s.color, dotMode, data, part.key, part.next ? undefined : marker?.index)}
                    activeDot={activeDot(s.color)}
                    isAnimationActive={animate}
                    animationDuration={DURATION}
                    animationEasing="ease-out"
                  />
                ));
              })}
            </ComposedChart>
          </ResponsiveContainer>
        )}
      </div>
    </div>
  );
}

/**
 * Rounded bars that grow from the baseline. Hovering a bar fades the others; value caps on
 * every bar when there are 10 or fewer, otherwise on the highest, the lowest and the latest.
 */
export function BarTrend({
  series,
  colorFor,
  caps = "auto",
  active,
  height = 200,
  ...c
}: Common & {
  series: ChartSeries;
  /** A colour per bar (e.g. the AQI category); default is the series colour. */
  colorFor?: (row: Row) => string;
  caps?: "auto" | "all" | "extremes" | "none";
  /** The hovered index from a stacked chart (controlled), so both fade together. */
  active?: number | null;
}) {
  const { ref, show, animate } = useDrawIn();
  const tx = useTx();
  const [own, setOwn] = useState<number | null>(null);
  const hover = active !== undefined ? active : own;
  const setHover = (i: number | null) => (c.onActive ? c.onActive(i) : setOwn(i));

  const values = c.data.map((r) => (typeof r[series.key] === "number" ? (r[series.key] as number) : null));
  const nums = values.filter((v): v is number => v != null);
  const max = values.indexOf(Math.max(...nums));
  const min = values.indexOf(Math.min(...nums));
  const last = values.findLastIndex((v) => v != null);
  const mode = caps === "auto" ? (c.data.length <= 10 ? "all" : "extremes") : caps;
  const capped = (i: number) => mode === "all" || (mode === "extremes" && (i === max || i === min || i === last));

  return (
    <div className={c.className}>
      {c.caption && <Caption color={colorFor ? undefined : series.color}>{typeof c.caption === "string" ? tx(c.caption) : c.caption}</Caption>}
      <div ref={ref} style={{ height }}>
        {show && (
          <ResponsiveContainer width="100%" height="100%">
            <ComposedChart
              data={c.data}
              syncId={c.syncId}
              margin={{ ...MARGIN, top: mode === "none" ? MARGIN.top : 22 }}
              barCategoryGap="22%"
              onMouseMove={(s) => setHover(toIndex(s))}
              onMouseLeave={() => setHover(null)}
            >
              {Axes({ ...c, band: true, tx })}
              <Tooltip
                cursor={false}
                position={{ y: 0 }}
                offset={16}
                isAnimationActive={false}
                content={(p) =>
                  c.silent ? null : (
                    <TipCard
                      active={p.active}
                      payload={p.payload as unknown as ReadonlyArray<{ payload?: Row }>}
                      label={p.label}
                      series={[series, ...(c.tipSeries ?? [])]}
                      labelFormat={c.labelFormat}
                    />
                  )
                }
              />
              <Bar
                dataKey={series.key}
                name={series.label}
                radius={[4, 4, 0, 0]}
                maxBarSize={30}
                isAnimationActive={animate}
                animationDuration={900}
                animationEasing="ease-out"
              >
                {c.data.map((r, i) => (
                  <Cell
                    key={i}
                    fill={colorFor ? colorFor(r) : series.color}
                    fillOpacity={hover == null || hover === i ? 0.92 : 0.28}
                    style={{ transition: "fill-opacity 200ms ease-out" }}
                  />
                ))}
                {mode !== "none" && (
                  <LabelList
                    dataKey={series.key}
                    content={(p) => {
                      const { x, y, width, index, value } = p as { x?: number; y?: number; width?: number; index?: number; value?: number };
                      if (x == null || y == null || width == null || index == null || value == null || !capped(index)) return null;
                      return (
                        <text
                          x={Number(x) + Number(width) / 2}
                          y={Number(y) - 7}
                          textAnchor="middle"
                          fontSize={11}
                          fontWeight={600}
                          fill={value === 0 ? "var(--muted-foreground)" : "var(--foreground)"}
                          style={{ opacity: hover == null || hover === index ? 1 : 0.35, transition: "opacity 200ms" }}
                        >
                          {tx(series.format ? series.format(value) : String(value))}
                        </text>
                      );
                    }}
                  />
                )}
              </Bar>
            </ComposedChart>
          </ResponsiveContainer>
        )}
      </div>
    </div>
  );
}

/* ---------- The AQI + peak-flow pair used on the dashboards ---------- */

// Owner, 4 Dec 2026 (DESIGN.md #30): the lines are black and grey; only the "Unhealthy" line,
// which marks risk, takes a level colour.
export const AQI_SERIES: ChartSeries = { key: "aqi", label: "AQI", color: "#1f2025" };
export const FLOW_SERIES: ChartSeries = { key: "flow", label: "Peak flow", color: "#8a8c91", line: true, format: (v) => `${v}%` };
const AQI_THRESHOLD = { value: 150, label: "Unhealthy above 150", color: LEVEL_STYLE.high.hex };

/** Local AQI above, morning peak flow below: two charts that share one hover. */
export function AqiFlowCharts({ data, xKey = "day", aqiHeight = 200, flowHeight = 130, className }: {
  data: Row[];
  xKey?: string;
  aqiHeight?: number;
  flowHeight?: number;
  className?: string;
}) {
  const sync = useId();
  return (
    <div className={cn("flex flex-col gap-4", className)}>
      <TrendChart
        syncId={sync}
        data={data}
        xKey={xKey}
        height={aqiHeight}
        hideX
        caption="Local AQI"
        series={[AQI_SERIES]}
        tipSeries={[FLOW_SERIES]}
        domain={[0, 200]}
        ticks={[0, 50, 100, 150, 200]}
        threshold={AQI_THRESHOLD}
      />
      <TrendChart
        syncId={sync}
        data={data}
        xKey={xKey}
        height={flowHeight}
        silent
        caption="Morning peak flow · % of personal best"
        series={[FLOW_SERIES]}
        domain={[60, 100]}
        ticks={[60, 80, 100]}
        yFormat={(v) => `${v}%`}
      />
    </div>
  );
}

export { AQI_THRESHOLD };
