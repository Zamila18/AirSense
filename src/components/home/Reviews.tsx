"use client";

// Homepage reviews, after bevel.health's testimonial marquee: two rows drifting in
// opposite directions. Round 1 rule: these are SAMPLE reviews by FICTIONAL people and are
// labelled as such on the section and on every card. No health outcomes are claimed.
import { Star } from "lucide-react";
import { SectionHeading, GLOW, type GlowTone } from "@/components/site";
import { useL, useNum } from "@/lib/i18n";

type Review = { name: string; role: string; text: string; tone: GlowTone; bn: { name: string; role: string; text: string } };

const ROW_A: Review[] = [
  {
    name: "Rumana K.", role: "Parent, Mirpur", tone: "teal",
    text: "I check the level before the school run. On bad days we leave a little later and the mask goes on at the gate.",
    bn: { name: "রুমানা কে.", role: "অভিভাবক, মিরপুর", text: "বাচ্চাকে স্কুলে নেওয়ার আগে মাত্রাটা দেখে নিই। খারাপ দিনে একটু দেরিতে বের হই, আর গেটেই মাস্ক পরিয়ে দিই।" },
  },
  {
    name: "Arif H.", role: "Commuter, Motijheel", tone: "orange",
    text: "Seeing “Severe for you” instead of just “AQI 140” finally made the number make sense.",
    bn: { name: "আরিফ এইচ.", role: "নিত্যযাত্রী, মতিঝিল", text: "শুধু “একিউআই ১৪০” না দেখে “আপনার জন্য মারাত্মক” দেখার পর সংখ্যাটার মানে বুঝলাম।" },
  },
  {
    name: "Dr. S. Karim", role: "Chest physician", tone: "lilac",
    text: "The checkpoint view shows which tasks were missed and why. A review takes minutes.",
    bn: { name: "ডা. এস. করিম", role: "বক্ষব্যাধি বিশেষজ্ঞ", text: "চেকপয়েন্টে দেখা যায় কোন কাজ বাদ গেছে, কেন গেছে। রিভিউ করতে কয়েক মিনিট লাগে।" },
  },
  {
    name: "Tanha R.", role: "Student, Dhanmondi", tone: "pink",
    text: "The Bangla switch means my grandmother can read it too.",
    bn: { name: "তানহা আর.", role: "শিক্ষার্থী, ধানমন্ডি", text: "বাংলায় আছে বলে আমার নানুও পড়তে পারেন।" },
  },
  {
    name: "Mahmud A.", role: "Runner, Gulshan", tone: "green",
    text: "I moved my runs to the cleaner afternoon hours it suggests.",
    bn: { name: "মাহমুদ এ.", role: "দৌড়প্রেমী, গুলশান", text: "অ্যাপের কথামতো দৌড়ানোটা বিকেলের পরিষ্কার সময়ে সরিয়ে নিয়েছি।" },
  },
];

const ROW_B: Review[] = [
  {
    name: "Nabila S.", role: "Clean-up volunteer", tone: "red",
    text: "Reports come with photos and “me too” counts, so we go where people actually are.",
    bn: { name: "নাবিলা এস.", role: "পরিচ্ছন্নতা স্বেচ্ছাসেবক", text: "রিপোর্টে ছবি থাকে, আর কতজন “আমিও দেখেছি” বলেছেন সেটাও। তাই যেখানে সত্যিই মানুষ ভুগছেন, আমরা সেখানেই যাই।" },
  },
  {
    name: "Imran C.", role: "Office worker, Uttara", tone: "blue",
    text: "The daily tasks are small enough that I actually do them.",
    bn: { name: "ইমরান সি.", role: "চাকরিজীবী, উত্তরা", text: "রোজকার কাজগুলো এত ছোট যে সত্যিই করে ফেলি।" },
  },
  {
    name: "Shirin A.", role: "Parent, Mohammadpur", tone: "teal",
    text: "Points for tasks turned the plan into a game for my son.",
    bn: { name: "শিরিন এ.", role: "অভিভাবক, মোহাম্মদপুর", text: "কাজ করলে পয়েন্ট পায় বলে ছেলের কাছে প্ল্যানটা খেলার মতো হয়ে গেছে।" },
  },
  {
    name: "Fahim R.", role: "Delivery rider, Farmgate", tone: "orange",
    text: "One look in the morning tells me if today is an N95 day.",
    bn: { name: "ফাহিম আর.", role: "ডেলিভারি রাইডার, ফার্মগেট", text: "সকালে একবার দেখলেই বুঝি আজ N95 লাগবে কি না।" },
  },
  {
    name: "Lamia T.", role: "Teacher, Mohammadpur", tone: "lilac",
    text: "We used the forecast to pick a cleaner week for sports day.",
    bn: { name: "লামিয়া টি.", role: "শিক্ষক, মোহাম্মদপুর", text: "পূর্বাভাস দেখে স্কুলের খেলাধুলার দিনটা পরিষ্কার বাতাসের সপ্তাহে রেখেছি।" },
  },
];

