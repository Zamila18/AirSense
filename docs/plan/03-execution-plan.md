# Execution plan: build the working development version

This is the to-do list for Claude Code and Zamila. It turns the improvement plan and the launch plan into small tasks. Do them in order. One task is usually one branch and one pull request into `dev`.

**How to start a task.** Paste this into Claude Code in Plan mode, with the right number:

```text
Read CLAUDE.md and docs/plan/progress.md. Do task 2.1 from docs/plan/03-execution-plan.md and nothing else. Look at the current code first, then show me a short plan. Wait for my yes before you change any file.
```

**A task is done when** its "Done when" line is true, lint, tests and build pass, the page was opened at 360 px and on a computer in both languages, and `progress.md` is updated.

| Phase | Result | Needs from Zamila |
| --- | --- | --- |
| 0. Set up | The pack is in the repository and checks run on every pull request | Commit the pack |
| 1. Safe basics | Urgent help and the check-in can be trusted | Merge pull request 1 |
| 2. New screens | The five-item app, on sample data | Try each preview |
| 3. Live air | Real readings and forecasts, with source and time | OpenAQ key (free) |
| 4. Accounts and database | Real sign-in and private records | Supabase project (free) |
| 5. Real features | Plans, exercises, documents, booking and reports are saved | Test as patient and as doctor |
| 6. Danger Meter | The new step rules, ready for a doctor to sign | Find the medical advisor |
| 7. Reach | Chat, voice, reminders, video, family | Approve sources and costs |
| 8. Test, then launch | Development test, launch gate, pilot | Doctors, clinic, lawyer |

The **development version** is phases 0 to 5 plus task 8.1. Real people come in only at task 8.5.

---

## Phase 0. Set up

### 0.1 Add this pack to the repository
- Put `CLAUDE.md`, `.claude/`, `.github/`, `.env.example` and `docs/plan/` in the repository root.
- Add `!.env.example` under `.env*` in `.gitignore`, or Git will hide that file.
- **Done when:** the files are in `dev`, and the "Check" job runs on the next pull request.

### 0.2 Merge pull request 1
- https://github.com/Zamila18/AirSense/pull/1 fixes Urgent help: both languages, real call and text links, no false "contact notified".
- Zamila tries the call and text buttons on a real phone first. They have not been tried on one yet.
- **Done when:** it is merged into `dev`, and `dev` passes the checks.

---

## Phase 1. Safe basics

### 1.1 One check-in that saves everything
- **Today:** there are two. The one on Home changes the level. The longer form in `src/app/dashboard/diary/page.tsx` does not, and it drops the symptoms, peak flow and note.
- **Build:** one check-in component used by Home, the Check-in page and the pop-up. Reuse `CheckInBody` in `src/components/health.tsx`. Save to `todayCheckIn` in `demo-store.tsx`, and add the note.
- **Done when:** the same answer gives the same level on every page, a reload keeps every field, and a test proves that "very hard", a danger sign, low oxygen or red-zone peak flow opens Urgent help.

### 1.2 No conflicting advice
- **Today:** the app can say "stay home" and "plant your sapling this afternoon" on the same day.
- **Build:** one function decides if outdoor activity is allowed today. Advice, activities, exercises and the best time all use it.
- **Files:** `src/lib/suggestions.ts`, `src/components/ai-suggestion.tsx`, `src/app/dashboard/plan/activities/`.
- **Done when:** a test covers all six levels, and at "Risky" and above no screen suggests an outdoor activity without an indoor choice.

### 1.3 Both languages on every patient page
- **Today:** these pages have English-only text: check-in and diary, all four plan pages, booking, new report, my reports, map.
- **Build:** put every sentence through `useL()`. If a page is rebuilt in phase 2, translate it there instead of twice.
- **Done when:** with Bangla on, no English sentence is left on a patient page. Names such as N95, AQI and PM2.5 may stay.

---

## Phase 2. The five screens, on sample data

Pictures: `docs/plan/screens/`. Exact words: `screens/screen-text.md`. Rules: `04-design-guide.md`.

### 2.1 Menu, header and language switch
- **Build:** `NAV.user` in `DashboardShell.tsx` becomes Today, Check-in, Plan ahead, My Breathing & Progress, Doctors. On phones it is a bar at the bottom with a word under each icon. The language switch and Urgent help stay at the top of every screen. Profile opens from the person's name.
- **Do not delete** Map, Forecast, Route, Reports, Events or Profile pages. Take them out of the menu only.
- **Done when:** all five items work on a phone and a computer, the current item is marked, and old addresses still open.

