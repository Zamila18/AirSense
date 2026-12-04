"use client";

import { ShieldCheck, BadgeCheck, XCircle, Clock, Gift, Stethoscope } from "lucide-react";
import { Card, CardTitle, PageHeader, Pill, Btn, Notice, Stagger, StaggerItem } from "@/components/kit";
import { useDemo } from "@/lib/demo-store";
import { allAccounts, doctorStatus, isParticipating } from "@/lib/accounts";
import data from "@/data/accounts.json";

export default function AdminDoctorsPage() {
  const { state, update } = useDemo();
  const doctors = allAccounts(state).filter((a) => a.role === "doctor");
  const pending = doctors.filter((d) => doctorStatus(d.id, state) === "pending");
  const verified = doctors.filter((d) => doctorStatus(d.id, state) === "verified");

  const decide = (id: string, ok: boolean) =>
    update((s) => ({
      ...s,
      admin: {
        ...s.admin,
        approvedDoctors: ok ? [...s.admin.approvedDoctors.filter((x) => x !== id), id] : s.admin.approvedDoctors.filter((x) => x !== id),
        rejectedDoctors: ok ? s.admin.rejectedDoctors.filter((x) => x !== id) : [...s.admin.rejectedDoctors.filter((x) => x !== id), id],
      },
    }));
  const setParticipating = (id: string, v: boolean) => update((s) => ({ ...s, admin: { ...s.admin, participating: { ...s.admin.participating, [id]: v } } }));

  return (
    <>
      <PageHeader eyebrow="Admin portal" title="Doctor verification" subtitle="Check BMDC registration before a doctor can see patients, and manage the participating-doctor programme." />
      <Stagger className="grid gap-5 lg:grid-cols-2">
        <StaggerItem>
          <Card className="h-full">
            <CardTitle icon={Clock} action={<Pill tone="warn">{pending.length} waiting</Pill>}>Waiting for verification</CardTitle>
            {pending.length === 0 ? (
              <Notice tone="leaf" icon={BadgeCheck}>All caught up. No doctors are waiting.</Notice>
            ) : (
              <ul className="flex flex-col gap-3">
                {pending.map((d) => {
                  const v = data.verification.find((x) => x.id === d.id);
                  return (
                    <li key={d.id} className="flex flex-col gap-3 rounded-2xl border p-4">
                      <div className="flex items-start gap-3">
                        <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-secondary text-primary"><Stethoscope className="size-5" /></span>
                        <div className="min-w-0 text-sm">
                          <div className="font-semibold">{d.name} <span className="font-normal text-muted-foreground">(fictional)</span></div>
                          <div className="text-muted-foreground">{d.detail}</div>
                          <div className="text-muted-foreground">{v?.chamber ?? "Chamber not given"} · submitted {v?.submitted ?? d.joined}</div>
                        </div>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        <Btn size="sm" onClick={() => decide(d.id, true)}><BadgeCheck /> Verify</Btn>
                        <Btn size="sm" variant="outline" onClick={() => decide(d.id, false)}><XCircle /> Reject</Btn>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
            <p className="mt-4 text-xs text-muted-foreground">In the real service, the BMDC number is checked against the official register. Here, verification is a demo button.</p>
          </Card>
        </StaggerItem>

        <StaggerItem>
          <Card className="h-full">
            <CardTitle icon={ShieldCheck} action={<Pill tone="leaf">{verified.length} verified</Pill>}>Verified doctors</CardTitle>
            <ul className="flex flex-col gap-3">
              {verified.map((d) => {
                const on = isParticipating(d.id, state);
                return (
                  <li key={d.id} className="flex items-center justify-between gap-3 rounded-2xl border p-4 text-sm">
                    <div className="min-w-0">
                      <div className="font-semibold">{d.name}</div>
                      <div className="truncate text-muted-foreground">{d.detail}</div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setParticipating(d.id, !on)}
                      aria-pressed={on}
                      className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors ${on ? "border-foreground bg-ink text-ink-foreground" : "text-muted-foreground"}`}
                    >
                      <Gift className="size-3.5" /> {on ? "Participating" : "Not participating"}
                    </button>
                  </li>
                );
              })}
            </ul>
            <p className="mt-4 text-xs text-muted-foreground">Participating doctors accept green points for free follow-ups, funded by partner clinics.</p>
          </Card>
        </StaggerItem>
      </Stagger>
    </>
  );
}
