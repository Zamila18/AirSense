"use client";

import { motion } from "motion/react";
import { SampleDataBadge } from "@/components/SampleDataBadge";
import { ChromaticBase } from "@/components/LiquidGlass";
import { cn } from "@/lib/utils";

export function Section({ className, children, id }: { className?: string; children: React.ReactNode; id?: string }) {
  return (
    <section id={id} className={cn("mx-auto w-full max-w-7xl px-4 py-16 sm:px-6 lg:py-24", className)}>
      {children}
    </section>
  );
}

export function SectionHeading({ eyebrow, title, sub, center }: { eyebrow?: string; title: React.ReactNode; sub?: React.ReactNode; center?: boolean }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-80px" }}
      transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
      className={cn("mb-10 flex max-w-2xl flex-col gap-3", center && "mx-auto items-center text-center")}
    >
      {eyebrow && <span className="text-sm font-semibold tracking-wide text-primary uppercase">{eyebrow}</span>}
      <h2 className="text-3xl font-semibold tracking-tight sm:text-4xl">{title}</h2>
      {sub && <p className="text-lg text-muted-foreground">{sub}</p>}
    </motion.div>
  );
}

/** Page intro band for inner public pages. */
export function PageHero({ eyebrow, title, sub, children }: { eyebrow?: string; title: React.ReactNode; sub?: React.ReactNode; children?: React.ReactNode }) {
  return (
    <div className="relative -mt-22 overflow-hidden border-b bg-linear-to-b from-secondary/60 to-background pt-22">
      <ChromaticBase className="h-56 dark:opacity-45" />
      <div className="pointer-events-none absolute -top-24 right-0 size-96 rounded-full bg-primary/10 blur-3xl" />
      <div className="pointer-events-none absolute -top-20 left-1/4 h-48 w-lg rounded-full bg-linear-to-r from-teal-300/25 via-sky-300/20 to-violet-300/20 blur-3xl dark:from-teal-500/10 dark:via-sky-500/10 dark:to-violet-500/10" />
      <div className="relative mx-auto flex max-w-7xl flex-col gap-4 px-4 py-14 sm:px-6 lg:py-20">
        <div className="flex flex-wrap items-center gap-2">
          {eyebrow && <span className="text-sm font-semibold tracking-wide text-primary uppercase">{eyebrow}</span>}
          <SampleDataBadge />
        </div>
        <h1 className="max-w-3xl text-4xl font-semibold tracking-tight sm:text-5xl">{title}</h1>
        {sub && <p className="max-w-2xl text-lg text-muted-foreground">{sub}</p>}
        {children}
      </div>
    </div>
  );
}

export function Reveal({ children, className, delay = 0 }: { children: React.ReactNode; className?: string; delay?: number }) {
  return (
    <motion.div
      className={className}
      initial={{ opacity: 0, y: 20 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-60px" }}
      transition={{ duration: 0.5, delay, ease: [0.22, 1, 0.36, 1] }}
    >
      {children}
    </motion.div>
  );
}
