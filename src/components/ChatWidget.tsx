"use client";

// Floating assistant (bottom-right). Scripted demo: every answer is pre-written
// in data/chat-script.json (or edited by the admin in this browser). No AI runs here.
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import { Bot, MessageCircle, Send, Siren, Phone, X, Info } from "lucide-react";
import { Pill } from "@/components/kit";
import { useDemo } from "@/lib/demo-store";
import script from "@/data/chat-script.json";

type Msg =
  | { from: "user"; text: string }
  | { from: "bot"; text: string; sources?: string[] }
  | { from: "emergency"; text: string };

const URGENT_WORDS = ["can't breathe", "cant breathe", "cannot breathe", "chest pain", "lips blue", "শ্বাস নিতে পারছি না"];

export function ChatWidget() {
  const pathname = usePathname();
  const inDashboard = pathname.startsWith("/dashboard");
  const { state, update } = useDemo();
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<Msg[]>([{ from: "bot", text: script.greeting }]);
  const [typing, setTyping] = useState(false);
  const [input, setInput] = useState("");
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }, [messages, typing, open]);

  const reply = (msg: Msg) => {
    setTyping(true);
    setTimeout(() => {
      setTyping(false);
      setMessages((m) => [...m, msg]);
    }, 650);
  };

  const ask = (text: string) => {
    if (!text.trim()) return;
    setMessages((m) => [...m, { from: "user", text }]);
    setInput("");
    const urgent = text === script.emergencyExample.question || URGENT_WORDS.some((w) => text.toLowerCase().includes(w));
    if (urgent) {
      update((s) => ({ ...s, emergency: true }));
      reply({ from: "emergency", text: script.emergencyExample.answer });
      return;
    }
    const q = script.quick.find((x) => x.question === text);
    reply(
      q
        ? { from: "bot", text: state.admin.chatAnswers[q.id] ?? q.answer, sources: q.sources }
        : { from: "bot", text: "This demo assistant only has pre-written answers. Please pick one of the questions below." },
    );
  };

  return (
    <div className="fixed right-4 bottom-4 z-[1500] flex flex-col items-end gap-3 sm:right-6 sm:bottom-6">
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: 16, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 16, scale: 0.96 }}
            transition={{ type: "spring", stiffness: 380, damping: 30 }}
            style={{ transformOrigin: "bottom right" }}
            className="flex h-[min(560px,calc(100dvh-7rem))] w-[min(390px,calc(100vw-2rem))] flex-col overflow-hidden rounded-3xl border bg-card shadow-2xl"
            role="dialog"
            aria-label="AirSense assistant"
          >
            <div className="flex items-center justify-between gap-2 bg-primary px-4 py-3 text-primary-foreground">
              <span className="flex items-center gap-2.5">
                <span className="grid size-9 place-items-center rounded-full bg-white/20"><Bot className="size-5" /></span>
                <span className="leading-tight">
                  <span className="block font-semibold">AirSense assistant</span>
                  <span className="text-xs opacity-80">Scripted demo · বাংলা / English</span>
                </span>
              </span>
              <button type="button" onClick={() => setOpen(false)} className="grid size-8 place-items-center rounded-full hover:bg-white/15" aria-label="Close assistant">
                <X className="size-4" />
              </button>
            </div>

            <div className="flex items-center gap-2 border-b bg-muted px-4 py-2 text-[11px] text-muted-foreground">
              <Info className="size-3.5 shrink-0" /> Health information, not a diagnosis. In an emergency call 999.
            </div>

            <div className="flex flex-1 flex-col gap-3 overflow-y-auto p-4">
              {messages.map((m, i) => (
                <motion.div key={i} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className={m.from === "user" ? "self-end" : "self-start"}>
                  {m.from === "user" ? (
                    <div className="max-w-[16rem] rounded-2xl rounded-br-md bg-primary px-3.5 py-2 text-sm text-primary-foreground">{m.text}</div>
                  ) : m.from === "bot" ? (
                    <div className="flex max-w-[18rem] flex-col gap-2 rounded-2xl rounded-bl-md bg-muted px-3.5 py-2 text-sm">
                      {m.text}
                      {m.sources && (
                        <div className="flex flex-wrap gap-1">
                          {m.sources.map((s) => <Pill key={s} tone="primary">Source: {s}</Pill>)}
                        </div>
                      )}
                    </div>
                  ) : (
                    <div className="flex max-w-[18rem] flex-col gap-2.5 rounded-2xl bg-red-600 p-3.5 text-sm text-white">
                      <span className="flex items-center gap-2 font-semibold"><Siren className="size-4" /> Urgent</span>
                      {m.text}
                      <div className="flex flex-wrap gap-2">
                        <a href="tel:999" className="inline-flex items-center gap-1.5 rounded-xl bg-white px-3 py-1.5 font-semibold text-red-700"><Phone className="size-4" /> Call 999</a>
                        <Link href={inDashboard ? "/dashboard/emergency" : "/emergency"} onClick={() => setOpen(false)} className="inline-flex items-center rounded-xl bg-white/20 px-3 py-1.5 font-semibold">
                          Urgent help
                        </Link>
                      </div>
                    </div>
                  )}
                </motion.div>
              ))}
              {typing && (
                <div className="flex gap-1 self-start rounded-2xl bg-muted px-4 py-3">
                  {[0, 1, 2].map((d) => (
                    <motion.span key={d} className="size-1.5 rounded-full bg-muted-foreground" animate={{ y: [0, -4, 0] }} transition={{ repeat: Infinity, duration: 0.6, delay: d * 0.12 }} />
                  ))}
                </div>
              )}
              <div ref={endRef} />
            </div>

            <div className="flex gap-2 overflow-x-auto border-t px-3 py-2.5">
              {script.quick.map((q) => (
                <button key={q.id} type="button" onClick={() => ask(q.question)} className="shrink-0 rounded-full border bg-card px-3 py-1 text-xs transition-colors hover:border-primary hover:text-primary">
                  {q.question}
                </button>
              ))}
              <button type="button" onClick={() => ask(script.emergencyExample.question)} className="shrink-0 rounded-full border border-red-300 bg-red-50 px-3 py-1 text-xs text-red-700 dark:border-red-800 dark:bg-red-950 dark:text-red-300">
                Emergency example
              </button>
            </div>
            <form className="flex gap-2 border-t p-3" onSubmit={(e) => { e.preventDefault(); ask(input); }}>
              <input
                className="w-full rounded-full border bg-background px-4 py-2 text-sm outline-none focus:border-primary"
                placeholder="Type a message…"
                value={input}
                onChange={(e) => setInput(e.target.value)}
              />
              <button type="submit" className="grid size-9 shrink-0 place-items-center rounded-full bg-primary text-primary-foreground" aria-label="Send">
                <Send className="size-4" />
              </button>
            </form>
          </motion.div>
        )}
      </AnimatePresence>

      <motion.button
        type="button"
        onClick={() => setOpen((o) => !o)}
        whileHover={{ scale: 1.06 }}
        whileTap={{ scale: 0.95 }}
        className="relative grid size-14 place-items-center rounded-full bg-primary text-primary-foreground shadow-xl"
        aria-label={open ? "Close assistant" : "Open assistant"}
        aria-expanded={open}
      >
        {!open && <span className="absolute inset-0 animate-ping rounded-full bg-primary opacity-20" />}
        <AnimatePresence mode="wait" initial={false}>
          <motion.span key={open ? "x" : "chat"} initial={{ rotate: -90, opacity: 0 }} animate={{ rotate: 0, opacity: 1 }} exit={{ rotate: 90, opacity: 0 }} transition={{ duration: 0.15 }}>
            {open ? <X className="size-6" /> : <MessageCircle className="size-6" />}
          </motion.span>
        </AnimatePresence>
      </motion.button>
    </div>
  );
}
