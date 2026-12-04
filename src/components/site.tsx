"use client";

// Public-site building blocks. DESIGN.md #22: bevel.health design language
// (type scale, section rhythm, gradient hero panel, dark sections, tilted phone).
import { motion } from "motion/react";
import { cn } from "@/lib/utils";

/**
 * Full-bleed band with Bevel's section padding. `flush` drops the top padding: every homepage
 * section is flush, so the gap between any two sections is the same (owner, 3 Dec 2026).
 */
export function Section({ flush, className, innerClassName, children, ...props }: React.HTMLAttributes<HTMLElement> & {
  flush?: boolean;
  innerClassName?: string;
}) {
  return (
    <section className={cn(flush ? "section-pad-flush" : "section-pad", className)} {...props}>
      <div className={cn("container-wide", innerClassName)}>{children}</div>
    </section>
  );
}

export function SectionHeading({ eyebrow, title, sub, center, className }: {
  eyebrow?: string;
  title: React.ReactNode;
  sub?: React.ReactNode;
  center?: boolean;
  className?: string;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-80px" }}
      transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
      className={cn("mb-12 flex max-w-3xl flex-col gap-5 lg:mb-16", center && "mx-auto items-center text-center", className)}
    >
      {eyebrow && <span className="eyebrow text-muted-foreground">{eyebrow}</span>}
      <h2 className="text-title text-balance">{title}</h2>
      {sub && <p className="text-lead max-w-2xl text-muted-foreground">{sub}</p>}
    </motion.div>
  );
}

/** Inset rounded panel with the sky-to-cream gradient (hero, closing call to action, sign-in). */
export function HeroPanel({ className, children }: { className?: string; children: React.ReactNode }) {
  return <div className={cn("relative mx-2 overflow-hidden rounded-[1.5rem] bg-hero", className)}>{children}</div>;
}

/** Near-black card with a teal glow rising from the top, on a light section. */
export function DarkCard({ className, children }: { className?: string; children: React.ReactNode }) {
  return <div className={cn("theme-dark bg-dark-glow relative overflow-hidden rounded-[1.5rem]", className)}>{children}</div>;
}

/** Bevel's accent palette (owner, 4 Dec 2026, DESIGN.md #22, #30): the base for the card tints below and the review avatars. */
export const GLOW = {
  blue: "65 94 238",
  orange: "255 171 148",
  green: "49 206 1",
  teal: "131 227 222",
  lilac: "185 166 255",
  pink: "255 150 194",
  red: "244 108 65",
} as const;
export type GlowTone = keyof typeof GLOW;

/**
 * Very light solid tints of Bevel's accent palette, about as light as its #ebf0f8 card.
 * Owner, 4 Dec 2026 (DESIGN.md #22): cards are one solid colour, never white blended into another colour.
 */
export const TINT: Record<GlowTone, string> = {
  blue: "#e8edfd",
  orange: "#fdebe5",
  green: "#e8f6e2",
  teal: "#e3f6f4",
  lilac: "#f0ecfe",
  pink: "#fde9f1",
  red: "#fde8e1",
};

/** Bevel's feature card as one very light solid colour (its colour glow was dropped on 4 Dec 2026, DESIGN.md #22). */
export function TintCard({ tone = "teal", className, children }: { tone?: GlowTone; className?: string; children: React.ReactNode }) {
  return (
    <div className={cn("relative overflow-hidden rounded-[1.5rem]", className)} style={{ backgroundColor: TINT[tone] }}>
      {children}
    </div>
  );
}

/** Large white card with Bevel's 36px bento radius. */
export function BentoCard({ className, children }: { className?: string; children: React.ReactNode }) {
  return <div className={cn("rounded-[2.25rem] bg-card p-6 text-card-foreground shadow-card sm:p-8", className)}>{children}</div>;
}

/* Owner's reference: a premium phone mockup drawn in CSS.
   Owner, 3 Dec 2026: graphite finish, a thick frame, and the phone appears in the hero only. */
const METAL_FACE =
  "linear-gradient(135deg, #9a9ca1 0%, #5a5c61 12%, #36373b 34%, #232427 54%, #4b4d52 74%, #8b8d93 87%, #2a2b2e 100%)";
