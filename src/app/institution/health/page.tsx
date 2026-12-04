"use client";

// Health and safety for the health focal person and the admin (super prompt 3.5): "I feel unwell"
// alerts with a first-aid checklist, the consented extra-care list, group counts only where the
// group is big enough (rule 13), and the day's protective checklist for workplaces.
import { useState } from "react";
import { Siren, ClipboardCheck, HeartHandshake, Activity, CalendarClock, Clock } from "lucide-react";
import { PageHeader, Pill, Notice, Stagger, StaggerItem } from "@/components/kit";
import { Panel, PanelTitle, StatCard } from "@/components/dash";
import { InstitutionBar, Denied, ReasonList, useInstView, tx, INSTITUTION_ROLES } from "@/components/org";
import { useDemo } from "@/lib/demo-store";
import { useL, useNum } from "@/lib/i18n";
import { can } from "@/lib/permissions";
import { visibleToOrg } from "@/lib/privacy";
import { shareOf, WELLBEING, groupOf, type Member } from "@/lib/institutions";
import type { Localized } from "@/lib/profile";
import { cn } from "@/lib/utils";

const FIRST_AID: Localized[] = [
  { en: "Move them to shade or indoors, away from smoke and dust.", bn: "ছায়ায় বা ঘরের ভেতরে নিন, ধোঁয়া আর ধুলা থেকে দূরে।" },
  { en: "Give water and let them rest. Don't leave them alone.", bn: "পানি দিন, বিশ্রাম নিতে দিন। একা রাখবেন না।" },
  { en: "If they have an action plan, help them follow it.", bn: "অ্যাকশন প্ল্যান থাকলে সেটা মানতে সাহায্য করুন।" },
  { en: "Call 999 at once for severe breathing difficulty, blue lips, chest pain, confusion or if they can't speak a full sentence.", bn: "তীব্র শ্বাসকষ্ট, ঠোঁট নীল, বুকে ব্যথা, বিভ্রান্তি বা পুরো বাক্য বলতে না পারলে সাথে সাথে ৯৯৯-এ কল করুন।" },
];
const CHECKLIST: Localized[] = [
  { en: "Water stations filled", bn: "পানির জায়গা ভরা" },
  { en: "Shade area ready", bn: "ছায়ার জায়গা প্রস্তুত" },
  { en: "Fitted masks handed out", bn: "ভালোভাবে বসে এমন মাস্ক দেওয়া হয়েছে" },
  { en: "Heavy tasks moved to cleaner hours", bn: "ভারী কাজ পরিষ্কার বাতাসের সময়ে সরানো" },
  { en: "New workers paired with someone", bn: "নতুন কর্মীদের জোড়ায় কাজ" },
];
const CHIP_NAME: Record<string, Localized> = {
  dizzy: { en: "dizziness", bn: "মাথা ঘোরা" },
  headache: { en: "a headache", bn: "মাথাব্যথা" },
  shortBreath: { en: "shortness of breath", bn: "শ্বাসকষ্ট" },
  cough: { en: "a cough", bn: "কাশি" },
  wheeze: { en: "wheezing", bn: "শাঁ শাঁ শব্দ" },
  irritation: { en: "eye or throat irritation", bn: "চোখ বা গলা জ্বালা" },
  veryHot: { en: "feeling very hot", bn: "খুব গরম লাগা" },
  other: { en: "feeling unwell", bn: "খারাপ লাগা" },
};

