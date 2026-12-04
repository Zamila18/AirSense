"use client";

// A student's or worker's own day (super prompt 4.4): their activities with the confirmed
// decision, notices with "Got it", "I feel unwell" always within reach, and their privacy with the
// institution. A danger sign opens the urgent-help screen at once (safety rule 3).
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Backpack, HeartPulse, Siren, Check, LogOut, Megaphone, Info } from "lucide-react";
import { PageHeader, Pill, Btn, Notice, Chip, Stagger, StaggerItem } from "@/components/kit";
import { Panel, PanelTitle, useToast } from "@/components/dash";
import { InstitutionBar, DecisionPill, AqiChip, ReasonList, useInstView, tx, TODAY, NOW_TIME } from "@/components/org";
import { SharePicker, AccessLog } from "@/components/sharing";
import { useDemo } from "@/lib/demo-store";
import { useL } from "@/lib/i18n";
import { unwellRoute, type RedFlagChip, type UnwellChip } from "@/lib/activityDecision";
import { ACTIVITY_TYPES, evaluateActivity, groupOf, messageFor, SAMPLE_NOTICES, shareOf, staffOf, timeRange } from "@/lib/institutions";
import { EMPLOYER_USE } from "@/lib/privacy";
import type { Localized } from "@/lib/profile";

const SYMPTOMS: { id: UnwellChip; label: Localized }[] = [
  { id: "cough", label: { en: "Cough", bn: "কাশি" } },
  { id: "shortBreath", label: { en: "Short of breath", bn: "শ্বাসকষ্ট" } },
  { id: "wheeze", label: { en: "Wheeze", bn: "শাঁ শাঁ শব্দ" } },
  { id: "irritation", label: { en: "Eye or throat irritation", bn: "চোখ বা গলা জ্বালা" } },
  { id: "headache", label: { en: "Headache", bn: "মাথাব্যথা" } },
  { id: "dizzy", label: { en: "Dizzy", bn: "মাথা ঘোরা" } },
  { id: "veryHot", label: { en: "Very hot or faint", bn: "খুব গরম বা দুর্বল লাগছে" } },
  { id: "other", label: { en: "Something else", bn: "অন্য কিছু" } },
];
const DANGER: { id: RedFlagChip; label: Localized }[] = [
  { id: "severeBreathing", label: { en: "Severe breathing difficulty", bn: "তীব্র শ্বাসকষ্ট" } },
  { id: "blueLips", label: { en: "Blue lips", bn: "ঠোঁট নীল" } },
  { id: "chestPain", label: { en: "Chest pain", bn: "বুকে ব্যথা" } },
  { id: "confusion", label: { en: "Confused", bn: "বিভ্রান্ত লাগছে" } },
  { id: "cannotSpeak", label: { en: "Can't speak a full sentence", bn: "পুরো বাক্য বলতে পারছি না" } },
];