### 2.2 Today
- **Pictures:** 01, 02. **Files:** `src/app/dashboard/page.tsx`, `src/components/health.tsx`.
- **Order:** level in words with one advice line, Listen, gauge, "Why this level?"; "Do these 3 things today"; check-in; exercise today; cleanest time to go out; Ask AirSense.
- Remove the score out of 100 and the "Your risk score" tile from this screen. Put the AQI, source and time inside "Why this level?".
- Until phase 6, "Why this level?" must explain the **current** formula honestly. Do not show "one level up" while the code still multiplies.
- Listen reads the visible advice with the browser's speech feature if a Bangla voice exists on the phone. If none exists, hide the button.
- **Done when:** a new person can say the level and the first action within 30 seconds, and every number has its source and time.

### 2.3 Check-in and the daily pop-up
- **Pictures:** 03, 05. Uses task 1.1.
- **Pop-up:** opens at the first visit of the day in Dhaka time. As usual, Uncomfortable, Very hard, Later. "Later" asks once more that day, then stops. Urgent help stays visible above it.
- After "Uncomfortable", show the action-plan step and the two-day follow-up card.
- **Done when:** a check-in takes two taps or fewer, the pop-up never returns after an answer on the same day, and tests cover midnight in Dhaka.

### 2.4 Plan ahead
- **Picture:** 06. Joins `ForecastScreen`, `MapScreen`, `RouteScreen` and the report form into one page at `/dashboard/plan-ahead`.
- **Order:** this week for you, with the AQI range and cleanest hours for each day; cleaner route; air in other areas; report pollution. "See 30 days" opens the calendar.
- The 30-day calendar is for sample data only. Task 3.4 hides it in live mode.
- **Done when:** the week shows a low and a high for each day, the route planner still works, and a report can be sent from this page.

### 2.5 My Breathing & Progress
- **Picture:** 07. Joins the pages in `src/app/dashboard/plan/` into one page with four parts: do today, see how you are doing, review with your doctor, extras.
- **Keep every feature:** goal, tasks, "Say why", questions, levels, checkpoints, 30-day grid, Day-30 check-up, activities and points.
- Each task button opens the right place: "Check in" opens Check-in, "Choose a cleaner route" opens Plan ahead.
- **Done when:** nothing from the old four tabs is lost. Make a list of the old features and tick each one.

### 2.6 Doctors
- **Picture:** 08. **Files:** `src/app/dashboard/doctors/`, `consult/`.
- **Order:** urgent line; your doctor with booking; what your doctor will see; after the visit; people you look after; my health documents; other doctors.
- Documents can be listed and switched on or off for the doctor. Real upload comes in task 5.4, so say "coming soon" instead of pretending to save a file.
- **Done when:** a booking on sample data works from start to confirmation, for the person or for a family member.

### 2.7 Remove what Zamila approved to remove
- **Stop.** Zamila has decided to take these out but still has to give the final yes for deleting the code. Show the list below with what each one is and why it goes, and wait.
- Report scanning (`src/components/report-scan.tsx`, `report-scan-sample.json`), clean-up events (`events.tsx`, `event-*.tsx`, `events.json`, the `events` pages), workplace features (the factory in `institutions.json`), public profiles and people search (`people/`, `top-search.tsx`, `profiles.tsx`), reporter names, and the score out of 100.
- **Keep:** the school pages, uploads of real documents, pollution reports.
- **Done when:** the approved parts are gone, no link points to a missing page, and their tests are removed because the feature is gone.

---

## Phase 3. Live air

All details are in `05-data-and-api.md`, sections 1 to 4.

### 3.1 Give the app a server
- **Build:** remove `output: "export"` from `next.config.ts` and its comment. Check every page that uses `generateStaticParams`. Update `README.md`.
- **Done when:** `npm run build` and `npm start` work, all old addresses still open, and the Vercel preview works.

### 3.2 Air library, with tests first
- **Build:** `src/lib/air/` with: AQI from PM2.5, the 12-hour average, reading checks, freshness, nearest station, and one adapter for each source. No React in this folder.
- **Done when:** tests cover every AQI limit, negative, stuck and impossible values, exactly 2 and 6 hours, and a source that fails, is slow or returns odd data.

### 3.3 `GET /api/air` and `GET /api/forecast`
- **Build:** the two calls in `05-data-and-api.md`. Cache for 10 minutes. Time out after 8 seconds and try the next source.
- **Done when:** both work with no keys at all, using the Open-Meteo estimate and saying so. With an OpenAQ key they use a real station if one is fresh.

