"use client";

// How other people see an account (owner, 4 Dec 2026, "See how others see you"): the doctor card in
// Talk to a doctor, the host card on community events, and a school's or employer's card on alerts.
// The same cards show on those pages and as the preview on each account's Profile page.
import Link from "next/link";
import { BadgeCheck, Clock, HeartPulse, MapPin, Phone, Users } from "lucide-react";
import { BtnLink, Card, Pill, btnClass } from "@/components/kit";
import { Avatar } from "@/components/avatar";
import { useDates, useI18n, useL, useNum } from "@/lib/i18n";
import { useDemo } from "@/lib/demo-store";
import { doctorStatus, isParticipating } from "@/lib/accounts";
import { formatTime } from "@/lib/notices";
import { accountPhoto, questionById, type Answers, type Contact, type Hours, type SetupRole } from "@/lib/account-setup";
import { placeLabel, placeName } from "@/lib/locations";
import { cn } from "@/lib/utils";

/** An answer's option in the reader's language ("pulmonologist" → "Pulmonologist" / "বক্ষব্যাধি বিশেষজ্ঞ") */
export function useOptionLabel() {
  const { lang } = useI18n();
  return (role: SetupRole, id: string, value: unknown) => {
    const o = questionById(role, id)?.options?.[value as string];
    return o ? o[lang] : String(value ?? "");
  };
}

const str = (v: unknown) => (typeof v === "string" && v.trim() ? v.trim() : undefined);
const list = (v: unknown) => (Array.isArray(v) ? (v as string[]) : []);

function Row({ icon: Icon, children }: { icon: React.ComponentType<{ className?: string }>; children: React.ReactNode }) {
  return (
    <span className="flex items-start gap-2">
      <Icon className="mt-0.5 size-4 shrink-0 text-muted-foreground" /> <span className="min-w-0">{children}</span>
    </span>
  );
}

/** A doctor from data/doctors.json, for doctors who have no saved profile */
export interface DoctorEntry {
  id: string;
  name: string;
  /** @username, picked at sign-up */
  username?: string;
  specialty: string;
  qualifications?: string;
  experience?: number;
  languages: string[];
  fee: number;
  participating: boolean;
  about: string;
  /** "Fri 4 Dec · 10:00 AM" */
  slots?: string[];
}

const LANG_BN: Record<string, string> = { Bangla: "বাংলা", English: "ইংরেজি" };

/** "Fri 4 Dec · 10:00 AM" → "শুক্র, ৪ ডিসেম্বর · সকাল ১০টা" in Bangla */
export function useSlotLabel() {
  const { lang } = useI18n();
  const dates = useDates();
  return (slot: string) => {
    const m = /^(\w{3}) (\d{1,2} \w{3}) · (\d{1,2}):(\d{2}) (AM|PM)$/.exec(slot);
    if (lang !== "bn" || !m) return slot;
    const h = (Number(m[3]) % 12) + (m[5] === "PM" ? 12 : 0);
    return `${dates.day(m[1])}, ${dates.date(m[2])} · ${formatTime(`${h}:${m[4]}`, "bn")}`;
  };
}

/** A slim grey tag: "Video consult", "Bangla · English" */
export function Tag({ children }: { children: React.ReactNode }) {
  return <span className="rounded-full bg-muted px-2.5 py-1 text-xs font-medium">{children}</span>;
}

/** What patients see about a doctor: their own answers first, else the sample doctor's (doctors.json) */
export function useDoctorInfo(answers: Answers, doctor?: DoctorEntry) {
  const l = useL();
  const { lang } = useI18n();
  const num = useNum();
  const opt = useOptionLabel();
  const { state } = useDemo();
  const sampleSpecialty = Object.values(questionById("doctor", "specialty")?.options ?? {}).find((o) => o.en === doctor?.specialty);
  const consult = list(answers.consult).map((v) => opt("doctor", "consult", v));
  const days = list(answers.days).map((v) => opt("doctor", "days", v));
  const hours = answers.hours as Hours | undefined;
  return {
    specialty: answers.specialty ? opt("doctor", "specialty", answers.specialty) : (sampleSpecialty?.[lang] ?? doctor?.specialty),
    years: typeof answers.experience === "number" ? answers.experience : doctor?.experience,
    qualifications: str(answers.qualifications) ?? doctor?.qualifications,
    languages: answers.languages
      ? list(answers.languages).map((v) => opt("doctor", "languages", v))
      : (doctor?.languages ?? []).map((v) => (lang === "bn" ? (LANG_BN[v] ?? v) : v)),
    fee: typeof answers.fee === "number" ? answers.fee : doctor?.fee,
    participating: answers.greenPoints ? answers.greenPoints === "yes" : doctor ? isParticipating(`d-${doctor.id}`, state) : false,
    verified: !!doctor && doctorStatus(`d-${doctor.id}`, state) === "verified",
    about: str(answers.bio) ?? doctor?.about,
    place: [str(answers.practice), str(answers.area) && placeName(answers.area as string, lang)].filter(Boolean).join(", "),
    /** How the doctor consults; the sample doctors all do video */
    modes: consult.length ? consult : doctor ? [l("Video consult", "ভিডিও কনসাল্ট")] : [],
    schedule: [days.join(", "), hours?.from && hours?.to ? `${num(hours.from)}–${num(hours.to)}` : ""].filter(Boolean).join(" · "),
    slots: doctor?.slots ?? [],
  };
}

