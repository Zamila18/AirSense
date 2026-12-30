# CLAUDE.md: AirSense

@AGENTS.md

You are helping Zamila build AirSense, a Bangla and English web app that tells each person in Dhaka whether today's air is safe for them and what to do about it. The people who use it may have asthma or COPD, may be old, and may read little. A wrong number or a false promise can hurt someone.

This file replaces the older "Round 1 mockup" CLAUDE.md. The hackathon rules in that file (static only, no server, no API calls) ended on 21 December 2026. If you find that text anywhere, ignore it.

## 1. Read before you work

| File | What it holds |
| --- | --- |
| `docs/plan/progress.md` | What is done and what is next. Start here every time |
| `docs/plan/03-execution-plan.md` | Every task, its files and when it is done |
| `docs/plan/04-design-guide.md` | The new screens and design rules, with pictures in `docs/plan/screens/` |
| `docs/plan/05-data-and-api.md` | Air data, API calls, database and privacy rules |
| `docs/plan/06-decisions.md` | What Zamila decided and what is still open |
| `docs/plan/07-ask-airsense.md` | Task 7.1, Ask AirSense, in small steps with prompts |
| `docs/plan/01-improvement-plan.md` | Why the app is changing, with research |
| `docs/plan/02-launch-plan.md` | Costs, law and the launch gate |
| `DESIGN.md` | Older design decisions. Where it disagrees with the design guide, the design guide wins |

Read only the parts that the current task needs.

## 2. The goal now

Build a **working development version**: real functions, live air data and test accounts. Test it. Only after that does it go to real patients, hospitals and doctors, and only when every line of the launch gate in `02-launch-plan.md` is ticked.

Until then:

- Use test accounts and invented people only. Never enter or ask for a real person's health details.
- Keep one line in the page footer that says this is a development version and gives health information, not a diagnosis.
- Never invent a doctor, hospital, station, reading or review and show it as real.

## 3. How to work with Zamila

1. Take **one task** from `03-execution-plan.md` at a time. Say which one in one line.
2. For anything bigger than a small fix, show a short plan first and wait for a yes.
3. Look at the existing code before you write new code. Reuse the parts listed in section 5.
4. Build it, run the checks in section 6, and open the page in a browser.
5. Tell Zamila what changed, how to try it, what you checked and what you did not check. Use plain words.
6. Update `docs/plan/progress.md` in the same change.

**Commits and pull requests belong to Zamila.** Do not run `git commit`, `git push`, `git merge`, `git rebase` or `git reset`, and do not open a pull request, unless Zamila asks for it in that message. When a change is ready, stop and give the changed files, a suggested branch name and a commit message. Pull requests go into `dev`, never `main`.

**Ask before you:** install a package, delete a feature or a file with real content, change a health rule, change the database after it holds data, send any message to a person, or do anything that costs money.

## 4. Do not guess

- **If you are not sure, say so.** Then check the code, run it, or read the official documentation.
- **Next.js 16 is newer than your training.** Read the matching page in `node_modules/next/dist/docs/` before using an API.
- **Outside services change.** Check their current documentation before writing the call, and try one real request before you build on it.
- **Never say something works unless you ran it.** Show the command and its result.
- **Never make up** a number, a source, an AQI value, a medical fact or a Bangla quotation from a person.
- **Do not weaken a test to make it pass.** Do not skip, delete or loosen it. If the rule really changed, say which decision changed it.
- **If the same fix fails twice,** stop, explain what you tried and ask.

## 5. The code today

Next.js 16.5 App Router, React 19, TypeScript, Tailwind 4, Base UI and shadcn, motion, Recharts, Leaflet, Vitest. Node 22.

| Where | What |
| --- | --- |
| `src/app/dashboard/` | The patient's pages. `page.tsx` is Home |
| `src/app/doctor/`, `institution/`, `org/`, `parent/`, `admin/` | Other account types |
| `src/screens/` | Bigger screens used by the pages: Forecast, Map, Route, Emergency |
| `src/components/kit.tsx` | Card, Btn, Pill, Chip, Segmented, Notice, Field, Dialog, Menu. Use these first |
| `src/components/DashboardShell.tsx` | The side menu (`NAV.user`), header and Urgent help button |
| `src/components/health.tsx` | Today card, check-in, best-time strip, Do today |
| `src/components/DangerMeter.tsx` | The gauge |
| `src/lib/meter.ts`, `risk.ts`, `healthStatus.ts`, `suggestions.ts` | The health rules, with tests beside them |
| `src/data/*.json` | Rules and sample data. All readings and people in it are invented |
| `src/lib/localAir.ts` | Today's **sample** AQI for each area. Task 3.4 replaces it |
| `src/lib/demo-store.tsx` | All saved state, kept in one browser. Login is not real |
| `src/lib/i18n.tsx` | Bangla and English |

Facts that surprise people:

- `next.config.ts` has `output: "export"`, so there is no server yet. Task 3.1 removes it.
- The app's date is fixed at 3 December 2026 in `src/data/app-config.json`. Live screens must use the real date in the `Asia/Dhaka` time zone.
- `npx tsc --noEmit` complains about `PageProps` and `LayoutProps` until a build has created those types.

**Language:** every sentence a person can see needs both languages. `useL()(en, bn)` picks one, `useNum()` writes Bangla digits, `useDates()` writes dates, `useTx()` translates data words. Never add an English-only label.

## 6. Checks before you say "done"

```
npm run lint
npm test
npm run build
```

Then open the changed page at 360 px wide and on a computer, in Bangla and in English. Check that nothing overflows sideways, the console has no errors and every button does what it says.

Write a test for every health rule, reading rule and privacy rule. Test the limits, for example an AQI of 150 and 151.

## 7. Safety rules that never bend

1. "Very hard to breathe", a danger sign, very low peak flow or low oxygen opens **Urgent help** at once. Nothing may cover it, delay it or depend on the internet, an account or AI.
2. Never show that help was called, a message was sent or a doctor was told unless it really happened.
3. The app never diagnoses, never changes a medicine and never tells anyone to take medicine because the air is bad. It may say "keep your reliever with you" and "follow your action plan if symptoms start".
4. AI never sets the Danger Meter level. The level comes from fixed rules that a doctor can read.
5. A missed check-in or a missed exercise never raises the level.
6. Clean air never hides a flare. The action plan sets the lowest level for that day.
7. Every air number shows its source and time. An old reading is marked old. After 6 hours the app says "No recent reading". A computer model's value is always labelled "estimate".
8. Health rules wait for a doctor's sign-off. Mark unsigned rules clearly in the code and in `progress.md`.

## 8. Privacy and keys

- Keys go in `.env.local` on Zamila's computer and in Vercel's settings. Never in code, a commit, a screenshot or a chat. If you see a key in the code, stop and tell Zamila to replace it.
- The browser talks only to AirSense's own `/api` addresses. The server calls outside services.
- Every database table has row-level security on before it holds anything. A patient's records open only for that patient and the doctor they chose.
- Never write health details, names or phone numbers to logs, error reports, web addresses or analytics.
- Do not send health details to an AI service without the person's consent.

## 9. Words and look

- Write short, everyday words. Give the action first: "Go between 1 and 3 PM."
- Say "Risky for you today". Put "AQI" and "PM2.5" under "Why this level?".
- Black, white and grey everywhere. Colour only shows risk. Red only means urgent.
- Text at least 16 px for anything a person must read, and buttons at least 44 px high. Never use colour alone; add a word.
- The name is **AirSense**, not "AirSense BD".
