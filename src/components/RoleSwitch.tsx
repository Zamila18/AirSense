"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion } from "motion/react";
import { useI18n } from "@/lib/i18n";
import { cn } from "@/lib/utils";

const ROLES = [
  { id: "patient", href: "/" },
  { id: "doctor", href: "/doctor" },
  { id: "authority", href: "/authority" },
] as const;

export type Role = (typeof ROLES)[number]["id"];

export function roleFor(pathname: string): Role {
  if (pathname.startsWith("/doctor")) return "doctor";
  if (pathname.startsWith("/authority")) return "authority";
  return "patient";
}

/** Demo-only switch so judges can see each user group's view. */
export function RoleSwitch({ className }: { className?: string }) {
  const { t } = useI18n();
  const active = roleFor(usePathname());

  return (
    <div
      role="group"
      aria-label={t.role.label}
      className={cn("inline-flex rounded-full bg-muted p-1 text-sm", className)}
    >
      {ROLES.map((role) => (
        <Link
          key={role.id}
          href={role.href}
          aria-current={active === role.id ? "page" : undefined}
          className={cn(
            "relative rounded-full px-3 py-1.5 font-medium transition-colors",
            active === role.id ? "text-primary-foreground" : "text-muted-foreground hover:text-foreground",
          )}
        >
          {active === role.id && (
            <motion.span
              layoutId="role-pill"
              className="absolute inset-0 rounded-full bg-primary"
              transition={{ type: "spring", stiffness: 400, damping: 32 }}
            />
          )}
          <span className="relative">{t.role[role.id]}</span>
        </Link>
      ))}
    </div>
  );
}
