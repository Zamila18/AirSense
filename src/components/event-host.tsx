"use client";

// Facebook-style hosting for social-service organizations (owner, 4 Dec 2026): the host changes the
// cover photo, edits the event, posts updates (with a photo), pins or deletes its posts, and manages
// the event (notify nearby once, postpone, cancel, restore). Photos are downscaled in the browser and
// kept in this browser only; nothing is uploaded. Organizers still see a count, never names.
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "motion/react";
import { Ban, Camera, ChevronDown, Eye, ImagePlus, PauseCircle, Pencil, Pin, PinOff, RotateCcw, Send, Settings2, Trash2, Upload, X } from "lucide-react";
import { Btn, Menu, btnClass, inputClass, type MenuItem } from "@/components/kit";
import { useToast } from "@/components/dash";
import { useDemo, type DemoState } from "@/lib/demo-store";
import { useL, useNum } from "@/lib/i18n";
import type { EventStatus, OrgEvent } from "@/lib/events";
import config from "@/data/app-config.json";
import { cn } from "@/lib/utils";

/** Photo sizes: a cover is wide; a post photo is at most 1000 px on its long side; a profile picture is small */
const SIZES = { cover: [1600, 900], post: [1000, 1000], avatar: [480, 480] } as const;
/** Leave room in the browser's storage (about 5 MB) for everything else */
const STORAGE_BUDGET = 4_500_000;

/** Reads an image file and returns a smaller JPEG data URL */
export function downscaleImage(file: File, maxW: number, maxH: number, quality = 0.8): Promise<string> {
  return new Promise((resolve, reject) => {
    const src = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      const scale = Math.min(1, maxW / img.naturalWidth, maxH / img.naturalHeight);
      const canvas = document.createElement("canvas");
      canvas.width = Math.max(1, Math.round(img.naturalWidth * scale));
      canvas.height = Math.max(1, Math.round(img.naturalHeight * scale));
      const ctx = canvas.getContext("2d");
      URL.revokeObjectURL(src);
      if (!ctx) return reject(new Error("No canvas"));
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      resolve(canvas.toDataURL("image/jpeg", quality));
    };
    img.onerror = () => {
      URL.revokeObjectURL(src);
      reject(new Error("Not an image"));
    };
    img.src = src;
  });
}

/** A hidden file input and a function that opens it. The picked photo arrives downscaled. */
export function usePhotoInput(onPick: (dataUrl: string) => void, size: keyof typeof SIZES) {
  const ref = useRef<HTMLInputElement>(null);
  const { state } = useDemo();
  const l = useL();
  const toast = useToast();
  const input = (
    <input
      ref={ref}
      type="file"
      accept="image/*"
      className="sr-only"
      tabIndex={-1}
      aria-hidden
      onChange={async (e) => {
        const file = e.target.files?.[0];
        e.target.value = "";
        if (!file) return;
        try {
          const [w, h] = SIZES[size];
          const url = await downscaleImage(file, w, h);
          if (JSON.stringify(state).length + url.length > STORAGE_BUDGET) {
            toast(l("This photo is too large to keep", "ছবিটি রাখার জন্য অনেক বড়"), l("Try a smaller photo, or remove an older one.", "ছোট ছবি দিন, বা পুরোনো একটি সরান।"));
            return;
          }
          onPick(url);
        } catch {
          toast(l("Couldn't read that file", "ফাইলটি পড়া গেল না"), l("Pick a JPG or PNG photo.", "JPG বা PNG ছবি বেছে নিন।"));
        }
      }}
    />
  );
  return { input, open: () => ref.current?.click() };
}

const setCommunity = (fn: (c: DemoState["community"]) => Partial<DemoState["community"]>) => (s: DemoState): DemoState => ({ ...s, community: { ...s.community, ...fn(s.community) } });

