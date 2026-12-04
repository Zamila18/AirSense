"use client";

import { useState } from "react";
import { Megaphone, MessageSquareText, SlidersHorizontal, Eye, EyeOff, BadgeCheck, Save, RotateCcw, CheckCircle2 } from "lucide-react";
import { Card, CardTitle, PageHeader, Pill, Btn, Notice, Stagger, StaggerItem, inputClass } from "@/components/kit";
import { useDemo } from "@/lib/demo-store";
import mapData from "@/data/map.json";
import rules from "@/data/risk-rules.json";
import script from "@/data/chat-script.json";

function AnswerEditor({ id, question, original }: { id: string; question: string; original: string }) {
  const { state, update } = useDemo();
  const current = state.admin.chatAnswers[id] ?? original;
  const [draft, setDraft] = useState(current);
  const [saved, setSaved] = useState(false);
  const edited = id in state.admin.chatAnswers;

  return (
    <div className="flex flex-col gap-2 rounded-2xl border p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-sm font-semibold">{question}</span>
        {edited && <Pill tone="warn">Edited</Pill>}
      </div>
      <textarea className={inputClass} rows={3} value={draft} onChange={(e) => { setDraft(e.target.value); setSaved(false); }} />
      <div className="flex flex-wrap items-center gap-2">
        <Btn size="sm" disabled={draft === current} onClick={() => { update((s) => ({ ...s, admin: { ...s.admin, chatAnswers: { ...s.admin.chatAnswers, [id]: draft } } })); setSaved(true); }}>
          <Save /> Save
        </Btn>
        {edited && (
          <Btn size="sm" variant="ghost" onClick={() => {
            update((s) => { const next = { ...s.admin.chatAnswers }; delete next[id]; return { ...s, admin: { ...s.admin, chatAnswers: next } }; });
            setDraft(original);
          }}>
            <RotateCcw /> Restore original
          </Btn>
        )}
        {saved && <span className="flex items-center gap-1 text-xs text-foreground"><CheckCircle2 className="size-3.5" /> The floating assistant now uses this answer.</span>}
      </div>
    </div>
  );
}

type Group = "activity" | "protection";

function RulesEditor() {
  const { state, update } = useDemo();
  const overrides = state.admin.ruleOverrides;
  const edited = Object.keys(overrides.activity).length + Object.keys(overrides.protection).length > 0;

  const setFactor = (group: Group, id: string, raw: string) => {
    const value = Number(raw);
    if (!Number.isFinite(value) || value <= 0 || value > 3) return;
    update((s) => ({
      ...s,
      admin: { ...s.admin, ruleOverrides: { ...s.admin.ruleOverrides, [group]: { ...s.admin.ruleOverrides[group], [id]: value } } },
    }));
  };

  const groups: { id: Group; title: string; items: [string, { factor: number; label: string }][] }[] = [
    { id: "activity", title: "Activity", items: Object.entries(rules.activity) },
    { id: "protection", title: "Protection", items: Object.entries(rules.protection) },
  ];

  return (
    <div className="flex flex-col gap-4 text-sm">
      {groups.map((g) => (
        <div key={g.id}>
          <div className="mb-1.5 text-xs font-semibold text-muted-foreground uppercase">{g.title} factor</div>
          <ul className="divide-y rounded-xl border">
            {g.items.map(([id, item]) => {
              const value = overrides[g.id][id] ?? item.factor;
              const changed = id in overrides[g.id];
              return (
                <li key={id} className="flex items-center justify-between gap-3 px-3 py-1.5">
                  <span className={changed ? "font-semibold underline decoration-dotted underline-offset-2" : ""}>{item.label}</span>
                  <input
                    type="number"
                    step="0.05"
                    min="0.05"
                    max="3"
                    aria-label={`${item.label} factor`}
                    className="w-20 rounded-lg border bg-background px-2 py-1 text-right tabular-nums"
                    value={value}
                    onChange={(e) => setFactor(g.id, id, e.target.value)}
                  />
                </li>
              );
            })}
          </ul>
        </div>
      ))}
      <div>
        <div className="mb-1.5 text-xs font-semibold text-muted-foreground uppercase">Levels</div>
        <div className="flex flex-wrap gap-1.5">
          {rules.levels.map((l) => <Pill key={l.id}>{l.label} {l.min}–{l.max}</Pill>)}
        </div>
      </div>
      {edited ? (
        <Notice tone="warn">
          <div className="flex flex-col gap-2">
            Edited factors now change the Danger Meter on Live air and the user dashboard. The sample worked examples assume the defaults.
            <Btn size="sm" variant="outline" className="self-start" onClick={() => update((s) => ({ ...s, admin: { ...s.admin, ruleOverrides: { activity: {}, protection: {} } } }))}>
              <RotateCcw /> Restore defaults
            </Btn>
          </div>
        </Notice>
      ) : (
        <Notice>Defaults come from data/risk-rules.json. Changes apply instantly to the Danger Meter.</Notice>
      )}
    </div>
  );
}

