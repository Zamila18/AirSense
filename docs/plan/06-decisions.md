# Decisions, history and open questions

This is the handover from the planning chat on claude.ai, 26 December 2026. Add new decisions at the top of section 1 with a date.

## 1. Decided by Zamila

- **30 Dec 2026:** Hide the 30-day calendar in live mode (task 3.4). It has no real source.
- **30 Dec 2026:** The week forecast shows only days that have real data.
- **30 Dec 2026:** Add optional task 3.6, our own Dhaka PM2.5 forecast model. Split the data by date, never randomly. Use it only if it beats both Open-Meteo and "tomorrow is like today".
- **30 Dec 2026:** Do step 7.1a (danger words) right after task 1.2.
- **26 Dec 2026, waiting for a doctor's sign-off:** After "I'm safe now", ask "How is your breathing now?" with the three check-in buttons. Keep the urgent card until the person answers. The app never lowers the level by itself.
- **26 Dec 2026, waiting for a doctor's sign-off:** Oxygen below 70 or peak flow below 50 is not saved and does not open Urgent help by itself. Show "Please check this number. If it is correct, get urgent help now", with a link to Urgent help.
- **26 Dec 2026, waiting for a doctor's sign-off:** "Very bad" shortness of breath or chest tightness opens Urgent help, the same as "Very hard".
- **26 Dec 2026:** The one check-in uses three scales, with no tick boxes. The breathing question includes chest tightness and shortness of breath. Headache can go in the note.
- **26 Dec 2026:** Build a working development version first and test it. Launch with real people, hospitals and doctors only after that.
- **26 Dec 2026:** Build in VS Code with Claude Code. Zamila makes every commit and pull request.
- **26 Dec 2026:** Five menu items: Today, Check-in, Plan ahead, My Breathing & Progress, Doctors.
- **Keep:** the chat assistant (with approved sources), doctor list, booking and video calls, pollution reports from any citizen, and every My Breathing & Progress feature.
- **Add:** Bangla voice for older people, a voice route guide, the doctor's exercise plan with tracking and a video for each exercise, an English and Bangla switch on every screen, the AQI range in the week forecast, a daily check-in pop-up with a reminder, and upload of health documents that the app never reads by itself.
- **Take out:** report scanning, clean-up events and workplace features. Before the code is deleted, explain each one and get a final yes.
- **Danger Meter:** clear steps, not one multiplied number.
- **Name:** AirSense, not "AirSense BD".
- **Design:** black, white and grey, colour only for risk, red only for urgent, no small notes. More in `DESIGN.md`.

## 2. Still open

| Question | Recommendation | Blocks |
| --- | --- | --- |
| Final yes to delete the removed features and public profiles, reporter names and the score out of 100 | Yes | Task 2.7 |
| Which language shows first | Bangla | Task 2.1 |
| Vercel and Supabase as the services | Yes, both can start free | Task 4.1 |
| Which roles does the first database version have? | Patient (called "user" in the code today), doctor, staff and admin. Parent, institution and org stay on sample data for now. Do not remove any page | Task 4.2 |
| Claude or OpenAI for Ask AirSense | Claude Sonnet 5.6. Compare with Haiku 5.5 in 7.1f | Step 7.1d |
| Voyage as a second AI service | Yes, only for search | Step 7.1c |
| Which doctor checks the danger words and the health documents (h01 to h06) | The medical advisor from task 6.2 | Real patients |
| Where "information" ends and "advice" begins | The advisor and a lawyer decide | Real patients |
| Sending questions to AI companies outside Bangladesh | Ask the lawyer from task 8.4 | Real patients |
| Sign-off for the three check-in rules of 26 Dec 2026 in section 1 | The doctor decides | Task 8.4 |
| At AQI 140 a healthy adult now gets only indoor choices all day, even if 1 to 3 PM is cleaner. Is this too strict? | Keep the strict rule until the doctor answers | Task 8.4 |
| Who is the medical advisor, and who checks the exercises | A chest doctor and a physiotherapist | Tasks 6.2, 5.3 |
| How much asthma counts: "Risky" or "Very risky" for Nadia at AQI 140 | The doctor decides | Task 6.3 |
| Keep the name, since another Dhaka university team has an "AirSense" | Decide before a domain or app store account | Task 8.5 |
| A lawyer to check consent and storage outside Bangladesh | Before real people sign up | Task 8.4 |

## 3. What has been done

- **Pull request 1** (open on 26 Dec 2026): Urgent help in both languages, real call and text links, an add-contact form, map search in place of invented hospitals, and two date-translation bugs. 480 tests, lint and build passed. Checked in a browser at 360 px in Bangla. **Not** tried on a real phone.
- **No live data code exists yet.** No server, account or database work has started.
- **Air sources tested by hand:** Open-Meteo works without a key. OpenAQ and the World Air Quality Index need keys. Details are in `05-data-and-api.md`.

## 4. Facts found on the way

- The hackathon's code freeze ended on 21 December 2026, so server code is now allowed.
- The app shows a different AQI for each Dhaka area, but no real source is behind those numbers.
- `indoorsClosed: 0.6` in `src/data/risk-rules.json` treats closed windows as a 40% cut. Research in Dhaka homes suggests this is too much. The plan proposes testing about 15%, and a doctor must agree.
- Pull requests had no automatic checks before this pack. `.github/workflows/check.yml` adds them.
- AI may support a doctor in Bangladesh, but may not counsel patients or prescribe ([BMDC guideline](https://www.bmdc.org.bd/docs/BMDC_Telemedicine_Guidelines_July2020.pdf), section 7.4).

## 5. Links

- Improvement plan: https://claude.ai/artifact/RESPnJscNV3rKP7Uq5yjwJ
- Launch plan: https://claude.ai/artifact/NzQyyEhxLubz2rATaz9Hiw
- Screen designs: https://claude.ai/artifact/EVCfyEPZN451vsNwU3fwDV
- Research review: https://claude.ai/artifact/HAa9qZt2WADm9reeLaJbgL
- Code: https://github.com/Zamila18/AirSense (`dev` is the main working branch)
- Current site: https://air-sense-alpha.vercel.app

The claude.ai links open for Zamila. Claude Code in VS Code may not be able to open them, so the copies in this folder are what it should use.
