<div align="center">

# AirSense

**Know your air. Protect your breath.**

Personal air-quality risk and respiratory care for Dhaka, in Bangla and English.

[![Aethermind 2026](https://img.shields.io/badge/Aethermind-2026-111827?style=flat-square)](#)
[![Round 1](https://img.shields.io/badge/Round_1-static_frontend_mockup-0f766e?style=flat-square)](#-hackathon-rule-compliance)
[![Next.js](https://img.shields.io/badge/Next.js-16.5-000000?style=flat-square&logo=nextdotjs)](https://nextjs.org/)
[![React](https://img.shields.io/badge/React-19-61DAFB?style=flat-square&logo=react&logoColor=black)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?style=flat-square&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Tests](https://img.shields.io/badge/tests-475_passing-2ea44f?style=flat-square&logo=vitest&logoColor=white)](#-getting-started)
[![SDG](https://img.shields.io/badge/UN_SDG-3.9_·_11.6-F59E0B?style=flat-square)](#-un-sdg-alignment)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue?style=flat-square)](LICENSE)

[**Live demo**](https://air-sense-alpha.vercel.app) · [**Video pitch**](#-submission-links) · [**Pitch deck**](#-submission-links) · [**Quick start**](#-getting-started)

</div>

---

> **Everyone sees the same AQI, but not the same risk.**
> AirSense turns the city's air reading into a personal risk level and a clear plan for today, and connects patients, doctors, schools, parents and city teams around it.

## 📑 Table of contents

- [Submission links](#-submission-links)
- [The problem](#-the-problem)
- [The solution](#-the-solution)
- [Features](#-features)
- [How the Danger Meter works](#-how-the-danger-meter-works)
- [Tech stack](#-tech-stack)
- [Getting started](#-getting-started)
- [Demo walkthrough](#-demo-walkthrough)
- [Project structure](#-project-structure)
- [Hackathon rule compliance](#-hackathon-rule-compliance)
- [Architecture roadmap](#-architecture-roadmap)
- [UN SDG alignment](#-un-sdg-alignment)
- [Business model](#-business-model)
- [Roadmap](#-roadmap)
- [AI tools, APIs and credits](#-ai-tools-apis-and-credits)
- [Safety and privacy](#-safety-and-privacy)
- [Team](#-team)
- [License](#-license)

---

## 🔗 Submission links

| | Link |
|---|---|
| 🌐 **Frontend mockup (deployed)** | [air-sense-alpha.vercel.app](https://air-sense-alpha.vercel.app) |
| 🎬 **Video pitch (YouTube, ≤ 3 min)** | `[ADD YOUTUBE LINK]` |
| 📊 **Pitch deck (Google Drive PDF)** | `[ADD GOOGLE DRIVE LINK]` |
| 💻 **Source code** | [github.com/Zamila18/AirSense](https://github.com/Zamila18/AirSense) |

---

## 🌫️ The problem

Dhaka breathes some of the most polluted air on Earth, yet every air-quality app gives a child with asthma and a healthy adult **the same number and the same advice**.

<table>
<tr>
<td align="center"><h3>336</h3>Dhaka AQI, world's worst<br/><sub>17 Nov 2026 · IQAir</sub></td>
<td align="center"><h3>271,000+</h3>deaths linked to air pollution<br/><sub>2023 · State of Global Air 2025</sub></td>
<td align="center"><h3>Tk 2.8 lakh crore</h3>lost every year (~5% of GDP)<br/><sub>Jahangirnagar University, 2026</sub></td>
<td align="center"><h3>~18 M</h3>people with asthma or COPD<br/><sub>estimates · World Asthma Day 2026</sub></td>
</tr>
</table>

Air apps stop at a number, and health apps ignore the air. **No one connects this air → this person → their doctor → the pollution source.**

<details>
<summary>Sources</summary>

- [Prothom Alo: Dhaka AQI 336, 17 Nov 2026](https://en.prothomalo.com/environment/pollution/gtgcjq82cq)
- [Dhaka Tribune: Bangladesh 2nd most polluted country, 2025](https://www.dhakatribune.com/bangladesh/bangladesh-environment/376027/bangladesh-ranks-2nd-in-global-air-pollution)
- [The Daily Star: 271,000+ deaths in 2023](https://www.thedailystar.net/environment/pollution/air-pollution/news/over-27-lakh-deaths-linked-air-pollution-2023-4015786)
- [TBS: JU study, 88,240 early deaths and Tk 2.8 lakh crore a year](https://www.tbsnews.net/bangladesh/air-pollution-kills-242-people-daily-bangladeshs-major-cities-study-finds-1488906)
- [Dhaka Tribune: ~10 M asthma, ~8 M COPD](https://www.dhakatribune.com/bangladesh/health/409439/world-asthma-day-bangladesh-lags-in-care-as)

</details>

---

## 💡 The solution

| For | AirSense gives them |
|---|---|
| 🧑 **Citizens & patients** | A **Personal Danger Meter**, what to do today, a 7-day forecast and a cleaner-route planner |
| 🩺 **Doctors** | A **30-day breathing care plan**, check-ins next to the air breathed, and video follow-ups |
| 🏫 **Schools & workplaces** | Outdoor activities checked against **AQI, heat and weather**, confirmed by a teacher before anyone is told |
| 👪 **Parents** | Their own child's air-health and school notices, and nothing about other children |
| 🏙️ **City teams & NGOs** | **Hotspot maps**, citizen pollution reports and community clean-up events |

---

## ✨ Features

> Everything below is built and runs in the browser today with fictional sample data (Round 1 rules).

**Citizen & patient app**
- 🎯 **Personal Danger Meter**: risk score out of 100 from local AQI × health × activity × mask, with "Why this level?"
- ✅ **Today first** home: action plan from a health × AQI matrix, and an always-visible **Urgent help** button
- 🫁 **Health status** (stable / watch / flare / urgent) from daily check-ins, peak flow and a control check
- 📅 **7-day forecast** with AQI range, peak level and the best time to go out
- 🗺️ **Map** of all 64 districts and Dhaka areas, with stations, hotspots and reports
- 🛣️ **Cleaner route planner**: compare routes along real Dhaka streets by your own trip risk, and see the best hour to leave
- 📋 **Care plan, breathing diary** and progress charts
- 📄 **Report scan** (simulated): review auto-filled check-up values; they count only after a doctor approves
- 📣 **Pollution reports** with tracking IDs, and nearby **clean-up events** to join, add to calendar and share
- 🧭 **Guided onboarding** with consent, and a profile-completion ring

**Portals**
- 🩺 **Doctor**: patient list, 30-day care-plan editor, doctor-approved meter update, video-consult screen
- 🏫 **Institution**: activity decisions (go ahead / move indoors / reschedule) with suggested time slots and confirm-before-notify
- 👪 **Parent**: own child only, school messages with "Got it" and "Reply to teacher"
- 🏙️ **City / NGO**: area overview, hotspot map, report handling, event creation
- ⚙️ **Admin**: users, doctor verification, content

**Across the app**
- 🇧🇩 Full **Bangla / English** switch, with Bangla numerals and times
- 🔒 Role-based permissions, revocable health sharing, minimum group sizes for any group numbers
- 🧪 **475 unit tests** covering our own rules engine in `src/lib`

---

## ⚙️ How the Danger Meter works

```text
healthFactor = (doctor-approved factor) OR (condition × age group × report findings) × today's symptoms
effectiveAQI = min(500, AQI × healthFactor × activity × protection)
level        = max(level, action-plan floor)      # a flare never shows below "Risky"
```

| Scenario (sample data) | Result |
|---|---|
| Nadia, 21, asthma · AQI 140 · her friend sees "Moderate" | 140 × 1.5 = **210 · Severe for her** |
| Same air, fitted N95 + rickshaw | **176 · High** |
| After a 30-day doctor-led plan | **189 · High**, doctor-approved |

Users see a plain-word level and a score out of 100, not the raw factors. The weights in `src/data/risk-rules.json` are illustrative until a medical advisor approves them.

---

## 🧰 Tech stack

| Area | Technology |
|---|---|
| Framework | **Next.js 16.5** (App Router, static export) |
| Language & UI | **React 19**, **TypeScript 5**, **Tailwind CSS 4**, shadcn/ui, Base UI, lucide-react |
| Motion & charts | Motion, tw-animate-css, Recharts |
| Maps | Leaflet, react-leaflet, OpenStreetMap tiles |
| Fonts | Inter, Anek Bangla (self-hosted via `next/font`) |
| State & data | React context, browser `localStorage`, sample JSON in `src/data` |
| Quality | Vitest 4, ESLint 10 |

---

## 🚀 Getting started

**Requirements:** Node.js ≥ 20.9 (tested on 22) and npm.

```bash
git clone https://github.com/Zamila18/AirSense.git
cd AirSense
git checkout dev        # the Round 1 mockup lives on the dev branch
npm install
npm run dev             # http://localhost:3000
```

| Command | Purpose |
|---|---|
| `npm run dev` | Start the dev server |
| `npm run build` | Build the static site into `out/` |
| `npm test` | Run the 475 unit tests |
| `npm run lint` | Lint the code |

**Deploy:** upload `out/` to Vercel, Netlify or GitHub Pages. No environment variables or secrets are needed.

---

## 🧭 Demo walkthrough

Login is simulated: choose a role on `/login`, type anything, and continue. No password is read or stored. All people and organizations are fictional.

| Role | Route | Sample account |
|---|---|---|
| Citizen / patient | `/dashboard` | Nadia Rahman (`nadia@example.com` loads her full profile) |
| Parent | `/parent` | Nusrat Akter |
| Doctor | `/doctor` | Dr. Farhana Islam |
| Institution | `/institution` | Green Valley School |
| City / NGO | `/org` | Dhaka City Waste Team |
| Admin | `/admin` | Platform admin |

**Core flow in 2 minutes**

1. Log in as **Nadia** → read the Danger Meter → toggle activity and N95 → open *Why this level?*
2. Open **Forecast** → then **Plan a cleaner route** from Mohammadpur to Shahbagh
3. Switch to **Dr. Farhana** → open Nadia's 30-day care plan
4. Switch to **Green Valley School** → confirm "Move indoors" for PE → see the notice as the **parent**
5. Switch to the **city team** → hotspot map → clean-up event → back as Nadia, tap **I'm going**

<sub>Demo data is kept in your browser. Clear the site's local storage to reset.</sub>

---

## 🗂️ Project structure

```text
src/
├── app/
│   ├── (site)/        public website: home, live, map, forecast, login, signup …
│   ├── dashboard/     citizen & patient app
│   ├── doctor/        doctor portal
│   ├── institution/   school & workplace portal
│   ├── parent/        parent view
│   ├── org/           city team & NGO portal
│   └── admin/         admin portal
├── components/        DangerMeter, MapView, RouteMap, ForecastCards, Onboarding …
├── screens/           shared full-page screens
├── lib/               rules engine + unit tests (*.test.ts)
└── data/              sample data and rule tables (JSON)
docs/                  feature specs
DESIGN.md              design system
```

---

## 📏 Hackathon rule compliance

| Aethermind 2026 rule | Status |
|---|---|
| **5.3** Repo created on or after 25 Nov 2026 | ✅ First commit 2 Dec 2026 |
| **3.2 / 5.3** Before 11 Dec 12:00 PM: static frontend mockup and documentation only | ✅ `output: "export"`; no server, API routes, database or AI/ML code; sample JSON only; chat and report scan are scripted |
| **3.2** Publicly deployed frontend mockup | ✅ Live at [air-sense-alpha.vercel.app](https://air-sense-alpha.vercel.app) (Vercel) |
| **5.2** Backend, database and AI built 11–20 Dec, commits on ≥ 8 of 10 days, each coder from their own account | 🗓️ Planned |
| **7.1** Open-source license | ✅ [MIT](LICENSE) |
| **7.2** AI tools, outside APIs and open-source tools listed in README | ✅ [See below](#-ai-tools-apis-and-credits) |
| **7.2** Not a basic AI wrapper | ✅ Our own risk, health-status, advice, activity and route engines |

---

## 🏗️ Architecture roadmap

> Planned for the 11–20 December build window. **Not in the repository yet.**

```mermaid
flowchart LR
  A[US Embassy & DoE monitors<br/>Open-Meteo weather] --> B[Ingest every 10 min<br/>FastAPI · PostgreSQL + PostGIS]
  B --> C[IDW local estimate<br/>LightGBM forecast]
  B --> D[Risk & care-plan engines<br/>Hotspot clustering]
  B --> E[Bangla RAG assistant<br/>answers from cited sources]
  C --> F[Next.js PWA · বাংলা / English]
  D --> F
  E --> F
```

---

## 🌍 UN SDG alignment

| Target | Indicator | Our contribution | We measure |
|---|---|---|---|
| **SDG 3.9**: fewer deaths and illnesses from air pollution | 3.9.1 | Personal risk, early warnings, cleaner routes, doctor care plans | Alerts acted on within 2 h · breathing scores improved |
| **SDG 11.6**: better city air quality | 11.6.2 | Citizen reports, hotspot maps, clean-up events | Reports resolved · hotspots cleaned |

---

## 💼 Business model

**Citizens use it free. Institutions pay, because AirSense saves them money.**

| Customer | Offer | Price* |
|---|---|---|
| Families | **AirSense Plus**: family profiles, personal forecast | Tk 99–149 / month |
| Doctors & clinics | Care-plan dashboard + teleconsultation | Tk 100–150 / patient / month + consult share |
| Schools & employers | Activity decisions, parent and worker notices | Tk 3,000–8,000 / site / month |
| City corporations & NGOs | Hotspot map, verified reports, impact page | ~Tk 30 lakh / city / year |
| Sponsors & sellers | Labelled listings, CSR-funded consultations | Tk 1,000–3,000 / month |

**Market:** 36.6 M people in Dhaka ([UN WUP 2025](https://www.thedailystar.net/news/bangladesh/news/dhaka-worlds-2nd-largest-city-366m-people-un-report-4043976)) · 75% of households have a smartphone ([BBS](https://www.thedailystar.net/news/technology/news/mobile-phone-use-reaches-896-bangladesh-bbs-4278021)) · TAM ≈ 25 M · SAM ≈ 18 M · SOM ≈ 2 M users by Year 5*.

**At 500,000 users (Year 3)\*:** ≈ Tk 350 crore saved for society and ≈ 88 lives a year · revenue ≈ Tk 31.5 crore · profit ≈ Tk 17 crore.

<sub>\* Team estimates, to be validated by our survey and pilot.</sub>

---

## 🛣️ Roadmap

- [x] **Round 1** (Dec 2026): static mockup of every core flow
- [ ] **Build window** (11–20 Dec 2026): live data, forecast model, risk API, database, Bangla assistant
- [ ] **Pilot** (0–3 months): 2 schools, 1 chest clinic, 1 NGO in Dhaka
- [ ] **Year 1** (2027): Dhaka · 2,000 users · 20 schools · 10 clinics
- [ ] **Year 2** (2028): 5 cities · 100,000 users
- [ ] **Year 3** (2029): 500,000 users · profitable
- [ ] **Years 4–5**: nationwide, SMS/IVR for people without smartphones

---

## 🤖 AI tools, APIs and credits

*Required by rule 7.2.*

**AI tools**

| Tool | Used for |
|---|---|
| Claude (Anthropic), incl. Claude Code | Help writing and reviewing front-end code and tests, sample data, specs and documentation |
| ChatGPT (OpenAI) | Help writing documentation |
| Google Gemini | Reviewing code and documentation |

Fully AI-generated images or video in our pitch materials carry an "AI-generated" label.

**Outside services (Round 1)**: OpenStreetMap tiles (map display, © OpenStreetMap contributors) · Google Fonts (downloaded at build time) · Facebook, X and WhatsApp share links (no API keys). No other API is called.

**Open-source libraries**: Next.js, React, TypeScript, Tailwind CSS, shadcn/ui, Base UI, lucide-react, Motion, Recharts, Leaflet, react-leaflet, class-variance-authority, tw-animate-css, Vitest, ESLint. Each is used under its own license (MIT, BSD-2-Clause or ISC).

**Research**: IQAir · State of Global Air 2025 · Jahangirnagar University (2026) · World Bank CEA (2024) · UN WUP 2025 · BBS ICT survey 2025-26. Health thresholds follow NHLBI peak-flow zones, GINA, US AirNow school guidance and BMD heat bands.

---

## 🩺 Safety and privacy

- **Health information, not diagnosis.** AirSense never tells anyone to take medicine because the air is bad.
- **Urgent help is always one tap away.**
- **Doctors decide.** A doctor-approved factor overrides the computed one; scanned reports change nothing until approved.
- **Consent first.** Health sharing is specific and revocable; parents see only their own child; group numbers need a minimum group size.
- **Round 1 data is fictional** and stays in your browser.

---

## 👥 Team

<div align="center">

### Team Asclepius

| **Ma-Huan Sheikh Meem** | **Zamila Mohammad** |
|:---:|:---:|
| Team Leader | Developer |
| [@meemorphic](https://github.com/meemorphic) | [@Zamila18](https://github.com/Zamila18) |

</div>

---

## 📄 License

Released under the [MIT License](LICENSE). © 2026 Team Asclepius.

<div align="center">
<sub>Built with care in Dhaka for <b>Aethermind 2026</b>.</sub>
</div>
