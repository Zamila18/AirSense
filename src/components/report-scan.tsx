"use client";

// Scan a check-up report (owner, 4 Dec 2026: "ask for the image OCR … our system will scan and auto
// fill up the parameter scores"). Round 1 is simulated: no image is read and there is no OCR or AI
// code. Any photo "finds" the values in data/report-scan-sample.json; the person checks and fixes
// each one, and the report is saved as confirmed but not doctor-approved, so it changes nothing on
// the meter until a doctor approves it ("Discuss with your doctor"). The photo itself isn't kept.
import { useEffect, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { Camera, Check, FileText, RotateCcw, ScanLine, Trash2 } from "lucide-react";
import { Card, CardTitle, Dialog, btnClass } from "@/components/kit";
import { usePhotoInput } from "@/components/event-host";
import { useToast } from "@/components/dash";
import { useI18n, useL, useNum } from "@/lib/i18n";
import { useDemo } from "@/lib/demo-store";
import type { MedicalReport } from "@/lib/profile";
import { cn } from "@/lib/utils";
import rules from "@/data/risk-rules.json";
import sample from "@/data/report-scan-sample.json";

type Values = MedicalReport["values"];
type NumKey = "fev1PctPredicted" | "fev1Fvc" | "fenoPpb" | "spo2";
type Flag = "low" | "high" | null;
const LIMITS = rules.healthFactor.findings;

/** The numbers a breathing or blood test report can give, with the range a typed value must fall in */
const NUMBERS: { key: NumKey; en: string; bn: string; unit?: string; min: number; max: number; flag: (v: number) => Flag }[] = [
  { key: "fev1PctPredicted", en: "FEV₁, % of predicted", bn: "FEV₁, প্রত্যাশিতের %", unit: "%", min: 10, max: 150, flag: (v) => (v < LIMITS.fev1BelowPct ? "low" : null) },
  { key: "fev1Fvc", en: "FEV₁/FVC ratio", bn: "FEV₁/FVC অনুপাত", min: 0.2, max: 1, flag: (v) => (v < LIMITS.ratioBelow ? "low" : null) },
  { key: "fenoPpb", en: "FeNO", bn: "FeNO", unit: "ppb", min: 0, max: 300, flag: (v) => (v > LIMITS.fenoHighAdult ? "high" : null) },
  { key: "spo2", en: "Oxygen (SpO₂)", bn: "অক্সিজেন (SpO₂)", unit: "%", min: 70, max: 100, flag: (v) => (v <= LIMITS.spo2AtMost ? "low" : null) },
];
const EOS = { en: "Blood eosinophils", bn: "রক্তে ইওসিনোফিল" };

const MONTHS = {
  en: ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"],
  bn: ["জানুয়ারি", "ফেব্রুয়ারি", "মার্চ", "এপ্রিল", "মে", "জুন", "জুলাই", "আগস্ট", "সেপ্টেম্বর", "অক্টোবর", "নভেম্বর", "ডিসেম্বর"],
};

/** A drawn report page for "Try a sample report", so the scan can be shown without a real one */
const SAMPLE_PAGE = `data:image/svg+xml;utf8,${encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' width='600' height='760' viewBox='0 0 600 760'>
<rect width='600' height='760' fill='#fff'/>
<rect x='0' y='0' width='600' height='96' fill='#eef1f3'/>
<text x='40' y='52' font-family='Arial, sans-serif' font-size='24' font-weight='700' fill='#1f2025'>LUNG FUNCTION &amp; BLOOD TEST</text>
<text x='40' y='78' font-family='Arial, sans-serif' font-size='14' fill='#6b6d71'>Laboratory report</text>
<text x='40' y='140' font-family='Arial, sans-serif' font-size='15' fill='#6b6d71'>Patient</text>
<rect x='130' y='128' width='200' height='14' rx='3' fill='#e3e6e8'/>
<text x='40' y='172' font-family='Arial, sans-serif' font-size='15' fill='#6b6d71'>Test date</text>
<text x='130' y='172' font-family='Arial, sans-serif' font-size='15' fill='#1f2025'>18 Nov 2026</text>
<line x1='40' y1='204' x2='560' y2='204' stroke='#d5d9dc' stroke-width='2'/>
<text x='40' y='236' font-family='Arial, sans-serif' font-size='13' font-weight='700' fill='#6b6d71'>TEST</text>
<text x='330' y='236' font-family='Arial, sans-serif' font-size='13' font-weight='700' fill='#6b6d71'>RESULT</text>
<text x='450' y='236' font-family='Arial, sans-serif' font-size='13' font-weight='700' fill='#6b6d71'>FLAG</text>
<g font-family='Arial, sans-serif' font-size='17' fill='#1f2025'>
<text x='40' y='282'>FEV1 (% predicted)</text><text x='330' y='282'>58 %</text><text x='450' y='282'>L</text>
<text x='40' y='330'>FEV1/FVC</text><text x='330' y='330'>0.68</text><text x='450' y='330'>L</text>
<text x='40' y='378'>FeNO</text><text x='330' y='378'>42 ppb</text>
<text x='40' y='426'>Eosinophils</text><text x='330' y='426'>0.62 x10⁹/L</text><text x='450' y='426'>H</text>
<text x='40' y='474'>SpO2 (rest)</text><text x='330' y='474'>96 %</text>
</g>
<g stroke='#eef1f3' stroke-width='2'><line x1='40' y1='300' x2='560' y2='300'/><line x1='40' y1='348' x2='560' y2='348'/><line x1='40' y1='396' x2='560' y2='396'/><line x1='40' y1='444' x2='560' y2='444'/></g>
<rect x='40' y='560' width='300' height='12' rx='3' fill='#eef1f3'/>
<rect x='40' y='586' width='240' height='12' rx='3' fill='#eef1f3'/>
<line x1='380' y1='680' x2='560' y2='680' stroke='#1f2025' stroke-width='1.5'/>
<text x='380' y='704' font-family='Arial, sans-serif' font-size='13' fill='#6b6d71'>Signature</text>
</svg>`)}`;

export function useReportWords() {
  const l = useL();
  const n = useNum();
  const { lang } = useI18n();
  const date = (iso: string) => {
    const [y, m, d] = iso.split("-").map(Number);
    return lang === "bn" ? `${n(d)} ${MONTHS.bn[m - 1]} ${n(y)}` : `${d} ${MONTHS.en[m - 1]} ${y}`;
  };
  const flag = (f: Flag) => (f === "low" ? l("Low", "কম") : f === "high" ? l("High", "বেশি") : null);
  /** Each value on a report, in the reader's language, with its flag */
  const rows = (v: Values) => [
    ...NUMBERS.filter((x) => typeof v[x.key] === "number").map((x) => {
      const value = v[x.key] as number;
      return { label: l(x.en, x.bn), value: `${n(value)}${x.unit ? ` ${x.unit}` : ""}`, flag: x.flag(value) };
    }),
    ...(typeof v.eosinophilsAboveRange === "boolean"
      ? [{ label: l(EOS.en, EOS.bn), value: v.eosinophilsAboveRange ? l("Above range", "সীমার বেশি") : l("In range", "সীমার মধ্যে"), flag: (v.eosinophilsAboveRange ? "high" : null) as Flag }]
      : []),
  ];
  return { l, n, date, flag, rows };
}

function FlagChip({ flag, children }: { flag: Flag; children: React.ReactNode }) {
  if (!flag) return null;
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-muted px-2 py-0.5 text-[11px] font-medium">
      <span aria-hidden className="size-1.5 rounded-full bg-amber-500" />
      {children}
    </span>
  );
}

const parse = (text: string) => {
  const ascii = text.trim().replace(/[০-৯]/g, (d) => String(d.charCodeAt(0) - 0x09e6));
  return /^\d+(\.\d+)?$/.test(ascii) ? Number(ascii) : null;
};

type Stage = { at: "pick" } | { at: "scan"; photo: string } | { at: "review"; photo: string };

/** Photo → scanning → check the values → save. Used in the sign-up popup and on the Profile page. */
export function ReportScanner({ onSave, className }: { onSave: (report: MedicalReport) => void; className?: string }) {
  const { l, n, flag } = useReportWords();
  const reduce = !!useReducedMotion();
  const [stage, setStage] = useState<Stage>({ at: "pick" });
  const [found, setFound] = useState(0);
  const [date, setDate] = useState(sample.date);
  const [nums, setNums] = useState<Record<NumKey, string>>(() => {
    const v = sample.values as Values;
    return Object.fromEntries(NUMBERS.map((x) => [x.key, typeof v[x.key] === "number" ? String(v[x.key]) : ""])) as Record<NumKey, string>;
  });
  const [eos, setEos] = useState<boolean | null>((sample.values as Values).eosinophilsAboveRange ?? null);
  const photo = usePhotoInput((url) => start(url), "post");

  const items = [l("Test date", "পরীক্ষার তারিখ"), ...NUMBERS.filter((x) => nums[x.key] !== "").map((x) => l(x.en, x.bn)), l(EOS.en, EOS.bn)];

  function start(url: string) {
    setFound(0);
    setStage({ at: "scan", photo: url });
  }

  // The scan "finds" one value at a time, then shows them to check
  useEffect(() => {
    if (stage.at !== "scan") return;
    if (found >= items.length) {
      const done = window.setTimeout(() => setStage({ at: "review", photo: stage.photo }), reduce ? 50 : 500);
      return () => window.clearTimeout(done);
    }
    const next = window.setTimeout(() => setFound((f) => f + 1), reduce ? 40 : found === 0 ? 700 : 380);
    return () => window.clearTimeout(next);
  }, [stage, found, items.length, reduce]);

  const checked = NUMBERS.map((x) => {
    const raw = nums[x.key];
    const v = raw === "" ? null : parse(raw);
    const bad = raw !== "" && (v == null || v < x.min || v > x.max);
    return { ...x, raw, v, bad };
  });
  const canSave = !!date && !checked.some((c) => c.bad);

  const save = () => {
    const values: Values = {};
    for (const c of checked) if (c.v != null && !c.bad) values[c.key] = c.v;
    if (eos != null) values.eosinophilsAboveRange = eos;
    onSave({ id: `r-${Date.now().toString(36)}`, date, confirmed: true, doctorApproved: false, values });
  };

  return (
    <div className={cn("flex flex-col", className)}>
      {photo.input}
      <AnimatePresence mode="wait" initial={false}>
        {stage.at === "pick" && (
          <motion.div key="pick" initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} className="flex flex-col items-center gap-4 rounded-[1.5rem] border-2 border-dashed border-foreground/15 px-5 py-8 text-center">
            <span className="grid size-14 place-items-center rounded-full bg-muted"><ScanLine className="size-6" aria-hidden /></span>
            <div>
              <p className="font-semibold">{l("Take a photo of your report", "রিপোর্টের একটি ছবি তুলুন")}</p>
              <p className="mt-1 text-sm text-muted-foreground">{l("Lay it flat in good light. We read the values for you to check.", "ভালো আলোয় সমান করে রাখুন। আমরা মানগুলো পড়ে দেব, আপনি মিলিয়ে নেবেন।")}</p>
            </div>
            <div className="flex w-full max-w-xs flex-col gap-2">
              <button type="button" onClick={photo.open} className="btn-ink glaze h-12 w-full">
                <Camera className="size-4" /> {l("Take or upload a photo", "ছবি তুলুন বা দিন")}
              </button>
              <button type="button" onClick={() => start(SAMPLE_PAGE)} className={cn(btnClass("outline", "md"), "w-full")}>
                <FileText /> {l("Try a sample report", "একটি নমুনা রিপোর্ট দিয়ে দেখুন")}
              </button>
            </div>
          </motion.div>
        )}

        {stage.at === "scan" && (
          <motion.div key="scan" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="grid gap-5 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] sm:items-center">
            <div className="relative mx-auto h-64 w-full max-w-56 overflow-hidden rounded-2xl bg-muted ring-1 ring-foreground/10">
              {/* eslint-disable-next-line @next/next/no-img-element -- a local photo or the drawn sample page */}
              <img src={stage.photo} alt={l("Your report", "আপনার রিপোর্ট")} className="size-full object-contain" />
              {!reduce && (
                <motion.span
                  aria-hidden
                  className="absolute inset-x-0 h-12 bg-linear-to-b from-transparent via-foreground/15 to-transparent"
                  initial={{ top: "-15%" }}
                  animate={{ top: ["-15%", "100%"] }}
                  transition={{ duration: 1.4, repeat: Infinity, ease: "easeInOut" }}
                >
                  <span className="absolute inset-x-0 top-1/2 h-0.5 bg-foreground" />
                </motion.span>
              )}
            </div>
            <div aria-live="polite">
              <p className="font-semibold">{l("Reading your report…", "আপনার রিপোর্ট পড়া হচ্ছে…")}</p>
              <ul className="mt-3 flex flex-col gap-2 text-sm">
                {items.map((item, i) => (
                  <li key={item} className={cn("flex items-center gap-2 transition-opacity", i < found ? "opacity-100" : "opacity-35")}>
                    <span className={cn("grid size-5 place-items-center rounded-full", i < found ? "bg-foreground text-background" : "bg-muted")}>
                      {i < found && <Check className="size-3" strokeWidth={3} aria-hidden />}
                    </span>
                    {item}
                  </li>
                ))}
              </ul>
            </div>
          </motion.div>
        )}

        {stage.at === "review" && (
          <motion.div key="review" initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="flex flex-col gap-4">
            <div className="flex items-center gap-3">
              {/* eslint-disable-next-line @next/next/no-img-element -- a local photo or the drawn sample page */}
              <img src={stage.photo} alt="" className="h-16 w-12 shrink-0 rounded-lg bg-muted object-cover ring-1 ring-foreground/10" />
              <p className="text-sm">
                <span className="block font-semibold">{l(`We found ${items.length} values`, `${n(items.length)}টি মান পাওয়া গেছে`)}</span>
                <span className="text-muted-foreground">{l("Check each one against your report and fix anything we read wrong.", "রিপোর্টের সাথে প্রতিটি মিলিয়ে নিন, ভুল থাকলে ঠিক করুন।")}</span>
              </p>
            </div>
            <div className="divide-y divide-foreground/8 rounded-2xl ring-1 ring-foreground/10">
              <label className="flex items-center justify-between gap-3 px-4 py-2.5 text-sm">
                <span>{l("Test date", "পরীক্ষার তারিখ")}</span>
                <input type="date" value={date} max={new Date().toISOString().slice(0, 10)} onChange={(e) => setDate(e.target.value)} className="h-9 rounded-xl border bg-card px-2.5 text-sm tabular-nums outline-none focus:border-foreground" />
              </label>
              {checked.map((c) => (
                <label key={c.key} className="flex items-center justify-between gap-3 px-4 py-2.5 text-sm">
                  <span className="flex min-w-0 flex-wrap items-center gap-2">
                    {l(c.en, c.bn)}
                    {c.v != null && !c.bad && <FlagChip flag={c.flag(c.v)}>{flag(c.flag(c.v))}</FlagChip>}
                    {c.bad && <span className="text-xs text-amber-800">{l("Check this number", "সংখ্যাটি দেখুন")}</span>}
                  </span>
                  <span className="flex shrink-0 items-center gap-1.5">
                    <input
                      value={c.raw}
                      inputMode="decimal"
                      onChange={(e) => setNums((x) => ({ ...x, [c.key]: e.target.value }))}
                      aria-invalid={c.bad}
                      placeholder="–"
                      className={cn("h-9 w-20 rounded-xl border bg-card px-2.5 text-right text-sm font-semibold tabular-nums outline-none focus:border-foreground", c.bad && "border-amber-500")}
                    />
                    <span className="w-7 text-xs text-muted-foreground">{c.unit ?? ""}</span>
                  </span>
                </label>
              ))}
              <div className="flex items-center justify-between gap-3 px-4 py-2.5 text-sm">
                <span className="flex items-center gap-2">{l(EOS.en, EOS.bn)} {eos && <FlagChip flag="high">{flag("high")}</FlagChip>}</span>
                <span className="flex gap-1.5">
                  {([true, false] as const).map((v) => (
                    <button key={String(v)} type="button" aria-pressed={eos === v} onClick={() => setEos(v)} className={cn("h-9 rounded-full px-3 text-xs font-medium", eos === v ? "bg-card ring-2 ring-foreground" : "bg-muted hover:bg-foreground/[0.07]")}>
                      {v ? l("Above range", "সীমার বেশি") : l("In range", "সীমার মধ্যে")}
                    </button>
                  ))}
                </span>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button type="button" onClick={save} disabled={!canSave} className="btn-ink h-11 px-5 text-sm disabled:pointer-events-none disabled:opacity-35">
                <Check className="size-4" /> {l("Save report", "রিপোর্ট সংরক্ষণ করুন")}
              </button>
              <button type="button" onClick={() => setStage({ at: "pick" })} className={btnClass("ghost", "sm")}>
                <RotateCcw /> {l("Scan another photo", "আরেকটি ছবি স্ক্যান করুন")}
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

/** Profile › Medical reports: the saved reports, their status, and "Scan a report" in a popup */
export function MedicalReportsCard({ className }: { className?: string }) {
  const { state, update } = useDemo();
  const toast = useToast();
  const { l, date, flag, rows } = useReportWords();
  const [open, setOpen] = useState(false);
  const reports = Array.isArray(state.health.reports) ? [...state.health.reports].sort((a, b) => b.date.localeCompare(a.date)) : [];

  const save = (r: MedicalReport) => {
    update((s) => ({ ...s, health: { ...s.health, reports: [...(Array.isArray(s.health.reports) ? s.health.reports : []), r] } }));
    setOpen(false);
    toast(l("Report saved", "রিপোর্ট সংরক্ষিত"), l("Discuss it with your doctor at your next visit.", "পরের দেখায় ডাক্তারের সাথে আলোচনা করুন।"));
  };
  const remove = (id: string) =>
    update((s) => {
      const list = (Array.isArray(s.health.reports) ? s.health.reports : []).filter((x) => x.id !== id);
      return { ...s, health: { ...s.health, reports: list.length ? list : null } };
    });

  return (
    <Card className={className}>
      <CardTitle
        icon={FileText}
        action={
          <button type="button" onClick={() => setOpen(true)} className={btnClass("outline", "sm")}>
            <ScanLine /> {l("Scan a report", "রিপোর্ট স্ক্যান করুন")}
          </button>
        }
      >
        {l("Medical reports", "মেডিকেল রিপোর্ট")}
      </CardTitle>
      {reports.length === 0 ? (
        <p className="text-sm text-muted-foreground">
          {state.health.reports === "none"
            ? l("You said you have no reports from the last 12 months. Got one since? Scan it.", "আপনি বলেছেন গত ১২ মাসের কোনো রিপোর্ট নেই। নতুন পেয়েছেন? স্ক্যান করুন।")
            : l("Scan a breathing or blood test report and we fill in the values for you to check.", "শ্বাস বা রক্ত পরীক্ষার রিপোর্ট স্ক্যান করুন, মানগুলো আমরা বসিয়ে দেব, আপনি মিলিয়ে নেবেন।")}
        </p>
      ) : (
        <ul className="flex flex-col gap-3">
          {reports.map((r) => (
            <li key={r.id} className="rounded-2xl ring-1 ring-foreground/10">
              <div className="flex flex-wrap items-center gap-2 px-4 pt-3.5">
                <span className="font-medium">{date(r.date)}</span>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-muted px-2.5 py-1 text-xs font-medium">
                  {r.doctorApproved ? <Check className="size-3.5" aria-hidden /> : <span aria-hidden className="size-1.5 rounded-full bg-amber-500" />}
                  {r.doctorApproved ? l("Approved by your doctor", "ডাক্তার অনুমোদন দিয়েছেন") : l("Discuss with your doctor", "ডাক্তারের সাথে আলোচনা করুন")}
                </span>
                <button type="button" onClick={() => remove(r.id)} aria-label={l("Remove report", "রিপোর্ট সরান")} className="ml-auto grid size-8 place-items-center rounded-full text-muted-foreground hover:bg-muted hover:text-foreground">
                  <Trash2 className="size-4" />
                </button>
              </div>
              <dl className="grid gap-x-6 px-4 pt-1 pb-3 text-sm sm:grid-cols-2">
                {rows(r.values).map((row) => (
                  <div key={row.label} className="flex items-baseline justify-between gap-3 border-b border-foreground/6 py-2 last:border-0 sm:[&:nth-last-child(2)]:border-0">
                    <dt className="text-muted-foreground">{row.label}</dt>
                    <dd className="flex items-center gap-2 font-medium tabular-nums">
                      {row.value}
                      <FlagChip flag={row.flag}>{flag(row.flag)}</FlagChip>
                    </dd>
                  </div>
                ))}
              </dl>
            </li>
          ))}
        </ul>
      )}
      <Dialog open={open} onClose={() => setOpen(false)} title={l("Scan a check-up report", "চেক-আপ রিপোর্ট স্ক্যান করুন")} sub={l("Breathing or blood test results from the last 12 months.", "গত ১২ মাসের শ্বাস বা রক্ত পরীক্ষার ফল।")} className="sm:max-w-xl" closeLabel={l("Close", "বন্ধ করুন")}>
        <ReportScanner onSave={save} />
      </Dialog>
    </Card>
  );
}
