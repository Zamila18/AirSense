"use client";

// Public website. Navbar after bevel.health (DESIGN.md #22): logo | frosted link pill | actions.
// The links scroll the one-page homepage to its sections (DESIGN.md #5); from any other
// page they open the homepage at that section.
import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import { Siren, ChevronDown, Stethoscope, Building2, User, ArrowRight } from "lucide-react";
import { Logo } from "@/components/Logo";
import { ChatWidget } from "@/components/ChatWidget";
import { SampleDataBadge } from "@/components/SampleDataBadge";
import { Welcome, useFirstVisit } from "@/components/Welcome";
import { useI18n, useL } from "@/lib/i18n";
import { useDemo, ROLE_HOME } from "@/lib/demo-store";
import { cn } from "@/lib/utils";

const LINKS = [
  { key: "live", id: "live" },
  { key: "map", id: "map" },
  { key: "forecast", id: "forecast" },
  { key: "how", id: "how-it-works" },
] as const;

const AUDIENCE = [
  { key: "doctors", id: "for-doctors", icon: Stethoscope, sub: ["Plans, checkpoints, Day-30 reviews", "প্ল্যান, চেকপয়েন্ট আর ৩০তম দিনের রিভিউ"] },
  { key: "orgs", id: "for-organizations", icon: Building2, sub: ["Hotspots and citizen reports", "হটস্পট আর নাগরিকদের রিপোর্ট"] },
] as const;

const SECTION_IDS = [...LINKS, ...AUDIENCE].map((l) => l.id as string);

/** The homepage section under the middle of the screen, or null (hero, other pages). */
function useActiveSection(enabled: boolean) {
  const [active, setActive] = useState<string | null>(null);
  useEffect(() => {
    if (!enabled) return;
    let raf = 0;
    const check = () => {
      raf = 0;
      const mid = window.innerHeight * 0.45;
      let found: string | null = null;
      for (const id of SECTION_IDS) {
        const r = document.getElementById(id)?.getBoundingClientRect();
        if (r && r.top <= mid && r.bottom > mid) {
          found = id;
          break;
        }
      }
      setActive(found);
    };
    const schedule = () => {
      if (!raf) raf = requestAnimationFrame(check);
    };
    schedule();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
    };
  }, [enabled]);
  return enabled ? active : null;
}

/**
 * Click handler for a section link. On the homepage it scrolls smoothly and updates the
 * address; elsewhere the Link's own href (/#id) opens the homepage at that section.
 */
function useSectionNav() {
  const pathname = usePathname();
  return useCallback(
    (id: string, after?: () => void) => (e: React.MouseEvent) => {
      after?.();
      if (pathname !== "/") return;
      const el = document.getElementById(id);
      if (!el) return;
      e.preventDefault();
      const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      el.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
      window.history.replaceState(null, "", `/#${id}`);
    },
    [pathname],
  );
}

type Go = ReturnType<typeof useSectionNav>;

function LangButton({ className }: { className?: string }) {
  const { t, lang, toggle } = useI18n();
  return (
    <button type="button" lang={lang === "en" ? "bn" : "en"} onClick={toggle} className={cn("rounded-full px-3 py-1.5 text-[15px] font-medium text-foreground/60 transition-colors hover:text-foreground", className)}>
      {t.language}
    </button>
  );
}

function WhoItsFor({ active, go }: { active: string | null; go: Go }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const { t } = useI18n();
  const l = useL();
  const isActive = AUDIENCE.some((a) => a.id === active);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => !ref.current?.contains(e.target as Node) && setOpen(false);
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <div ref={ref} className="relative" onMouseEnter={() => setOpen(true)} onMouseLeave={() => setOpen(false)}>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-haspopup="true"
        className={cn("flex items-center gap-1 rounded-full px-3.5 py-1.5 text-[15px] font-medium transition-colors xl:px-4", isActive ? "text-foreground" : "text-foreground/60 hover:text-foreground")}
      >
        {l("Who it's for", "কাদের জন্য")}
        <ChevronDown className={cn("size-3.5 transition-transform", open && "rotate-180")} />
      </button>
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: 6, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 6, scale: 0.97 }}
            transition={{ duration: 0.16 }}
            className="absolute top-full left-1/2 w-80 -translate-x-1/2 pt-3"
          >
            <div className="frost-panel flex flex-col gap-1 rounded-3xl p-2">
              {AUDIENCE.map(({ key, id, icon: Icon, sub }) => (
                <Link key={id} href={`/#${id}`} onClick={go(id, () => setOpen(false))} className="flex items-center gap-3 rounded-2xl p-3 transition-colors hover:bg-muted">
                  <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-secondary text-primary"><Icon className="size-5" /></span>
                  <span className="leading-tight">
                    <span className="block text-sm font-semibold">{t.site[key]}</span>
                    <span className="text-xs text-muted-foreground">{l(sub[0], sub[1])}</span>
                  </span>
                </Link>
              ))}
              <Link href="/signup?as=user" onClick={() => setOpen(false)} className="flex items-center gap-3 rounded-2xl p-3 transition-colors hover:bg-muted">
                <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-leaf/15 text-leaf"><User className="size-5" /></span>
                <span className="leading-tight">
                  <span className="block text-sm font-semibold">{l("People & families", "ব্যক্তি ও পরিবার")}</span>
                  <span className="text-xs text-muted-foreground">{l("Your personal Danger Meter and plan", "আপনার নিজের ঝুঁকি মিটার আর প্ল্যান")}</span>
                </span>
              </Link>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function CtaPill({ onNavigate, className }: { onNavigate?: () => void; className?: string }) {
  const { t } = useI18n();
  const { state } = useDemo();
  const href = state.session ? ROLE_HOME[state.session.role] : "/signup";
  const label = state.session ? t.site.dashboard : t.site.signup;
  return (
    <Link href={href} onClick={onNavigate} className={cn("btn-ink h-11 px-5 text-[15px]", className)}>
      {label}
    </Link>
  );
}

