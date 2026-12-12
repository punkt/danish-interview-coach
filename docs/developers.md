# For developers

Settings, commands, how the code works and the decisions behind it. To set up and use the app, see the [guide](guide.md).

## Setting up without typing into `npm run setup`

```bash
cp .env.example .env.local      # Windows: copy .env.example .env.local
# fill in NEBIUS_API_KEY and ELEVENLABS_API_KEY
npm run setup < /dev/null       # PowerShell: $null | npm run setup. Asks nothing: checks the keys, creates your interviewer
npm run dev
```

Never put keys in `.env.example`; it's a public file. `.env*.local`, saved reports (`reports/`) and
your own prompts (`prompts.local/`) are in `.gitignore`.

## Settings in `.env.local`

| Setting | Required | What it does |
|---|---|---|
| `NEBIUS_API_KEY` | yes | Your Nebius Token Factory key |
| `NEBIUS_MODEL` | no | The model (default `openai/gpt-oss-120b`). Any chat model your key can use |
| `NEBIUS_BASE_URL` | no | Default `https://api.tokenfactory.nebius.com/v1/`. Any OpenAI-compatible endpoint works |
| `ELEVENLABS_API_KEY` | yes | Your ElevenLabs key (Agents: Write) |
| `ELEVENLABS_AGENT_ID` | yes | Your interviewer; written by `npm run setup` |
| `ELEVENLABS_VOICE_ID` | no | A Danish voice from the ElevenLabs Voice Library |
| `ELEVENLABS_LLM` | no | The language model behind the interviewer (default: ElevenLabs'). `setup` checks it against `GET /v1/convai/llm/list` |
| `SAVE_REPORTS`, `REPORTS_DIR` | no | Turn off saving reports, or save them somewhere else than `reports/` |

## Commands

| Command | What it does |
|---|---|
| `npm run setup` | Asks for the keys, checks them, saves `.env.local` (keeping any other settings in it) and creates or updates the interviewer |
| `npm run customize-prompt -- <name>` | Copies a prompt file to `prompts.local/` so you can change it |
| `npm run dev` | Starts the app on http://127.0.0.1:3000 |
| `npm test` | Tests with fake services, including every prompt file; no keys needed |
| `npm run check` | Type check, tests and production build (what CI runs) |

## The ElevenLabs agent

`npm run setup` creates the agent, or updates the one in `ELEVENLABS_AGENT_ID` (safe to re-run), with: language Danish; TTS model Flash v2.5 (multilingual, low delay); authentication on, so the browser
gets a short-lived token and the key stays on the server; system prompt `{{interview_prompt}}` and first message
`{{opening_line}}`, filled in by the app for every call as **dynamic variables**; a 30-minute maximum call length; and, when `ELEVENLABS_LLM` is set, the language
model behind it (`conversation_config.agent.prompt.llm`). Without it, an update leaves the model as it is, so a choice made in
the dashboard stays.

To build it by hand instead: a blank agent with language Danish, a multilingual TTS model, system prompt exactly
`{{interview_prompt}}`, first message exactly `{{opening_line}}`, and authentication on.

Before every call, `/api/session` reads the agent and refuses with a clear message if the variables aren't set, so there's
no separate check command. If a call ends before the interviewer speaks, the interview screen shows ElevenLabs' reason. The browser console logs ElevenLabs' raw error events as
`[klar] raw ElevenLabs error event`.

## How it works

```
Browser (app/page.tsx + components/*)          Server (app/api/*, keys stay here)
─────────────────────────────────────          ─────────────────────────────────────────────
CV (PDF / text)                       ──► /api/resume    unpdf → text (nothing stored)
Job link / pasted ad                  ──► /api/job       fetch the page (schema.org JobPosting or HTML → text),
                                                          then Nebius: understand the ad
The job + the CV                      ──► /api/plan      Nebius, one call: a company brief (from the ad alone),
                                                          the Danish level from the CV, three questions,
                                                          opening and closing lines (structured JSON)
The interview screen: the introduction structure, the questions folded under "Peek"
"Start"                               ──► /api/session   checks the agent, ElevenLabs WebRTC token,
                                                          dynamic variables (the interviewer prompt, the first line)
@elevenlabs/react  ◄──── live voice interview in Danish ────►  ElevenLabs agent
  per question: answer → 1 or 2 follow-ups → a short language tip
  timer: 1-minute warning (contextual update), hard stop at the length + 2 min
"End"                                 ──► /api/feedback  ElevenLabs transcript (polled; falls back to the
                                                          browser's) → Nebius: report, saved to reports/
```

**The plan is the core idea.** The voice agent never reads the raw CV or job ad. It gets an interviewer prompt built from
the plan: the company, the role, the gaps to probe gently, and the three questions in order, at the candidate's level.

**Three questions, fixed by the plan.** `prompts/plan.md` asks for the introduction, then two questions about specific CV
items that matter for the job, one probing the main gap (with no CV: the job's two main requirements). The plan route
keeps at most `QUESTION_COUNT` (3). The level comes from the CV (a stated CEFR level, Prøve i Dansk, Studieprøven,
Danskuddannelse modules, words like "fluent"), B1 when it doesn't say, and becomes `settings.level`.

**The introduction structure.** Four parts (who you are now, most relevant experience with one result, why this job, why
Denmark) appear in four places that must agree: `ui.introStructure` in `lib/languages.ts` (shown under question 1 and in the
report), the intro `answerHints` rule in `prompts/plan.md`, the structure remark after question 1 in `interviewer.md`, and
the `introduction` field (`covered`, `missing`, `strongerVersion`, `tip`) asked for in `prompts/feedback.md`.

**Follow-ups and length.** `settings.followUps` (1 or 2) becomes `{{follow_ups}}` in `interviewer.md`: the interviewer
asks exactly that many follow-ups about the candidate's own contribution after each answer, then gives the "per-answer"
tip from `coaching.md`. The length follows from it: `sessionMinutes` = 1 + 3 × (2 + follow-ups), so 10 or 13 minutes.

**Danish only.** The prompts in `prompts/` are written for Danish, and `lib/languages.ts` holds the few Danish phrases the
screens show. Only the report's explanations come in other languages (`REPORT_LANGUAGES` in `lib/types.ts`).

**Prompts are files.** Each prompt is Markdown with `<!-- part: x -->` sections and `{{placeholders}}`, checked per file in
`PROMPT_SPEC` (`lib/promptFiles.mjs`). A copy in `prompts.local/` wins over the default. An unknown or missing placeholder
is reported with the file and line, by the tests and in a box at the top of the app. The JSON shapes and the "never invent
facts" rule stay in code. What each file controls: [prompts/README.md](../prompts/README.md).

**The last session.** `lastFocus` (`lib/reports.ts`) reads the newest saved report and takes its focus areas (at most
three). `/api/session` passes them to the interviewer prompt as the `last-session` part, so the next call gives chances to
use them and refers back when a mistake returns. The interview screen shows them before the call (`CallPrep`, via `/api/reports?focus=1`). Reports are
never changed; with `SAVE_REPORTS=false` there's nothing to build on.

**Credits.** `/api/credits` asks ElevenLabs for the credits left this billing period (`GET /v1/user/subscription`, which
needs the key's User: Read permission). The pill at the top (`components/CreditsPill.tsx`) shows them, and refreshes after a call,
when the tab becomes visible, and on ↻; it hides itself if the key can't read them. Voice is almost all of the cost, so the
app doesn't track Nebius tokens; the interview screen shows the most a call can cost at about $0.08 a minute.

## Files

| File | What it does |
|---|---|
| `prompts/` | Everything the AI is told, as Markdown |
| `lib/promptFiles.mjs` | Reads a prompt file (yours first), splits it into parts, fills and checks `{{placeholders}}` |
| `lib/prompts.ts` | Decides which text is used when, fills it in, adds the JSON shapes and the no-invention rule |
| `lib/languages.ts` | The interview language and the phrases the screens show |
| `lib/markdown.ts` | Shows a saved report in the Reports page |
| `lib/types.ts` | Types and zod schemas. Lenient: missing optional fields get defaults instead of failing |
| `lib/nebius.ts` | Token Factory client: structured output from the zod schema, falling back to JSON mode, then plain text (remembered per model); validation; one self-repair retry |
| `lib/elevenlabs.ts` | Reads the agent's setup (cached for a minute) and the credits left |
| `lib/fetchPage.ts` | Reads a job page; blocks private network addresses |
| `lib/reports.ts` | Writes the Markdown report, lists reports, and reads the last session's focus points |
| `app/api/*` | The routes: job, resume, plan, session, feedback, reports, credits, health |
| `components/` | The setup screen, the three questions, the interview and the report |
| `scripts/` | `setup` (keys and the agent), `customize-prompt` |
| `test/` | Tests with fake services |

## Extending it

### Assess something new in the interview

**Just a rule (no code).** To make the report pay attention to something it already has room for, add a rule to
`feedback.md`, for example `- In every answer, note whether the candidate said "jeg" or only "vi".` Use
`npm run customize-prompt -- feedback` to keep your change out of the default. The rule shows up inside the existing
sections (focus areas, notes, tips). To have the interviewer react to it during the call too, add a matching rule to
`interviewer.md` (follow-ups) or `coaching.md` (the tip after each question).

**A new section of the report.** To assess a new thing on its own, such as Danish workplace tone (too humble, too
formal) or answer structure (situation, action, result), give it a field all the way through. "Your introduction" is
the worked example to copy:

1. **`lib/types.ts`:** add the field to `FeedbackSchema`, with a `.catch(…)` default, so a report without it still loads
   (older reports, or a model that leaves it out).
2. **`lib/prompts.ts`:** add it to the JSON shape in the feedback prompt, with a one-line description of each part.
   The model fills in exactly this shape.
3. **`prompts/feedback.md`:** explain how to judge it, what good looks like, and what not to invent.
4. **`lib/reports.ts`:** write it into the saved Markdown report in `reportMarkdown`.
5. **`components/FeedbackStep.tsx`:** show it on the report screen.
6. **Tests:** a default in `test/schemas.test.ts`, the Markdown in `test/reports.test.ts`, the prompt text in
   `test/prompts.test.ts`. Then `npm run check`.

If the new thing should also be practised *before* the call, add it to `components/CallPrep.tsx` (the introduction
structure there comes from `ui.introStructure` in `lib/languages.ts`). If the questions themselves should change, edit
`plan.md`: it decides what the three questions are about.

### Add an explanation language for the report

The report's explanations can be in any language the model writes well; corrections always stay in Danish. To add one,
for example French:

1. **`lib/types.ts`:** add `fr: { label: "Français", name: "French" }` to `REPORT_LANGUAGES`. It appears in the
   "Explanations in" list.
2. **`prompts/grammar-contrasts.md`:** add a `<!-- part: fr -->` with how French grammar differs from Danish, a few
   lines per point, so the report can explain Danish through French.
3. **`lib/promptFiles.mjs`:** add `"fr"` to the parts of `grammar-contrasts` in `PROMPT_SPEC`.
4. `npm test` checks that the new part is there and well-formed.

How good the comparisons are depends on how well the model knows both languages; check a few reports before relying on it.

### Make it for another interview language

The app is written for Danish, but nothing in the design is Danish-only: Swedish, Norwegian or German interviews work
the same way. It's a fork rather than a setting. Everything Danish lives in these places:

| Where | What to translate or adapt |
|---|---|
| `prompts/plan.md` | How to write questions in the language, and the local language tests used to read the level from a CV (for Danish: Prøve i Dansk, Studieprøven) |
| `prompts/interviewer.md`, `prompts/coaching.md` | The interviewer's instructions and fixed phrases (for Danish: "Lille sprogtip", "Godt, vi fortsætter") |
| `prompts/levels.md` | What A2, B1, B2 and C1 mean for wording and speaking speed |
| `prompts/feedback.md` | The typical mistakes of learners of that language (for Danish: V2 word order, "ikke" placement, en/et) |
| `prompts/grammar-contrasts.md` | Each explanation language compared with the new language |
| `lib/languages.ts` | `DANISH`: the language's name, the call-screen phrases ("taler…", "Din tur"), the "Useful phrases", and the introduction's sentence starters |
| `scripts/setup.mjs` | The agent's `language` (`"da"`), its test prompt and first message; then run `npm run setup` |
| `components/InterviewStep.tsx` | The start button ("Start samtalen") |
| `lib/reports.ts` | `lastFocus` only reads reports in Danish; use the new language's name |
| `app/`, `README.md`, `docs/` | The name, the texts and the examples |

Some field names in the plan still end in `Da` (`questionDa`, `openingDa`); they simply mean "in the interview
language", so you can keep them. Pick a native voice for the new language in the ElevenLabs Voice Library, then run
`npm run check` and a few practice calls: the model's quality differs more between languages than you might expect.

## Decisions

- **No database, no accounts.** Reports are Markdown files.
- **Local only.** `npm run dev` and `npm start` listen on `127.0.0.1`. Every call costs money on the user's keys and there's
  no login, so it isn't meant to be hosted.
- **One model call per step**, each returning JSON that is validated before use.
- **No web search.** It keeps setup to two keys. The company brief comes from the job ad. A research add-on would never
  search people by name.
- **Dynamic variables for the prompt, overrides only for language and voice.** The whole interviewer prompt is built by the
  app, so it's versioned and tested. Variables need no permissions; overrides do, so they're used only where nothing else
  works.
- **Two transcripts.** The browser records one live; the server prefers the official ElevenLabs one when it's complete.

## Status and limits

- The language level is an informal estimate from a transcript. Pronunciation isn't assessed, and speech-to-text can hide or
  add small mistakes.
- LinkedIn and some other job sites block automated reading; the user pastes the text instead.
- Open models differ in Danish quality; English is stronger across models.

## Roadmap

- [ ] Coaching on Danish interview style: concrete over impressive, open about mistakes, straight answers to awkward questions
- [ ] Optional research add-on: company news, salary ranges, the candidate's own portfolio
- [ ] An evaluation set: sample CVs and transcripts to compare prompts and models
- [ ] A free local voice mode for practising single answers
- [ ] Progress over time from the saved reports (the last report already steers the next interview)
