"use client";

// Create or edit an event (owner, 4 Dec 2026: Facebook-style hosting). The cover photo, the details
// people need to decide, and a live preview of the card they will see. The air tip never blocks
// posting. Saved in this browser; the event page and the citizens' lists update straight away.
import { useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowLeft, CalendarPlus, Camera, MapPin, Save, Star, Trash2, Wind } from "lucide-react";
import { PageHeader, Btn, Notice, Field, inputClass, Chip, btnClass } from "@/components/kit";
import { Panel, PanelTitle, useToast } from "@/components/dash";
import { AqiChip, tx } from "@/components/org";
import { useSocialOrg, WARDS, coverage } from "@/components/social";
import { EventCover, OrgAvatar, OrgName, whenOf } from "@/components/events";
import { usePhotoInput } from "@/components/event-host";
import { useDemo } from "@/lib/demo-store";
import { useL, useNum, useTx } from "@/lib/i18n";
import { AREA_POS, EVENT_TYPES, eventStatus, needsAirTip, type EventType, type OrgEvent } from "@/lib/events";
import type { Localized } from "@/lib/profile";
import reports from "@/data/reports.json";
import config from "@/data/app-config.json";
import { cn } from "@/lib/utils";

/** An unchanged text keeps both languages; a changed one is shown as typed in both */
const keep = (orig: Localized | undefined, shown: string, typed: string): Localized => (orig && typed.trim() === shown.trim() ? orig : { en: typed.trim(), bn: typed.trim() });

function PreviewCard({ ev }: { ev: OrgEvent }) {
  const l = useL();
  const t = useTx();
  const num = useNum();
  return (
    <article aria-label={l("Preview", "প্রিভিউ")} className="overflow-hidden rounded-[1.5rem] bg-card shadow-card">
      <EventCover ev={ev} status={eventStatus(ev)} />
      <div className="flex flex-col gap-1.5 p-4">
        <span className="text-xs font-semibold text-muted-foreground">{tx(l, whenOf(ev))}</span>
        <span className="text-base leading-snug font-semibold tracking-tight">{tx(l, ev.title)}</span>
        <span className="flex items-center gap-1.5 text-sm text-muted-foreground"><OrgAvatar id={ev.org} size="xs" /> <OrgName id={ev.org} /></span>
        <span className="flex items-center gap-1.5 text-xs text-muted-foreground"><MapPin className="size-3.5" /> {tx(l, ev.place)}, {t(ev.area)}</span>
        {ev.goal ? <span className="text-xs text-muted-foreground">{l(`${ev.goal} helpers wanted`, `${num(ev.goal)} জন সাহায্যকারী দরকার`)}</span> : null}
        <span aria-hidden className={cn(btnClass("primary", "md"), "glaze pointer-events-none mt-2")}><Star /> {l("I'm going", "আমি যাচ্ছি")}</span>
      </div>
    </article>
  );
}

