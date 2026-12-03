"use client";

// Looping strip of sample station readings, in the place of bevel.health's "Works with" logo strip.
import { SampleDataBadge } from "@/components/SampleDataBadge";
import { aqiCategory, aqiHex, AQI_BN } from "@/lib/levels";
import { useL, useNum, useTx } from "@/lib/i18n";
import mapData from "@/data/map.json";

function Row({ hidden }: { hidden?: boolean }) {
  const l = useL();
  const n = useNum();
  const tx = useTx();
  return (
    <ul className="flex shrink-0 gap-4 pr-4" aria-hidden={hidden || undefined}>
      {mapData.stations.map((s) => (
        <li key={s.name} className="flex items-center gap-3 rounded-[1rem] bg-card px-4 py-3 shadow-card">
          <span className="size-2.5 rounded-full" style={{ backgroundColor: aqiHex(s.aqi) }} />
          <span className="font-medium">{tx(s.area)}</span>
          <span className="text-lg font-semibold tracking-tight tabular-nums">{n(s.aqi)}</span>
          <span className="text-xs text-muted-foreground">{l(aqiCategory(s.aqi).label, AQI_BN[aqiCategory(s.aqi).level])}</span>
        </li>
      ))}
    </ul>
  );
}

export function ReadingsMarquee() {
  const l = useL();
  return (
    <section aria-label={l("Sample readings across Dhaka", "ঢাকার বিভিন্ন এলাকার নমুনা রিডিং")} className="section-pad">
      <div className="container-wide mb-6 flex flex-wrap items-center justify-center gap-3">
        <span className="eyebrow text-muted-foreground">{l("Readings across Dhaka", "ঢাকাজুড়ে বাতাসের মান")}</span>
        <SampleDataBadge />
      </div>
      <div className="marquee">
        <div className="marquee-track">
          <Row />
          <Row hidden />
        </div>
      </div>
    </section>
  );
}
