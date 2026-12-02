"use client";

import { CloudSun, CalendarRange, Sun, Info } from "lucide-react";
import { Card, CardTitle, PageHeader, Pill, Stagger, StaggerItem } from "@/components/kit";
import { aqiCategory, aqiHex } from "@/lib/levels";
import { cn } from "@/lib/utils";
import forecast from "@/data/forecast.json";

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

function confidence(i: number) {
  const c = forecast.calendar.confidence;
  return i < c.highUntilDay ? "High" : i < c.mediumUntilDay ? "Medium" : "Low";
}

export default function ForecastPage() {
  const [y, m, d] = forecast.calendar.startDate.split("-").map(Number);
  const days = forecast.calendar.chances.map((chance, i) => {
    const date = new Date(y, m - 1, d + i);
    return { chance, date, conf: confidence(i), i };
  });
  const lead = days[0].date.getDay();

  return (
    <>
      <PageHeader title="Forecast" subtitle="The week ahead for Mohammadpur, and the chance of an unhealthy day over the next 30 days." />
      <Stagger className="grid gap-5">
        <StaggerItem>
          <Card>
            <CardTitle icon={CloudSun}>Next 7 days · likely AQI range</CardTitle>
            <div className="-mx-1 flex snap-x gap-3 overflow-x-auto px-1 pb-2">
              {forecast.week.map((w) => {
                const mid = Math.round((w.low + w.high) / 2);
                return (
                  <div key={w.date} className="flex min-w-44 flex-1 snap-start flex-col gap-2 rounded-2xl border p-4">
                    <div className="flex items-baseline justify-between">
                      <span className="font-semibold">{w.day}</span>
                      <span className="text-xs text-muted-foreground">{w.date}</span>
                    </div>
                    <div className="text-2xl font-semibold tabular-nums" style={{ color: aqiHex(mid) }}>
                      {w.low}–{w.high}
                    </div>
                    <div className="h-2 rounded-full" style={{ background: `linear-gradient(90deg, ${aqiHex(w.low)}, ${aqiHex(w.high)})` }} />
                    <span className="text-xs font-medium">{aqiCategory(mid).label}</span>
                    <p className="text-xs text-muted-foreground"><b className="text-foreground">Why?</b> {w.why}</p>
                  </div>
                );
              })}
            </div>
          </Card>
        </StaggerItem>

        <div className="grid gap-5 lg:grid-cols-3">
          <StaggerItem className="lg:col-span-2">
            <Card>
              <CardTitle icon={CalendarRange} action={<span className="text-xs text-muted-foreground">Dec 2026 – Jan 2027</span>}>
                30-day Risk Calendar
              </CardTitle>
              <div className="grid grid-cols-7 gap-1.5 text-center">
                {WEEKDAYS.map((w) => (
                  <div key={w} className="pb-1 text-xs font-medium text-muted-foreground">{w}</div>
                ))}
                {Array.from({ length: lead }, (_, i) => <div key={`pad-${i}`} />)}
                {days.map(({ chance, date, conf, i }) => (
                  <div
                    key={i}
                    title={`${chance}% chance of an Unhealthy day · ${conf} confidence`}
                    className={cn("relative flex aspect-square flex-col items-center justify-center rounded-xl text-xs", i === 0 && "ring-2 ring-primary")}
                    style={{ backgroundColor: `color-mix(in oklch, #ff0000 ${Math.round(chance * 0.55)}%, var(--muted))` }}
                  >
                    <span className="font-semibold">{date.getDate() === 1 ? `${MONTHS[date.getMonth()]} 1` : date.getDate()}</span>
                    <span className="tabular-nums">{chance}%</span>
                    <span className="hidden text-[9px] text-muted-foreground sm:block">{conf}</span>
                  </div>
                ))}
              </div>
              <div className="mt-4 flex flex-wrap items-center gap-4 text-xs text-muted-foreground">
                <span className="flex items-center gap-2">
                  Chance of an Unhealthy day (AQI over 150):
                  <span className="h-2.5 w-24 rounded-full" style={{ background: "linear-gradient(90deg, var(--muted), color-mix(in oklch, #ff0000 55%, var(--muted)))" }} />
                </span>
                <span>Confidence: High (first week) · Medium · Low (further ahead)</span>
              </div>
            </Card>
          </StaggerItem>

          <StaggerItem>
            <Card className="h-full">
              <CardTitle icon={Sun}>Best time to go out</CardTitle>
              <ul className="flex flex-col gap-3">
                {forecast.bestTimes.map((b) => (
                  <li key={b.day} className="rounded-2xl bg-muted p-4">
                    <div className="flex items-center justify-between">
                      <span className="text-sm text-muted-foreground">{b.day}</span>
                      <Pill tone="primary">AQI {b.aqi}</Pill>
                    </div>
                    <div className="mt-1 text-lg font-semibold">{b.window}</div>
                    <p className="text-xs text-muted-foreground">{b.note}</p>
                  </li>
                ))}
              </ul>
              <p className="mt-4 flex items-start gap-2 text-xs text-muted-foreground"><Info className="mt-0.5 size-3.5 shrink-0" /> Sample forecast. Real forecasts come with uncertainty, shown as a range.</p>
            </Card>
          </StaggerItem>
        </div>
      </Stagger>
    </>
  );
}
