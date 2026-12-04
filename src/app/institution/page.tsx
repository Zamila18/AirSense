"use client";

// Institution dashboard: today's outdoor activities checked against the air, heat and weather
// forecast (super prompt section 3). The engine suggests; a teacher, supervisor or admin confirms,
// and only then does a message go to parents or workers (shown as a simulation).
import { useState } from "react";
import Link from "next/link";
import { CalendarClock, Wind, Thermometer, Send, Bell, Play, Info, TriangleAlert, Undo2 } from "lucide-react";
import { PageHeader, Pill, Btn, Notice, Stagger, StaggerItem, Field, inputClass, Segmented } from "@/components/kit";
import { Panel, PanelTitle, StatCard, useToast } from "@/components/dash";
import { InstitutionBar, DecisionPill, AqiChip, Denied, ReasonList, useInstView, tx, TODAY, NOW_TIME, DECISION_ICON, INSTITUTION_ROLES } from "@/components/org";
import { useDemo } from "@/lib/demo-store";
import { useL, useNum } from "@/lib/i18n";
import { DECISIONS, DECISION_LABEL, heatBandName, type Decision } from "@/lib/activityDecision";
import { ACTIVITY_TYPES, dateLabel, evaluateActivity, messageFor, slotLabel, timeRange, type Evaluated } from "@/lib/institutions";
import { can } from "@/lib/permissions";
import rules from "@/data/org-activity-rules.json";
import sites from "@/data/forecast-sites.json";
import { cn } from "@/lib/utils";

const rank = (d: Decision) => DECISIONS.indexOf(d);

