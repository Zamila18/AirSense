"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { LogIn } from "lucide-react";
import { Field, inputClass, Btn } from "@/components/kit";
import { AuthFrame, DemoAuthNote, RoleSubChoice, RoleTabs, parseRole, tabOf, type PublicRole } from "@/components/auth";
import { useDemo, withDemoPatient, ROLE_HOME, DEMO_NAMES, ROLE_LABEL } from "@/lib/demo-store";

const DEMO_CONTACT: Record<PublicRole, string> = {
  user: "nadia@example.com",
  parent: "nusrat@example.com",
  doctor: "farhana@example.com",
  institution: "principal@greenvalley.example",
  org: "waste-team@example.org",
};

function LoginForm() {
  const router = useRouter();
  const params = useSearchParams();
  const { state, update } = useDemo();
  const [role, setRole] = useState<PublicRole>(parseRole(params.get("as")));
  const [contact, setContact] = useState("");

  // Demo only: opens the chosen dashboard. Nothing is verified. Logging in as a patient who
  // signed up here picks their onboarding up where it stopped; the demo account is always Nadia.
  const signIn = (demo = false) => {
    if (role === "user" && demo) {
      update(withDemoPatient);
    } else {
      const name = role === "user" ? state.profile.name || DEMO_NAMES.user : DEMO_NAMES[role];
      update((s) => ({ ...s, session: { role, name } }));
    }
    router.push(ROLE_HOME[role]);
  };

  return (
    <AuthFrame title="Welcome back" sub="Log in to your AirSense dashboard.">
      <RoleTabs value={tabOf(role)} onChange={setRole} />
      <RoleSubChoice value={role} onChange={setRole} />
      <form className="flex flex-col gap-4" onSubmit={(e) => { e.preventDefault(); signIn(); }}>
        <Field label={tabOf(role) === "org" ? "Official email" : "Phone or email"}>
          <input className={inputClass} value={contact} onChange={(e) => setContact(e.target.value)} placeholder={DEMO_CONTACT[role]} autoComplete="off" />
        </Field>
        {/* Password field is for show: its value is never read or stored. */}
        <Field label="Password">
          <input className={inputClass} type="password" placeholder="••••••••" autoComplete="off" />
        </Field>
        <Btn type="submit" size="lg" className="glaze"><LogIn /> Log in</Btn>
        <Btn variant="outline" onClick={() => { setContact(DEMO_CONTACT[role]); signIn(true); }}>
          Use the demo {ROLE_LABEL[role].toLowerCase()} account
        </Btn>
      </form>
      <DemoAuthNote />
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
