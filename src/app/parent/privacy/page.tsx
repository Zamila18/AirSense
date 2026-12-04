"use client";

// The child's managed profile and sharing (super prompt 4.1, 4.2, rules 8, 12, 16): what the
// school may see about Ayaan, who opened it, and how a parent links a child with a one-time code
// from the teacher (a design in Round 1: no code is checked).
import { useState } from "react";
import { Baby, Link2, ShieldCheck, Unlink } from "lucide-react";
import { PageHeader, Pill, Btn, Notice, Field, inputClass, Chip, Stagger, StaggerItem } from "@/components/kit";
import { Panel, PanelTitle, useToast } from "@/components/dash";
import { tx } from "@/components/org";
import { SharePicker, AccessLog } from "@/components/sharing";
import { useDemo } from "@/lib/demo-store";
import { useL, useNum } from "@/lib/i18n";
import { getInst, shareOf, staffOf, type Member } from "@/lib/institutions";
import config from "@/data/app-config.json";
import type { Localized } from "@/lib/profile";

const RELATIONS: Localized[] = [
  { en: "Mother", bn: "মা" },
  { en: "Father", bn: "বাবা" },
  { en: "Legal guardian", bn: "আইনগত অভিভাবক" },
  { en: "Other", bn: "অন্যান্য" },
];

