"use client";

// Posting community events (super prompt 6.4, owner, 3 Dec 2026: encouragement only). The
// organization posts an event, may notify nearby people once (capped), and can postpone or cancel
// it with a reason. The air tip never blocks posting, and holding an event never changes a report
// or hotspot: those close only through the task flow with before and after photos.
import { Suspense, useState } from "react";
import { useSearchParams } from "next/navigation";
import { CalendarPlus, Send, Users, Wind, Ban, PauseCircle, MapPin, Clock } from "lucide-react";
import { PageHeader, Pill, Btn, Notice, Field, inputClass, Chip, Stagger, StaggerItem } from "@/components/kit";
import { Panel, PanelTitle, useToast } from "@/components/dash";
import { AqiChip, tx } from "@/components/org";
import { SocialOrgBar, IntegrationNote, WARDS, coverage } from "@/components/social";
import { useAllEvents, StatusPill, whenOf, EventCover } from "@/components/events";
import { useDemo } from "@/lib/demo-store";
import { useL, useNum, useTx } from "@/lib/i18n";
import { AREA_POS, EVENT_TYPES, eventStatus, needsAirTip, type EventType, type OrgEvent } from "@/lib/events";
import reports from "@/data/reports.json";
import config from "@/data/app-config.json";
import { cn } from "@/lib/utils";

export default function OrgEventsPage() {
  return (
    <Suspense>
      <OrgEvents />
    </Suspense>
  );
}

