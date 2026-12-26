# Start here: build AirSense in VS Code

This pack gives Claude Code in VS Code everything from our planning: both plans, the task list, the screen designs, the data rules and your decisions.

## 1. Install (once)

1. Install [VS Code](https://code.visualstudio.com), [Git](https://git-scm.com/downloads) and [Node.js 22](https://nodejs.org).
2. In VS Code, open **Extensions**, search for **Claude Code** by Anthropic and press **Install**. It needs a paid Claude plan.
3. Tell Git who you are, so commits carry your name. Use the email of your GitHub account:
   ```
   git config --global user.name "Zamila18"
   git config --global user.email "your GitHub email"
   ```

## 2. Get the code and add this pack

1. In the VS Code terminal:
   ```
   git clone https://github.com/Zamila18/AirSense.git
   cd AirSense
   git switch -c add-build-plan
   npm install
   ```
2. Open the `AirSense` folder with **File > Open Folder**.
3. Unzip this pack and copy **everything inside it** into the `AirSense` folder, next to `package.json`. Two folders start with a dot, `.claude` and `.github`, and so does `.env.example`. If you can't see them, turn on hidden files first: **View > Show > Hidden items** on Windows, **Cmd + Shift + .** on a Mac.
4. If you already have an older `CLAUDE.md` in the folder, replace it. The old one forbids servers and live data.
5. Run the app with `npm run dev` and open http://localhost:3000.

## 3. Your first message to Claude Code

Click the Claude icon, sign in with **Claude.ai subscription**, choose **Plan** mode at the bottom of the message box, and paste:

```text
Read CLAUDE.md, then docs/plan/progress.md, docs/plan/06-decisions.md and docs/plan/03-execution-plan.md.
Tell me in plain words: what we are building, what is already done, and what the next task is.
Then check that the plan matches the code, and list anything that does not match.
Do not change any file yet.
```

If its answer matches what you know, start with task 0.1.

## 4. Every task after that

1. Update your copy: `git switch dev`, then `git pull`.
2. Make a branch: `git switch -c today-screen`.
3. Start a **new chat** for each task and paste, in Plan mode:
   ```text
   Read CLAUDE.md and docs/plan/progress.md. Do task 2.2 from docs/plan/03-execution-plan.md and nothing else.
   Look at the current code first, then show me a short plan. Wait for my yes before you change any file.
   ```
4. Read the plan, say yes, and let it build.
5. Try it yourself in the browser, on a small screen and in Bangla.
6. Ask: `Run lint, tests and build, and show me the results. What did you not check?`
7. Open **Source Control**, read the changes, write a message and press **Commit**, then **Publish Branch**.
8. Open the pull request on GitHub with `dev` as the base. Wait for the green check, try the Vercel preview on your phone, then merge.

## 5. If Claude Code goes wrong

| Problem | Do this |
| --- | --- |
| It guesses or sounds too sure | "Show me the file and line, or the command output, that proves this." |
| It changes too much | Press **Stop**. Hover over your last message and choose **Rewind code to here** |
| It says "done" but it isn't | "Open the 'Done when' line of this task and prove each part." |
| It keeps failing | Start a new chat and say what failed. A long chat makes mistakes more likely |
| You want a second look | In a new chat: `/code-review` |

## 6. Bring the claude.ai chat into VS Code

You can copy a cloud chat into VS Code, but it becomes a separate copy. New messages there do not come back to claude.ai.

1. Open the `AirSense` folder in VS Code, signed in with the same Claude account.
2. In the Claude panel, open **Session history** and choose the **Cloud** tab.
3. Look for this chat, "Launch AirSense with real data", and open it.

If you use Claude Code in a terminal, `claude --teleport` opens the same kind of list. Commit or set aside your changes first.

Projects themselves do not open in VS Code, and I have not tested whether this project's chats appear in that list. If this one is missing, nothing is lost: `docs/plan/06-decisions.md` holds what we decided, and the message in section 3 gives a new chat the same background. A new chat is also the better choice for building, because it starts clean.

## 7. Keys and safety

- Copy `.env.example` to `.env.local` and put keys only there and in Vercel's settings. Never paste a key into a chat.
- Use invented patients only until every line of the launch gate is ticked.
- `.claude/settings.json` makes Claude Code ask you before any commit, push or install, and stops it opening your `.env.local` file directly.

## What is in this pack

| File | For |
| --- | --- |
| `START-HERE.md` | You |
| `CLAUDE.md` | Claude Code's rules. It reads this by itself in every chat |
| `docs/plan/01-improvement-plan.md` | What changes in the app and why |
| `docs/plan/02-launch-plan.md` | Steps to launch, costs, law, launch gate |
| `docs/plan/03-execution-plan.md` | Every task, in order |
| `docs/plan/04-design-guide.md` and `screens/` | 15 screen pictures, their exact words and the design rules |
| `docs/plan/05-data-and-api.md` | Air data, API calls, database, privacy |
| `docs/plan/06-decisions.md` | Your decisions, open questions and history |
| `docs/plan/progress.md` | What is done and what is next |
| `.claude/settings.json` | What Claude Code must ask you about |
| `.github/workflows/check.yml` | Runs lint, tests and build on every pull request |
| `.env.example` | Names of the keys, without the keys |
