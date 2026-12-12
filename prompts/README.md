# Prompts

Everything the AI is told lives in these Markdown files, in plain English. Change them to make the interviewer stricter or kinder, to add questions for your field, or to make the feedback focus on the mistakes your students make. No coding needed.

## Change a prompt in three steps

1. **Copy the file you want to change** into your own folder:

   ```
   npm run customize-prompt -- interviewer
   ```

   This copies `prompts/interviewer.md` to `prompts.local/interviewer.md`. (Or copy it by hand: create a folder called `prompts.local` next to `prompts` and copy the file into it.)

2. **Edit your copy** in `prompts.local/` with any text editor. The app reads it fresh every time, so the next plan, interview or report uses it; no restart needed.

3. **Check it:** reload the app. If a placeholder or part is wrong, a box at the top names the file and line. (`npm test`
   checks your copies too.)

Your copies in `prompts.local/` are ignored by Git and survive updates: a new version of the app updates `prompts/`, never your folder. To go back to the default, delete your copy.

If you think your change would help everyone, describe it in an issue.

## The files

| File | What it controls | Used by |
|---|---|---|
| `read-job-ad.md` | How the job ad is read into title, company, requirements | Nebius, once per job ad |
| `plan.md` | The three questions (the introduction, two about the CV), the Danish level read from the CV, a short company brief, the opening and closing lines | Nebius, once per job ad |
| `feedback.md` | The written report: tone, typical mistakes of Danish learners, what to look for | Nebius, after the call |
| `levels.md` | How simple the Danish is at A2, B1, B2 and C1, when writing the plan and when speaking | Plan and voice |
| `interviewer.md` | The voice interviewer: role, tone, the follow-ups about the candidate's own contribution, the closing line | ElevenLabs, during the call |
| `coaching.md` | The language tip after each question ("Lille sprogtip") | ElevenLabs, during the call |
| `grammar-contrasts.md` | Per explanation language: how its grammar differs from Danish. Used when the report is in that language | Nebius, after the call |

## How the files work

- **Comments** `<!-- like this -->` are notes for people. They are never sent to the AI. Each file starts with one that explains it and lists its placeholders.
- **Parts.** Some files are split into named parts with a line like `<!-- part: A2-writing -->`. Keep these lines; the app looks the parts up by name. Change the text under them as you like.
- **Placeholders** like `{{job.title}}` or `{{level}}` are filled in by the app. Each file's first comment lists the ones it can use. A misspelled one, like `{{job.titel}}`, stops with a clear message naming the file and line, so it never reaches the AI.
- **An empty placeholder disappears**, including the blank lines around it. That's how optional sections (such as the last session's focus points) leave no gap.

## What stays in the code (on purpose)

- **The JSON shapes** the AI must answer in. The plan and report screens depend on these exact fields, so they are added after your text automatically. If you change what the rules ask for (for example the number of focus areas), keep the field names the same.
- **The logic:** that there are three questions, how long the interview takes, when the one-minute warning is sent.
- **The no-invention rule.** If a prompt no longer says "never invent" (or "do not invent"), the app adds "Never invent facts about the candidate, the company or the job." at the end. Practice built on invented facts is worse than no practice.

## Ideas

- **A more formal interviewer** for public-sector or law-firm interviews: in `interviewer.md`, change the line that says *"friendly, curious, professional, informal "du"-form"*.
- **Questions for your field:** in `plan.md`, add a rule, for example *"- If the job is in healthcare, include one question about patient safety."*
- **Feedback for your students:** add or sharpen the contrasts for their first language in `grammar-contrasts.md` (the report explains each mistake through that language).
- **Shorter tips during the call:** in `coaching.md` (part `per-answer`), change "max ~25 seconds" and "ONE or TWO".

After any change, run one short practice with the sample job and CV. It costs well under a dollar and shows what your change does.

To assess something new as its own section of the report, add an explanation language, or make the app for another
interview language, see [Extending it](../docs/developers.md#extending-it) in the developer notes.
