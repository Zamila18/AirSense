"use client";

import { useState } from "react";
import { User, Pill as PillIcon, Bell, Languages, Link2, Trash2, Plus, RotateCcw, Moon, ShieldAlert } from "lucide-react";
import { Card, CardTitle, PageHeader, Pill, Btn, Chip, Field, inputClass, Notice, Stagger, StaggerItem } from "@/components/kit";
import { useI18n } from "@/lib/i18n";
import { useDemo, INITIAL_STATE } from "@/lib/demo-store";
import { emptyProfile } from "@/lib/profile";
import { HealthProfileCard } from "@/components/health";
import misc from "@/data/misc.json";

const NOTIFICATIONS: { id: string; label: string; sub: string }[] = [
  { id: "poorAir", label: "Poor-air warnings", sub: "When your Danger Meter reaches High or above" },
  { id: "carry", label: "“Carry” reminders", sub: "e.g. check your inhaler is in your bag" },
  { id: "take", label: "“Take” reminders", sub: "Only from your recorded prescription" },
  { id: "checkIn", label: "Daily check-in", sub: "One gentle reminder each morning" },
  { id: "plan", label: "Breathing plan updates", sub: "Doctor feedback and checkpoints" },
  { id: "reports", label: "My report updates", sub: "When a report you sent changes status" },
];

function Switch({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className={`relative h-7 w-12 shrink-0 rounded-full transition-colors ${checked ? "bg-primary" : "bg-muted-foreground/30"}`}
    >
      <span className={`absolute top-1 size-5 rounded-full bg-white shadow transition-all ${checked ? "left-6" : "left-1"}`} />
    </button>
  );
}

