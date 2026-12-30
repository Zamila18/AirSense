"use client";

// Urgent help, in the reader's language. Every action is a real one: it opens the phone's dialler,
// messages or map app. Nothing here says a message was sent, because the app sends none.
import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion, useReducedMotion } from "motion/react";
import { Siren, Phone, Hospital, MessageSquareText, PauseCircle, UserPlus } from "lucide-react";
import { Btn, btnClass } from "@/components/kit";
import { LanguageToggle } from "@/components/toggles";
import { useDemo } from "@/lib/demo-store";
import { useL } from "@/lib/i18n";
import { EMERGENCY_NUMBER, HOSPITALS_NEAR_ME, callLink, dialable, textLink } from "@/lib/emergency";
import { CheckInBody } from "@/components/health";
import { isUrgentCheckIn, markSafe } from "@/lib/checkIn";
import { cn } from "@/lib/utils";

const CARD = "rounded-2xl bg-card p-5 shadow-soft";
const INPUT = "h-14 w-full rounded-2xl border border-border bg-background px-4 text-base focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring";

export default function EmergencyPage() {
  const { state, update, loaded } = useDemo();
  const l = useL();
  const reduce = useReducedMotion();
  const signedIn = usePathname().startsWith("/dashboard");

  // Opening this screen pauses tasks and points.
  useEffect(() => {
    if (loaded) update((s) => (s.emergency ? s : { ...s, emergency: true }));
  }, [loaded, update]);

  return (
    <div className="mx-auto flex max-w-2xl flex-col gap-5 px-4 py-8 text-base sm:px-0">
      {/* The dashboard header hides the switch on phones, and this screen must be readable at once */}
      <LanguageToggle className="self-end sm:hidden" />

      <section className="flex flex-col gap-5 rounded-3xl bg-red-700 p-6 text-white shadow-soft sm:p-8">
        <h1 className="flex items-center gap-3 text-2xl font-bold">
          <motion.span aria-hidden animate={reduce ? undefined : { scale: [1, 1.15, 1] }} transition={{ repeat: Infinity, duration: 1.4 }}>
            <Siren className="size-8" />
          </motion.span>
          {l("Urgent help", "জরুরি সাহায্য")}
        </h1>
        <p className="text-lg leading-relaxed font-medium">
          {l(
            "This may be an emergency. Call 999 or go to the nearest hospital now. Follow the red step in your action plan. This app cannot treat emergencies.",
            "এটা জরুরি অবস্থা হতে পারে। এখনই ৯৯৯-এ কল করুন বা কাছের হাসপাতালে যান। অ্যাকশন প্ল্যানের লাল ধাপ মেনে চলুন। এই অ্যাপ জরুরি চিকিৎসা দিতে পারে না।",
          )}
        </p>
        <a href={callLink(EMERGENCY_NUMBER)} className="flex min-h-16 items-center justify-center gap-3 rounded-2xl bg-white text-xl font-bold text-red-700 focus-visible:outline-3 focus-visible:outline-offset-3 focus-visible:outline-white">
          <Phone className="size-6" aria-hidden /> {l("Call 999", "৯৯৯-এ কল করুন")}
        </a>
      </section>

      {/* The website's own emergency page has no signed-in person, so no contact to show */}
      {signedIn && loaded && <ContactCard />}

      <section className={CARD}>
        <h2 className="mb-3 flex items-center gap-2 text-lg font-semibold"><Hospital className="size-5 text-red-600" aria-hidden /> {l("Nearest hospital", "কাছের হাসপাতাল")}</h2>
        <a href={HOSPITALS_NEAR_ME} target="_blank" rel="noreferrer" className={cn(btnClass("outline", "lg"), "w-full")}>
          {l("Show hospitals near me on the map", "ম্যাপে কাছের হাসপাতাল দেখুন")}
        </a>
      </section>

      <section className={cn(CARD, "flex flex-col gap-3")}>
        {state.emergency && (
          <>
            <p className="flex items-start gap-2 text-muted-foreground">
              <PauseCircle className="mt-1 size-4 shrink-0" aria-hidden />
              {l("Tasks and points are paused while urgent help is on.", "জরুরি সাহায্য চালু থাকলে কাজ আর পয়েন্ট বন্ধ থাকে।")}
            </p>
            <Btn variant="outline" size="lg" onClick={() => update(markSafe)}>{l("I'm safe now", "আমি এখন নিরাপদ")}</Btn>
          </>
        )}
        {/* Safe again: ask how breathing is now. The saved answer and its level stay until they answer. */}
        {signedIn && !state.emergency && state.askAgain && <CheckInBody diaryLink={false} />}
        {signedIn && state.emergency && isUrgentCheckIn(state.health, state.todayCheckIn) && (
          <Link href="/dashboard/diary" className="inline-flex min-h-11 items-center self-center px-2 font-medium text-primary">{l("Change my check-in", "আমার চেক-ইন বদলান")}</Link>
        )}
        <Link href={signedIn ? "/dashboard" : "/"} className="inline-flex min-h-11 items-center self-center px-2 font-medium text-primary">
          {l("Back to Home", "হোমে ফিরুন")}
        </Link>
      </section>
    </div>
  );
}

