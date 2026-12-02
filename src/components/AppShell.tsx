"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion } from "motion/react";
import { Home, Map, Activity, Megaphone, User, Languages } from "lucide-react";
import { Logo } from "@/components/Logo";
import { RoleSwitch } from "@/components/RoleSwitch";
import { SampleDataBadge } from "@/components/SampleDataBadge";
import { useI18n } from "@/lib/i18n";
import { cn } from "@/lib/utils";

const TABS = [
  { key: "home", href: "/", icon: Home },
  { key: "map", href: "/map", icon: Map },
  { key: "progress", href: "/plan", icon: Activity },
  { key: "report", href: "/reports", icon: Megaphone },
  { key: "profile", href: "/profile", icon: User },
] as const;

function isActive(pathname: string, href: string) {
  return href === "/" ? pathname === "/" : pathname.startsWith(href);
}

function LanguageToggle() {
  const { t, toggle } = useI18n();
  return (
    <button
      type="button"
      onClick={toggle}
      className="inline-flex items-center gap-1.5 rounded-full border bg-card px-3 py-1.5 text-sm font-medium transition-colors hover:bg-accent"
    >
      <Languages className="size-4" aria-hidden />
      {t.language}
    </button>
  );
}

/**
 * DESIGN.md #5: bottom tab bar on phones, left side rail on desktop (lg and up).
 */
export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { t } = useI18n();

  return (
    <div className="flex min-h-dvh">
      {/* Desktop side rail */}
      <aside className="sticky top-0 hidden h-dvh w-64 shrink-0 flex-col gap-8 border-r bg-sidebar p-5 lg:flex">
        <Logo />
        <nav className="flex flex-col gap-1">
          {TABS.map(({ key, href, icon: Icon }) => {
            const active = isActive(pathname, href);
            return (
              <Link
                key={key}
                href={href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "relative flex items-center gap-3 rounded-xl px-3 py-2.5 font-medium transition-colors",
                  active ? "text-sidebar-accent-foreground" : "text-muted-foreground hover:text-foreground",
                )}
              >
                {active && (
                  <motion.span
                    layoutId="rail-active"
                    className="absolute inset-0 rounded-xl bg-sidebar-accent"
                    transition={{ type: "spring", stiffness: 400, damping: 34 }}
                  />
                )}
                <Icon className="relative size-5" aria-hidden />
                <span className="relative">{t.nav[key]}</span>
              </Link>
            );
          })}
        </nav>
        <div className="mt-auto flex flex-col items-start gap-3">
          <SampleDataBadge />
          <LanguageToggle />
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top bar: logo on phones; role switch on every size */}
        <header className="sticky top-0 z-20 flex flex-wrap items-center justify-between gap-3 border-b bg-background/85 px-4 py-3 backdrop-blur lg:px-8">
          <div className="lg:hidden">
            <Logo />
          </div>
          <RoleSwitch />
          <div className="flex items-center gap-2 lg:hidden">
            <LanguageToggle />
          </div>
        </header>

        <main className="flex-1 px-4 pt-6 pb-28 lg:px-8 lg:pb-10">{children}</main>

        {/* Phone bottom tabs */}
        <nav className="fixed inset-x-0 bottom-0 z-20 border-t bg-card/95 pb-[env(safe-area-inset-bottom)] backdrop-blur lg:hidden">
          <ul className="mx-auto grid max-w-lg grid-cols-5">
            {TABS.map(({ key, href, icon: Icon }) => {
              const active = isActive(pathname, href);
              return (
                <li key={key}>
                  <Link
                    href={href}
                    aria-current={active ? "page" : undefined}
                    className={cn(
                      "relative flex flex-col items-center gap-1 py-2.5 text-xs font-medium transition-colors",
                      active ? "text-primary" : "text-muted-foreground",
                    )}
                  >
                    {active && (
                      <motion.span
                        layoutId="tab-active"
                        className="absolute top-0 h-1 w-10 rounded-b-full bg-primary"
                        transition={{ type: "spring", stiffness: 400, damping: 34 }}
                      />
                    )}
                    <Icon className="size-5" aria-hidden />
                    {t.nav[key]}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>
      </div>
    </div>
  );
}