export function EventForm({ ev }: { ev?: OrgEvent }) {
  const router = useRouter();
  const params = useSearchParams();
  const { update } = useDemo();
  const l = useL();
  const num = useNum();
  const t = useTx();
  const toast = useToast();
  const { id: org, name: orgName } = useSocialOrg();
  const areas = coverage(org);
  const fromHotspot = ev ? undefined : reports.hotspots.find((h) => h.id === params.get("hotspot") && areas.includes(h.area));
  // What the fields first showed, to tell an edited text from an untouched one
  const [initial] = useState(() => ({
    title: ev ? tx(l, ev.title) : "",
    place: ev ? tx(l, ev.place) : "",
    about: ev ? tx(l, ev.description) : "",
    bring: ev ? ev.bring.map((b) => tx(l, b)).join(", ") : l("Gloves, water", "গ্লাভস, পানি"),
  }));

  const [title, setTitle] = useState(initial.title || (fromHotspot ? `${fromHotspot.name} clean-up` : ""));
  const [type, setType] = useState<EventType>(ev?.type ?? "cleanup");
  const [area, setArea] = useState(ev?.area ?? fromHotspot?.area ?? areas[0]);
  const [place, setPlace] = useState(initial.place || fromHotspot?.name || "");
  const [date, setDate] = useState(ev?.date ?? "2026-12-05");
  const [start, setStart] = useState(ev?.start ?? "07:00");
  const [end, setEnd] = useState(ev?.end ?? "09:00");
  const [about, setAbout] = useState(initial.about);
  const [bring, setBring] = useState(initial.bring);
  const [goal, setGoal] = useState(ev?.goal ? String(ev.goal) : "");
  const [hotspot, setHotspot] = useState(ev?.hotspot ?? fromHotspot?.id ?? "");
  const [cover, setCover] = useState<string | undefined>(ev?.cover);
  const photo = usePhotoInput(setCover, "cover");

  const areaList = ev && !areas.includes(ev.area) ? [...areas, ev.area] : areas;
  const ward = WARDS.find((w) => w.area === area);
  const forecast = ev && area === ev.area ? ev.forecast : { aqi: ward?.aqi ?? 120, temp: 18 };
  const tip = needsAirTip(forecast);
  const valid = Boolean(title.trim() && place.trim() && date >= config.today && start < end);

  const fields = () => ({
    type,
    title: keep(ev?.title, initial.title, title),
    area,
    place: keep(ev?.place, initial.place, place),
    position: ev && area === ev.area ? ev.position : (AREA_POS[area] ?? AREA_POS.Mohammadpur),
    date,
    start,
    end,
    hotspot: hotspot || undefined,
    description: about.trim() ? keep(ev?.description, initial.about, about) : { en: "Details from the organizer.", bn: "বিস্তারিত আয়োজকের কাছ থেকে।" },
    bring: ev && bring.trim() === initial.bring.trim() ? ev.bring : bring.split(",").map((b) => b.trim()).filter(Boolean).map((b) => ({ en: b, bn: b })),
    forecast,
    goal: goal ? Math.max(1, Math.round(Number(goal))) : undefined,
  });

  const preview: OrgEvent = {
    id: ev?.id ?? "draft",
    org,
    interested: ev?.interested ?? 0,
    status: ev?.status,
    ...fields(),
    title: title.trim() ? keep(ev?.title, initial.title, title) : { en: "Your event title", bn: "আপনার ইভেন্টের নাম" },
    place: place.trim() ? keep(ev?.place, initial.place, place) : { en: "Meeting point", bn: "জড়ো হওয়ার জায়গা" },
    cover,
  };

  const save = () => {
    const f = fields();
    const id = ev?.id ?? `posted-${Date.now().toString(36)}`;
    update((s) => {
      const c = s.community;
      const covers = { ...c.eventCovers };
      covers[id] = cover ?? ""; // "" keeps the drawn cover, even on an event that came with a photo
      return {
        ...s,
        community: {
          ...c,
          posted: ev ? c.posted : [...c.posted, { id, org, interested: 0, ...f }],
          eventEdits: ev ? { ...c.eventEdits, [id]: { ...c.eventEdits[id], ...f } } : c.eventEdits,
          eventCovers: covers,
        },
      };
    });
    toast(ev ? l("Changes saved", "পরিবর্তন সংরক্ষিত") : l("Event published", "ইভেন্ট প্রকাশিত"), ev ? l("Everyone sees the updated event", "সবাই হালনাগাদ ইভেন্ট দেখবেন") : l("People nearby can see it in Events", "কাছের মানুষ ইভেন্ট পাতায় দেখতে পাবেন"));
    router.push(`/org/events/view?e=${id}`);
  };

  const back = ev ? `/org/events/view?e=${ev.id}` : "/org/events";

  return (
    <div className="flex flex-col gap-2">
      <Link href={back} className="inline-flex items-center gap-1.5 self-start text-sm font-medium text-muted-foreground transition-colors hover:text-foreground">
        <ArrowLeft className="size-4" /> {ev ? l("Back to the event", "ইভেন্টে ফিরুন") : l("Your events", "আপনার ইভেন্ট")}
      </Link>
      <PageHeader
        eyebrow={orgName}
        title={ev ? l("Edit event", "ইভেন্ট সম্পাদনা") : l("Create event", "ইভেন্ট তৈরি করুন")}
        subtitle={ev ? l("Changes show on the event page straight away.", "পরিবর্তন সঙ্গে সঙ্গে ইভেন্ট পাতায় দেখা যাবে।") : l("You can edit it and post updates any time.", "যেকোনো সময় সম্পাদনা আর আপডেট দিতে পারবেন।")}
      />

      <div className="grid gap-5 lg:grid-cols-12">
        <div className="flex flex-col gap-5 lg:col-span-7">
          <Panel className="flex flex-col gap-4">
            {photo.input}
            <PanelTitle className="mb-0" sub={l("A photo of the place, or of your last event, works best.", "জায়গার ছবি, বা আগের ইভেন্টের ছবি সবচেয়ে ভালো।")}>{l("Cover photo", "কভার ছবি")}</PanelTitle>
            <div className="relative overflow-hidden rounded-2xl">
              <EventCover ev={preview} status="upcoming" />
              <div className="absolute right-3 bottom-3 flex gap-2">
                <button type="button" onClick={photo.open} className="frost inline-flex h-10 items-center gap-2 rounded-full px-4 text-sm font-semibold shadow-card transition-transform hover:scale-[1.03]">
                  <Camera className="size-4" /> {cover ? l("Change photo", "ছবি বদলান") : l("Upload photo", "ছবি দিন")}
                </button>
                {cover && (
                  <button type="button" onClick={() => setCover(undefined)} aria-label={l("Remove photo", "ছবি সরান")} className="frost grid size-10 place-items-center rounded-full shadow-card">
                    <Trash2 className="size-4" />
                  </button>
                )}
              </div>
            </div>
          </Panel>

          <Panel className="flex flex-col gap-4">
            <PanelTitle className="mb-0" sub={fromHotspot ? l(`About the hotspot: ${fromHotspot.name}`, `হটস্পট নিয়ে: ${fromHotspot.name}`) : undefined}>{l("Details", "বিস্তারিত")}</PanelTitle>
            <Field label={l("Event name", "ইভেন্টের নাম")}>
              <input className={inputClass} value={title} maxLength={80} onChange={(e) => setTitle(e.target.value)} placeholder={l("e.g. Krishi Market back road clean-up", "যেমন: কৃষি মার্কেটের পেছনের রাস্তায় পরিচ্ছন্নতা")} />
            </Field>
            <div className="flex flex-col gap-2">
              <span className="text-sm font-medium">{l("Kind", "ধরন")}</span>
              <div className="flex flex-wrap gap-2">{(Object.keys(EVENT_TYPES) as EventType[]).map((k) => <Chip key={k} active={type === k} onClick={() => setType(k)}>{tx(l, EVENT_TYPES[k])}</Chip>)}</div>
            </div>
            <div className="flex flex-col gap-2">
              <span className="text-sm font-medium">{l("Area", "এলাকা")}</span>
              <div className="flex flex-wrap gap-2">{areaList.map((a) => <Chip key={a} active={area === a} onClick={() => setArea(a)}>{t(a)}</Chip>)}</div>
            </div>
            <Field label={l("Meeting point", "জড়ো হওয়ার জায়গা")}>
              <input className={inputClass} value={place} maxLength={80} onChange={(e) => setPlace(e.target.value)} placeholder={l("A landmark people know", "সবাই চেনে এমন জায়গা")} />
            </Field>
            <div className="grid gap-4 sm:grid-cols-3">
              <Field label={l("Date", "তারিখ")}><input type="date" className={inputClass} min={config.today} value={date} onChange={(e) => setDate(e.target.value)} /></Field>
              <Field label={l("Starts", "শুরু")}><input type="time" className={inputClass} value={start} onChange={(e) => setStart(e.target.value)} /></Field>
              <Field label={l("Ends", "শেষ")}><input type="time" className={inputClass} value={end} onChange={(e) => setEnd(e.target.value)} /></Field>
            </div>
            <div className="flex flex-wrap items-center gap-2 text-sm"><Wind className="size-4" /> {l("Air then:", "তখনকার বাতাস:")} <AqiChip aqi={forecast.aqi} about /> {num(forecast.temp)} °C</div>
            {tip && <Notice tone="warn">{l("The air or heat may be poor then. An earlier time or another day may be better. You can still publish.", "তখন বাতাস বা গরম খারাপ থাকতে পারে। আগে বা অন্য দিনে করা ভালো হতে পারে। তবুও প্রকাশ করতে পারবেন।")}</Notice>}
            <Field label={l("About the event", "ইভেন্ট সম্পর্কে")}>
              <textarea className={cn(inputClass, "h-24 py-2")} maxLength={400} value={about} onChange={(e) => setAbout(e.target.value)} placeholder={l("What you'll do, and who it's for", "কী করবেন, আর কার জন্য")} />
            </Field>
            <div className="grid gap-4 sm:grid-cols-[1fr_10rem]">
              <Field label={l("What to bring (comma between items)", "কী আনবেন (কমা দিয়ে আলাদা)")}><input className={inputClass} value={bring} onChange={(e) => setBring(e.target.value)} /></Field>
              <Field label={l("Helpers wanted", "কতজন দরকার")}><input type="number" inputMode="numeric" min={1} max={500} className={inputClass} value={goal} onChange={(e) => setGoal(e.target.value)} placeholder="30" /></Field>
            </div>
            <Field label={l("About a hotspot (optional)", "কোনো হটস্পট নিয়ে (ঐচ্ছিক)")}>
              <select className={inputClass} value={hotspot} onChange={(e) => setHotspot(e.target.value)}>
                <option value="">{l("None", "নেই")}</option>
                {reports.hotspots.filter((h) => areaList.includes(h.area)).map((h) => <option key={h.id} value={h.id}>{h.name}</option>)}
              </select>
            </Field>
          </Panel>

          <div className="flex flex-wrap items-center gap-2">
            <Btn size="lg" className="glaze" disabled={!valid} onClick={save}>
              {ev ? <Save /> : <CalendarPlus />} {ev ? l("Save changes", "পরিবর্তন সংরক্ষণ") : l("Publish event", "ইভেন্ট প্রকাশ করুন")}
            </Btn>
            <Link href={back} className={btnClass("ghost", "lg")}>{l("Cancel", "বাতিল")}</Link>
          </div>
        </div>

        <div className="lg:col-span-5">
          <div className="flex flex-col gap-3 lg:sticky lg:top-6">
            <span className="text-sm font-semibold">{l("Preview", "প্রিভিউ")}</span>
            <PreviewCard ev={preview} />
          </div>
        </div>
      </div>
    </div>
  );
}
