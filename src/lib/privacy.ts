// Health sharing with organizations (super prompt section 1, rules 8–13). Nothing flows to an
// organization by default; the member (or the parent, for a child) picks a share level, and
// group counts appear only when the group is big enough to stay anonymous.
import config from "@/data/app-config.json";
import type { Localized } from "@/lib/profile";

export type ShareLevel = "none" | "extra_care_flag" | "flag_and_plan_note";

export const SHARE_LEVELS: { id: ShareLevel; label: Localized; sub: Localized }[] = [
  { id: "none", label: { en: "Share nothing", bn: "কিছুই শেয়ার নয়" }, sub: { en: "The institution sees nothing about health.", bn: "প্রতিষ্ঠান স্বাস্থ্য নিয়ে কিছুই দেখবে না।" } },
  { id: "extra_care_flag", label: { en: "Extra-care flag only", bn: "শুধু বাড়তি যত্নের চিহ্ন" }, sub: { en: "They see “Extra care on poor-air days” and whether a reliever is carried.", bn: "তারা দেখবে “খারাপ বাতাসের দিনে বাড়তি যত্ন” আর রিলিভার সঙ্গে থাকে কি না।" } },
  { id: "flag_and_plan_note", label: { en: "Flag and a short note", bn: "চিহ্ন আর একটি ছোট নোট" }, sub: { en: "The flag, plus a short note you write.", bn: "চিহ্ন, সাথে আপনার লেখা একটি ছোট নোট।" } },
];

/** What an organization may see at each share level */
export function visibleToOrg(level: ShareLevel) {
  return { flag: level !== "none", reliever: level !== "none", note: level === "flag_and_plan_note" };
}

/**
 * Group health counts: inside an institution only for groups of at least 10 (owner, 4 Dec 2026),
 * in public only with at least 20 people or reports behind them.
 */
export function aggregateVisible(groupSize: number, scope: "internal" | "public") {
  return groupSize >= (scope === "internal" ? config.privacy.minGroupInternal : config.privacy.minGroupPublic);
}

/** Under the child age limit a member is a managed child: the guardian consents, and no event notices or targeting reach them. */
export const isManagedChild = (age: number) => age < config.privacy.childAgeLimit;

/** Shown to workers and on the institution admin's member page (rule 11) */
export const EMPLOYER_USE: Localized = {
  en: "AirSense health flags are for safety only. They must not be used for any employment decision.",
  bn: "AirSense-এর স্বাস্থ্য চিহ্ন শুধু নিরাপত্তার জন্য। চাকরি-সংক্রান্ত কোনো সিদ্ধান্তে এগুলো ব্যবহার করা যাবে না।",
};
