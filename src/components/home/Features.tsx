"use client";

// Homepage: bevel.health's "and that's not all" tiles, then its dark privacy card,
// here holding our four promises, with the cursor-following dot spotlight.
import { useRef } from "react";
import { motion, useMotionTemplate, useMotionValue, useReducedMotion, useSpring } from "motion/react";
import { Megaphone, Video, MessageCircle, NotebookPen, Gift, Siren, Clock, Languages, Stethoscope, Ban, HeartHandshake } from "lucide-react";
import { Section, SectionHeading, Reveal, DarkCard } from "@/components/site";
import { useL } from "@/lib/i18n";

const FEATURES = [
  {
    icon: Megaphone,
    en: ["Report pollution", "Photo-report dust, smoke or burning waste, and follow it until it's cleaned up."],
    bn: ["দূষণের খবর দিন", "ধুলা, ধোঁয়া বা ময়লা পোড়ানোর ছবি তুলে জানান, পরিষ্কার না হওয়া পর্যন্ত খোঁজ রাখুন।"],
  },
  {
    icon: NotebookPen,
    en: ["Daily check-in", "Symptoms and peak flow, logged in under a minute."],
    bn: ["রোজকার চেক-ইন", "উপসর্গ আর পিক-ফ্লো লিখে রাখুন, এক মিনিটও লাগে না।"],
  },
  {
    icon: Video,
    en: ["Video doctors", "Book a chest specialist and share your air-health summary."],
    bn: ["ভিডিওতে ডাক্তার", "বক্ষব্যাধি বিশেষজ্ঞের অ্যাপয়েন্টমেন্ট নিন, সাথে শেয়ার করুন আপনার শ্বাসের সারাংশ।"],
  },
  {
    icon: Gift,
    en: ["Green points", "Earn points for tasks and redeem them with partner clinics."],
    bn: ["গ্রিন পয়েন্ট", "কাজ করে পয়েন্ট জমান, পার্টনার ক্লিনিকে খরচ করুন।"],
  },
  {
    icon: Clock,
    en: ["Best time to go out", "The cleanest hours of the day, hour by hour."],
    bn: ["বের হওয়ার ভালো সময়", "দিনের কোন সময় বাতাস সবচেয়ে পরিষ্কার, ঘণ্টা ধরে ধরে।"],
  },
  {
    icon: MessageCircle,
    en: ["Assistant", "Ask about masks, timing or PM2.5 in your own language."],
    bn: ["সহকারী", "মাস্ক, বের হওয়ার সময় বা পিএম ২.৫ নিয়ে নিজের ভাষায় প্রশ্ন করুন।"],
  },
  {
    icon: Languages,
    en: ["বাংলা and English", "Switch language at any time, on every screen."],
    bn: ["বাংলা আর English", "যেকোনো সময়, যেকোনো পাতায় ভাষা বদলান।"],
  },
  {
    icon: Siren,
    en: ["Urgent help", "Warning signs first, and one tap to call 999."],
    bn: ["জরুরি সাহায্য", "আগে বিপদের লক্ষণ, তারপর এক চাপে ৯৯৯-এ কল।"],
  },
];

export function MoreFeatures() {
  const l = useL();
  return (
    <Section flush>
      <SectionHeading eyebrow={l("More", "আরও")} title={l("And that's not all", "এখানেই শেষ নয়")} />
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {FEATURES.map(({ icon: Icon, en, bn }, i) => {
          const [title, text] = l(en, bn);
          return (
            <Reveal key={en[0]} delay={(i % 4) * 0.05} className="h-full">
              <div className="flex h-full flex-col gap-3 rounded-[1.5rem] bg-card p-6 shadow-card transition-transform duration-300 hover:-translate-y-1">
                <Icon className="size-6 text-primary" aria-hidden />
                <h3 className="mt-3 text-lg font-semibold tracking-tight">{title}</h3>
                <p className="text-muted-foreground">{text}</p>
              </div>
            </Reveal>
          );
        })}
      </div>
    </Section>
  );
}

