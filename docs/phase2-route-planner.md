# Cleaner route: Phase 2 notes

**Status:** documentation only. Round 1 is a static front-end mockup with sample data. Nothing here is built until the Round 1 gate is passed.

## What Round 1 shows

`/dashboard/route` ("Cleaner route"), described in `docs/route-planner.md`.

| Part | Where |
|---|---|
| Sample road network: 31 Dhaka areas, 46 roads, landmarks, travel modes and trip tips | `src/data/routes.json` |
| Each road's street shape and length, traced once from OpenStreetMap (static; the app calls no routing service) | `src/data/route-roads.json` |
| Route search, the air along each way, leave times and tips (pure functions) | `src/lib/routes.ts`, tested in `src/lib/routes.test.ts` |
| The map | `src/components/RouteMap.tsx` |
| The page | `src/screens/RouteScreen.tsx` |
| The saved trip | `plannedTrip` in `src/lib/demo-store.tsx`, shown on Home's "Your plan today" |

The person's own level for a trip comes from the same engine as Home (`evaluateMeter`), so the health profile, today's check-in, the flare floor, urgent help and the admin's rule overrides all apply.

## Out of scope for Round 1

- **Live road routing.** Round 1 draws 46 sample roads along street shapes traced once from OpenStreetMap. Phase 2 would route any start and end live with a routing engine (for example OSRM), with real travel times and turn-by-turn directions.
- **Live traffic and GPS.** The start would come from the device's position, with the person's consent, and travel times would follow live traffic.
- **Live air data.** Road AQI would come from station readings and the real hourly forecast, not from area averages scaled by the sample forecast.
- **Real reminders.** "Start this route" and "Set reminder" would schedule a push notification 15 minutes before the leave time. Round 1 only saves the trip and shows a toast.
- **Bus routes.** Bus route numbers, stops and schedules.

No code is written for these in Round 1.