export default function InstitutionPage() {
  const { state, update } = useDemo();
  const l = useL();
  const num = useNum();
  const toast = useToast();
  const v = useInstView();
  const { inst } = v;
  const c = state.community;
  const school = inst.kind === "school";

  // Admin and health focal see every group; a teacher or supervisor only their own (section 2.4)
  const visible = inst.activities.filter((a) => can(v.role, "seeGroupSchedule", v.actor, { orgId: inst.id, groupId: a.group }));
  const evaluated = visible.map((a) => evaluateActivity(inst, a, c.shares));
  const today = evaluated.filter((e) => e.activity.date === TODAY);
  const later = evaluated.filter((e) => e.activity.date > TODAY);
  // "Go ahead" needs no confirmation and sends nothing; only a change waits for a person (section 2.3)
  const needs = evaluated.filter((e) => !c.decisions[e.activity.id] && e.result.decision !== "continue");
  const [selected, setSelected] = useState<string | null>(null);
  const current = evaluated.find((e) => e.activity.id === selected) ?? evaluated.find((e) => e.result.decision !== "continue") ?? evaluated[0];

  const site = (sites.sites[inst.site as keyof typeof sites.sites].days as Record<string, { aqi: number[]; temp: number[] }>)[TODAY];
  const hourIdx = sites.hours.indexOf(Number(NOW_TIME.slice(0, 2)));
  const aqiNow = site?.aqi[hourIdx] ?? 0;
  const peak = site ? Math.max(...site.aqi.slice(0, 8)) : 0;
  const maxTemp = site ? Math.max(...site.temp) : 0;
  const heat = heatBandName(maxTemp);
  const sent = Object.entries(c.decisions).filter(([id, d]) => d.final !== "continue" && inst.activities.some((a) => a.id === id)).length;
  const unwellOpen = c.wellbeing.filter((w) => w.kind === "self" && inst.members.some((m) => m.id === w.subject)).length + (inst.id === "dg" ? 1 : 0);

  const runCheck = () => {
    update((s) => ({ ...s, community: { ...s.community, morningCheck: true } }));
    toast(l("Morning check done", "সকালের যাচাই শেষ"), l(`${needs.length} activities need a decision`, `${num(needs.length)}টি কার্যক্রমে সিদ্ধান্ত দরকার`));
  };

  return (
    <>
      <PageHeader
        eyebrow={l("Thursday 3 December", "বৃহস্পতিবার, ৩ ডিসেম্বর")}
        title={tx(l, inst.name)}
        subtitle={l("Outdoor activities checked against the air, heat and weather forecast.", "বাইরের কার্যক্রম বাতাস, গরম আর আবহাওয়ার পূর্বাভাসের সাথে মিলিয়ে দেখা হচ্ছে।")}
      >
        <Pill tone="outline">{l("Demo · fictional", "ডেমো · কাল্পনিক")}</Pill>
      </PageHeader>
      <InstitutionBar />

      {v.viewAs === "member" ? (
        <Panel className="flex flex-col gap-3">
          <Denied action="decideActivity" among={INSTITUTION_ROLES} />
          <p className="text-sm text-muted-foreground">{l("Your own activities and notices are on My day.", "আপনার নিজের কার্যক্রম আর নোটিশ আছে 'আমার দিন'-এ।")}</p>
          <Link href="/institution/me" className="self-start text-sm font-medium underline underline-offset-4">{l("Open My day", "আমার দিন খুলুন")}</Link>
        </Panel>
      ) : (
        <Stagger className="grid gap-4 lg:grid-cols-12">
          <StaggerItem className="col-span-full grid grid-cols-2 gap-4 lg:grid-cols-4">
            <StatCard label={l(`Air at the ${school ? "campus" : "site"} now`, "এখন বাতাস")} icon={Wind} value={aqiNow} foot={l(`Morning peak ${peak} · ${tx(l, inst.area)}`, `সকালের সর্বোচ্চ ${num(peak)} · ${tx(l, inst.area)}`)} />
            <StatCard label={l("Heat today", "আজকের গরম")} icon={Thermometer} value={maxTemp} suffix=" °C" foot={tx(l, heat)} />
            <StatCard label={l("Need a decision", "সিদ্ধান্ত দরকার")} icon={CalendarClock} value={needs.length} foot={l(`of ${evaluated.length} activities you can see`, `দেখা যাচ্ছে এমন ${num(evaluated.length)}টির মধ্যে`)} footTone={needs.length ? "warn" : "good"} />
            <StatCard label={l("Notices sent", "নোটিশ পাঠানো")} icon={Send} value={sent} foot={l(`${unwellOpen} open "I feel unwell" alert${unwellOpen === 1 ? "" : "s"}`, `${num(unwellOpen)}টি 'খারাপ লাগছে' বার্তা খোলা`)} footTone={unwellOpen ? "warn" : "muted"} />
          </StaggerItem>

          <StaggerItem className="col-span-full">
            <Panel className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
              <div className="flex items-start gap-3">
                <Bell className="mt-0.5 size-4.5 shrink-0" />
                <div className="text-sm">
                  {c.morningCheck ? (
                    <><b>{l(`${needs.length} activit${needs.length === 1 ? "y needs" : "ies need"} a decision.`, `${num(needs.length)}টি কার্যক্রমে সিদ্ধান্ত দরকার।`)}</b> {l("The suggestion is pre-selected; nothing is sent until someone confirms.", "প্রস্তাবটি আগে থেকে বাছাই করা আছে; কেউ নিশ্চিত না করা পর্যন্ত কিছু পাঠানো হয় না।")}</>
                  ) : (
                    <>{l("The morning check runs at 6:30 AM every school or work day. In the demo, run it now.", "প্রতিটি কাজের দিনে সকাল ৬:৩০-এ সকালের যাচাই চলে। ডেমোতে এখনই চালান।")}</>
                  )}
                  <div className="mt-1 text-xs text-muted-foreground">{l(`If nobody decides by 30 minutes before the start, the admin gets a reminder. Rules ${rules.version}, illustrative, not yet approved by a medical advisor.`, `শুরুর ৩০ মিনিট আগেও সিদ্ধান্ত না হলে প্রশাসককে মনে করানো হয়। নিয়ম ${rules.version}, উদাহরণমাত্র, এখনো চিকিৎসা উপদেষ্টার অনুমোদন পায়নি।`)}</div>
                </div>
              </div>
              {!c.morningCheck && <Btn className="glaze shrink-0" onClick={runCheck}><Play /> {l("Run morning check", "সকালের যাচাই চালান")}</Btn>}
            </Panel>
          </StaggerItem>

          <StaggerItem className="flex flex-col gap-4 lg:col-span-5">
            <Panel>
              <PanelTitle sub={l("Tap one to see why and decide", "কেন আর কী সিদ্ধান্ত, দেখতে একটিতে চাপুন")}>{l("Today", "আজ")}</PanelTitle>
              <ActivityList items={today} selected={current?.activity.id} onSelect={setSelected} />
            </Panel>
            {later.length > 0 && (
              <Panel>
                <PanelTitle sub={l("Coming days", "সামনের দিনগুলো")}>{l("Later this week", "এই সপ্তাহে পরে")}</PanelTitle>
                <ActivityList items={later} selected={current?.activity.id} onSelect={setSelected} showDate />
              </Panel>
            )}
          </StaggerItem>

          <StaggerItem className="lg:col-span-7">{current && <DecisionPanel key={current.activity.id} e={current} />}</StaggerItem>
        </Stagger>
      )}
    </>
  );
}