export default function AdminContentPage() {
  const { state, update } = useDemo();
  const reports = [
    ...state.myReports.map((r) => ({ id: r.id, category: r.category, status: "New", where: r.location })),
    ...mapData.reports.map((r) => ({ id: r.id, category: r.category, status: r.status, where: "Sample location" })),
  ];

  const setReport = (id: string, action: "approve" | "hide" | "show") =>
    update((s) => ({
      ...s,
      admin: {
        ...s.admin,
        approvedReports: action === "approve" ? [...s.admin.approvedReports, id] : s.admin.approvedReports,
        hiddenReports: action === "hide" ? [...s.admin.hiddenReports, id] : s.admin.hiddenReports.filter((x) => x !== id),
      },
    }));

  return (
    <>
      <PageHeader eyebrow="Admin portal" title="Reports & content" subtitle="Moderate citizen reports, review the Danger Meter rules and edit the assistant's scripted answers." />
      <Stagger className="grid gap-5">
        <StaggerItem>
          <Card>
            <CardTitle icon={Megaphone}>Citizen reports</CardTitle>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[560px] text-sm">
                <thead>
                  <tr className="text-left text-xs text-muted-foreground uppercase">
                    <th className="py-2 pr-3 font-semibold">Tracking ID</th>
                    <th className="py-2 pr-3 font-semibold">Category</th>
                    <th className="py-2 pr-3 font-semibold">Status</th>
                    <th className="py-2 pr-3 font-semibold">Moderation</th>
                    <th className="py-2 font-semibold" />
                  </tr>
                </thead>
                <tbody>
                  {reports.map((r) => {
                    const hidden = state.admin.hiddenReports.includes(r.id);
                    const approved = state.admin.approvedReports.includes(r.id);
                    return (
                      <tr key={r.id} className={`border-t ${hidden ? "opacity-50" : ""}`}>
                        <td className="py-3 pr-3 font-mono text-xs">{r.id}</td>
                        <td className="py-3 pr-3">{r.category}</td>
                        <td className="py-3 pr-3">{r.status}</td>
                        <td className="py-3 pr-3">
                          {hidden ? <Pill tone="danger">Hidden</Pill> : approved ? <Pill tone="leaf">Approved</Pill> : <Pill tone="warn">To review</Pill>}
                        </td>
                        <td className="py-3">
                          <div className="flex justify-end gap-2">
                            {!approved && !hidden && <Btn size="sm" variant="outline" onClick={() => setReport(r.id, "approve")}><BadgeCheck /> Approve</Btn>}
                            {hidden ? (
                              <Btn size="sm" variant="ghost" onClick={() => setReport(r.id, "show")}><Eye /> Show</Btn>
                            ) : (
                              <Btn size="sm" variant="ghost" onClick={() => setReport(r.id, "hide")}><EyeOff /> Hide</Btn>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            <p className="mt-3 text-xs text-muted-foreground">Hide reports with faces, number plates or personal details.</p>
          </Card>
        </StaggerItem>

        <div className="grid gap-5 lg:grid-cols-[1fr_1.4fr]">
          <StaggerItem>
            <Card className="h-full">
              <CardTitle icon={SlidersHorizontal}>Danger Meter rules</CardTitle>
              <RulesEditor />
            </Card>
          </StaggerItem>

          <StaggerItem>
            <Card className="h-full">
              <CardTitle icon={MessageSquareText}>Assistant answers (scripted)</CardTitle>
              <div className="flex flex-col gap-3">
                {script.quick.map((q) => <AnswerEditor key={q.id} id={q.id} question={q.question} original={q.answer} />)}
              </div>
              <p className="mt-3 text-xs text-muted-foreground">The emergency answer is fixed and can&apos;t be edited.</p>
            </Card>
          </StaggerItem>
        </div>
      </Stagger>
    </>
  );
}