const PROMISES = [
  {
    icon: Stethoscope,
    en: ["Your doctor assesses improvement", "Progress bars show tasks done, not your health."],
    bn: ["উন্নতি বোঝেন আপনার ডাক্তার", "প্রোগ্রেস বার দেখায় কতটা কাজ করেছেন, আপনার স্বাস্থ্য নয়।"],
  },
  {
    icon: Ban,
    en: ["Missed tasks are not deterioration", "Concern only rises from symptoms or medical findings."],
    bn: ["কাজ বাদ পড়া মানে অবনতি নয়", "দুশ্চিন্তার কারণ শুধু উপসর্গ বা ডাক্তারি পরীক্ষার ফল।"],
  },
  {
    icon: HeartHandshake,
    en: ["Care is never blocked by points", "You can seek care at any time."],
    bn: ["পয়েন্টের জন্য চিকিৎসা আটকায় না", "যেকোনো সময় চিকিৎসা নিতে পারেন।"],
  },
  {
    icon: Siren,
    en: ["Urgent guidance comes first", "Severe breathing difficulty shows urgent help straight away."],
    bn: ["জরুরি পরামর্শ সবার আগে", "শ্বাসকষ্ট বেশি হলে সাথে সাথেই জরুরি সাহায্যের পথ দেখানো হয়।"],
  },
];

const DOTS = "radial-gradient(rgb(255 255 255 / 0.35) 1px, transparent 1.6px)";

export function Promises() {
  const l = useL();
  const ref = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();
  const x = useSpring(useMotionValue(0), { stiffness: 220, damping: 30 });
  const y = useSpring(useMotionValue(0), { stiffness: 220, damping: 30 });
  const glow = useMotionValue(0);
  const opacity = useSpring(glow, { stiffness: 120, damping: 24 });
  const mask = useMotionTemplate`radial-gradient(18.75rem circle at ${x}px ${y}px, #000 0%, transparent 100%)`;

  const move = (e: React.PointerEvent) => {
    if (reduce || e.pointerType !== "mouse") return;
    const r = ref.current?.getBoundingClientRect();
    if (!r) return;
    x.set(e.clientX - r.left);
    y.set(e.clientY - r.top);
    glow.set(1);
  };

  return (
    <Section flush>
      <Reveal>
        <div ref={ref} onPointerMove={move} onPointerLeave={() => glow.set(0)}>
          <DarkCard className="px-6 py-16 sm:px-12 lg:px-16 lg:py-24">
            {/* Dot pattern, revealed in a soft circle around the cursor */}
            <motion.div
              aria-hidden
              className="pointer-events-none absolute inset-0"
              style={{ backgroundImage: DOTS, backgroundSize: "18px 18px", maskImage: mask, WebkitMaskImage: mask, opacity }}
            />
            <div className="relative grid grid-cols-1 gap-12 lg:grid-cols-[1fr_1.2fr] lg:gap-16">
              <div className="flex flex-col gap-5">
                <span className="eyebrow text-primary">{l("Our promises", "আমাদের প্রতিশ্রুতি")}</span>
                <h2 className="text-title text-balance">{l("Fair and safe, by design", "ন্যায্য আর নিরাপদ, শুরু থেকেই")}</h2>
                <p className="text-lead text-muted-foreground">
                  {l(
                    "Health information, not a diagnosis. These rules hold on every screen.",
                    "এটা স্বাস্থ্যবিষয়ক তথ্য, রোগ নির্ণয় নয়। প্রতিটা পাতায় এই নিয়মগুলো মানা হয়।",
                  )}
                </p>
              </div>
              <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {PROMISES.map(({ icon: Icon, en, bn }) => {
                  const [title, text] = l(en, bn);
                  return (
                    <li key={en[0]} className="flex flex-col gap-3 rounded-[1.25rem] bg-white/5 p-6 ring-1 ring-white/10 backdrop-blur-sm">
                      <Icon className="size-5 text-primary" aria-hidden />
                      <h3 className="text-lg leading-snug font-semibold tracking-tight">{title}</h3>
                      <p className="text-sm text-muted-foreground">{text}</p>
                    </li>
                  );
                })}
              </ul>
            </div>
          </DarkCard>
        </div>
      </Reveal>
    </Section>
  );
}
