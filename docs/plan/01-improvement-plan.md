> Copy of the online improvement plan, taken 26 December 2026. The live version is https://claude.ai/artifact/RESPnJscNV3rKP7Uq5yjwJ. If the two differ, Zamila decides which is right.

# AirSense improvement plan: simpler, usable by anyone, backed by research

2026-12-26 · Zamila

AirSense should do one job very well: **tell each person, in seconds, whether today’s air is safe for them and what to do about it.** This plan cuts the patient app from nine menu items to five screens. It also adds a Bangla voice, real doctor care and a tracked exercise plan.

See the planned screens in the [app preview](https://claude.ai/artifact/EVCfyEPZN451vsNwU3fwDV). The preview and this plan are designs. The real app has not been changed yet.

**In this plan:** 1. Where we are now · 2. Five screens · 3. What goes and stays · 4. Danger Meter · 5. Exercise plan · 6. Bangla voice · 7. Fix first · 8. Usable by anyone · 9. Research · 10. AI and data · 11. Order and testing · 12. Launch and earning · 13. Sensors

## 1. Where we are now

### Decided

- **Keep:** the chat assistant with RAG, pollution reports from any citizen, all My Breathing & Progress features, and Doctors as its own menu item.
- **Add:** a Bangla voice assistant for older people, a voice route guide, a doctor’s exercise plan with tracking, a daily check-in pop-up, and upload of health documents.
- **Language:** an English and Bangla switch on every screen.
- **Change:** the Danger Meter uses clear steps, not one multiplied number.
- **Take out:** report scanning, clean-up events and workplace features.

### Still to decide

- [ ] Give the final yes to remove the features in section 3 from the app’s code
- [ ] Choose which language shows before someone uses the switch: Bangla or English
- [ ] Choose a medical advisor to approve every health rule, starting with the Danger Meter
- [ ] Choose a doctor and a physiotherapist to approve the exercise library
- [ ] Start the voice route guide with Google Maps, and build our own Android guide later
- [ ] Keep or change the name, because a university team in Dhaka also has a project called AirSense (section 13)

## 2. The new app in five screens

A normal day should take under a minute. The person opens Today, reads one word and up to three actions, taps how they feel, and leaves. On exercise days, the doctor’s exercise is one more card with one Start button.

The menu becomes a bar at the bottom of the phone, with a word under every icon.

A **বাংলা | English** switch stays at the top of every screen, including Urgent help. One tap changes all text, the Listen button and the voice assistant. The app remembers the choice.

### Daily check-in pop-up

The first time someone opens the app each day, a pop-up asks “How is your breathing today?” One tap answers it.

- **As usual:** the check-in is saved, and the pop-up does not return that day.
- **Uncomfortable:** the app shows the action-plan step and asks for symptoms.
- **Very hard:** Urgent help opens at once.
- **Later:** the pop-up closes, and the app reminds the person once more.

If nobody has checked in by the person’s usual time, the phone shows one notification. It needs the person’s permission and never names an illness on the lock screen. The Urgent help button stays visible above the pop-up.

**Doctors** get one page per patient: the plan, exercises done, check-ins beside the air, and anything urgent. **Schools** get one daily answer: go ahead, move indoors or reschedule. A teacher confirms it before parents are told.

### Health documents

On the Doctors screen, people can upload reports from earlier doctors, prescriptions, X-rays and other health papers. They can take a photo or choose a PDF, then add a name and date.

- **The app stores the document and does not read values from it.** Nothing in it changes the Danger Meter unless a doctor confirms it.
- **The patient chooses who sees it.** Each document has its own switch for sharing with the doctor.
- **The doctor opens it before or during the call,** beside the 30-day summary.
- **The patient can delete it at any time.** Files need private, encrypted storage and clear consent before real use.

## 3. What goes, what merges and what stays

A review of 36 health apps in Bangladesh found that clutter was the most common design problem ([Islam 2020](https://doi.org/10.1186/s12911-020-1033-3)). A feature stays only if it helps someone know today’s risk, act on it, or follow a doctor’s plan.

### Remove

| Feature | What it does today | Why remove it |
| --- | --- | --- |
| Report scanning | A patient photographs a test report and the app fills in values. It is a simulation: every photo gives the same sample values. | It could show numbers that are not the patient’s. People upload the report instead, and a doctor reads it. |
| Clean-up events | Organisations post clean-ups or tree planting, and people tap “Interested”. | It doesn’t help someone breathe safely today, and it can bring people near dust and smoke. |
| Workplace features | A sample factory checks outdoor work against the air and sees “I feel unwell” alerts. | Employers could misuse health information. Workers can use the personal app. |
| Public profiles and people search | Users can find and open each other’s profiles. | They expose people who may be ill. |
| Names on pollution reports | The city team can see who sent a report. | Someone could face pressure for reporting a polluter. The report itself stays. |
| Risk score out of 100 | Home shows the AQI, a score, a gauge and a level word together. | They compete. Keep the level word, and put the numbers under “Why?”. |

### Merge

| Today | Becomes |
| --- | --- |
| Home check-in and diary | One check-in |
| Forecast, map and route planner | One “Plan ahead” screen |
| Today, Progress, Activities and Day-30 tabs | One My Breathing & Progress page in four parts: do today, see how you are doing, review with your doctor, and extras |
| Parent account | A “Family” option, so one person can look after a child or an older parent |
| Six kinds of account | People and families first, with simple pages for doctors and schools. Admin stays internal. |
| Up to 23 sign-up questions | Four: language, area, age group and any breathing condition, with consent |

### Keep and improve

| Feature | What it is today | What it needs |
| --- | --- | --- |
| Chat assistant | A button that gives prewritten answers in Bangla or English | RAG, so it answers from approved health sources and shows them |
| Doctor listing, booking and video calls | Sample doctors and a placeholder call screen | Real doctors with checked BMDC numbers, real booking and a real call |
| Pollution reports | A form for type, photo, place and note, with a tracking ID. Nothing is sent yet. | Delivery to a named city team, with the reporter’s name hidden |
| My Breathing & Progress | A 30-day plan with a goal, 7 daily tasks, levels, checkpoints, questions, a check-up, activities and points | Clear order, tasks that open the right screen, and the tracked exercises in section 5. Activities and points become optional, and never send anyone outside on a risky day. |

## 4. Danger Meter

The Danger Meter turns the area’s air into one personal level. It uses fixed rules that a doctor can check, not AI.

### How the level is set

| Step | Rule | Why |
| --- | --- | --- |
| 1. Air | Use the last 12 hours of PM2.5, with recent hours counting most. Take off the mask or indoor benefit, then convert to AQI. | The US [NowCast](https://19january2021snapshot.epa.gov/sites/static/files/2018-01/documents/nowcastfactsheet.pdf) weights hours this way. Masks and rooms filter particles, not an index. |
| 2. Health | People at risk move up one level. Their doctor can change this. | It is easy to explain and to check. |
| 3. Symptoms | The action plan sets a lowest possible level for the day. | Clean air should not hide a flare. |
| 4. Trips | Compare PM2.5 × breathing rate × minutes. Use this for trips only. | Adults breathe about [6 times more air in moderate activity](https://19january2021snapshot.epa.gov/sites/static/files/2015-06/documents/efh_highlights_chap6.pdf) than sitting. In [Milan](https://doi.org/10.1016/j.envint.2026.110629), walkers’ inhaled dose was 4.7 times that of car users. |
| 5. After bad air | Keep asking about breathing for two days, without raising the level. | Breathing effects [can last beyond 24 hours](https://www.gov.uk/government/publications/advice-given-to-the-air-quality-information-system-aqis-review-steering-group/working-paper-2-lag-structures-for-short-term-exposures-to-air-pollution-for-health-outcomes). |
| 6. Learning | After about 30 check-ins, show the doctor the person’s pattern. The doctor decides any change. | AI is not ready to set the level. One [asthma prediction dataset](https://doi.org/10.1038/s41597-023-02241-9) has only 22 people. |

### The word people see

| AQI | Most people | People at risk |
| --- | --- | --- |
| 0–50 | Good | Fine |
| 51–100 | Fine | Take care |
| 101–150 | Take care | Risky |
| 151–200 | Risky | Very risky |
| 201–300 | Very risky | Stay in |
| 301 and above | Stay in | Stay in |

**Example:** the AQI is 140, which is “Take care”. Nadia has asthma, so she moves up one level to “Risky”.

The app’s current code still multiplies the AQI by health, symptoms, activity and protection. It gives Nadia 140 × 1.5 = 210, or “Very risky”. The medical advisor must decide which result is right for patients like her.

[Canada](https://www.canada.ca/en/environment-climate-change/services/air-quality-health-index/about.html), the [UK](https://www.gov.uk/government/publications/health-effects-of-air-pollution/health-advice-for-the-daily-air-quality-index-daqi) and [Google](https://developers.google.com/maps/documentation/air-quality/health-recommendations) also show one air level and then change the advice for people at risk. Our one-level rule and the 30 check-ins are proposals, not tested rules.

### Safety rules

- Danger signs, very low peak flow or low oxygen skip the calculation and open Urgent help.
- A flare can never show a level below “Risky”, even when the air is clean.
- A missing check-in never raises the level. The app asks for one instead.
- Every level shows the station and the time of the reading. An old reading is labelled as old.

## 5. Exercise plan from the doctor

Today the care plan has one line, “Breathing practice (10 min)”. The patient can tick it, say why it was missed, or ask a question. The new plan shows how to do the exercise, times it, and checks whether it helps.

### How the doctor designs it

1. **Check the person first.** Record condition, symptoms, other illnesses, and a starting score such as the Asthma Control Test.
2. **Pick one or two exercises** from an approved library, such as pursed-lips breathing, belly breathing, easy walking or sit-to-stand.
3. **Set the amount:** minutes, days a week, time of day, and how breathless is acceptable.
4. **Teach it on the video call.** The patient shows it back, and the doctor can add a video to watch again at home. The plan starts only after the doctor marks “technique checked”.
5. **Choose a review day.** The doctor then makes it easier, keeps it, or moves it up.

### What the patient does

The patient presses Start on the Today screen. A Bangla voice guides each breath, and a circle grows and shrinks with it. At the end, the app asks how breathless they are and whether anything felt wrong.

### Exercise videos

The doctor can add one suggested video to each exercise. It can be a short recording of their own, a file, or a video from the approved library.

- **The patient sees “Watch the doctor’s video” above the exercise.** They can replay it before they press Start.
- **Keep it short and in Bangla,** with captions, and let people save it for weak internet.
- **Watching is not the same as doing.** The app shows the doctor that the video was opened, but only the exercise itself counts as done.
- **Only a doctor or physiotherapist can add a video.** Use only videos they made or have permission to share.

### How the app records it

| Record | When it is used | What the doctor sees |
| --- | --- | --- |
| Done with guide | The guided session played to the end | Minutes and breathlessness score |
| Marked by patient | Done without the phone, then ticked | Shown separately, as self-reported |
| Partly done | Stopped early | Minutes done and the reason |
| Not done | The patient picks a reason, such as too tired or no time | The reason, never a blame message |
| Paused for safety | Worse symptoms, or no approved indoor choice on a bad-air day | Not counted as missed |

Even a finished session does not prove the technique was right. The doctor should watch the exercise again at each review.

### How to help people keep going

- **Start small** and tie it to a daily habit, such as after evening tea.
- **Remind once, then stop.** Family can help if the patient agrees.
- **Act on missed days.** After three missed sessions, the app asks why, offers a shorter one and tells the doctor. After a poor week, the clinic phones.
- **Show progress simply:** “4 of 5 this week”, with no points and no streaks.

### Safety rules

- Never offer an exercise during an attack. “Very hard to breathe” opens Urgent help.
- Exercises never replace inhalers, and the app never changes a medicine.
- Stop for [chest pain, dizziness, feeling clammy, more wheeze or great tiredness](https://www.uhb.nhs.uk/media/akrhz3bx/pi-physiotherapy-pulmonary-rehabilitation-keep-on-moving-your-how-to-guide.pdf), then follow the action plan.
- On risky-air days, outdoor walking changes to an indoor exercise the doctor already approved.
- Missed exercise never raises the Danger Meter.

### Why it should help

- **Home exercise suits Bangladesh.** In a [Khulna study](https://doi.org/10.7189/jogh.15.04002), 44 of 51 people finished at least 70% of an eight-week home programme. Staff phoned when video calls failed. This team could be a pilot partner.
- **Guided video can work.** In a [UK trial of 655 adults with asthma](https://doi.org/10.1016/S2213-2600%2817%2930474-5), a DVD and booklet improved quality of life as much as face-to-face teaching. Lung function did not change.
- **Breathing exercises have limits.** A [Cochrane review](https://doi.org/10.1002/14651858.CD001277.pub4) found better quality of life, but no clear change in asthma symptoms.
- **Movement matters too.** In a [trial of 54 people with asthma](https://doi.org/10.1016/j.jaip.2020.06.042), more people improved with aerobic training than with breathing exercises.
- **A tick alone is weak proof.** In a [knee exercise study](https://doi.org/10.2519/jospt.2018.8275), diaries showed 25% more exercise than hidden sensors did.

To see if it helps in AirSense, compare the start with day 30 and week 8. Use the Asthma Control Test, breathlessness, reliever use, and a walk or sit-to-stand test at the clinic. The review days and the three-session rule are proposals.

## 6. Bangla voice: assistant and route guide

### Chat and voice assistant

A large “Talk” button helps older adults and people who read little. The assistant repeats what it heard before answering. It answers from approved health sources, today’s reading and the doctor’s plan. It must not diagnose or change medicine.

Danger signs such as “I can’t breathe” open Urgent help and the 999 button at once, in chat and in voice.

### Voice route guide

Google Maps already offers [Bangla voice navigation in Bangladesh](https://futurestartup.com/2019/07/16/google-introduces-new-google-maps-features-for-bangladesh/). AirSense adds the choice of the cleaner route and the person’s own risk.

1. **Ask.** The person taps Talk and says “ঢাকা বিশ্ববিদ্যালয় যাব, কোন রাস্তা ভালো?” (“I’m going to Dhaka University, which road is best?”)
2. **Confirm.** The assistant repeats the place and asks how they are travelling.
3. **Suggest.** It names one route, the time and the air: “Go by Dhanmondi Lake. 58 minutes by rickshaw, and 18% less pollution than the Azimpur way.”
4. **Agree.** The person says yes, asks for the other route, or asks for a better time to leave.
5. **Guide.** It speaks each turn before it comes, and warns of worse air ahead.

The AirSense planner chooses the route. The assistant only reads it out, and never makes up a road or a turn.

### Build the route guide in two steps

1. **Suggest by voice, then open Google Maps** with [stops along the way](https://developers.google.com/maps/documentation/urls/get-started). This works from the website and needs no Google key. Google draws the final path, so it may differ slightly from ours.
2. **Guide inside an Android app.** Browsers [stop location updates](https://bugzilla.mozilla.org/show_bug.cgi?id=1653549) in the background, while Android apps [can keep guiding](https://developers.google.com/maps/documentation/navigation/android-sdk/background-location-usage). The free routing software [Valhalla](https://github.com/valhalla/valhalla) has a [Hindi file](https://github.com/valhalla/valhalla/blob/master/locales/hi-IN.json) of about 345 short phrases but no Bangla one, so we would translate them.

### Safety rules

- If the trip is “Stay in” for this person, say so first and offer a better time.
- Danger signs spoken at any moment stop the guide and open Urgent help.
- The person should never need to type or read while moving.
- Ask before using location, use it only during the trip, and don’t store the path.
- When the signal or air data is missing, say so. Don’t guess.

Today’s route planner uses a small sample road map and sample air. It needs real streets and live readings before anyone follows it outside.

## 7. Fix these problems first

These problems are in the current `dev` version, seen on a small phone set to Bangla.

| Problem today | Why it matters | Fix |
| --- | --- | --- |
| Urgent help is in English even in Bangla mode. “Emergency contact notified” appears although no message is sent. | Someone who can’t breathe may not understand it, or may believe help is coming. | Translate it fully. Replace the button with a real call or a ready-written text message. |
| Ten patient screens still have English-only text, including the care plan, diary, reports and map. | Many people will be unable to use them. | Translate every screen that stays. |
| There are two check-ins. The longer diary form doesn’t change the risk result, and it drops the symptoms, peak flow and note. | A person can report feeling worse and get the same advice. | Keep one check-in, and save every answer. |
| The app can say “stay home” and “plant your sapling this afternoon” on the same day. | Conflicting advice is unsafe and loses trust. | Offer planting outdoors only on safer days, and a home choice on other days. Let one set of rules give all advice. |

## 8. Usable by anyone

In April–June 2026, 75.1% of households had a smartphone, while 89.6% of people used a mobile phone ([BBS survey, Dhaka Tribune](https://www.dhakatribune.com/business/420730/bbs-survey-66%25-of-population-own-a-mobile-phone)). A smartphone app alone will leave people out.

| Who | What to build |
| --- | --- |
| People who read little | A “Listen” button that reads today’s advice in Bangla, and the voice assistant. Always pair a colour with a word and a face. |
| Older adults | One main action per screen, text of at least 16 px, and [buttons at least 44 px high](https://www.w3.org/WAI/WCAG22/Understanding/target-size-enhanced.html). Today, text of 12 px or smaller appears about 350 times in the code. |
| People without a smartphone | Family profiles first. Then test a daily text message or voice call. |
| People with weak internet | Show the last advice with its time, and keep Urgent help working offline. |
| People with low vision or colour blindness | Test with a screen reader and at 200% text size. Never use colour alone. |
| People worried about privacy | Allow use without an account. Ask for health details only with a plain reason, and offer “delete my data”. |

### Words to use

- **Say “Risky for you today”.** Put “AQI 140” and “PM2.5” under “Why?”.
- **Give the action first.** “Walk between 1 and 3 PM” is better than “Pollution is lower in the afternoon”.
- **Use everyday Bangla.** Ask people who are not on the team to read each sentence back in their own words.

## 9. What the research adds

These findings change the advice without adding menu items. They are in order of expected value, which is our judgement.

| Finding | What to add | Screen |
| --- | --- | --- |
| Only 5 of 53 asthma apps let people store their action plan ([Robinson 2024](https://doi.org/10.2196/47295)). Alerts helped in one trial ([Zhang 2026](https://doi.org/10.1016/j.rmed.2026.108668)) and went with more emergency visits in another study ([Lyons 2016](https://doi.org/10.1136/jech-2016-207222)). | On a risky day, show the exact step from the person’s own doctor-approved plan. Send one alert a day at most, then an all-clear. | Today, My Breathing & Progress |
| Most outdoor PM2.5 changes also reached inside 17 Dhaka homes ([Saha 2025](https://doi.org/10.1016/j.atmosenv.2024.120945)). | Stop treating a closed window as a 40% cut in risk. Test about 15%, and suggest one clean-air room and no indoor smoke. | Today |
| The US Embassy’s public air feed stopped in March 2025 ([TBS](https://www.tbsnews.net/bangladesh/environment/us-embassy-monitoring-halt-air-quality-monitoring-crisis-may-deepen)). | Use Department of Environment stations, and say “no recent reading” when there is none. | Today |
| Child pneumonia in Dhaka peaked two days after exposure ([Sherris 2021](https://doi.org/10.1016/j.envpol.2021.118073)). | Keep asking “how is your breathing?” for two days after bad air. | Check-in |
| Dhaka air was dirtier at night than by day in early results from 69 sites ([Khan 2024](https://doi.org/10.5194/egusphere-egu24-138)\*, conference abstract). | Show the cleanest hours from real hourly readings. Don’t assume evenings are better. | Today, Plan ahead |
| Children’s peak flow fell the day after higher PM2.5 ([Tasmin 2019](https://doi.org/10.1097/EDE.0000000000001012)\*). | One chart: yesterday’s air beside today’s peak flow, for the doctor. | My Breathing & Progress |
| On polluted days, only 10% of people surveyed in Delhi and Dhaka managed an hour of activity, against 45% on good days ([Bwire 2026](https://doi.org/10.1371/journal.pgph.0005382)). | Offer an indoor activity before cancelling. | School page |
| Asthma visits rose about 4.5% for each 1°C fall ([Kabir 2021](https://doi.org/10.3390/ijerph18030890)). | A “turning colder” tip for adults with asthma, without changing their risk level. | Plan ahead |

**What not to claim:** digital tools for COPD improved quality of life in a review of 17 trials, but did not clearly reduce hospital or emergency visits ([Zhuang 2025](https://doi.org/10.2196/76323)\*). Say AirSense helps people act on their plan, not that it prevents attacks.

\* Not read in full. For the papers in section 5, and the Milan and asthma dataset papers in section 4, only the PubMed abstracts were read. The full evidence is in [AirSense: what Bangladesh air quality research says to change](https://claude.ai/artifact/HAa9qZt2WADm9reeLaJbgL).

## 10. AI, data and automation

Use AI for talking and sorting, and fixed doctor-approved rules for risk. [Bangladesh’s telemedicine guideline](https://www.bmdc.org.bd/docs/BMDC_Telemedicine_Guidelines_July2020.pdf) (section 7.4) says AI may support a doctor but may not counsel patients or prescribe.

### Which model and data go where

| Part of the app | Model or method | Data |
| --- | --- | --- |
| Danger Meter | Fixed rules, no AI | Official air reading, profile, check-in |
| Exercise plan | Recorded Bangla audio, a timer and fixed rules, no AI | The doctor’s plan and the patient’s sessions |
| Air forecast | A small forecasting model such as XGBoost | [Government station data 2012–2025](https://data.mendeley.com/datasets/hwmzyh5w4w/1) (open, CC BY 4.0) and weather |
| Chat and voice answers | [Claude Sonnet 5.6](https://platform.claude.com/docs/en/about-claude/pricing) with RAG, and the cheaper Haiku 5.5 for simple sorting | Approved health pages, today’s reading, the doctor’s plan |
| Bangla speech | Google [speech-to-text](https://docs.cloud.google.com/speech-to-text/docs/languages?hl=en) and [voice](https://docs.cloud.google.com/text-to-speech/docs/gemini-tts) | The person’s voice, not stored |
| Route guide | Routing software finds the way, and AI only does the talking | OpenStreetMap roads and air along the way |
| Pollution reports | Claude suggests the type from the photo, and the person confirms | The photo and place |

We estimate each chat answer would cost under 2 US cents. Bangladesh is on Claude’s [supported list](https://platform.claude.com/docs/en/api/supported-regions).

### Where the air readings come from

All readings in the app are sample data today. Ask the Department of Environment for direct access first. The World Air Quality Index feed [lists one of its Dhaka stations](https://aqicn.org/data-platform/api/A538612/), which is useful for testing. Its terms [ban use in paid apps](https://aqicn.org/api/tos) without an agreement. Open-Meteo weather needs a [paid plan](https://open-meteo.com/en/pricing) for commercial use.

### What to automate

| Task | What happens |
| --- | --- |
| Daily check-in | A pop-up at the first open of the day, and one reminder if it is missed |
| Patient alerts | One message on a risky day, then an all-clear |
| Follow-up | “How is your breathing?” for two days after bad air |
| Exercise plan | One reminder, and a note to the doctor after three missed sessions |
| Doctor bookings | Confirmation, a reminder and the call link |
| New clinics and schools | Interest form, demo, follow-up, invoice |
| Pollution reports | Grouped by area without names, and sent to the city team |

Urgent help must never depend on any of these tools.

### Which tools

| Tool | Use it? | Why |
| --- | --- | --- |
| n8n | Yes | Free on our own server, or [€20 a month](https://n8n.io/plans). Patient data can stay with us. |
| WhatsApp messages | Yes, with consent | About [$0.004 per service message](https://www.useinvent.com/whatsapp-pricing/bangladesh). Marketing messages cost about $0.07. |
| Google Cloud | Yes | It offers Bangla speech both ways. [AWS credits](https://aws.amazon.com/startups/credits) for startups are an alternative. |
| Make | Marketing only | About [$9 a month](https://www.digitalapplied.com/blog/zapier-vs-make-vs-n8n-2026), but data passes through their servers. |
| MCP | Later | It lets AI assistants read AirSense. Start with public air data only, never patient data. |
| Zapier | No | About $20 a month, and not for patient data. |
| GoHighLevel | No | [$97 a month](https://www.gohighlevel.com/pricing?rd=1), plus $297 for health data. Too much for a pilot. |

Prices were checked on 26 December 2026.

## 11. Order of work and testing

1. **Make it safe and clear.** Fix the four problems in section 7. Done when a Bangla-only user can use Urgent help and the check-in without assistance.
2. **Make it small.** Remove and merge the features in section 3, and build the five screens. Done when the main journey needs no other screen.
3. **Make it true.** Connect real air readings, with their source and time. Done when old or missing readings are never shown as current.
4. **Make it personal.** Add the new Danger Meter steps, the action-plan step, the two-day follow-up, the exercise plan, and real booking and video calls. Done when the medical advisor has signed off each rule.
5. **Make it reach everyone.** Add Listen, Family, offline use, the chat and voice assistant, and the voice route guide. Then test text messages or calls.

For the exercise plan, start with two exercises, Bangla audio, a timer and the five records. Then add the doctor’s builder and weekly view, and missed-day help last.

### Test with people

Test with about 10 people before adding anything new. Include an older adult, someone who reads little, a parent, and people with asthma or COPD. Use an ordinary low-cost phone and give no help. Someone having a breathing emergency should never be part of a test.

| Ask them to | Target |
| --- | --- |
| Say how risky today is for them, and what they would do | 8 of 10 correct within 30 seconds |
| Check in | 9 of 10 finish within 20 seconds |
| Find Urgent help | 10 of 10 within 5 seconds |
| Find the best time to go out tomorrow | 8 of 10 without help |
| Start and finish a guided exercise | 8 of 10 without help |
| Rate the app on the System Usability Scale | Average of 70 or more, the “acceptable” mark used in [Islam 2020](https://doi.org/10.1186/s12911-020-1033-3) |

Except for the usability score, these are starting targets chosen for this plan. If a target is missed, simplify that screen and test again.

### Measure in the pilot

- Whether people follow the advice and finish their exercises
- How their asthma control changes, and whether emergency visits rise
- Which best matches symptoms and peak flow: the new Danger Meter steps, the current formula or plain AQI

Get consent and ethics approval first.

## 12. Launch and earning

Keep the app free for people, and let clinics and schools pay. A person’s risk level and Urgent help should never sit behind a payment.

1. **Make it real.** Finish steps 1 to 4 in section 11.
2. **Run a website pilot.** Start with one chest clinic, two schools and about 200 people.
3. **Register the business.** Online payments through SSLCommerz need a [trade licence](https://sslcommerz.com/onboarding-requirements/). Setup costs [Tk 25,500, then about 2.5% per payment](https://sslcommerz.com/pricing/).
4. **Publish on Google Play.** Health apps need an [organisation account](https://support.google.com/googleplay/android-developer/answer/13634885?hl=en), not a personal one.
5. **Get legal advice.** Ask about consent under the [Personal Data Protection Act 2026](https://bdadvocacy.com/legal-updates/personal-data-protection-act-2026-in-force/), and whether AirSense must register as [medical software](https://rapath.github.io/bd/classification/software-ivd/).

| Who | What they get | Price to test |
| --- | --- | --- |
| People | Danger Meter, check-in, route guide, Urgent help | Free |
| Families | Extra profiles and family alerts | Tk 99 a month |
| Clinics | Patient page, exercise plans and follow-up | Tk 100–150 per active patient a month, plus 10–20% of video consultations |
| Schools | Daily go-ahead check and parent messages | Tk 3,000–8,000 a month |

These prices are our own estimates. Ask the pilot clinic and schools before fixing them. [ICT Division grants](https://thefinancialexpress.com.bd/youth-and-entrepreneurship/how-to-get-a-government-grant-of-up-to-tk-50-million-for-your-startup) can also help at the idea stage.

Never sell health data or show adverts based on someone’s illness.

## 13. Later: sensors and IoT

AirSense should use sensor readings, but it should not start by building a sensor network. Dhaka teams have already built devices. The papers below do not describe turning a reading into safe advice for one patient, and that is the part AirSense can add.

| Source | What it built or found | What AirSense can take from it |
| --- | --- | --- |
| [Shahduzzaman 2025](https://doi.org/10.1109/spicscon69221.2025.11504048)\* (conference) | PM2.5 sensors with GPS on Dhaka public buses, with forecasts and hotspot detection. | Route and hotspot data for Plan ahead. This project is also called AirSense. |
| [Al Mahim 2024](https://doi.org/10.1109/i2ct61223.2024.10544206)\* (conference) | A low-cost portable device from Independent University, Bangladesh that measures PM1, PM2.5, PM10, temperature and humidity. | The right list of measurements for a school or clinic device. |
| [Khan 2024](https://doi.org/10.5194/egusphere-egu24-138)\* (conference abstract) | Low-cost sensors at 8 fixed and 61 rotating Dhaka sites. | Local readings matter, and evening advice needs its own reading. |
| [Saha 2021](https://doi.org/10.1109/icrest51555.2021.9331026)\* (conference) | An internet-connected device that tracks carbon monoxide and nitrogen dioxide in Dhaka. | The way a device sends data to a server. Its gas readings do not replace PM2.5. |
| [Ahmed 2017](https://doi.org/10.1109/eict.2017.8275161)\* (conference) | A proposed home, office or factory monitor with an emergency alarm. | The idea of an indoor alert, kept separate from Urgent help. |
| [Alzoubi 2021](https://doi.org/10.5220/0009971200002865)\* (conference) | A prototype in Qatar that sends dust, carbon monoxide, temperature and humidity readings to parents of children with asthma. | The closest match to AirSense: sensor, then simple advice to a parent. |
| [Zheng 2018](https://doi.org/10.5194/amt-11-4823-2018) (journal) | A low-cost PM2.5 sensor tested beside a reference monitor in Kanpur, India. After correction, average error after the monsoon was about 35% for one hour and 11% for 24 hours. | Correct each sensor locally, and trust daily averages more than single readings. |
| [Dhaka mobile sensor dataset 2026](https://doi.org/10.17632/fmh38c7trk.1) (open data, CC BY 4.0) | Location-tagged PM, temperature and humidity readings from a device by Daffodil International University. | Real Dhaka data to test the map before buying hardware. The page does not say how the device was calibrated. |

\* Not read in full.

### How a reading should reach the patient

1. **Collect.** Read the nearest official station first, then any partner sensor.
2. **Check.** Reject readings that are old, stuck or impossible.
3. **Correct.** Adjust each sensor using a period spent beside a reference monitor.
4. **Combine.** Estimate the user’s area, giving official stations more weight.
5. **Advise.** Feed that estimate into the Danger Meter, and show the source, time and a plain confidence label.

### Suggested steps

1. **Test with the open Dhaka dataset.** Build the check, correct and combine steps with no hardware.
2. **Ask to partner.** [Breathing Dhaka](https://unb.com.bd/category/Bangladesh/obhizatrik-launches-initiative-for-hyperlocal-air-quality-monitoring-in-dhaka/199426) is placing PM2.5 devices in eight vulnerable areas for 12 months, and its data is planned to be public. Also ask the bus-sensor team about sharing data.
3. **Pilot one school or clinic.** Use one outdoor and one indoor device. The pair would also test how much closed windows really help.
4. **Leave bus sensors and wearables for later.** They need more maintenance and stronger privacy rules.

### Safety rules for sensor data

- Never use a low-cost sensor alone to tell someone the air is safe.
- Symptoms always come first. A clean reading must not cancel Urgent help.
- Do not base health advice on MQ-type gas sensors, because they do not measure PM2.5.
- If the sensor goes offline, say so and fall back to the nearest station.

The steps and safety rules are our judgement from these sources. None has been tested in AirSense.