function ActivityList({ items, selected, onSelect, showDate }: { items: Evaluated[]; selected?: string; onSelect: (id: string) => void; showDate?: boolean }) {
  const { state } = useDemo();
  const l = useL();
  if (!items.length) return <p className="text-sm text-muted-foreground">{l("No outdoor activities for your groups.", "আপনার দলের কোনো বাইরের কার্যক্রম নেই।")}</p>;
  return (
    <ul className="flex flex-col gap-2">
      {items.map((e) => {
        const done = state.community.decisions[e.activity.id];
        const t = timeRange(e.activity.start, e.activity.end);
        return (
          <li key={e.activity.id}>
            <button
              type="button"
              onClick={() => onSelect(e.activity.id)}
              aria-pressed={selected === e.activity.id}
              className={cn("flex w-full flex-col gap-2 rounded-2xl bg-muted/60 p-3 text-left ring-1 ring-inset ring-foreground/[0.07] transition-colors hover:bg-muted", selected === e.activity.id && "bg-card shadow-card ring-2 ring-foreground")}
            >
              <span className="flex items-start justify-between gap-2">
                <span className="text-sm font-medium">{tx(l, ACTIVITY_TYPES[e.activity.type])} · {tx(l, e.group.name)}</span>
                <DecisionPill decision={done?.final ?? e.result.decision} />
              </span>
              <span className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                <span>{showDate ? `${tx(l, dateLabel(e.activity.date, true))}, ` : ""}{tx(l, t)}</span>
                <AqiChip aqi={e.forecast.aqi} />
                <span>{done ? l("Confirmed", "নিশ্চিত") : e.result.decision === "continue" ? l("No change needed", "কোনো বদল লাগবে না") : l("Needs a decision", "সিদ্ধান্ত দরকার")}</span>
              </span>
            </button>
          </li>
        );
      })}
    </ul>
  );
}

