"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion } from "motion/react";
import { ShieldCheck, LogIn, ArrowLeft, Info } from "lucide-react";
import { Field, inputClass, Btn } from "@/components/kit";
import { ThemeToggle } from "@/components/toggles";
import { SampleDataBadge } from "@/components/SampleDataBadge";
import { useDemo, DEMO_NAMES } from "@/lib/demo-store";

/** Separate admin sign-in. Demo only: nothing is verified or stored. */
export default function AdminLoginPage() {
  const router = useRouter();
  const { update } = useDemo();
  const [adminId, setAdminId] = useState("");

  const signIn = () => {
    update((s) => ({ ...s, session: { role: "admin", name: DEMO_NAMES.admin } }));
    router.push("/admin");
  };

  return (
    <div className="relative grid min-h-dvh place-items-center overflow-hidden bg-muted/50 p-4">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(50%_40%_at_50%_0%,color-mix(in_oklch,var(--primary)_16%,transparent),transparent)]" />
      <div className="absolute top-4 right-4"><ThemeToggle /></div>
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="relative flex w-full max-w-md flex-col gap-6 rounded-[2rem] border bg-card p-8 shadow-2xl">
        <div className="flex flex-col items-center gap-3 text-center">
          <span className="grid size-14 place-items-center rounded-2xl bg-foreground text-background"><ShieldCheck className="size-7" /></span>
          <div>
            <h1 className="text-2xl font-semibold tracking-tight">AirSense BD admin portal</h1>
            <p className="text-sm text-muted-foreground">Restricted area for platform administrators.</p>
          </div>
          <SampleDataBadge />
        </div>
        <form className="flex flex-col gap-4" onSubmit={(e) => { e.preventDefault(); signIn(); }}>
          <Field label="Admin ID"><input className={inputClass} value={adminId} onChange={(e) => setAdminId(e.target.value)} placeholder="admin-demo" autoComplete="off" /></Field>
          {/* Password field is for show: its value is never read or stored. */}
          <Field label="Password"><input type="password" className={inputClass} placeholder="••••••••" autoComplete="off" /></Field>
          <Btn type="submit" size="lg" className="bg-foreground text-background hover:bg-foreground/90"><LogIn /> Sign in to admin</Btn>
        </form>
        <div className="flex items-start gap-2 rounded-xl bg-muted p-3 text-xs text-muted-foreground">
          <Info className="mt-0.5 size-3.5 shrink-0" /> Demo: no admin account exists and no password is checked or saved.
        </div>
        <Link href="/" className="inline-flex items-center justify-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"><ArrowLeft className="size-4" /> Back to the website</Link>
      </motion.div>
    </div>
  );
}