/** "Edit cover" on the event banner: upload a new photo or go back to the drawn cover */
export function CoverEditor({ ev, className }: { ev: OrgEvent; className?: string }) {
  const { update } = useDemo();
  const l = useL();
  const toast = useToast();
  const save = (url: string | null) => {
    update(
      setCommunity((c) => {
        const next = { ...c.eventCovers };
        next[ev.id] = url ?? ""; // "" keeps the drawn cover, even on an event that came with a photo
        return { eventCovers: next };
      }),
    );
    toast(url ? l("Cover photo updated", "কভার ছবি বদলানো হয়েছে") : l("Cover photo removed", "কভার ছবি সরানো হয়েছে"), l("Everyone sees the new cover now", "সবাই এখন নতুন কভার দেখবেন"));
  };
  const photo = usePhotoInput(save, "cover");
  const trigger = "frost inline-flex h-10 items-center gap-2 rounded-full px-4 text-sm font-semibold shadow-card transition-transform hover:scale-[1.03]";
  return (
    <div className={className}>
      {photo.input}
      {ev.cover ? (
        <Menu
          label={l("Edit cover photo", "কভার ছবি বদলান")}
          trigger={<><Camera className="size-4" /> {l("Edit cover", "কভার বদলান")}</>}
          triggerClassName={trigger}
          items={[
            { label: l("Upload a new photo", "নতুন ছবি দিন"), icon: Upload, onSelect: photo.open },
            { label: l("Remove photo", "ছবি সরান"), icon: Trash2, danger: true, onSelect: () => save(null) },
          ]}
        />
      ) : (
        <button type="button" onClick={photo.open} className={trigger}>
          <Camera className="size-4" /> {l("Add cover photo", "কভার ছবি দিন")}
        </button>
      )}
    </div>
  );
}

/** The host's composer on the Updates tab: text, an optional photo, Post */
export function UpdateComposer({ ev, avatar }: { ev: OrgEvent; avatar: React.ReactNode }) {
  const { update } = useDemo();
  const l = useL();
  const toast = useToast();
  const [text, setText] = useState("");
  const [photo, setPhoto] = useState<string>();
  const pick = usePhotoInput(setPhoto, "post");
  const post = () => {
    const id = `p-${Date.now().toString(36)}`;
    update(setCommunity((c) => ({ eventPosts: { ...c.eventPosts, [ev.id]: [{ id, text: text.trim(), photo }, ...(c.eventPosts[ev.id] ?? [])] } })));
    setText("");
    setPhoto(undefined);
    toast(l("Update posted", "আপডেট দেওয়া হয়েছে"), l("Everyone following the event sees it", "ইভেন্টটি যারা দেখছেন সবাই দেখবেন"));
  };
  return (
    <section className="rounded-[1.5rem] bg-card p-4 shadow-card sm:p-5" aria-label={l("Post an update", "আপডেট দিন")}>
      {pick.input}
      <div className="flex gap-3">
        {avatar}
        <textarea
          value={text}
          maxLength={500}
          rows={text.length > 80 ? 4 : 2}
          onChange={(e) => setText(e.target.value)}
          placeholder={l("Write something to the people coming…", "যারা আসছেন তাদের কিছু লিখুন…")}
          aria-label={l("Your update", "আপনার আপডেট")}
          className="min-w-0 flex-1 resize-none rounded-2xl bg-muted px-4 py-3 text-[15px] outline-none placeholder:text-muted-foreground focus:ring-2 focus:ring-foreground/15"
        />
      </div>
      <AnimatePresence>
        {photo && (
          <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }} className="overflow-hidden">
            <div className="relative mt-3 overflow-hidden rounded-2xl sm:ml-12">
              {/* eslint-disable-next-line @next/next/no-img-element -- a local data URL, not a served image */}
              <img src={photo} alt={l("Photo to post", "যে ছবি দেবেন")} className="max-h-80 w-full object-cover" />
              <button type="button" onClick={() => setPhoto(undefined)} aria-label={l("Remove photo", "ছবি সরান")} className="absolute top-2 right-2 grid size-8 place-items-center rounded-full bg-black/60 text-white transition-colors hover:bg-black/80">
                <X className="size-4" />
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
      <div className="mt-3 flex items-center justify-between gap-2 border-t border-foreground/[0.07] pt-3">
        <button type="button" onClick={pick.open} className="inline-flex h-10 items-center gap-2 rounded-full px-3 text-sm font-medium transition-colors hover:bg-muted">
          <ImagePlus className="size-4.5" /> {l("Photo", "ছবি")}
        </button>
        <Btn className="glaze" disabled={!text.trim()} onClick={post}>
          <Send /> {l("Post", "পোস্ট করুন")}
        </Btn>
      </div>
    </section>
  );
}

