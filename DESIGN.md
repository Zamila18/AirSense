# AirSense BD — Design decisions

Decided by the project owner on 3 December 2026 (Round 1 static mockup). Change only with the owner's approval.

| # | Topic | Decision |
|---|---|---|
| 1 | Overall look | **Calm medical**: soft, trustworthy, clinic-like, generous white space |
| 2a | Theme | **Light and dark**, following the device setting |
| 2b | Danger Meter level colours | **Standard AQI colours**: Safe green · Low yellow · Moderate orange · High red · Severe purple · Emergency maroon |
| 2c | Brand colour | **Teal** |
| 3 | Fonts | **Poppins** (English) + **Hind Siliguri** (Bangla) |
| 4 | Layout | **Responsive**: phone layout on mobile, wider multi-column layout on desktop |
| 5 | Navigation | **Bottom tabs on phone, left side rail on desktop**; **Lucide** icons |
| 6 | Danger Meter style | **Semicircle gauge** with a needle |
| 7 | Cards | **Rounded corners, soft shadow, spacious** padding |
| 8 | Imagery | **Icons plus simple illustrations**; any AI-generated image must be labelled "AI-generated" |
| 9 | Default language | **English first**, with a বাংলা toggle |
| 10 | Logo | **None yet**: the text "AirSense BD" beside a simple wind/lungs icon as a placeholder |
| 11 | Animation | **Rich**: needle swings, progress fills, page transitions, staggered card entrances |
| 12 | Tech stack | Next.js 16 + React 19 + TypeScript, **static export**, Tailwind CSS, **shadcn/ui**, lucide-react, recharts, leaflet + react-leaflet (OpenStreetMap tiles), motion |
| 13 | Deployment | **Vercel** (static build) |
| 14 | The two progress bars | **Different colour and icon**: doctor's tasks = teal bar with a stethoscope icon; personal activities = green bar with a leaf icon |