/** Bevel's three-line menu icon (lines of different lengths), turning into a cross. */
function MenuIcon({ open }: { open: boolean }) {
  return (
    <span aria-hidden className="relative flex size-5 items-center justify-end">
      <span className={cn("absolute h-0.5 rounded-full bg-current transition-all duration-200", open ? "w-5 rotate-45" : "w-5 -translate-y-1.5")} />
      <span className={cn("absolute h-0.5 rounded-full bg-current transition-all duration-200", open ? "w-0 opacity-0" : "w-2.5")} />
      <span className={cn("absolute h-0.5 rounded-full bg-current transition-all duration-200", open ? "w-5 -rotate-45" : "w-3.5 translate-y-1.5")} />
    </span>
  );
}

export function SiteShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { t } = useI18n();
  const l = useL();
  const { state, update } = useDemo();
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const active = useActiveSection(pathname === "/");
  const go = useSectionNav();
  // First visit to the homepage: the welcome questions (owner, 3 Dec 2026)
  const [welcome, closeWelcome] = useFirstVisit(pathname === "/");

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <>
      {/* While the welcome is open, the page behind it can't be reached by keyboard or screen reader */}
      <div className="flex min-h-dvh flex-col" inert={welcome}>
        <header className="fixed inset-x-0 top-0 z-1000 px-3 pt-3 sm:px-5 sm:pt-4">
          <div className="mx-auto flex max-w-[90rem] items-center justify-between gap-3">
            {/* Left: logo (gains a frosted backing once the page scrolls under it).
                The header frost is denser than Bevel's 60% so it stays readable over the dark sections. */}
            <div className={cn("rounded-full py-1.5 pr-4 pl-1.5 transition-all duration-300", scrolled && "frost bg-white/85 shadow-card")}>
              <Logo />
            </div>

            {/* Centre: frosted link pill */}
            <nav aria-label={l("Main", "প্রধান মেনু")} className="frost hidden items-center rounded-[2rem] bg-white/85 p-2 shadow-card lg:flex">
              {LINKS.map(({ key, id }) => (
                <Link
                  key={id}
                  href={`/#${id}`}
                  onClick={go(id)}
                  aria-current={active === id ? "location" : undefined}
                  className={cn("rounded-full px-3.5 py-1.5 text-[15px] font-medium transition-colors xl:px-4", active === id ? "text-foreground" : "text-foreground/60 hover:text-foreground")}
                >
                  {t.site[key]}
                </Link>
              ))}
              <WhoItsFor active={active} go={go} />
              <span className="mx-1 h-5 w-px bg-foreground/10" aria-hidden />
              <LangButton />
            </nav>

            {/* Right: actions */}
            <div className="flex items-center gap-2">
              <Link href="/emergency" aria-label={t.site.urgent} title={t.site.urgent} className="hidden size-11 place-items-center rounded-full bg-red-600 text-white shadow-[0_8px_20px_-8px_rgb(220_38_38/0.7)] transition-colors hover:bg-red-700 sm:grid">
                <Siren className="size-4" />
              </Link>
              {/* Owner, 3 Dec 2026: the Log in button stays visible (from tablet width up). Signed in, the
                  same place offers Log out, so the button never just disappears. */}
              <div className={cn("hidden items-center gap-1 rounded-full transition-all duration-300 md:flex", scrolled && "frost bg-white/85 p-1 shadow-card")}>
                {state.session ? (
                  <button
                    type="button"
                    onClick={() => update((s) => ({ ...s, session: null }))}
                    className="btn-outline h-11 px-5 text-[15px]"
                  >
                    {t.dash.signOut}
                  </button>
                ) : (
                  <Link href="/login" className="btn-outline h-11 px-5 text-[15px]">
                    {t.site.login}
                  </Link>
                )}
                <CtaPill />
              </div>
              <button
                type="button"
                onClick={() => setOpen((o) => !o)}
                className="frost grid size-11 place-items-center rounded-full bg-white/85 text-foreground shadow-card lg:hidden"
                aria-label={l("Menu", "মেনু")}
                aria-expanded={open}
              >
                <MenuIcon open={open} />
              </button>
            </div>
          </div>

          {/* Phone / tablet panel */}
          <AnimatePresence>
            {open && (
              <motion.nav
                aria-label={l("Main", "প্রধান মেনু")}
                initial={{ opacity: 0, y: -8, scale: 0.98 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -8, scale: 0.98 }}
                transition={{ duration: 0.18 }}
                className="frost-panel mx-auto mt-3 flex max-w-[90rem] flex-col gap-1 rounded-3xl p-3 lg:hidden"
              >
                {[...LINKS, ...AUDIENCE].map(({ key, id }) => (
                  <Link
                    key={id}
                    href={`/#${id}`}
                    onClick={go(id, () => setOpen(false))}
                    className={cn("rounded-2xl px-4 py-3 text-lg font-medium tracking-tight transition-colors", active === id ? "bg-muted text-foreground" : "text-foreground/70 hover:bg-muted")}
                  >
                    {t.site[key]}
                  </Link>
                ))}
                <div className="mt-2 flex flex-wrap items-center gap-2 border-t border-foreground/10 pt-3">
                  <CtaPill onNavigate={() => setOpen(false)} />
                  {!state.session && (
                    <Link href="/login" onClick={() => setOpen(false)} className="btn-outline h-11 px-5 text-[15px]">{t.site.login}</Link>
                  )}
                  <LangButton />
                  <Link href="/emergency" onClick={() => setOpen(false)} className="ml-auto inline-flex h-11 items-center gap-1.5 rounded-full bg-red-600 px-4 text-sm font-semibold text-white">
                    <Siren className="size-4" /> {t.site.urgent}
                  </Link>
                </div>
              </motion.nav>
            )}
          </AnimatePresence>
        </header>

        {/* pt-22 clears the floating navbar; hero panels pull themselves back under it with -mt-20 */}
        <main className="flex-1 pt-22">{children}</main>

        <footer className="container-wide pt-20 pb-10">
          <div className="grid gap-10 border-t pt-12 md:grid-cols-[1.6fr_1fr_1fr_1fr]">
            <div className="flex flex-col gap-4">
              <Logo />
              <p className="max-w-sm text-muted-foreground">
                {l(
                  "Personal air-health for Dhaka. Health information, not a diagnosis. In an emergency call 999.",
                  "ঢাকার বাতাস, আপনার শরীরের মাপে। এটা স্বাস্থ্যবিষয়ক তথ্য, রোগ নির্ণয় নয়। জরুরি অবস্থায় ৯৯৯-এ কল করুন।",
                )}
              </p>
              <SampleDataBadge className="self-start" />
            </div>
            <FooterCol title={l("Explore", "ঘুরে দেখুন")}>
              {LINKS.map(({ key, id }) => <Link key={id} href={`/#${id}`} onClick={go(id)} className="font-medium hover:text-foreground/60">{t.site[key]}</Link>)}
            </FooterCol>
            <FooterCol title={l("Join", "যোগ দিন")}>
              <Link href="/signup" className="font-medium hover:text-foreground/60">{t.site.signup}</Link>
              <Link href="/login" className="font-medium hover:text-foreground/60">{t.site.login}</Link>
              {AUDIENCE.map(({ key, id }) => <Link key={id} href={`/#${id}`} onClick={go(id)} className="font-medium hover:text-foreground/60">{t.site[key]}</Link>)}
            </FooterCol>
            <FooterCol title={l("Help", "সাহায্য")}>
              <Link href="/emergency" className="inline-flex items-center gap-1.5 font-medium text-red-700 hover:text-red-800"><Siren className="size-4" /> {t.site.urgent}</Link>
              <Link href="/admin/login" className="inline-flex items-center gap-1 font-medium hover:text-foreground/60">{l("Admin portal", "অ্যাডমিন পোর্টাল")} <ArrowRight className="size-3.5" /></Link>
            </FooterCol>
          </div>
          <p className="mt-12 text-xs text-muted-foreground">
            {l(
              "AirSense · Aethermind 2026 National Innovation Challenge entry · Round 1 static mockup. All people, readings and reports shown are fictional sample data. Map tiles © OpenStreetMap contributors.",
              "AirSense · Aethermind 2026 জাতীয় উদ্ভাবন প্রতিযোগিতায় জমা · রাউন্ড ১-এর স্ট্যাটিক মকআপ। এখানে দেখানো সব মানুষ, রিডিং আর রিপোর্ট কাল্পনিক নমুনা। ম্যাপ টাইল: © OpenStreetMap contributors।",
            )}
          </p>
        </footer>

        <ChatWidget />
      </div>
      <Welcome open={welcome} onClose={closeWelcome} />
    </>
  );
}

function FooterCol({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-3">
      <span className="eyebrow text-muted-foreground">{title}</span>
      {children}
    </div>
  );
}
