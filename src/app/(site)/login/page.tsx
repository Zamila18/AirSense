"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { LogIn } from "lucide-react";
import { Field, inputClass, Btn } from "@/components/kit";
import { AuthFrame, RoleSubChoice, RoleTabs, parseRole, tabOf, type PublicRole } from "@/components/auth";
import { useDemo, withDemoPatient, ROLE_HOME, DEMO_NAMES, DEMO_ORG_ACCOUNTS, type OrgAccount } from "@/lib/demo-store";

const PLACEHOLDER: Record<PublicRole, string> = {
  user: "you@example.com",
  parent: "you@example.com",
  doctor: "you@example.com",
  institution: "name@organization.org",
  org: "name@organization.org",
};

/** Which of the organization accounts an email belongs to: a few words in the address pick it. */
const ORG_KEYWORDS: Record<string, string[]> = {
  dg: ["nilachol", "garment"],
  gv: ["greenvalley", "school"],
  "o-green": ["greendhaka", "volunteer"],
  "o-waste": ["waste", "city"],
};

function LoginForm() {
  const router = useRouter();
  const params = useSearchParams();
  const { state, update } = useDemo();
  const [role, setRole] = useState<PublicRole>(parseRole(params.get("as")));
  const [contact, setContact] = useState("");

  // Front-end only: opens the chosen dashboard and checks nothing. A patient who signed up here
  // picks their onboarding up where it stopped. One organization account is one organization.
  const signIn = () => {
    const email = contact.trim().toLowerCase();
    if (role === "user" && email === "nadia@example.com") {
      update(withDemoPatient);
    } else if (role === "institution" || role === "org") {
      const accounts: OrgAccount[] = DEMO_ORG_ACCOUNTS[role];
      const a = accounts.find((x) => x.contact === email) ?? accounts.find((x) => ORG_KEYWORDS[x.org]?.some((k) => email.includes(k))) ?? accounts[0];
      update((s) => ({ ...s, setup: null, session: { role, name: a.name, org: a.org } }));
    } else {
      const name = role === "user" ? state.profile.name || DEMO_NAMES.user : DEMO_NAMES[role];
      update((s) => ({ ...s, setup: null, session: { role, name } }));
    }
    router.push(ROLE_HOME[role]);
  };

  return (
    <AuthFrame title="Welcome back" sub="Log in to your AirSense dashboard.">
      <RoleTabs value={tabOf(role)} onChange={setRole} />
      <RoleSubChoice value={role} onChange={setRole} />
      <form className="flex flex-col gap-4" onSubmit={(e) => { e.preventDefault(); signIn(); }}>
        <Field label={tabOf(role) === "org" ? "Official email" : "Phone or email"}>
          <input className={inputClass} value={contact} onChange={(e) => setContact(e.target.value)} placeholder={PLACEHOLDER[role]} autoComplete="off" />
        </Field>
        {/* Password field is for show: its value is never read or stored. */}
        <Field label="Password">
          <input className={inputClass} type="password" placeholder="••••••••" autoComplete="off" />
        </Field>
        <Btn type="submit" size="lg" className="glaze"><LogIn /> Log in</Btn>
      </form>
      <p className="text-center text-sm text-muted-foreground">
        New here? <Link href={`/signup?as=${role}`} className="font-semibold text-primary">Create an account</Link>
      </p>
    </AuthFrame>
  );
}

export default function LoginPage() {
  return (
    <Suspense>
      <LoginForm />
    </Suspense>
  );
}
