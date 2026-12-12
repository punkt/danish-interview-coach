# Danish Interview Coach: instructions for coding assistants

A local Next.js app (TypeScript) for practising a Danish job interview out loud. Nebius (an OpenAI-compatible API) reads
the job ad, writes the plan (the level and three questions) and writes the report; an ElevenLabs voice agent runs the
interview. There is no database and no login. The app is meant to run only on the user's own computer, on `127.0.0.1`.

## Rules

- **Never ask for, print or commit API keys.** Keys live only in `.env.local` (git-ignored). If the user pastes a key into
  the chat, tell them to replace it. Don't add keys to `.env.example`, code, tests or docs.
- **Never commit** `.env.local`, `reports/` (real CVs and transcripts), `prompts.local/` or `.data/`.
- Don't suggest hosting the app publicly: it has no login, and every call costs money on the user's own keys.
- **Prompts are files.** What the AI is told lives in `prompts/*.md` with `<!-- part: … -->` sections and `{{placeholders}}`,
  checked against `PROMPT_SPEC` in `lib/promptFiles.mjs`. JSON shapes and the "never invent facts" rules stay in code
  (`lib/prompts.ts`, `lib/types.ts`). To change behaviour, prefer editing a prompt over code.
- For a personal tweak that should survive updates, copy the prompt with `npm run customize-prompt -- <name>` and edit
  `prompts.local/<name>.md`. For a change meant for everyone (or a fork), edit `prompts/` directly.
- Finish every change with `npm run check` (types, the tests with fake services, and the build). No keys are needed.
  If the typecheck complains about a missing file under `.next/`, delete `.next/` and run it again.

## Map

| Where | What |
|---|---|
| `components/SetupStep.tsx` | Step 1: CV, job ad, follow-ups, explanation language |
| `components/CallPrep.tsx`, `components/InterviewStep.tsx` | Step 2: before the call (introduction structure, "Peek at your questions") and the call |
| `components/FeedbackStep.tsx` | Step 3: the report screen |
| `app/api/*` | `job` (read the ad), `plan`, `session` (ElevenLabs token), `feedback`, `reports`, `credits`, `health`, `resume` (PDF) |
| `lib/prompts.ts` | Builds every prompt from `prompts/` and adds the JSON shapes |
| `lib/types.ts` | Zod schemas (plan, feedback, settings), `REPORT_LANGUAGES`, follow-ups and session length |
| `lib/languages.ts` | `DANISH`: the phrases on screen and the introduction's sentence starters |
| `lib/reports.ts` | Saving reports as Markdown, and the last report's focus points |
| `scripts/setup.mjs` | Saves the keys and creates or updates the ElevenLabs agent (language, voice, model) |
| `docs/developers.md` | Settings, how it works, and **Extending it** (the recipes below in more detail) |

## Recipes

**Switch the interview language to English** (or another language). This is a fork-level change; do all of it:

1. In `prompts/`, rewrite the Danish-specific parts for the new language: `plan.md` (how to write the questions, and which
   language tests show a level on a CV), `interviewer.md` and `coaching.md` (the instructions and the fixed phrases such
   as "Lille sprogtip" and "Godt, vi fortsætter"), `levels.md`, and `feedback.md` (the typical mistakes of learners of
   that language). In `grammar-contrasts.md`, compare each explanation language with the new language, or, for English,
   consider removing explanation languages the user doesn't need (then update `REPORT_LANGUAGES` and `PROMPT_SPEC`).
2. In `lib/languages.ts`, translate `DANISH` (its name, the call-screen phrases such as "taler…" and "Din tur", the useful
   phrases and the introduction starters). Renaming the constant is optional.
3. In `scripts/setup.mjs`, set the agent's `language` (`"da"` → `"en"`) and translate its test prompt and first message.
4. In `components/InterviewStep.tsx`, translate the start button ("Start samtalen").
5. In `lib/reports.ts`, make `lastFocus` read reports in the new language instead of `"Danish"`.
6. Update the visible texts that say "Danish" (`app/page.tsx`, `app/layout.tsx`, `components/`, `README.md`, `docs/`).
7. Run `npm run check`, then tell the user to run `npm run setup` (it updates the agent) and to pick a native voice for the
   new language in the ElevenLabs Voice Library. Field names ending in `Da` (`questionDa`, `openingDa`) can stay: they
   mean "in the interview language".

**Assess something new.** For a rule within the existing report, add it to `prompts/feedback.md` (and, to react during
the call, to `interviewer.md` or `coaching.md`). For a new section of the report, follow "Your introduction" as the
example: a field in `FeedbackSchema` (`lib/types.ts`) with a `.catch(…)` default; the JSON shape in the feedback prompt
(`lib/prompts.ts`); how to judge it in `prompts/feedback.md`; `reportMarkdown` (`lib/reports.ts`); `FeedbackStep.tsx`;
tests in `test/schemas.test.ts`, `test/reports.test.ts` and `test/prompts.test.ts`.

**Add an explanation language.** Add it to `REPORT_LANGUAGES` (`lib/types.ts`), add a `<!-- part: xx -->` to
`prompts/grammar-contrasts.md`, and add the code to the `grammar-contrasts` parts in `PROMPT_SPEC`.

**Change the questions or the interviewer.** The questions come from `prompts/plan.md`. To change how many there are, change
`QUESTION_COUNT` in `lib/types.ts` and the "three" in `plan.md` and `interviewer.md` together; follow-ups and tips from `prompts/interviewer.md` and `prompts/coaching.md`. A stronger model for the
live call: set `ELEVENLABS_LLM` in `.env.local` and run `npm run setup`. A different Nebius model: `NEBIUS_MODEL`.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
