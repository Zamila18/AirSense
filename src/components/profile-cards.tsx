"use client";

// How other people see an account (owner, 4 Dec 2026, "See how others see you"): the doctor card in
// Talk to a doctor, the host card on community events, and a school's or employer's card on alerts.
// The same cards show on those pages and as the preview on each account's Profile page.
import { BadgeCheck, CalendarDays, Clock, HeartPulse, Languages, MapPin, Phone, Users, Video, Wallet } from "lucide-react";
import { BtnLink, Card, Pill, btnClass } from "@/components/kit";
import { Avatar } from "@/components/avatar";
import { useI18n, useL, useNum } from "@/lib/i18n";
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
  specialty: string;
  languages: string[];
  fee: number;
  participating: boolean;
  about: string;
}

const LANG_BN: Record<string, string> = { Bangla: "বাংলা", English: "ইংরেজি" };

/** The card patients see in Talk to a doctor */
export function DoctorCard({ name, answers, doctor, preview, className }: {
  name: string;
  answers: Answers;
  doctor?: DoctorEntry;
  /** On the doctor's own Profile page: the button does nothing */
  preview?: boolean;
  className?: string;
}) {
  const l = useL();
  const { lang } = useI18n();
  const num = useNum();
  const opt = useOptionLabel();
  const specialty = answers.specialty ? opt("doctor", "specialty", answers.specialty) : doctor ? l(doctor.specialty, doctor.specialty) : undefined;
  const languages = answers.languages
    ? list(answers.languages).map((v) => opt("doctor", "languages", v))
    : (doctor?.languages ?? []).map((v) => (lang === "bn" ? (LANG_BN[v] ?? v) : v));
  const fee = typeof answers.fee === "number" ? answers.fee : doctor?.fee;
  const participating = answers.greenPoints ? answers.greenPoints === "yes" : !!doctor?.participating;
  const about = str(answers.bio) ?? doctor?.about;
  const place = [str(answers.practice), str(answers.area) && placeName(answers.area as string, lang)].filter(Boolean).join(", ");
  const consult = list(answers.consult).map((v) => opt("doctor", "consult", v));
  const days = list(answers.days).map((v) => opt("doctor", "days", v));
  const hours = answers.hours as Hours | undefined;
  const when = [days.join(", "), hours?.from && hours?.to ? `${num(hours.from)}–${num(hours.to)}` : ""].filter(Boolean).join(" · ");
  const button = l("See times and book", "সময় দেখে বুক করুন");

  return (
    <Card className={cn("flex h-full flex-col gap-4", className)}>
      <div className="flex items-center gap-4">
        <Avatar src={accountPhoto(answers)} name={name} className="size-14 text-base" />
        <div className="min-w-0">
          <div className="font-semibold">{name}</div>
          {specialty && <div className="text-sm text-muted-foreground">{specialty}</div>}
        </div>
      </div>
      {participating && (
        <div className="flex flex-wrap gap-1.5">
          <Pill tone="leaf">{l("Participating doctor", "অংশগ্রহণকারী ডাক্তার")}</Pill>
        </div>
      )}
      {about && <p className="text-sm text-muted-foreground">{about}</p>}
      <div className="flex flex-col gap-1.5 text-sm">
        {place && <Row icon={MapPin}>{place}</Row>}
        {consult.length > 0 && <Row icon={Video}>{consult.join(" · ")}</Row>}
        {when && <Row icon={CalendarDays}>{when}</Row>}
        {languages.length > 0 && <Row icon={Languages}>{languages.join(", ")}</Row>}
        {fee !== undefined && <Row icon={Wallet}>{l(`৳${fee} per video consult`, `প্রতি ভিডিও কনসাল্ট ৳${num(fee)}`)}</Row>}
      </div>
      {preview || !doctor ? (
        <span aria-disabled className={cn(btnClass("primary"), "pointer-events-none mt-auto")}>{button}</span>
      ) : (
        <BtnLink href={`/dashboard/consult/${doctor.id}`} className="mt-auto">{button}</BtnLink>
      )}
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
