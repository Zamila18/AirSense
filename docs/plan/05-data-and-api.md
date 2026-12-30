# Data and API guide

Proposals for the development version. Things marked **check** were not proven yet, so test them before you build on them.

## 1. Rules for every reading

1. Reject a value that is negative, impossible or unchanged for many hours.
2. Up to **2 hours** old is `fresh`. More than 2 and up to **6 hours** is `old`, shown with its time.
3. After 6 hours it is `missing`. Say "No recent reading" and give no Danger Meter level from air.
4. If one source fails, try the next station source. A computer model may fill the gap only with the word "estimate".
5. Symptoms and Urgent help work when there is no air data at all.

The 2 and 6 hours are proposals. **Check** them against how often the stations really update. Starting limits for tests: reject PM2.5 below 0 or above 1,000 µg/m³, and a value that is exactly the same for 6 hours or more.

## 2. Sources, in this order

| Order | Source | Key | What we know |
| --- | --- | --- | --- |
| 1 | Department of Environment | Agreement | Not available yet. Leave room for it |
| 2 | OpenAQ v3 | `OPENAQ_API_KEY` | Without a key it answers "Unauthorized" (tested 26 December 2026). **Check** which Dhaka stations are current |
| 3 | World Air Quality Index | `WAQI_TOKEN` | The public `demo` token returned **Shanghai** when asked for Dhaka. Always check that the station in the answer is in Bangladesh. Not for paid apps |
| 4 | Open-Meteo | None | Worked on 26 December 2026. A computer model of about 45 km, so it is one value for the city. Always an "estimate". Free only for non-commercial use |

The US Embassy station that the old sample data names stopped sharing its readings in March 2025. Do not use its name.

A request that worked:

```text
https://air-quality-api.open-meteo.com/v1/air-quality?latitude=23.7639&longitude=90.3589&current=pm2_5,pm10,us_aqi&hourly=pm2_5,us_aqi&past_days=1&forecast_days=5&timezone=Asia/Dhaka
```

It returned hourly values for one past day and five days ahead. Open-Meteo's own `us_aqi` moved very slowly while PM2.5 changed a lot between day and night, so it does not show the cleanest hours. **Work out AQI from PM2.5 ourselves** and use one method everywhere.

## 3. From PM2.5 to AQI

