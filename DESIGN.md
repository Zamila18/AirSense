# AirSense — Design decisions

Decided by the project owner on 3 December 2026 (Round 1 static mockup). Change only with the owner's approval.

| # | Topic | Decision |
|---|---|---|
| 1 | Overall look | **Calm medical**: soft, trustworthy, clinic-like, generous white space |
| 2a | Theme | **Premium white by default**, with a dark-mode toggle (changed 3 Dec 2026; previously followed the device setting) |
| 2b | Danger Meter level colours | **Standard AQI colours**: Safe green · Low yellow · Moderate orange · High red · Severe purple · Emergency maroon |
| 2c | Brand colour | **Teal** |
| 3 | Fonts | English: **SF Pro** (the device's own copy on Apple devices; its licence doesn't allow serving it as a web font), with **Inter** as the look-alike on other devices. Bangla: **Anek Bangla**. Changed from Poppins + Hind Siliguri at the owner's request |
| 4 | Layout | **Responsive**: phone layout on mobile, wider multi-column layout on desktop |
| 5 | Navigation | **Public website with a top navigation bar** (Live air, Map, Forecast, How it works, For doctors, For organizations, Log in, Sign up). **After sign-in: role dashboard with a left navigation panel** (slide-in drawer on phones). **Lucide** icons. (Changed 3 Dec 2026) |
| 6 | Danger Meter style | **Semicircle gauge** with a needle |
| 7 | Cards | **Rounded corners, soft shadow, spacious** padding |
| 8 | Imagery | **Icons plus simple illustrations**; any AI-generated image must be labelled "AI-generated" |
| 9 | Default language | **English first**, with a বাংলা toggle |
| 10 | Logo | **None yet**: the text "AirSense" beside a simple wind/lungs icon as a placeholder |
| 11 | Animation | **Rich**: needle swings, progress fills, page transitions, staggered card entrances |
| 12 | Tech stack | Next.js 16 + React 19 + TypeScript, **static export**, Tailwind CSS, **shadcn/ui**, lucide-react, recharts, leaflet + react-leaflet (OpenStreetMap tiles), motion |
| 13 | Deployment | **Vercel** (static build) |
| 14 | The two progress bars | **Different colour and icon**: doctor's tasks = teal bar with a stethoscope icon; personal activities = green bar with a leaf icon |
| 15 | Accounts | **General user, Doctor, Organization** sign-up with role-specific fields. **Demo sign-in only**: no password is checked or stored, because CLAUDE.md 0.4 forbids auth logic in Round 1 |
| 16 | Sign-up fields | General user: name, phone/email, area, age group, optional conditions/triggers/medicines. Doctor: name, phone/email, BMDC number, specialty, hospital/chamber, languages, fee, participating-doctor checkbox. Organization: name, type (City corporation / DoE / NGO / Clean-up partner), contact person, official email, phone, areas covered |
| 17 | Organization | City authorities and clean-up partners (hotspot and report dashboard) |
| 18 | Admin portal | Separate login at `/admin/login`. Manages users and profiles (suspend/delete), doctor verification and participating status, report moderation, Danger Meter factors and scripted assistant answers, plus a platform overview |
| 19 | AI assistant | **Floating button, bottom-right**, shown to visitors and general users only (not doctors, organizations or admin) |
| 20 | Dashboard style | **Premium, after the owner's Dribbble reference**: keep the left panel (restyled as a floating white panel); **teal accent on a warm off-white canvas**; soft white cards; count-up stats; smooth hatched area charts with a dark tooltip; animated bars, rings and column boards; dark toast. Applied to all four dashboards. "Insights" are fixed tips from sample data, labelled "Not AI" |
| 21 | Liquid glass, site-wide | One glass family in globals.css: **clear** (chips, pills, buttons), **frosted** (panels with text), **tint** (teal accent button), **dark** (toasts, tooltips). Always on colour (`ChromaticBase` band, map, gradient glow). Used in: public navbar, landing hero card + chips, sign-in/sign-up and admin login, dashboard header, search, toggles, stat cards and drawer, chat assistant, map controls and legend, toasts and chart tooltips, sample-data badges |
