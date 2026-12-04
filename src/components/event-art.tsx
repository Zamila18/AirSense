// Drawn covers for community events: one flat scene for each kind of event, so every event card
// and page has a picture without photos or AI images. Illustrations of the activity, not of the
// real place. Soft tinted skies with figures and objects in the brand ink; no risk colours.
import type { EventType } from "@/lib/events";
import { cn } from "@/lib/utils";

type Palette = { sky: string; sun: string; far: string; ground: string; edge: string };

export const COVER_PALETTE: Record<EventType, Palette> = {
  cleanup: { sky: "#efe6d6", sun: "#f8f3e9", far: "#e3d7c2", ground: "#d8c6a6", edge: "#c9b48f" },
  trees: { sky: "#e3ecdb", sun: "#f2f6ee", far: "#cadbbd", ground: "#b4cba1", edge: "#a2bd8d" },
  watering: { sky: "#dfe8ef", sun: "#f0f4f8", far: "#ccd8e1", ground: "#a9b5be", edge: "#8f9ca6" },
  awareness: { sky: "#e9e4f0", sun: "#f5f2f9", far: "#dad2e6", ground: "#cfc6dd", edge: "#bdb2cf" },
  masks: { sky: "#deeae8", sun: "#eff6f5", far: "#cbdedb", ground: "#b9d0cc", edge: "#a5c2bd" },
};

const INK = "#1f2025";
const CHARCOAL = "#3a3c42";
const SLATE = "#55575d";
const GREY = "#6b6d71";
const WOOD = "#8a6f4d";

/** A four-point sparkle */
const sparkle = (x: number, y: number, r: number) => `M${x} ${y - r}Q${x} ${y} ${x + r} ${y}Q${x} ${y} ${x} ${y + r}Q${x} ${y} ${x - r} ${y}Q${x} ${y} ${x} ${y - r}Z`;

/** Background: sky, a soft sun and the ground, drawn wide so any view box is covered */
function Backdrop({ p, groundY }: { p: Palette; groundY: number }) {
  return (
    <>
      <rect x={-400} y={-10} width={1200} height={220} fill={p.sky} />
      <circle cx={322} cy={56} r={30} fill={p.sun} />
      <circle cx={322} cy={56} r={46} fill={p.sun} opacity={0.45} />
      <rect x={-400} y={groundY} width={1200} height={220 - groundY} fill={p.ground} />
      <rect x={-400} y={groundY} width={1200} height={3} fill={p.edge} />
    </>
  );
}

function Skyline({ p, base = 152 }: { p: Palette; base?: number }) {
  const blocks: [number, number, number][] = [[-150, 56, 30], [-112, 74, 26], [-80, 48, 34], [-40, 66, 30], [16, 56, 36], [56, 72, 28], [88, 46, 34], [128, 62, 24], [226, 58, 32], [262, 74, 26], [292, 52, 38], [336, 66, 30], [370, 54, 30], [404, 70, 28]];
  return (
    <g fill={p.far}>
      {blocks.map(([x, h, w]) => (
        <rect key={x} x={x} y={base - h} width={w} height={h} rx={2} />
      ))}
    </g>
  );
}

function Person({ x, base, s = 1, body = CHARCOAL }: { x: number; base: number; s?: number; body?: string }) {
  return (
    <g>
      <rect x={x - 9 * s} y={base - 22 * s} width={7 * s} height={22 * s} rx={3 * s} fill={INK} />
      <rect x={x + 2 * s} y={base - 22 * s} width={7 * s} height={22 * s} rx={3 * s} fill={INK} />
      <rect x={x - 13 * s} y={base - 62 * s} width={26 * s} height={44 * s} rx={12 * s} fill={body} />
      <circle cx={x} cy={base - 72 * s} r={10 * s} fill={INK} />
    </g>
  );
}

function Cleanup({ p }: { p: Palette }) {
  return (
    <>
      <Backdrop p={p} groundY={152} />
      <Skyline p={p} />
      {/* Bin */}
      <rect x={56} y={110} width={40} height={44} rx={5} fill={CHARCOAL} />
      <rect x={52} y={103} width={48} height={9} rx={3} fill={INK} />
      {[64, 74, 84].map((x) => <rect key={x} x={x} y={120} width={4} height={26} rx={2} fill={SLATE} />)}
      {/* Bags */}
      <ellipse cx={114} cy={156} rx={14} ry={10} fill={GREY} />
      <ellipse cx={140} cy={148} rx={24} ry={19} fill={INK} />
      <path d="M133 131l7-9 7 9" fill="none" stroke={INK} strokeWidth={3} strokeLinejoin="round" />
      <ellipse cx={172} cy={154} rx={17} ry={13} fill={SLATE} />
      <path d={sparkle(198, 116, 7)} fill="#fff" />
      <path d={sparkle(102, 92, 4.5)} fill="#fff" />
      <path d={sparkle(214, 140, 3.5)} fill="#fff" />
      {/* Helper with a broom */}
      <line x1={302} y1={104} x2={246} y2={170} stroke={WOOD} strokeWidth={4.5} strokeLinecap="round" />
      <path d="M228 166l30 7-4 12-30-6z" fill="#c9a46a" />
      <Person x={282} base={170} s={0.95} />
      <line x1={290} y1={118} x2={278} y2={134} stroke={CHARCOAL} strokeWidth={8} strokeLinecap="round" />
    </>
  );
}

