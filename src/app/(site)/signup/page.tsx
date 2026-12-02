"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import { ArrowLeft, Plus, Trash2, UserPlus, CheckCircle2 } from "lucide-react";
import { Field, inputClass, Btn, Chip, Notice } from "@/components/kit";
import { AuthFrame, DemoAuthNote, ROLE_OPTIONS, parseRole, type PublicRole } from "@/components/auth";
import { useDemo, ROLE_HOME, type Medicine } from "@/lib/demo-store";
import misc from "@/data/misc.json";

const ORG_TYPES = ["City corporation", "Department of Environment", "NGO", "Clean-up partner"];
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
  // General user
  const [area, setArea] = useState(misc.areas[0]);
  const [ageBand, setAgeBand] = useState("18–39");
  const [conditions, setConditions] = useState<string[]>([]);
  const [triggers, setTriggers] = useState<string[]>([]);
  const [medicines, setMedicines] = useState<Medicine[]>([]);
  // Doctor
  const [bmdc, setBmdc] = useState("");
  const [specialty, setSpecialty] = useState(SPECIALTIES[0]);
  const [chamber, setChamber] = useState("");
  const [languages, setLanguages] = useState<string[]>(["Bangla", "English"]);
  const [fee, setFee] = useState("");
  const [participating, setParticipating] = useState(true);
  // Organization
  const [orgType, setOrgType] = useState(ORG_TYPES[0]);
  const [contactPerson, setContactPerson] = useState("");
  const [phone, setPhone] = useState("");
  const [areasCovered, setAreasCovered] = useState<string[]>([]);

  // Demo only: records name, role and contact for the admin list; no password is read or saved.
  const submit = () => {
    if (!role) return;
    const detail =
      role === "user"
        ? `${area} · ${conditions.length ? conditions.join(", ") : "No health profile"}`
        : role === "doctor"
          ? `${specialty} · BMDC ${bmdc} · awaiting verification`
          : `${orgType} · ${areasCovered.join(", ") || "No areas yet"}`;
    update((s) => ({
      ...s,
      session: { role, name },
      signups: [{ id: `new-${Date.now()}`, role, name, contact, detail, joined: "Today" }, ...s.signups],
      profile: role === "user" ? { ...s.profile, name, area, ageBand, conditions, triggers, medicines: medicines.filter((m) => m.name.trim()) } : s.profile,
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
        <DemoAuthNote />
        <p className="text-center text-sm text-muted-foreground">Already have an account? <Link href="/login" className="font-semibold text-primary">Log in</Link></p>
      </AuthFrame>
    );
  }

  const roleLabel = ROLE_OPTIONS.find((r) => r.id === role)!.label;

  return (
    <AuthFrame title={`Sign up as ${roleLabel.toLowerCase()}`} sub="Only the details we really need.">
      <button type="button" onClick={() => setRole(null)} className="-mt-2 inline-flex items-center gap-1 self-start text-sm font-medium text-primary"><ArrowLeft className="size-4" /> Change account type</button>
      <AnimatePresence mode="wait">
        <motion.form
          key={role}
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: -20 }}
          className="flex flex-col gap-4"
          onSubmit={(e) => { e.preventDefault(); submit(); }}
        >
          {role === "org" ? (
            <>
              <Field label="Organization name"><input required className={inputClass} value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Green Dhaka Volunteers" /></Field>
              <div className="flex flex-col gap-2">
                <span className="text-sm font-medium">Type</span>
                <div className="flex flex-wrap gap-2">{ORG_TYPES.map((t) => <Chip key={t} active={orgType === t} onClick={() => setOrgType(t)}>{t}</Chip>)}</div>
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Contact person"><input required className={inputClass} value={contactPerson} onChange={(e) => setContactPerson(e.target.value)} /></Field>
                <Field label="Phone"><input required className={inputClass} inputMode="tel" value={phone} onChange={(e) => setPhone(e.target.value)} /></Field>
              </div>
              <Field label="Official email"><input required type="email" className={inputClass} value={contact} onChange={(e) => setContact(e.target.value)} /></Field>
              <div className="flex flex-col gap-2">
                <span className="text-sm font-medium">Areas covered</span>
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
              <Notice>The admin team verifies your BMDC registration before you can see patients.</Notice>
            </>
          )}

          {role === "user" && (
            <>
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Area">
                  <select className={inputClass} value={area} onChange={(e) => setArea(e.target.value)}>{misc.areas.map((a) => <option key={a}>{a}</option>)}</select>
                </Field>
                <Field label="Age group">
                  <select className={inputClass} value={ageBand} onChange={(e) => setAgeBand(e.target.value)}>{misc.ageBands.map((a) => <option key={a}>{a}</option>)}</select>
                </Field>
              </div>
              <details className="group rounded-2xl border p-4">
                <summary className="cursor-pointer list-none text-sm font-semibold">
                  <span className="flex items-center justify-between">Health profile (optional) <Plus className="size-4 transition-transform group-open:rotate-45" /></span>
                </summary>
                <div className="mt-4 flex flex-col gap-4">
                  <div className="flex flex-col gap-2">
                    <span className="text-sm font-medium">Conditions</span>
                    <div className="flex flex-wrap gap-2">{misc.conditions.map((c) => <Chip key={c} active={conditions.includes(c)} onClick={() => setConditions((l) => toggle(l, c))}>{c}</Chip>)}</div>
                  </div>
                  <div className="flex flex-col gap-2">
                    <span className="text-sm font-medium">Triggers</span>
                    <div className="flex flex-wrap gap-2">{misc.triggers.map((c) => <Chip key={c} active={triggers.includes(c)} onClick={() => setTriggers((l) => toggle(l, c))}>{c}</Chip>)}</div>
                  </div>
                  <div className="flex flex-col gap-2">
                    <span className="text-sm font-medium">Prescribed medicines</span>
                    {medicines.map((m, i) => (
                      <div key={i} className="flex flex-col gap-2 rounded-xl bg-muted p-3">
                        <div className="flex gap-2">
                          <input className={inputClass} placeholder="Medicine name" value={m.name} onChange={(e) => setMedicines((l) => l.map((x, j) => (j === i ? { ...x, name: e.target.value } : x)))} />
                          <Btn variant="ghost" aria-label="Remove" onClick={() => setMedicines((l) => l.filter((_, j) => j !== i))}><Trash2 /></Btn>
                        </div>
                        <input className={inputClass} placeholder="Doctor's exact instructions" value={m.instructions} onChange={(e) => setMedicines((l) => l.map((x, j) => (j === i ? { ...x, instructions: e.target.value } : x)))} />
                        {!m.instructions.trim() && <span className="text-xs text-amber-700 dark:text-amber-300">Please confirm instructions from your prescription.</span>}
                      </div>
                    ))}
                    <Btn variant="outline" size="sm" className="self-start" onClick={() => setMedicines((l) => [...l, { name: "", instructions: "" }])}><Plus /> Add prescribed medicine</Btn>
                  </div>
                </div>
              </details>
            </>
          )}

          {/* Password field is for show: its value is never read or stored. */}
          <Field label="Password"><input type="password" className={inputClass} placeholder="••••••••" autoComplete="off" /></Field>
          <Btn type="submit" size="lg"><UserPlus /> Create account</Btn>
          <DemoAuthNote />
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