function OrgEvents() {
  const { state, update } = useDemo();
  const l = useL();
  const num = useNum();
  const t = useTx();
  const toast = useToast();
  const params = useSearchParams();
  const org = state.community.socialOrg;
  const areas = coverage(org);
  const fromHotspot = reports.hotspots.find((h) => h.id === params.get("hotspot") && areas.includes(h.area));
  const events = useAllEvents().filter((e) => e.org === org && eventStatus(e) !== "past");

  const [title, setTitle] = useState(fromHotspot ? `${fromHotspot.name} clean-up` : "");
  const [type, setType] = useState<EventType>("cleanup");
  const [area, setArea] = useState(fromHotspot?.area ?? areas[0]);
  const [place, setPlace] = useState(fromHotspot?.name ?? "");
  const [date, setDate] = useState("2026-12-05");
  const [start, setStart] = useState("07:00");
  const [end, setEnd] = useState("09:00");
  const [about, setAbout] = useState("");
  const [bring, setBring] = useState("Gloves, water");
  const [hotspot, setHotspot] = useState(fromHotspot?.id ?? "");
  const [changing, setChanging] = useState<{ id: string; status: "postponed" | "cancelled" } | null>(null);
  const [reason, setReason] = useState("");

  const ward = WARDS.find((w) => w.area === area);
  const forecast = { aqi: ward?.aqi ?? 120, temp: 18 };
  const tip = needsAirTip(forecast);
  const valid = title.trim() && place.trim() && date >= config.today && start < end;

  const post = () => {
    const ev: OrgEvent = {
      id: `posted-${state.community.posted.length + 1}`,
      type,
      org,
      title: { en: title.trim(), bn: title.trim() },
      area,
      place: { en: place.trim(), bn: place.trim() },
      position: AREA_POS[area] ?? AREA_POS.Mohammadpur,
      date,
      start,
      end,
      hotspot: hotspot || undefined,
      description: { en: about.trim() || "Details from the organizer.", bn: about.trim() || "বিস্তারিত আয়োজকের কাছ থেকে।" },
      bring: bring.split(",").map((b) => b.trim()).filter(Boolean).map((b) => ({ en: b, bn: b })),
      forecast,
      interested: 0,
    };
    update((s) => ({ ...s, community: { ...s.community, posted: [...s.community.posted, ev] } }));
    toast(l("Event posted", "ইভেন্ট দেওয়া হয়েছে"), l("People nearby can see it in Events", "কাছের মানুষ ইভেন্ট পাতায় দেখতে পাবেন"));
    setTitle("");
    setPlace("");
    setAbout("");
    setHotspot("");
  };
  const notify = (ev: OrgEvent) => {
    update((s) => ({ ...s, community: { ...s.community, notified: [...s.community.notified, ev.id] } }));
    toast(l("Sent (simulation)", "পাঠানো হয়েছে (সিমুলেশন)"), l(`Adults within ${config.events.defaultRadiusKm} km with Event updates on`, `${num(config.events.defaultRadiusKm)} কিমির মধ্যে ইভেন্ট আপডেট চালু রাখা প্রাপ্তবয়স্কদের`));
  };
  const change = () => {
    if (!changing) return;
    update((s) => ({ ...s, community: { ...s.community, eventChanges: { ...s.community.eventChanges, [changing.id]: { status: changing.status, reason: reason.trim() } } } }));
    toast(changing.status === "postponed" ? l("Event postponed", "ইভেন্ট স্থগিত") : l("Event cancelled", "ইভেন্ট বাতিল"), l("People who tapped I'm going get one notice", "যারা 'আমি যাচ্ছি' চেপেছেন তারা একটি নোটিশ পাবেন"));
    setChanging(null);
    setReason("");
  };

  return (
    <>
      <PageHeader eyebrow={l("Community events", "কমিউনিটি ইভেন্ট")} title={l("Post and manage events", "ইভেন্ট দিন ও দেখুন")} subtitle={l("Events invite and encourage. The app doesn't run them: no sign-up list, check-in or points.", "ইভেন্ট আমন্ত্রণ আর উৎসাহ দেয়। অ্যাপ এগুলো চালায় না: কোনো নিবন্ধন তালিকা, চেক-ইন বা পয়েন্ট নেই।")}>
        <Pill tone="outline">{l("Demo team", "ডেমো দল")}</Pill>
      </PageHeader>
      <SocialOrgBar />

      <Stagger className="grid gap-4 lg:grid-cols-12">
        <StaggerItem className="lg:col-span-7">
          <Panel className="flex flex-col gap-4">
            <PanelTitle sub={fromHotspot ? l(`About the hotspot: ${fromHotspot.name}`, `হটস্পট নিয়ে: ${fromHotspot.name}`) : l("Fill in what people need to decide", "মানুষের সিদ্ধান্ত নিতে যা লাগে তা লিখুন")}>
              <span className="flex items-center gap-2"><CalendarPlus className="size-4.5" /> {l("Post an event", "ইভেন্ট দিন")}</span>
            </PanelTitle>
            <Field label={l("Title", "শিরোনাম")}><input className={inputClass} value={title} onChange={(e) => setTitle(e.target.value)} placeholder={l("e.g. Krishi Market back road clean-up", "যেমন: কৃষি মার্কেটের পেছনের রাস্তায় পরিচ্ছন্নতা")} /></Field>
            <div className="flex flex-col gap-2">
              <span className="text-sm font-medium">{l("Kind", "ধরন")}</span>
              <div className="flex flex-wrap gap-2">{(Object.keys(EVENT_TYPES) as EventType[]).map((k) => <Chip key={k} active={type === k} onClick={() => setType(k)}>{tx(l, EVENT_TYPES[k])}</Chip>)}</div>
            </div>
            <div className="flex flex-col gap-2">
              <span className="text-sm font-medium">{l("Area", "এলাকা")}</span>
              <div className="flex flex-wrap gap-2">{areas.map((a) => <Chip key={a} active={area === a} onClick={() => setArea(a)}>{t(a)}</Chip>)}</div>
            </div>
            <Field label={l("Meeting point (landmark)", "জড়ো হওয়ার জায়গা (চেনা চিহ্ন)")}><input className={inputClass} value={place} onChange={(e) => setPlace(e.target.value)} /></Field>
            <div className="grid gap-4 sm:grid-cols-3">
              <Field label={l("Date", "তারিখ")}><input type="date" className={inputClass} min={config.today} value={date} onChange={(e) => setDate(e.target.value)} /></Field>
              <Field label={l("Starts", "শুরু")}><input type="time" className={inputClass} value={start} onChange={(e) => setStart(e.target.value)} /></Field>
              <Field label={l("Ends", "শেষ")}><input type="time" className={inputClass} value={end} onChange={(e) => setEnd(e.target.value)} /></Field>
            </div>
            <Field label={l("A short description", "ছোট বিবরণ")}><textarea className={cn(inputClass, "h-20 py-2")} maxLength={300} value={about} onChange={(e) => setAbout(e.target.value)} /></Field>
            <Field label={l("What to bring (comma between items)", "কী আনবেন (কমা দিয়ে আলাদা)")}><input className={inputClass} value={bring} onChange={(e) => setBring(e.target.value)} /></Field>
            <Field label={l("About a hotspot (optional)", "কোনো হটস্পট নিয়ে (ঐচ্ছিক)")}>
              <select className={inputClass} value={hotspot} onChange={(e) => setHotspot(e.target.value)}>
                <option value="">{l("None", "নেই")}</option>
                {reports.hotspots.filter((h) => areas.includes(h.area)).map((h) => <option key={h.id} value={h.id}>{h.name}</option>)}
              </select>
            </Field>
            <div className="flex flex-wrap items-center gap-2 text-sm"><Wind className="size-4" /> {l("Air forecast at that time:", "সে সময়ের বাতাসের পূর্বাভাস:")} <AqiChip aqi={forecast.aqi} about /> {num(forecast.temp)} °C</div>
            {tip && <Notice tone="warn">{l("The air or heat may be poor at that time. Consider an earlier or another day. (A tip only: you can still post.)", "সে সময় বাতাস বা গরম খারাপ থাকতে পারে। আগে বা অন্য দিনে করার কথা ভাবুন। (শুধু পরামর্শ: তবুও দিতে পারবেন।)")}</Notice>}
            <p className="text-xs text-muted-foreground">{l("Safety tips are added to every event: gloves and closed shoes, never burn collected waste, never touch medical, chemical or sharp waste, bring water, children with an adult.", "প্রতিটি ইভেন্টে নিরাপত্তার পরামর্শ যোগ হয়: গ্লাভস ও বন্ধ জুতা, জমানো ময়লা কখনো পোড়াবেন না, চিকিৎসা-রাসায়নিক-ধারালো বর্জ্য ধরবেন না, পানি আনুন, শিশুরা বড়দের সাথে।")}</p>
            <Btn size="lg" className="glaze" disabled={!valid} onClick={post}><CalendarPlus /> {l("Post event", "ইভেন্ট দিন")}</Btn>
          </Panel>
        </StaggerItem>

        <StaggerItem className="flex flex-col gap-4 lg:col-span-5">
          <Panel>
            <PanelTitle sub={l("You see how many are interested, never who", "কতজন আগ্রহী দেখবেন, কারা তা নয়")}>{l("Your events", "আপনার ইভেন্ট")}</PanelTitle>
            {events.length === 0 && <p className="text-sm text-muted-foreground">{l("No current events.", "এখন কোনো ইভেন্ট নেই।")}</p>}
            <ul className="flex flex-col gap-3">
              {events.map((ev) => {
                const status = eventStatus(ev);
                const sent = state.community.notified.includes(ev.id);
                const going = ev.interested + (state.community.going.includes(ev.id) ? 1 : 0);
                return (
                  <li key={ev.id} className="flex flex-col gap-2 rounded-2xl bg-muted/60 p-3 text-sm ring-1 ring-inset ring-foreground/[0.07]">
                    <span className="flex items-start gap-3">
                      <EventCover ev={ev} status={status} variant="thumb" className="size-14 shrink-0 rounded-xl" />
                      <span className="flex min-w-0 flex-1 flex-col items-start gap-1.5">
                        <span className="font-medium">{tx(l, ev.title)}</span>
                        <StatusPill status={status} />
                      </span>
                    </span>
                    <span className="flex flex-wrap gap-x-3 gap-y-1 text-xs text-muted-foreground">
                      <span className="flex items-center gap-1"><Clock className="size-3" /> {tx(l, whenOf(ev))}</span>
                      <span className="flex items-center gap-1"><MapPin className="size-3" /> {t(ev.area)}</span>
                      <span className="flex items-center gap-1"><Users className="size-3" /> {l(`${going} interested`, `${num(going)} জন আগ্রহী`)}</span>
                    </span>
                    {ev.statusReason && <span className="text-xs">{tx(l, ev.statusReason)}</span>}
                    {changing?.id === ev.id ? (
                      <div className="flex flex-col gap-2">
                        <Field label={l("Reason, shown on the event", "কারণ, ইভেন্টে দেখাবে")}><input className={inputClass} value={reason} maxLength={120} onChange={(e) => setReason(e.target.value)} /></Field>
                        <div className="flex gap-2">
                          <Btn size="sm" disabled={!reason.trim()} onClick={change}>{changing.status === "postponed" ? l("Postpone", "স্থগিত করুন") : l("Cancel event", "ইভেন্ট বাতিল")}</Btn>
                          <Btn size="sm" variant="ghost" onClick={() => setChanging(null)}>{l("Back", "ফিরে যান")}</Btn>
                        </div>
                      </div>
                    ) : (
                      status !== "cancelled" && (
                        <div className="flex flex-wrap gap-2">
                          <Btn size="sm" variant={sent ? "ghost" : "outline"} disabled={sent || status === "postponed"} onClick={() => notify(ev)}><Send /> {sent ? l("Nearby people notified", "কাছের মানুষকে জানানো হয়েছে") : l("Notify people nearby", "কাছের মানুষকে জানান")}</Btn>
                          {status !== "postponed" && <Btn size="sm" variant="ghost" onClick={() => setChanging({ id: ev.id, status: "postponed" })}><PauseCircle /> {l("Postpone", "স্থগিত")}</Btn>}
                          <Btn size="sm" variant="ghost" onClick={() => setChanging({ id: ev.id, status: "cancelled" })}><Ban /> {l("Cancel", "বাতিল")}</Btn>
                        </div>
                      )
                    )}
                  </li>
                );
              })}
            </ul>
          </Panel>
          <Notice>{l(`One "new event near you" notice per event, only to adults who keep Event updates on, at most ${config.events.maxPromosPerWeek} a week from all organizations, never to children. It never uses health data.`, `প্রতি ইভেন্টে একটিই 'কাছে নতুন ইভেন্ট' নোটিশ, শুধু ইভেন্ট আপডেট চালু রাখা প্রাপ্তবয়স্কদের, সব সংস্থা মিলিয়ে সপ্তাহে সর্বোচ্চ ${num(config.events.maxPromosPerWeek)}টি, শিশুদের কখনো নয়। স্বাস্থ্যতথ্য কখনো ব্যবহার হয় না।`)}</Notice>
          <Notice>{l("An event never closes a report or hotspot. Those close only through the task flow, with before and after photos.", "ইভেন্ট কখনো রিপোর্ট বা হটস্পট বন্ধ করে না। সেগুলো বন্ধ হয় শুধু কাজের ধাপে, আগে-পরের ছবি দিয়ে।")}</Notice>
        </StaggerItem>
      </Stagger>
      <IntegrationNote />
    </>
  );
}