const METAL_SIDE = "linear-gradient(180deg, #7a7c81 0%, #44464a 28%, #2b2c30 58%, #575a5f 84%, #1f2023 100%)";
const RIM = 4; // px of metal edge seen from the front: the display fills almost the whole face
const BEZEL = 5; // px of black border around the display
const DEPTH = 46; // px of body thickness shown on the turned edge (owner: a thicker phone)
const SCREEN_GLARE = "linear-gradient(115deg, rgb(255 255 255 / 0.42) 0%, rgb(255 255 255 / 0.1) 26%, transparent 44%)";

/**
 * Premium phone mockup, tilted in 3D: a deep graphite body with side buttons, a thin metal edge
 * and bezel so the display fills almost the whole face, Dynamic Island with a camera lens, and a glass glare. Pure CSS around our own
 * screen content; no device images or brand marks. Children fill the screen (lay them out yourself).
 */
export function PhoneMockup({ className, children }: { className?: string; children: React.ReactNode }) {
  return (
    <div className={cn("relative mx-auto w-[min(25rem,80vw)]", className)} style={{ perspective: "1500px" }}>
      <div
        className="relative aspect-[392/852]"
        style={{ transformStyle: "preserve-3d", transform: "rotateZ(-9deg) rotateY(-28deg) rotateX(8deg)" }}
      >
        {/* Frame thickness: thin metal slabs stacked behind the face */}
        {Array.from({ length: DEPTH }, (_, i) => (
          <div
            key={i}
            aria-hidden
            className="absolute inset-0 rounded-[3.4rem]"
            style={{ transform: `translateZ(${-(i + 1)}px)`, background: METAL_SIDE }}
          />
        ))}

        {/* Side buttons, set into the middle of the frame's depth */}
        {[
          { side: "right", top: "24%", h: "13%" }, // side button
          { side: "right", top: "44%", h: "8%" }, // camera control
          { side: "left", top: "17%", h: "4.5%" }, // action button
          { side: "left", top: "25%", h: "8%" }, // volume up
          { side: "left", top: "35%", h: "8%" }, // volume down
        ].map((b) => (
          <span
            key={`${b.side}-${b.top}`}
            aria-hidden
            className="absolute w-2.5 rounded-full"
            style={{
              [b.side]: "-5px",
              top: b.top,
              height: b.h,
              background: METAL_SIDE,
              transform: `translateZ(${-DEPTH / 2}px)`,
              boxShadow: "inset 0 1px 1px rgb(255 255 255 / 0.45), inset 0 -1px 1px rgb(0 0 0 / 0.5)",
            }}
          />
        ))}

        {/* Face: polished metal rim → black bezel → screen */}
        <div
          className="absolute inset-0 rounded-[3.4rem]"
          style={{
            padding: RIM,
            background: METAL_FACE,
            boxShadow:
              "inset 0 0 0 1px rgb(255 255 255 / 0.28), inset 2px 3px 3px rgb(255 255 255 / 0.55), inset -2px -3px 5px rgb(0 0 0 / 0.55), 0 50px 90px -30px rgb(20 20 24 / 0.55)",
          }}
        >
          <div
            className="size-full rounded-[3.15rem] bg-[#0b0b0d] shadow-[inset_0_0_0_1px_rgb(255_255_255/0.1),0_0_0_1px_rgb(0_0_0/0.45)]"
            style={{ padding: BEZEL }}
          >
            <div className="phone-ui relative size-full overflow-hidden rounded-[2.85rem] bg-background">
              {/* Dynamic Island with the front camera */}
              <div aria-hidden className="absolute top-3 left-1/2 z-10 flex h-7.5 w-27 -translate-x-1/2 items-center justify-end rounded-full bg-black pr-2.5">
                <span
                  className="size-3 rounded-full"
                  style={{
                    background: "radial-gradient(circle at 35% 35%, #7c80e8 0 10%, #262a63 32%, #0b0b16 68%)",
                    boxShadow: "inset 0 0 0 1px rgb(255 255 255 / 0.07)",
                  }}
                />
              </div>
              <div className="relative h-full">{children}</div>
              {/* Glass glare across the screen */}
              <div aria-hidden className="pointer-events-none absolute inset-0 z-20" style={{ background: SCREEN_GLARE }} />
            </div>
          </div>
        </div>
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
      transition={{ duration: 0.6, delay, ease: [0.22, 1, 0.36, 1] }}
    >
      {children}
    </motion.div>
  );
}
