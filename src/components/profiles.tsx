"use client";

// Profiles people can open (owner, 5 Dec 2026), in a social-profile layout: a cover band, a big
// photo, the name and one line, a row of highlights, then sections.
//   General users open doctors' and organizations' profiles.
//   Doctors and organizations open general users' profiles; never each other's.
// A general user's profile shows only public information. Their own doctor also sees their health.
import { useState } from "react";
import Link from "next/link";
import { ArrowLeft, ArrowRight, BadgeCheck, CalendarDays, HeartPulse, Lock, MapPin, Megaphone, Phone, Pill as PillIcon, Search, Stethoscope } from "lucide-react";
import { BtnLink, PageHeader, Pill, btnClass } from "@/components/kit";
import { Panel, PanelTitle } from "@/components/dash";
import { Avatar } from "@/components/avatar";
import { PersonChip, useLivePerson } from "@/components/person-chip";
import { LevelPill } from "@/components/DangerMeter";
import { Tag, useDoctorInfo, useOptionLabel, useSlotLabel, type DoctorEntry } from "@/components/profile-cards";
import { EventCard, useAllEvents, useHome } from "@/components/events";
import { tx } from "@/components/org";
import { useDemo } from "@/lib/demo-store";
import { useI18n, useL, useNum, useTx } from "@/lib/i18n";
import { accountAnswers, accountPhoto, socialOrgAnswers, type Contact } from "@/lib/account-setup";
import { PEOPLE, canViewProfile, findPerson, searchPeople, seesHealth, type Person, type ProfileKind } from "@/lib/people";
import { EVENT_ORGS, listEvents } from "@/lib/events";
import { evaluateMeter } from "@/lib/meter";
import { localAir } from "@/lib/localAir";
import { placeLabel, placeName } from "@/lib/locations";
import { bnDigits } from "@/lib/bn";
import { DEMO_PROFILES, type HealthProfile } from "@/lib/profile";
import doctors from "@/data/doctors.json";
import patients from "@/data/patients.json";
import reports from "@/data/reports.json";
import aqiData from "@/data/aqi.json";

const MONTHS = {
  en: ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"],
  bn: ["জানুয়ারি", "ফেব্রুয়ারি", "মার্চ", "এপ্রিল", "মে", "জুন", "জুলাই", "আগস্ট", "সেপ্টেম্বর", "অক্টোবর", "নভেম্বর", "ডিসেম্বর"],
};

/** The Profile page's trigger choices (data/misc.json) in Bangla */
const TRIGGER_BN: Record<string, string> = { Dust: "ধুলা", Smoke: "ধোঁয়া", "Cold air": "ঠান্ডা বাতাস", Exercise: "ব্যায়াম", Pollen: "পরাগরেণু", "Strong smells": "তীব্র গন্ধ" };

/** Soft cover bands, one per kind of account */
const COVER: Record<ProfileKind, string> = {
  user: "linear-gradient(120deg, #e6edf3 0%, #eef2ea 55%, #f6efe4 100%)",
  doctor: "linear-gradient(120deg, #e4efec 0%, #eaf0f6 60%, #f1eef6 100%)",
  org: "linear-gradient(120deg, #e8f0e2 0%, #eef3ea 50%, #e6eef3 100%)",
};

// ---------- Shared pieces ----------

interface Highlight {
  value: React.ReactNode;
  label: string;
}