export default function HealthPage() {
  const { state } = useDemo();
  const l = useL();
  const num = useNum();
  const v = useInstView();
  const { inst } = v;
  const [ticked, setTicked] = useState<number[]>([]);
  const target = { orgId: inst.id };
  const allowed = can(v.role, "seeExtraCareFlags", v.actor, { ...target, groupId: v.actor.groupIds?.[0] }) && v.viewAs !== "member";
  const seeAll = can(v.role, "seeAggregateHealth", v.actor, target);
  const members = (inst.members as Member[]).filter((m) => !state.community.left.includes(m.id) && (seeAll || v.actor.groupIds?.includes(m.group)));
  const flagged = members.filter((m) => shareOf(m, state.community.shares) !== "none");

  const sample = WELLBEING.filter((w) => w.kind === "self" && inst.members.some((m) => m.id === w.subject));
  const mine = state.community.wellbeing.filter((w) => w.kind === "self" && inst.members.some((m) => m.id === w.subject));
  const alerts = [
    ...mine.map((w) => ({ id: w.id, who: inst.members.find((m) => m.id === w.subject)!, urgent: !!w.urgent, at: w.at, chips: w.chips })),
    ...sample.map((w) => ({ id: w.id, who: inst.members.find((m) => m.id === w.subject)!, urgent: false, at: w.time, chips: w.chips ?? [] })),
  ];
  const decided = Object.values(state.community.decisions).filter((d) => d.final !== "continue").length;

  if (!allowed) {
    return (
      <>
        <PageHeader title={l("Health & safety", "স্বাস্থ্য ও নিরাপত্তা")} subtitle={tx(l, inst.name)} />
        <InstitutionBar />
        <Denied action="seeAggregateHealth" among={INSTITUTION_ROLES} />
      </>
    );
  }

  return (
    <>
      <PageHeader eyebrow={tx(l, inst.name)} title={l("Health & safety", "স্বাস্থ্য ও নিরাপত্তা")} subtitle={l("Observations, not diagnoses. Only what members and families chose to share.", "পর্যবেক্ষণ, রোগ নির্ণয় নয়। শুধু সদস্য ও পরিবার যা শেয়ার করতে রাজি হয়েছেন।")}>
        <Pill tone="outline">{l("Demo · fictional", "ডেমো · কাল্পনিক")}</Pill>
      </PageHeader>
      <InstitutionBar />

      <Stagger className="grid gap-4 lg:grid-cols-12">
        <StaggerItem className="col-span-full grid grid-cols-2 gap-4 lg:grid-cols-4">
          <StatCard label={l("Unwell alerts open", "খোলা অসুস্থতার বার্তা")} icon={Siren} value={alerts.length} foot={l("Today", "আজ")} footTone={alerts.length ? "warn" : "muted"} />
          <StatCard label={l("Activities changed", "বদলানো কার্যক্রম")} icon={CalendarClock} value={decided} foot={l("This week, confirmed", "এ সপ্তাহে, নিশ্চিত")} />
          <StatCard label={l("Outdoor minutes saved", "বাইরে কম থাকা মিনিট")} icon={Clock} value={decided * 60} foot={l("On poor-air days (estimate)", "খারাপ বাতাসের দিনে (আনুমানিক)")} />
          <StatCard label={l("Extra-care flags", "বাড়তি যত্নের চিহ্ন")} icon={HeartHandshake} value={flagged.length} foot={seeAll ? l("Consenting members only", "শুধু সম্মতি দেওয়া সদস্য") : l("Your groups only", "শুধু আপনার দল")} />
        </StaggerItem>

        <StaggerItem className="lg:col-span-7">
          <Panel className="flex flex-col gap-4">
            <PanelTitle sub={l("Teacher or supervisor and health focal person are told at once", "শিক্ষক বা সুপারভাইজার আর স্বাস্থ্য সমন্বয়ককে সাথে সাথে জানানো হয়")}>{l(`"I feel unwell" alerts`, "'খারাপ লাগছে' বার্তা")}</PanelTitle>
            {alerts.length === 0 && <p className="text-sm text-muted-foreground">{l("No alerts today.", "আজ কোনো বার্তা নেই।")}</p>}
            <ul className="flex flex-col gap-2">
              {alerts.map((a) => (
                <li key={a.id} className={cn("flex flex-col gap-1 rounded-2xl p-3 text-sm ring-1 ring-inset", a.urgent ? "bg-red-50 ring-red-200" : "bg-muted/60 ring-foreground/[0.07]")}>
                  <span className="flex items-center justify-between gap-2 font-medium">
                    <span>{tx(l, a.who.name)} · {tx(l, groupOf(inst, a.who.group).name)}</span>
                    <span className="text-xs text-muted-foreground">{a.at}</span>
                  </span>
                  <span>{a.urgent ? l("Danger sign reported: their phone opened the urgent-help screen (call 999).", "বিপদের লক্ষণ: তার ফোনে জরুরি সাহায্যের পাতা খুলেছে (৯৯৯-এ কল)।") : l(`Reported ${a.chips.map((c) => CHIP_NAME[c]?.en ?? c).join(" and ")}.`, `জানিয়েছে: ${a.chips.map((c) => CHIP_NAME[c]?.bn ?? c).join(" আর ")}।`)}</span>
                </li>
              ))}
            </ul>
            <div>
              <h3 className="mb-2 flex items-center gap-2 text-sm font-medium"><Activity className="size-4" /> {l("What to do (to be checked by the medical advisor)", "কী করবেন (চিকিৎসা উপদেষ্টা যাচাই করবেন)")}</h3>
              <ReasonList items={FIRST_AID} />
            </div>
          </Panel>
        </StaggerItem>

        <StaggerItem className="flex flex-col gap-4 lg:col-span-5">
          <Panel>
            <PanelTitle sub={l("Names only where the member or family consented", "নাম শুধু সম্মতি থাকলে")}>{l("Extra-care list", "বাড়তি যত্নের তালিকা")}</PanelTitle>
            {flagged.length === 0 ? (
              <p className="text-sm text-muted-foreground">{l("Nobody has shared an extra-care flag.", "কেউ বাড়তি যত্নের চিহ্ন শেয়ার করেননি।")}</p>
            ) : (
              <ul className="flex flex-col gap-2 text-sm">
                {flagged.map((m) => (
                  <li key={m.id} className="flex flex-col gap-0.5">
                    <span className="font-medium">{tx(l, m.name)} · <span className="font-normal text-muted-foreground">{tx(l, groupOf(inst, m.group).name)}</span></span>
                    {visibleToOrg(shareOf(m, state.community.shares)).note && m.note && <span className="text-xs text-muted-foreground">{tx(l, m.note)}</span>}
                  </li>
                ))}
              </ul>
            )}
            <p className="mt-3 text-xs text-muted-foreground">{l("Every time someone opens a flag or note, it goes into the member's access log.", "কেউ চিহ্ন বা নোট খুললেই তা সদস্যের অ্যাক্সেস লগে ওঠে।")}</p>
          </Panel>
          {inst.kind === "factory" && (
            <Panel>
              <PanelTitle sub={l("A record for today, not a score", "আজকের রেকর্ড, নম্বর নয়")}>{l("Protective checklist", "সুরক্ষার চেকলিস্ট")}</PanelTitle>
              <ul className="flex flex-col gap-2">
                {CHECKLIST.map((c, i) => (
                  <li key={i}>
                    <label className="flex items-center gap-3 text-sm">
                      <input type="checkbox" className="size-5 accent-[var(--primary)]" checked={ticked.includes(i)} onChange={() => setTicked((t) => (t.includes(i) ? t.filter((x) => x !== i) : [...t, i]))} />
                      {tx(l, c)}
                    </label>
                  </li>
                ))}
              </ul>
              <p className="mt-3 flex items-center gap-1.5 text-xs text-muted-foreground"><ClipboardCheck className="size-3.5" /> {l(`${ticked.length} of ${CHECKLIST.length} done`, `${num(CHECKLIST.length)}টির মধ্যে ${num(ticked.length)}টি হয়েছে`)}</p>
            </Panel>
          )}
          <Notice>{l("Heat counts too: on hot days, water, rest and shade come first, and rescheduling never cuts pay or counts as an absence in the app.", "গরমও গুরুত্বপূর্ণ: গরমের দিনে পানি, বিশ্রাম আর ছায়া আগে; সময় বদলালে অ্যাপে বেতন কাটা বা অনুপস্থিতি ধরা হয় না।")}</Notice>
        </StaggerItem>
      </Stagger>
    </>
  );
}