export default function MyDayPage() {
  const { state, update } = useDemo();
  const l = useL();
  const toast = useToast();
  const router = useRouter();
  const v = useInstView();
  const { inst, me } = v;
  const school = inst.kind === "school";
  const group = groupOf(inst, me.group);
  const lead = staffOf(inst, group.lead);
  const health = inst.staff.find((s) => s.role === "health_focal")!;
  const [chips, setChips] = useState<(UnwellChip | RedFlagChip)[]>([]);
  const left = state.community.left.includes(me.id);
  const share = shareOf(me, state.community.shares);
  const mine = inst.activities.filter((a) => a.group === me.group && a.date === TODAY).map((a) => evaluateActivity(inst, a, state.community.shares));
  const notices = [
    ...mine.flatMap((e) => {
      const d = state.community.decisions[e.activity.id];
      const msg = d && messageFor(inst, e, d.final, d.slot != null ? e.slots[d.slot] : null, TODAY, lead.name);
      return msg ? [{ id: `dec-${e.activity.id}`, from: lead.name, when: d.at, text: msg }] : [];
    }),
    ...SAMPLE_NOTICES.filter((n) => n.inst === inst.id && n.group === me.group).map((n) => ({ id: n.id, from: staffOf(inst, n.from).name, when: `${n.date}, ${n.time}`, text: n.text })),
  ];

  const toggle = (c: UnwellChip | RedFlagChip) => setChips((x) => (x.includes(c) ? x.filter((y) => y !== c) : [...x, c]));
  const send = () => {
    const route = unwellRoute(chips);
    update((s) => ({ ...s, community: { ...s.community, wellbeing: [{ id: `wb-${Date.now()}`, subject: me.id, kind: "self", chips, text: "", at: NOW_TIME, urgent: route === "urgent" }, ...s.community.wellbeing] } }));
    setChips([]);
    if (route === "urgent") {
      router.push("/emergency");
      return;
    }
    toast(l("Sent", "পাঠানো হয়েছে"), l(`${lead.name.en.split(",")[0]} and ${health.name.en.split(",")[0]} know. Sit down in the shade and drink water.`, `${lead.name.bn.split(",")[0]} আর ${health.name.bn.split(",")[0]} জেনেছেন। ছায়ায় বসুন, পানি খান।`));
  };
  const ack = (id: string) => update((s) => ({ ...s, community: { ...s.community, acks: [...s.community.acks, id] } }));
  const leave = () => {
    update((s) => ({ ...s, community: { ...s.community, left: [...s.community.left, me.id] } }));
    toast(l("You left the institution", "আপনি প্রতিষ্ঠান ছেড়েছেন"), l("Your own health data stays yours.", "আপনার স্বাস্থ্যতথ্য আপনারই থাকবে।"));
  };

  return (
    <>
      <PageHeader eyebrow={l("Thursday 3 December", "বৃহস্পতিবার, ৩ ডিসেম্বর")} title={l(`My day · ${me.name.en}`, `আমার দিন · ${me.name.bn}`)} subtitle={`${tx(l, group.name)} · ${tx(l, inst.name)}`}>
        <Pill tone="outline">{l("Demo · fictional", "ডেমো · কাল্পনিক")}</Pill>
      </PageHeader>
      <InstitutionBar />
      {v.viewAs !== "member" && (
        <Notice icon={Info} className="mb-4">
          {l(`This is ${me.name.en}'s screen.`, `এটা ${me.name.bn}-এর পাতা।`)}{" "}
          <button type="button" className="font-medium underline underline-offset-4" onClick={() => update((s) => ({ ...s, community: { ...s.community, viewAs: "member" } }))}>
            {school ? l("View as the student", "শিক্ষার্থী হিসেবে দেখুন") : l("View as the worker", "কর্মী হিসেবে দেখুন")}
          </button>
        </Notice>
      )}

      {left ? (
        <Panel className="flex flex-col gap-3">
          <p className="text-sm">{l("You left this institution. Its notices and schedule no longer reach you, and it sees nothing about your health.", "আপনি এই প্রতিষ্ঠান ছেড়েছেন। এর নোটিশ আর সময়সূচি আর আসবে না, আর আপনার স্বাস্থ্যের কিছুই দেখবে না।")}</p>
          <Btn variant="outline" className="self-start" onClick={() => update((s) => ({ ...s, community: { ...s.community, left: s.community.left.filter((x) => x !== me.id) } }))}>{l("Rejoin (demo)", "আবার যোগ দিন (ডেমো)")}</Btn>
        </Panel>
      ) : (
        <Stagger className="grid gap-4 lg:grid-cols-12">
          <StaggerItem className="lg:col-span-7">
            <Panel className="flex flex-col gap-4">
              <PanelTitle sub={tx(l, group.name)}>{school ? l("My classes outside today", "আজ বাইরের ক্লাস") : l("My shift today", "আজকের শিফট")}</PanelTitle>
              {mine.length === 0 && <p className="text-sm text-muted-foreground">{l("Nothing outdoors today.", "আজ বাইরে কিছু নেই।")}</p>}
              {mine.map((e) => {
                const d = state.community.decisions[e.activity.id];
                return (
                  <div key={e.activity.id} className="flex flex-col gap-2 rounded-2xl bg-muted/60 p-3 ring-1 ring-inset ring-foreground/[0.07]">
                    <span className="flex flex-wrap items-center justify-between gap-2 text-sm font-medium">
                      {tx(l, ACTIVITY_TYPES[e.activity.type])} · {tx(l, timeRange(e.activity.start, e.activity.end))}
                      {d ? <DecisionPill decision={d.final} full /> : <span className="text-xs font-normal text-muted-foreground">{school ? l("Waiting for your teacher to confirm", "শিক্ষকের নিশ্চিত করার অপেক্ষা") : l("Waiting for your supervisor to confirm", "সুপারভাইজারের নিশ্চিত করার অপেক্ষা")}</span>}
                    </span>
                    <AqiChip aqi={e.forecast.aqi} className="self-start" />
                    {d && <ReasonList items={e.result.measures} />}
                  </div>
                );
              })}
              <div>
                <h3 className="mb-2 flex items-center gap-2 text-sm font-medium"><Backpack className="size-4" /> {l("What to bring", "সঙ্গে যা আনবেন")}</h3>
                <ReasonList items={[{ en: "Water", bn: "পানি" }, { en: "A fitted mask on poor-air days", bn: "খারাপ বাতাসের দিনে ভালোভাবে বসে এমন মাস্ক" }, ...(me.reliever ? [{ en: "Your prescribed reliever", bn: "চিকিৎসকের দেওয়া রিলিভার" }] : [])]} />
              </div>
            </Panel>
          </StaggerItem>

          <StaggerItem className="lg:col-span-5">
            <Panel className="flex h-full flex-col gap-3">
              <PanelTitle sub={l(`Goes to ${lead.name.en.split(",")[0]} and ${health.name.en.split(",")[0]}`, `যাবে ${lead.name.bn.split(",")[0]} আর ${health.name.bn.split(",")[0]}-এর কাছে`)}>
                <span className="flex items-center gap-2"><HeartPulse className="size-4.5" /> {l("I feel unwell", "আমার খারাপ লাগছে")}</span>
              </PanelTitle>
              <div className="flex flex-wrap gap-2">{SYMPTOMS.map((s) => <Chip key={s.id} active={chips.includes(s.id)} onClick={() => toggle(s.id)}>{tx(l, s.label)}</Chip>)}</div>
              <span className="text-xs font-medium text-red-700">{l("Danger signs: these open urgent help", "বিপদের লক্ষণ: এগুলো জরুরি সাহায্য খুলবে")}</span>
              <div className="flex flex-wrap gap-2">{DANGER.map((s) => <Chip key={s.id} active={chips.includes(s.id)} onClick={() => toggle(s.id)}>{tx(l, s.label)}</Chip>)}</div>
              <Btn variant={unwellRoute(chips) === "urgent" ? "danger" : "primary"} disabled={!chips.length} onClick={send} className="mt-auto">
                {unwellRoute(chips) === "urgent" ? <><Siren /> {l("Get urgent help now", "এখনই জরুরি সাহায্য")}</> : l("Send", "পাঠান")}
              </Btn>
            </Panel>
          </StaggerItem>

          <StaggerItem className="lg:col-span-7">
            <Panel>
              <PanelTitle sub={tx(l, inst.name)}><span className="flex items-center gap-2"><Megaphone className="size-4.5" /> {l("Notices", "নোটিশ")}</span></PanelTitle>
              <ul className="flex flex-col gap-3">
                {notices.map((n) => (
                  <li key={n.id} className="flex flex-col gap-2 rounded-2xl bg-muted/60 p-3 text-sm ring-1 ring-inset ring-foreground/[0.07]">
                    <span className="text-xs text-muted-foreground">{tx(l, n.from)} · {n.when}</span>
                    <p>{tx(l, n.text)}</p>
                    {state.community.acks.includes(n.id) ? (
                      <span className="flex items-center gap-1 text-xs font-medium"><Check className="size-3.5" /> {l("Got it", "বুঝেছি")}</span>
                    ) : (
                      <Btn size="sm" variant="outline" className="self-start" onClick={() => ack(n.id)}><Check /> {l("Got it", "বুঝেছি")}</Btn>
                    )}
                  </li>
                ))}
              </ul>
            </Panel>
          </StaggerItem>

          <StaggerItem className="lg:col-span-5">
            <Panel className="flex flex-col gap-4">
              <PanelTitle sub={l("Nothing is shared unless you choose", "আপনি না চাইলে কিছুই শেয়ার হয় না")}>{l("My privacy with this institution", "এই প্রতিষ্ঠানের সাথে আমার গোপনীয়তা")}</PanelTitle>
              <SharePicker
                subject={me.id}
                current={share}
                seenBy={{ en: `${lead.name.en} and ${health.name.en}`, bn: `${lead.name.bn} আর ${health.name.bn}` }}
                why={school ? { en: "So outdoor activities can be planned safely for you.", bn: "যাতে আপনার জন্য বাইরের কার্যক্রম নিরাপদে ঠিক করা যায়।" } : { en: "So your work can be planned safely on poor-air and hot days.", bn: "যাতে খারাপ বাতাস আর গরমের দিনে আপনার কাজ নিরাপদে ঠিক করা যায়।" }}
              />
              {!school && <Notice>{tx(l, EMPLOYER_USE)}</Notice>}
              <div>
                <h3 className="mb-2 text-sm font-medium">{l("Who opened my information", "কে আমার তথ্য খুলেছেন")}</h3>
                <AccessLog subject={me.id} />
              </div>
              <Btn variant="outline" className="self-start" onClick={leave}><LogOut /> {l("Leave this institution", "এই প্রতিষ্ঠান ছাড়ুন")}</Btn>
            </Panel>
          </StaggerItem>
        </Stagger>
      )}
    </>
  );
}
