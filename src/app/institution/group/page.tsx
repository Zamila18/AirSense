"use client";

// A class or team (super prompt 3.5, rules 4, 8, 10, 13): the teacher or supervisor sees only
// their own groups, extra-care flags only where the family or member consented, and logs what
// they saw (observations, never diagnoses). An observation about a child reaches the parent at once.
import { useState } from "react";
import { Users, HeartHandshake, NotebookPen, Smartphone, Check, ShieldAlert } from "lucide-react";
import { PageHeader, Pill, Btn, Notice, Field, inputClass, Chip, Segmented, Stagger, StaggerItem } from "@/components/kit";
import { Panel, PanelTitle, useToast } from "@/components/dash";
import { InstitutionBar, Denied, useInstView, tx, INSTITUTION_ROLES, NOW_TIME } from "@/components/org";
import { useDemo } from "@/lib/demo-store";
import { useL, useNum } from "@/lib/i18n";
import { can } from "@/lib/permissions";
import { aggregateVisible, visibleToOrg, EMPLOYER_USE } from "@/lib/privacy";
import { shareOf, SAMPLE_NOTICES, type Member } from "@/lib/institutions";
import type { Localized } from "@/lib/profile";
import { cn } from "@/lib/utils";

const OBS_CHIPS: { id: string; label: Localized }[] = [
  { id: "shortBreath", label: { en: "Short of breath", bn: "শ্বাসকষ্ট" } },
  { id: "cough", label: { en: "Coughing", bn: "কাশি" } },
  { id: "wheeze", label: { en: "Wheezing", bn: "শাঁ শাঁ শব্দ" } },
  { id: "irritation", label: { en: "Eye or throat irritation", bn: "চোখ বা গলা জ্বালা" } },
  { id: "headache", label: { en: "Headache", bn: "মাথাব্যথা" } },
  { id: "dizzy", label: { en: "Dizzy", bn: "মাথা ঘোরা" } },
  { id: "rested", label: { en: "Rested indoors", bn: "ঘরের ভেতরে বিশ্রাম" } },
  { id: "better", label: { en: "Felt better", bn: "ভালো বোধ করল" } },
];

