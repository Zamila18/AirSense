"use client";

import { useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "motion/react";
import { ArrowLeft, CalendarClock, ShieldCheck, Gift, CheckCircle2, Video, Mic, MicOff, VideoOff, PhoneOff, Stethoscope, FileHeart } from "lucide-react";
import { Card, CardTitle, PageHeader, Pill, Btn, Notice } from "@/components/kit";
import { useDemo } from "@/lib/demo-store";
import { pointsTotal } from "@/lib/plan";
import doctors from "@/data/doctors.json";
import activities from "@/data/activities.json";

function VideoPlaceholder({ name, onClose }: { name: string; onClose: () => void }) {
  const [mic, setMic] = useState(true);
  const [cam, setCam] = useState(true);
  return (
    <motion.div className="fixed inset-0 z-[2000] grid place-items-center bg-black/70 p-4" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
      <motion.div initial={{ scale: 0.95, y: 20 }} animate={{ scale: 1, y: 0 }} className="relative w-full max-w-3xl overflow-hidden rounded-3xl bg-slate-900 text-white">
        <div className="grid aspect-video place-items-center bg-linear-to-br from-slate-800 to-teal-900">
          <div className="flex flex-col items-center gap-3 text-center">
            <span className="grid size-24 place-items-center rounded-full bg-white/10"><Stethoscope className="size-10" /></span>
            <span className="text-lg font-semibold">{name}</span>
            <span className="text-sm text-white/70">Video call placeholder · no real call is made in this mockup</span>
          </div>
          <div className="absolute right-4 bottom-20 grid aspect-video w-32 place-items-center rounded-xl bg-white/10 text-xs text-white/70">{cam ? "You" : "Camera off"}</div>
        </div>
        <div className="flex justify-center gap-3 p-4">
          <button type="button" onClick={() => setMic((m) => !m)} className="grid size-12 place-items-center rounded-full bg-white/10" aria-label="Toggle microphone">{mic ? <Mic /> : <MicOff />}</button>
          <button type="button" onClick={() => setCam((c) => !c)} className="grid size-12 place-items-center rounded-full bg-white/10" aria-label="Toggle camera">{cam ? <Video /> : <VideoOff />}</button>
          <button type="button" onClick={onClose} className="grid size-12 place-items-center rounded-full bg-red-600" aria-label="End call"><PhoneOff /></button>
        </div>
      </motion.div>
    </motion.div>
  );
}

export function ConsultView({ id }: { id: string }) {
  const doctor = doctors.doctors.find((d) => d.id === id)!;
  const { state, update } = useDemo();
  const [slot, setSlot] = useState<string | null>(null);
  const [consent, setConsent] = useState(true);
  const [usePoints, setUsePoints] = useState(false);
  const [confirmed, setConfirmed] = useState(false);
  const [inCall, setInCall] = useState(false);

  const points = pointsTotal();
  const needed = activities.pointsRule.pointsPerFreeFollowUp;
  const canUsePoints = doctor.participating && points >= needed && !state.emergency;
  const fee = usePoints && canUsePoints ? 0 : doctor.fee;

  return (
    <>
      <Link href="/dashboard/doctors" className="mb-4 inline-flex items-center gap-1 text-sm font-medium text-primary"><ArrowLeft className="size-4" /> Doctors</Link>
      <PageHeader title={doctor.name} subtitle={`${doctor.specialty} · ${doctor.languages.join(", ")}`}>
        <Pill tone="outline">Demo doctor</Pill>
        {doctor.participating && <Pill tone="leaf">Participating doctor</Pill>}
      </PageHeader>

      {confirmed ? (
        <Card className="flex flex-col items-center gap-3 py-12 text-center">
          <motion.span initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: "spring", stiffness: 260, damping: 14 }}>
            <CheckCircle2 className="size-16 text-primary" />
          </motion.span>
          <div className="text-xl font-semibold">Booked: {slot}</div>
          <p className="max-w-md text-sm text-muted-foreground">
            {fee === 0 ? "Free follow-up using 100 green points." : `Fee: ৳${fee} (sample).`} {consent ? "Your air-health summary will be shared with the doctor." : "Your air-health summary will not be shared."}
          </p>
          <div className="flex flex-wrap justify-center gap-2">
            <Btn onClick={() => setInCall(true)}><Video /> Join video call</Btn>
            <Btn variant="outline" onClick={() => { setConfirmed(false); update((s) => ({ ...s, booking: null })); }}>Change booking</Btn>
          </div>
        </Card>
      ) : (
        <div className="grid gap-5 lg:grid-cols-2">
          <Card>
            <CardTitle icon={CalendarClock}>Pick a time</CardTitle>
            <div className="grid gap-2 sm:grid-cols-2">
              {doctor.slots.map((s) => (
                <button
                  key={s}
                  type="button"
                  aria-pressed={slot === s}
                  onClick={() => setSlot(s)}
                  className={`rounded-xl border-2 p-3 text-left text-sm font-medium transition-colors ${slot === s ? "border-primary bg-secondary" : "border-transparent bg-muted hover:border-primary/40"}`}
                >
                  {s}
                </button>
              ))}
            </div>
            <p className="mt-4 text-sm text-muted-foreground">{doctor.about}</p>
          </Card>

          <Card className="flex flex-col gap-4">
            <CardTitle icon={FileHeart} className="mb-0">Booking details</CardTitle>
            <label className="flex items-start gap-3 rounded-xl bg-muted p-3 text-sm">
              <input type="checkbox" className="mt-0.5 size-5 accent-[var(--primary)]" checked={consent} onChange={(e) => setConsent(e.target.checked)} />
              <span>
                <span className="flex items-center gap-1.5 font-medium"><ShieldCheck className="size-4" /> Share my air-health summary</span>
                <span className="text-muted-foreground">Danger Meter history, check-ins and plan progress. You can withdraw this any time.</span>
              </span>
            </label>
            {doctor.participating && (
              <label className={`flex items-start gap-3 rounded-xl p-3 text-sm ${canUsePoints ? "bg-leaf/10" : "bg-muted opacity-70"}`}>
                <input type="checkbox" className="mt-0.5 size-5 accent-[var(--leaf)]" disabled={!canUsePoints} checked={usePoints && canUsePoints} onChange={(e) => setUsePoints(e.target.checked)} />
                <span>
                  <span className="flex items-center gap-1.5 font-medium"><Gift className="size-4" /> Use my points ({points} / {needed})</span>
                  <span className="text-muted-foreground">
                    {state.emergency ? "Points are paused while urgent guidance is shown." : "Redeem 100 points for a free follow-up with this participating doctor."}
                  </span>
                </span>
              </label>
            )}
            <div className="flex items-center justify-between rounded-xl border p-3 text-sm">
              <span>To pay</span>
              <AnimatePresence mode="wait">
                <motion.span key={fee} initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 6 }} className="text-lg font-semibold">
                  {fee === 0 ? "Free" : `৳${fee}`}
                </motion.span>
              </AnimatePresence>
            </div>
            <Notice>{activities.partnerNote}</Notice>
            <Btn
              size="lg"
              disabled={!slot}
              onClick={() => {
                update((s) => ({ ...s, booking: { doctorId: doctor.id, slot: slot!, usedPoints: fee === 0 } }));
                setConfirmed(true);
              }}
            >
              {slot ? `Book ${slot}` : "Pick a time first"}
            </Btn>
          </Card>
        </div>
      )}
      <AnimatePresence>{inCall && <VideoPlaceholder name={doctor.name} onClose={() => setInCall(false)} />}</AnimatePresence>
    </>
  );
}
