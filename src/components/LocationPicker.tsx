"use client";

// One search box for every place question, for every kind of account (owner, 4 Dec 2026: "use all
// locations in Bangladesh … for all users"): 64 districts and the main city areas, in English or
// Bangla, each with today's AQI. Keyboard: ↑ ↓ to move, Enter to pick, Esc to close.
import { useId, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { MapPin, Search, X } from "lucide-react";
import { useI18n, useNum } from "@/lib/i18n";
import { placeByName, placeContext, searchPlaces, type Place } from "@/lib/locations";
import { aqiHex } from "@/lib/levels";
import { cn } from "@/lib/utils";

const FIELD = "h-12 w-full rounded-2xl border bg-card pr-10 pl-11 text-[15px] outline-none transition-colors placeholder:text-muted-foreground focus:border-foreground";

function PlaceRow({ p, active, lang }: { p: Place; active: boolean; lang: "en" | "bn" }) {
  const n = useNum();
  return (
    <span className={cn("flex items-center gap-3 rounded-xl px-3 py-2.5", active && "bg-muted")}>
      <span className="grid size-8 shrink-0 place-items-center rounded-full bg-muted"><MapPin className="size-4" aria-hidden /></span>
      <span className="min-w-0 flex-1">
        <span className="block truncate text-sm font-medium">{lang === "bn" ? p.bn : p.name}</span>
        <span className="block truncate text-xs text-muted-foreground">{placeContext(p, lang)}</span>
      </span>
      <span className="flex shrink-0 items-center gap-1.5 text-xs text-muted-foreground tabular-nums">
        <span aria-hidden className="size-2 rounded-full" style={{ background: aqiHex(p.aqi) }} />
        {lang === "bn" ? `একিউআই ${n(p.aqi)}` : `AQI ${p.aqi}`}
      </span>
    </span>
  );
}

/** Pick one place. `value` is the saved English name. */
export function LocationPicker({ value, onChange, exclude = [], autoFocus, placeholder, label, className }: {
  value: string | null;
  onChange: (name: string) => void;
  exclude?: string[];
  autoFocus?: boolean;
  placeholder?: string;
  label?: string;
  className?: string;
}) {
  const { lang } = useI18n();
  const id = useId();
  const input = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const picked = placeByName(value);
  const results = searchPlaces(query, 8, exclude);
  const words = lang === "bn"
    ? { placeholder: "এলাকা বা জেলার নাম লিখুন", popular: "জনপ্রিয়", none: "কিছু পাওয়া যায়নি। জেলার নাম দিয়ে চেষ্টা করুন।", clear: "মুছুন" }
    : { placeholder: "Type your area or district", popular: "Popular", none: "No place found. Try a district name.", clear: "Clear" };

  const choose = (p: Place) => {
    onChange(p.name);
    setQuery("");
    setOpen(false);
    input.current?.blur();
  };

  const shown = open ? query : picked ? `${lang === "bn" ? picked.bn : picked.name}, ${placeContext(picked, lang)}` : "";

  return (
    <div className={cn("relative", className)}>
      <Search aria-hidden className="pointer-events-none absolute top-1/2 left-4 size-4.5 -translate-y-1/2 text-muted-foreground" />
      <input
        ref={input}
        role="combobox"
        aria-expanded={open}
        aria-controls={`${id}-list`}
        aria-activedescendant={open && results[active] ? `${id}-${active}` : undefined}
        aria-autocomplete="list"
        aria-label={label ?? words.placeholder}
        autoFocus={autoFocus}
        autoComplete="off"
        value={shown}
        placeholder={placeholder ?? words.placeholder}
        onFocus={() => { setOpen(true); setActive(0); }}
        onBlur={() => setTimeout(() => setOpen(false), 120)}
        onChange={(e) => { setQuery(e.target.value); setOpen(true); setActive(0); }}
        onKeyDown={(e) => {
          if (e.key === "ArrowDown") { e.preventDefault(); setOpen(true); setActive((a) => Math.min(a + 1, results.length - 1)); }
          else if (e.key === "ArrowUp") { e.preventDefault(); setActive((a) => Math.max(a - 1, 0)); }
          else if (e.key === "Enter" && open && results[active]) { e.preventDefault(); choose(results[active]); }
          else if (e.key === "Escape") { setOpen(false); input.current?.blur(); }
        }}
        className={FIELD}
      />
      {(picked || query) && (
        <button
          type="button"
          aria-label={words.clear}
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => { setQuery(""); setOpen(true); input.current?.focus(); }}
          className="absolute top-1/2 right-2 grid size-8 -translate-y-1/2 place-items-center rounded-full text-muted-foreground hover:bg-muted"
        >
          <X className="size-4" />
        </button>
      )}
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: -4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.15 }}
            className="absolute inset-x-0 top-full z-30 mt-2 max-h-80 overflow-y-auto rounded-2xl bg-card p-1.5 shadow-card-hover ring-1 ring-foreground/8"
          >
            {!query && <div className="px-3 pt-1.5 pb-1 text-[11px] font-medium text-muted-foreground">{words.popular}</div>}
            {results.length === 0 ? (
              <p className="px-3 py-3 text-sm text-muted-foreground">{words.none}</p>
            ) : (
              <ul id={`${id}-list`} role="listbox" aria-label={label ?? words.placeholder}>
                {results.map((p, i) => (
                  <li
                    key={p.name}
                    id={`${id}-${i}`}
                    role="option"
                    aria-selected={p.name === value}
                    onMouseDown={(e) => e.preventDefault()}
                    onMouseEnter={() => setActive(i)}
                    onClick={() => choose(p)}
                    className="cursor-pointer"
                  >
                    <PlaceRow p={p} active={i === active} lang={lang} />
                  </li>
                ))}
              </ul>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

/** Pick several places (an organization's coverage): chips for the chosen ones, a search box to add. */
export function LocationMultiPicker({ values, onChange, max = 12, className }: {
  values: string[];
  onChange: (names: string[]) => void;
  max?: number;
  className?: string;
}) {
  const { lang } = useI18n();
  return (
    <div className={cn("flex flex-col gap-3", className)}>
      {values.length > 0 && (
        <ul className="flex flex-wrap gap-2">
          {values.map((v) => {
            const p = placeByName(v);
            return (
              <li key={v} className="inline-flex items-center gap-1.5 rounded-full bg-foreground py-1.5 pr-1.5 pl-3 text-sm font-medium text-background">
                {p ? (lang === "bn" ? p.bn : p.name) : v}
                <button
                  type="button"
                  aria-label={lang === "bn" ? `${p?.bn ?? v} সরান` : `Remove ${v}`}
                  onClick={() => onChange(values.filter((x) => x !== v))}
                  className="grid size-6 place-items-center rounded-full hover:bg-background/20"
                >
                  <X className="size-3.5" />
                </button>
              </li>
            );
          })}
        </ul>
      )}
      {values.length < max && (
        <LocationPicker
          value={null}
          exclude={values}
          onChange={(name) => onChange([...values, name])}
          placeholder={lang === "bn" ? "আরেকটি এলাকা বা জেলা যোগ করুন" : "Add an area or district"}
        />
      )}
    </div>
  );
}