US EPA limits, in force since 6 May 2024 ([fact sheet](https://www.epa.gov/system/files/documents/2024-02/pm-naaqs-air-quality-index-fact-sheet.pdf)):

| PM2.5, µg/m³ | AQI |
| --- | --- |
| 0.0–9.0 | 0–50 |
| 9.1–35.4 | 51–100 |
| 35.5–55.4 | 101–150 |
| 55.5–125.4 | 151–200 |
| 125.5–225.4 | 201–300 |
| 225.5 and above | 301 and above |

- Cut PM2.5 to one decimal place first, then use a straight line inside each row, then round.
- **Check** the row above 300 and the formula in the [official rule](https://www.law.cornell.edu/cfr/text/40/appendix-G_to_part_58) before writing it, and test both ends of every row.
- "Now" uses the EPA NowCast, a 12-hour average in which recent hours count more. Take the formula from an EPA document, not from memory. If too many recent hours are missing, return `missing`.
- For the hours of a forecast, use each hour's PM2.5 and call it a forecast.
- Many websites still use the older limits, so their AQI can differ from ours for the same PM2.5.

## 4. AirSense's own calls

The browser calls only these. Every answer has the source and time. Errors never include a key or an outside address.

### `GET /api/air?area=Mohammadpur`

`area` is a place name from `src/data/bd-locations.json`. An unknown name returns 400.

```json
{
  "area": "Mohammadpur",
  "status": "fresh",
  "kind": "station",
  "pm25": 51.6,
  "aqi": 141,
  "source": "OpenAQ",
  "station": "Example station",
  "distanceKm": 4.2,
  "measuredAt": "2026-12-26T21:00:00+06:00"
}
```

- `status`: `fresh`, `old` or `missing`. With `missing`, `pm25`, `aqi` and `measuredAt` are `null`.
- `kind`: `station` or `estimate`. With `estimate`, `station` and `distanceKm` are `null`.
- The values above are an example, not a real reading.

### `GET /api/forecast?area=Mohammadpur`

```json
{
  "area": "Mohammadpur",
  "kind": "estimate",
  "source": "Open-Meteo",
  "madeAt": "2026-12-26T22:00:00+06:00",
  "days": [
    {
      "date": "2026-12-27",
      "low": 118,
      "high": 176,
      "cleanest": { "from": 13, "to": 16 },
      "parts": [{ "id": "morning", "low": 150, "high": 176 }]
    }
  ]
}
```

- Parts are `morning` 6–11, `midday` 11–13, `afternoon` 13–17, `evening` 17–21, `night` 21–6.
- The free forecast covers five days, but the design shows seven. Show only the days that exist. Never fill a day with a guess.
- The 30-day risk calendar has no real source. Hide it in live mode.

### `GET /api/health`

Returns only `{ "ok": true }`, to test the server (3.1). No sign-in.

### Calls that need sign-in

| Call | Does |
| --- | --- |
| `POST /api/check-ins` | Saves today's answer, returns the new level and whether to open Urgent help |
| `GET /api/plan` | The person's own plan, tasks and exercises |
| `POST /api/exercise-sessions` | Saves one of the five records |
| `POST /api/documents`, `DELETE /api/documents/:id` | Private upload and real delete |
| `GET /api/doctors`, `POST /api/bookings` | Free times and a booking |
| `POST /api/reports` | Saves a pollution report and returns a tracking number |
| `POST /api/assistant` | Ask AirSense. The danger check comes first and works without sign-in. Then an answer with its sources, or "I don't know" (7.1d) |
| Approve or reject a proposal | The person's yes or no to a ticket or a reply. The address is chosen in 7.1g |

For each one: check who is signed in on the server, check every field, limit repeated calls, and never trust a user id sent by the browser.

## 5. Tables

| Table | Main columns | Who can read | Who can write |
| --- | --- | --- | --- |
| `profiles` | user id, role, name, language, area, age group | Self | Self, but never the role |
| `consents` | user id, kind, text version, given at, withdrawn at | Self | Self, add only |
| `health_profiles` | user id, conditions, medicines, action plan, best peak flow | Self, linked doctor | Self |
| `emergency_contacts` | user id, name, phone | Self | Self |
| `care_links` | patient, doctor, started, ended | Both people | Patient starts and ends it |
| `check_ins` | user id, date, answer, symptoms, peak flow, oxygen, note, level, rules version | Self, linked doctor | Self |
| `care_plans`, `plan_tasks`, `task_entries` | patient, doctor, goal, tasks, done or reason | Self, linked doctor | Doctor writes the plan, patient writes entries |
| `exercises`, `exercise_plans`, `exercise_sessions` | library, amount, five kinds of record | Self, linked doctor | Doctor writes the plan, patient writes sessions |
| `documents` | owner, name, date, file path, share with doctor | Self. The doctor only if shared | Self |
| `doctors`, `doctor_slots`, `bookings` | BMDC number, checked at, times | Everyone sees checked doctors. A booking is seen by its two people | Doctor sets times, patient books |
| `pollution_reports` | sender, type, place, photo, status | Sender. The city team through a view **without the sender** | Sender adds, city team changes the status |
| `air_readings` | station, source, PM2.5, measured at, saved at | Everyone | Server only |
| `access_log` | who opened which patient's record, when | Admin, and the patient for their own | Server only |

### Tables for Ask AirSense

Steps 7.1c to 7.1g of `07-ask-airsense.md` create these.

| Table | Main columns | Who can read | Who can write |
| --- | --- | --- | --- |
| `kb_documents`, `kb_passages` | id, title, language, audience, sources, status, approved by and when, text | Patients: approved patient documents. Staff: approved patient and staff documents. Visitors: nothing. In development, test accounts may also read drafts | The load script only |
| `assistant_chats`, `assistant_messages` | owner, text, time. Messages are deleted after 30 days | Owner only | Server, for the owner. The owner can delete |
| `assistant_usage` | tokens, cost, time, result. Never the question or the answer | Staff and admin | Server only |
| `assistant_settings` | off switch, limits | Staff and admin | Admin only, and logged |
| `action_proposals` | exact text, state, who must approve, expires after 24 hours | The person who must approve | Server saves it. Only that person approves or rejects |
| `action_log` | who, what, when, result | Staff and admin | Server adds only. Nobody can edit it |
| `support_tickets`, `ticket_replies` | patient, text, state, who approved it | The patient for their own, and staff | Server only, after a person approves |

### Rules for every table

- Turn on row-level security for every table in the same migration that creates it.
- Files go in a **private** storage area with links that stop working after a few minutes.
- Two people must not get the same time: use a unique rule in the database, not only a check in the code.
- Save `rules_version` with each level, so a doctor can see which rules made it.
- Deleting an account removes the person's rows **and** files.

## 6. Sign-in

- Use `@supabase/supabase-js` and `@supabase/ssr`, following the [current guide](https://supabase.com/docs/guides/auth/server-side/creating-a-client).
- Next.js 16 uses `proxy.ts`, not `middleware.ts`. With a `src` folder it goes in `src/proxy.ts`.
- On the server, trust `getClaims()`. Do not trust `getSession()` there, because it does not check that the cookie is real.
- `SUPABASE_SECRET_KEY` skips every privacy rule. Use it only on the server, only where nothing else works, and never for a normal page.

## 7. Names of the keys

They are listed in `.env.example`. Copy that file to `.env.local` and fill it in on your own computer. In Vercel, add the same names under **Settings > Environment Variables**, with separate values for Preview and Production. A name that starts with `NEXT_PUBLIC_` is visible to everyone.

## 8. Privacy checks before each merge

- No health detail, name or phone number in logs, error messages or web addresses
- No key in the code: search the change for `key`, `secret` and `token`
- Tested as a visitor, as the wrong patient, as an unlinked doctor and as the right person
- The app still opens with every key missing