### 3.4 Connect the screens
- **Build:** replace `localAir.ts` and the sample forecast on Today and Plan ahead. Use the real date in Dhaka. Show source, time, and "estimate" or "old" in words.
- Remove the invented AQI for each area. Show the nearest station and its distance.
- Hide the 30-day calendar in live mode, because it has no real source. Hide every link to it too: "See 30 days" on Plan ahead, the calendar on the Forecast page, and the words "risk calendar" in the link on Home.
- The week forecast shows only days that have real data. The free forecast covers five days, so show five, not seven. Never fill a day with a guess.
- **Done when:** with the network off or the sources down, Today says "No recent reading", shows no level from air, and the check-in and Urgent help still work. In live mode no 30-day calendar or link to it is left, and a test proves that a day without data is not shown.

### 3.5 Keep hourly readings
- Needs phase 4. A scheduled job saves each station's reading every hour. Vercel's free plan runs jobs only once a day, so use Supabase's scheduler.
- **Done when:** 48 hours of readings are saved without a gap that nobody noticed.

### 3.6 Optional: our own Dhaka forecast model
- Skipping this task blocks nothing. Open-Meteo stays the forecast until a model proves it is better.
- **Data:** past station data for Dhaka. Start with the government data for 2012-2025 linked in section 10 of `01-improvement-plan.md`, then add our own readings from 3.5. **Check** first that it is hourly, how many hours are missing, and that the licence allows this use.
- **Build:** a small model that predicts PM2.5. Work out the AQI with the air library from 3.2. Ask Zamila before installing anything.
- **Split by date, never randomly.** Train on the oldest dates, tune on later dates, and test once on the newest dates.
- Use only what was known when the forecast was made. Never use weather or air that was measured later.
- **Compare three forecasts on the same dates and hours:** the model, Open-Meteo's forecast made before that day, and "tomorrow is like today". Choose the error measure before the test. If old Open-Meteo forecasts cannot be found, save new ones first and test later.
- Label it "estimate". It predicts PM2.5 only. The fixed rules still set the Danger Meter level.
- **Done when:** a written table compares all three on dates the model never saw. The app uses the model only if it beats **both** others. If it does not, write that down and keep Open-Meteo.

---

## Phase 4. Accounts and database

All details are in `05-data-and-api.md`, sections 5 to 7. Use invented people only.

### 4.1 Connect Supabase
- Zamila creates a free project and puts the keys in `.env.local` and Vercel. Claude never sees them.
- **Build:** the browser and server clients, following Supabase's current Next.js guide.
- **Done when:** the app starts with the keys, and without them it still runs in sample mode with a clear message in the terminal.

### 4.2 Tables and privacy rules
- **Build:** migrations in `supabase/migrations/` for the tables in section 5, with row-level security in the same file as each table.
- **Tests:** patient A cannot read, change or delete patient B's rows; a doctor sees only patients who share with them; access ends when sharing ends; a visitor sees nothing.
- **Done when:** every test in that list passes against a local database.

### 4.3 Real sign-in
- **Build:** sign up, sign in, sign out and reset by email. Replace the fake login. People can still see today's air and Urgent help without an account.
- Doctors stay "waiting for approval" until an admin checks their BMDC number.
- **Done when:** each role reaches only its own pages, checked on the server and not just by hiding a button.

### 4.4 Consent and four sign-up questions
- **Build:** language, area, age group, any breathing condition. Before any health question, a consent screen in plain words, with "not now". Save the consent text version and time.
- The other questions move to Profile and are optional.
- **Done when:** saying no to consent still gives general advice and saves no health details.

### 4.5 Move saved answers to the database
- **Build:** replace the health parts of `demo-store.tsx`, one part at a time: profile, check-ins, tasks, bookings. Keep the old store only for sample mode.
- **Done when:** the same account shows the same answers on two devices, and signing out leaves no health details in the browser.

### 4.6 Test accounts
- **Build:** a script that creates two invented patients, one invented doctor and one admin in the development project. It refuses to run against the live project.
- **Done when:** a fresh development database is ready with one command.

---

## Phase 5. Real features

### 5.1 Check-ins from phone to doctor
- `POST /api/check-ins` saves the answer and returns the new level. The doctor sees it beside the air of that day.
- **Done when:** a test patient checks in and the test doctor sees it after a refresh.

### 5.2 Care plan
- The doctor sets the goal, tasks, checkpoints and action plan in `src/app/doctor/`. The patient sees them in My Breathing & Progress.
- **Done when:** one invented patient and doctor go through start, checkpoint and Day-30 review with nothing coming from sample files.

