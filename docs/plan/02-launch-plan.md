# AirSense launch plan: from sample data to real users

> Copy of the online launch plan, 26 December 2026. The live version is https://claude.ai/artifact/NzQyyEhxLubz2rATaz9Hiw. The step-by-step tasks are in `03-execution-plan.md`.

AirSense reaches real users in eight steps: new screens first, then live air, then accounts, then a small supervised pilot. No patient should rely on it before a doctor signs off the health rules.

## Where the app stands

- Every reading, person and doctor in the app is sample data. Login accepts anything, and answers stay in one browser.
- The app is built as fixed pages with no server. Live data and accounts need that setting changed.
- A corrected Urgent help screen is in [pull request 1](https://github.com/Zamila18/AirSense/pull/1).

## Start these three things now

They depend on other people, so they decide the launch date more than the code does.

- [ ] Ask a chest doctor to review the health rules, and a physiotherapist to review the exercises
- [ ] Ask the Department of Environment for direct access to its station readings
- [ ] Ask one chest clinic whether it would join a small pilot

## The eight steps

| Step | What gets built | What Zamila does | Done when |
| --- | --- | --- | --- |
| 1. New screens | Urgent help, then Today, Check-in, Plan ahead, My Breathing & Progress and Doctors, in Bangla and English, on sample data | Try each preview and say what to change | The main journey needs only the five menu items |
| 2. Live air | The server, the air data calls, storage of hourly readings, and the source and time on every number | Create the data accounts and add their keys in Vercel | An old or missing reading is never shown as current |
| 3. Accounts and database | Real sign-in, consent, private storage, and separate access for patient, doctor and admin | Create the database account | One test patient cannot open another's records |
| 4. Real features | Saved check-ins and care plans, document upload, pollution reports, doctor booking | Bring the first real doctors and check their BMDC numbers | A patient and doctor finish one full week with no sample data |
| 5. Medical sign-off | The new Danger Meter steps, action-plan step and exercise library, with a test for every rule | Take the rules to the doctor and physiotherapist | Every rule has a name and date beside it |
| 6. Reach | Chat with approved sources, Bangla voice, reminders, video calls | Approve the sources and the Bangla wording | Danger signs always open Urgent help, in chat and in voice |
| 7. Safety checks | Security review, error alerts, tested backups, offline Urgent help, data deletion | Test with about 10 people on ordinary phones | Every line of the launch gate is ticked |
| 8. Launch | Pilot release, then public website, then Android app | Run the pilot, register the business, open the Google Play account | The pilot shows no safety problem |

Steps 5 and 6 can overlap. Step 3 must finish before anyone enters real health details.

**Development version first.** On 26 December 2026 Zamila decided to build a working development version, test it, and only then launch with real people, hospitals and doctors. During development, step 4 uses test patients and test doctors. Real doctors join after the tests pass.

## Live air data

Use a real station for "now" and a computer model for "later", and never present the model as a measurement.

| Source | Use it for | Limit to know |
| --- | --- | --- |
| Department of Environment stations | The main reading at launch | Needs their permission and a way to connect |
| [OpenAQ](https://docs.openaq.org/about/terms) | Station readings while testing | Free key, one per person, and must be credited. Which Dhaka stations are current is still to be checked |
| [World Air Quality Index](https://aqicn.org/api/tos) | A second station feed while testing | Not allowed in paid apps without an agreement |
| [Open-Meteo](https://open-meteo.com/en/docs/air-quality-api) | Forecast for the next 5 days | One value covers about 45 km, so it cannot tell Mirpur from Dhanmondi. [Commercial use needs a paid plan](https://open-meteo.com/en/pricing) |
| [Google Air Quality](https://developers.google.com/maps/documentation/air-quality/coverage?hl=id) | A paid backup | Bangladesh is covered. Price and forecast coverage are still to be checked |

The area-by-area AQI numbers in the app today have no real source behind them. Until there are enough stations, show the nearest station and its distance instead. The calls and reading rules are in `05-data-and-api.md`.

## Services and costs

Building can start on free plans. Budget at least 45 US dollars a month once real patients are in, before AI, messages and paid air data. Prices were checked on 26 December 2026.

| Service | Job | Free while building | For the pilot |
| --- | --- | --- | --- |
| [Vercel](https://vercel.com/docs/plans/hobby) | Runs the website and server | Yes, but [scheduled jobs run only once a day](https://vercel.com/docs/cron-jobs/usage-and-pricing) | $20 per developer a month |
| [Supabase](https://supabase.com/pricing.md) | Database, sign-in and private files | Yes, but it pauses after a week unused and has no backups | From $25 a month, with 7 days of backups |
| [Open-Meteo](https://open-meteo.com/en/pricing) | Forecast | Yes, for non-commercial use | Paid plan. The price is not on the page |
| Claude and Google speech | Chat and Bangla voice, step 6 | Not needed yet | Depends on use |

Zamila creates these accounts, so AirSense belongs to the team. Secret keys go only in Vercel's settings and `.env.local`, never in the code or in a chat.

### Law and app stores

- **Personal data law:** the [Personal Data Protection Act 2026](https://bdadvocacy.com/legal-updates/personal-data-protection-act-2026-in-force/) already covers consent, security, breach notices and sending data abroad. Its fines are not active yet, and detailed rules are pending. Supabase and Vercel would hold data outside Bangladesh, so ask a lawyer before real people sign up.
- **Google Play:** medical apps need an [organisation account](https://support.google.com/googleplay/android-developer/answer/13634885?hl=en). Google also asks for a [health declaration, a privacy policy and a "not a medical device" statement](https://support.google.com/googleplay/android-developer/answer/16679511?hl=en), unless the app is a regulated device.
- **Telemedicine:** Bangladesh's [guideline](https://www.bmdc.org.bd/docs/BMDC_Telemedicine_Guidelines_July2020.pdf) lets AI support a doctor, but not counsel patients or prescribe.

## Launch gate

Do not invite real patients until every line is ticked.

- [ ] No sample person, doctor, hospital or reading is left in the live app
- [ ] Every air number shows its source and time
- [ ] A doctor has signed off the Danger Meter, action-plan steps and exercises
- [ ] Urgent help works in Bangla, without internet, and on a real phone
- [ ] A patient's records open only for that patient and the doctor they chose
- [ ] People can download and delete their data
- [ ] A backup has been restored once as a test
- [ ] Someone on the team gets an alert when the app or the air feed stops
- [ ] A lawyer has checked consent, the privacy policy and storage abroad
- [ ] 8 of 10 test users can say how risky today is for them and what to do

## Decisions for Zamila

| Decision | Recommendation | Needed before |
| --- | --- | --- |
| Remove report scanning, clean-up events, workplace features and public profiles from the code | Yes. They stay in the Git history | End of step 1 |
| Which language shows first | Bangla, with the switch on every screen | End of step 1 |
| Name, since another Dhaka team also has an "AirSense" | Settle it before buying a domain or opening app store accounts | Step 8 |
| How the doctor wants asthma to count in the Danger Meter | Let the medical advisor choose. Nadia at AQI 140 is "Risky" by the new steps and "Very risky" by the current formula | Step 5 |
