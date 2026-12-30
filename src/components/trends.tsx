"use client";

// The two charts that left Home when it went "Today first" (owner, 4 Dec 2026: DESIGN.md #29).
// They now sit on My Breathing & Progress, for people who want the numbers: daily AQI beside the
// morning peak flow, and today's AQI hour by hour. Sample data; health information, not a diagnosis.
import { useState } from "react";
import Link from "next/link";
import { Panel, PanelTitle, PeriodSwitch, Legend, DeltaChip } from "@/components/dash";
import { AqiFlowCharts, TrendChart, AQI_SERIES, AQI_THRESHOLD, FLOW_SERIES } from "@/components/charts";
import { useL, useNum, useTx } from "@/lib/i18n";
import { outdoorForBestTime, staysIn } from "@/lib/outdoor";
import { useOutdoorPerson } from "@/lib/useOutdoor";
import aqiData from "@/data/aqi.json";
import daily from "@/data/daily.json";
import forecast from "@/data/forecast.json";

const TODAY = aqiData.today.planDay;

/** Daily AQI near the patient beside their morning peak flow (% of personal best), Day 1 to today. */
export function AirBreathingCard({ className }: { className?: string }) {
  const l = useL();
  const num = useNum();
  const tx = useTx();
  const [range, setRange] = useState<"7" | "all">("all");
  const soFar = daily.days.filter((d) => d.day <= TODAY);
  const shown = range === "7" ? soFar.slice(-7) : soFar;
  const chartData = shown.map((d) => ({ day: `Day ${d.day}`, aqi: d.aqi, flow: d.peakFlowPercent }));
  const lastFlow = [...soFar].reverse().find((d) => d.peakFlowPercent != null)?.peakFlowPercent ?? 0;
  const firstFlow = soFar.find((d) => d.peakFlowPercent != null)?.peakFlowPercent ?? 0;
  const change = Math.abs(lastFlow - firstFlow);
  return (
    <Panel className={className}>
      <PanelTitle
        sub={l("Local AQI beside your morning peak flow.", "এলাকার একিউআই, পাশে সকালের পিক ফ্লো।")}
        action={<PeriodSwitch label={l("Chart range", "চার্টের সময়")} value={range} onChange={setRange} options={[{ value: "7", label: l("7 days", "৭ দিন") }, { value: "all", label: l(`Day 1–${TODAY}`, `দিন ১–${num(TODAY)}`) }]} />}
      >
        {l("Air and your breathing", "বাতাস আর আপনার শ্বাস")}
      </PanelTitle>
      <div className="mb-4">
        <Legend
          items={[
            { label: tx("AQI"), color: AQI_SERIES.color, value: num(aqiData.today.aqi), note: <DeltaChip tone="muted">{l("today", "আজ")}</DeltaChip> },
            {
              label: tx("Peak flow"),
              color: FLOW_SERIES.color,
              value: num(`${lastFlow}%`),
              note: (
                <DeltaChip tone={lastFlow >= firstFlow ? "good" : "bad"}>
                  {lastFlow >= firstFlow ? "↑" : "↓"} {l(`${change} pts since Day 1`, `প্রথম দিন থেকে ${num(change)} পয়েন্ট`)}
                </DeltaChip>
              ),
            },
          ]}
        />
      </div>
      <AqiFlowCharts data={chartData} aqiHeight={210} flowHeight={130} />
    </Panel>
  );
}

/** Today's AQI hour by hour: the past 12 hours and the next 12 (sample forecast). */
export function HourlyTrendCard({ className }: { className?: string }) {
  const l = useL();
  const num = useNum();
  const tx = useTx();
  const best = forecast.bestTimes[0];
  const { decision } = outdoorForBestTime(useOutdoorPerson(), 0);
  return (
    <Panel className={className}>
      <PanelTitle
        sub={l("Past 12 hours and next 12 hours.", "গত ১২ ঘণ্টা আর সামনের ১২ ঘণ্টা।")}
        action={<Link href="/dashboard/forecast" className="text-xs font-medium text-primary">{l("7-day forecast", "৭ দিনের পূর্বাভাস")}</Link>}
      >
        {l("Today, hour by hour", "আজ, ঘণ্টা ধরে")}
      </PanelTitle>
      <TrendChart
        data={forecast.hourly.points}
        xKey="hour"
        height={210}
        series={[AQI_SERIES]}
        domain={[0, 200]}
        ticks={[0, 100, 200]}
        threshold={AQI_THRESHOLD}
        marker={{ index: forecast.hourly.nowIndex, label: "Now" }}
        forecastFrom={forecast.hourly.nowIndex}
        dots="none"
        xInterval={3}
      />
      {/* No go-out advice while a danger sign is showing */}
      {decision !== "cancel" && <p className={staysIn(decision) ? "mt-2 text-base" : "mt-2 text-xs text-muted-foreground"}>
        {staysIn(decision) ? l("If you must go out, the cleanest time is ", "বের হতেই হলে সবচেয়ে পরিষ্কার সময়: ") : l("Cleanest window today: ", "আজ বের হওয়ার সেরা সময়: ")}
        <b className="text-foreground">{tx(best.window)}</b> ({l("AQI", "একিউআই")} {num(best.aqi)}).
      </p>}
    </Panel>
  );
}