export default function ParentPrivacyPage() {
  const { state } = useDemo();
  const l = useL();
  const num = useNum();
  const toast = useToast();
  const inst = getInst("gv");
  const child = inst.members.find((m) => m.id === "ayaan") as Member;
  const teacher = staffOf(inst, "gv-hasan");
  const nurse = staffOf(inst, "gv-shirin");
  const [code, setCode] = useState("");
  const [relation, setRelation] = useState(0);
  const [consent, setConsent] = useState(false);

  return (
    <>
      <PageHeader eyebrow={tx(l, inst.name)} title={l("Ayaan's profile & sharing", "আয়ানের প্রোফাইল ও শেয়ারিং")} subtitle={l(`Children under ${config.privacy.childAgeLimit} are managed by a parent: you consent, see, edit and can delete.`, `${num(config.privacy.childAgeLimit)} বছরের কম বয়সীদের প্রোফাইল অভিভাবক দেখাশোনা করেন: আপনি সম্মতি দেন, দেখেন, বদলান, মুছতে পারেন।`)}>
        <Pill tone="outline">{l("Demo · fictional", "ডেমো · কাল্পনিক")}</Pill>
      </PageHeader>

      <Stagger className="grid gap-4 lg:grid-cols-12">
        <StaggerItem className="lg:col-span-5">
          <Panel className="flex h-full flex-col gap-3">
            <PanelTitle sub={l("Kept by you, not by the school", "আপনি রাখেন, স্কুল নয়")}><span className="flex items-center gap-2"><Baby className="size-4.5" /> {l("Ayaan's health profile", "আয়ানের স্বাস্থ্য প্রোফাইল")}</span></PanelTitle>
            <dl className="grid grid-cols-2 gap-3 text-sm">
              <div><dt className="text-xs text-muted-foreground">{l("Age", "বয়স")}</dt><dd>{l("8", "৮")}</dd></div>
              <div><dt className="text-xs text-muted-foreground">{l("Class", "ক্লাস")}</dt><dd>{l("Class 3 – A", "তৃতীয় শ্রেণি – ক")}</dd></div>
              <div><dt className="text-xs text-muted-foreground">{l("Breathing", "শ্বাস")}</dt><dd>{l("Asthma, with an action plan", "হাঁপানি, অ্যাকশন প্ল্যান আছে")}</dd></div>
              <div><dt className="text-xs text-muted-foreground">{l("Medicines", "ওষুধ")}</dt><dd>{l("A prescribed reliever", "চিকিৎসকের দেওয়া রিলিভার")}</dd></div>
            </dl>
            <p className="text-xs text-muted-foreground">{l("The school never sees this profile. It sees only what you share below.", "স্কুল এই প্রোফাইল কখনো দেখে না। শুধু নিচে আপনি যা শেয়ার করেন, তা-ই দেখে।")}</p>
            <div className="mt-auto flex flex-wrap gap-2">
              <Btn variant="outline" size="sm" onClick={() => toast(l("Editing comes in Phase 2", "সম্পাদনা দ্বিতীয় ধাপে আসবে"), l("Sample profile", "নমুনা প্রোফাইল"))}>{l("Edit profile", "প্রোফাইল বদলান")}</Btn>
              <Btn variant="ghost" size="sm" onClick={() => toast(l("Demo: nothing was unlinked", "ডেমো: কিছুই সরানো হয়নি"), l("Either side can unlink; the school can pause a link only through its admin, and it is logged.", "যেকোনো পক্ষ সংযোগ সরাতে পারে; স্কুল শুধু প্রশাসকের মাধ্যমে সংযোগ স্থগিত করতে পারে, আর তা লগ হয়।"))}><Unlink /> {l("Unlink Ayaan", "আয়ানের সংযোগ সরান")}</Btn>
            </div>
          </Panel>
        </StaggerItem>

        <StaggerItem className="lg:col-span-7">
          <Panel className="flex flex-col gap-4">
            <PanelTitle sub={l("Nothing is shared unless you choose", "আপনি না চাইলে কিছুই শেয়ার হয় না")}><span className="flex items-center gap-2"><ShieldCheck className="size-4.5" /> {l(`What ${inst.name.en} may see`, `${inst.name.bn} কী দেখতে পারবে`)}</span></PanelTitle>
            <SharePicker
              subject={child.id}
              current={shareOf(child, state.community.shares)}
              seenBy={{ en: `${teacher.name.en} and ${nurse.name.en}`, bn: `${teacher.name.bn} আর ${nurse.name.bn}` }}
              why={{ en: "So outdoor activities can be planned safely for Ayaan on poor-air days.", bn: "যাতে খারাপ বাতাসের দিনে আয়ানের জন্য বাইরের কার্যক্রম নিরাপদে ঠিক করা যায়।" }}
            />
            <div>
              <h3 className="mb-2 text-sm font-medium">{l("Who opened Ayaan's information", "কে আয়ানের তথ্য খুলেছেন")}</h3>
              <AccessLog subject={child.id} />
            </div>
          </Panel>
        </StaggerItem>

        <StaggerItem className="col-span-full" id="link">
          <Panel className="flex flex-col gap-4">
            <PanelTitle sub={l(`Up to ${config.notices.guardiansPerChild} guardians per child. A teacher confirms each link before you see anything.`, `প্রতি শিশুর সর্বোচ্চ ${num(config.notices.guardiansPerChild)} জন অভিভাবক। কিছু দেখার আগে শিক্ষক প্রতিটি সংযোগ নিশ্চিত করেন।`)}>
              <span className="flex items-center gap-2"><Link2 className="size-4.5" /> {l("Link another child", "আরেকটি সন্তান যুক্ত করুন")}</span>
            </PanelTitle>
            <ol className="grid gap-2 text-sm md:grid-cols-3">
              {[
                l("The class teacher gives you a one-time code on a printed slip (8 characters, valid 7 days).", "ক্লাস শিক্ষক একটি ছাপানো কাগজে এককালীন কোড দেন (৮ অক্ষর, ৭ দিন বৈধ)।"),
                l("Enter it here, check your child's name and class, and say how you're related.", "এখানে লিখুন, সন্তানের নাম আর ক্লাস মিলিয়ে নিন, সম্পর্ক জানান।"),
                l("The teacher confirms you're on the school register. Only then do updates appear.", "শিক্ষক স্কুলের তালিকায় আপনাকে মিলিয়ে নিশ্চিত করেন। তারপরই আপডেট আসে।"),
              ].map((s, i) => (
                <li key={i} className="flex gap-2 rounded-2xl bg-muted/60 p-3 ring-1 ring-inset ring-foreground/[0.07]"><b>{num(i + 1)}</b> {s}</li>
              ))}
            </ol>
            <div className="grid gap-4 md:grid-cols-2">
              <Field label={l("Invite code", "আমন্ত্রণ কোড")}>
                <input className={inputClass} value={code} maxLength={8} onChange={(e) => setCode(e.target.value.toUpperCase())} placeholder="GV3A-7K2Q" autoComplete="off" />
              </Field>
              <div className="flex flex-col gap-2">
                <span className="text-sm font-medium">{l("You are the child's", "আপনি সন্তানের")}</span>
                <div className="flex flex-wrap gap-2">{RELATIONS.map((r, i) => <Chip key={r.en} active={relation === i} onClick={() => setRelation(i)}>{tx(l, r)}</Chip>)}</div>
              </div>
            </div>
            <label className="flex items-start gap-3 rounded-xl bg-muted p-3 text-sm">
              <input type="checkbox" className="mt-0.5 size-5 accent-primary" checked={consent} onChange={(e) => setConsent(e.target.checked)} />
              <span>{l("I am this child's parent or guardian. I agree to keep their health profile and decide what the school may see. I can withdraw at any time.", "আমি এই শিশুর বাবা-মা বা অভিভাবক। আমি তার স্বাস্থ্য প্রোফাইল রাখতে আর স্কুল কী দেখবে তা ঠিক করতে রাজি। যেকোনো সময় সম্মতি তুলে নিতে পারি।")}</span>
            </label>
            <Btn className="self-start" disabled={code.length < 8 || !consent} onClick={() => toast(l("Demo: no code is checked", "ডেমো: কোনো কোড যাচাই হয় না"), l("Linked · waiting for teacher confirmation", "যুক্ত হয়েছে · শিক্ষকের নিশ্চিতকরণের অপেক্ষা"))}>
              <Link2 /> {l("Link child", "সন্তান যুক্ত করুন")}
            </Btn>
            <Notice>{l("Children's profiles get no event promotions and no targeted messages.", "শিশুদের প্রোফাইলে কোনো ইভেন্টের প্রচার বা লক্ষ্য করে পাঠানো বার্তা যায় না।")}</Notice>
          </Panel>
        </StaggerItem>
      </Stagger>
    </>
  );
}