export default function ProfilePage() {
  const { lang, setLanguage } = useI18n();
  const { state, update, reset } = useDemo();
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleted, setDeleted] = useState(false);
  const p = state.profile;

  const setProfile = (patch: Partial<typeof p>) => update((s) => ({ ...s, profile: { ...s.profile, ...patch } }));
  const toggle = (list: string[], v: string) => (list.includes(v) ? list.filter((x) => x !== v) : [...list, v]);

  return (
    <>
      <PageHeader title="Profile & settings" subtitle="Everything here is optional and stays on this device in the demo.">
        <Pill tone="outline">{p.name || "Profile"} · fictional</Pill>
      </PageHeader>
      <Stagger className="grid gap-5 lg:grid-cols-2">
        {/* The completion ring and each section's answers (build step 3, owner, 3 Dec 2026) */}
        <StaggerItem className="lg:col-span-2">
          <HealthProfileCard />
        </StaggerItem>
        <StaggerItem>
          <Card className="h-full">
            <CardTitle icon={User}>About you</CardTitle>
            <div className="flex flex-col gap-4">
              <Field label="Area">
                <select className={inputClass} value={p.area} onChange={(e) => setProfile({ area: e.target.value })}>
                  {misc.areas.map((a) => <option key={a}>{a}</option>)}
                </select>
              </Field>
              <div className="flex flex-col gap-2">
                <span className="text-sm font-medium">Age group</span>
                <div className="flex flex-wrap gap-2">{misc.ageBands.map((b) => <Chip key={b} active={p.ageBand === b} onClick={() => setProfile({ ageBand: b })}>{b}</Chip>)}</div>
              </div>
              <div className="flex flex-col gap-2">
                <span className="text-sm font-medium">Conditions</span>
                <div className="flex flex-wrap gap-2">{misc.conditions.map((c) => <Chip key={c} active={p.conditions.includes(c)} onClick={() => setProfile({ conditions: toggle(p.conditions, c) })}>{c}</Chip>)}</div>
              </div>
              <div className="flex flex-col gap-2">
                <span className="text-sm font-medium">Triggers</span>
                <div className="flex flex-wrap gap-2">{misc.triggers.map((c) => <Chip key={c} active={p.triggers.includes(c)} onClick={() => setProfile({ triggers: toggle(p.triggers, c) })}>{c}</Chip>)}</div>
              </div>
            </div>
          </Card>
        </StaggerItem>

        <StaggerItem>
          <Card className="h-full">
            <CardTitle icon={PillIcon}>Prescribed medicines</CardTitle>
            <div className="flex flex-col gap-3">
              {p.medicines.length === 0 && <p className="text-sm text-muted-foreground">No medicines recorded. Medicine reminders are hidden.</p>}
              {p.medicines.map((m, i) => (
                <div key={i} className="flex flex-col gap-2 rounded-xl border p-3">
                  <div className="flex gap-2">
                    <input className={inputClass} value={m.name} placeholder="Medicine name" onChange={(e) => setProfile({ medicines: p.medicines.map((x, j) => (j === i ? { ...x, name: e.target.value } : x)) })} />
                    <Btn variant="ghost" aria-label="Remove" onClick={() => setProfile({ medicines: p.medicines.filter((_, j) => j !== i) })}><Trash2 /></Btn>
                  </div>
                  <input className={inputClass} value={m.instructions} placeholder="Doctor's exact instructions" onChange={(e) => setProfile({ medicines: p.medicines.map((x, j) => (j === i ? { ...x, instructions: e.target.value } : x)) })} />
                  {!m.instructions.trim() && <Notice tone="warn">Please confirm instructions from your prescription. No “take” reminder is set until you do.</Notice>}
                </div>
              ))}
              <Btn variant="outline" size="sm" className="self-start" onClick={() => setProfile({ medicines: [...p.medicines, { name: "", instructions: "" }] })}><Plus /> Add prescribed medicine</Btn>
            </div>
          </Card>
        </StaggerItem>

        <StaggerItem>
          <Card className="h-full">
            <CardTitle icon={Bell}>Notifications</CardTitle>
            <ul className="flex flex-col gap-3">
              {NOTIFICATIONS.map((n) => (
                <li key={n.id} className="flex items-center justify-between gap-3">
                  <div>
                    <div className="text-sm font-medium">{n.label}</div>
                    <div className="text-xs text-muted-foreground">{n.sub}</div>
                  </div>
                  <Switch label={n.label} checked={state.notifications[n.id] ?? true} onChange={(v) => update((s) => ({ ...s, notifications: { ...s.notifications, [n.id]: v } }))} />
                </li>
              ))}
            </ul>
            <div className="mt-5 flex flex-col gap-2 rounded-xl bg-muted p-3">
              <span className="flex items-center gap-2 text-sm font-medium"><Moon className="size-4" /> Quiet hours</span>
              <div className="flex items-center gap-2 text-sm">
                <input type="time" className={inputClass} value={state.quietHours.from} onChange={(e) => update((s) => ({ ...s, quietHours: { ...s.quietHours, from: e.target.value } }))} />
                to
                <input type="time" className={inputClass} value={state.quietHours.to} onChange={(e) => update((s) => ({ ...s, quietHours: { ...s.quietHours, to: e.target.value } }))} />
              </div>
              <span className="text-xs text-muted-foreground">Urgent warnings still come through.</span>
            </div>
          </Card>
        </StaggerItem>

        <StaggerItem className="flex flex-col gap-5">
          <Card>
            <CardTitle icon={Languages}>Language</CardTitle>
            <div className="flex gap-2">
              <Chip active={lang === "en"} onClick={() => setLanguage("en")}>English</Chip>
              <Chip active={lang === "bn"} onClick={() => setLanguage("bn")}>বাংলা</Chip>
            </div>
          </Card>
          <Card>
            <CardTitle icon={Link2}>Linked doctor</CardTitle>
            <div className="flex items-center justify-between rounded-xl bg-muted p-3 text-sm">
              <span>Dr. Farhana Islam <span className="text-muted-foreground">(demo)</span></span>
              <span className="font-mono">FARHANA-2026</span>
            </div>
          </Card>
          <Card>
            <CardTitle icon={ShieldAlert}>Your data</CardTitle>
            {deleted ? (
              <Notice tone="leaf">Demo: your data has been deleted from this device.</Notice>
            ) : confirmDelete ? (
              <div className="flex flex-col gap-3">
                <Notice tone="danger">This removes your profile, check-ins and reports. (Demo: resets this device&apos;s sample state.)</Notice>
                <div className="flex gap-2">
                  <Btn variant="danger" onClick={() => { update((s) => ({ ...INITIAL_STATE, session: s.session, profile: { ...INITIAL_STATE.profile, name: s.profile.name, conditions: [], triggers: [], medicines: [] }, health: emptyProfile(), onboarding: null })); setDeleted(true); }}>Yes, delete</Btn>
                  <Btn variant="ghost" onClick={() => setConfirmDelete(false)}>Cancel</Btn>
                </div>
              </div>
            ) : (
              <div className="flex flex-wrap gap-2">
                <Btn variant="outline" onClick={() => setConfirmDelete(true)}><Trash2 /> Delete my data</Btn>
                <Btn variant="ghost" onClick={() => { reset(); setDeleted(false); }}><RotateCcw /> Reset demo</Btn>
              </div>
            )}
          </Card>
        </StaggerItem>
      </Stagger>
    </>
  );
}