/**
 * The card patients see in Talk to a doctor (owner, 5 Dec 2026: "more professional and user
 * friendly"): who the doctor is and why to trust them at the top, then what the visit is like,
 * and the next free time and the fee together above the one button.
 */
export function DoctorCard({ name, answers, doctor, preview, noAction, className }: {
  name: string;
  answers: Answers;
  doctor?: DoctorEntry;
  /** On the doctor's own Profile page: the button does nothing */
  preview?: boolean;
  /** Inside the setup popup: no button, so it isn't mistaken for the popup's own */
  noAction?: boolean;
  className?: string;
}) {
  const l = useL();
  const num = useNum();
  const slot = useSlotLabel();
  const { specialty, years, qualifications, languages, fee, participating, verified, about, place, modes: tags, schedule, slots } = useDoctorInfo(answers, doctor);
  const next = slots[0];
  const button = l("Book a consultation", "পরামর্শ বুক করুন");
  // Patients open the doctor's profile from the photo and name (owner, 5 Dec 2026)
  const profile = !preview && !noAction && doctor ? `/dashboard/doctors/${doctor.id}` : undefined;

  return (
    <Card className={cn("flex flex-col gap-4", !noAction && "h-full", className)}>
      <div className="flex items-start gap-4">
        {profile ? (
          <Link href={profile} aria-hidden tabIndex={-1} className="shrink-0">
            <Avatar src={accountPhoto(answers)} name={name} className="size-16 text-lg ring-1 ring-foreground/10" />
          </Link>
        ) : (
          <Avatar src={accountPhoto(answers)} name={name} className="size-16 shrink-0 text-lg ring-1 ring-foreground/10" />
        )}
        <div className="min-w-0 pt-0.5">
          <div className="flex items-center gap-1.5">
            {profile ? (
              <Link href={profile} className="truncate text-base font-semibold">{name}</Link>
            ) : (
              <span className="truncate text-base font-semibold">{name}</span>
            )}
            {verified && (
              <span title={l("BMDC verified", "বিএমডিসি যাচাই করা")} className="shrink-0">
                <BadgeCheck aria-label={l("BMDC verified", "বিএমডিসি যাচাই করা")} className="size-4 text-primary" />
              </span>
            )}
          </div>
          {(specialty || years !== undefined) && (
            <div className="text-sm">
              {[specialty, years !== undefined && l(`${years} years`, `${num(years)} বছর`)].filter(Boolean).join(" · ")}
            </div>
          )}
          {qualifications && <div className="truncate text-xs text-muted-foreground">{qualifications}</div>}
        </div>
      </div>

      {(place || about) && (
        <div className="flex flex-col gap-1.5 text-sm">
          {place && (
            <span className="flex items-start gap-1.5 text-muted-foreground">
              <MapPin className="mt-0.5 size-4 shrink-0" /> <span className="min-w-0">{place}</span>
            </span>
          )}
          {about && <p className="line-clamp-2 text-muted-foreground">{about}</p>}
        </div>
      )}

      {(tags.length > 0 || languages.length > 0 || participating) && (
        <div className="flex flex-wrap gap-1.5">
          {tags.map((t) => <Tag key={t}>{t}</Tag>)}
          {languages.length > 0 && <Tag>{languages.join(" · ")}</Tag>}
          {participating && <Pill tone="leaf">{l("Free follow-up with green points", "গ্রিন পয়েন্টে বিনামূল্যে ফলো-আপ")}</Pill>}
        </div>
      )}

      <div className={cn("flex flex-col gap-3 border-t border-border pt-4", !noAction && "mt-auto")}>
        <div className="flex items-end justify-between gap-3">
          {next || schedule ? (
            <div className="min-w-0">
              <div className="text-xs text-muted-foreground">{next ? l("Next available", "পরের খালি সময়") : l("Consults", "রোগী দেখেন")}</div>
              <div className="text-sm font-medium">{next ? slot(next) : schedule}</div>
            </div>
          ) : <span />}
          {fee !== undefined && (
            <div className="shrink-0 text-right">
              <div className="text-xl font-semibold tabular-nums">{l(`৳${fee.toLocaleString("en-US")}`, `৳${num(fee.toLocaleString("en-US"))}`)}</div>
              <div className="text-xs text-muted-foreground">{l("per consult", "প্রতি পরামর্শ")}</div>
            </div>
          )}
        </div>
        {noAction ? null : preview || !doctor ? (
          <span aria-disabled className={cn(btnClass("primary"), "pointer-events-none w-full")}>{button}</span>
        ) : (
          <BtnLink href={`/dashboard/consult/${doctor.id}`} className="w-full">{button}</BtnLink>
        )}
      </div>
    </Card>
  );
}