/** The ⋯ on the host's own post: pin it to the top, or delete it */
export function PostMenu({ evId, postId, pinned }: { evId: string; postId: string; pinned?: boolean }) {
  const { update } = useDemo();
  const l = useL();
  const toast = useToast();
  const edit = (fn: (posts: NonNullable<DemoState["community"]["eventPosts"][string]>) => NonNullable<DemoState["community"]["eventPosts"][string]>) =>
    update(setCommunity((c) => ({ eventPosts: { ...c.eventPosts, [evId]: fn(c.eventPosts[evId] ?? []) } })));
  return (
    <Menu
      label={l("Post options", "পোস্টের বিকল্প")}
      items={[
        pinned
          ? { label: l("Unpin", "পিন সরান"), icon: PinOff, onSelect: () => edit((ps) => ps.map((p) => (p.id === postId ? { ...p, pinned: false } : p))) }
          : { label: l("Pin to top", "উপরে পিন করুন"), icon: Pin, onSelect: () => edit((ps) => ps.map((p) => ({ ...p, pinned: p.id === postId }))) },
        {
          label: l("Delete post", "পোস্ট মুছুন"),
          icon: Trash2,
          danger: true,
          onSelect: () => {
            edit((ps) => ps.filter((p) => p.id !== postId));
            toast(l("Post deleted", "পোস্ট মুছে ফেলা হয়েছে"));
          },
        },
      ]}
    />
  );
}