export default function GroupPage() {
  const { state, update } = useDemo();
  const l = useL();
  const num = useNum();
  const toast = useToast();
  const v = useInstView();
  const { inst } = v;
  const school = inst.kind === "school";
  const groups = inst.groups.filter((g) => g.id !== "gv-all" && can(v.role, "seeGroupSchedule", v.actor, { orgId: inst.id, groupId: g.id }));
  const [groupId, setGroupId] = useState<string | null>(null);
  const group = groups.find((g) => g.id === groupId) ?? groups[0];
  const members = group ? (inst.members as Member[]).filter((m) => m.group === group.id && !state.community.left.includes(m.id)) : [];
  const [obsFor, setObsFor] = useState<string | null>(null);
  const [chips, setChips] = useState<string[]>([]);
  const [text, setText] = useState("");
  const latestNotice = SAMPLE_NOTICES.find((n) => n.inst === inst.id && n.group === group?.id);

  if (v.viewAs === "member" || !group) {
    return (
      <>
        <PageHeader title={school ? l("Class", "ক্লাস") : l("Team", "দল")} subtitle={tx(l, inst.name)} />
        <InstitutionBar />
        <Denied action="seeExtraCareFlags" among={["teacher", "supervisor", "health_focal", "inst_admin"]} />
      </>
    );
  }

  const target = { orgId: inst.id, groupId: group.id };
  const seeFlags = can(v.role, "seeExtraCareFlags", v.actor, target);
  const mayObserve = can(v.role, "logObservation", v.actor, target);
  const seeCounts = can(v.role, "seeAggregateHealth", v.actor, { orgId: inst.id });
  const flagged = members.filter((m) => shareOf(m, state.community.shares) !== "none").length;
  const subject = members.find((m) => m.id === obsFor);

  const save = () => {
    if (!subject) return;
    const chipText = chips.map((c) => OBS_CHIPS.find((x) => x.id === c)!.label.en).join(", ");
    update((s) => ({
      ...s,
      community: {
        ...s.community,
        wellbeing: [{ id: `wb-${Date.now()}`, subject: subject.id, kind: "observation", chips, text: [chipText, text.trim()].filter(Boolean).join(". "), by: tx(l, v.who), at: NOW_TIME }, ...s.community.wellbeing],
      },
    }));
    toast(l("Observation saved", "পর্যবেক্ষণ সংরক্ষিত"), subject.managed ? l("Sent to the parent as a health update (simulation)", "অভিভাবকের কাছে স্বাস্থ্য-আপডেট হিসেবে গেছে (সিমুলেশন)") : l("Shared with the health focal person", "স্বাস্থ্য সমন্বয়ককে জানানো হয়েছে"));
    setObsFor(null);
    setChips([]);
    setText("");
  };
  const briefKey = (m: Member) => `${latestNotice?.id}:${m.id}`;
  const toggleBrief = (m: Member) =>
    update((s) => ({ ...s, community: { ...s.community, briefed: s.community.briefed.includes(briefKey(m)) ? s.community.briefed.filter((x) => x !== briefKey(m)) : [...s.community.briefed, briefKey(m)] } }));

  return (
    <>
      <PageHeader eyebrow={tx(l, inst.name)} title={tx(l, group.name)} subtitle={l(`${group.size} members · ${tx(l, inst.area)}`, `${num(group.size)} জন · ${tx(l, inst.area)}`)}>
        <Pill tone="outline">{l("Demo · fictional", "ডেমো · কাল্পনিক")}</Pill>
      </PageHeader>
      <InstitutionBar />

      <Stagger className="grid gap-4 lg:grid-cols-12">
        {groups.length > 1 && (
          <StaggerItem className="col-span-full">
            <Segmented label={l("Group", "দল")} value={group.id} onChange={setGroupId} options={groups.map((g) => ({ value: g.id, label: tx(l, g.name) }))} />
          </StaggerItem>
        )}

        <StaggerItem className="lg:col-span-7">
          <Panel>
            <PanelTitle sub={l(`Showing ${members.length} sample members`, `নমুনা ${num(members.length)} জন দেখানো হচ্ছে`)}>{l("Members", "সদস্য")}</PanelTitle>
            {members.length === 0 && <p className="text-sm text-muted-foreground">{l("No sample members in this group.", "এই দলে নমুনা সদস্য নেই।")}</p>}
            <ul className="flex flex-col gap-2">
              {members.map((m) => {
                const share = visibleToOrg(shareOf(m, state.community.shares));
                return (
                  <li key={m.id} className="flex flex-col gap-2 rounded-2xl bg-muted/60 p-3 ring-1 ring-inset ring-foreground/[0.07] sm:flex-row sm:items-center sm:justify-between">
                    <div className="flex min-w-0 flex-col gap-1">
                      <span className="flex flex-wrap items-center gap-2 text-sm font-medium">
                        {tx(l, m.name)}
                        {m.managed && <span className="text-xs font-normal text-muted-foreground">{l("Managed by a parent", "অভিভাবক দেখাশোনা করেন")}</span>}
                        {m.newWorker && <Pill>{l("New worker: pair up", "নতুন কর্মী: জোড়ায় কাজ")}</Pill>}
                      </span>
                      {seeFlags && share.flag && (
                        <span className="flex flex-wrap items-center gap-2 text-xs">
                          <Pill><HeartHandshake className="size-3.5" /> {l("Extra care on poor-air days", "খারাপ বাতাসের দিনে বাড়তি যত্ন")}</Pill>
                          {m.reliever && <span className="text-muted-foreground">{l("Carries a reliever", "রিলিভার সঙ্গে রাখে")}</span>}
                        </span>
                      )}
                      {seeFlags && share.note && m.note && <span className="text-xs text-muted-foreground">{l("Note from the family", "পরিবারের নোট")}: {tx(l, m.note)}</span>}
                    </div>
                    <div className="flex shrink-0 flex-wrap gap-2">
                      {!school && latestNotice && m.smartphone === false && (
                        <Btn size="sm" variant={state.community.briefed.includes(briefKey(m)) ? "primary" : "outline"} onClick={() => toggleBrief(m)} aria-pressed={state.community.briefed.includes(briefKey(m))}>
                          {state.community.briefed.includes(briefKey(m)) ? <Check /> : <Smartphone />} {l("Briefed in person", "সরাসরি জানানো হয়েছে")}
                        </Btn>
                      )}
                      {mayObserve && <Btn size="sm" variant="outline" onClick={() => setObsFor(m.id)}><NotebookPen /> {l("Add observation", "পর্যবেক্ষণ লিখুন")}</Btn>}
                    </div>
                  </li>
                );
              })}
            </ul>
            {!seeFlags && <Denied className="mt-3" action="seeExtraCareFlags" among={INSTITUTION_ROLES} />}
          </Panel>
        </StaggerItem>

        <StaggerItem className="flex flex-col gap-4 lg:col-span-5">
          {subject && (
            <Panel className="flex flex-col gap-3">
              <PanelTitle sub={l("Describe what you saw. Don't diagnose.", "যা দেখেছেন তা লিখুন। রোগ নির্ণয় করবেন না।")}>{l(`Observation: ${subject.name.en}`, `পর্যবেক্ষণ: ${subject.name.bn}`)}</PanelTitle>
              <div className="flex flex-wrap gap-2">
                {OBS_CHIPS.map((c) => (
                  <Chip key={c.id} active={chips.includes(c.id)} onClick={() => setChips((x) => (x.includes(c.id) ? x.filter((y) => y !== c.id) : [...x, c.id]))}>{tx(l, c.label)}</Chip>
                ))}
              </div>
              <Field label={l("What happened (200 characters)", "কী হয়েছিল (২০০ অক্ষর)")} hint={l("e.g. Felt short of breath during PE at 10:20, rested indoors, felt better by 10:45.", "যেমন: ১০:২০-এ পিটি-তে শ্বাসকষ্ট, ঘরে বিশ্রাম, ১০:৪৫-এ ভালো।")}>
                <textarea className={cn(inputClass, "h-20 py-2")} maxLength={200} value={text} onChange={(e) => setText(e.target.value)} />
              </Field>
              <Notice icon={ShieldAlert}>{l("If someone has severe breathing difficulty, blue lips, chest pain or can't speak a full sentence, call 999 now.", "কারো তীব্র শ্বাসকষ্ট, ঠোঁট নীল, বুকে ব্যথা বা পুরো বাক্য বলতে না পারলে এখনই ৯৯৯-এ কল করুন।")}</Notice>
              <div className="flex gap-2">
                <Btn className="glaze" disabled={!chips.length && !text.trim()} onClick={save}>{l("Save observation", "পর্যবেক্ষণ সংরক্ষণ")}</Btn>
                <Btn variant="ghost" onClick={() => setObsFor(null)}>{l("Cancel", "বাতিল")}</Btn>
              </div>
            </Panel>
          )}
          <Panel>
            <PanelTitle sub={l("Only from families and members who chose to share", "শুধু যারা শেয়ার করতে রাজি হয়েছেন")}>{l("Extra care in this group", "এই দলে বাড়তি যত্ন")}</PanelTitle>
            {seeCounts ? (
              aggregateVisible(group.size, "internal") ? (
                <p className="text-sm"><b className="text-2xl">{num(flagged)}</b> {l(`of ${group.size} with an extra-care flag`, `জনের বাড়তি যত্নের চিহ্ন আছে (মোট ${num(group.size)})`)}</p>
              ) : (
                <p className="text-sm text-muted-foreground">{l("Not enough members to show this safely.", "নিরাপদে দেখানোর মতো যথেষ্ট সদস্য নেই।")}</p>
              )
            ) : (
              <Denied action="seeAggregateHealth" among={INSTITUTION_ROLES} />
            )}
          </Panel>
          {!school && v.viewAs === "admin" && <Notice icon={Users}>{tx(l, EMPLOYER_USE)}</Notice>}
        </StaggerItem>
      </Stagger>
    </>
  );
}
