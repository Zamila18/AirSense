"use client";

import { User, Stethoscope, Building2, Info } from "lucide-react";
import { Logo } from "@/components/Logo";
import { Segmented } from "@/components/kit";
import { HeroPanel, DarkCard } from "@/components/site";
import type { Role } from "@/lib/demo-store";
import { cn } from "@/lib/utils";

export type PublicRole = Exclude<Role, "admin">;
/** The three sign-in tabs (owner, 4 Dec 2026): a parent signs in under User, a school or employer under Organization. */
export type RoleTab = "user" | "doctor" | "org";

export const tabOf = (r: PublicRole): RoleTab => (r === "parent" ? "user" : r === "institution" ? "org" : r);

export const ROLE_OPTIONS: { id: RoleTab; label: string; sub: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: "user", label: "General user", sub: "For you or your family", icon: User },
  { id: "doctor", label: "Doctor", sub: "Guide patients' breathing plans", icon: Stethoscope },
  { id: "org", label: "Organization", sub: "Schools, employers, city teams and clean-up partners", icon: Building2 },
];

export function parseRole(v: string | null): PublicRole {
  return v === "doctor" || v === "org" || v === "parent" || v === "institution" ? v : "user";
}

/**
 * Under the tabs: User asks "I'm a parent or guardian"; Organization asks "School or employer" or
 * "Social-service org" (owner, 4 Dec 2026). Doctors have no sub-choice.
 */
export function RoleSubChoice({ value, onChange }: { value: PublicRole; onChange: (r: PublicRole) => void }) {
  const tab = tabOf(value);
  if (tab === "user") {
    return (
      <label className="flex items-start gap-3 rounded-xl bg-muted p-3 text-sm">
        <input type="checkbox" className="mt-0.5 size-5 accent-[var(--primary)]" checked={value === "parent"} onChange={(e) => onChange(e.target.checked ? "parent" : "user")} />
        <span><span className="font-medium">I&apos;m a parent or guardian</span><br /><span className="text-muted-foreground">See your child&apos;s school updates. Your own health tools stay under General user.</span></span>
      </label>
    );
  }
  if (tab === "org") {
    return (
      <Segmented
        label="Kind of organization"
        value={value as "institution" | "org"}
        onChange={onChange}
        options={[
          { value: "institution", label: "School or employer" },
          { value: "org", label: "Social-service org" },
        ]}
      />
    );
  }
  return null;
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

export function RoleTabs({ value, onChange }: { value: RoleTab; onChange: (r: RoleTab) => void }) {
  return (
    <div role="tablist" className="grid grid-cols-3 gap-1 rounded-2xl bg-muted p-1 sm:rounded-full">
      {ROLE_OPTIONS.map(({ id, label, icon: Icon }) => (
        <button
          key={id}
          type="button"
          role="tab"
          aria-selected={value === id}
          onClick={() => onChange(id)}
          className={cn("flex flex-col items-center gap-1 rounded-xl px-2 py-2.5 text-xs font-medium sm:rounded-full transition-colors sm:flex-row sm:justify-center sm:text-sm", value === id ? "bg-card text-foreground shadow-soft" : "text-muted-foreground hover:text-foreground")}
        >
          <Icon className="size-4" /> {label}
        </button>
      ))}
    </div>
  );
}

/** Two-panel frame for the sign-in pages: a dark card beside a white form, on the gradient hero panel. */
export function AuthFrame({ title, sub, children, aside }: { title: string; sub: string; children: React.ReactNode; aside?: React.ReactNode }) {
  return (
    // -mt-20 slides the panel up under the floating navbar, leaving Bevel's 0.5rem gap at the top.
    <HeroPanel className="-mt-20 pt-20">
      <div className="mx-auto grid max-w-6xl gap-6 px-4 py-10 sm:px-6 lg:grid-cols-[1fr_1.1fr] lg:py-16">
        <DarkCard className="hidden p-10 lg:flex lg:flex-col lg:justify-between">
          <div className="relative">
            <Logo />
          </div>
          <div className="relative flex flex-col gap-4">
            {aside ?? (
              <>
                <p className="text-subtitle">Same air. Different risk. Know yours.</p>
                <p className="text-muted-foreground">Personal air-health for Dhaka, with doctors and city teams on the same page.</p>
              </>
            )}
            <div className="flex flex-wrap gap-2 pt-2">
              <span className="rounded-full bg-white/10 px-3 py-1.5 text-xs font-medium ring-1 ring-white/15">AQI 140 · Mohammadpur</span>
              <span className="rounded-full bg-white/10 px-3 py-1.5 text-xs font-medium ring-1 ring-white/15">Asthma: Severe (210)</span>
            </div>
          </div>
        </DarkCard>
        <div className="flex flex-col gap-6 rounded-[1.5rem] bg-card p-6 shadow-card sm:p-10">
          <div>
            <h1 className="text-subtitle">{title}</h1>
            <p className="mt-2 text-muted-foreground">{sub}</p>
          </div>
          {children}
        </div>
      </div>
    </HeroPanel>
  );
}
