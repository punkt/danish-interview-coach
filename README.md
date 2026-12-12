# Danish Interview Coach

**Klar til jobsamtalen? Practise your Danish job interview, out loud, for the real job ad.**
For developers, engineers and architects interviewing in Denmark.

[![Tests](https://github.com/punkt/danish-interview-coach/actions/workflows/ci.yml/badge.svg)](https://github.com/punkt/danish-interview-coach/actions/workflows/ci.yml)
[![Release](https://img.shields.io/github/v/release/punkt/danish-interview-coach)](https://github.com/punkt/danish-interview-coach/releases)
[![Licence: MIT](https://img.shields.io/badge/licence-MIT-blue)](LICENSE)
![Runs locally](https://img.shields.io/badge/runs-locally-informational)

[![Danish Interview Coach: the interviewer asks in Danish, you answer, the report corrects your Danish](docs/images/poster.svg)](samples/sample_report_fictional.md)

**Your skills got you the interview. Now practise saying it in Danish.**

Most of us who moved to Denmark for tech can explain our work brilliantly in English, and freeze a little when the
interview switches to Danish. Danish Interview Coach gives you a safe place to rehearse that moment, as often as you
like, before it counts: a voice interviewer that asks about *your* CV for the *real* job ad, and an honest report on your
Danish afterwards.

![A practice from start to finish: the setup screen, the introduction structure and questions, the interview with a language tip, and the report](docs/images/demo.gif)

*A practice from start to finish, with a fictional job, CV and answers.*

**[📄 See a sample report](samples/sample_report_fictional.md)**

## What you get

- **Questions for the exact job.** Paste the link to a job ad and upload your CV. You get three questions: the classic
  *"Fortæl lidt om dig selv"*, then two about your own experience that matter for this role.
- **A real conversation, out loud.** A Danish voice interviewer at your level (read from your CV), with one or two
  follow-ups after each answer about what *you* did, decided and achieved, just like a Danish hiring manager.
- **Coaching as you go.** A short language tip after every question, and a career-coach structure for your
  introduction before the call.
- **A report you can use.** Every answer corrected, a more natural version to say out loud, the three things that would
  help most, and a stronger introduction built from your own words. The next interview picks up where you left off.
- **Explained in your own language.** English, Romanian, Polish, Ukrainian, Italian, Spanish or Portuguese, with
  grammar explained by comparing your language with Danish.
- **Private by design.** It runs on your own computer with your own keys. No accounts, no database, no one else's server
  holding your CV.

## How it works

1. **It reads the job ad.** Paste a link (Jobindex, Jobnet, The Hub, a company's career page) or the ad's text. The app
   reads the page on your computer, and Nebius picks out the title, the company and what the job really asks for.
2. **It reads your CV.** Upload a PDF or paste the text. Your Danish level comes from the CV (a stated level, Prøve i
   Dansk, Studieprøven, "fluent"…); if it doesn't say, the interview is pitched at B1.
3. **It plans your interview.** In one call, Nebius writes a short company brief from the ad and three questions: the
   introduction, then two about items in your CV that matter for this job, one of them usually probing a gap between
   your CV and the ad. Each question comes with tips on how to answer it well.
4. **You get ready.** Before the call you see how to structure your introduction (who you are now, your most relevant
   experience with one result, why this job, why Denmark), with a Danish sentence starter for each part. Peek at the
   three questions, or keep them a surprise.
5. **You talk.** A Danish voice interviewer from ElevenLabs runs the call in your browser, speaking at your level. After
   each answer it asks one or two follow-ups about your own part, then gives a short *"Lille sprogtip"*. Stuck on a word?
   Type it. The call takes about 10 minutes with one follow-up, 13 with two, and ends by itself.
6. **You get your report.** Nebius reads the transcript and writes the feedback described below. It's saved as a
   Markdown file on your computer, and you can print it or open it again under **Reports**.
7. **Next time builds on it.** The next interview knows what your last report said to work on, and gives you chances to
   practise exactly that.

## Feedback in your language

The interview is always in Danish. What changes with **"Explanations in"** is how the feedback is explained to you:

- **During the call,** the tips are in Danish. At A2 and B1, the interviewer may add one short sentence in your language
  when a correction would be hard to follow in Danish; at B2 and C1 it stays Danish only.
- **In the report,** everything that explains is in your language: the summary, what went well, the three focus areas,
  the notes on each answer and the tips. Everything you should *say* stays in Danish: the corrected answers, the more
  natural versions, the stronger introduction and the words to learn, so you practise the real thing.
- **Grammar through your own language.** With Romanian, Polish, Ukrainian, Italian, Spanish or Portuguese, the report
  explains each grammar point by comparing your language with Danish, with a tiny example in both. It draws on
  hand-written notes about where each language and Danish differ (word order, articles, "ikke", past tenses), in
  [`prompts/grammar-contrasts.md`](prompts/grammar-contrasts.md). A Romanian speaker might read: *Romanian puts the article
  at the end, like Danish (omul → manden), but with an adjective Danish moves it to the front: den store mand.*
- **In English,** you get clear rules and examples instead.

The level estimate in the report is informal: it's based on a speech-to-text transcript, so pronunciation isn't assessed
and a few "mistakes" may be transcription slips.

## Who it's for

Developers, engineers, architects and other technical people looking for work in Denmark. Setting it up takes some
technical comfort: you run it locally from a terminal and bring two API keys of your own. That's why I share it with
technical colleagues, as a place to try out their interview skills in Danish before the real thing. If you can clone a
repository, you can have your first practice running in about 10 minutes.

## Why I built this

I've lived in Denmark for more than 15 years and work in tech here. In that time I've met many highly skilled
internationals who are excellent at their jobs, but hold back from roles that ask for Danish, or lose out once the
interview switches to Danish. It's rarely their skills. It's that talking about your own work in Danish, under pressure,
is something you almost never get to practise: language classes teach everyday Danish, and nobody rehearses
*"Fortæl om et projekt, du er stolt af"* with you before the real thing. This is the practice partner I wish they'd had.

## Quick start

You need [Node.js](https://nodejs.org) 20.6+ and two API keys, from [Nebius Token Factory](https://tokenfactory.nebius.com)
and [ElevenLabs](https://elevenlabs.io). ElevenLabs' free plan is enough to try it; after that, a practice (10–13 minutes)
costs roughly **$1** on your own accounts, almost all of it voice.

```bash
git clone https://github.com/punkt/danish-interview-coach.git && cd danish-interview-coach
npm install
npm run setup    # asks for your keys, checks them and creates your interviewer
npm run dev      # open http://127.0.0.1:3000 and try "Use a sample job and CV"
```

**New to the terminal?** Follow the [step-by-step guide](docs/guide.md), or paste its link into Claude, ChatGPT or Copilot
and say *"Help me set this up"*.

## Your interviewer: the ElevenLabs agent

The voice interviewer is an **agent** on your own ElevenLabs account. You don't need to build it by hand:
`npm run setup` creates it for you and saves its id in `.env.local`. Run setup again any time to update it.

What setup creates, so you can check it or build it yourself in the ElevenLabs dashboard (**Agents → New agent → Blank**):

| Setting | Value | Why |
|---|---|---|
| Name | `Danish Interview Coach – interviewer` | So you can find it |
| Language | Danish | The interview language |
| System prompt | exactly `{{interview_prompt}}` | The app sends your plan here before every call |
| First message | exactly `{{opening_line}}` | The interviewer's first line, written for your job |
| Voice | a multilingual, low-latency model (Flash v2.5) | Quick replies feel like a real conversation |
| Security | **authentication on** | The browser only ever gets a short-lived token, never your key |
| Max call length | 30 minutes | A safety net; the app itself ends the call after 10–13 minutes |

Two things worth doing yourself, in the agent's page on elevenlabs.io:

- **Pick a native Danish voice** under **Voice → Voice Library** (filter by Danish). Beginners can lower the speed a little.
  It makes the listening practice much more realistic.
- **Enable the "End call" system tool** (under **Tools**), so the interviewer can hang up after saying goodbye.

Don't change the system prompt or the first message: they must stay `{{interview_prompt}}` and `{{opening_line}}`.
If they change, run `npm run setup` again. If you built the agent by hand, put its id in `.env.local` as
`ELEVENLABS_AGENT_ID=agent_…`. The app checks the agent before every call and tells you clearly if something is missing.

## Make it your own

Everything the AI is told lives in plain text files in [`prompts/`](prompts/README.md), so you can shape it without
touching the code.

- **Practise in English instead.** The app is built for Danish, but nothing in the design is Danish-only. Switching the
  interview to English (or Swedish, Norwegian, German…) means translating the prompts and a handful of on-screen phrases,
  and setting the agent's language. [Extending it](docs/developers.md#extending-it) lists every place to change.
- **Tune it to your field.** Ask for questions about data engineering, a stricter interviewer, or a report that also
  looks at how formal you sound. The [guide](docs/guide.md#changing-the-interviewer) shows which file to edit.
- **Let an AI assistant do it.** The repository includes an [`AGENTS.md`](AGENTS.md) with instructions for coding
  assistants: how the project fits together, the rules to follow, and step-by-step recipes for the changes above. Open
  the folder in **Claude Code** (a `CLAUDE.md` points it to the same file) or another coding assistant and ask, for
  example: *"Switch the interview language to English"*.

## Keep your keys safe and your spending capped

The app runs on your own accounts, so a leaked key or a forgotten call costs *your* money. Five minutes now:

- **Keys live only in `.env.local`**, which Git ignores. Never paste a key into a chat, an issue or a commit, and run
  `git status` before your first push. The browser never sees your keys: it gets a short-lived call token.
- **ElevenLabs key:** when you create it, give it only the access the app needs (Agents: Write), and set a **credit quota**
  on the key. An expiry date is a good idea too. If a key ever lands in a public GitHub repository, ElevenLabs disables it automatically.
- **Limit your ElevenLabs subscription.** Pick the smallest plan that covers your practice (the free plan's 15 minutes
  a month is enough to try it) and let its included credits be your limit: when they run out, calls simply stop. Leave
  **Auto Top Up** off, because it charges your saved card every time your balance drops below a threshold. On an older
  plan with usage-based billing, turn it off or set its threshold low.
- **⚠️ Nebius can run into high numbers if you don't control it.** It bills every request from your balance in real
  time, with no limit on the key itself as far as we know. A practice costs a cent or two, but a leaked key, a script stuck
  in a loop, or a much larger model in `NEBIUS_MODEL` can add up fast. With a card on file, Nebius charges it
  automatically: when an automatic top-up triggers, and at the start of the month if your balance is negative. Add only
  a small amount (for example $5), keep automatic top-ups off, and check **Usage** in the Nebius console now and then.
- **Leaked a key?** Delete it on the provider's website, create a new one, and run `npm run setup` again.

The pill at the top of the app shows your ElevenLabs credits left. Your provider dashboards show the actual bill.

## How it's built

```mermaid
flowchart LR
    A[Job ad + CV] --> B[Nebius: read the ad]
    B --> D[Nebius: your level and<br/>three questions]
    D --> E[ElevenLabs: spoken interview<br/>with follow-ups and tips]
    E --> F[Nebius: feedback]
    F --> G[Markdown report<br/>on your computer]
```

Next.js and TypeScript, no database, no accounts. Three decisions shape it:

- **Prompts are files, not code.** Everything the AI is told lives in [`prompts/`](prompts/README.md) as plain Markdown with
  checked `{{placeholders}}`. Your own versions go in `prompts.local/` and survive updates. The JSON shapes and the
  "never invent facts" rule stay in code, so a prompt edit can't break the app.
- **Structured output with fallbacks.** Each Nebius call asks for the exact JSON schema of its answer. If a model doesn't
  support that, the app falls back to JSON mode, then plain text, remembers what works per model, and validates every answer with zod.
- **Your keys and data stay with you.** The browser gets a short-lived ElevenLabs token, never a key. Reports are saved
  as Markdown in `reports/` on your computer.

76 tests run with fake services (`npm test`, no keys needed). CI checks types, tests, the build and leaked keys on every push.

## Docs

| | |
|---|---|
| [Guide](docs/guide.md) | Step-by-step setup (no coding needed), how to practise well, costs, privacy, troubleshooting |
| [Prompts](prompts/README.md) | What each prompt file controls, and how to change it for your field |
| [For developers](docs/developers.md) | Settings, commands, how it works, and how to extend it: assess something new, add an explanation language, or make it for another interview language |

## Issues and feedback

This is a personal project. Issues with feedback or bugs are welcome; I'm not taking pull requests.
Never include API keys, `.env.local`, real CVs or interview transcripts in an issue.

## Cheaper or free alternatives

This app is the most complete way I know to rehearse a Danish interview for a specific job, but it isn't the only one.
If cost or setup is a concern:

**Keep this app, pay less**

- **ElevenLabs' free plan** includes a short allowance of agent minutes each month, enough for about one practice
  interview. Start there and upgrade only if you practise a lot.
- **Swap Nebius for a free or local model.** The app talks to any OpenAI-compatible service, so you can point it
  elsewhere in `.env.local` with `NEBIUS_BASE_URL`, `NEBIUS_MODEL` and `NEBIUS_API_KEY`:
  - **Google's Gemini API** has a free tier with daily limits, and an OpenAI-compatible endpoint
    (`https://generativelanguage.googleapis.com/v1beta/openai/`). Check its terms on how free-tier data is used.
  - **[Ollama](https://ollama.com)** runs open models on your own computer for free
    (`NEBIUS_BASE_URL=http://localhost:11434/v1/`, any value as the key). Small local models are noticeably weaker in
    Danish, so expect simpler questions and a less precise report.

  Nebius is only a cent or two per practice, though, so this mostly matters if you want to avoid a card on file.

**Without this app**

- **A voice assistant you already have.** ChatGPT's voice mode (and similar assistants) can hold a conversation in Danish,
  and free plans include limited daily voice time. Paste the job ad and your CV first, and ask it to interview you in Danish
  at your level, one question at a time, with a short correction after each answer. You won't get the tailored plan,
  the introduction coaching or the saved report, but it's free and takes a minute to start.
- **Courses and free guides.** Many unions and a-kasser in Denmark offer job-interview courses and online material for
  members, language schools run interview courses for learners of Danish, and Workindenmark lists the questions you can
  expect. Your university's career service may offer mock interviews too.
- **People.** A Danish-speaking friend or colleague with the job ad and twenty minutes is still the best practice there
  is. A language café is a good low-pressure place to practise talking about your work.

## Licence

MIT. See [LICENSE](LICENSE). An independent project, not affiliated with or endorsed by ElevenLabs or Nebius.
