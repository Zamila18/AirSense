"use client";

import { useState } from "react";
import { LineChart as LineIcon, Lightbulb } from "lucide-react";
import { TrendChart, BarTrend, AQI_SERIES, AQI_THRESHOLD } from "@/components/charts";
import { Card, CardTitle, PageHeader, Notice, Stagger, StaggerItem } from "@/components/kit";
import { CheckInBody, UrgentCard } from "@/components/health";
import { useDemo } from "@/lib/demo-store";
import { localAir } from "@/lib/localAir";
import { evaluateMeter } from "@/lib/meter";
import misc from "@/data/misc.json";

const SYMPTOMS = { key: "symptoms", label: "Symptoms noted", color: "var(--chart-4)" };

export default function DiaryPage() {
  const { state } = useDemo();
  // The same air, profile, check-in and rules as Home, so both pages show the same level
  const meter = evaluateMeter({ aqi: localAir(state.health.homeArea).aqi, profile: state.health, checkIn: state.todayCheckIn, overrides: state.admin.ruleOverrides });
  const [hover, setHover] = useState<number | null>(null); // shared by the two charts

  return (
    <>
      <PageHeader title="Check-in & diary" subtitle="How is your breathing today?" />
      <Stagger className="grid gap-5 lg:grid-cols-2">
        <StaggerItem className="flex flex-col gap-5">
          {meter.urgent && <UrgentCard meter={meter} />}
          <Card>
            <CheckInBody meter={meter} diaryLink={false} />
          </Card>
        </StaggerItem>

        <StaggerItem>
          <Card className="h-full">
            <CardTitle icon={LineIcon}>This week: symptoms and AQI</CardTitle>
            <div className="flex flex-col gap-4">
              <TrendChart
                syncId="diary"
                data={misc.diaryWeek}
                xKey="day"
                height={150}
                hideX
                band
                caption="Local AQI"
                series={[AQI_SERIES]}
                tipSeries={[SYMPTOMS]}
                domain={[0, 200]}
                ticks={[0, 100, 200]}
                threshold={AQI_THRESHOLD}
                onActive={setHover}
              />
              <BarTrend
                syncId="diary"
                data={misc.diaryWeek}
                xKey="day"
                height={130}
                silent
                caption="Symptoms noted"
                series={SYMPTOMS}
                domain={[0, 4]}
                ticks={[0, 2, 4]}
                xTickFormat={(v) => v.split(" ")[0]}
                active={hover}
                onActive={setHover}
              />
            </div>
            <Notice icon={Lightbulb} className="mt-3">
              Insight: you noted symptoms on 4 of the 5 days when AQI was 138 or higher, and on none of the cleaner days (AQI 118–128). Share this with your doctor.
            </Notice>
          </Card>
        </StaggerItem>
      </Stagger>
    </>
  );
}
