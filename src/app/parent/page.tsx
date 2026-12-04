"use client";

// The parent's view (super prompt 4.2): only their own child. Ayaan's meter for school hours,
// his class's confirmed activity changes, messages from school with "Got it" and "Reply to
// teacher", and health updates about Ayaan only. No class list, no other child, no class numbers.
import { useState } from "react";
import Link from "next/link";
import { Check, MessageSquareReply, HeartPulse, School, Clock, Siren, Plus } from "lucide-react";
import { PageHeader, Pill, Btn, Notice, Field, inputClass, Segmented, Stagger, StaggerItem } from "@/components/kit";
import { Panel, PanelTitle, useToast } from "@/components/dash";
import { DangerMeter } from "@/components/DangerMeter";
import { DecisionPill, ReasonList, tx, TODAY } from "@/components/org";
import { useDemo } from "@/lib/demo-store";
import { useI18n, useL, useNum } from "@/lib/i18n";
import { adviseToday } from "@/lib/suggestions";
import { ACTIVITY_TYPES, childProfile, dateLabel, evaluateActivity, getInst, messageFor, SAMPLE_NOTICES, staffOf, timeRange, WELLBEING, type Member } from "@/lib/institutions";
import { can } from "@/lib/permissions";
import { cn } from "@/lib/utils";

const CHILD = "ayaan";
const NUSRAT = { childIds: [CHILD] };

