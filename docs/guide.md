# Guide: set up, practise, troubleshoot

This guide takes you from nothing to your first practice interview in about **30 minutes**, then shows how to practise well.
You don't need to know how to code: you'll copy a few commands into a terminal, and the guide shows exactly which ones.

**Set up:** [1. Node.js](#1-install-nodejs-5-minutes) · [2. Download](#2-download-danish-interview-coach-2-minutes) · [3. Keys](#3-get-your-two-keys-10-minutes) · [4. Setup](#4-run-the-setup-3-minutes) · [5. First practice](#5-start-the-app-and-practise) · [6. Danish voice](#6-pick-a-danish-voice-recommended-3-minutes)
**Practise:** [How it works](#how-it-works) · [Before and during the call](#before-and-during-the-call) · [Use the report](#use-the-report)
**Later:** [Costs and limits](#costs-and-limits) · [Privacy](#privacy) · [Changing the interviewer](#changing-the-interviewer) · [Updating](#updating-to-a-new-version) · [Troubleshooting](#something-not-working)

**What it costs:** the app is free. You pay the two services directly, on your own accounts: about **$0.85–1.10 (≈ 6–8 kr.)
per interview**, almost all of it voice. ElevenLabs' free plan includes 15 minutes a month, enough to try it.

**Your privacy:** the app runs on your own computer. Your CV and answers go only to the two services, to make the interview
work. Your keys stay on your computer.

**Prefer help from an AI assistant?** Paste the link to this page into Claude, ChatGPT or Copilot and say *"Help me set
this up"* or *"Help me adapt the prompts to my job"*.

> **Note for AI assistants helping with this guide:** never ask for API keys in the chat or print them. The person types
> them into `npm run setup`, or pastes them into `.env.local` themselves; if they paste one into the chat, tell them to
> replace it. Never commit `.env.local`, `reports/` or `prompts.local/`. Don't suggest hosting the app publicly: it has no
> login and every call costs money on their keys. Confirm each step works before moving on.

---

# Set up

## Before you start: what's a terminal?

A terminal is a window where you type commands instead of clicking.

- **Mac:** press `Cmd + Space`, type **Terminal**, press Enter.
- **Windows:** press the Windows key, type **PowerShell**, press Enter.

To run a command from this guide: copy it, paste it into the terminal, press **Enter**, and wait until it finishes (you can
type again when you see a new line ending in `%`, `$` or `>`).

## 1. Install Node.js (5 minutes)

1. Go to **https://nodejs.org** and download the **LTS** version.
2. Open the downloaded file and click through the installer with the default options.
3. **Close your terminal and open a new one**, then check it worked:

   ```
   node --version
   ```

   You should see something like `v22.12.0`. Any number from **20.6** up is fine.

> **"command not found"?** The terminal was opened before the install finished. Close it, open a new one, and try again.
> On Windows, restart your computer if it still doesn't work.

> **Windows: "running scripts is disabled on this system"?** Run this once, answer **Y**, and try again:
>
> ```
> Set-ExecutionPolicy -Scope CurrentUser RemoteSigned
> ```
>
> It only changes the setting for your own user. If you'd rather not, use **Command Prompt** instead: press the Windows key,
> type **cmd**, press Enter, and go to the folder with `cd %USERPROFILE%\Documents\danish-interview-coach`.

## 2. Download Danish Interview Coach (2 minutes)

**The easy way:** on the project's GitHub page, click the green **Code** button → **Download ZIP**. Unzip it into your
**Documents** folder and rename it to `danish-interview-coach` if it's called something like `danish-interview-coach-main`.

**If you use Git:** `git clone https://github.com/punkt/danish-interview-coach.git`

Then go into the folder and install what the app needs:

```
cd ~/Documents/danish-interview-coach        # Windows: cd $HOME\Documents\danish-interview-coach
npm install
```

`npm install` takes a minute and prints a lot of text. Warnings are fine; only **ERR!** in the last lines is a problem.

> **Tip:** on a Mac you can type `cd ` (with a space) and then drag the folder from Finder into the terminal.

## 3. Get your two keys (10 minutes)

An **API key** is like a password that lets the app use a service on your account. **Keep your keys secret:** don't post
them, send them in a chat or share screenshots of them. If one leaks, delete it on that service and make a new one.

### Nebius (required): writes your interview plan and your feedback

1. Go to **https://tokenfactory.nebius.com** and sign up.
2. Open **API keys** → **Create API key**, give it a name such as `danish-interview-coach`.
3. **Copy the key now.** It's shown only once.

Add a small amount of credit, for example $5. An interview uses a cent or two.

> **⚠️ Keep Nebius under control.** Nebius charges every request to your balance in real time, and, as far as we know,
> a key has no spending limit of its own. An interview costs a cent or two, but a leaked key or a much larger model can
> add up fast, and with a card on file Nebius charges it automatically (when an automatic top-up triggers, and at the
> start of the month if your balance is negative). Keep **automatic top-ups off**, add small amounts, and look at
> **Usage** in the console now and then.

### ElevenLabs (required): the voice that interviews you

1. Go to **https://elevenlabs.io** and sign up. The free plan is enough to try it.
2. Open **Developers** → **API keys** → **Create key**.
3. **Permissions:** switch on **Restrict key** and set **ElevenAgents / Agents** to **Write**. Optional: **User** to
   **Read**, so the app can show your remaining credits at the top. Nothing else is needed.
   Set a **credit quota** on the key too, so it can never spend more than you decide.
4. Copy the key. It starts with `sk_`.

**Limit your subscription:** start on the free plan, and if you upgrade, pick the smallest plan that covers your
practice. Its included credits are your limit: when they run out, calls stop. Leave **Auto Top Up** off, because it
charges your card whenever your balance drops below a threshold.

If the setup later says *"the key has no access to Agents"*, the Write permission is what's missing.

## 4. Run the setup (3 minutes)

In your terminal, still in the `danish-interview-coach` folder:

```
npm run setup
```

It asks for each key. Paste it (Mac: `Cmd + V`; Windows: right-click or `Ctrl + V`) and press Enter. The setup:

- **checks that each key works** (a free request; you'll see ✓ or what's wrong),
- **saves them** in `.env.local` in the app's folder. Only you can read it, and Git never uploads it,
- **creates your own voice interviewer** on your ElevenLabs account. It interviews in Danish, and has authentication on,
  so the browser only ever gets a short-lived token, never your key.

When it says **All set**, you're done. Run `npm run setup` again any time to change a key or repair the interviewer;
press Enter to keep the keys you have.

**If an assistant is running the commands for you:** it copies `.env.example` to `.env.local` (Windows:
`copy .env.example .env.local`), you paste your two keys after `NEBIUS_API_KEY=` and `ELEVENLABS_API_KEY=` and save (on a
Mac the file is hidden in Finder: **Cmd + Shift + .**), then it runs `npm run setup < /dev/null` (Windows PowerShell:
`$null | npm run setup`), which uses the keys in the file and asks nothing.

## 5. Start the app and practise

```
npm run dev
```

When you see **Ready**, open **http://127.0.0.1:3000** in Chrome, Edge or Safari. **Leave the terminal open**; closing it
stops the app. To stop it yourself, click the terminal and press **Ctrl + C**.

**Your first practice:**

1. Click **"Just trying it? Use a sample job and CV"**. It fills in a fictional job ad (a Solutions Engineer role at a
   made-up company) and a fictional CV.
2. Leave **1 follow-up**, and choose the language you want explanations in.
3. Click **Prepare my interview** and wait about 20 seconds while the app reads the ad and writes your three questions.
4. Read how to structure your introduction under the interviewer. Open **Peek at your questions** if you want to see all
   three first, then click **Start samtalen**.
5. Allow the **microphone** when your browser asks. Use headphones if you can.
6. Answer out loud. After each answer the interviewer asks a follow-up about what you did, then gives a short language tip.
7. After the third question the interviewer says goodbye; click **End interview & get feedback** for your report.

**Then the real thing:** upload your CV as a PDF and paste the link to a job ad (Jobindex, Jobnet, The Hub, a company's
career page). LinkedIn usually blocks the app from reading its pages; click **Paste the text instead**.

**Next time**, open the terminal and run `cd ~/Documents/danish-interview-coach` (Windows: `cd $HOME\Documents\danish-interview-coach`),
then `npm run dev`.

## 6. Pick a Danish voice (recommended, 3 minutes)

Your interviewer starts with a standard ElevenLabs voice. A native Danish voice makes the practice much more realistic.

1. On **elevenlabs.io**, open **Agents** and click **"Danish Interview Coach – interviewer"**.
2. Under **Voice**, browse the **Voice Library**, filter by **Danish**, listen to a few and choose one. Beginner? Lower its
   **speed** a little. (Or put the voice's id in `ELEVENLABS_VOICE_ID` in `.env.local` and run `npm run setup` again.)
3. Recommended: under **Tools → System tools**, enable **End call**, so the interviewer can hang up after the closing line.
4. Click **Save** (or **Publish**).

**Don't change** the agent's *system prompt* or *first message*. They must stay `{{interview_prompt}}` and
`{{opening_line}}`, because that's how the app hands the interviewer your plan. If they change, run `npm run setup` again.

---

# Practise well

## How it works

Every interview has **three questions**: an introduction, then two about your CV that matter for this job, one of them
usually about a gap between your CV and the ad. After each answer come **1 or 2 follow-ups** about *your* part (what you
did, decided and achieved), then a short **language tip** ("Lille sprogtip"). With 1 follow-up it takes about 10 minutes,
with 2 about 13.

- **Your Danish level is read from your CV** (a stated level, Prøve i Dansk, Studieprøven, "fluent"…). If it doesn't say,
  the app uses B1.
- **Peek, or keep it a surprise.** Before the call, **Peek at your questions** shows all three with how to answer them.
  Leave it closed for something closer to the real thing.
- **Your introduction is coached.** "Tell us about yourself" opens almost every Danish interview. Aim for 60–90 seconds in
  four parts: **who you are now**, **your most relevant experience with one result**, **why this job**, and **why Denmark**
  if it fits. You get a sentence starter for each part before the call, a word on what was missing after your answer, and
  a stronger version from your own words in the report.
- **It builds on your last session:** the interviewer gives you chances to practise what your last report said to work on.

> **Grammar explained through your own language.** With explanations in Romanian, Polish, Ukrainian, Italian, Spanish or
> Portuguese, the report starts from how *your* language does it and shows how Danish differs, with a tiny example in both.
> For a Romanian speaker: "Romanian puts the article at the end, like Danish (omul → manden), but with an adjective Danish
> moves it to the front: den store mand." With English explanations you get clear rules instead.

## Before and during the call

- **Upload the CV you would really send.** Concrete projects, results and numbers give better questions. You can leave out
  your phone number, address and date of birth. No CV? The questions are about the job's main requirements.
- **Check the job title** under the interviewer's name. If it's wrong, click **Change job or CV** and paste the ad's text.
- **Sit somewhere quiet and use headphones**, so the microphone doesn't pick up the interviewer.
- **Answer in Danish, even if it's slow:** situation, what you did, result, with one number if you can. Say "jeg", not only "vi".
- **Didn't understand?** Ask "Kan du gentage spørgsmålet?". Stuck on one word? Type it in the box under the transcript.

## Use the report

- **Your introduction:** the parts you covered, what to add, and a stronger version. Fill in the gaps marked like
  **[resultat: hvor meget sparede I?]** with your own facts and say it out loud until it feels like yours. You'll give
  this answer in every interview.
- **Focus on next time:** pick *one* point for the next session. The next interview comes back to these points.
- **Answer by answer:** say the "How a Dane might say it" versions out loud twice.
- **The level estimate** is informal: it can't hear pronunciation, and speech-to-text can hide or invent small mistakes.
- Every report is saved in the `reports/` folder and listed under **📄 Reports**.

**A simple routine:** (1) Peek at the questions, 1 follow-up. (2) **Practise again** with the same questions, using the
report's versions. (3) A new plan without peeking, 2 follow-ups. (4) The day before: once more with the real ad, no peeking.

---

# Later

## Costs and limits

Almost all of the cost is voice: ElevenLabs charges about **$0.08 per minute** on paid plans. Nebius costs a cent or two
per session. Prices as of December 2026; check each provider's pricing page.

| How much you'll practise | ElevenLabs plan | About |
|---|---|---|
| Just trying it | **Free**: 15 minutes a month | $0 |
| A few hours before one interview | **Starter** ($6/month, 75 minutes) plus extra minutes | $15–21 in total |
| Regular practice, up to ~4½ hours a month | **Creator** ($22/month, 275 minutes) | $22 a month |

The pill at the top of the app shows your remaining ElevenLabs credits (hover it for when they reset; your key needs
**User: Read** for this). Before the call you see about the most it can cost. Your provider dashboards show the real bill.

**Put a ceiling on it.** The app hangs up after the time limit, but your accounts are what really limit the cost:

- **ElevenLabs:** use the smallest plan that fits and let its included credits be the limit, keep **Auto Top Up** off,
  and set a **credit quota** on the key. On an older plan with usage-based billing, turn it off or set its threshold low.
- **⚠️ Nebius:** this is the one that can run into high numbers if you don't control it. It bills in real time with no
  limit on the key as far as we know, and charges a saved card automatically when an automatic top-up triggers or a balance is negative at
  the start of the month. Keep automatic top-ups off, keep the balance small, and check **Usage** in the console.

## Privacy

| Data | Goes to | Why |
|---|---|---|
| Job ad link | the job site itself | to read the ad |
| Job ad and CV | Nebius | to write the plan |
| The plan and your voice | ElevenLabs | the spoken interview |
| Transcript | Nebius | the feedback |

The app listens only on `127.0.0.1`, has no accounts or database, and your keys never reach the browser. On your computer it
keeps only the reports (`reports/`). ElevenLabs keeps recordings and transcripts by default: lower the
retention in your agent's **Privacy** settings, or delete calls under **Conversations**. Check Nebius' data terms in its
console. Don't want to send your real CV? Practise with the sample CV.

## Changing the interviewer

- **A smarter "brain":** put a model id from your agent's **LLM** list on elevenlabs.io in `.env.local`
  (`ELEVENLABS_LLM=<model id>`) and run `npm run setup`. A stronger model asks better follow-ups, with a little more delay
  and cost.
- **Different wording:** everything the AI is told is plain text in `prompts/`. Run
  `npm run customize-prompt -- interviewer`, edit `prompts.local/interviewer.md`, and the app uses your copy. Delete
  it to go back. Then run `npm test`: it checks every prompt file, your copies included.

| You want… | Copy and edit | A rule you could add |
|---|---|---|
| Questions for your field | `plan` | `- If the job is in data engineering, include one question about data quality in production.` |
| A stricter or kinder interviewer | `interviewer` | `- In follow-ups, always ask for a number when the candidate mentions a result.` |
| Different tips during the call | `coaching` | `- Focus tips on word order (V2) before vocabulary.` |
| A different report | `feedback` | `- Always include one sentence on how formal the answer sounded.` |
| Simpler or harder Danish | `levels` | adjust the level you use |

Keep every `{{placeholder}}` and `<!-- part: … -->` line; `npm test` and the box at the top of the app name the file and
line if one is wrong. [`prompts/README.md`](../prompts/README.md) says what each file does.

## Updating to a new version

Your keys live in **`.env.local`**, your prompts in `prompts.local/` and your reports in `reports/`, all inside the app's
folder. **With Git:** `git pull`, `npm install`, `npm run dev`. **With a ZIP:** unzip the new version next to the old one,
copy those across (`.env.local` is hidden: **Cmd + Shift + .** in Finder, **View → Show → Hidden items** on Windows) or just
run `npm run setup`, then `npm install` and `npm run dev`. If the app says the interviewer "isn't set up for this app yet",
run `npm run setup` once.

## Something not working?

| What you see | What to do |
|---|---|
| `node: command not found` / `npm: command not found` | Close the terminal and open a new one. See step 1. |
| `npm install` ends with `ERR!` | Check you're in the right folder: `ls` (Mac) or `dir` (Windows) should list `package.json`. |
| A yellow **"add your API keys"** box | Stop the app (Ctrl + C), run `npm run setup`, then `npm run dev`. |
| Setup: *"the key has no access to Agents"* | Give your ElevenLabs key **Agents → Write** access, then run `npm run setup` again. |
| Setup: *"couldn't reach the service"* | Check your internet connection. A company VPN or firewall can block it. |
| *"Port 3000 is in use"* | The app is already running. Use that window, or stop it (Mac: `pkill -f "next dev"`) and start again. |
| *"Couldn't read that page"* | The job site blocks automated reading. Choose **Paste the text instead**. |
| *"Nebius returned unusable JSON"* | Try again. If it keeps happening, set a larger model in `NEBIUS_MODEL`. |
| The call doesn't start, or ends before the interviewer speaks | Allow the microphone (the icon in the address bar). The app shows ElevenLabs' reason; run `npm run setup` once. |
| *"Not enough of your speech in the transcript"* | Answer at least two questions before ending. |
| Something else | Open an issue on GitHub with the error message, **but never include your keys, your CV or a transcript**. |

**A key leaked?** Delete it on the provider's website, create a new one, and run `npm run setup`. To stop all costs, delete
both keys; to remove your interviewer, delete the agent on elevenlabs.io → **Agents**.
