"use client";

// DESIGN.md #6: semicircle gauge with a needle. #11: the needle swings on a spring.
// 4 Dec 2026, owner: the meter shows a risk score out of 100, not the effective AQI (lib/risk riskScore).
import { useEffect } from "react";
import { motion, useSpring, useTransform } from "motion/react";
import { LEVELS, SCORE_BANDS, type Level, type LevelId } from "@/lib/risk";
import { LEVEL_STYLE, LEVEL_BN } from "@/lib/levels";
import { useI18n, useNum } from "@/lib/i18n";
import { cn } from "@/lib/utils";

const CX = 100;
const CY = 100;
const R = 80;
const NEEDLE = 64;
const SEG = 180 / LEVELS.length;

function point(angleDeg: number, r: number) {
  const a = (angleDeg * Math.PI) / 180;
  return { x: CX + r * Math.cos(a), y: CY - r * Math.sin(a) };
}

function arc(from: number, to: number) {
  const s = point(from, R);
  const e = point(to, R);
  return `M ${s.x} ${s.y} A ${R} ${R} 0 0 1 ${e.x} ${e.y}`;
}

/** Each level gets an equal slice of the dial and an equal band of the score; position inside is linear. */
export function needleDegrees(score: number) {
  const i = LEVELS.findIndex((l) => score <= SCORE_BANDS[l.id][1]);
  const index = i === -1 ? LEVELS.length - 1 : i;
  const [lo, hi] = SCORE_BANDS[LEVELS[index].id];
  const f = Math.min(1, Math.max(0, (score - lo) / Math.max(1, hi - lo)));
  return (index + f) * SEG;
}

/** The level in the same plain words as Home's headline (Good … Very risky, Stay in), in both languages */
export function LevelPill({ level, className }: { level: Level | LevelId; className?: string }) {
  const { t } = useI18n();
  const l = typeof level === "string" ? LEVELS.find((x) => x.id === level)! : level;
  const s = LEVEL_STYLE[l.id];
  return (
    <span className={cn("inline-flex items-center rounded-full px-3 py-1 text-sm font-semibold", s.bg, s.text, className)}>
      {(t.health.today.words as Record<LevelId, string>)[l.id]}
    </span>
  );
}

export function DangerMeter({ value, level, caption, className, compact, hideValue }: {
  /** The risk score, 1–100 (RiskResult.score) */
  value: number;
  level: Level;
  caption?: React.ReactNode;
  className?: string;
  compact?: boolean;
  /** Leave out the "Risk score" line when the card already shows the numbers (Home's Today card). */
  hideValue?: boolean;
}) {
  const { lang } = useI18n();
  const n = useNum();
  const deg = useSpring(0, { stiffness: 70, damping: 11, mass: 0.9 });
  useEffect(() => {
    deg.set(needleDegrees(value));
  }, [value, deg]);

  const x2 = useTransform(deg, (d) => CX - NEEDLE * Math.cos((d * Math.PI) / 180));
  const y2 = useTransform(deg, (d) => CY - NEEDLE * Math.sin((d * Math.PI) / 180));

  return (
    <div className={cn("flex flex-col items-center", className)}>
      <svg
        viewBox="0 0 200 118"
        className={cn("w-full", compact ? "max-w-[180px]" : "max-w-[320px]")}
        role="img"
        aria-label={lang === "bn" ? `ব্যক্তিগত ঝুঁকি মিটার: ${LEVEL_BN[level.id]}, ঝুঁকির স্কোর ${n(100)}-এর মধ্যে ${n(value)}` : `Personal Danger Meter: ${level.label}, risk score ${value} out of 100`}
      >
        {LEVELS.map((l, i) => {
          const from = 180 - i * SEG - 1;
          const to = 180 - (i + 1) * SEG + 1;
          const active = l.id === level.id;
          return (
            <path
              key={l.id}
              d={arc(from, to)}
              fill="none"
              stroke={LEVEL_STYLE[l.id].hex}
              strokeWidth={active ? 20 : 15}
              strokeLinecap="butt"
              opacity={active ? 1 : 0.6}
              style={{ transition: "opacity 300ms, stroke-width 300ms" }}
            />
          );
        })}
        <motion.line
          x1={CX}
          y1={CY}
          x2={x2}
          y2={y2}
          stroke="currentColor"
          strokeWidth={4}
          strokeLinecap="round"
          className="text-foreground"
        />
        <circle cx={CX} cy={CY} r={8} className="fill-foreground" />
        <circle cx={CX} cy={CY} r={3} className="fill-card" />
      </svg>
      <div className="-mt-1 flex flex-col items-center gap-1.5 text-center">
        <LevelPill level={level} className={compact ? "text-xs" : "text-base"} />
        {!hideValue && (
          <span className={cn("text-muted-foreground", compact ? "text-xs" : "text-sm")}>
            {lang === "bn" ? "ঝুঁকির স্কোর" : "Risk score"} <span className="font-semibold text-foreground tabular-nums">{n(value)}</span>/{n(100)}
          </span>
        )}
        {caption}
      </div>
    </div>
  );
}