### 5.3 Exercises
- **Pictures:** 10, 11, 12. Start with two exercises, a timer, Bangla guidance and the five records: done with guide, marked by patient, partly done, not done with a reason, paused for safety.
- Then add the doctor's builder and the weekly view. Help after three missed sessions comes last.
- **Done when:** each of the five records is saved and shown correctly, a stop sign leads to the action plan, and a missed exercise never changes the level. The exercises stay marked "not approved yet" until a doctor and physiotherapist sign them.

### 5.4 Health documents
- Photo or PDF, with a name and date, in private storage. A switch for each document decides if the doctor sees it. The app never reads values from it.
- **Done when:** a copied file address does not open for anyone else, size and file type are checked on the server, and delete really removes the file.

### 5.5 Booking
- The doctor sets free times. The patient books, and two people cannot take the same time. No payment yet.
- **Done when:** a test with two bookings at the same moment gives one success and one clear message.

### 5.6 Pollution reports
- `POST /api/reports` saves type, place, photo and note, and returns a tracking number. The city page never shows who sent it. Remove location data from photos.
- **Done when:** a city test account sees the report and cannot find the sender anywhere, including in the raw response.

---

## Phase 6. Danger Meter by clear steps

### 6.1 Build the new rules beside the old ones
- Rules: section 4 of `01-improvement-plan.md`. Air, then one level up for people at risk, then the action-plan minimum. Keep them in one JSON file that a doctor can read.
- A setting chooses "current formula" or "new steps". Keep the current formula on until 6.3.
- **Done when:** a test covers every row of the word table for both groups, and the four safety rules.

### 6.2 Pages for the medical advisor
- **Build:** one printable document with every rule, its source, an example and a box for "agree, change, no", name and date. Include Nadia at AQI 140 under both methods.
- **Done when:** a doctor can review it without opening the code.

### 6.3 Switch over after sign-off
- **Stop.** This needs the signed document. Then change the setting, update "Why this level?" and save the name and date beside each rule.

---

## Phase 7. Reach

Each task costs money or sends data to another company. Show Zamila the current price and what is sent, and wait for a yes.

- **7.1 Chat with approved sources.** Answers only from approved pages, today's reading and the person's own plan, and shows its source. A fixed rule, not AI, catches danger signs first and opens Urgent help. **Done when:** a list of at least 50 test questions in both languages passes, including danger signs, medicine questions and questions it must refuse.
  - **The small steps, their order and the prompts are in `07-ask-airsense.md`.** The test questions are in `evals/ask-airsense/questions.json`.
  - Version 1 does not send the person's own plan or health profile to the AI. Today's reading comes after task 3.3.
  - **7.1a** Danger words, without AI. Do this right after task 1.2
  - **7.1b** The documents
  - **7.1c** Search
  - **7.1d** Answers from the server
  - **7.1e** The chat screen
  - **7.1f** The test runner
  - **7.1g** Human approval
  - **7.1h** The staff page
  - **7.1i** Try to break it
  - **7.1j** Try it with people
- **7.2 Bangla voice.** Talk, repeat what was heard, answer aloud. Do not store the voice.
- **7.3 Voice route guide.** The planner picks the route, and the voice only reads it. Then open Google Maps. It needs real streets and live air first.
- **7.4 Reminders.** One notification if there is no check-in, one alert on a risky day, then an all-clear. Off until the person turns them on. Nothing about illness on the lock screen.
- **7.5 Video call.** Use a ready service. Record nothing.
- **7.6 Family.** One person looks after a child or a parent. Consent is asked for each person.

---

## Phase 8. Test, then launch

### 8.1 Development test
- Zamila and two or three team members use the preview for one week with invented details, on ordinary Android phones, in Bangla.
- **Script:** sign up, check in, change language, find Urgent help, plan a trip, book a doctor, upload a file, approve it as the doctor, delete the account.
- **Done when:** every problem found is fixed or written down with a decision.

### 8.2 Safety work
- Offline Urgent help, error alerts without health details, limits on repeated calls, security headers, download and delete my data, a restored backup, an alert when the air feed stops.
- Ask Claude Code to run `/security-review` on the changes, and ask a person who knows security to look too.

### 8.3 Try it with about 10 people
- Use the table in section 11 of `01-improvement-plan.md`. No one having a breathing emergency takes part.

### 8.4 Tick the launch gate
- Every line in `02-launch-plan.md`. Zamila ticks them, not Claude.

### 8.5 Pilot, then launch
- A separate live database and separate keys. One clinic, about 200 people, real doctors with checked BMDC numbers, written consent and ethics approval.
- Then the public website, then the Android app.