/** The person's emergency contact: a real call and a ready-written text, or a short form if there isn't one. */
function ContactCard() {
  const { state, update } = useDemo();
  const l = useL();
  const saved = state.health.emergencyContact;
  const number = dialable(saved?.phone);
  const [name, setName] = useState(saved?.name ?? "");
  const [phone, setPhone] = useState(saved?.phone ?? "");
  const [tried, setTried] = useState(false);

  if (number) {
    const who = saved?.name.trim() || l("your contact", "আপনার আপনজন");
    const message = l("I am having great difficulty breathing. Please come now.", "আমার শ্বাস নিতে খুব কষ্ট হচ্ছে। দয়া করে এখনই আসুন।");
    return (
      <section className={CARD}>
        <h2 className="text-lg font-semibold">{l(`Tell ${who}`, `${who}: খবর দিন`)}</h2>
        <p className="mb-3 text-muted-foreground">{l("Your emergency contact", "আপনার জরুরি যোগাযোগ")}</p>
        <p className="mb-3 rounded-2xl bg-muted p-4">{message}</p>
        <div className="flex flex-col gap-2.5">
          <a href={callLink(number)} className={btnClass("primary", "lg")}><Phone aria-hidden /> {l("Call", "কল করুন")}</a>
          <a href={textLink(number, message)} className={btnClass("outline", "lg")}><MessageSquareText aria-hidden /> {l("Open this text message", "এই মেসেজ খুলুন")}</a>
        </div>
        <p className="mt-3 text-muted-foreground">{l("No message goes until you press send.", "আপনি না পাঠানো পর্যন্ত কোনো মেসেজ যাবে না।")}</p>
      </section>
    );
  }

  const save = (e: React.FormEvent) => {
    e.preventDefault();
    setTried(true);
    if (dialable(phone)) update((s) => ({ ...s, health: { ...s.health, emergencyContact: { name: name.trim(), phone: phone.trim() } } }));
  };
  const bad = tried && !dialable(phone);
  return (
    <form onSubmit={save} noValidate className={cn(CARD, "flex flex-col gap-3")}>
      <h2 className="flex items-center gap-2 text-lg font-semibold"><UserPlus className="size-5" aria-hidden /> {l("Add someone to call", "কাকে কল করবেন, যোগ করুন")}</h2>
      <input value={name} onChange={(e) => setName(e.target.value)} placeholder={l("Name", "নাম")} aria-label={l("Name", "নাম")} maxLength={60} autoComplete="off" className={INPUT} />
      <input value={phone} onChange={(e) => setPhone(e.target.value)} placeholder={l("Phone number", "ফোন নম্বর")} aria-label={l("Phone number", "ফোন নম্বর")} aria-invalid={bad} aria-describedby={bad ? "contact-error" : undefined} inputMode="tel" maxLength={20} autoComplete="off" className={INPUT} />
      {bad && <p id="contact-error" role="alert" className="font-medium text-red-700">{l("Enter a phone number, such as 01712 345678.", "একটা ফোন নম্বর দিন, যেমন ০১৭১২ ৩৪৫৬৭৮।")}</p>}
      <Btn type="submit" size="lg">{l("Save", "সেভ করুন")}</Btn>
    </form>
  );
}
