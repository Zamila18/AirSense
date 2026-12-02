"use client";

// Public website. Floating liquid-glass navbar: logo | glass link pill | glass actions.
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import { Menu, X, Siren, ArrowRight, ChevronDown, Stethoscope, Building2, User } from "lucide-react";
import { Logo } from "@/components/Logo";
import { ThemeSwitch } from "@/components/toggles";
import { ChatWidget } from "@/components/ChatWidget";import { SampleDataBadge } from "@/components/SampleDataBadge";
import { useI18n } from "@/lib/i18n";
import { useDemo, ROLE_HOME } from "@/lib/demo-store";
import { cn } from "@/lib/utils";

const LINKS = [
  { key: "live", href: "/live" },
  { key: "map", href: "/map" },
  { key: "forecast", href: "/forecast" },
  { key: "how", href: "/how-it-works" },
] as const;

const AUDIENCE = [
  { key: "doctors", href: "/for-doctors", icon: Stethoscope, sub: "Plans, checkpoints, Day-30 reviews" },
  { key: "orgs", href: "/for-organizations", icon: Building2, sub: "Hotspots and citizen reports" },
] as const;

const spring = { type: "spring", stiffness: 420, damping: 34 } as const;

function LangButton({ className }: { className?: string }) {
  const { t, toggle } = useI18n();
  return (
    <button type="button" onClick={toggle} className={cn("rounded-full px-3 py-2 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground", className)}>
      {t.language}
    </button>
  );
}

function WhoItsFor({ active }: { active: boolean }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const pathname = usePathname();
  const { t } = useI18n();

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
        className={cn("relative flex items-center gap-1 rounded-full px-3 py-2 text-sm font-medium xl:px-3.5 transition-colors", active ? "text-foreground" : "text-muted-foreground hover:text-foreground")}
      >
        {active && <motion.span layoutId="glass-nav" className="glass-knob absolute inset-0 rounded-full" transition={spring} />}
        <span className="relative">Who it&apos;s for</span>
        <ChevronDown className={cn("relative size-3.5 transition-transform", open && "rotate-180")} />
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
            <div className="glass flex flex-col gap-1 rounded-3xl p-2">
              {AUDIENCE.map(({ key, href, icon: Icon, sub }) => (
                <Link
                  key={href}
                  href={href}
                  onClick={() => setOpen(false)}
                  className={cn("flex items-center gap-3 rounded-2xl p-3 transition-colors hover:bg-background/60", pathname === href && "bg-background/60")}
                >
                  <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-primary/10 text-primary"><Icon className="size-5" /></span>
                  <span className="leading-tight">
                    <span className="block text-sm font-semibold">{t.site[key]}</span>
                    <span className="text-xs text-muted-foreground">{sub}</span>
                  </span>
                </Link>
              ))}
              <Link href="/signup?as=user" onClick={() => setOpen(false)} className="flex items-center gap-3 rounded-2xl p-3 transition-colors hover:bg-background/60">
                <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-leaf/15 text-leaf"><User className="size-5" /></span>
                <span className="leading-tight">
                  <span className="block text-sm font-semibold">People &amp; families</span>
                  <span className="text-xs text-muted-foreground">Your personal Danger Meter and plan</span>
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
    <Link href={href} onClick={onNavigate} className={cn("glass group inline-flex h-12 items-center gap-3 rounded-full pr-1.5 pl-5 text-sm font-semibold", className)}>
      {label}
      <span className="grid size-9 place-items-center rounded-full bg-primary text-primary-foreground shadow-md transition-transform group-hover:translate-x-0.5">
        <ArrowRight className="size-4" />
      </span>
    </Link>
  );
}

