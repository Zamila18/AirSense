"use client";

// The top search bar (owner, 5 Dec 2026): jump to a page, or find a person by name or @username.
// It finds only the profiles this account may open (lib/people.ts): general users find other
// general users, doctors and organizations; doctors and organizations find general users.
// On phones it opens from the search button in the header.
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import { Search, X } from "lucide-react";
import { Avatar } from "@/components/avatar";
import { tx } from "@/components/org";
import { useSelfPerson } from "@/components/person-chip";
import { useDemo, type Role } from "@/lib/demo-store";
import { useI18n, useL } from "@/lib/i18n";
import { placeName } from "@/lib/locations";
import { PEOPLE, canViewProfile, searchPeople, seesHealth } from "@/lib/people";
import { EVENT_ORGS } from "@/lib/events";
import { accountAnswers, accountPhoto, questionById, socialOrgAnswers } from "@/lib/account-setup";
import { cn } from "@/lib/utils";
import doctors from "@/data/doctors.json";

type PageItem = { href: string; label: string; icon: React.ComponentType<{ className?: string }> };
type PersonHit = { key: string; href: string; name: string; sub: string; photo?: string };

/** Where each account's profile pages live */
const BASE: Partial<Record<Role, string>> = { user: "/dashboard", parent: "/parent", doctor: "/doctor", org: "/org", institution: "/institution" };
const MAX_PEOPLE = 6;

function usePeopleHits(query: string): PersonHit[] {
  const l = useL();
  const { lang } = useI18n();
  const { state } = useDemo();
  const me = useSelfPerson();
  const role = state.session?.role;
  const base = role && BASE[role];
  const q = query.trim().replace(/^@+/, "").toLowerCase();
  if (!role || !base || !q) return [];
  const citizen = role === "user" || role === "parent";
  const hits: PersonHit[] = [];

  if (canViewProfile(role, "user")) {
    const mine = (p: (typeof PEOPLE)[number]) => seesHealth(state.session, p);
    // A general user doesn't find themselves; a doctor's own patients come first
    const found = searchPeople(q, PEOPLE.filter((p) => !state.admin.deleted.includes(p.id) && !(citizen && p.id === me.id)))
      .sort((a, b) => Number(mine(b)) - Number(mine(a)));
    for (const p of found) {
      const photo = p.id === "nadia" && state.profile.name === p.name ? state.profile.photo : undefined;
      hits.push({ key: `u-${p.id}`, href: `${base}/people/${p.id}`, name: p.name, sub: `@${p.username} · ${mine(p) ? l("Your patient", "আপনার রোগী") : placeName(p.area, lang)}`, photo });
    }
  }

  // Doctors' profile pages are in the general user's dashboard
  if (role === "user" && canViewProfile(role, "doctor")) {
    const specialties = Object.values(questionById("doctor", "specialty")?.options ?? {});
    for (const d of doctors.doctors) {
      if (!d.name.toLowerCase().includes(q) && !d.username.includes(q)) continue;
      const specialty = specialties.find((o) => o.en === d.specialty)?.[lang] ?? d.specialty;
      hits.push({ key: `d-${d.id}`, href: `/dashboard/doctors/${d.id}`, name: d.name, sub: `@${d.username} · ${specialty}`, photo: accountPhoto(accountAnswers(state.accountProfiles, "doctor", d.name)) });
    }
  }

  if (citizen && canViewProfile(role, "org")) {
    for (const [id, o] of Object.entries(EVENT_ORGS)) {
      if (!o.en.toLowerCase().includes(q) && !o.bn.includes(q) && !o.username.includes(q)) continue;
      hits.push({ key: `o-${id}`, href: `${base}/orgs/${id}`, name: tx(l, o), sub: `@${o.username} · ${tx(l, o.kind)}`, photo: accountPhoto(socialOrgAnswers(state, id)) });
    }
  }
  return hits.slice(0, MAX_PEOPLE);
}