function ReviewCard({ r }: { r: Review }) {
  const l = useL();
  const n = useNum();
  // Avatar initials stay in Latin letters in both languages (a decorative mark, hidden from screen readers)
  const initials = r.name.replace("Dr. ", "").split(" ").map((p) => p[0]).join("");
  return (
    <li className="flex w-[min(24rem,80vw)] shrink-0 flex-col gap-5 rounded-[2rem] bg-card p-8 shadow-card">
      <div className="flex items-center gap-0.5 text-[#f5a524]" aria-label={l("5 out of 5", `${n(5)}-এ ${n(5)}`)}>
        {Array.from({ length: 5 }, (_, i) => <Star key={i} className="size-4 fill-current" aria-hidden />)}
      </div>
      <p className="text-lg leading-snug tracking-tight">{l(r.text, r.bn.text)}</p>
      <div className="mt-auto flex items-center gap-3">
        <span
          className="grid size-10 place-items-center rounded-full text-sm font-semibold"
          style={{ backgroundColor: `rgb(${GLOW[r.tone]} / 0.25)` }}
          aria-hidden
        >
          {initials}
        </span>
        <span className="min-w-0 flex-1">
          <span className="block font-semibold">{l(r.name, r.bn.name)}</span>
          <span className="block text-sm text-muted-foreground">{l(r.role, r.bn.role)}</span>
        </span>
        <span className="rounded-full bg-muted px-2.5 py-1 text-xs font-medium text-muted-foreground">{l("Fictional", "কাল্পনিক")}</span>
      </div>
    </li>
  );
}

function Row({ reviews, reverse, hidden }: { reviews: Review[]; reverse?: boolean; hidden?: boolean }) {
  return (
    <div className="marquee py-2">
      <div className="marquee-track" style={{ animationDuration: "70s", animationDirection: reverse ? "reverse" : undefined }}>
        {[false, true].map((copy) => (
          <ul key={String(copy)} className="flex shrink-0 gap-4 pr-4" aria-hidden={hidden || copy || undefined}>
            {reviews.map((r) => <ReviewCard key={r.name} r={r} />)}
          </ul>
        ))}
      </div>
    </div>
  );
}

export function Reviews() {
  const l = useL();
  return (
    <section aria-label={l("Sample reviews", "নমুনা রিভিউ")} className="section-pad-flush">
      <div className="container-wide">
        <SectionHeading
          center
          eyebrow={l("Sample reviews · fictional people", "নমুনা রিভিউ · কাল্পনিক মানুষ")}
          title={l("Made for life in Dhaka", "ঢাকার রোজকার জীবনের জন্য")}
          sub={l(
            "Round 1 mock-up: these reviews show the kind of feedback we design for. The people are not real.",
            "রাউন্ড ১-এর নমুনা: এই রিভিউগুলো দেখায় আমরা কেমন অভিজ্ঞতা দিতে চাই। মানুষগুলো বাস্তব নন।",
          )}
        />
      </div>
      {/* -mb-2 takes back the rows' shadow room, so the gap below matches every other section */}
      <div className="-mb-2 flex flex-col gap-3">
        <Row reviews={ROW_A} />
        <Row reviews={ROW_B} reverse />
      </div>
    </section>
  );
}
