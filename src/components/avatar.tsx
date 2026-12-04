"use client";

// Profile pictures for every account (owner, 4 Dec 2026): patients, doctors, schools and employers,
// and social-service organizations upload one. It is downscaled in the browser; without one, initials.
import { Camera, Trash2 } from "lucide-react";
import { usePhotoInput } from "@/components/event-host";
import { useL } from "@/lib/i18n";
import { cn } from "@/lib/utils";

/** "Dr. Farhana Islam" → "FI", "Green Valley School" → "GV" */
export function initials(name: string) {
  return (
    name
      .replace(/^(dr|mr|mrs|ms)\.?\s+/i, "")
      .replace(/\(.*\)/, "")
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((w) => w[0]?.toUpperCase())
      .join("") || "?"
  );
}

/** A round picture, or the initials on ink when there is none. Size it with className (size-10, text-sm…). */
export function Avatar({ src, name, className }: { src?: string | null; name: string; className?: string }) {
  if (src) {
    return (
      // A data URL from the person's own device: next/image can't optimize it
      // eslint-disable-next-line @next/next/no-img-element
      <img src={src} alt="" className={cn("shrink-0 rounded-full object-cover", className)} />
    );
  }
  return (
    <span aria-hidden className={cn("grid shrink-0 place-items-center rounded-full bg-ink font-semibold text-ink-foreground", className)}>
      {initials(name)}
    </span>
  );
}

/** The picture with Upload / Change and Remove: on Profile pages and in the setup popup */
export function PhotoField({ src, name, onChange, logo, size = "md", className }: {
  src?: string | null;
  name: string;
  onChange: (url: string | undefined) => void;
  /** An organization's logo rather than a person's photo (wording only) */
  logo?: boolean;
  size?: "md" | "lg";
  className?: string;
}) {
  const l = useL();
  const photo = usePhotoInput((url) => onChange(url), "avatar");
  const what = logo ? l("logo", "লোগো") : l("photo", "ছবি");
  return (
    <div className={cn("flex items-center gap-4", size === "lg" && "flex-col", className)}>
      {photo.input}
      <button
        type="button"
        onClick={photo.open}
        aria-label={src ? l(`Change ${what}`, `${what} বদলান`) : l(`Upload ${what}`, `${what} দিন`)}
        className="group relative shrink-0 rounded-full focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-foreground"
      >
        <Avatar src={src} name={name} className={size === "lg" ? "size-32 text-4xl" : "size-20 text-2xl"} />
        <span
          aria-hidden
          className={cn(
            "absolute right-0 bottom-0 grid place-items-center rounded-full bg-card text-foreground shadow-card ring-1 ring-foreground/10 transition-transform group-hover:scale-110",
            size === "lg" ? "size-10" : "size-8",
          )}
        >
          <Camera className={size === "lg" ? "size-4.5" : "size-4"} />
        </span>
      </button>
      <div className="flex flex-wrap items-center gap-2">
        <button type="button" onClick={photo.open} className="inline-flex h-10 items-center rounded-full border border-foreground/15 px-4 text-sm font-medium transition-colors hover:border-foreground">
          {src ? l(`Change ${what}`, `${what} বদলান`) : l(`Upload ${what}`, `${what} দিন`)}
        </button>
        {src && (
          <button type="button" onClick={() => onChange(undefined)} className="inline-flex h-10 items-center gap-1.5 rounded-full px-3 text-sm font-medium text-foreground/70 transition-colors hover:bg-muted hover:text-foreground">
            <Trash2 className="size-4" aria-hidden /> {l("Remove", "সরান")}
          </button>
        )}
      </div>
    </div>
  );
}
