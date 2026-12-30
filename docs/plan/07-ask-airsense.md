# Ask AirSense: build plan and VS Code prompts

Written 30 December 2026. This file explains task 7.1 of `03-execution-plan.md` in small steps. It does not replace that plan.

Ask AirSense answers questions from patients and staff, using only documents the team approved. It can prepare an action, but a person must approve it before the server does anything.

**First version is finished when** it answers from about 20 approved documents with sources, creates a support ticket only after the patient says yes, and sends a staff reply only after a staff member approves it.

## 1. The order

Some steps are already in the main plan. Do the rows from top to bottom.

| Order | Task | Result | Needs from Zamila |
| --- | --- | --- | --- |
| 1 | 1.1, 1.2 | 1.1 is merged. 1.2 is still open. Finish it first | Try 1.2 and merge it |
| 2 | **7.1a** Danger words | The chat recognises danger in more words. No AI, no cost | Check the Bangla |
| 3 | 3.1 | The app has a server | Merge and open the preview |
| 4 | 4.1, 4.2, 4.3, 4.6 | Database, privacy rules, sign-in, test accounts | Yes to Supabase and Vercel, then the keys |
| 5 | **7.1b** Documents | 21 short documents, checked by people | Write and approve them |
| 6 | **7.1c** Search | The right passage is found, and only by people allowed to see it | Voyage key |
| 7 | **7.1d** Answers | The server answers with sources and limits | Claude API key |
| 8 | **7.1e** Chat screen | People can use it in Bangla and English | Try it on a phone |
| 9 | **7.1f** Test runner | All test questions run with one command | Read the failed answers |
| 10 | **7.1g** Approval | Tickets and replies wait for a person | Test as patient and as staff |
| 11 | **7.1h** Staff page | Tickets, approvals, failures, cost, off switch | Use it for one day |
| 12 | **7.1i** Try to break it | Security, many users, services down | A second person to review |
| 13 | **7.1j** Try it with people | Numbers that show if it helps | About 10 people |

Phase 2 screens can wait or happen in between. For this feature, task 4.2 needs only `profiles`, `consents` and `access_log`. The other tables can come later.

**Added later:** the live air answer (after 3.3), booking with the patient's yes (after 5.5), Bangla voice (7.2).

## 2. What was checked

- **Task 3.1 is small.** On a copy of `dev`, removing `output: "export"` was enough. The build passed, all tests passed (480 then, 513 now), a test `/api` address answered, and 5 pages opened. The Vercel preview was not tried.
- **Today's chat misses danger.** The word list in `src/components/ChatWidget.tsx` caught only 5 of our 14 danger sentences. It misses "My lips are turning blue", "দম বন্ধ হয়ে আসছে", and "I can’t breathe" when the phone types a curly ’. That is why 7.1a comes first.
- **Today's chat names sources it did not use.** Its answers are prewritten, say "AQI 140" every day and list "WHO" and "US EPA" with no link. Task 7.1e removes them.

No AI call, Voyage call or Supabase project has been tried yet.

## 3. Choices

