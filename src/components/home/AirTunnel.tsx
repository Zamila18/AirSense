"use client";

// The hero's air-flow layer (owner, 4 Dec 2026: "the air flow layer should be the same as bevel";
// DESIGN.md #22). Drawn in our own code after studying bevel.health's hero: a mirrored tunnel of
// light that flares out from behind the phone to both edges. Soft pastel ribbons drift upward
// through every colour once every 3 seconds, and thin bright streaks race outward, speeding up
// as they near the edges. No video, image or code of Bevel's is used.
import { useEffect, useRef } from "react";
import { motion, useReducedMotion } from "motion/react";
import { cn } from "@/lib/utils";

type RGB = [number, number, number];

/** Ribbon colours from top to bottom, sampled from Bevel's hero and separated from its sky. */
const PALETTE: RGB[] = [
  [178, 197, 237], // periwinkle
  [128, 199, 224], // sky blue
  [132, 213, 206], // aqua
  [158, 227, 201], // mint
  [221, 219, 176], // sand
  [238, 202, 181], // peach
  [241, 193, 214], // pink
  [200, 191, 232], // lilac
  [244, 247, 251], // white haze
];
/** Seconds for the ribbons to drift through every colour once */
const CYCLE = 3;

/** Half-height of the tunnel at distance d from the centre (0) to the edge (1), in tunnel heights. */
const flare = (d: number) => 0.01 + 0.37 * d ** 1.35;
const smooth = (a: number, b: number, v: number) => {
  const x = Math.min(1, Math.max(0, (v - a) / (b - a)));
  return x * x * (3 - 2 * x);
};

/** The palette colour at position p, wrapping round, blended between neighbours. */
function colourAt(p: number): RGB {
  const n = PALETTE.length;
  const x = (((p % 1) + 1) % 1) * n;
  const i = Math.floor(x);
  const f = x - i;
  const a = PALETTE[i % n];
  const b = PALETTE[(i + 1) % n];
  return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f];
}
const rgb = (c: RGB) => `${c[0] | 0},${c[1] | 0},${c[2] | 0}`;
const lighten = (c: RGB, k: number): RGB => [c[0] + (255 - c[0]) * k, c[1] + (255 - c[1]) * k, c[2] + (255 - c[2]) * k];