function Tree({ x, base, s = 1 }: { x: number; base: number; s?: number }) {
  return (
    <g>
      <rect x={x - 3.5 * s} y={base - 36 * s} width={7 * s} height={36 * s} rx={2} fill="#5b4a3a" />
      <circle cx={x - 15 * s} cy={base - 38 * s} r={14 * s} fill="#78a166" />
      <circle cx={x + 15 * s} cy={base - 40 * s} r={15 * s} fill="#6c9660" />
      <circle cx={x} cy={base - 52 * s} r={22 * s} fill="#5f8a55" />
    </g>
  );
}

function Trees({ p }: { p: Palette }) {
  return (
    <>
      <rect x={-400} y={-10} width={1200} height={220} fill={p.sky} />
      <circle cx={322} cy={56} r={30} fill={p.sun} />
      <circle cx={322} cy={56} r={46} fill={p.sun} opacity={0.45} />
      <path d="M-400 150H0Q90 108 190 138T400 128H800V210H-400Z" fill={p.far} />
      <path d="M-400 166H0Q130 140 250 164T400 158H800V210H-400Z" fill={p.ground} />
      <path d="M58 48q6-6 12 0q6-6 12 0" fill="none" stroke={INK} strokeWidth={2} strokeLinecap="round" />
      <path d="M118 34q4-4 8 0q4-4 8 0" fill="none" stroke={INK} strokeWidth={1.8} strokeLinecap="round" />
      <Tree x={96} base={160} />
      <Tree x={200} base={158} s={1.35} />
      <Tree x={300} base={156} s={0.9} />
      {/* Sapling with a stake */}
      <line x1={356} y1={128} x2={356} y2={164} stroke={WOOD} strokeWidth={3} strokeLinecap="round" />
      <path d="M350 164v-22" stroke="#5f8a55" strokeWidth={2.5} />
      <path d="M350 146q-12-2-14-12q12 0 14 12zM350 140q10-4 14-14q-12 0-14 14z" fill="#6c9660" />
      <path d={sparkle(150, 70, 5)} fill="#fff" />
    </>
  );
}

function Watering({ p }: { p: Palette }) {
  return (
    <>
      <Backdrop p={p} groundY={148} />
      <Skyline p={p} base={148} />
      {[-180, -120, -60, 0, 60, 120, 180, 240, 300, 360, 420].map((x) => <rect key={x} x={x + 14} y={174} width={28} height={4} rx={2} fill="#e9edf1" />)}
      {/* Dust behind the cart */}
      <circle cx={30} cy={136} r={16} fill="#c9d2d9" />
      <circle cx={52} cy={128} r={11} fill="#c9d2d9" opacity={0.8} />
      <circle cx={14} cy={122} r={9} fill="#c9d2d9" opacity={0.6} />
      {/* Water cart */}
      <rect x={70} y={108} width={98} height={36} rx={18} fill={INK} />
      <rect x={166} y={116} width={36} height={30} rx={7} fill={CHARCOAL} />
      <rect x={176} y={122} width={18} height={10} rx={2} fill="#b4c3ce" />
      <rect x={64} y={138} width={144} height={11} rx={4} fill="#2b2d33" />
      {[98, 180].map((x) => (
        <g key={x}>
          <circle cx={x} cy={153} r={12} fill={INK} />
          <circle cx={x} cy={153} r={5} fill={p.ground} />
        </g>
      ))}
      <rect x={202} y={136} width={12} height={5} rx={2} fill={INK} />
      {/* Spray */}
      <g fill="none" stroke="#6f9fc0" strokeWidth={3} strokeLinecap="round" strokeDasharray="1 7">
        <path d="M216 137q40-34 96 4" />
        <path d="M216 139q52-18 116 14" />
        <path d="M216 141q34-4 76 26" />
      </g>
      <g fill="#8fb5d0">
        {[[252, 116, 3.5], [282, 118, 3], [306, 130, 4], [326, 146, 3], [296, 156, 3.5], [262, 146, 2.5], [340, 160, 2.5]].map(([x, y, r]) => <circle key={`${x}-${y}`} cx={x} cy={y} r={r} />)}
      </g>
      <ellipse cx={300} cy={176} rx={64} ry={7} fill={p.edge} opacity={0.7} />
    </>
  );
}

