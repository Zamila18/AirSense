"use client";

// Homepage photo row, after bevel.health's member gallery: portrait photos with a small
// frosted reading on each, drifting sideways as the page scrolls.
// Photos are AI-generated (owner, 3 Dec 2026) and labelled so on every tile (DESIGN.md #8).
import { useRef } from "react";
import Image from "next/image";
import { motion, useReducedMotion, useScroll, useTransform } from "motion/react";
import { Sparkles } from "lucide-react";

type Photo = { src: string; alt: string; label: string; value: string; offset: string };

export const PHOTOS: Photo[] = [
  { src: "/home/commuter.webp", alt: "A commuter in a face mask at a busy Dhaka junction", label: "AQI now", value: "140 · Moderate", offset: "lg:mt-16" },
  { src: "/home/school-walk.webp", alt: "A parent walking a child to school on a hazy morning", label: "School run", value: "Mask on at the gate", offset: "" },
  { src: "/home/jogger.webp", alt: "A runner by a lake in soft afternoon light", label: "Best time out", value: "1 PM – 3 PM", offset: "lg:mt-24" },
  { src: "/home/doctor.webp", alt: "A doctor reviewing a breathing plan on a tablet", label: "Day-30 review", value: "180 / 210 tasks", offset: "lg:mt-6" },
  { src: "/home/cleanup.webp", alt: "A clean-up worker covering a dusty construction site", label: "Hotspot", value: "Resolved with photo", offset: "lg:mt-20" },
];

export function Members() {
  const ref = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "end start"] });
  const x = useTransform(scrollYProgress, [0, 1], reduce ? ["0%", "0%"] : ["4%", "-8%"]);

  return (
    <section ref={ref} aria-label="People using AirSense (AI-generated photos)" className="overflow-hidden pb-[clamp(5rem,7.143vw+3.571rem,10rem)]">
      <motion.ul style={{ x }} className="flex w-max gap-4 px-4 lg:gap-5">
        {PHOTOS.map((p) => (
          <li key={p.src} className={p.offset}>
            <figure className="relative aspect-[3/4] w-[clamp(15rem,22vw,21rem)] overflow-hidden rounded-[2rem] bg-muted">
              <Image src={p.src} alt={p.alt} fill sizes="(min-width: 1024px) 22vw, 15rem" className="object-cover" />
              <span className="frost absolute top-3 left-3 inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-medium">
                <Sparkles className="size-3" aria-hidden /> AI-generated
              </span>
              <figcaption className="frost-panel absolute inset-x-3 bottom-3 rounded-[1.25rem] px-4 py-3">
                <span className="block text-xs text-muted-foreground">{p.label}</span>
                <span className="block font-semibold tracking-tight">{p.value}</span>
              </figcaption>
            </figure>
          </li>
        ))}
      </motion.ul>
    </section>
  );
}
