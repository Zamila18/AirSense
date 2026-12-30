# Progress

Claude Code updates this file in every task. Tick a task only when its "Done when" line in `03-execution-plan.md` is true.

**Next task:** 7.1a

## Phase 0. Set up
- [x] 0.1 Add this pack to the repository
- [x] 0.2 Merge pull request 1, after trying the call and text buttons on a phone

## Phase 1. Safe basics
- [x] 1.1 One check-in that saves everything
- [x] 1.2 No conflicting advice
- [ ] 7.1a Danger words in the chat, without AI (a step of 7.1, done early)
- [ ] 1.3 Both languages on every patient page

## Phase 2. New screens
- [ ] 2.1 Menu, header and language switch
- [ ] 2.2 Today
- [ ] 2.3 Check-in and the daily pop-up
- [ ] 2.4 Plan ahead
- [ ] 2.5 My Breathing & Progress
- [ ] 2.6 Doctors
- [ ] 2.7 Remove approved features (needs Zamila's final yes)

## Phase 3. Live air
- [ ] 3.1 Give the app a server
- [ ] 3.2 Air library, with tests first
- [ ] 3.3 Air and forecast calls
- [ ] 3.4 Connect the screens
- [ ] 3.5 Keep hourly readings (after phase 4)
- [ ] 3.6 Optional: our own Dhaka forecast model (after 3.5)

## Phase 4. Accounts and database
- [ ] 4.1 Connect Supabase
- [ ] 4.2 Tables and privacy rules
- [ ] 4.3 Real sign-in
- [ ] 4.4 Consent and four sign-up questions
- [ ] 4.5 Move saved answers to the database
- [ ] 4.6 Test accounts

## Phase 5. Real features
- [ ] 5.1 Check-ins from phone to doctor
- [ ] 5.2 Care plan
- [ ] 5.3 Exercises
- [ ] 5.4 Health documents
- [ ] 5.5 Booking
- [ ] 5.6 Pollution reports

## Phase 6. Danger Meter by clear steps
- [ ] 6.1 New rules beside the old ones
- [ ] 6.2 Pages for the medical advisor
- [ ] 6.3 Switch over (needs the signed document)

## Phase 7. Reach
- [ ] 7.1 Chat with approved sources. Steps are in `07-ask-airsense.md`. 7.1a is in phase 1
  - [ ] 7.1b The documents
  - [ ] 7.1c Search
  - [ ] 7.1d Answers from the server
  - [ ] 7.1e The chat screen
  - [ ] 7.1f The test runner
  - [ ] 7.1g Human approval
  - [ ] 7.1h The staff page
  - [ ] 7.1i Try to break it
  - [ ] 7.1j Try it with people
- [ ] 7.2 Bangla voice
- [ ] 7.3 Voice route guide
- [ ] 7.4 Reminders
- [ ] 7.5 Video call
- [ ] 7.6 Family

## Phase 8. Test, then launch
- [ ] 8.1 Development test
- [ ] 8.2 Safety work
- [ ] 8.3 Try it with about 10 people
- [ ] 8.4 Tick the launch gate
- [ ] 8.5 Pilot, then launch

## Health rules waiting for a doctor's sign-off

All of them. No doctor has signed any rule yet. New in task 1.1, in `src/lib/checkIn.ts`:

- "Very bad" shortness of breath or chest tightness opens Urgent help.
- After "I'm safe now", the app asks again. Only a new answer can end the urgent card.
- Oxygen below 70 or peak flow below 50 is not saved. The app asks the person to check the number or get urgent help.

New in task 1.2, in `src/lib/outdoor.ts`:

- Outdoor activity is offered only up to "Take care". From "Risky" up, only the choice at home is offered. A danger sign stops both.
- The level is worked out for a light walk or the chosen activity if it is harder, with no mask, closed windows or purifier. The level at rest is checked too, and the safer one wins.
- Today uses the worse of the AQI now and the AQI at the planned hour, with today's check-in. A later day uses the forecast for its own hours, without today's symptoms.
- In a flare, no exercise line is shown.

New in the small fix after 1.2, in `src/lib/dayWords.ts`:

- The carry reminder names a mask when outdoor activity is not OK today. It names the reliever, if one is in the health answers, from "Take care" up.
- The tomorrow line shows only when the Tomorrow card says "Risky" or above.
- Under 13, a mask is never named. A child with no reliever gets no line.
- No carry reminder shows while urgent help is on or with a danger sign.
- With a mask, windows closed or a purifier picked on Home, the reminder leaves the level out.

## Found, not fixed yet

- The mask picked on Home is not saved, so the Plan page still shows the level without it.
- There are two medicine lists. "Do today" and the carry reminders use the health answers. The "Prescribed medicines" list on Profile is not linked to them, so removing an inhaler only there does not remove it from the reminders.
- The "Carry reminders" switch on Profile does nothing.
- In a flare, Home says "your level won't go below High". "High" is an old level name.

## Log

| Date | Task | What changed | Checked | Not checked |
| --- | --- | --- | --- | --- |
| 26 Dec 2026 | 0.1 | Plan pack added by pull request 2 | Git log: `64509da`, merged in `8637105` | |
| 26 Dec 2026 | 0.2 | Urgent help fix committed by Zamila in `2a380d2` and merged by pull request 3. Zamila says pull request 1 was closed | Git log: `551f906` | No record here of the call and text buttons being tried on a real phone |
| 26 Dec 2026 | 1.1 | One check-in on Home, the Check-in page and Urgent help. It saves every answer, and adds danger signs, dust or smoke, and a note. "I'm safe now" asks again. Very low readings show a warning | Lint, 513 tests and build. In Edge at 360 px and 1280 px, in both languages: same level on both pages, reload, urgent answers, overflow and console errors | A real phone, a screen reader, and the new Bangla wording by a reader. The rest of the Check-in page is still English (task 1.3) |
| 30 Dec 2026 | Plan only | Added `07-ask-airsense.md` and its 69 test questions, steps 7.1a to 7.1j, optional task 3.6, and the live-mode rules for the calendar and the week | Compared `07-ask-airsense.md` with the code and corrected four facts in it | No app code changed, so lint, tests and build were not run. AI and Voyage prices, web links and the Bangla in the questions |
| 30 Dec 2026 | 1.2 | One rule, `src/lib/outdoor.ts`, decides if outdoor activity is OK. Home, the sapling card, activities, exercise advice, best time, events and two chat answers follow it. Later events say they use a forecast. One question for the doctor added to `06-decisions.md` | Lint, 543 tests (30 new) and build. In Edge at 360 px and 1280 px, in both languages, with five sample people: advice, overflow and console errors. The parent pages have the same words as before | A real phone, a screen reader, and the new Bangla wording by a reader. The chat answers were not opened in the browser. Older text on the plan pages is still English (task 1.3) |
| 30 Dec 2026 | Small fix after 1.2 | The carry reminders, the tomorrow line in "Do today" and the line under Home's headline now follow the person's own card (`src/lib/dayWords.ts`). The fixed sample reminders are gone. Zamila approved new words in one old test | Lint, 576 tests (33 new) and build. In Edge at 360 px and 1280 px, in both languages: Home and the Plan page with nine sample people, and Home with a mask, windows closed and a purifier. Overflow and console errors. The parent home page has the same words as before | A real phone, a screen reader, and the new Bangla wording by a reader |