function Placard({ x, base, s = 1 }: { x: number; base: number; s?: number }) {
  return (
    <g>
      <line x1={x + 12 * s} y1={base - 44 * s} x2={x + 12 * s} y2={base - 104 * s} stroke={WOOD} strokeWidth={3} strokeLinecap="round" />
      <rect x={x - 12 * s} y={base - 128 * s} width={48 * s} height={28 * s} rx={3} fill="#fff" />
      <rect x={x - 5 * s} y={base - 120 * s} width={32 * s} height={4.5 * s} rx={2} fill={INK} />
      <rect x={x - 5 * s} y={base - 111 * s} width={22 * s} height={4.5 * s} rx={2} fill="#a4a7ad" />
    </g>
  );
}

function Awareness({ p }: { p: Palette }) {
  return (
    <>
      <rect x={-400} y={-10} width={1200} height={220} fill={p.sky} />
      <circle cx={322} cy={56} r={30} fill={p.sun} />
      <circle cx={322} cy={56} r={46} fill={p.sun} opacity={0.45} />
      <path d="M-400 140H0Q100 116 200 134T400 126H800V210H-400Z" fill={p.far} />
      <rect x={-400} y={164} width={1200} height={60} fill={p.ground} />
      <rect x={-400} y={164} width={1200} height={3} fill={p.edge} />
      <Placard x={108} base={170} />
      <Person x={108} base={170} body={SLATE} />
      <Placard x={276} base={170} s={0.95} />
      <Person x={276} base={170} s={0.95} />
      {/* The middle walker with a megaphone */}
      <Person x={192} base={174} s={1.12} body={INK} />
      <path d="M204 104l26-12v28l-26-8z" fill={CHARCOAL} />
      <rect x={198} y={102} width={8} height={12} rx={2} fill={INK} />
      <g fill="none" stroke={INK} strokeWidth={2.5} strokeLinecap="round">
        <path d="M238 96q8 10 0 20" />
        <path d="M246 90q13 16 0 32" />
      </g>
      <path d={sparkle(160, 52, 5)} fill="#fff" />
    </>
  );
}

function Mask({ cx, cy, s = 1 }: { cx: number; cy: number; s?: number }) {
  return (
    <g>
      <ellipse cx={cx - 33 * s} cy={cy} rx={10 * s} ry={13 * s} fill="none" stroke={INK} strokeWidth={2.5} />
      <ellipse cx={cx + 33 * s} cy={cy} rx={10 * s} ry={13 * s} fill="none" stroke={INK} strokeWidth={2.5} />
      <path d={`M${cx - 30 * s} ${cy - 12 * s}Q${cx} ${cy - 24 * s} ${cx + 30 * s} ${cy - 12 * s}L${cx + 26 * s} ${cy + 12 * s}Q${cx} ${cy + 26 * s} ${cx - 26 * s} ${cy + 12 * s}Z`} fill="#fff" stroke="#c9ccd1" strokeWidth={1.5} />
      <path d={`M${cx - 24 * s} ${cy - 4 * s}Q${cx} ${cy - 12 * s} ${cx + 24 * s} ${cy - 4 * s}M${cx - 22 * s} ${cy + 5 * s}Q${cx} ${cy - 2 * s} ${cx + 22 * s} ${cy + 5 * s}`} fill="none" stroke="#c9ccd1" strokeWidth={1.5} />
    </g>
  );
}

function Masks({ p }: { p: Palette }) {
  return (
    <>
      <Backdrop p={p} groundY={170} />
      <circle cx={70} cy={60} r={18} fill={p.far} />
      <circle cx={120} cy={40} r={10} fill={p.far} />
      {/* Stall table */}
      <rect x={60} y={150} width={280} height={10} rx={3} fill={INK} />
      <rect x={82} y={160} width={8} height={40} fill={CHARCOAL} />
      <rect x={310} y={160} width={8} height={40} fill={CHARCOAL} />
      <rect x={86} y={116} width={72} height={34} rx={4} fill="#c9b48f" />
      <rect x={86} y={126} width={72} height={6} fill="#fff" opacity={0.7} />
      <Mask cx={204} cy={140} s={0.55} />
      <Mask cx={268} cy={142} s={0.5} />
      <Mask cx={232} cy={90} s={1.25} />
      <path d={sparkle(300, 70, 7)} fill="#fff" />
      <path d={sparkle(168, 72, 4.5)} fill="#fff" />
    </>
  );
}

const SCENES: Record<EventType, (props: { p: Palette }) => React.ReactNode> = { cleanup: Cleanup, trees: Trees, watering: Watering, awareness: Awareness, masks: Masks };

/**
 * The drawn scene. `view` picks the framing: "0 0 400 200" for cards, a wider box for the page
 * hero (room for the poster text on the left), "100 0 200 200" for square thumbnails.
 */
export function CoverArt({ type, view = "0 0 400 200", className }: { type: EventType; view?: string; className?: string }) {
  const Scene = SCENES[type];
  return (
    <svg viewBox={view} preserveAspectRatio="xMidYMid slice" className={cn("block", className)} aria-hidden>
      <Scene p={COVER_PALETTE[type]} />
    </svg>
  );
}
