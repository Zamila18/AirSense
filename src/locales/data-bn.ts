// Bangla for the sample data's own words: places, report types, plan tasks, times and forecast
// notes. Written the way people in Dhaka say them (owner, 3 Dec 2026: natural, everyday Bangla,
// not word for word). Used through useTx() in lib/i18n; a string missing here shows in English
// with Bangla digits, so nothing breaks while copy is being added.
import places from "@/data/bd-locations.json";

/** Every district and city area in Bangladesh (data/bd-locations.json); the entries below can override. */
const PLACE_BN = Object.fromEntries([...places.districts, ...places.areas].map((p) => [p.en, p.bn]));

export const DATA_BN: Record<string, string> = {
  ...PLACE_BN,
  // Areas and places
  Mohammadpur: "মোহাম্মদপুর",
  Baridhara: "বারিধারা",
  Mirpur: "মিরপুর",
  Dhanmondi: "ধানমন্ডি",
  Uttara: "উত্তরা",
  Gulshan: "গুলশান",
  Motijheel: "মতিঝিল",
  Shyamoli: "শ্যামলী",
  Farmgate: "ফার্মগেট",
  Dhaka: "ঢাকা",
  "US Embassy Dhaka": "মার্কিন দূতাবাস, ঢাকা",
  "Mirpur 10 roundabout": "মিরপুর ১০ গোলচত্বর",
  "Motijheel commercial area": "মতিঝিল বাণিজ্যিক এলাকা",
  "Farmgate junction": "ফার্মগেট মোড়",
  "Krishi Market back road, Mohammadpur": "কৃষি মার্কেটের পেছনের রাস্তা, মোহাম্মদপুর",
  "Krishi Market back road": "কৃষি মার্কেটের পেছনের রাস্তা",
  "Ring Road, Mohammadpur": "রিং রোড, মোহাম্মদপুর",
  "Ring Road": "রিং রোড",
  "Uttara Sector 10 lake side": "উত্তরা ১০ নম্বর সেক্টর, লেকের পাড়",

  // Citizen reports
  "Waste burning": "ময়লা পোড়ানো",
  "Construction dust": "নির্মাণকাজের ধুলা",
  "Vehicle smoke": "গাড়ির কালো ধোঁয়া",
  Forwarded: "পাঠানো হয়েছে",
  Resolved: "সমাধান হয়েছে",
  "Under review": "যাচাই চলছে",
  Submitted: "জমা হয়েছে",
  Checked: "যাচাই হয়েছে",
  "Forwarded to the right team": "সংশ্লিষ্ট টিমের কাছে গেছে",
  "Action taken": "ব্যবস্থা নেওয়া হয়েছে",
  High: "বেশি",
  Medium: "মাঝারি",
  Low: "কম",

  // The breathing plan
  "Level 2 · Building": "লেভেল ২ · অভ্যাস গড়ছেন",
  "Morning breathing check-in": "সকালের শ্বাস-প্রশ্বাস চেক-ইন",
  "Morning peak-flow reading": "সকালের পিক-ফ্লো মাপা",
  "Check your Danger Meter before leaving": "বের হওয়ার আগে ঝুঁকি মিটার দেখে নিন",
  "Plan a lower-traffic route to campus": "কম যানজটের রাস্তা ধরে ক্যাম্পাসে যান",
  "Breathing practice shown by Dr. Farhana (10 min)": "ডা. ফারহানার দেখানো শ্বাসের ব্যায়াম (১০ মিনিট)",
  "Evening peak-flow reading": "সন্ধ্যার পিক-ফ্লো মাপা",
  "Evening breathing note": "রাতের শ্বাসের নোট",

  // Reminders
  "Air quality near campus is poor this morning (AQI 165). Before leaving for class, check that your prescribed inhaler is in your bag.":
    "আজ সকালে ক্যাম্পাসের আশেপাশে বাতাস খারাপ (একিউআই ১৬৫)। ক্লাসে বের হওয়ার আগে দেখে নিন, ডাক্তারের দেওয়া ইনহেলারটা ব্যাগে আছে কিনা।",

  // Days
  Today: "আজ",
  Tomorrow: "আগামীকাল",
  Saturday: "শনিবার",
  Sunday: "রবিবার",
  Monday: "সোমবার",
  Tuesday: "মঙ্গলবার",
  Wednesday: "বুধবার",
  Thursday: "বৃহস্পতিবার",
  Friday: "শুক্রবার",

  // Times
  "7:30 AM": "সকাল ৭:৩০",
  "7:45 AM": "সকাল ৭:৪৫",
  "8:30 AM": "সকাল ৮:৩০",
  "6:00 PM": "সন্ধ্যা ৬:০০",
  "8:45 PM": "রাত ৮:৪৫",
  "9:30 PM": "রাত ৯:৩০",
  "Arrange a sapling delivery from home": "বাসা থেকে চারা ডেলিভারির ব্যবস্থা করুন",
  "Care photo from a window box at home": "বাসার জানালার টবের যত্নের ছবি দিন",
  "1 PM – 3 PM": "দুপুর ১টা – ৩টা",
  "2 PM – 4 PM": "দুপুর ২টা – বিকেল ৪টা",
  "12 PM – 3 PM": "দুপুর ১২টা – ৩টা",

  // Forecast notes
  "Cleanest air of the day before evening traffic.": "সন্ধ্যার যানজটের আগে, দিনের সবচেয়ে পরিষ্কার বাতাস।",
  "Mornings look worse; plan errands for the afternoon.": "সকালে বাতাস বেশি খারাপ থাকবে; বাইরের কাজ বিকেলে সারুন।",
  "Lighter traffic makes midday the best window.": "রাস্তায় গাড়ি কম, তাই দুপুরটাই বের হওয়ার সেরা সময়।",
  "Calm winds overnight trap smoke and dust near the ground.": "রাতে বাতাস প্রায় থেমে থাকবে, তাই ধোঁয়া আর ধুলা নিচেই জমে থাকবে।",
  "Less weekend traffic, but brick kilns are still active.": "ছুটির দিনে গাড়ি কম, তবে ইটভাটা চলবেই।",
  "Morning fog holds pollution until midday.": "সকালের কুয়াশায় দুপুর পর্যন্ত দূষণ আটকে থাকবে।",
  "A light northerly wind helps clear the air.": "উত্তরের হালকা বাতাসে দূষণ কিছুটা কাটবে।",
  "Wind stays steady through the afternoon.": "বিকেল পর্যন্ত ভালো বাতাস থাকবে, দূষণও কম।",
  "Wind drops and evening traffic builds up.": "বাতাস কমবে, সন্ধ্যায় যানজটও বাড়বে।",
  "Still air expected; more uncertainty this far ahead.": "বাতাস স্থির থাকতে পারে; এত আগের পূর্বাভাস, তাই নিশ্চয়তাও কম।",
  "Calm air overnight kept smoke near the ground. It clears by early afternoon, then evening traffic builds.":
    "রাতে বাতাস না থাকায় ধোঁয়া নিচেই জমে ছিল। দুপুরের দিকে কাটবে, সন্ধ্যায় যানজটে আবার বাড়বে।",

  // Sky
  Haze: "ধোঁয়াশা",
  Fog: "কুয়াশা",
  Sunny: "রোদ",
  "Partly cloudy": "আংশিক মেঘলা",

  // Charts
  AQI: "একিউআই",
  "Peak flow": "পিক ফ্লো",
  "Unhealthy above 150": "১৫০-এর বেশি হলে অস্বাস্থ্যকর",
  "Local AQI": "আপনার এলাকার একিউআই",
  "Morning peak flow · % of personal best": "সকালের পিক ফ্লো · নিজের সেরার কত %",
  Now: "এখন",

  // Pollutants
  "PM2.5": "পিএম ২.৫",
  PM10: "পিএম ১০",
  "NO₂": "NO₂",
  "O₃": "O₃",
  CO: "CO",
};

/** Short weekday and month names, as on a Bangla calendar. */
export const DAY_BN: Record<string, { short: string; long: string }> = {
  Sat: { short: "শনি", long: "শনিবার" },
  Sun: { short: "রবি", long: "রবিবার" },
  Mon: { short: "সোম", long: "সোমবার" },
  Tue: { short: "মঙ্গল", long: "মঙ্গলবার" },
  Wed: { short: "বুধ", long: "বুধবার" },
  Thu: { short: "বৃহস্পতি", long: "বৃহস্পতিবার" },
  Fri: { short: "শুক্র", long: "শুক্রবার" },
};
export const MONTH_BN: Record<string, string> = {
  Jan: "জানুয়ারি",
  Feb: "ফেব্রুয়ারি",
  Mar: "মার্চ",
  Apr: "এপ্রিল",
  May: "মে",
  Jun: "জুন",
  Jul: "জুলাই",
  Aug: "আগস্ট",
  Sep: "সেপ্টেম্বর",
  Oct: "অক্টোবর",
  Nov: "নভেম্বর",
  Dec: "ডিসেম্বর",
};
