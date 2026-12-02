"use client";

import { User, Stethoscope, Building2, Info } from "lucide-react";
import { Logo } from "@/components/Logo";
import { SampleDataBadge } from "@/components/SampleDataBadge";
import type { Role } from "@/lib/demo-store";
import { cn } from "@/lib/utils";

export type PublicRole = Exclude<Role, "admin">;

export const ROLE_OPTIONS: { id: PublicRole; label: string; sub: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: "user", label: "General user", sub: "For you or your family", icon: User },
  { id: "doctor", label: "Doctor", sub: "Guide patients' breathing plans", icon: Stethoscope },
  { id: "org", label: "Organization", sub: "City teams and clean-up partners", icon: Building2 },
];

export function parseRole(v: string | null): PublicRole {
  return v === "doctor" || v === "org" ? v : "user";
}

/** Required on every sign-in form: CLAUDE.md 0.4 allows no auth logic in Round 1. */
export function DemoAuthNote() {
  return (
    <div className="flex items-start gap-2 rounded-xl bg-secondary p-3 text-xs text-secondary-foreground">
      <Info className="mt-0.5 size-3.5 shrink-0" />
      Demo: no real account is created and no password is checked or saved. Any details will open the demo dashboard.
    </div>
  );
}

export function RoleTabs({ value, onChange }: { value: PublicRole; onChange: (r: PublicRole) => void }) {
  return (
    <div role="tablist" className="grid grid-cols-3 gap-1 rounded-2xl bg-muted p-1">
      {ROLE_OPTIONS.map(({ id, label, icon: Icon }) => (
        <button
          key={id}
          type="button"
          role="tab"
          aria-selected={value === id}
          onClick={() => onChange(id)}
          className={cn("flex flex-col items-center gap-1 rounded-xl px-2 py-2.5 text-xs font-medium transition-colors sm:flex-row sm:justify-center sm:text-sm", value === id ? "bg-card text-foreground shadow-soft" : "text-muted-foreground hover:text-foreground")}
        >
          <Icon className="size-4" /> {label}
        </button>
      ))}
    </div>
  );
}

/** Two-panel frame for the sign-in pages. */
export function AuthFrame({ title, sub, children, aside }: { title: string; sub: string; children: React.ReactNode; aside?: React.ReactNode }) {
  return (
    <div className="mx-auto grid max-w-6xl gap-8 px-4 py-10 sm:px-6 lg:grid-cols-[1fr_1.1fr] lg:py-16">
      <div className="relative hidden overflow-hidden rounded-[2rem] bg-linear-to-br from-teal-600 to-primary p-10 text-primary-foreground lg:flex lg:flex-col lg:justify-between">
        <div className="pointer-events-none absolute -right-24 -bottom-24 size-80 rounded-full bg-white/10 blur-2xl" />
        <div className="relative [&_a]:text-white">
          <Logo />
        </div>
        <div className="relative flex flex-col gap-4">
          {aside ?? (
            <>
              <p className="text-3xl leading-tight font-semibold">Same air. Different risk. Know yours.</p>
              <p className="text-white/80">Personal air-health for Dhaka, with doctors and city teams on the same page.</p>
            </>
          )}
        </div>
        <SampleDataBadge className="relative self-start border-white/40 bg-white/15 text-white" />
      </div>
      <div className="flex flex-col gap-6 rounded-[2rem] border bg-card p-6 shadow-soft sm:p-10">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight">{title}</h1>
          <p className="mt-1 text-muted-foreground">{sub}</p>
        </div>
        {children}
      </div>
    </div>
  );
}
