"use client";

// Homepage #forecast: the seven-day cards (shared with the dashboard's Forecast page) under a
// section heading that sums up the week.
import { Section, SectionHeading } from "@/components/site";
import { ForecastCards, useForecastSummary } from "@/components/ForecastCards";
import { useL } from "@/lib/i18n";

export function WeekForecast() {
  const l = useL();
  const summary = useForecastSummary();
  return (
    <Section id="forecast" flush>
      <SectionHeading eyebrow={l("Forecast", "পূর্বাভাস")} sample title={l("The week ahead", "এ সপ্তাহের বাতাস")} sub={summary} />
      <ForecastCards />
    </Section>
  );
}