function ProfileHero({ kind, photo, name, verified, verifiedLabel, line, sub, highlights, actions }: {
  kind: ProfileKind;
  photo?: string;
  name: string;
  verified?: boolean;
  verifiedLabel?: string;
  line?: React.ReactNode;
  sub?: React.ReactNode;
  highlights: Highlight[];
  actions?: React.ReactNode;
}) {
  return (
    <section className="overflow-hidden rounded-[2rem] bg-card shadow-card">
      <div aria-hidden className="h-28 sm:h-36" style={{ background: COVER[kind] }} />
      <div className="px-5 pb-6 sm:px-8">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end">
          <Avatar src={photo} name={name} className="-mt-12 size-24 shrink-0 text-2xl ring-4 ring-card sm:-mt-14 sm:size-28" />
          <div className="min-w-0 flex-1 sm:pb-1">
            <h1 className="flex items-center gap-2 text-2xl leading-tight font-semibold tracking-tight sm:text-[2rem]">
              <span className="min-w-0 break-words">{name}</span>
              {verified && <BadgeCheck aria-label={verifiedLabel} className="size-6 shrink-0" />}
            </h1>
            {line && <p className="mt-1 text-sm sm:text-base">{line}</p>}
            {sub && <p className="mt-0.5 text-sm text-muted-foreground">{sub}</p>}
          </div>
          {actions && <div className="flex flex-wrap gap-2 sm:pb-1">{actions}</div>}
        </div>
        <dl className="mt-6 grid grid-cols-3 divide-x divide-foreground/10 border-t border-foreground/8 pt-4">
          {highlights.map((h) => (
            <div key={h.label} className="flex min-w-0 flex-col gap-1.5 px-3 first:pl-0 last:pr-0 sm:px-6">
              <dt className="order-2 text-xs text-muted-foreground sm:text-sm">{h.label}</dt>
              <dd className="order-1 truncate text-xl leading-none font-semibold tracking-tight tabular-nums sm:text-2xl">{h.value}</dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}

function BackLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <Link href={href} className="inline-flex items-center gap-1.5 self-start text-sm font-medium text-muted-foreground transition-colors hover:text-foreground">
      <ArrowLeft className="size-4" /> {children}
    </Link>
  );
}

/** Shown when a route is opened by an account that may not see this kind of profile */
function NotAllowed() {
  const l = useL();
  return (
    <Panel className="flex items-center gap-3 text-sm">
      <Lock className="size-4 shrink-0" />
      {l("This profile isn't open to your account.", "এই প্রোফাইল আপনার অ্যাকাউন্টের জন্য খোলা নয়।")}
    </Panel>
  );
}

function Row({ icon: Icon, children }: { icon: React.ComponentType<{ className?: string }>; children: React.ReactNode }) {
  return (
    <li className="flex items-start gap-3">
      <Icon className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
      <span className="min-w-0">{children}</span>
    </li>
  );
}

/** A report's "1 Dec 2026" in the reader's language */
function filedOn(date: string, lang: "en" | "bn"): string {
  if (lang === "en") return date;
  const [d, mon, y] = date.split(" ");
  const m = MONTHS.en.findIndex((x) => x.startsWith(mon));
  return m < 0 ? date : [d, MONTHS.bn[m], y].filter(Boolean).map(bnDigits).join(" ");
}

function useJoined() {
  const { lang } = useI18n();
  const num = useNum();
  return (iso: string) => {
    const m = Number(iso.slice(5, 7)) - 1;
    const y = iso.slice(0, 4);
    return lang === "bn" ? `${MONTHS.bn[m]} ${num(y)}` : `${MONTHS.en[m].slice(0, 3)} ${y}`;
  };
}

// ---------- A general user's profile ----------

/** The person's health, for their own doctor only */
function HealthPanel({ person, base }: { person: Person; base: string }) {
  const l = useL();
  const num = useNum();
  const { t: T, lang } = useI18n();
  const { state } = useDemo();
  const live = person.id === "nadia";
  const patient = patients[person.health as keyof typeof patients] as { condition?: string | null; triggers?: string[]; medicines: { name: string }[]; dayThirty?: { status?: string } } | undefined;
  const profile: HealthProfile | undefined = live ? state.health : DEMO_PROFILES[person.health as keyof typeof DEMO_PROFILES];
  if (!patient || !profile) return null;
  const meter = evaluateMeter({ aqi: localAir(profile.homeArea).aqi, profile, checkIn: live ? state.todayCheckIn : null });
  // The health questions' own labels, so they read in both languages
  const conditionLabels = T.health.fields.conditions.options as Record<string, string>;
  const conditions = Array.isArray(profile.conditions) ? profile.conditions.filter((c) => c !== "none").map((c) => conditionLabels[c] ?? c) : [];
  // Medicine names stay as the doctor wrote them
  const medicines = Array.isArray(profile.medicines) ? profile.medicines.map((m) => m.name) : [];
  const triggers = (live ? state.profile.triggers : (patient.triggers ?? [])).map((x) => (lang === "bn" ? (TRIGGER_BN[x] ?? x) : x));
  const review = patient.dayThirty?.status === "reviewPending";
  return (
    <Panel className="flex flex-col gap-4">
      <PanelTitle className="mb-0">
        <span className="inline-flex items-center gap-2"><HeartPulse className="size-4" /> {l("Health", "স্বাস্থ্য")}</span>
      </PanelTitle>
      <div className="flex items-center justify-between gap-4 rounded-2xl border-2 border-foreground p-4">
        <span className="text-sm font-medium">{l("Risk score today", "আজকের ঝুঁকির স্কোর")}</span>
        <span className="flex items-center gap-2.5">
          <span className="text-3xl leading-none font-semibold tabular-nums">{num(meter.score)}<span className="text-base font-medium text-muted-foreground">/{num(100)}</span></span>
          <LevelPill level={meter.level} className="text-xs" />
        </span>
      </div>
      <ul className="flex flex-col gap-3 text-sm">
        <Row icon={Stethoscope}>{conditions.length ? conditions.join(", ") : l("No diagnosis", "কোনো রোগ নির্ণয় হয়নি")}</Row>
        {medicines.length > 0 && <Row icon={PillIcon}>{medicines.join(", ")}</Row>}
        {triggers.length > 0 && <Row icon={Megaphone}>{l("Triggers: ", "যা থেকে সমস্যা বাড়ে: ")}{triggers.join(", ")}</Row>}
        <Row icon={CalendarDays}>{review ? l("Day 30 · review pending", "৩০তম দিন · রিভিউ বাকি") : l(`Day ${aqiData.today.planDay} of 30`, `৩০ দিনের ${num(aqiData.today.planDay)} নম্বর দিন`)}</Row>
      </ul>
      <BtnLink href={`${base}/plan/${person.id}`} variant="secondary" className="self-start">
        {l("Open care plan", "কেয়ার প্ল্যান খুলুন")} <ArrowRight />
      </BtnLink>
    </Panel>
  );
}

function PersonBody({ person, base, self }: { person: Person; base: string; self?: boolean }) {
  const l = useL();
  const num = useNum();
  const { lang } = useI18n();
  const { state } = useDemo();
  const joined = useJoined();
  const tr = useTx();
  const p = useLivePerson(person);
  const health = !self && seesHealth(state.session, person);
  const own = p.id === "nadia" && state.profile.name === p.name;
  const filed = own ? [...state.myReports.map((r) => ({ id: r.id, category: r.category, location: r.location, submitted: r.submitted })), ...reports.reports] : [];
  return (
    <>
      <ProfileHero
        kind="user"
        photo={p.photo}
        name={p.name}
        line={placeLabel(p.area, lang)}
        highlights={[
          { value: num(p.points), label: l("Green points", "গ্রিন পয়েন্ট") },
          { value: num(p.reports), label: l("Reports filed", "রিপোর্ট করেছেন") },
          { value: joined(p.joined), label: l("On AirSense since", "এয়ারসেন্সে যোগ দিয়েছেন") },
        ]}
        actions={health ? <Pill tone="leaf">{l("Your patient", "আপনার রোগী")}</Pill> : undefined}
      />
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <div className="flex flex-col gap-5 lg:col-span-7">
          {p.about && (
            <Panel>
              <PanelTitle>{l("About", "পরিচিতি")}</PanelTitle>
              <p className="text-[15px] leading-relaxed">{p.about[lang]}</p>
            </Panel>
          )}
          <Panel>
            <PanelTitle>{l("Reports filed", "যে রিপোর্ট করেছেন")}</PanelTitle>
            {filed.length ? (
              <ul className="flex flex-col divide-y divide-foreground/8 text-sm">
                {filed.map((r) => (
                  <li key={r.id} className="flex items-start justify-between gap-4 py-3 first:pt-0 last:pb-0">
                    <span className="min-w-0">
                      <span className="block font-medium">{tr(r.category)}</span>
                      <span className="block truncate text-muted-foreground">{tr(r.location)}</span>
                    </span>
                    <span className="shrink-0 text-xs text-muted-foreground">{filedOn(r.submitted, lang)}</span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-muted-foreground">
                {l(`${p.reports} pollution ${p.reports === 1 ? "report" : "reports"} about ${p.area} and nearby.`, `${placeName(p.area, "bn")} ও আশেপাশে দূষণ নিয়ে ${num(p.reports)}টি রিপোর্ট।`)}
              </p>
            )}
          </Panel>
        </div>
        <div className="flex flex-col gap-5 lg:col-span-5">
          {health && <HealthPanel person={person} base={base} />}
        </div>
      </div>
    </>
  );
}

/** A general user's profile, as a doctor or an organization sees it */
export function PersonProfile({ id, base }: { id: string; base: string }) {
  const l = useL();
  const { state } = useDemo();
  const person = findPerson(id);
  return (
    <div className="flex flex-col gap-5">
      <BackLink href={`${base}/people`}>{l("People", "মানুষজন")}</BackLink>
      {!person ? (
        <Panel className="text-sm text-muted-foreground">{l("We couldn't find this person.", "এই ব্যক্তিকে পাওয়া যায়নি।")}</Panel>
      ) : canViewProfile(state.session?.role, "user") ? (
        <PersonBody person={person} base={base} />
      ) : (
        <NotAllowed />
      )}
    </div>
  );
}

/** "See how others see you": the signed-in general user's own public profile */
export function SelfProfile() {
  const l = useL();
  const { state } = useDemo();
  const name = state.session?.name ?? state.profile.name;
  const person: Person = findPerson("nadia")?.name === name
    ? findPerson("nadia")!
    : { id: "me", name, area: state.health.homeArea ?? state.profile.area, joined: "2026-12-03", points: 0, reports: state.myReports.length };
  return (
    <div className="flex flex-col gap-5">
      <BackLink href="/dashboard/profile">{l("Profile", "প্রোফাইল")}</BackLink>
      <PageHeader
        title={l("How others see you", "অন্যরা আপনাকে যেভাবে দেখেন")}
        subtitle={l("Doctors and organizations see this page. Only your own doctor also sees your health.", "ডাক্তার ও সংস্থাগুলো এই পাতাটি দেখেন। শুধু আপনার নিজের ডাক্তার আপনার স্বাস্থ্যের তথ্যও দেখেন।")}
      />
      <PersonBody person={person} base="/dashboard" self />
    </div>
  );
}

/** People: doctors and organizations search general users by name or area */
export function PeopleSearch({ base }: { base: string }) {
  const l = useL();
  const num = useNum();
  const { lang } = useI18n();
  const { state } = useDemo();
  const [query, setQuery] = useState("");
  const doctor = state.session?.role === "doctor";
  const found = searchPeople(query, PEOPLE.filter((p) => !state.admin.deleted.includes(p.id)));
  const mine = found.filter((p) => seesHealth(state.session, p));
  const others = found.filter((p) => !mine.includes(p));
  const list = (items: Person[]) => (
    <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
      {items.map((p) => (
        <li key={p.id} className="rounded-[1.25rem] bg-card p-2 shadow-card transition-shadow hover:shadow-card-hover">
          <PersonChip person={p} base={base} sub={`${placeName(p.area, lang)} · ${l(`${p.points} points`, `${num(p.points)} পয়েন্ট`)}`} />
        </li>
      ))}
    </ul>
  );
  return (
    <>
      <PageHeader
        title={l("People", "মানুষজন")}
        subtitle={doctor ? l("Your patients and other people on AirSense.", "আপনার রোগী আর এয়ারসেন্সের অন্য মানুষজন।") : l("People on AirSense near your work.", "আপনার কাজের এলাকার এয়ারসেন্স ব্যবহারকারী।")}
      />
      <label className="relative mb-6 block max-w-md">
        <span className="sr-only">{l("Search by name or area", "নাম বা এলাকা দিয়ে খুঁজুন")}</span>
        <Search className="pointer-events-none absolute top-1/2 left-4 size-4 -translate-y-1/2 text-muted-foreground" />
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={l("Search by name or area", "নাম বা এলাকা দিয়ে খুঁজুন")}
          className="h-12 w-full rounded-full bg-card pr-4 pl-11 text-sm shadow-card outline-none placeholder:text-muted-foreground focus-visible:ring-2 focus-visible:ring-foreground"
        />
      </label>
      {found.length === 0 && <Panel className="text-sm text-muted-foreground">{l("No one matches that name or area.", "এই নাম বা এলাকায় কাউকে পাওয়া যায়নি।")}</Panel>}
      {mine.length > 0 && (
        <section className="mb-8">
          <h2 className="mb-3 text-sm font-semibold">{l("Your patients", "আপনার রোগী")}</h2>
          {list(mine)}
        </section>
      )}
      {others.length > 0 && (
        <section>
          {mine.length > 0 && <h2 className="mb-3 text-sm font-semibold">{l("Everyone else", "অন্যরা")}</h2>}
          {list(others)}
        </section>
      )}
    </>
  );
}

// ---------- A doctor's profile, for general users ----------

export function DoctorProfile({ id }: { id: string }) {
  const l = useL();
  const num = useNum();
  const { state } = useDemo();
  const slot = useSlotLabel();
  const doctor = (doctors.doctors as DoctorEntry[]).find((d) => d.id === id);
  const answers = accountAnswers(state.accountProfiles, "doctor", doctor?.name ?? "");
  const info = useDoctorInfo(answers, doctor);
  if (!doctor) return <Panel className="text-sm text-muted-foreground">{l("We couldn't find this doctor.", "এই ডাক্তারকে পাওয়া যায়নি।")}</Panel>;
  if (!canViewProfile(state.session?.role, "doctor")) return <NotAllowed />;
  const book = `/dashboard/consult/${doctor.id}`;
  return (
    <div className="flex flex-col gap-5">
      <BackLink href="/dashboard/doctors">{l("Doctors", "ডাক্তার")}</BackLink>
      <ProfileHero
        kind="doctor"
        photo={accountPhoto(answers)}
        name={doctor.name}
        verified={info.verified}
        verifiedLabel={l("BMDC verified", "বিএমডিসি যাচাই করা")}
        line={info.specialty}
        sub={info.qualifications}
        highlights={[
          { value: info.years !== undefined ? num(info.years) : "–", label: l("Years practising", "বছরের অভিজ্ঞতা") },
          { value: info.fee !== undefined ? l(`৳${info.fee}`, `৳${num(info.fee)}`) : "–", label: l("Per consult", "প্রতি পরামর্শ") },
          { value: info.slots[0] ? slot(info.slots[0]).split(" · ")[0] : "–", label: l("Next available", "পরের খালি দিন") },
        ]}
        actions={<BtnLink href={book}>{l("Book a consultation", "পরামর্শ বুক করুন")}</BtnLink>}
      />
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <div className="flex flex-col gap-5 lg:col-span-7">
          {info.about && (
            <Panel>
              <PanelTitle>{l("About", "পরিচিতি")}</PanelTitle>
              <p className="text-[15px] leading-relaxed">{info.about}</p>
            </Panel>
          )}
          <Panel className="flex flex-col gap-4">
            <PanelTitle className="mb-0">{l("Practice", "চেম্বার")}</PanelTitle>
            <ul className="flex flex-col gap-3 text-sm">
              {info.place && <Row icon={MapPin}>{info.place}</Row>}
              {info.schedule && <Row icon={CalendarDays}>{info.schedule}</Row>}
            </ul>
            <div className="flex flex-wrap gap-1.5">
              {info.modes.map((m) => <Tag key={m}>{m}</Tag>)}
              {info.languages.length > 0 && <Tag>{info.languages.join(" · ")}</Tag>}
              {info.participating && <Pill tone="leaf">{l("Free follow-up with green points", "গ্রিন পয়েন্টে বিনামূল্যে ফলো-আপ")}</Pill>}
            </div>
          </Panel>
        </div>
        <div className="flex flex-col gap-5 lg:col-span-5">
          {info.slots.length > 0 && (
            <Panel className="flex flex-col gap-4">
              <PanelTitle className="mb-0">{l("Next available", "পরের খালি সময়")}</PanelTitle>
              <ul className="flex flex-col gap-2">
                {info.slots.map((s) => (
                  <li key={s}>
                    <Link href={book} className="flex items-center justify-between gap-3 rounded-2xl bg-muted/60 px-4 py-3 text-sm font-medium transition-colors hover:bg-muted">
                      {slot(s)} <ArrowRight className="size-4" />
                    </Link>
                  </li>
                ))}
              </ul>
            </Panel>
          )}
        </div>
      </div>
    </div>
  );
}

// ---------- An organization's profile, for general users ----------

export function OrgProfile({ id, base }: { id: string; base: string }) {
  const l = useL();
  const num = useNum();
  const { lang } = useI18n();
  const { state } = useDemo();
  const opt = useOptionLabel();
  const events = useAllEvents();
  const home = useHome(base);
  const org = EVENT_ORGS[id];
  if (!org) return <Panel className="text-sm text-muted-foreground">{l("We couldn't find this organization.", "এই সংস্থাকে পাওয়া যায়নি।")}</Panel>;
  if (!canViewProfile(state.session?.role, "org")) return <NotAllowed />;
  const answers = socialOrgAnswers(state, id);
  const kind = answers.kind ? opt("org", "kind", answers.kind) : tx(l, org.kind);
  const about = typeof answers.about === "string" && answers.about.trim() ? answers.about : tx(l, org.about);
  const work = (Array.isArray(answers.work) ? (answers.work as string[]) : []).map((v) => opt("org", "work", v));
  const areas = (Array.isArray(answers.areas) ? (answers.areas as string[]) : []).map((v) => placeName(v, lang));
  const contact = answers.contact as Contact | undefined;
  const upcoming = listEvents(events, { home, radiusKm: 1000 }).filter((x) => x.ev.org === id);
  const volunteers = typeof answers.volunteers === "number" ? answers.volunteers : org.helpers;
  return (
    <div className="flex flex-col gap-5">
      <BackLink href={`${base}/events`}>{l("Events", "ইভেন্ট")}</BackLink>
      <ProfileHero
        kind="org"
        photo={accountPhoto(answers)}
        name={tx(l, org)}
        verified={org.verified}
        verifiedLabel={l("Verified organization", "যাচাই করা সংস্থা")}
        line={kind}
        sub={areas.length ? areas.join(", ") : undefined}
        highlights={[
          { value: num(upcoming.length), label: l("Upcoming events", "আসন্ন ইভেন্ট") },
          { value: num(org.pastEvents), label: l("Past events", "আগের ইভেন্ট") },
          { value: num(volunteers.toLocaleString("en-US")), label: l("Volunteers", "স্বেচ্ছাসেবী") },
        ]}
        actions={contact?.phone || org.contact ? (
          <a href={`tel:${(contact?.phone ?? org.contact).replace(/[^\d+]/g, "")}`} className={btnClass("secondary")}>
            <Phone /> {l("Call", "কল করুন")}
          </a>
        ) : undefined}
      />
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <div className="flex flex-col gap-5 lg:col-span-7">
          <Panel className="flex flex-col gap-4">
            <PanelTitle className="mb-0">{l("About", "পরিচিতি")}</PanelTitle>
            <p className="text-[15px] leading-relaxed">{about}</p>
            {work.length > 0 && <div className="flex flex-wrap gap-1.5">{work.map((w) => <Tag key={w}>{w}</Tag>)}</div>}
          </Panel>
        </div>
        <div className="flex flex-col gap-5 lg:col-span-5">
          <Panel className="flex flex-col gap-4">
            <PanelTitle className="mb-0">{l("Contact", "যোগাযোগ")}</PanelTitle>
            <ul className="flex flex-col gap-3 text-sm">
              <Row icon={Phone}>{contact?.phone ? [contact.name, contact.phone].filter(Boolean).join(" · ") : org.contact}</Row>
              {areas.length > 0 && <Row icon={MapPin}>{areas.join(", ")}</Row>}
            </ul>
          </Panel>
        </div>
      </div>
      {upcoming.length > 0 && (
        <section>
          <h2 className="mb-4 text-xl font-semibold tracking-tight">{l("Upcoming events", "আসন্ন ইভেন্ট")}</h2>
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3">
            {upcoming.map((x) => <EventCard key={x.ev.id} item={x} base={base} />)}
          </div>
        </section>
      )}
    </div>
  );
}