export function SiteShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { t } = useI18n();
  const { state } = useDemo();
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const audienceActive = AUDIENCE.some((a) => a.href === pathname);

  return (
    <div className="flex min-h-dvh flex-col">
      <header className="fixed inset-x-0 top-0 z-[1000] px-3 pt-3 sm:px-5 sm:pt-4">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-3">
          {/* Left: logo (gains a glass backing once the page scrolls under it) */}
          <div className={cn("rounded-full py-1.5 pr-4 pl-1.5 transition-all duration-300", scrolled && "glass")}>
            <Logo />
          </div>

          {/* Centre: glass link pill */}
          <nav aria-label="Main" className="glass hidden items-center gap-0.5 rounded-full p-1.5 lg:flex">
            {LINKS.map(({ key, href }) => {
              const active = pathname === href;
              return (
                <Link
                  key={href}
                  href={href}
                  aria-current={active ? "page" : undefined}
                  className={cn("relative rounded-full px-3 py-2 text-sm font-medium xl:px-3.5 transition-colors", active ? "text-foreground" : "text-muted-foreground hover:text-foreground")}
                >
                  {active && <motion.span layoutId="glass-nav" className="glass-knob absolute inset-0 rounded-full" transition={spring} />}
                  <span className="relative">{t.site[key]}</span>
                </Link>
              );
            })}
            <WhoItsFor active={audienceActive} />
            <span className="mx-1 h-6 w-px bg-foreground/10" aria-hidden />
            <LangButton />
            <ThemeSwitch />
          </nav>

          {/* Right: actions */}
          <div className="flex items-center gap-2">
            <Link href="/emergency" aria-label={t.site.urgent} title={t.site.urgent} className="hidden size-10 place-items-center rounded-full bg-red-600/90 text-white shadow-lg ring-1 ring-white/40 backdrop-blur transition-colors hover:bg-red-600 sm:grid">
              <Siren className="size-4" />
            </Link>
            {!state.session && (
              <Link href="/login" className="hidden h-12 items-center rounded-full px-4 text-sm font-semibold text-foreground/80 transition-colors hover:text-foreground xl:inline-flex">
                {t.site.login}
              </Link>
            )}
            <CtaPill className="hidden md:inline-flex" />
            <div className="glass flex items-center gap-0.5 rounded-full p-1 lg:hidden">
              <ThemeSwitch />
              <button type="button" onClick={() => setOpen((o) => !o)} className="grid size-8 place-items-center rounded-full text-foreground" aria-label="Menu" aria-expanded={open}>
                <AnimatePresence mode="wait" initial={false}>
                  <motion.span key={open ? "x" : "menu"} initial={{ rotate: -90, opacity: 0 }} animate={{ rotate: 0, opacity: 1 }} exit={{ rotate: 90, opacity: 0 }} transition={{ duration: 0.15 }}>
                    {open ? <X className="size-4" /> : <Menu className="size-4" />}
                  </motion.span>
                </AnimatePresence>
              </button>
            </div>
          </div>
        </div>

        {/* Phone / tablet panel */}
        <AnimatePresence>
          {open && (
            <motion.nav
              aria-label="Main"
              initial={{ opacity: 0, y: -8, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -8, scale: 0.98 }}
              transition={{ duration: 0.18 }}
              className="glass mx-auto mt-3 flex max-w-7xl flex-col gap-1 rounded-3xl p-3 lg:hidden"
            >
              {[...LINKS, ...AUDIENCE].map(({ key, href }) => (
                <Link key={href} href={href} onClick={() => setOpen(false)} className={cn("rounded-2xl px-4 py-3 font-medium transition-colors", pathname === href ? "glass-knob text-primary" : "hover:bg-background/60")}>
                  {t.site[key]}
                </Link>
              ))}
              <div className="mt-2 flex flex-wrap items-center gap-2 border-t border-foreground/10 pt-3">
                <CtaPill onNavigate={() => setOpen(false)} />
                {!state.session && (
                  <Link href="/login" onClick={() => setOpen(false)} className="inline-flex h-12 items-center rounded-full px-4 text-sm font-semibold">{t.site.login}</Link>
                )}
                <LangButton />
                <Link href="/emergency" onClick={() => setOpen(false)} className="ml-auto inline-flex h-10 items-center gap-1.5 rounded-full bg-red-600 px-4 text-sm font-semibold text-white">
                  <Siren className="size-4" /> {t.site.urgent}
                </Link>
              </div>
            </motion.nav>
          )}
        </AnimatePresence>
      </header>

      {/* pt-22 clears the floating navbar; heroes pull themselves back under it with -mt-22 */}
      <main className="flex-1 pt-22">{children}</main>

      <footer className="border-t bg-muted/50">
        <div className="mx-auto grid max-w-7xl gap-8 px-4 py-12 sm:px-6 md:grid-cols-4">
          <div className="flex flex-col gap-3 md:col-span-2">
            <Logo />
            <p className="max-w-sm text-sm text-muted-foreground">Personal air-health for Dhaka. Health information, not a diagnosis. In an emergency call 999.</p>
            <SampleDataBadge className="self-start" />
          </div>
          <div className="flex flex-col gap-2 text-sm">
            <span className="font-semibold">Explore</span>
            {LINKS.map(({ key, href }) => <Link key={href} href={href} className="text-muted-foreground hover:text-foreground">{t.site[key]}</Link>)}
          </div>
          <div className="flex flex-col gap-2 text-sm">
            <span className="font-semibold">Join</span>
            <Link href="/signup" className="text-muted-foreground hover:text-foreground">{t.site.signup}</Link>
            <Link href="/for-doctors" className="text-muted-foreground hover:text-foreground">{t.site.doctors}</Link>
            <Link href="/for-organizations" className="text-muted-foreground hover:text-foreground">{t.site.orgs}</Link>
            <Link href="/admin/login" className="text-muted-foreground hover:text-foreground">Admin portal</Link>
          </div>
        </div>
        <div className="border-t">
          <p className="mx-auto max-w-7xl px-4 py-5 text-xs text-muted-foreground sm:px-6">
            AirSense BD · Aethermind 2026 National Innovation Challenge entry · Round 1 static mockup. All people, readings and reports shown are fictional sample data. Map
            tiles © OpenStreetMap contributors.
          </p>
        </div>
      </footer>

      <ChatWidget />    </div>
  );
}
