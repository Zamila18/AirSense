// Background for the liquid-glass navbar (.glass in globals.css). Glass needs something
// colourful behind it to bend and brighten; this is that colour, fading into the page.

const FADE = "linear-gradient(to bottom, black 30%, transparent 100%)";

/**
 * The vivid "base" the glass sits on: soft flowing bands of teal, sky and blue at the
 * top of a hero, fading into the white page.
 */
export function ChromaticBase({ className = "" }: { className?: string }) {
  return (
    <div
      aria-hidden
      className={`pointer-events-none absolute inset-x-0 top-0 overflow-hidden ${className}`}
      style={{ maskImage: FADE, WebkitMaskImage: FADE }}
    >
      <svg viewBox="0 0 1440 520" preserveAspectRatio="xMidYMin slice" className="h-full w-full">
        <defs>
          <linearGradient id="cb-sky" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#7dd3fc" />
            <stop offset="0.45" stopColor="#38bdf8" />
            <stop offset="1" stopColor="#1d4ed8" />
          </linearGradient>
          <linearGradient id="cb-teal" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0" stopColor="#5eead4" />
            <stop offset="0.6" stopColor="#14b8a6" />
            <stop offset="1" stopColor="#0e7490" />
          </linearGradient>
          <linearGradient id="cb-deep" x1="1" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#1e40af" />
            <stop offset="1" stopColor="#2563eb" />
          </linearGradient>
          <linearGradient id="cb-warm" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0" stopColor="#fde68a" stopOpacity="0.9" />
            <stop offset="1" stopColor="#c4b5fd" stopOpacity="0.6" />
          </linearGradient>
          <linearGradient id="cb-fade" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#fff" stopOpacity="1" />
            <stop offset="0.55" stopColor="#fff" stopOpacity="0.85" />
            <stop offset="1" stopColor="#fff" stopOpacity="0" />
          </linearGradient>
          <mask id="cb-mask">
            <rect width="1440" height="520" fill="url(#cb-fade)" />
          </mask>
          <filter id="cb-blur" x="-20%" y="-20%" width="140%" height="140%">
            <feGaussianBlur stdDeviation="22" />
          </filter>
        </defs>
        <g mask="url(#cb-mask)" filter="url(#cb-blur)">
          <rect width="1440" height="520" fill="url(#cb-sky)" opacity="0.55" />
          <path d="M-60 120 C 240 20, 420 260, 760 150 S 1240 -10, 1500 120 L 1500 -40 L -60 -40 Z" fill="url(#cb-warm)" opacity="0.7" />
          <path d="M-80 260 C 220 140, 520 360, 820 230 S 1260 80, 1520 220 L 1520 400 C 1200 300, 900 470, 560 380 S 120 300, -80 420 Z" fill="url(#cb-teal)" opacity="0.75" />
          <path d="M600 520 C 760 300, 1040 260, 1520 300 L 1520 520 Z" fill="url(#cb-deep)" opacity="0.85" />
          <path d="M-80 380 C 160 330, 380 420, 620 360 S 980 250, 1200 330 L 1200 520 L -80 520 Z" fill="url(#cb-sky)" opacity="0.6" />
        </g>
      </svg>
    </div>
  );
}