export default function ParentPage() {
  const { state, update } = useDemo();
  const { lang } = useI18n();
  const l = useL();
  const num = useNum();
  const toast = useToast();
  const inst = getInst("gv");
  const child = inst.members.find((m) => m.id === CHILD) as Member;
  const group = inst.groups.find((g) => g.id === child.group)!;
  const teacher = staffOf(inst, group.lead);
  const [msgLang, setMsgLang] = useState<"en" | "bn">(lang);
  const [replyFor, setReplyFor] = useState<string | null>(null);
  const [reply, setReply] = useState("");

  // Only this child's class and whole-school activities (rule 9)
  const acts = inst.activities.filter((a) => (a.group === child.group || a.group === "gv-all") && can("parent", "seeGroupSchedule", NUSRAT, { childId: CHILD }));
  const evaluated = acts.map((a) => evaluateActivity(inst, a, state.community.shares));
  const todays = evaluated.filter((e) => e.activity.date === TODAY);
  const schoolPeak = Math.max(...todays.map((e) => e.forecast.aqi));
  const { meter, suggestions } = adviseToday({ aqi: schoolPeak, profile: childProfile(CHILD), activity: "rest" });

  const decided = evaluated.flatMap((e) => {
    const d = state.community.decisions[e.activity.id];
    if (!d) return [];
    const msg = messageFor(inst, e, d.final, d.slot != null ? e.slots[d.slot] : null, TODAY, staffOf(inst, e.group.lead).name);
    return [{ e, d, msg }];
  });
  const messages = [
    ...decided.filter((x) => x.msg).map((x) => ({ id: `dec-${x.e.activity.id}`, from: staffOf(inst, x.e.group.lead).name, when: { en: `Today, ${x.d.at}`, bn: `আজ, ${x.d.at}` }, text: x.msg! })),
    ...SAMPLE_NOTICES.filter((n) => n.inst === "gv" && n.group === child.group).map((n) => ({ id: n.id, from: staffOf(inst, n.from).name, when: { en: `${n.date}, ${n.time}`, bn: `${n.date}, ${n.time}` }, text: n.text })),
  ];
  const updates = [
    ...state.community.wellbeing.filter((w) => w.subject === CHILD).map((w) => ({ id: w.id, when: `${l("Today", "আজ")}, ${w.at}`, by: w.by ?? "", text: { en: w.text, bn: w.text } })),
    ...WELLBEING.filter((w) => w.subject === CHILD).map((w) => ({ id: w.id, when: `${w.date}, ${w.time}`, by: tx(l, staffOf(inst, w.by!).name), text: w.text })),
  ];
  // Minutes outdoors at school today, from the confirmed schedule only
  const outside = todays.filter((e) => {
    const d = state.community.decisions[e.activity.id]?.final;
    return d === "continue" || d === "modify";
  });
  const outsideMin = outside.reduce((s, e) => s + (Number(e.activity.end.slice(0, 2)) * 60 + Number(e.activity.end.slice(3)) - Number(e.activity.start.slice(0, 2)) * 60 - Number(e.activity.start.slice(3))), 0);

  const ack = (id: string) => update((s) => ({ ...s, community: { ...s.community, acks: [...s.community.acks, id] } }));
  const sendReply = (id: string) => {
    update((s) => ({ ...s, community: { ...s.community, replies: { ...s.community.replies, [id]: reply.trim() } } }));
    toast(l("Reply sent (simulation)", "উত্তর পাঠানো হয়েছে (সিমুলেশন)"), tx(l, teacher.name));
    setReplyFor(null);
    setReply("");
  };

  return (
    <>
      <PageHeader eyebrow={l("Thursday 3 December", "বৃহস্পতিবার, ৩ ডিসেম্বর")} title={l("Today for Ayaan", "আজ আয়ানের জন্য")} subtitle={`${tx(l, group.name)} · ${tx(l, inst.name)}`}>
        <Pill><School className="size-3.5" /> {tx(l, child.name)}</Pill>
        <Link href="/parent/privacy#link" className="inline-flex items-center gap-1 text-sm font-medium underline underline-offset-4"><Plus className="size-3.5" /> {l("Link another child", "আরেকটি সন্তান যুক্ত করুন")}</Link>
      </PageHeader>

      <Stagger className="grid gap-4 lg:grid-cols-12">
        <StaggerItem className="lg:col-span-5">
          <Panel className="flex h-full flex-col gap-3">
            <PanelTitle sub={l(`School hours, worst AQI ${schoolPeak} in ${inst.area.en}`, `স্কুলের সময়, ${tx(l, inst.area)}-এ সর্বোচ্চ একিউআই ${num(schoolPeak)}`)}>{l("Ayaan's risk at school", "স্কুলে আয়ানের ঝুঁকি")}</PanelTitle>
            <DangerMeter value={meter.effectiveAqi} level={meter.level} compact caption={l("For Ayaan, from the profile you keep", "আপনার রাখা প্রোফাইল অনুযায়ী আয়ানের জন্য")} />
            <ReasonList items={suggestions.top.slice(0, 3).map((s) => s.text)} />
            {suggestions.n95Caution && <p className="text-xs text-muted-foreground">{tx(l, suggestions.n95Caution)}</p>}
            <p className="text-xs text-muted-foreground">{tx(l, suggestions.footer)}</p>
          </Panel>
        </StaggerItem>

        <StaggerItem className="flex flex-col gap-4 lg:col-span-7">
          <Panel>
            <PanelTitle sub={l("Shown after the teacher confirms", "শিক্ষক নিশ্চিত করার পর দেখা যায়")}>{l("Changes at school", "স্কুলে পরিবর্তন")}</PanelTitle>
            <ul className="flex flex-col gap-2">
              {evaluated.map((e) => {
                const d = state.community.decisions[e.activity.id];
                return (
                  <li key={e.activity.id} className="flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-muted/60 p-3 text-sm ring-1 ring-inset ring-foreground/[0.07]">
                    <span className="flex flex-col">
                      <span className="font-medium">{tx(l, ACTIVITY_TYPES[e.activity.type])}</span>
                      <span className="text-xs text-muted-foreground">{e.activity.date === TODAY ? l("Today", "আজ") : tx(l, dateLabel(e.activity.date, true))}, {tx(l, timeRange(e.activity.start, e.activity.end))}</span>
                    </span>
                    {d ? <DecisionPill decision={d.final} /> : <span className="text-xs text-muted-foreground">{l("No change announced", "কোনো পরিবর্তন জানানো হয়নি")}</span>}
                  </li>
                );
              })}
            </ul>
          </Panel>
          <Panel className="flex items-start gap-3">
            <Clock className="mt-0.5 size-4.5 shrink-0" />
            <p className="text-sm">
              {outside.length
                ? l(`About ${outsideMin} minutes outside at school today (${outside.map((e) => ACTIVITY_TYPES[e.activity.type].en.toLowerCase()).join(", ")}) at AQI about ${Math.max(...outside.map((e) => e.forecast.aqi))}.`, `আজ স্কুলে প্রায় ${num(outsideMin)} মিনিট বাইরে (${outside.map((e) => ACTIVITY_TYPES[e.activity.type].bn).join(", ")}), একিউআই প্রায় ${num(Math.max(...outside.map((e) => e.forecast.aqi)))}।`)
                : todays.some((e) => state.community.decisions[e.activity.id])
                  ? l("No time outside at school today in the confirmed plan.", "নিশ্চিত পরিকল্পনায় আজ স্কুলে বাইরে কোনো সময় নেই।")
                  : l("Outdoor time at school shows here once the teacher confirms today's plan.", "শিক্ষক আজকের পরিকল্পনা নিশ্চিত করলে স্কুলে বাইরের সময় এখানে দেখা যাবে।")}
            </p>
          </Panel>
        </StaggerItem>

        <StaggerItem className="lg:col-span-7">
          <Panel className="flex flex-col gap-3">
            <PanelTitle action={<Segmented<"en" | "bn"> label={l("Message language", "বার্তার ভাষা")} value={msgLang} onChange={setMsgLang} options={[{ value: "en", label: "English" }, { value: "bn", label: "বাংলা" }]} />} sub={l("Your message language can differ from the app's", "বার্তার ভাষা অ্যাপের ভাষা থেকে আলাদা হতে পারে")}>
              {l("Messages from school", "স্কুলের বার্তা")}
            </PanelTitle>
            <ul className="flex flex-col gap-3">
              {messages.map((m) => (
                <li key={m.id} className={cn("flex flex-col gap-2 rounded-2xl p-3 text-sm ring-1 ring-inset ring-foreground/[0.07]", state.community.acks.includes(m.id) ? "bg-muted/40" : "bg-card shadow-card")}>
                  <span className="text-xs text-muted-foreground">{tx(l, m.from)} · {tx(l, m.when)}</span>
                  <p lang={msgLang}>{m.text[msgLang]}</p>
                  {state.community.replies[m.id] && <p className="rounded-xl bg-muted p-2 text-xs"><b>{l("Your reply", "আপনার উত্তর")}:</b> {state.community.replies[m.id]}</p>}
                  {replyFor === m.id ? (
                    <div className="flex flex-col gap-2">
                      <Field label={l("Reply to the teacher", "শিক্ষককে উত্তর")}>
                        <textarea className={cn(inputClass, "h-20 py-2")} maxLength={300} value={reply} onChange={(e) => setReply(e.target.value)} />
                      </Field>
                      <div className="flex gap-2">
                        <Btn size="sm" disabled={!reply.trim()} onClick={() => sendReply(m.id)}>{l("Send", "পাঠান")}</Btn>
                        <Btn size="sm" variant="ghost" onClick={() => setReplyFor(null)}>{l("Cancel", "বাতিল")}</Btn>
                      </div>
                    </div>
                  ) : (
                    <div className="flex flex-wrap gap-2">
                      {state.community.acks.includes(m.id) ? (
                        <span className="flex items-center gap-1 text-xs font-medium"><Check className="size-3.5" /> {l("Got it", "বুঝেছি")}</span>
                      ) : (
                        <Btn size="sm" onClick={() => ack(m.id)}><Check /> {l("Got it", "বুঝেছি")}</Btn>
                      )}
                      <Btn size="sm" variant="outline" onClick={() => setReplyFor(m.id)}><MessageSquareReply /> {l("Reply to teacher", "শিক্ষককে উত্তর")}</Btn>
                    </div>
                  )}
                </li>
              ))}
            </ul>
          </Panel>
        </StaggerItem>

        <StaggerItem className="lg:col-span-5">
          <Panel className="flex flex-col gap-3">
            <PanelTitle sub={l("What the school saw, about Ayaan only", "স্কুল যা দেখেছে, শুধু আয়ানের বিষয়ে")}><span className="flex items-center gap-2"><HeartPulse className="size-4.5" /> {l("Health updates from school", "স্কুল থেকে স্বাস্থ্য-আপডেট")}</span></PanelTitle>
            <ul className="flex flex-col gap-3">
              {updates.map((u) => (
                <li key={u.id} className="flex flex-col gap-1 text-sm">
                  <span className="text-xs text-muted-foreground">{u.when} · {u.by}</span>
                  <p>{tx(l, u.text)}</p>
                </li>
              ))}
            </ul>
            <p className="text-sm text-muted-foreground">{l("If this keeps happening, talk to Ayaan's doctor.", "বারবার হলে আয়ানের ডাক্তারের সাথে কথা বলুন।")}</p>
            <Notice tone="danger" icon={Siren}>{l("If your child has severe breathing difficulty, call 999.", "আপনার সন্তানের তীব্র শ্বাসকষ্ট হলে ৯৯৯-এ কল করুন।")}</Notice>
          </Panel>
        </StaggerItem>
      </Stagger>
    </>
  );
}