/** A small dialog asking for the reason shown on a postponed or cancelled event */
function ReasonDialog({ kind, onClose, onConfirm }: { kind: "postponed" | "cancelled"; onClose: () => void; onConfirm: (reason: string) => void }) {
  const l = useL();
  const [reason, setReason] = useState("");
  useEffect(() => {
    const esc = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", esc);
    return () => document.removeEventListener("keydown", esc);
  }, [onClose]);
  const cancel = kind === "cancelled";
  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-50 grid place-items-center bg-black/40 p-4" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <motion.div
        role="dialog"
        aria-modal="true"
        aria-labelledby="reason-title"
        initial={{ opacity: 0, y: 16, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        className="flex w-full max-w-md flex-col gap-4 rounded-[1.75rem] bg-card p-6 shadow-card-hover"
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 id="reason-title" className="text-lg font-semibold tracking-tight">{cancel ? l("Cancel this event?", "ইভেন্টটি বাতিল করবেন?") : l("Postpone this event?", "ইভেন্টটি স্থগিত করবেন?")}</h2>
            <p className="mt-1 text-sm text-muted-foreground">{l("People who tapped I'm going get one notice with your reason.", "যারা 'আমি যাচ্ছি' চেপেছেন তারা আপনার কারণসহ একটি নোটিশ পাবেন।")}</p>
          </div>
          <button type="button" onClick={onClose} aria-label={l("Close", "বন্ধ")} className="grid size-9 shrink-0 place-items-center rounded-full hover:bg-muted"><X className="size-4.5" /></button>
        </div>
        <label className="flex flex-col gap-1.5 text-sm">
          <span className="font-medium">{l("Reason, shown on the event", "কারণ, ইভেন্টে দেখাবে")}</span>
          <input autoFocus className={inputClass} value={reason} maxLength={120} onChange={(e) => setReason(e.target.value)} placeholder={cancel ? l("e.g. The site is closed for road works", "যেমন: রাস্তার কাজে জায়গাটি বন্ধ") : l("e.g. Rain expected; new date soon", "যেমন: বৃষ্টির সম্ভাবনা; নতুন তারিখ শিগগিরই")} />
        </label>
        <div className="flex flex-wrap justify-end gap-2">
          <Btn variant="ghost" onClick={onClose}>{l("Keep it", "রেখে দিন")}</Btn>
          <Btn variant={cancel ? "danger" : "primary"} disabled={!reason.trim()} onClick={() => onConfirm(reason.trim())}>
            {cancel ? <Ban /> : <PauseCircle />} {cancel ? l("Cancel event", "ইভেন্ট বাতিল") : l("Postpone", "স্থগিত করুন")}
          </Btn>
        </div>
      </motion.div>
    </motion.div>
  );
}

/** The host's buttons on its event page: Edit and a Manage menu */
export function HostActions({ ev, status, onPreview, className }: { ev: OrgEvent; status: EventStatus; onPreview: () => void; className?: string }) {
  const { state, update } = useDemo();
  const l = useL();
  const num = useNum();
  const toast = useToast();
  const [dialog, setDialog] = useState<"postponed" | "cancelled" | null>(null);
  const sent = state.community.notified.includes(ev.id);
  const off = status === "postponed" || status === "cancelled";

  const notify = () => {
    update(setCommunity((c) => ({ notified: [...c.notified, ev.id] })));
    toast(l("Sent", "পাঠানো হয়েছে"), l(`Adults within ${config.events.defaultRadiusKm} km with Event updates on`, `${num(config.events.defaultRadiusKm)} কিমির মধ্যে ইভেন্ট আপডেট চালু রাখা প্রাপ্তবয়স্কদের`));
  };
  const change = (kind: "postponed" | "cancelled", reason: string) => {
    update(setCommunity((c) => ({ eventChanges: { ...c.eventChanges, [ev.id]: { status: kind, reason } } })));
    setDialog(null);
    toast(kind === "postponed" ? l("Event postponed", "ইভেন্ট স্থগিত") : l("Event cancelled", "ইভেন্ট বাতিল"), l("People who tapped I'm going get one notice", "যারা 'আমি যাচ্ছি' চেপেছেন তারা একটি নোটিশ পাবেন"));
  };
  const restore = () => {
    update(
      setCommunity((c) => {
        const next = { ...c.eventChanges };
        delete next[ev.id];
        return { eventChanges: next };
      }),
    );
    toast(l("Event is back on", "ইভেন্ট আবার চালু"));
  };

  const items: MenuItem[] = [
    { label: sent ? l("Nearby people notified", "কাছের মানুষকে জানানো হয়েছে") : l("Notify people nearby", "কাছের মানুষকে জানান"), icon: Send, disabled: sent || off, onSelect: notify },
    { label: l("See as a guest", "অতিথির চোখে দেখুন"), icon: Eye, onSelect: onPreview },
    ...(off
      ? [{ label: l("Restore event", "ইভেন্ট আবার চালু করুন"), icon: RotateCcw, onSelect: restore }]
      : [
          { label: l("Postpone", "স্থগিত করুন"), icon: PauseCircle, onSelect: () => setDialog("postponed") },
          { label: l("Cancel event", "ইভেন্ট বাতিল"), icon: Ban, danger: true, onSelect: () => setDialog("cancelled") },
        ]),
  ];

  return (
    <div className={cn("flex flex-wrap items-center gap-2", className)}>
      <Link href={`/org/events/edit?e=${ev.id}`} className={btnClass("secondary", "md")}>
        <Pencil /> {l("Edit", "সম্পাদনা")}
      </Link>
      <Menu
        label={l("Manage event", "ইভেন্ট পরিচালনা")}
        trigger={<><Settings2 className="size-4" /> {l("Manage", "পরিচালনা")} <ChevronDown className="size-4" /></>}
        triggerClassName={cn(btnClass("primary", "md"), "glaze")}
        items={items}
      />
      <AnimatePresence>{dialog && <ReasonDialog kind={dialog} onClose={() => setDialog(null)} onConfirm={(r) => change(dialog, r)} />}</AnimatePresence>
    </div>
  );
}
