"use client";

// Dashboard › Forecast. The seven-day cards are the homepage's own (owner, 3 Dec 2026: "use it
// in the dashboard too"); below them, the 30-day risk calendar and the best times to go out.
import { CalendarRange, Sun } from "lucide-react";
import { Card, CardTitle, PageHeader, Pill, Stagger, StaggerItem } from "@/components/kit";
import { ForecastCards } from "@/components/ForecastCards";
import { LEVEL_STYLE } from "@/lib/levels";
import { useDates, useI18n, useL, useNum, useTx } from "@/lib/i18n";
import { useDemo } from "@/lib/demo-store";
import { localAir } from "@/lib/localAir";
import { outdoorForBestTime, outdoorToday, staysIn } from "@/lib/outdoor";
import { useOutdoorPerson } from "@/lib/useOutdoor";
import { placeName } from "@/lib/locations";
import { cn } from "@/lib/utils";
import forecast from "@/data/forecast.json";

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
/** How sure the sample forecast is, by distance: the first week, the next ten days, then later. */
const CONFIDENCE = {
  High: { en: "High", bn: "বেশি" },
  Medium: { en: "Medium", bn: "মাঝারি" },
  Low: { en: "Low", bn: "কম" },
} as const;

function confidence(i: number): keyof typeof CONFIDENCE {
  const c = forecast.calendar.confidence;
  return i < c.highUntilDay ? "High" : i < c.mediumUntilDay ? "Medium" : "Low";
}

export default function ForecastPage() {
  const l = useL();
  const n = useNum();
  const tx = useTx();
  const dates = useDates();
  const { state } = useDemo();
  const { lang } = useI18n();
  // The person's own area: any district or city area (owner, 4 Dec 2026)
  const area = placeName(localAir(state.health.homeArea).area, lang);
  const [y, m, d] = forecast.calendar.startDate.split("-").map(Number);
  const days = forecast.calendar.chances.map((chance, i) => {
    const date = new Date(y, m - 1, d + i);
    return { chance, date, conf: CONFIDENCE[confidence(i)], i };
  });
  const lead = days[0].date.getDay();
  const person = useOutdoorPerson();
  // No go-out advice while a danger sign is showing
  const urgent = outdoorToday(person).decision === "cancel";

  return (
    <>
      <PageHeader
        title={l("Forecast", "পূর্বাভাস")}
        subtitle={l(`The week ahead for ${area}, and the next 30 days.`, `${area}: এ সপ্তাহ, আর সামনের ৩০ দিন।`)}
      />
      {/* grid-cols-1 = minmax(0, 1fr): keeps the swipeable row from widening the page on phones */}
      <Stagger className="grid grid-cols-1 gap-5">
        <StaggerItem>
          <ForecastCards />
        </StaggerItem>

        <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
          <StaggerItem className="lg:col-span-2">
            <Card>
              <CardTitle
                icon={CalendarRange}
                action={<span className="text-xs text-muted-foreground">{l("Dec 2026 – Jan 2027", "ডিসেম্বর ২০২৬ – জানুয়ারি ২০২৭")}</span>}
              >
                {l("30-day Risk Calendar", "৩০ দিনের ঝুঁকির ক্যালেন্ডার")}
              </CardTitle>
              <div className="grid grid-cols-7 gap-1.5 text-center">
                {WEEKDAYS.map((w) => (
                  <div key={w} className="pb-1 text-xs font-medium text-muted-foreground">{dates.day(w)}</div>
                ))}
                {Array.from({ length: lead }, (_, i) => <div key={`pad-${i}`} />)}
                {days.map(({ chance, date, conf, i }) => (
                  <div
                    key={i}
                    title={l(
                      `${chance}% chance of an Unhealthy day · ${conf.en} confidence`,
                      `অস্বাস্থ্যকর দিনের সম্ভাবনা ${n(chance)}% · নিশ্চয়তা ${conf.bn}`,
                    )}
                    className={cn("relative flex aspect-square flex-col items-center justify-center rounded-xl text-xs", i === 0 && "ring-2 ring-primary")}
                    style={{ backgroundColor: `color-mix(in oklch, ${LEVEL_STYLE.high.hex} ${Math.round(chance * 0.75)}%, var(--muted))` }}
                  >
                    <span className="font-semibold">{date.getDate() === 1 ? dates.date(`1 ${MONTHS[date.getMonth()]}`) : n(date.getDate())}</span>
                    <span className="tabular-nums">{n(chance)}%</span>
                  </div>
                ))}
              </div>
              <div className="mt-4 flex flex-wrap items-center gap-4 text-xs text-muted-foreground">
                <span className="flex items-center gap-2">
                  {l("Chance of an Unhealthy day (AQI over 150):", "অস্বাস্থ্যকর দিনের সম্ভাবনা (একিউআই ১৫০-এর বেশি):")}
                  <span className="h-2.5 w-24 rounded-full" style={{ background: `linear-gradient(90deg, var(--muted), color-mix(in oklch, ${LEVEL_STYLE.high.hex} 75%, var(--muted)))` }} />
                </span>
                <span>
                  {l(
                    "Confidence: High (first week) · Medium · Low (further ahead)",
                    "নিশ্চয়তা: প্রথম সপ্তাহে বেশি · তারপর মাঝারি · আরও পরে কম",
                  )}
                </span>
              </div>
            </Card>
          </StaggerItem>

          {!urgent && <StaggerItem>
            <Card className="h-full">
              <CardTitle icon={Sun}>{l("Cleanest time each day", "প্রতিদিনের সবচেয়ে পরিষ্কার সময়")}</CardTitle>
              <ul className="flex flex-col gap-3">
                {forecast.bestTimes.map((b, i) => {
                  const indoors = staysIn(outdoorForBestTime(person, i).decision);
                  return (
                  <li key={b.day} className="rounded-2xl bg-muted p-4">
                    <div className="flex items-center justify-between">
                      <span className="text-sm text-muted-foreground">{tx(b.day)}</span>
                      <Pill tone="primary">{l(`AQI ${b.aqi}`, `একিউআই ${n(b.aqi)}`)}</Pill>
                    </div>
                    <p className="mt-1 text-base">{indoors ? l("If you must go out, the cleanest time is", "বের হতেই হলে সবচেয়ে পরিষ্কার সময়") : l("Best time to go out", "বের হওয়ার ভালো সময়")}</p>
                    <div className="text-lg font-semibold">{tx(b.window)}</div>
                    {/* The notes suggest errands and trips, so they are left out when staying in is better */}
                    {!indoors && <p className="text-xs text-muted-foreground">{tx(b.note)}</p>}
                  </li>
                  );
                })}
              </ul>
            </Card>
          </StaggerItem>}
        </div>
      </Stagger>
    </>
  );
}