/** "Meet your host" on a community event */
export function HostCard({ name, answers, verified, className }: { name: string; answers: Answers; verified?: boolean; className?: string }) {
  const l = useL();
  const num = useNum();
  const { lang } = useI18n();
  const opt = useOptionLabel();
  const kind = answers.kind ? opt("org", "kind", answers.kind) : undefined;
  const volunteers = typeof answers.volunteers === "number" ? l(`${answers.volunteers.toLocaleString("en-US")} volunteers`, `${num(answers.volunteers.toLocaleString("en-US"))} জন স্বেচ্ছাসেবী`) : undefined;
  const work = list(answers.work).map((v) => opt("org", "work", v));
  const areas = list(answers.areas).map((v) => placeName(v, lang));
  const contact = answers.contact as Contact | undefined;
  return (
    <Card className={cn("flex flex-col gap-4", className)}>
      <div className="flex items-center gap-4">
        <Avatar src={accountPhoto(answers)} name={name} className="size-14 text-base" />
        <div className="min-w-0">
          <span className="flex items-center gap-1 text-base font-semibold">
            <span className="truncate">{name}</span>
            {verified && <BadgeCheck aria-label={l("Verified organization", "যাচাই করা সংস্থা")} className="size-3.5 shrink-0" />}
          </span>
          {(kind || volunteers) && <p className="text-xs text-muted-foreground">{[kind, volunteers].filter(Boolean).join(" · ")}</p>}
        </div>
      </div>
      {str(answers.about) && <p className="text-sm text-muted-foreground">{str(answers.about)}</p>}
      {work.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {work.map((w) => <Pill key={w}>{w}</Pill>)}
        </div>
      )}
      <div className="flex flex-col gap-1.5 text-sm">
        {areas.length > 0 && <Row icon={MapPin}>{areas.join(", ")}</Row>}
        {contact?.phone && <Row icon={Phone}>{[contact.name, contact.phone].filter(Boolean).join(" · ")}</Row>}
      </div>
    </Card>
  );
}

/** A school or employer as its members and parents see it on alerts */
export function InstitutionCard({ name, answers, className }: { name: string; answers: Answers; className?: string }) {
  const l = useL();
  const num = useNum();
  const { lang } = useI18n();
  const opt = useOptionLabel();
  const type = answers.type ? opt("institution", "type", answers.type) : undefined;
  const area = str(answers.area) ? placeLabel(answers.area as string, lang) : undefined;
  const hours = answers.hours as Hours | undefined;
  const contact = answers.healthContact as Contact | undefined;
  const school = ["school", "college", "university"].includes(answers.type as string);
  return (
    <Card className={cn("flex flex-col gap-4", className)}>
      <div className="flex items-center gap-4">
        <Avatar src={accountPhoto(answers)} name={name} className="size-14 text-base" />
        <div className="min-w-0">
          <div className="truncate text-base font-semibold">{name}</div>
          {(type || area) && <p className="text-xs text-muted-foreground">{[type, area].filter(Boolean).join(" · ")}</p>}
        </div>
      </div>
      <div className="flex flex-col gap-1.5 text-sm">
        {str(answers.address) && <Row icon={MapPin}>{str(answers.address)}</Row>}
        {hours?.from && hours?.to && <Row icon={Clock}>{`${num(hours.from)}–${num(hours.to)}`}</Row>}
        {typeof answers.people === "number" && (
          <Row icon={Users}>
            {school
              ? l(`${answers.people.toLocaleString("en-US")} students`, `${num(answers.people.toLocaleString("en-US"))} জন শিক্ষার্থী`)
              : l(`${answers.people.toLocaleString("en-US")} workers`, `${num(answers.people.toLocaleString("en-US"))} জন কর্মী`)}
          </Row>
        )}
        {contact?.phone && <Row icon={HeartPulse}>{[contact.name, contact.phone].filter(Boolean).join(" · ")}</Row>}
      </div>
    </Card>
  );
}
