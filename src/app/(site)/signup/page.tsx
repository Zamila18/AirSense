"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import { ArrowLeft, UserPlus, CheckCircle2 } from "lucide-react";
import { Field, inputClass, Btn, Chip } from "@/components/kit";
import { AuthFrame, ROLE_OPTIONS, RoleSubChoice, parseRole, tabOf, type PublicRole } from "@/components/auth";
import { useDemo, ROLE_HOME, ROLE_LABEL, newPatient } from "@/lib/demo-store";
import misc from "@/data/misc.json";

const ORG_TYPES = ["City corporation", "Department of Environment", "NGO", "Clean-up partner"];
const INSTITUTION_TYPES = ["School", "College", "University", "Office", "Factory", "Construction firm"];
/** Employers open the demo factory's sample data; schools, colleges and universities the demo school's */
const EMPLOYER_TYPES = ["Office", "Factory", "Construction firm"];
const SPECIALTIES = ["Pulmonologist", "Child lung specialist", "Allergy specialist", "General physician", "Internal medicine"];
const LANGS = ["Bangla", "English"];

const toggle = (list: string[], v: string) => (list.includes(v) ? list.filter((x) => x !== v) : [...list, v]);

function SignupForm() {
  const router = useRouter();
  const params = useSearchParams();
  const { update } = useDemo();
  const initial = params.get("as");
  const [role, setRole] = useState<PublicRole | null>(initial ? parseRole(initial) : null);

  // Shared
  const [name, setName] = useState("");
  const [contact, setContact] = useState("");
  // Doctor
  const [bmdc, setBmdc] = useState("");
  const [specialty, setSpecialty] = useState(SPECIALTIES[0]);
  const [chamber, setChamber] = useState("");
  const [languages, setLanguages] = useState<string[]>(["Bangla", "English"]);
  const [fee, setFee] = useState("");
  const [participating, setParticipating] = useState(true);
  // Organization
  const [orgType, setOrgType] = useState(ORG_TYPES[0]);
  const [instType, setInstType] = useState(INSTITUTION_TYPES[0]);
  const [contactPerson, setContactPerson] = useState("");
  const [phone, setPhone] = useState("");
  const [areasCovered, setAreasCovered] = useState<string[]>([]);

  // Demo only: records name, role and contact for the admin list; no password is read or saved.
  // A new patient's area, age and health questions come next, in a popup on their dashboard
  // (owner, 3 Dec 2026), so the general user form asks for the account details only.
  const submit = () => {
    if (!role) return;
    const id = `new-${Date.now()}`;
    const detail =
      role === "user"
        ? "Health profile not set up yet"
        : role === "parent"
          ? "Parent · no child linked yet"
          : role === "doctor"
            ? `${specialty} · BMDC ${bmdc} · awaiting verification`
            : `${role === "institution" ? instType : orgType} · ${areasCovered.join(", ") || "No areas yet"}`;
    update((s) => ({
      ...s,
      // An organization account belongs to one organization; its dashboard shows that kind's sample data
      session: { role, name, org: role === "institution" ? (EMPLOYER_TYPES.includes(instType) ? "dg" : "gv") : role === "org" ? (orgType === "NGO" ? "o-green" : "o-waste") : undefined },
      signups: [{ id, role, name, contact, detail, joined: "Today" }, ...s.signups],
      ...(role === "user" ? newPatient(name, id) : {}),
    }));
    router.push(ROLE_HOME[role]);
  };

  if (!role) {
    return (
      <AuthFrame title="Create your account" sub="Choose the kind of account you need.">
        <div className="flex flex-col gap-3">
          {ROLE_OPTIONS.map(({ id, label, sub, icon: Icon }) => (
            <button key={id} type="button" onClick={() => setRole(id)} className="group flex items-center gap-4 rounded-2xl border-2 border-transparent bg-muted p-4 text-left transition-colors hover:border-primary">
              <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-card text-primary shadow-soft"><Icon className="size-6" /></span>
              <span>
                <span className="block font-semibold">{label}</span>
                <span className="text-sm text-muted-foreground">{sub}</span>
              </span>
            </button>
          ))}
        </div>
        <p className="text-center text-sm text-muted-foreground">Already have an account? <Link href="/login" className="font-semibold text-primary">Log in</Link></p>
      </AuthFrame>
    );
  }

  const roleLabel = ROLE_LABEL[role];
  const isOrg = tabOf(role) === "org";
  const types = role === "institution" ? INSTITUTION_TYPES : ORG_TYPES;
  const type = role === "institution" ? instType : orgType;
  const setType = role === "institution" ? setInstType : setOrgType;

  return (
    <AuthFrame title={`Sign up as ${roleLabel.toLowerCase()}`} sub="Only the details we really need.">
      <button type="button" onClick={() => setRole(null)} className="-mt-2 inline-flex items-center gap-1 self-start text-sm font-medium text-primary"><ArrowLeft className="size-4" /> Change account type</button>
      <RoleSubChoice value={role} onChange={setRole} />
      <AnimatePresence mode="wait">
        <motion.form
          key={tabOf(role)}
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: -20 }}
          className="flex flex-col gap-4"
          onSubmit={(e) => { e.preventDefault(); submit(); }}
        >
          {isOrg ? (
            <>
              <Field label="Organization name"><input required className={inputClass} value={name} onChange={(e) => setName(e.target.value)} placeholder={role === "institution" ? "e.g. Green Valley School" : "e.g. Green Dhaka Volunteers"} /></Field>
              <div className="flex flex-col gap-2">
                <span className="text-sm font-medium">Type</span>
                <div className="flex flex-wrap gap-2">{types.map((t) => <Chip key={t} active={type === t} onClick={() => setType(t)}>{t}</Chip>)}</div>
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Contact person"><input required className={inputClass} value={contactPerson} onChange={(e) => setContactPerson(e.target.value)} /></Field>
                <Field label="Phone"><input required className={inputClass} inputMode="tel" value={phone} onChange={(e) => setPhone(e.target.value)} /></Field>
              </div>
              <Field label="Official email"><input required type="email" className={inputClass} value={contact} onChange={(e) => setContact(e.target.value)} /></Field>
              <div className="flex flex-col gap-2">
                <span className="text-sm font-medium">{role === "institution" ? "Where your sites are" : "Areas covered"}</span>
                <div className="flex flex-wrap gap-2">{misc.areas.map((a) => <Chip key={a} active={areasCovered.includes(a)} onClick={() => setAreasCovered((l) => toggle(l, a))}>{a}</Chip>)}</div>
              </div>
            </>
          ) : (
            <>
              <Field label="Full name"><input required className={inputClass} value={name} onChange={(e) => setName(e.target.value)} placeholder={role === "doctor" ? "Dr. …" : ""} /></Field>
              <Field label="Phone or email"><input required className={inputClass} value={contact} onChange={(e) => setContact(e.target.value)} /></Field>
            </>
          )}

          {role === "doctor" && (
            <>
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="BMDC registration number"><input required className={inputClass} value={bmdc} onChange={(e) => setBmdc(e.target.value)} placeholder="A-12345" /></Field>
                <Field label="Consultation fee (৳)"><input required className={inputClass} inputMode="numeric" value={fee} onChange={(e) => setFee(e.target.value)} /></Field>
              </div>
              <Field label="Specialty">
                <select className={inputClass} value={specialty} onChange={(e) => setSpecialty(e.target.value)}>{SPECIALTIES.map((s) => <option key={s}>{s}</option>)}</select>
              </Field>
              <Field label="Hospital or chamber"><input required className={inputClass} value={chamber} onChange={(e) => setChamber(e.target.value)} /></Field>
              <div className="flex flex-col gap-2">
                <span className="text-sm font-medium">Languages</span>
                <div className="flex gap-2">{LANGS.map((l) => <Chip key={l} active={languages.includes(l)} onClick={() => setLanguages((x) => toggle(x, l))}>{l}</Chip>)}</div>
              </div>
              <label className="flex items-start gap-3 rounded-xl bg-muted p-3 text-sm">
                <input type="checkbox" className="mt-0.5 size-5 accent-[var(--primary)]" checked={participating} onChange={(e) => setParticipating(e.target.checked)} />
                <span><span className="font-medium">Join as a participating doctor</span><br /><span className="text-muted-foreground">Patients can redeem green points for a free follow-up with you, funded by a partner clinic.</span></span>
              </label>
            </>
          )}

          {/* Password field is for show: its value is never read or stored. */}
          <Field label="Password"><input type="password" className={inputClass} placeholder="••••••••" autoComplete="off" /></Field>
          <Btn type="submit" size="lg" className="glaze"><UserPlus /> Create account</Btn>
        </motion.form>
      </AnimatePresence>
      <p className="flex items-center justify-center gap-1.5 text-center text-sm text-muted-foreground">
        <CheckCircle2 className="size-4 text-primary" /> Already registered? <Link href={`/login?as=${role}`} className="font-semibold text-primary">Log in</Link>
      </p>
    </AuthFrame>
  );
}

export default function SignupPage() {
  return (
    <Suspense>
      <SignupForm />
    </Suspense>
  );
}
