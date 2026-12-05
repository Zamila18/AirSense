"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import { ArrowLeft, UserPlus, CheckCircle2 } from "lucide-react";
import { Field, inputClass, Btn } from "@/components/kit";
import { AuthFrame, ROLE_OPTIONS, RoleSubChoice, parseRole, tabOf, type PublicRole } from "@/components/auth";
import { useDemo, ROLE_HOME, ROLE_LABEL, newPatient } from "@/lib/demo-store";
import { accountKey, isSetupRole } from "@/lib/account-setup";
import { normalizeUsername, suggestUsername, usernameProblem } from "@/lib/username";
import { cn } from "@/lib/utils";

function SignupForm() {
  const router = useRouter();
  const params = useSearchParams();
  const { state, update } = useDemo();
  const initial = params.get("as");
  const [role, setRole] = useState<PublicRole | null>(initial ? parseRole(initial) : null);

  // Shared
  const [name, setName] = useState("");
  const [contact, setContact] = useState("");
  // Every account picks a username; people find each other by it (owner, 5 Dec 2026)
  const [username, setUsername] = useState("");
  const [checkName, setCheckName] = useState(false);
  const problem = usernameProblem(username, state.signups.flatMap((a) => (a.username ? [a.username] : [])));
  // Said as soon as there is enough to judge, or when they leave the field or press Create
  const showProblem = !!problem && (checkName || username.length >= 3);
  // Doctor
  const [bmdc, setBmdc] = useState("");

  // Demo only: records name, role and contact for the admin list; no password is read or saved.
  // Everything else is asked in a popup on the dashboard, one question per screen (owner, 3 and
  // 4 Dec 2026): a patient's health questions, and a doctor's, school's, employer's or
  // organization's profile questions (data/account-setup.json). The forms ask for the account only.
  const submit = () => {
    if (!role) return;
    if (problem) {
      setCheckName(true);
      return;
    }
    const handle = normalizeUsername(username);
    const id = `new-${Date.now()}`;
    const detail =
      role === "user"
        ? "Health profile not set up yet"
        : role === "parent"
          ? "Parent · no child linked yet"
          : role === "doctor"
            ? `BMDC ${bmdc} · awaiting verification`
            : "Profile not set up yet";
    update((s) => ({
      ...s,
      // An organization account belongs to one organization. Until the setup popup asks its type, a
      // school or employer opens the school's sample data, and a social-service organization the city team's.
      session: { role, name, username: handle, org: role === "institution" ? "gv" : role === "org" ? "o-waste" : undefined },
      signups: [{ id, role, name, username: handle, contact, detail, joined: "Today" }, ...s.signups],
      ...(role === "user" ? newPatient(name, id) : {}),
      ...(isSetupRole(role) ? { setup: { role, at: "intro" as const }, accountProfiles: { ...s.accountProfiles, [accountKey(role, name)]: {} } } : {}),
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
              <Field label="Official email"><input required type="email" className={inputClass} value={contact} onChange={(e) => setContact(e.target.value)} placeholder="name@organization.org" /></Field>
            </>
          ) : (
            <>
              <Field label="Full name"><input required className={inputClass} value={name} onChange={(e) => setName(e.target.value)} placeholder={role === "doctor" ? "Dr. …" : ""} /></Field>
              {role === "doctor" ? (
                <Field label="Email"><input required type="email" className={inputClass} value={contact} onChange={(e) => setContact(e.target.value)} placeholder="you@example.com" /></Field>
              ) : (
                <Field label="Phone or email"><input required className={inputClass} value={contact} onChange={(e) => setContact(e.target.value)} /></Field>
              )}
            </>
          )}

          <Field label="Username">
            <span className="relative block">
              <span aria-hidden className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-sm text-muted-foreground">@</span>
              <input
                required
                className={cn(inputClass, "pl-8", showProblem && "border-red-600 focus:border-red-600")}
                value={username}
                onChange={(e) => setUsername(e.target.value.replace(/\s+/g, "").replace(/^@+/, "").toLowerCase())}
                onBlur={() => setCheckName(username !== "")}
                placeholder={suggestUsername(name) || (isOrg ? "greendhaka" : "nadia.rahman")}
                autoCapitalize="none"
                autoComplete="username"
                spellCheck={false}
                maxLength={20}
                aria-invalid={showProblem}
              />
            </span>
            {showProblem && (
              <span role="alert" className="text-xs text-red-600">
                {problem === "taken" ? `@${normalizeUsername(username)} is taken. Try another.` : "Use 3 to 20 letters, numbers, dots or underscores, starting with a letter."}
              </span>
            )}
          </Field>

          {role === "doctor" && (
            <Field label="BMDC registration number"><input required className={inputClass} value={bmdc} onChange={(e) => setBmdc(e.target.value)} placeholder="A-12345" /></Field>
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