/** The ribbons: thin strips across the tunnel, each in the colour of its height, drawn at half size and blurred by CSS. */
function drawRibbons(ctx: CanvasRenderingContext2D, W: number, H: number, t: number) {
  ctx.globalCompositeOperation = "source-over";
  ctx.clearRect(0, 0, W, H);
  const cx = W / 2;
  const cy = H / 2;
  const R = W / 2;
  const STRIPS = 36;
  const STEPS = 26;
  const phase = t / CYCLE;
  for (let s = 0; s < STRIPS; s++) {
    const u0 = -1 + (2 * s) / STRIPS;
    const u1 = u0 + 2 / STRIPS;
    const um = (u0 + u1) / 2;
    // Bands move up: the colour at height u is the palette at (u + 1) / 2 + phase
    ctx.fillStyle = `rgba(${rgb(colourAt((um + 1) / 2 + phase))},${0.9 * (1 - Math.abs(um) ** 4)})`;
    for (const side of [-1, 1]) {
      ctx.beginPath();
      for (let i = 0; i <= STEPS; i++) {
        const d = (i / STEPS) ** 1.25;
        const x = cx + side * d * R;
        const y = cy + (u0 - 0.01) * flare(d) * H;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      for (let i = STEPS; i >= 0; i--) {
        const d = (i / STEPS) ** 1.25;
        ctx.lineTo(cx + side * d * R, cy + (u1 + 0.01) * flare(d) * H);
      }
      ctx.closePath();
      ctx.fill();
    }
  }
  // Strongest beside the phone, fading to a whisper at both edges
  ctx.globalCompositeOperation = "destination-in";
  const g = ctx.createLinearGradient(0, 0, W, 0);
  for (const [at, a] of [[0, 0.1], [0.08, 0.5], [0.2, 0.92], [0.36, 1], [0.5, 1]] as const) {
    g.addColorStop(at, `rgba(0,0,0,${a})`);
    g.addColorStop(1 - at, `rgba(0,0,0,${a})`);
  }
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
  ctx.globalCompositeOperation = "source-over";
}

type Streak = { side: number; u: number; d: number; v: number; w: number; a: number; tinted: boolean };

function spawn(s: Streak, anywhere: boolean) {
  s.side = Math.random() < 0.5 ? -1 : 1;
  s.u = (Math.random() * 2 - 1) * 0.92;
  s.d = anywhere ? Math.random() : Math.random() * 0.05;
  s.v = 0.16 + Math.random() * 0.26;
  s.w = 0.5 + Math.random() * 0.8;
  s.a = 0.4 + Math.random() * 0.5;
  s.tinted = Math.random() < 0.25;
  return s;
}

function moveStreaks(streaks: Streak[], dt: number) {
  for (const s of streaks) {
    // Faster as they near the edge, as if rushing past the viewer
    s.d += s.v * dt * (0.22 + 1.5 * s.d ** 1.3);
    if (s.d > 1.08) spawn(s, false);
  }
}

/** The streaks: thin lines of light along the tunnel's curves, white or a lighter tint of the ribbon under them. */
function drawStreaks(ctx: CanvasRenderingContext2D, W: number, H: number, t: number, streaks: Streak[]) {
  ctx.clearRect(0, 0, W, H);
  ctx.lineCap = "round";
  const cx = W / 2;
  const cy = H / 2;
  const R = W / 2;
  const phase = t / CYCLE;
  for (const s of streaks) {
    const alpha = s.a * smooth(0, 0.14, s.d) * (1 - smooth(0.78, 1.06, s.d));
    if (alpha < 0.01) continue;
    const tail = Math.max(0, s.d - (0.03 + 0.2 * s.d ** 1.2));
    const at = (d: number) => [cx + s.side * d * R, cy + s.u * flare(d) * H] as const;
    const [x0, y0] = at(tail);
    const [xm, ym] = at((tail + s.d) / 2);
    const [x1, y1] = at(s.d);
    const c = s.tinted ? rgb(lighten(colourAt((s.u + 1) / 2 + phase), 0.35)) : "255,255,255";
    const g = ctx.createLinearGradient(x0, y0, x1, y1);
    g.addColorStop(0, `rgba(${c},0)`);
    g.addColorStop(0.7, `rgba(${c},${alpha * 0.7})`);
    g.addColorStop(1, `rgba(${c},${alpha})`);
    ctx.strokeStyle = g;
    ctx.lineWidth = s.w * (0.4 + 1.6 * s.d ** 1.5);
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    // The control point that makes the curve pass through the midpoint
    ctx.quadraticCurveTo(2 * xm - (x0 + x1) / 2, 2 * ym - (y0 + y1) / 2, x1, y1);
    ctx.stroke();
  }
}

const FADE_Y = "linear-gradient(transparent 0%, #000 12%, #000 88%, transparent 100%)";
const FADE_X = "linear-gradient(90deg, transparent, #000 6% 94%, transparent)";

/** The tunnel. Runs only while on screen; with reduced motion it draws one still frame. */
export function AirTunnel({ className }: { className?: string }) {
  const box = useRef<HTMLDivElement>(null);
  const ribbons = useRef<HTMLCanvasElement>(null);
  const lines = useRef<HTMLCanvasElement>(null);
  const reduce = useReducedMotion();

  useEffect(() => {
    const el = box.current;
    const rc = ribbons.current;
    const lc = lines.current;
    const rctx = rc?.getContext("2d");
    const lctx = lc?.getContext("2d");
    if (!el || !rc || !lc || !rctx || !lctx) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    let W = 0;
    let H = 0;
    let t = 0;
    let raf = 0;
    let last = 0;
    let streaks: Streak[] = [];

    const draw = () => {
      drawRibbons(rctx, W, H, t);
      drawStreaks(lctx, W, H, t, streaks);
    };
    const resize = () => {
      W = el.clientWidth;
      H = el.clientHeight;
      rc.width = Math.max(1, Math.round(W / 2));
      rc.height = Math.max(1, Math.round(H / 2));
      rctx.setTransform(0.5, 0, 0, 0.5, 0, 0);
      lc.width = Math.max(1, Math.round(W * dpr));
      lc.height = Math.max(1, Math.round(H * dpr));
      lctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const count = Math.round(W / 8);
      streaks = Array.from({ length: count }, () => spawn({} as Streak, true));
      draw();
    };
    const frame = (now: number) => {
      const dt = last ? Math.min(0.05, (now - last) / 1000) : 0;
      last = now;
      t += dt;
      moveStreaks(streaks, dt);
      draw();
      raf = requestAnimationFrame(frame);
    };
    const start = () => {
      if (reduce || raf) return;
      last = 0;
      raf = requestAnimationFrame(frame);
    };
    const stop = () => {
      cancelAnimationFrame(raf);
      raf = 0;
    };

    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(el);
    const io = new IntersectionObserver(([e]) => (e.isIntersecting ? start() : stop()));
    io.observe(el);
    return () => {
      stop();
      ro.disconnect();
      io.disconnect();
    };
  }, [reduce]);

  return (
    <div aria-hidden className={cn("pointer-events-none", className)} style={{ maskImage: FADE_X, WebkitMaskImage: FADE_X }}>
      <div ref={box} className="relative size-full" style={{ maskImage: FADE_Y, WebkitMaskImage: FADE_Y }}>
        <canvas ref={ribbons} className="absolute inset-0 size-full" style={{ filter: "blur(11px)" }} />
        <canvas ref={lines} className="absolute inset-0 size-full" />
      </div>
    </div>
  );
}

/** Soft clouds drifting along the top of the sky, our own CSS after Bevel's cloud layer. Each is a few blurred puffs. */
const CLOUDS = [
  { left: "-7%", top: "3%", w: 30, dx: 3, dur: 46, o: 0.95 },
  { left: "14%", top: "-3%", w: 18, dx: -2, dur: 38, o: 0.7 },
  { left: "71%", top: "1%", w: 32, dx: -3, dur: 52, o: 0.95 },
  { left: "88%", top: "14%", w: 20, dx: 2, dur: 40, o: 0.75 },
];
/** Puffs as [left, top, size], each a fraction of the cloud's width */
const PUFFS = [
  [0, 0.42, 0.3],
  [0.18, 0.2, 0.38],
  [0.44, 0.26, 0.34],
  [0.66, 0.4, 0.28],
  [0.3, 0.46, 0.32],
] as const;

export function Clouds({ className }: { className?: string }) {
  const reduce = useReducedMotion();
  return (
    <div
      aria-hidden
      className={cn("pointer-events-none absolute inset-x-0 top-0 h-[60%] overflow-hidden mix-blend-screen", className)}
      style={{ maskImage: "linear-gradient(#000 45%, transparent)", WebkitMaskImage: "linear-gradient(#000 45%, transparent)" }}
    >
      {CLOUDS.map((c, i) => (
        <motion.div
          key={i}
          className="absolute"
          style={{ left: c.left, top: c.top, width: `${c.w}vw`, height: `${c.w * 0.55}vw`, opacity: c.o, filter: "blur(22px)" }}
          animate={reduce ? undefined : { x: ["0vw", `${c.dx}vw`, "0vw"] }}
          transition={{ duration: c.dur, repeat: Infinity, ease: "easeInOut" }}
        >
          {PUFFS.map(([x, y, s], j) => (
            <span
              key={j}
              className="absolute rounded-full bg-white"
              style={{ left: `${x * 100}%`, top: `${(y / 0.55) * 100}%`, width: `${s * 100}%`, aspectRatio: "1" }}
            />
          ))}
        </motion.div>
      ))}
    </div>
  );
}
