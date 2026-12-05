# AirSense · Build spec: "Plan a cleaner route" page

Give this whole file to Claude Code. It describes one new patient-dashboard page, its data, its logic, its design, its tests and when it is done. Suggested place in the repo: `docs/route-planner.md`.

---

## 0. Read first (rules that still apply)

1. **Work on the `dev` branch.** It holds the current app (`src/app/dashboard/*`, `src/lib/meter.ts`, `src/components/health.tsx`, DESIGN.md #1–#38). `main` is only the first skeleton.
2. **Follow `CLAUDE.md` section 0 and `DESIGN.md`.** Never commit or push on your own. Work in small steps and show the owner each one. When this file and `DESIGN.md` disagree, `DESIGN.md` wins.
3. **Round 1 competition rule: front end only.** Use hard-coded sample data only. No API calls, no routing service (OSRM, Google, Mapbox), no GPS, no backend. Everything in this spec runs in the browser from JSON files.
4. **The look comes from DESIGN.md, not from the earlier demo.** The interactive demo the owner saw (claude.ai artifact "AirSense Home", `#route`) used the old teal look. Keep its **layout and behaviour**, but draw it in today's style:
   - Ink-black `#1f2025` is the brand colour. The canvas is `#f8fafb` with white cards. The page is **light only** (#2a, #2c, #31).
   - Fonts are SF Pro / Inter for English and Anek Bangla for Bangla (#3).
   - Use **colour only where it means risk**: AQI colours on the map, level dots and pills, and the leave-time blocks. Everything else is black, white or grey (#30).
   - Show a **risk score out of 100** and plain-word levels (Good, Fine, Take care, Risky, Very risky, Stay in). Never show the effective AQI, any factors or a "%" next to the score (#36).
   - Add **no "Sample data" or "demo" pills**. The dashboard footer line already covers that (#23).
   - Keep choices as slim text pills without icons (#37).
5. **Safety rules from the super prompt (§1) and DESIGN.md #25:**
   - Never tell anyone to use medicine because the air is bad. The only medicine line allowed is "Keep your reliever inhaler with you" (only if a reliever is recorded) and "If symptoms start, follow your action plan".
   - Urgent status shows the urgent-help card and nothing else.
   - A flare can never show a level below Risky (the action-plan floor, already in `evaluateMeter`).
   - Any N95 advice carries the fixed mask note (§6.6).

---

## 1. What the page does

It answers one question: **"How do I get there breathing the least polluted air, and when should I leave?"**

The user picks a start and a destination in Dhaka, how they travel, and whether they wear a mask. The page then shows:
- the air along each route on a map
- two or three route choices, with time, distance, the air on the way and **their own risk level for the trip**
- the best hour to leave in the next 12 hours
- a few plain-words tips for this trip

The numbers use the patient's own meter (`evaluateMeter`), so Nadia (asthma) sees a higher level than a healthy adult on the same road.

---

## 2. Where it lives and how people reach it

| Item | Value |
|---|---|
| Route | **`/dashboard/route`** (new file `src/app/dashboard/route/page.tsx` that re-exports `src/screens/RouteScreen.tsx`, like Map and Forecast) |
| Query string | `?from=<English place name>&to=<English place name>`, both optional. Read it with `useSearchParams` inside a `<Suspense>` boundary, because the app is a static export |
| Default From | `state.health.homeArea`, or `"Mohammadpur"` if it is not in the route graph |
| Default To | `"Shahbagh"`. The picker shows it as **"Shahbagh (Dhaka University)"** through a landmark alias (§3.1) |
| Left navigation | **No new nav item.** It is a tool reached from the places below. Ask the owner if they want one under Map |

**Entry points to wire up:**
1. `src/components/health.tsx` → `ACTION_HREF.planRoute`: change `"/dashboard/map"` to `"/dashboard/route"`. Every "Plan a route" button in Do today then opens it. For the `avoidAreaUntil` / `avoidAreaToday` suggestions, add `?to=<that area>`.
2. `src/screens/MapScreen.tsx`: add a secondary button **"Plan a route"** in the `PageHeader` actions.
3. Home shortcuts row (`src/app/dashboard/page.tsx`): add **"Plan a route"** beside the existing shortcuts, if there is room without crowding. Ask the owner.

---

## 3. Data: new file `src/data/routes.json`

This is the sample road network between Dhaka city areas. **Node names are the English names already in `src/data/bd-locations.json`.** Take each node's position (`at`) and today's AQI from there through `placeByName()`. Never copy them into this file, so the two files always agree.

```json
{
  "_note": "Sample road network between Dhaka areas for the route planner. Illustrative: not real roads or travel times. Positions and AQI come from bd-locations.json. 'adjust' is added to the edge's AQI (negative near lakes and parks). Content for the owner to approve.",
  "roadFactor": 1.3,
  "maxDetour": 1.6,
  "maxEdges": 9,
  "hotspot": { "radiusKm": 1.0, "penalty": 20 },
  "reportNearKm": 0.8,
  "landmarks": [
    { "en": "Dhaka University", "bn": "ঢাকা বিশ্ববিদ্যালয়", "node": "Shahbagh" },
    { "en": "Farmgate bus stand", "bn": "ফার্মগেট বাসস্ট্যান্ড", "node": "Farmgate" }
  ],
  "modes": [
    { "id": "walk", "en": "Walk", "bn": "হাঁটা", "kmh": 4.5, "waitMin": 0, "activity": "lightWalk", "maskChoice": true },
    { "id": "rickshaw", "en": "Rickshaw", "bn": "রিকশা", "kmh": 8, "waitMin": 0, "activity": "openCommute", "maskChoice": true },
    { "id": "cng", "en": "CNG", "bn": "সিএনজি", "kmh": 15, "waitMin": 3, "activity": "openCommute", "maskChoice": true },
    { "id": "bus", "en": "Bus", "bn": "বাস", "kmh": 12, "waitMin": 8, "activity": "openCommute", "maskChoice": true },
    { "id": "car", "en": "Car, windows closed", "bn": "গাড়ি, জানালা বন্ধ", "kmh": 15, "waitMin": 3, "activity": "rest", "protection": "indoorsClosed", "maskChoice": false }
  ],
  "edges": [
    { "a": "Mohammadpur", "b": "Dhanmondi", "adjust": -15, "note": "lake", "en": "Dhanmondi Lake road", "bn": "ধানমন্ডি লেকের রাস্তা" },
    { "a": "Mohammadpur", "b": "Shyamoli", "adjust": 0 },
    { "a": "Mohammadpur", "b": "Farmgate", "adjust": 0 },
    { "a": "Mohammadpur", "b": "Hazaribagh", "adjust": 0 },
    { "a": "Mohammadpur", "b": "Kamrangirchar", "adjust": 0 },
    { "a": "Shyamoli", "b": "Mirpur", "adjust": 0 },
    { "a": "Shyamoli", "b": "Farmgate", "adjust": 0 },
    { "a": "Mirpur", "b": "Pallabi", "adjust": 0 },
    { "a": "Mirpur", "b": "Mohakhali", "adjust": 0 },
    { "a": "Mirpur", "b": "Savar", "adjust": 0 },
    { "a": "Pallabi", "b": "Uttara", "adjust": 0 },
    { "a": "Farmgate", "b": "Tejgaon", "adjust": 0 },
    { "a": "Farmgate", "b": "Shahbagh", "adjust": 0 },
    { "a": "Farmgate", "b": "Dhanmondi", "adjust": 0 },
    { "a": "Dhanmondi", "b": "Shahbagh", "adjust": -6, "note": "green", "en": "Past Ramna Park", "bn": "রমনা পার্কের পাশ দিয়ে" },
    { "a": "Dhanmondi", "b": "Azimpur", "adjust": 0 },
    { "a": "Hazaribagh", "b": "Azimpur", "adjust": 0 },
    { "a": "Hazaribagh", "b": "Kamrangirchar", "adjust": 0 },
    { "a": "Kamrangirchar", "b": "Lalbagh", "adjust": 0 },
    { "a": "Kamrangirchar", "b": "Keraniganj", "adjust": 0 },
    { "a": "Azimpur", "b": "Shahbagh", "adjust": 0 },
    { "a": "Azimpur", "b": "Lalbagh", "adjust": 0 },
    { "a": "Lalbagh", "b": "Sadarghat", "adjust": 0 },
    { "a": "Shahbagh", "b": "Paltan", "adjust": 0 },
    { "a": "Shahbagh", "b": "Moghbazar", "adjust": 0 },
    { "a": "Paltan", "b": "Motijheel", "adjust": 0 },
    { "a": "Motijheel", "b": "Wari", "adjust": 0 },
    { "a": "Motijheel", "b": "Jatrabari", "adjust": 0 },
    { "a": "Wari", "b": "Sadarghat", "adjust": 0 },
    { "a": "Tejgaon", "b": "Mohakhali", "adjust": 0 },
    { "a": "Tejgaon", "b": "Gulshan", "adjust": -12, "note": "lake", "en": "Hatirjheel lake road", "bn": "হাতিরঝিলের রাস্তা" },
    { "a": "Tejgaon", "b": "Moghbazar", "adjust": -8, "note": "lake", "en": "Hatirjheel lake road", "bn": "হাতিরঝিলের রাস্তা" },
    { "a": "Mohakhali", "b": "Banani", "adjust": 0 },
    { "a": "Banani", "b": "Gulshan", "adjust": 0 },
    { "a": "Banani", "b": "Khilkhet", "adjust": 0 },
    { "a": "Gulshan", "b": "Baridhara", "adjust": 0 },
    { "a": "Gulshan", "b": "Badda", "adjust": 0 },
    { "a": "Baridhara", "b": "Bashundhara", "adjust": 0 },
    { "a": "Bashundhara", "b": "Khilkhet", "adjust": 0 },
    { "a": "Khilkhet", "b": "Uttara", "adjust": 0 },
    { "a": "Moghbazar", "b": "Malibagh", "adjust": 0 },
    { "a": "Malibagh", "b": "Paltan", "adjust": 0 },
    { "a": "Malibagh", "b": "Rampura", "adjust": 0 },
    { "a": "Malibagh", "b": "Khilgaon", "adjust": 0 },
    { "a": "Rampura", "b": "Badda", "adjust": 0 },
    { "a": "Khilgaon", "b": "Motijheel", "adjust": 0 }
  ]
}
```

### 3.1 Notes on the data
- The graph has to be **connected**. Add a test that every node can reach every other node.
- **Landmarks** are extra picker entries that point to a node. Show them as "Dhaka University · Shahbagh".
- **Hotspots** come from `src/data/map.json → hotspots` (Mirpur 10 roundabout, Farmgate junction, Motijheel commercial area). A node within `hotspot.radiusKm` of a hotspot adds `penalty / 2` to each edge that touches it.
- **Reports** come from `map.json → reports` where `status !== "Resolved"`. A route "passes a report" if any of its nodes is within `reportNearKm` of one. This only adds a tag and a tip. It does not change the numbers.
- **Hourly air:** `src/data/forecast.json → hourly.points`, starting at `hourly.nowIndex` (9 AM = AQI 140). For leave hour `h` (0 to 11):

  ```
  hourRatio(h) = points[nowIndex + h].aqi / points[nowIndex].aqi
  ```

  Every edge AQI is multiplied by it. At 2 PM the ratio is 116 / 140, so that hour comes out cleanest.
- Mode speeds, waits and the car's "windows closed" factor are **illustrative**. Label them so in the JSON `_note`, ready for the owner to change.

---

## 4. Logic: new file `src/lib/routes.ts` (pure functions, no React)

```ts
export type ModeId = "walk" | "rickshaw" | "cng" | "bus" | "car";

export interface RouteEdge { a: string; b: string; km: number; aqi: number; note?: "lake" | "green"; name?: { en: string; bn: string }; }
export interface RouteOption {
  id: string;                 // nodes joined by ">"
  nodes: string[];            // English place names, start to end
  km: number;                 // 1 decimal
  minutes: number;            // whole minutes, includes waitMin
  avgAqi: number;             // length-weighted average AQI along the way at the chosen hour
  exposure: number;           // avgAqi × minutes × mode breathing factor (activity factor); used only to compare routes
  lenses: Lens[];             // why it is shown
  passesReport: boolean;
  usesLakeOrGreen: boolean;
}
export type Lens = "recommended" | "fastest" | "lowestAir" | "another";
```

### 4.1 Building the graph
- `edgeKm(a, b) = kmBetween(placeA.at, placeB.at) × roadFactor`. Use `kmBetween` from `src/lib/locations.ts`.
- `edgeAqi(a, b, h) = round(((aqiA + aqiB) / 2 + adjust + hotspotPenaltyA/2 + hotspotPenaltyB/2) × hourRatio(h))`.
- Use `localAir` / `placeByName` for each node's AQI, so it matches Home and the Map.

### 4.2 Candidate routes
1. Find the shortest distance `kmMin` with Dijkstra on `km`.
2. Enumerate simple paths from start to end by depth-first search. Prune any branch whose length is above `kmMin × maxDetour`, or that has more than `maxEdges` edges.
3. Evaluate each path for the chosen mode and hour:

   ```
   minutes  = round(km / kmh × 60) + waitMin
   avgAqi   = round(Σ(edgeKm × edgeAqi) / Σ edgeKm)
   exposure = avgAqi × minutes × activityFactor(mode)
   ```

   Take the activity factor from `risk-rules.json → activity`. It applies to how much air is breathed, not to the score.

### 4.3 Which options to show (2 or 3 cards)
1. **Recommended** = lowest `exposure`. Ties go to fewer minutes.
2. **Fastest** = lowest `minutes`, if it is a different path.
3. **Lowest air on the way** = lowest `avgAqi`, if it is a different path from both above.
4. If fewer than 2 cards are left, add **Another way**: the next-lowest `exposure` among the rest. The user should always have something to compare against when the graph allows it.
5. If one path wins more than one lens, give it every lens it won. For example, Recommended + Fastest shows as "Fastest and cleanest".
6. Show at most 3 cards, in this order: Recommended, then the others by `exposure`.

### 4.4 Personal level for a route
Use the existing engine, so all the rules (health factor, symptoms, floor, urgent) stay in one place:

```ts
evaluateMeter({
  aqi: option.avgAqi,
  profile: state.health,
  checkIn: state.todayCheckIn,
  activity: mode.activity,
  protection: mode.protection ?? chosenProtection,
  overrides: state.admin.ruleOverrides,
})
```

Show `level` (plain words from `t.health.today.words`) and `score` out of 100. If `urgent` is true, the page shows the urgent card instead of options (§6.1).

### 4.5 Best time to leave
`leaveTimes(from, to, mode, protection)` returns 12 entries, one per hour `h = 0..11`. Each entry has:
- the clock label from `forecast.hourly.points[nowIndex + h].hour`
- the Recommended route's `avgAqi` at that hour
- the personal level and score at that hour

The **best hour** is the one with the lowest score. Ties go to the earliest. With the sample data that is **2 PM** for every route.

### 4.6 Trip tips
`tripTips(option, mode, protection, meter, profile, bestHour, chosenHour)` returns up to **4** items, in this priority order (safety → protection → medicine → timing → comfort, as in `suggestions.ts`). Each item has `{ key, en, bn, source, action? }`. Put the strings in `routes.json → tips` (en + bn, `source` from the `suggestion-rules.json` sources) and fill them with `useFill`.

| Key | When | English text | Source |
|---|---|---|---|
| `flarePostpone` | health status is flare | Your breathing is not settled today. Consider putting this trip off and follow your action plan. | Your doctor |
| `postpone` | level is Very risky or Stay in | This trip is {level} for you. Put it off if it is not essential. | DoE |
| `leaveLater` | best hour ≠ chosen hour and its score is lower by a whole level, or by ≥ 10 points | Leaving at {time} makes this trip {level} instead of {levelNow}. | Forecast · action **Set reminder** (toast only) |
| `report` | `passesReport` | {category} was reported near {area}. Keep windows closed or choose another route there. | Citizen report |
| `mask` | mode has `maskChoice`, protection is not `n95`, level Risky or worse | Wear a fitted N95/KN95 for this trip. | US EPA |
| `maskSeal` | protection is `n95` | Check your N95 seal: two head straps, over the nose and under the chin. | AirNow |
| `openVehicle` | rickshaw or cng | Rickshaws and CNGs are open to traffic fumes, so your mask matters most here. | DoE |
| `bus` | bus | Sit away from the door and close the window if you can. | DoE |
| `car` | car | Keep windows closed and set the air to recirculate. | US EPA |
| `walkPace` | walk | Walk at an easy pace. Breathing hard pulls in more polluted air. | US EPA |
| `lake` | `usesLakeOrGreen` | The {roadName} has less traffic and slightly cleaner air. | Sample data note |
| `reliever` | a reliever medicine is recorded | Keep your reliever inhaler with you on this trip. | Your doctor |

**Children** (age band under 13): replace `mask` with "Keep the trip short and travel in the cleanest hour", because there is no N95 for children under 2 (super prompt §5.3). **No medicines recorded:** never show `reliever`.

---

## 5. Page layout (design plan)

### 5.1 Desktop (≥ 1024 px, inside `DashboardShell`)

```
PageHeader  eyebrow "Plan a trip" · title "Cleaner route" · subtitle "Less polluted air on the way, at the best time to leave."
            actions: ghost button "← Back" (router.back(), falls back to /dashboard)

┌──────────── Your trip (5/12) ─────────────┐ ┌───────────── Air along the way (7/12) ─────────────┐
│ From [Mohammadpur      ▾] ⇄ To [Dhaka Uni…▾]│ │  Leaflet map, fitted to the route bounds          │
│ How are you travelling?                      │ │  · every edge drawn as a thin line in its AQI     │
│ (Walk)(Rickshaw)(CNG)(Bus)(Car)              │ │    colour, 40% opacity                            │
│ Mask   (No mask)(Surgical)(Fitted N95)       │ │  · other options: grey dashed 3px                 │
│ When do you leave?                           │ │  · chosen route: white 9px casing + ink 5px line  │
│ [Now][10][11][12][1][2✓][3][4][5][6][7][8]   │ │  · area dots (existing AqiDot), start and end     │
│ "Best time: 2 PM · Risky instead of Very     │ │    with an ink ring and a "Start"/"End" tooltip   │
│  risky"                                      │ │  · hotspots (existing circles), open reports ▲    │
└──────────────────────────────────────────────┘ │  chip top-right: "Leaving 2 PM"                    │
                                                 └────────────────────────────────────────────────────┘
Route options   ┌ card ┐ ┌ card ┐ ┌ card ┐   (3 columns; 2 if only two)
For this trip   ┌ tips list (max 4) ┐  [ Start this route ]  (glaze, the one glaze on this page)
```

### 5.2 Phone (< 768 px)
One column, in this order: **Trip → Map (h-72) → Leave time → Route options (cards stacked) → Tips → Start button**. Leave time sits under the map on phones so the map is seen first. The 12 hour blocks scroll sideways in their own `overflow-x-auto` row with `scroll-snap`. The page body never scrolls sideways.

### 5.3 Components to reuse
- `Card`, `CardTitle`, `PageHeader`, `Segmented`, `Chip`, `Btn`, `BtnLink`, `Field`, `inputClass`, `Notice`, `Stagger` / `StaggerItem` from `src/components/kit.tsx`
- `useToast` from `src/components/dash.tsx`
- `aqiHex`, `LEVEL_STYLE`, `LEVEL_BN` from `src/lib/levels.ts`
- `placeName`, `placeByName`, `searchPlaces` from `src/lib/locations.ts`
- The Leaflet setup in `src/components/MapView.tsx`. Make a **new** `src/components/RouteMap.tsx` (dynamic import, `ssr: false`, same "Loading map…" placeholder) that draws `Polyline`s with react-leaflet. Don't overload `MapView`.
- `StatusPill` and the urgent-help card used on Home, from `src/components/health.tsx`

### 5.4 Trip card
- **From / To:** a combobox. Use the same pattern as `LocationPicker.tsx` if it fits, otherwise a `<select>` with `inputClass`. Options are the graph nodes plus landmarks, shown with `placeName(name, lang)`. Sort them with the home area first.
- **Swap button:** a 40 px round grey button with the `ArrowLeftRight` icon, `aria-label="Swap start and destination"`.
- If From and To are the same, show a grey `Notice`: "Pick a different destination." Then hide the options and tips.
- **Mode:** `Segmented` slim pills, text only (#37).
- **Mask:** slim pills, hidden for Car (Car shows a small grey line "Windows closed counts as protection").
- **Leave time:** 12 blocks in a row, 44 px tall.
  - Each block is filled with a **soft tint** of the patient's personal level colour for that hour, with black text. This is the same treatment as Home's Best time strip (#29).
  - The chosen hour has an ink 2px ring. The best hour has a small ink check mark.
  - Tapping a block sets the hour.
  - Below the row is one grey line: "Best time: {time} · {level} instead of {levelNow}". If the user already chose the best hour: "You picked the cleanest time today."

### 5.5 Route option card (`button`, `aria-pressed`)
- White card, rounded 1.5rem, soft shadow. When selected it gets a 2 px ink ring. On hover it lifts by 2 px (respect reduced motion).
- **Row 1, lens pills** (grey, with the hairline edge from #31): "Recommended" (ink fill, white text) · "Fastest" · "Lowest air on the way" · "Another way". Add a pill "Passes a report" if needed (grey with a small red dot; red is allowed only as that dot, #30), and "Lake road" if needed.
- **Row 2:** "via Dhanmondi" (the middle nodes, translated). If there are no middle nodes, show "Direct".
- **Row 3, three stats:**
  - `44 min` "travel"
  - `6.6 km` "distance"
  - `131` "AQI on the way", with an AQI colour dot
- **Row 4:** a level pill in the level colour with the plain word ("Very risky"), plus "Risk score 72/100" in ink. **No effective AQI.**
- **Row 5, one grey line comparing it to the recommended route:**
  - on the recommended card, compared with the next option: "30% less polluted air than via Farmgate"
  - on other cards: "45% more polluted air than the recommended route" or "5 min faster than the recommended route"

### 5.6 Map styling
- **Tiles:** the same OSM tiles and attribution as `MapView`.
- **Edge colours:** `aqiHex(edgeAqi)` at 40% opacity, weight 4. This is the only colour on the map besides the dots (#30).
- **Chosen route:** a white casing (weight 9) under an ink `#1f2025` line (weight 5). Animate it drawing in with `stroke-dashoffset` over 600 ms when the route changes (skip with reduced motion).
- **Other options:** grey `#a4a7ad`, dashed `6 6`, weight 3. Clicking one selects it.
- **Fit bounds** to the union of all shown options, with 32 px padding.
- **Legend** under the map: "Chosen route · Other options · Road colour = AQI · ▲ Pollution report", in grey text, using `Legend` from `dash.tsx`.

### 5.7 Tips card and Start
- Use the same row style as **Do today**: grey pill rows with the hairline edge, a black icon, one sentence, and the source in the row's tooltip (#34). Optional action buttons stay grey and secondary.
- If any N95 tip is shown, add the fixed mask note in small grey text (§6.6).
- **"Start this route"** is the primary button with the `.glaze` class. It saves `plannedTrip` in the demo store (§7) and shows a dark toast: "Trip saved. We'll remind you 15 minutes before {time}." No real notification is sent.

### 5.8 Bangla
- Every string comes from `en.json` / `bn.json` under a new `route` section, or from `l(en, bn)` for one-off text.
- Digits go through `useNum`, place names through `placeName`, and mode names and road names from `routes.json`.
- Small labels keep normal letter-spacing in Bangla (#28).

### 5.9 Accessibility
- The map container has `role="img"` and an `aria-label` that names the chosen route, for example "Route from Mohammadpur to Shahbagh via Dhanmondi, 44 minutes, Very risky for you". Below it, a visually hidden list repeats the options.
- The hour blocks are buttons with `aria-pressed` and labels like "Leave at 2 PM, Risky for you".
- Colour is never the only cue: every level has its word and every AQI has its number.
- Keyboard order follows the screen order: trip, map, options, tips.

---

## 6. States

1. **Urgent** (`meter.urgent`): show only the Home urgent-help card ("Open urgent help", red, #30). Hide options, map interactions, tips and Start. Tasks and points are already paused by the store.
2. **Flare:** works as normal, but `flarePostpone` is the first tip and every level is floored at Risky by `evaluateMeter`.
3. **No profile / skipped questions:** works with health factor 1.0. Show the existing "This meter may underestimate your risk. Complete your profile" line under the options when `mayUnderestimate` is true.
4. **Same From and To,** or **no path** (a node outside the graph): a grey `Notice` with what to do next.
5. **Home area outside Dhaka** (e.g. Sylhet): From falls back to Mohammadpur, with a grey line "Route planning covers Dhaka city areas for now."
6. **Mask note** (fixed text, required with any N95 advice): "Choose a fitted mask with two head straps. If you have heart or lung disease, ask your doctor before using one. Not for children under 2."

---

## 7. Store change (small)

In `src/lib/demo-store.tsx` add, with `INITIAL_STATE.plannedTrip = null`:

```ts
plannedTrip: { from: string; to: string; via: string[]; mode: ModeId; hour: string; level: LevelId } | null;
```

Optional (ask the owner): Home's **Your plan today** card shows one line, "Trip to Shahbagh at 2 PM via Dhanmondi". It is hidden while urgent help is showing.

---

## 8. Tests: `src/lib/routes.test.ts` (Vitest, run with `npm test`)

Table-driven, like `suggestions.test.ts`. Use the sample data as it is in the repo.

1. **Graph:** every node in `routes.json` exists in `bd-locations.json`. The graph is connected. There are no duplicate edges.
2. **Mohammadpur → Shahbagh, rickshaw, now:**
   - Recommended is `Mohammadpur > Dhanmondi > Shahbagh`, and it is also the fastest, so it carries both lenses.
   - At least one more card is shown, and one of the cards goes via Farmgate.
3. **Mirpur → Shahbagh, rickshaw, now:**
   - Fastest is `Mirpur > Shyamoli > Farmgate > Shahbagh`.
   - Lowest air on the way is `Mirpur > Shyamoli > Mohammadpur > Dhanmondi > Shahbagh`.
   - The two are different cards.
4. **Mirpur → Motijheel, rickshaw, now:**
   - Recommended goes via Dhanmondi and Shahbagh.
   - Fastest goes via Mohakhali, Tejgaon, Moghbazar, Malibagh and Paltan.
5. **Hotspot penalty:** any route through Farmgate has a higher `avgAqi` than the same route with the penalty set to 0.
6. **Best hour:** for any route, `leaveTimes` puts the lowest score at **2 PM** (forecast 116).
7. **Personal level:**
   - Nadia (health factor 1.50, no check-in) on Mohammadpur → Shahbagh by rickshaw with no mask now: the level is **Very risky**.
   - At 2 PM it is **Risky**.
   - A healthy adult (1.0) on the same trip at 2 PM is **Take care**.

   Check these against the engine and update the expectations only if the rules files changed.
8. **Safety:**
   - A flare never gives a level below Risky.
   - An urgent check-in returns `urgent: true` and no tips.
   - No tip ever contains "take" + a medicine name.
   - `reliever` never appears for Rafiq (no medicines).
   - N95 tips are never shown for the child profile.
9. **Exposure order:** for every shown pair, Recommended's `exposure` is ≤ the other's.

After a test run fails, re-run only the failing file while fixing it.

---

## 9. Files to create or change

| File | Change |
|---|---|
| `src/data/routes.json` | **New**: network, modes, landmarks, tips (§3, §4.6) |
| `src/lib/routes.ts` | **New**: graph, candidates, options, leave times, tips (§4) |
| `src/lib/routes.test.ts` | **New**: tests (§8) |
| `src/components/RouteMap.tsx` | **New**: Leaflet map with edges, options and chosen route (§5.6) |
| `src/screens/RouteScreen.tsx` | **New**: the page (§5) |
| `src/app/dashboard/route/page.tsx` | **New**: `export { default } from "@/screens/RouteScreen";` |
| `src/components/health.tsx` | `ACTION_HREF.planRoute` → `/dashboard/route` (+ `?to=` for area tips) |
| `src/screens/MapScreen.tsx` | "Plan a route" button in the header |
| `src/lib/demo-store.tsx` | `plannedTrip` (§7) |
| `src/locales/en.json`, `bn.json` | New `route` section |
| `DESIGN.md` | Add one row recording the owner's decisions about this page, after the owner approves it |

---

## 10. Out of scope for Round 1 (Phase 2 notes only)

- Real road routing (OSRM or similar), live traffic, GPS position, turn-by-turn directions
- Live station data and real forecasts
- Real reminders or push notifications
- Bus route numbers and schedules

Write these in `docs/` as a short Phase 2 note. Don't write any code for them.

---

## 11. Ask the owner before building

1. Should the page have its own item in the left navigation, or only the entry points in §2?
2. Should the Home shortcut "Plan a route" be added?
3. Is "Dhaka University" the right default destination for Nadia (she is a student in Mohammadpur)?
4. Should the mode speeds and the car's "windows closed" protection stay as written, or be changed?
5. Should Home's **Your plan today** card show the saved trip (§7)?

Build with the defaults in this file while waiting, and change them after the owner answers.

---

## 12. Definition of done

- [ ] `/dashboard/route` works on a 360 px phone and on desktop, with no sideways page scroll.
- [ ] Changing From, To, mode, mask or hour updates the map, cards, levels and tips at once.
- [ ] The numbers come from `evaluateMeter`, so the profile, check-in and admin rule overrides all apply.
- [ ] The page has no teal, no effective-AQI numbers, no factors on screen and no sample pills. Colour appears only where it means risk.
- [ ] Safety rules hold: urgent first, flare floor, no medicine because of air, N95 note present, no N95 for children.
- [ ] English and Bangla are complete, with Bangla digits.
- [ ] `npm test` passes, including `routes.test.ts`. `npm run build` (static export) passes. ESLint is clean.
- [ ] Every "Plan a route" button in the app opens this page.
- [ ] The owner has reviewed it before anything is committed.

---

## 13. As built (5 Dec 2026)

The page follows this spec. Where it differs, this is why.

**The owner's answers to §11**
1. No left-menu item. The page opens from Do today's "Plan a route" and from the Map page's "Plan a route" button (patients only; the organization map has no button).
2. No Home shortcut.
3. The default destination is **Dhaka University** (Shahbagh). The picker shows landmarks as "Dhaka University · Shahbagh", with the home area first ("Mohammadpur · Home").
4. Mode speeds, waits and the car's "windows closed" protection stay as written. They are marked illustrative in `routes.json`.
5. Home's **Your plan today** card shows the saved trip in one line ("Trip: Dhaka University at 2 PM via Dhanmondi"), linking back to the planner. It is hidden while urgent help is showing.

**Roads follow real streets (owner, 5 Dec 2026: "the routes will follow the main roads, lanes")**
- The first build drew each road as a straight line between two area centres, so lines crossed buildings. Each of the 46 roads now has its street shape in `src/data/route-roads.json`, traced **once** from OpenStreetMap with the FOSSGIS routing server (OSRM). The owner chose this over hand-placed points. The app still calls no routing service: the shapes are static sample data.
- The bicycle profile was used, because cycle rickshaws are pedal vehicles and it keeps off the elevated expressway. Mirpur–Savar uses the car route on the Dhaka–Aricha highway, because bicycles are sent round the Aminbazar bridge. Each area's map point is where it meets its nearest ground-level road (not an expressway, flyover or footbridge).
- **Distances are street lengths** (owner's choice). `roadFactor` (straight line × 1.3) is gone; km and minutes come from the traced streets.
- Where a route passes an area whose point is down a side street, the out-and-back stretch is cut, and the area's dot sits on the drawn line.

**Differences from the spec**
- **Test 4 (§8), after the street lengths.** For Mirpur → Motijheel the streets a rickshaw can take from Shahbagh to Paltan are 5 km, not the 3.4 km a straight line × 1.3 gave. The way by Dhanmondi and Shahbagh now breathes more air in all, so the recommended way is the fastest one, by Mohakhali and the Hatirjheel lake road. The way by Dhanmondi and Shahbagh is the "Lowest air on the way" card. Tests 2, 3, 6 and 7 hold with street lengths.
- **Test 2 (§8).** The rules in §4.3 pick "Another way" by the next-lowest exposure. For Mohammadpur → Shahbagh that is via Dhanmondi and Azimpur (exposure about 10,900), not via Farmgate (over 11,000). The test follows the rules.
- **Best hour ties.** Risk scores are whole numbers, so two hours can tie (Mirpur → Motijheel: 1 PM and 2 PM both score 72). A tie goes to the cleaner air, then to the earlier hour, which keeps 2 PM as the best time (§8 test 6).
- **No small notes (DESIGN.md #43).** Two grey lines were left out: "Windows closed counts as protection" under Car, and "Route planning covers Dhaka city areas for now" (§6.5). From still falls back to Mohammadpur. Kept: the N95 mask note, the "may underestimate" line, the best-time line and the toasts.
- **Map styling (§5.6).** On the coloured street tiles, the AQI roads at 40% and the light grey dashes could not be seen. The route map's street tiles are grey instead, so the air is the only colour on it (DESIGN.md #30). The roads are drawn at 75% opacity, weight 5. Other options are dark grey (`#6b6d71`) dotted lines, weight 4. Fit-bounds padding leaves room for the Start and End labels.
- **Leave-time blocks (§5.2, §5.4).** The 12 blocks sit in two rows of six on every screen, so they fit a 360 px phone without scrolling sideways. The first block reads "Now".
- **Map semantics (§5.9).** The map is a `figure` with an `aria-label` naming the chosen route, and a visually hidden caption listing every option. `role="img"` would have hidden the zoom buttons from screen readers.
- **Strings (§5.8).** One-off strings use `l(en, bn)`. Mode, landmark, road and tip texts come from `routes.json`.
- **Store (§7).** `plannedTrip.hour` is the leave hour as a number, 0–23.
- **Reports the admin hid** are left out of the map, the "Passes a report" pill and the report tip.