function DecisionPanel({ e }: { e: Evaluated }) {
  const { state, update } = useDemo();
  const l = useL();
  const num = useNum();
  const toast = useToast();
  const v = useInstView();
  const { inst } = v;
  const suggested = e.result.decision;
  const confirmed = state.community.decisions[e.activity.id];
  const [choice, setChoice] = useState<Decision>(suggested);
  const [slot, setSlot] = useState(0);
  const [reason, setReason] = useState("");
  const [msgLang, setMsgLang] = useState<"en" | "bn">("en");
  const school = inst.kind === "school";
  const target = { orgId: inst.id, groupId: e.activity.group };
  const mayDecide = can(v.role, "decideActivity", v.actor, target);
  const maySend = can(v.role, school ? "sendParentNotice" : "sendWorkerNotice", v.actor, target);
  const override = choice !== suggested;
  const lessProtective = rank(choice) < rank(suggested);
  const needsAdmin = lessProtective && v.role !== "inst_admin";
  const chosenSlot = choice === "reschedule" ? (e.slots[slot] ?? null) : null;
  const lead = inst.staff.find((s) => s.id === e.group.lead) ?? inst.staff[0];
  const message = messageFor(inst, e, confirmed?.final ?? choice, confirmed?.slot != null ? e.slots[confirmed.slot] : chosenSlot, TODAY, lead.name);
  const Icon = DECISION_ICON[suggested];

  const confirm = () => {
    update((s) => ({
      ...s,
      community: {
        ...s.community,
        decisions: { ...s.community.decisions, [e.activity.id]: { final: choice, suggested, reason: override ? reason.trim() : undefined, slot: chosenSlot ? slot : undefined, by: tx(l, v.who), at: NOW_TIME } },
      },
    }));
    toast(
      l("Decision confirmed", "সিদ্ধান্ত নিশ্চিত"),
      choice === "continue" ? l("Nothing to send: it goes ahead", "পাঠানোর কিছু নেই: যথারীতি চলবে") : l(`Sent (simulation) to ${e.group.size} ${school ? "parents" : "workers"}`, `${num(e.group.size)} জন ${school ? "অভিভাবককে" : "কর্মীকে"} পাঠানো হয়েছে (সিমুলেশন)`),
    );
  };
  const undo = () =>
    update((s) => {
      const rest = { ...s.community.decisions };
      delete rest[e.activity.id];
      return { ...s, community: { ...s.community, decisions: rest } };
    });

  return (
    <Panel className="flex flex-col gap-5">
      <PanelTitle
        className="mb-0"
        sub={<>{tx(l, dateLabel(e.activity.date))} · {tx(l, timeRange(e.activity.start, e.activity.end))} · {tx(l, inst.area)}</>}
        action={<AqiChip aqi={e.forecast.aqi} />}
      >
        {tx(l, ACTIVITY_TYPES[e.activity.type])} · {tx(l, e.group.name)}
      </PanelTitle>

      <div className="flex flex-col gap-3 rounded-2xl bg-muted/60 p-4 ring-1 ring-inset ring-foreground/[0.07]">
        <span className="text-xs font-medium text-muted-foreground">{l("Suggested", "প্রস্তাব")}</span>
        <span className="flex items-center gap-2 text-lg font-medium"><Icon className="size-5" /> {tx(l, DECISION_LABEL[suggested])}</span>
        {e.result.cancelToday && <span className="text-sm">{l("Cancel today, new date proposed.", "আজ বাতিল, নতুন তারিখ প্রস্তাব করা হলো।")}</span>}
        <div className="flex flex-wrap gap-2 text-xs">
          <Pill><Wind className="size-3.5" /> {l("Air", "বাতাস")}: {tx(l, DECISION_LABEL[e.result.sub.aqi])}</Pill>
          <Pill><Thermometer className="size-3.5" /> {l("Heat", "গরম")}: {tx(l, DECISION_LABEL[e.result.sub.heat])}</Pill>
          <Pill>{l("Weather", "আবহাওয়া")}: {tx(l, DECISION_LABEL[e.result.sub.weather])}</Pill>
        </div>
      </div>

      <div>
        <h3 className="mb-2 text-sm font-medium">{l("Why", "কেন")}</h3>
        <ReasonList items={e.result.reasons} />
      </div>
      {e.result.measures.length > 0 && (
        <div>
          <h3 className="mb-2 text-sm font-medium">{l("What changes", "কী বদলাবে")}</h3>
          <ReasonList items={e.result.measures} />
        </div>
      )}

      {e.slots.length > 0 && (
        <div className="flex flex-col gap-2">
          <h3 className="text-sm font-medium">{l("Better times", "ভালো সময়")}</h3>
          <div role="radiogroup" aria-label={l("Better times", "ভালো সময়")} className="flex flex-col gap-2">
            {e.slots.map((s, i) => (
              <button
                key={`${s.date}-${s.start}`}
                type="button"
                role="radio"
                aria-checked={slot === i}
                disabled={!!confirmed}
                onClick={() => setSlot(i)}
                className={cn("flex flex-wrap items-center justify-between gap-2 rounded-2xl p-3 text-left text-sm ring-1 ring-inset ring-foreground/[0.07]", slot === i ? "bg-card shadow-card ring-2 ring-foreground" : "bg-muted/60 hover:bg-muted")}
              >
                <span className="font-medium">{tx(l, slotLabel(s, TODAY))}</span>
                <span className="flex items-center gap-2 text-xs text-muted-foreground">
                  <AqiChip aqi={s.aqi} about />
                  {num(s.temp)} °C
                  {s.bestAvailable && <Pill tone="outline">{l("Best available, with changes", "সবচেয়ে ভালো, পরিবর্তনসহ")}</Pill>}
                </span>
              </button>
            ))}
          </div>
          <p className="text-xs text-muted-foreground">{l("Forecast confidence: medium (sample). Forecasts can change; we'll tell you if this slot gets worse.", "পূর্বাভাসের নিশ্চয়তা: মাঝারি (নমুনা)। পূর্বাভাস বদলাতে পারে; এই সময় খারাপ হলে জানানো হবে।")}{inst.blackoutNote ? ` ${l("Skipped:", "বাদ:")} ${tx(l, inst.blackoutNote)}.` : ""}</p>
        </div>
      )}

      {confirmed ? (
        <Notice icon={DECISION_ICON[confirmed.final]}>
          <b>{l("Confirmed", "নিশ্চিত")}: {tx(l, DECISION_LABEL[confirmed.final])}</b> · {l(`by ${confirmed.by} at ${confirmed.at}`, `${confirmed.by}, ${confirmed.at}`)}
          {confirmed.reason && <div className="mt-1 text-muted-foreground">{l("Reason", "কারণ")}: {confirmed.reason}</div>}
          {rank(confirmed.final) < rank(confirmed.suggested) && <div className="mt-1"><Pill tone="warn">{l("Less protective than suggested", "প্রস্তাবের চেয়ে কম সুরক্ষা")}</Pill></div>}
          <div className="mt-1 text-xs text-muted-foreground">{l(`Logged with AQI ${e.forecast.aqi}, ${e.forecast.temp} °C and rules ${rules.version}.`, `একিউআই ${num(e.forecast.aqi)}, ${num(e.forecast.temp)}°সে আর নিয়ম ${rules.version} সহ লগ করা হয়েছে।`)}</div>
          {mayDecide && <button type="button" onClick={undo} className="mt-2 inline-flex items-center gap-1 text-xs font-medium underline underline-offset-4"><Undo2 className="size-3" /> {l("Change the decision", "সিদ্ধান্ত বদলান")}</button>}
        </Notice>
      ) : mayDecide ? (
        <div className="flex flex-col gap-3">
          <h3 className="text-sm font-medium">{l("Decide", "সিদ্ধান্ত নিন")}</h3>
          <Segmented<Decision> label={l("Decision", "সিদ্ধান্ত")} value={choice} onChange={setChoice} options={DECISIONS.map((d) => ({ value: d, label: tx(l, DECISION_LABEL[d]) }))} />
          {override && (
            <Field label={l("Reason for the change (required)", "বদলের কারণ (আবশ্যক)")}>
              <input className={inputClass} value={reason} maxLength={200} onChange={(ev) => setReason(ev.target.value)} placeholder={l("e.g. Indoor hall unavailable; shortened to 15 minutes instead", "যেমন: হল খালি নেই; ১৫ মিনিটে ছোট করা হলো")} />
            </Field>
          )}
          {lessProtective && <Notice tone="warn" icon={TriangleAlert}>{l("Less protective than suggested. Only an institution admin can choose this, and it is tagged in the log.", "প্রস্তাবের চেয়ে কম সুরক্ষা। শুধু প্রতিষ্ঠান প্রশাসক এটা বাছতে পারেন, আর লগে চিহ্নিত থাকে।")}</Notice>}
        </div>
      ) : (
        <Denied action="decideActivity" among={INSTITUTION_ROLES} />
      )}

      {message && (
        <div className="flex flex-col gap-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-sm font-medium">{school ? l("Message to parents", "অভিভাবকদের বার্তা") : l("Notice to workers", "কর্মীদের নোটিশ")}</h3>
            <Segmented<"en" | "bn"> label={l("Message language", "বার্তার ভাষা")} value={msgLang} onChange={setMsgLang} options={[{ value: "en", label: "English" }, { value: "bn", label: "বাংলা" }]} />
          </div>
          <blockquote lang={msgLang} className="rounded-2xl bg-muted/60 p-4 text-sm leading-relaxed ring-1 ring-inset ring-foreground/[0.07]">{message[msgLang]}</blockquote>
          <p className="flex items-start gap-1.5 text-xs text-muted-foreground"><Info className="mt-0.5 size-3.5 shrink-0" />{school ? l("Each parent gets their own chosen language. Everyone gets the same reliever line, so no message shows which child has a condition. Bangla to be checked by a native speaker.", "প্রত্যেক অভিভাবক নিজের বাছাই করা ভাষায় পান। রিলিভারের লাইনটি সবার জন্য একই, তাই কোন শিশুর অসুখ আছে তা বোঝা যায় না। বাংলা লেখাটি একজন মাতৃভাষী যাচাই করবেন।") : l("Each worker gets their own chosen language. Workers without a smartphone are briefed in person by their supervisor. Bangla to be checked by a native speaker.", "প্রত্যেক কর্মী নিজের বাছাই করা ভাষায় পান। যাঁদের স্মার্টফোন নেই, সুপারভাইজার তাঁদের সরাসরি জানান। বাংলা লেখাটি একজন মাতৃভাষী যাচাই করবেন।")}</p>
        </div>
      )}

      {!confirmed && mayDecide && (
        <Btn size="lg" className="glaze" disabled={(override && !reason.trim()) || needsAdmin || (choice !== "continue" && !maySend)} onClick={confirm}>
          <Send /> {choice === "continue" ? l("Confirm: go ahead", "নিশ্চিত: যথারীতি চলবে") : school ? l(`Confirm and send to ${e.group.size} parents (simulation)`, `নিশ্চিত করে ${num(e.group.size)} জন অভিভাবককে পাঠান (সিমুলেশন)`) : l(`Confirm and send to ${e.group.size} workers (simulation)`, `নিশ্চিত করে ${num(e.group.size)} জন কর্মীকে পাঠান (সিমুলেশন)`)}
        </Btn>
      )}
    </Panel>
  );
}