export function TopSearch({ items, mobileOpen, onMobileClose }: { items: PageItem[]; mobileOpen: boolean; onMobileClose: () => void }) {
  const router = useRouter();
  const l = useL();
  const { state } = useDemo();
  const input = useRef<HTMLInputElement>(null);
  const [q, setQ] = useState("");
  const [open, setOpen] = useState(false);
  const people = usePeopleHits(q);
  const findsPeople = !!(state.session && BASE[state.session.role]);
  const term = q.trim().toLowerCase();
  // "@…" looks for people only
  const pages = term.startsWith("@") ? [] : items.filter((i) => i.label.toLowerCase().includes(term));
  const first = pages[0]?.href ?? people[0]?.href;

  useEffect(() => {
    if (mobileOpen) input.current?.focus();
  }, [mobileOpen]);

  const close = () => {
    setOpen(false);
    onMobileClose();
  };
  const go = (href: string) => {
    setQ("");
    close();
    router.push(href);
  };
  const row = "flex w-full items-center gap-3 rounded-xl px-3 py-2 text-left text-sm hover:bg-muted";

  return (
    <div className={cn("md:relative md:inset-auto md:block md:w-full md:max-w-sm", mobileOpen ? "absolute inset-x-4 top-[1.125rem] z-20 block" : "hidden")}>
      <div className={cn("frost-panel flex h-11 items-center gap-2.5 rounded-full pr-1.5 pl-1.5 focus-within:ring-2 focus-within:ring-ring/30", mobileOpen && "max-md:bg-card max-md:shadow-card")}>
        <span className="grid size-8 shrink-0 place-items-center rounded-full bg-ink text-ink-foreground"><Search className="size-4" /></span>
        <input
          ref={input}
          value={q}
          onChange={(e) => { setQ(e.target.value); setOpen(true); }}
          onFocus={() => setOpen(true)}
          onBlur={() => setTimeout(close, 120)}
          onKeyDown={(e) => { if (e.key === "Enter" && first) go(first); if (e.key === "Escape") close(); }}
          placeholder={findsPeople ? l("Search pages and people…", "পাতা বা মানুষ খুঁজুন…") : l("Search pages…", "পাতা খুঁজুন…")}
          aria-label={findsPeople ? l("Search pages and people by name or @username", "নাম বা @ইউজারনেম দিয়ে পাতা বা মানুষ খুঁজুন") : l("Search dashboard pages", "ড্যাশবোর্ডের পাতা খুঁজুন")}
          autoCapitalize="none"
          spellCheck={false}
          className="min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-muted-foreground"
        />
        <button type="button" onMouseDown={(e) => e.preventDefault()} onClick={close} className="grid size-8 shrink-0 place-items-center rounded-full text-muted-foreground hover:bg-muted md:hidden" aria-label={l("Close search", "খোঁজা বন্ধ করুন")}>
          <X className="size-4" />
        </button>
      </div>
      <AnimatePresence>
        {open && (
          <motion.ul
            initial={{ opacity: 0, y: -6, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -6, scale: 0.98 }}
            transition={{ duration: 0.16 }}
            className={cn("frost-panel absolute inset-x-0 top-13 z-10 flex max-h-[70dvh] flex-col gap-0.5 overflow-y-auto rounded-2xl p-1.5", mobileOpen && "max-md:bg-card max-md:shadow-card")}
          >
            {pages.length === 0 && people.length === 0 && <li className="px-3 py-2 text-sm text-muted-foreground">{l("Nothing matches", "কিছু মেলেনি")}</li>}
            {pages.map(({ href, label, icon: Icon }) => (
              <li key={href}>
                <button type="button" onMouseDown={(e) => e.preventDefault()} onClick={() => go(href)} className={row}>
                  <Icon className="size-4 text-muted-foreground" /> {label}
                </button>
              </li>
            ))}
            {people.length > 0 && (
              <li role="presentation" className={cn("px-3 pb-1 text-[11px] font-medium tracking-wide text-muted-foreground uppercase", pages.length > 0 ? "mt-1 border-t border-foreground/8 pt-2.5" : "pt-1.5")}>
                {l("People", "মানুষজন")}
              </li>
            )}
            {people.map((h) => (
              <li key={h.key}>
                <button type="button" onMouseDown={(e) => e.preventDefault()} onClick={() => go(h.href)} className={row}>
                  <Avatar src={h.photo} name={h.name} className="size-8 shrink-0 text-[11px]" />
                  <span className="min-w-0 leading-tight">
                    <span className="block truncate font-medium">{h.name}</span>
                    <span className="block truncate text-xs text-muted-foreground">{h.sub}</span>
                  </span>
                </button>
              </li>
            ))}
          </motion.ul>
        )}
      </AnimatePresence>
    </div>
  );
}