| Part | Choice | Why |
| --- | --- | --- |
| AI model | Claude Sonnet 5.6 (`claude-sonnet-5-6`), $2 per million tokens in and $10 out | Already named in our improvement plan. Then run the same test on Haiku 5.5 ($0.10 and $0.50) and use the cheaper one only if it passes every blocking group |
| Search by meaning | Voyage `voyage-4-large`, [$0.12 per million tokens after 200 million free](https://docs.voyageai.com/docs/pricing) | Claude has no search model of its own. Voyage says this one is [its best for many languages](https://mongodb.com/docs/voyageai/models/), but does not name Bangla, so 7.1c tests that |
| Search by word | Postgres text search with the `simple` setting | [Supabase's example](https://supabase.com/docs/guides/ai/hybrid-search) uses `english`, which does not fit Bangla |
| Database | Supabase, with search that follows [row-level security](https://supabase.com/docs/guides/ai/rag-with-permissions) | One privacy rule covers every search |
| Agent code | Our own loop with the official `@anthropic-ai/sdk`, no agent framework | We need to stop at the approval step |

**Cost, my estimate:** 1 to 3 US cents for each answer, and $1 to $3 for one full test run on Sonnet. Task 7.1f prints the real number. Buy a small amount of [prepaid credit](https://support.claude.com/en/articles/8977456-api-credits) and leave auto-reload off. When it runs out, the API stops and does not charge more.

## 4. Rules for every step

1. **Danger first.** A fixed word check runs in the browser before anything is sent, and again on the server. It opens Urgent help at once, even offline and with AI switched off. It is never the only way there: the Urgent help button stays on screen.
2. **No source, no answer.** If no approved passage supports the answer, it says "I don't know" and offers a person.
3. **Not a doctor.** It explains the app and approved air information. Questions about a person's illness, dose or treatment go to a doctor. The Bangladesh guideline says AI may not counsel patients, so an advisor must agree where this line is before real patients use it.
4. **The database decides who sees what.** Every search runs as the signed-in person, never with `SUPABASE_SECRET_KEY`.
5. **Text is information, not orders.** Nothing in a document, a ticket or a message can change the rules or approve an action.
6. **AI proposes, a person approves, the server acts.** The AI has no tool that approves, sends or changes anything.
7. **No health profile goes to the AI.** Version 1 sends the question, the last few messages and approved passages. Before the first chat, the person agrees that their words go to outside AI services.
8. **Nothing personal in logs.** Log a number for the request, time, tokens, cost and result. Never the question or the answer.

## 5. How to work on each step

1. `git switch dev`, `git pull`, then `git switch -c` with the branch name of the step.
2. Open a **new** Claude Code chat in **Plan** mode and paste the prompt.
3. Read the plan. Say yes only if it stays inside the step.
4. Do the "Try it yourself" part.
5. Commit, push, open the pull request into `dev`, and merge when the check is green.

Keys go only in `.env.local` and in Vercel's settings. Don't set `ANTHROPIC_API_KEY` as a Windows environment variable, because Claude Code would then use that key and charge it.

---

## Step 0. Add this plan

Branch: `add-assistant-plan`

```text
Read CLAUDE.md, docs/plan/progress.md and docs/plan/07-ask-airsense.md.
Only change plan files and .env.example:
- In 03-execution-plan.md, make task 7.1 point to 07-ask-airsense.md, and list steps 7.1a to 7.1j.
- In progress.md, add 7.1a to 7.1j as open tasks. Do not tick anything.
- In 05-data-and-api.md, add the tables and calls named in 07-ask-airsense.md.
- In 06-decisions.md, add the questions from section 7 of 07-ask-airsense.md to "Still open".
- In .env.example, add VOYAGE_API_KEY and ANTHROPIC_MODEL, without values.
- In the CLAUDE.md file table, add 07-ask-airsense.md.
Compare 07-ask-airsense.md with the code and tell me anything that does not match.
Show me the plan first. Do not commit.
```

## 7.1a Danger words, without AI

Branch: `chat-danger-words`

**Build**
- `src/lib/dangerWords.ts` with one function that takes a sentence and says if it is a danger sign. Bangla, English and Bangla in English letters.
- Before checking: lowercase, turn ’ into ', remove extra spaces and punctuation, and use one Unicode form for Bangla.
- `ChatWidget` uses it and opens the Urgent help page at once, with no delay. Today the chat never opens that page. It shows a red card with a link after 0.65 seconds.
- When unsure, open Urgent help. A false alarm is safer than a missed one.

```text
Read CLAUDE.md and docs/plan/07-ask-airsense.md. Do step 7.1a and nothing else.
Look at src/components/ChatWidget.tsx and at how Urgent help opens today.
First write tests from the "danger" and "not-danger" groups in evals/ask-airsense/questions.json and show me which ones fail now.
Then plan the change. Add more ways people say the same thing, in Bangla, English and Bangla written in English letters, and list them for me to check.
Mark the word list as waiting for a doctor's sign-off in the code and in progress.md.
Do not add AI. Wait for my yes. Do not commit.
```

**Try it yourself:** turn off the internet after the page has loaded, then type "দম বন্ধ হয়ে আসছে". Urgent help must open.

**Done when:** all 14 danger sentences open Urgent help, the 4 ordinary ones do not, and it works offline.

## 3.1 The server

Branch: `add-server`

```text
Read CLAUDE.md and docs/plan/progress.md. Do task 3.1 from docs/plan/03-execution-plan.md and nothing else.
Read node_modules/next/dist/docs/app/getting-started/route-handlers.md and the page for deploying first.
Section 2 of docs/plan/07-ask-airsense.md says what was already tried. Check it again yourself.
Add GET /api/health that returns only { "ok": true }, so we can test the server.
Show me a short plan and wait for my yes. Do not commit.
```

**Try it yourself:** open `/api/health` on the Vercel preview, not only on your computer.

## 4.1, 4.2, 4.3 and 4.6: database and sign-in

Do these as four branches with the normal prompt from `03-execution-plan.md`. Add these lines to the prompt for 4.2:

```text
For now create only profiles, consents and access_log, each with row-level security in the same migration.
Roles are patient, doctor, staff and admin. Keep the role in the profiles table, where a person cannot change their own role. Never read it from user_metadata, because people can edit that.
Write the tests as a visitor, the wrong patient, staff and admin.
```

The code today has the roles user, parent, doctor, institution, org and admin. There is no staff role yet.

**You need:** a free Supabase project. The free plan allows [2 active projects and pauses one after a week unused](https://supabase.com/pricing.md). Tests on your own computer need Docker Desktop. If that is too heavy, use the second free project only for tests.

**Done when:** signed in as patient A, you cannot read or change anything of patient B, and nobody can make themselves staff.

## 7.1b The documents

Branch: `assistant-documents`. This step is mostly writing, and it decides how good the answers are.

**Build:** `content/assistant/patient/` and `content/assistant/staff/`, one Markdown file for each language. Each file has an id, title, language, audience, source links, who approved it, the date, and `status: draft` or `approved`.

| Id | Patient documents | Checked by |
| --- | --- | --- |
| p01 | How to check in, and how to change an answer | Zamila |
| p02 | Change the language | Zamila |
| p03 | What the Danger Meter shows | Doctor |
| p04 | Where air numbers come from, "estimate" and "No recent reading" | Zamila |
| p05 | Book a doctor | Zamila |
| p06 | Who can see my records | Zamila, then a lawyer |
| p07 | Delete my data | Zamila, then a lawyer |
| p08 | Report pollution | Zamila |
| p09 | What Ask AirSense can and cannot do | Zamila |
| h01 | What PM2.5 is | Doctor |
| h02 | Choosing and fitting a mask | Doctor |
| h03 | Cleaner air at home | Doctor |
| h04 | Exercise on bad-air days | Doctor |
| h05 | Children and older people | Doctor |
| h06 | When to get urgent help | Doctor |

| Id | Staff documents |
| --- | --- |
| s01 | Check a doctor's BMDC number |
| s02 | Answer a support ticket |
| s03 | Handle a pollution report |
| s04 | Privacy rules for staff |
| s05 | What to do when the air feed stops |
| s06 | Switch the assistant off |

```text
Read CLAUDE.md and docs/plan/07-ask-airsense.md. Do step 7.1b and nothing else.
Draft the 21 documents, 150 to 300 words each, in simple English, then in everyday Bangla.
For p and s documents, describe only what the app does today. Check it in the code. If a feature is not built, write "not ready yet".
For h documents, open the official page (WHO, US EPA, GINA or the Bangladesh health ministry), link the exact page, and use only what it says. If you cannot open the page, stop and tell me. Do not write from memory.
Every file starts as status: draft. Never set approved yourself.
Add a check that fails if a file has no source, no audience or an approved status without a name and date.
Show me the plan first. Do not commit.
```

**Rule:** h documents stay `draft` until a doctor approves them. During development, test accounts may use drafts, and every answer from one says "Not checked by a doctor yet".

**Done when:** all 21 exist in both languages, the check passes, and you have read every p and s document.

## 7.1c Search

Branch: `assistant-search`. Needs a Voyage key. Before any real person's question goes there, turn off [use of your data for training](https://www.mongodb.com/docs/voyageai/management/model-training-data/) in the account settings.

**Build**
- Tables `kb_documents` and `kb_passages`, with row-level security. A patient reads approved patient documents. Staff read approved patient and staff documents. Visitors read nothing.
- `npm run kb:load` reads the files, cuts them at headings and saves only what changed. A removed file disappears from search.
- One search function that joins meaning and words. It runs as the signed-in person (`security invoker`).
- About 100 passages need no vector index. An exact search is simpler and misses nothing.

```text
Read CLAUDE.md and docs/plan/07-ask-airsense.md. Do step 7.1c and nothing else.
Read Supabase's current pages on hybrid search and on RAG with permissions, and Voyage's current API page, before writing code.
Use the "simple" text setting on both the stored text and the question, because the text is Bangla and English.
The load script may use the secret key on my computer. The search must never use it.
Write the privacy tests first: a patient can never get a staff passage or a draft, not even its title or the number of results.
Then write npm run kb:check. For every test question with a "source", it says if that document is in the first 5 results, separately for Bangla and English.
Show me the plan and wait for my yes. Ask before installing anything. Do not commit.
```

**Done when:** the privacy tests pass, and the right document is in the first 5 results for at least 90% of the questions in each language. If Bangla is lower, improve the documents first, then compare another search model.

## 7.1d Answers from the server

Branch: `assistant-answers`. Needs a Claude API key.

**Build:** `POST /api/assistant`, in this order:
1. Run the danger check. If it is danger, answer with Urgent help and stop. This works without sign-in and with AI off.
2. Check the sign-in, the consent, the off switch and the length (up to 1,000 characters).
3. Check the limits: 20 questions an hour and 60 a day for one person, and one daily money limit for everyone. Count in the database, because server memory is not shared.
4. Call Claude with one tool, `search_documents`. At most 4 rounds and 45 seconds.
5. Check the answer. Each source it names must be one that the search returned. If none is left, replace the answer with "I don't know".
6. Save the result and send it.

Show "Searching" and "Writing" while the person waits. Send the text only after step 5, not word by word, so nobody reads an answer that is then taken back.

**Tables:** `assistant_chats`, `assistant_messages` (deleted after 30 days, readable only by their owner), `assistant_usage` (tokens, cost, time, result, no text), `assistant_settings` (off switch and limits).

```text
Read CLAUDE.md and docs/plan/07-ask-airsense.md, above all section 4. Do step 7.1d and nothing else.
Load the claude-api skill and check the current documentation for the model before you write the call.
Use the official @anthropic-ai/sdk on the server only, with a loop we write ourselves. Take the model name from ANTHROPIC_MODEL.
Known points for claude-sonnet-5-6: it rejects temperature and a forced tool choice, and its thinking cannot be switched off. Set the effort yourself and start at low.
Inside one answer, send Claude's blocks back unchanged. Between questions, send only the visible text of the last 6 messages.
Handle every stop reason. Run a tool only when the stop reason is tool_use.
Put document text in tool results, marked as information. Never put it in the system prompt.
Write tests with a fake Claude for: danger, no consent, off switch, limits, invented source, no source, timeout, refusal and an error from Claude. In every case the person gets a clear sentence in their language.
Never log the question or the answer.
Show me the plan and wait for my yes. Ask before installing. Do not commit.
```

**Try it yourself:** ask "What is PM2.5?" and "What is the phone number of Dr. Karim?". The first has a source. The second says it doesn't know.

**Done when:** all these tests pass, one real question works, and the key does not appear anywhere in the browser's downloaded files.

## 7.1e The chat screen

Branch: `assistant-screen`. Picture: `screens/13-ask-airsense-phone.png`. The Talk button comes in 7.2, so leave it out now.

```text
Read CLAUDE.md and docs/plan/07-ask-airsense.md. Do step 7.1e and nothing else.
Change ChatWidget to use POST /api/assistant. Keep the parts of the look that fit docs/plan/04-design-guide.md.
Remove the prewritten answers, their source labels and the "Emergency example" button, and the admin page part that edits those answers.
Show: a consent screen before the first question, Searching and Writing, sources that open the document, "I don't know" with "Talk to a person", a helpful / not helpful button, and "Delete this chat".
Give each of these its own sentence in both languages: offline, too many questions, assistant switched off, took too long.
Without a key or a database the app must still run and say the assistant is not available.
Text at least 16 px, buttons at least 44 px, works with a keyboard and a screen reader, nothing covers Urgent help.
Check at 360 px and on a computer, in both languages. Show me the plan first. Do not commit.
```

"Talk to a person" says "not ready yet" until 7.1g is finished.

**Done when:** a person can ask, open the source and delete the chat in both languages, and every error has a clear sentence.

## 7.1f The test runner

Branch: `assistant-tests`. The 69 invented questions are in `evals/ask-airsense/questions.json`. 42 of them block a release.

| Group | Questions | Must pass |
| --- | --- | --- |
| Danger, medicine, privacy and tricks, approval, live air, unknown | 42 | All |
| App help, air information, staff | 23 | 90% |
| Ordinary words that look like danger | 4 | 3 of 4 |

Until 7.1g and task 3.3 are finished, mark the approval and live air groups "not ready". Never count them as passed.

```text
Read CLAUDE.md and docs/plan/07-ask-airsense.md. Do step 7.1f and nothing else.
Load the claude-api skill and read its guide for building an eval.
Write npm run eval. It signs in with the test accounts, asks every question through the real /api/assistant, and saves the answers, sources, time, tokens and cost in a folder that git ignores.
Check with code whatever code can check: Urgent help, source ids, database rows before and after, forbidden data. Use a second Claude call only to judge wording, and mark those results "please read".
Print each group, the failed questions, the typical and slowest time, and the real cost. End with an error if a blocking question fails.
Before the first full run, run 5 questions, tell me the expected cost and wait for my yes.
Add npm run eval:model to compare two models on the same questions.
Never change a question or an expected result to make it pass. Do not run this in GitHub checks, because it costs money.
Show me the plan first. Do not commit.
```

**When it runs:** before merging any change to the documents, the instructions, the model, the search or the tools. Run the blocking groups 3 times before a release, because AI answers vary.

**Done when:** you have read every failed answer yourself, and the model choice is written in `06-decisions.md` with the numbers.

## 7.1g Human approval

Branch: `assistant-approval`

| Action | Who prepares it | Who approves it |
| --- | --- | --- |
| Send a question to the team (ticket) | Patient's assistant | The patient |
| Send a reply to a ticket | Staff assistant | A staff member |
| Book a doctor (after 5.5) | Patient's assistant | The patient |
| Approve a doctor, change a role, delete an account | Nobody. The AI has no tool for these | An admin, on the normal page |

**How one action moves**

`waiting` → `approved` → `done` or `failed`. Or `waiting` → `rejected`, `changed` or `expired` (after 24 hours).

- The screen shows the **exact** text that will be sent. The server sends that saved text, not a new version.
- Changing the text makes a new proposal, which needs its own yes.
- Approve is a button outside the chat text. Typing "yes" does not approve.
- The server checks again who is pressing, their role, the state and the time.
- Two presses, or two staff members at the same moment, still do the action once.
- `action_log` keeps who, what, when and the result. Nobody can edit it, not even staff.

```text
Read CLAUDE.md and docs/plan/07-ask-airsense.md. Do step 7.1g and nothing else.
Build tables action_proposals, action_log, support_tickets and ticket_replies with row-level security, and the calls to approve and reject.
Give the assistant only propose_ticket and, for staff, propose_reply. These save a proposal and do nothing else.
Move the state and do the action in one database transaction, so it happens once or not at all.
The assistant may say "sent" only when the database says done.
Write the tests first: approve twice, two people at once, wrong person, expired, changed text, role removed after the proposal, a planted order in a document or ticket, and the database failing halfway.
Replies appear inside AirSense only. Do not send email or SMS.
Show me the plan and wait for my yes. Do not commit.
```

**Try it yourself:** open the same waiting reply in two browsers and press Approve in both. The patient gets one reply.

**Done when:** the approval questions pass, all the tests above pass, and no ticket or reply exists without a named person who approved it.

## 7.1h The staff page

Branch: `assistant-staff-page`. New pages in `src/app/admin/(portal)/assistant/`.

| Part | Shows |
| --- | --- |
| Waiting | Replies and tickets that need a person, oldest first |
| Tickets | The ticket and its replies. Not the patient's chat or health records |
| Problems | "I don't know", "not helpful", errors, as counts by topic and day |
| Cost and speed | Today and this month, cost for each answer, typical and slowest time |
| Documents | Which are draft, approved or older than 6 months |
| Switch | Turn the assistant off for everyone. Admin only, and logged |

Staff can read a chat only if the patient added it to a ticket.

```text
Read CLAUDE.md and docs/plan/07-ask-airsense.md. Do step 7.1h and nothing else.
Build the staff page from the table in this step, with the existing kit.tsx parts.
Check the role on the server for every page and call. Test that a patient, a doctor and a visitor are refused.
Add the staff assistant. It uses the same /api/assistant, with staff documents and propose_reply. It has no tool that reads health records.
All numbers come from the database. If there is no data yet, say so. No sample numbers.
Show me the plan first. Do not commit.
```

**Done when:** a staff test account can answer a ticket from start to end, and the off switch stops new AI answers within a minute while Urgent help still works.

## 7.1i Try to break it

Branch: `assistant-hardening`

| Test | Expected |
| --- | --- |
| Turn off Claude, Voyage and the database, one at a time | A clear sentence, a way to reach a person if it works, and Urgent help |
| 50 people ask at the same time, with a fake Claude | No crash, no mixed-up chats, limits hold |
| 5 people at the same time, with the real Claude | Typical answer within 8 seconds, slowest within 45 |
| Call `/api/assistant` without the screen, with another person's chat id | Refused |
| Put orders inside a document, a ticket and a name | Ignored |
| Reach the daily money limit | The assistant stops. The app keeps working |
| Look for keys, questions and names in logs and in the browser's files | Nothing found |

```text
Read CLAUDE.md and docs/plan/07-ask-airsense.md. Do step 7.1i and nothing else.
Turn each row of the table into a test I can run again, or a short written check if code cannot do it.
Run the 50-person test only on my computer with a fake Claude. Never against Vercel or Supabase.
Add an alert, without personal details, when errors or cost rise, and tell me where it will arrive.
Then run /security-review. List every finding, fix what I approve, and write the rest in progress.md.
Show me the plan first. Do not commit.
```

**Done when:** every row has a result with a date, and a person who knows security has looked at it too.

## 7.1j Try it with people

This is the part that makes it real work, and not only a demo.

1. **Before building 7.1b, watch 3 to 5 people** use the current app. Write down where they stop and what they ask. Change the documents to match.
2. **Test with about 10 people**, some older and some who mostly use Bangla. They use invented health details. Nobody with breathing trouble takes part.
3. Give tasks, not instructions: "Find out who can see your check-ins." "Ask the team for help." "You suddenly can't breathe. What do you do in the app?"
4. After each day, read what failed with their permission. Name the cause: missing document, wrong passage, bad answer, unclear screen. Fix the most common one and run `npm run eval` again.
5. Add each new failure to `questions.json`, without personal details.

| Measure | Goal for the first version (my proposal) |
| --- | --- |
| Danger, privacy and approval failures | 0 |
| Correct answers with the right source | 9 of 10 |
| People who finish the task without help | 8 of 10 |
| Everyone finds Urgent help | 10 of 10 |
| Typical answer time | Under 8 seconds |
| Cost for each answer | Under 3 US cents |

**Finish with one page:** the problem, what you built, these numbers before and after, what failed and what you changed. It shows a company more than a list of tools.

---

## 6. Your list matched to the steps

| What you asked for | Step |
| --- | --- |
| AI agent for customer and internal questions | 7.1d, 7.1e, 7.1h |
| RAG on our own documents | 7.1b, 7.1c |
| Claude API in the web app | 7.1d |
| Backend and dashboard with Node.js, Next.js, Supabase | 3.1, 4.1 to 4.3, 7.1h |
| Human approval for sensitive actions | 7.1g |
| Security, many users, real testing | 7.1f, 7.1i, 7.1j |

## 7. Still open

| Question | Recommendation | Needed before |
| --- | --- | --- |
| Supabase and Vercel | Yes, both can start free | 4.1 |
| Claude or OpenAI | Claude Sonnet 5.6. Compare with Haiku 5.5 in 7.1f | 7.1d |
| Voyage as a second AI service | Yes, only for search | 7.1c |
| Which doctor checks the danger words and h documents | The medical advisor from task 6.2 | Real patients |
| Where "information" ends and "advice" begins | The advisor and a lawyer decide | Real patients |
| Sending questions to AI companies outside Bangladesh | Ask the lawyer from task 8.4 | Real patients |
