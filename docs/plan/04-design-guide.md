# Design guide: the new AirSense screens

Pictures are in `screens/`, with every word in `screens/screen-text.md`. The live designs are at https://claude.ai/artifact/EVCfyEPZN451vsNwU3fwDV.

Follow the pictures for order, wording and layout. Build with the parts already in the code, not by copying pixel sizes.

## 1. What each picture shows

| Picture | Screen | Build in task |
| --- | --- | --- |
| `01-today-desktop.png` | Today, computer | 2.2 |
| `02-today-phone-bangla.png` | Today, phone, with the bottom menu | 2.1, 2.2 |
| `03-checkin-popup-phone.png` | Daily check-in pop-up | 2.3 |
| `04-reminder-phone.png` | Lock-screen reminder. It names no illness | 7.4 |
| `05-checkin-desktop.png` | Check-in, with the advice after "Uncomfortable" | 2.3 |
| `06-plan-ahead.png` | Week, route, other areas, report pollution | 2.4 |
| `07-my-breathing-progress.png` | The four-part plan page | 2.5 |
| `08-doctors.png` | Booking, sharing, family, documents | 2.6 |
| `09-urgent-help-phone.png` | Urgent help | 0.2 |
| `10-doctor-exercise-plan.png` | The doctor builds and follows exercises | 5.3 |
| `11-exercise-guide-phone.png` | The guided exercise | 5.3 |
| `12-exercise-done-phone.png` | After the exercise, and missed days | 5.3 |
| `13-ask-airsense-phone.png` | Chat and voice answer | 7.1, 7.2 |
| `14-voice-route-phone.png` | The voice suggests a route | 7.3 |
| `15-on-the-way-phone.png` | Turn-by-turn guide, for the later Android app | After launch |

## 2. Where the pictures are not right

Do these instead of what the picture shows:

- **Hospitals (09):** the three hospital names and distances are invented. Use the map search from pull request 1.
- **Language switch (02, 03, 09, 11 to 15):** the phone pictures leave it out. Zamila decided that it is on **every** screen, so add it.
- **Maps (06, 15):** the map did not load in these pictures. Use the map component in `src/components/RouteMap.tsx`.
- **"0of 7 done" (07):** there should be a space.
- **"Closed windows help only a little" (01):** Zamila has not approved this wording and a doctor has not checked it. Mark it as unsigned.
- **"One level up" (01):** it is true only after phase 6. Until then explain the current formula.
- **"Department of Environment station" (01):** show the real source of the reading.
- **People, dates, prices, AQI values and doctors** in every picture are samples.

## 3. Which rule wins

`DESIGN.md` holds decisions from the hackathon. These have changed since:

| `DESIGN.md` | Now |
| --- | --- |
| #5 Side drawer on phones | A bar at the bottom of the phone with five items and words |
| #9 English first | Still open. Bangla first is recommended. Ask Zamila before changing it |
| #12, #13 Static export | A server on Vercel, from task 3.1 |
| #15 Demo sign-in only | Real sign-in, from task 4.3 |
| #23 One "Sample data" line | Keep it while sample data is shown. Then change it to the development-version line |
| #24 Long sign-up questions | Four questions, the rest later in Profile |
| #29 Order of Home | The order in task 2.2 |
| #32, #33, #35, #38, #45 Events | Leaving the app, after Zamila's final yes |
| #36 Risk score out of 100 | Leaving the app. Show the level in words |
| #39 Report scan | Leaving the app. People upload the real document instead |
| #46 Profiles people can see | Leaving the app, after Zamila's final yes |

Everything else in `DESIGN.md` still applies, above all #30 (colour rule), #37 (slim choices) and #43 (no small notes).

## 4. Look

| Thing | Value |
| --- | --- |
| Main black | `#1f2025` for main buttons, the chosen menu item and icons |
| Page | `#f8fafb`, with white cards |
| Quiet fill | `#f2f4f6` with a thin edge |
| Urgent red | Only Urgent help, danger, delete and form errors |
| Card corners | About 24 px, soft shadow |
| Buttons | Fully rounded. One black main button for each card, others white with an edge |
| Fonts | Inter for English, Anek Bangla for Bangla. Both are already set up |

Risk colours, already in `src/lib/levels.ts`:

| Level | English word | Bangla word | Colour |
| --- | --- | --- | --- |
| `safe` | Good | ভালো | `#39d121` |
| `low` | Fine | চলবে | `#bfe14f` |
| `moderate` | Take care | সাবধান | `#fae385` |
| `high` | Risky | ঝুঁকি | `#f4a238` |
| `severe` | Very risky | খুব ঝুঁকি | `#e81f25` |
| `emergency` | Stay in | ঘরে থাকুন | `#84001f` |

The words are in `health.today.words` in `src/locales/en.json` and `bn.json`. If a word there differs from the picture, keep the file and tell Zamila.

## 5. Rules for every screen

- **One main action.** The person should know what to press first.
- **Words before numbers.** The level and the action are big. AQI is small and under "Why this level?".
- **Text at least 16 px** for reading and **buttons at least 44 px high**.
- **A colour always has a word** beside it.
- **Works at 360 px wide** and at 200% text size, with no sideways scrolling.
- **Keyboard and screen reader:** real buttons and links, a visible focus ring, a label on every icon button.
- **Less motion** when the phone asks for it.
- **Four states for every live part:** loading, ready, nothing yet, and failed. The failed state says what still works.

## 6. Words

| Say | Not |
| --- | --- |
| Risky for you today | Your effective AQI is 210 |
| Go between 1 and 3 PM | Pollution is lower in the afternoon |
| No recent reading | Error 502 |
| Keep your reliever with you | Take your inhaler, the air is bad |
| Not done, too tired | You failed your task |

Use everyday Bangla, not translated English. New Bangla sentences need a native reader's check, so list them for Zamila at the end of each task.
