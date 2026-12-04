"use client";

// Signed-in area: left navigation panel on desktop, slide-in drawer on phones.
import { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import {
  Home, Activity, NotebookPen, Map, CloudSun, Megaphone, Stethoscope, User, Users, FilePlus2, Flame, LayoutDashboard,
  ShieldCheck, FileCog, Menu, X, LogOut, Siren, LogIn, Globe, Search, CalendarHeart, CalendarClock, HeartPulse, MapPinned, CalendarPlus, CircleUserRound, Contact,
} from "lucide-react";
import { ToastProvider } from "@/components/dash";
import { HeroPanel } from "@/components/site";
import { Logo } from "@/components/Logo";
import { LanguageToggle } from "@/components/toggles";
import { ChatWidget } from "@/components/ChatWidget";
import { Onboarding } from "@/components/Onboarding";
import { ProfileAvatar } from "@/components/health";
import { AccountAvatar, AccountSetup } from "@/components/account-setup";
import { Avatar } from "@/components/avatar";
import { accountAnswers, accountPhoto, isSetupRole } from "@/lib/account-setup";
import { useI18n, useL } from "@/lib/i18n";
import { useDemo, withDemoPatient, ROLE_HOME, DEMO_NAMES, type Role } from "@/lib/demo-store";
import { cn } from "@/lib/utils";
import en from "@/locales/en.json";

type NavKey = keyof typeof en.dash;
type Item = { key: NavKey; href: string; icon: React.ComponentType<{ className?: string }>; exact?: boolean };

const NAV: Record<Role, Item[]> = {
  user: [
    { key: "home", href: "/dashboard", icon: Home, exact: true },
    { key: "plan", href: "/dashboard/plan", icon: Activity },
    { key: "diary", href: "/dashboard/diary", icon: NotebookPen },
    { key: "map", href: "/dashboard/map", icon: Map },
    { key: "forecast", href: "/dashboard/forecast", icon: CloudSun },
    { key: "reports", href: "/dashboard/reports", icon: Megaphone },
    { key: "events", href: "/dashboard/events", icon: CalendarHeart },
    { key: "doctors", href: "/dashboard/doctors", icon: Stethoscope },
    { key: "profile", href: "/dashboard/profile", icon: User },
  ],
  parent: [
    { key: "childToday", href: "/parent", icon: Home, exact: true },
    { key: "childSharing", href: "/parent/privacy", icon: ShieldCheck },
    { key: "events", href: "/parent/events", icon: CalendarHeart },
  ],
  institution: [
    { key: "activities", href: "/institution", icon: CalendarClock, exact: true },
    { key: "groupPeople", href: "/institution/group", icon: Users },
    { key: "healthCare", href: "/institution/health", icon: HeartPulse },
    { key: "myDay", href: "/institution/me", icon: User },
    { key: "people", href: "/institution/people", icon: Contact },
    { key: "profile", href: "/institution/profile", icon: CircleUserRound },
  ],
  doctor: [
    { key: "patients", href: "/doctor", icon: Users, exact: true },
    { key: "startPlan", href: "/doctor/new", icon: FilePlus2 },
    { key: "people", href: "/doctor/people", icon: Contact },
    { key: "profile", href: "/doctor/profile", icon: CircleUserRound },
  ],
  org: [
    { key: "hotspots", href: "/org", icon: Flame, exact: true },
    { key: "areas", href: "/org/areas", icon: MapPinned },
    { key: "orgEvents", href: "/org/events", icon: CalendarPlus },
    { key: "people", href: "/org/people", icon: Contact },
    { key: "map", href: "/org/map", icon: Map },
    { key: "profile", href: "/org/profile", icon: CircleUserRound },
  ],
  admin: [
    { key: "overview", href: "/admin", icon: LayoutDashboard, exact: true },
    { key: "users", href: "/admin/users", icon: Users },
    { key: "verification", href: "/admin/doctors", icon: ShieldCheck },
    { key: "content", href: "/admin/content", icon: FileCog },
  ],
};

function isActive(pathname: string, item: Item) {
  if (item.exact) return pathname === item.href;
  return pathname === item.href || pathname.startsWith(`${item.href}/`) || (item.href === "/dashboard/reports" && pathname.startsWith("/dashboard/report/")) || (item.href === "/dashboard/doctors" && pathname.startsWith("/dashboard/consult/")) || (item.href === "/doctor" && pathname.startsWith("/doctor/plan/"));
}

/** Shown when the demo session doesn't match this dashboard. Not a security check. */
function DemoGate({ role }: { role: Role }) {
  const { t } = useI18n();
  const { state, update } = useDemo();
  const router = useRouter();
  const signIn = () => {
    update((s) => (role === "user" ? withDemoPatient(s) : { ...s, setup: null, session: { role, name: DEMO_NAMES[role] } }));
  };
  return (
    <HeroPanel className="grid place-items-center p-4">
      <div className="flex w-full max-w-md flex-col items-center gap-4 rounded-[1.5rem] bg-card p-8 text-center shadow-card">
        <Logo />
        <h1 className="text-card-title">{t.roles[role]} dashboard</h1>
        <p className="text-sm text-muted-foreground">
          {state.session
            ? `You're signed in as ${t.roles[state.session.role].toLowerCase()}. Sign in as ${t.roles[role].toLowerCase()} to see this page.`
            : "Sign in to see this dashboard."}
        </p>
        {role === "admin" ? (
          <button type="button" onClick={() => router.push("/admin/login")} className="btn-ink w-full">
            <LogIn className="size-4" /> Go to admin login
          </button>
        ) : (
          <>
            <button type="button" onClick={signIn} className="btn-ink w-full">
              <LogIn className="size-4" /> Continue as {t.roles[role].toLowerCase()}
            </button>
            <Link href="/login" className="text-sm font-medium text-primary">Use the log-in page instead</Link>
          </>
        )}
        <Link href="/" className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"><Globe className="size-4" /> Back to the website</Link>
      </div>
    </HeroPanel>
  );
}

export function DashboardShell({ role, children }: { role: Role; children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { t } = useI18n();
  const l = useL();
  const { state, loaded, update } = useDemo();
  const [drawer, setDrawer] = useState(false);

  if (!loaded) return <div className="min-h-dvh bg-background" />;
  if (state.session?.role !== role) return <DemoGate role={role} />;

  const signOut = () => {
    update((s) => ({ ...s, session: null, setup: null }));
    router.push(role === "admin" ? "/admin/login" : "/");
  };

  const nav = (onNavigate?: () => void) => (
    <nav aria-label="Dashboard" className="flex flex-col gap-1">
      <span className="px-3 pb-1 text-[11px] font-medium tracking-wide text-muted-foreground/80 uppercase">{t.roles[role]}</span>
      {NAV[role].map((item) => {
        const active = isActive(pathname, item);
        const Icon = item.icon;
        return (
          <Link
            key={item.href}
            href={item.href}
            onClick={onNavigate}
            aria-current={active ? "page" : undefined}
            className={cn("group relative flex items-center gap-3 rounded-full px-3.5 py-2.5 text-sm transition-colors", active ? "font-medium text-primary-foreground" : "text-muted-foreground hover:bg-muted/70 hover:text-foreground")}
          >
            {active && (
              <motion.span
                layoutId={`dash-${onNavigate ? "drawer" : "rail"}`}
                className="absolute inset-0 rounded-full bg-primary shadow-[0_6px_16px_-6px_color-mix(in_oklch,var(--primary)_70%,transparent)]"
                transition={{ type: "spring", stiffness: 420, damping: 34 }}
              />
            )}
            <Icon className="relative size-4.5 transition-transform group-hover:scale-110" />
            <span className="relative">{t.dash[item.key]}</span>
          </Link>
        );
      })}
    </nav>
  );

  const photo = role === "user" ? state.profile.photo : isSetupRole(role) ? accountPhoto(accountAnswers(state.accountProfiles, role, state.session.name)) : undefined;
  const userCard = (
    <div className="flex items-center gap-3 rounded-2xl bg-muted/60 p-2.5">
      <Avatar src={photo} name={state.session.name} className="size-9 text-xs" />
      <div className="min-w-0 flex-1 leading-tight">
        <div className="truncate text-sm font-medium">{state.session.name}</div>
        <div className="text-[11px] text-muted-foreground">{t.roles[role]}</div>
      </div>
      <button type="button" onClick={signOut} className="grid size-8 place-items-center rounded-full text-muted-foreground transition-colors hover:bg-card hover:text-foreground" aria-label={t.dash.signOut} title={t.dash.signOut}>
        <LogOut className="size-4" />
      </button>
    </div>
  );

  return (
    <ToastProvider>
    <div className="flex min-h-dvh bg-canvas">
      <aside className="sticky top-3 m-3 mr-0 hidden h-[calc(100dvh-1.5rem)] w-64 shrink-0 flex-col gap-7 overflow-y-auto rounded-[1.5rem] bg-card p-4 shadow-card lg:flex">
        <div className="px-2 pt-1"><Logo href={ROLE_HOME[role]} /></div>
        {nav()}
        <div className="mt-auto">{userCard}</div>
      </aside>

      <AnimatePresence>
        {drawer && (
          <>
            <motion.div className="fixed inset-0 z-1100 bg-black/30 backdrop-blur-[2px] lg:hidden" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setDrawer(false)} />
            <motion.aside
              className="frost-panel fixed inset-y-2 left-2 z-1200 flex w-72 flex-col gap-6 overflow-y-auto rounded-[1.5rem] p-4 lg:hidden"
              initial={{ x: "-100%" }}
              animate={{ x: 0 }}
              exit={{ x: "-100%" }}
              transition={{ type: "spring", stiffness: 380, damping: 36 }}
            >
              <div className="flex items-center justify-between">
                <Logo href={ROLE_HOME[role]} />
                <button type="button" onClick={() => setDrawer(false)} className="grid size-9 place-items-center rounded-full bg-muted" aria-label="Close menu"><X className="size-4" /></button>
              </div>
              {nav(() => setDrawer(false))}
              <div className="mt-auto">{userCard}</div>
            </motion.aside>
          </>
        )}
      </AnimatePresence>

      <div className="relative flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-1000 px-2 pt-2 pb-3 lg:px-6">
          {/* Soft fade behind the floating pills, so content slides under the bar instead of showing through it */}
          <div aria-hidden className="pointer-events-none absolute inset-0 -z-10 bg-linear-to-b from-background via-background/85 to-transparent" />
          <div className="flex h-16 items-center justify-between gap-3 px-2">
            <div className="flex items-center gap-3">
              <button type="button" onClick={() => setDrawer(true)} className="frost-panel grid size-10 place-items-center rounded-full lg:hidden" aria-label="Open menu"><Menu className="size-4" /></button>
              <span className="lg:hidden"><Logo href={ROLE_HOME[role]} /></span>
            </div>
            <PageSearch items={NAV[role].map((i) => ({ href: i.href, label: t.dash[i.key], icon: i.icon }))} />
            <div className="flex items-center gap-2">
              {role === "user" && (
                <Link href="/dashboard/emergency" className="inline-flex h-10 items-center gap-1.5 rounded-full bg-red-600 px-3.5 text-sm font-medium text-white shadow-[0_6px_16px_-6px_rgb(220_38_38/0.7)] hover:bg-red-700">
                  <Siren className="size-4" /> <span className="hidden sm:inline">Urgent help</span>
                </Link>
              )}
              <LanguageToggle className="hidden sm:inline-flex" />
              {/* A patient's avatar carries the completion ring and an amber dot while key answers are missing (owner, 3 Dec 2026) */}
              {role === "user" ? (
                <ProfileAvatar name={state.session.name} className="hidden sm:block" />
              ) : role === "doctor" || role === "institution" || role === "org" ? (
                <AccountAvatar className="hidden sm:block" />
              ) : (
                <span className="hidden size-10 place-items-center rounded-full bg-ink text-sm font-medium text-ink-foreground shadow-card sm:grid" title={state.session.name}>
                  {state.session.name[0]}
                </span>
              )}
            </div>
          </div>
          {role === "user" && <EmergencyBanner />}
        </header>
        <main className="relative mx-auto w-full max-w-7xl flex-1 px-4 pt-4 pb-24 lg:px-8 lg:pb-12">
          {children}
          {/* Round 1 rule: every screen says its data is sample data. Plain text: the owner removed the capsules (3 Dec 2026). */}
          <p className="mt-12 text-xs text-muted-foreground">
            {l("Sample data: all people, readings and reports shown are fictional. Health information, not a diagnosis.", "নমুনা ডেটা: এখানে দেখানো সব মানুষ, রিডিং আর রিপোর্ট কাল্পনিক। স্বাস্থ্যতথ্য, রোগনির্ণয় নয়।")}
          </p>
        </main>
      </div>

      {role === "user" && <ChatWidget />}
      {/* A patient who has just signed up answers the health questions first (owner, 3 Dec 2026). Never over the emergency page. */}
      {role === "user" && <Onboarding open={!!state.onboarding && pathname !== "/dashboard/emergency"} />}
      {(role === "doctor" || role === "institution" || role === "org") && <AccountSetup />}
    </div>
    </ToastProvider>
  );
}

/** Jump to any page in this dashboard by typing its name (front-end only). */
function PageSearch({ items }: { items: { href: string; label: string; icon: React.ComponentType<{ className?: string }> }[] }) {
  const router = useRouter();
  const [q, setQ] = useState("");
  const [open, setOpen] = useState(false);
  const matches = items.filter((i) => i.label.toLowerCase().includes(q.trim().toLowerCase()));
  const go = (href: string) => {
    setQ("");
    setOpen(false);
    router.push(href);
  };
  return (
    <div className="relative hidden w-full max-w-sm md:block">
      <div className="frost-panel flex h-11 items-center gap-2.5 rounded-full pr-1.5 pl-1.5 focus-within:ring-2 focus-within:ring-ring/30">
        <span className="grid size-8 place-items-center rounded-full bg-ink text-ink-foreground"><Search className="size-4" /></span>
        <input
          value={q}
          onChange={(e) => { setQ(e.target.value); setOpen(true); }}
          onFocus={() => setOpen(true)}
          onBlur={() => setTimeout(() => setOpen(false), 120)}
          onKeyDown={(e) => { if (e.key === "Enter" && matches[0]) go(matches[0].href); if (e.key === "Escape") setOpen(false); }}
          placeholder="Search pages…"
          aria-label="Search dashboard pages"
          className="min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-muted-foreground"
        />
      </div>
      <AnimatePresence>
        {open && (
          <motion.ul
            initial={{ opacity: 0, y: -6, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -6, scale: 0.98 }}
            transition={{ duration: 0.16 }}
            className="frost-panel absolute inset-x-0 top-13 z-10 flex flex-col gap-0.5 rounded-2xl p-1.5"
          >
            {matches.length === 0 && <li className="px-3 py-2 text-sm text-muted-foreground">No page matches</li>}
            {matches.map(({ href, label, icon: Icon }) => (
              <li key={href}>
                <button type="button" onMouseDown={(e) => e.preventDefault()} onClick={() => go(href)} className="flex w-full items-center gap-3 rounded-xl px-3 py-2 text-left text-sm hover:bg-muted">
                  <Icon className="size-4 text-muted-foreground" /> {label}
                </button>
              </li>
            ))}
          </motion.ul>
        )}
      </AnimatePresence>
    </div>
  );
}

function EmergencyBanner() {
  const { state, update } = useDemo();
  const l = useL();
  const pathname = usePathname();
  return (
    <AnimatePresence>
      {state.emergency && pathname !== "/dashboard/emergency" && (
        <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden px-2 pb-2">
          {/* A floating rounded bar, like the other header pills (a full-width band looked broken over the content) */}
          {/* Owner, 4 Dec 2026 (DESIGN.md #30): a white card with a red dot; red stays on the action only */}
          <div className="mt-1 flex flex-wrap items-center justify-between gap-3 rounded-[1.25rem] bg-card px-4 py-2.5 text-sm text-foreground shadow-card">
            <span className="flex items-center gap-2.5 font-medium">
              <span aria-hidden className="relative flex size-2.5">
                <span className="absolute inset-0 rounded-full bg-red-600 opacity-60 motion-safe:animate-ping" />
                <span className="relative size-2.5 rounded-full bg-red-600" />
              </span>
              {l("Urgent guidance is on. Tasks and points are paused.", "জরুরি পরামর্শ চালু আছে। কাজ আর পয়েন্ট আপাতত বন্ধ।")}
            </span>
            <span className="flex gap-2">
              <Link href="/dashboard/emergency" className="inline-flex items-center gap-1.5 rounded-full bg-red-600 px-3.5 py-1.5 font-semibold text-white hover:bg-red-700">
                <Siren className="size-3.5" aria-hidden /> {l("Open urgent help", "জরুরি সাহায্য খুলুন")}
              </Link>
              <button type="button" onClick={() => update((s) => ({ ...s, emergency: false }))} className="rounded-full bg-ink px-3.5 py-1.5 font-semibold text-ink-foreground hover:bg-black">
                {l("I'm safe now", "আমি এখন নিরাপদ")}
              </button>
            </span>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
