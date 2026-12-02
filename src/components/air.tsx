"use client";

// Shared air widgets: used by the public Live air page and the user dashboard.
import { useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "motion/react";
import { MapPin, Clock, ChevronDown, ShieldCheck, Gauge, Wind, CheckCircle2 } from "lucide-react";
import { Area, AreaChart, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Card, CardTitle, Segmented, Pill } from "@/components/kit";
import { DangerMeter } from "@/components/DangerMeter";
import { computeEffectiveAqi, type ActivityId, type ProtectionId, type LevelId } from "@/lib/risk";
import { aqiCategory, aqiHex, LEVEL_STYLE } from "@/lib/levels";
import { useDemo } from "@/lib/demo-store";
import rules from "@/data/risk-rules.json";
import aqiData from "@/data/aqi.json";
import forecast from "@/data/forecast.json";

export type ProfileId = keyof Omit<typeof rules.demoProfiles, "_note">;
const PROFILE_IDS = Object.keys(rules.demoProfiles).filter((k) => k !== "_note") as ProfileId[];

const PROFILE_REASON: Record<ProfileId, string> = {
  healthyAdult: "no listed breathing condition",
  asthmaPatient: "asthma makes your airways more sensitive to PM2.5",
  child: "children breathe more air for their body size",
};

const ACTION_PLAN: Record<LevelId, string[]> = {
  safe: ["Enjoy outdoor plans as usual", "Open windows to let fresh air in"],
  low: ["Outdoor activity is fine for most people", "Take a break if you notice coughing"],
  moderate: ["Keep long outdoor exercise short", "Wear a mask on busy roads", "Best time out today: 1–3 PM"],
  high: ["Wear a fitted N95 outside", "Go out 1–3 PM, when the air is cleanest", "Choose a lower-traffic route", "Keep windows closed this morning"],
  severe: [
    "Stay indoors with windows closed if you can",
    "If you must go out, wear a fitted N95 and keep it short",
    "Move exercise indoors today",
    "If breathing gets hard, follow your action plan and contact your doctor",
  ],
  emergency: ["Stay indoors; run a purifier if you have one", "Avoid all outdoor effort", "If breathing is hard, follow the red-zone step and call 999"],
};

/** Meter state shared between the meter card and the action plan. */
export function useMeter(initial: ProfileId = "asthmaPatient") {
  const [profile, setProfile] = useState<ProfileId>(initial);
  const [activity, setActivity] = useState<ActivityId>("rest");
  const [protection, setProtection] = useState<ProtectionId>("none");
  const { state } = useDemo();
  const result = computeEffectiveAqi({
    aqi: aqiData.today.aqi,
    healthFactor: rules.demoProfiles[profile].healthFactor,
    activity,
    protection,
    overrides: state.admin.ruleOverrides,
  });
  return { profile, setProfile, activity, setActivity, protection, setProtection, result };
}

export type Meter = ReturnType<typeof useMeter>;

export function AqiCard({ className }: { className?: string }) {
  const today = aqiData.today;
  const cat = aqiCategory(today.aqi);
  return (
    <Card className={className}>
      <CardTitle icon={Wind}>Air near {today.area}</CardTitle>
      <div className="flex items-center gap-5">
        <div className="grid size-28 shrink-0 place-items-center rounded-3xl text-center" style={{ backgroundColor: `${aqiHex(today.aqi)}26`, color: aqiHex(today.aqi) }}>
          <div>
            <div className="text-4xl font-bold tabular-nums">{today.aqi}</div>
            <div className="text-xs font-semibold tracking-wide uppercase">AQI</div>
          </div>
        </div>
        <div className="flex min-w-0 flex-col gap-1.5 text-sm">
          <span className="text-base font-semibold">{cat.label}</span>
          <span className="text-muted-foreground">Main pollutant: <span className="font-medium text-foreground">{today.mainPollutant}</span></span>
          <span className="flex items-center gap-1.5 text-muted-foreground"><MapPin className="size-4 shrink-0" /> {today.station}</span>
          <span className="flex items-center gap-1.5 text-muted-foreground"><Clock className="size-4 shrink-0" /> Updated {today.updatedMinutesAgo} min ago</span>
        </div>
      </div>
      <div className="mt-5 grid grid-cols-5 gap-2">
        {today.pollutants.map((p) => (
          <div key={p.id} className="rounded-xl bg-muted p-2 text-center">
            <div className="text-xs text-muted-foreground">{p.label}</div>
            <div className="text-sm font-semibold tabular-nums">{p.value}</div>
            <div className="text-[10px] text-muted-foreground">{p.unit}</div>
          </div>
        ))}
      </div>
    </Card>
  );
}

export function MeterCard({ meter, className }: { meter: Meter; className?: string }) {
  const { profile, setProfile, activity, setActivity, protection, setProtection, result } = meter;
  const [whyOpen, setWhyOpen] = useState(false);
  const aqi = aqiData.today.aqi;

  return (
    <Card className={className}>
      <CardTitle icon={Gauge} action={<Pill tone="primary">Personal Danger Meter</Pill>}>How risky is it for you?</CardTitle>
      <div className="mb-4 flex flex-col gap-2">
        <span className="text-xs font-medium text-muted-foreground">Same AQI, different people:</span>
        <Segmented label="Profile" value={profile} onChange={setProfile} options={PROFILE_IDS.map((id) => ({ value: id, label: rules.demoProfiles[id].label }))} />
      </div>
      <div className="grid items-center gap-5 sm:grid-cols-2">
        <DangerMeter value={result.effectiveAqi} level={result.level} />
        <div className="flex flex-col gap-4">
          <p className="text-sm">
            <span className="font-semibold">{result.level.label} for you</span> because {PROFILE_REASON[profile]}
            {activity !== "rest" && `, and ${rules.activity[activity].label.toLowerCase()} means more breaths per minute`}
            {protection !== "none" && `, while ${rules.protection[protection].label.toLowerCase()} lowers what you breathe in`}.
          </p>
          <div className="flex flex-col gap-2">
            <span className="text-xs font-medium text-muted-foreground">What are you doing?</span>
            <Segmented label="Activity" value={activity} onChange={setActivity} options={(Object.keys(rules.activity) as ActivityId[]).map((id) => ({ value: id, label: rules.activity[id].label }))} />
          </div>
          <div className="flex flex-col gap-2">
            <span className="text-xs font-medium text-muted-foreground">Protection</span>
            <Segmented label="Protection" value={protection} onChange={setProtection} options={(Object.keys(rules.protection) as ProtectionId[]).map((id) => ({ value: id, label: rules.protection[id].label }))} />
          </div>
        </div>
      </div>

      <button type="button" onClick={() => setWhyOpen((o) => !o)} aria-expanded={whyOpen} className="mt-5 flex w-full items-center justify-between rounded-xl bg-muted px-4 py-3 text-sm font-medium">
        Why this level?
        <ChevronDown className={`size-4 transition-transform ${whyOpen ? "rotate-180" : ""}`} />
      </button>
      <AnimatePresence initial={false}>
        {whyOpen && (
          <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden">
            <div className="mt-3 flex flex-col gap-2 rounded-xl border p-4 text-sm">
              <div className="flex justify-between"><span>Local AQI</span><span className="tabular-nums">{aqi}</span></div>
              {result.steps.map((s) => (
                <div key={s.label} className="flex justify-between text-muted-foreground">
                  <span>× {s.label}</span>
                  <span className="tabular-nums">{s.factor.toFixed(2)}</span>
                </div>
              ))}
              <div className="flex justify-between border-t pt-2 font-semibold">
                <span>Effective AQI for you</span>
                <span className="tabular-nums">{result.effectiveAqi} → {result.level.label}</span>
              </div>
              <p className="text-xs text-muted-foreground">
                {aqi} × {result.steps.map((s) => s.factor.toFixed(2)).join(" × ")} = {result.effectiveAqi}. Levels: 0–50 Safe · 51–100 Low · 101–150 Moderate · 151–200 High ·
                201–300 Severe · 301+ Emergency. Today&apos;s symptom factor is 1.00.
              </p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </Card>
  );
}

export function ActionPlanCard({ meter, className }: { meter: Meter; className?: string }) {
  const { result, profile } = meter;
  const plan = [...ACTION_PLAN[result.level.id]];
  if (profile === "asthmaPatient") plan.splice(Math.min(2, plan.length), 0, "Check that your prescribed inhaler is in your bag");
  if (profile === "child" && ["moderate", "high", "severe"].includes(result.level.id)) plan.splice(1, 0, "Keep school outdoor play short today");
  return (
    <Card className={className}>
      <CardTitle icon={ShieldCheck} action={<span className={`size-3 rounded-full ${LEVEL_STYLE[result.level.id].bg}`} />}>Action plan for today</CardTitle>
      <ul className="flex flex-col gap-3">
        {plan.slice(0, 4).map((item) => (
          <motion.li key={item} layout className="flex items-start gap-3 text-sm">
            <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-primary" />
            {item}
          </motion.li>
        ))}
      </ul>
      <p className="mt-4 text-xs text-muted-foreground">Health information, not a diagnosis. A doctor&apos;s action plan comes first.</p>
    </Card>
  );
}

export function HourlyCard({ forecastHref, className }: { forecastHref: string; className?: string }) {
  return (
    <Card className={className}>
      <CardTitle icon={Clock} action={<Link href={forecastHref} className="text-sm font-medium text-primary">7-day forecast</Link>}>
        Past 12 hours and next 12 hours
      </CardTitle>
      <div className="h-48">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={forecast.hourly.points} margin={{ left: -20, right: 8, top: 8 }}>
            <defs>
              <linearGradient id="aqiFill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="var(--primary)" stopOpacity={0.35} />
                <stop offset="100%" stopColor="var(--primary)" stopOpacity={0} />
              </linearGradient>
            </defs>
            <XAxis dataKey="hour" tick={{ fontSize: 11 }} interval={3} stroke="var(--muted-foreground)" />
            <YAxis domain={[100, 180]} tick={{ fontSize: 11 }} stroke="var(--muted-foreground)" />
            <Tooltip contentStyle={{ borderRadius: 12, border: "none", background: "var(--popover)", color: "var(--popover-foreground)" }} />
            <ReferenceLine x={forecast.hourly.points[forecast.hourly.nowIndex].hour} stroke="var(--foreground)" strokeDasharray="4 4" label={{ value: "Now", fontSize: 11, fill: "var(--foreground)", position: "top" }} />
            <Area type="monotone" dataKey="aqi" name="AQI" stroke="var(--primary)" strokeWidth={2.5} fill="url(#aqiFill)" />
          </AreaChart>
        </ResponsiveContainer>
      </div>
      <p className="mt-2 text-sm text-muted-foreground">Cleanest window today: <b className="text-foreground">1 PM – 3 PM</b> (AQI 116–124).</p>
    </Card>
  );
}
