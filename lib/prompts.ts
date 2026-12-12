/**
 * Builds every prompt the app sends to the AI.
 *
 * The WORDS live in prompts/*.md (your own versions in prompts.local/*.md win). This file only decides
 * which text is used when, fills in the placeholders, and adds the JSON shapes the app needs to read the answers.
 * See prompts/README.md.
 */
import { renderPrompt } from "./promptFiles.mjs";
import {
  LEVELS,
  sessionMinutes,
  type Company,
  type Level,
  type FeedbackLanguage,
  type InterviewSettings,
  type Job,
  type Plan,
  type TranscriptTurn,
  REPORT_LANGUAGES,
  supportLanguage,
} from "./types";

/* ------------------------------------------------------------------ */
/* Shared helpers                                                      */
/* ------------------------------------------------------------------ */

const bulletList = (xs: string[]) => (xs.length ? xs.map((x) => `- ${x}`).join("\n") : "- (none)");

/** The no-invention rule is always part of the prompt, even if someone deletes it from their own copy. */
function ensureNoInvention(text: string, rule: string): string {
  return /(never|not) invent/i.test(text) ? text : `${text}\n\n${rule}`;
}

const NO_INVENTION = "Never invent facts about the candidate, the company or the job.";

/** The JSON shapes stay in code: the app's screens depend on these exact fields. */
const withShape = (instructions: string, shape: string) => `${instructions}\n\n${shape}`;

const levelText = (level: Level, kind: "writing" | "speaking") => renderPrompt("levels", `${level}-${kind}`);
const isBeginner = (level: Level) => level === "A2" || level === "B1";

/* ------------------------------------------------------------------ */
/* 1. Job ad parsing                                                   */
/* ------------------------------------------------------------------ */

const JOB_SHAPE = `JSON shape:
{
  "companyName": string,
  "jobTitle": string,
  "location": string,
  "adLanguage": "da" | "en" | other ISO code,
  "summary": string (2-3 sentences in English),
  "responsibilities": string[],
  "requirements": string[],
  "niceToHave": string[],
  "companyWebsite": string (only if stated or obvious from the ad, else "")
}`;

export function jobParseSystem(): string {
  return withShape(renderPrompt("read-job-ad"), JOB_SHAPE);
}

/* ------------------------------------------------------------------ */
/* 2. Interview plan                                                   */
/* ------------------------------------------------------------------ */

const PLAN_SHAPE = `JSON shape:
{
  "company": {
    "about": string (2-4 sentences: what the company does, size, where in Denmark),
    "productsAndServices": string[],
    "cultureAndValues": string[],
    "talkingPoints": string[] (2-4 things the candidate could mention to show they did their homework)
  },
  "level": "A2" | "B1" | "B2" | "C1",
  "interviewer": { "name": string, "title": string },
  "openingDa": string,
  "closingDa": string,
  "cvHighlights": string[],
  "gaps": string[],
  "questions": [
    {
      "id": "q1",
      "category": "intro" | "experience" | "technical" | "behavioral",
      "questionDa": string,
      "questionEn": string,
      "whyTheyAsk": string,
      "tag": "common" | "tricky" | "gap",
      "answerHints": string[],
      "vocabulary": [{ "da": string, "en": string }]
    }
  ] (exactly 3)
}`;

export function planSystemPrompt(): string {
  const text = renderPrompt("plan", undefined, {
    levels: LEVELS.map((l) => `- ${l}: ${levelText(l, "writing")}`).join("\n"),
  });
  return withShape(ensureNoInvention(text, "Never invent facts about the candidate or the company."), PLAN_SHAPE);
}

export function planUserPrompt(args: { job: Job; resume: string }): string {
  const { job, resume } = args;
  return `JOB:
${JSON.stringify(job, null, 2)}

CANDIDATE CV:
${resume.slice(0, 12000) || "(no CV provided: ask about the job's requirements, use level B1, and leave cvHighlights and gaps empty)"}`;
}

/* ------------------------------------------------------------------ */
/* 3. ElevenLabs interviewer system prompt                             */
/* ------------------------------------------------------------------ */

/** Sent to the agent (as a contextual update) about a minute before the time limit. The session route passes it to the browser. */
export function oneMinuteWarning(): string {
  return renderPrompt("interviewer", "one-minute-warning");
}

function coachingText(level: Level, lang: FeedbackLanguage): string {
  const file = "coaching";
  const levelNote = isBeginner(level)
    ? renderPrompt(file, "per-answer-beginner", { support_language: supportLanguage(lang) })
    : renderPrompt(file, "per-answer-advanced");
  return renderPrompt(file, "per-answer", { level_note: levelNote, support_language: supportLanguage(lang) });
}

/** The "last-session" part with the candidate's earlier focus points, or nothing on a first practice. */
function lastSessionText(focus: string[] = []): string {
  return focus.length ? renderPrompt("interviewer", "last-session", { previous_focus: bulletList(focus) }) : "";
}

export function interviewerPrompt(args: {
  plan: Plan;
  job: Job;
  company: Company;
  settings: InterviewSettings;
  /** What the candidate's last report said to work on (see lastFocus in lib/reports.ts). */
  previousFocus?: string[];
}): string {
  const { plan, job, company, settings } = args;
  const questions = plan.questions
    .map((q, i) => `${i + 1}. ${q.questionDa}${q.whyTheyAsk ? `  (listen for: ${q.whyTheyAsk})` : ""}`)
    .join("\n");

  const text = renderPrompt("interviewer", "main", {
    "interviewer.name": plan.interviewer.name,
    "interviewer.title": plan.interviewer.title,
    "company.name": job.companyName || "the company",
    "company.about": company.about,
    "company.culture": company.cultureAndValues.slice(0, 5).join("; "),
    "job.title": job.jobTitle,
    "job.summary": job.summary,
    "job.requirements": job.requirements.slice(0, 8).join("; "),
    level: settings.level,
    "level.speaking": levelText(settings.level, "speaking"),
    cv_highlights: bulletList(plan.cvHighlights),
    gaps: bulletList(plan.gaps),
    questions,
    follow_ups: settings.followUps === 2 ? "TWO" : "ONE",
    minutes: sessionMinutes(settings),
    closing_line: plan.closingDa || renderPrompt("interviewer", "closing-fallback"),
    support_language: supportLanguage(settings.feedbackLanguage),
    coaching: coachingText(settings.level, settings.feedbackLanguage),
    last_session: lastSessionText(args.previousFocus),
  });
  return ensureNoInvention(text, NO_INVENTION);
}

/* ------------------------------------------------------------------ */
/* 4. Post-interview feedback report                                   */
/* ------------------------------------------------------------------ */

const FEEDBACK_SHAPE = `JSON shape:
{
  "cefrEstimate": string (informal, e.g. "B1", "B1+/B2"),
  "summary": string (3-4 sentences: overall impression of the candidate's language and of the interview performance),
  "strengths": string[] (2-4),
  "focusAreas": [ { "title": string, "explanation": string (what to do differently next time), "example": string (wrong → right, in the interview language) } ] (max 3),
  "introduction": {
    "covered": string[] (the parts of the four-part structure the candidate covered, each with a few words on how),
    "missing": string[] (the parts that were missing or thin, each with what to add),
    "strongerVersion": string (the introduction rewritten in the interview language, 60-90 seconds spoken, from their own facts),
    "tip": string (one sentence: the single most useful change to the introduction's structure or length)
  },
  "answers": [
    {
      "question": string (the interviewer's question as asked, shortened),
      "youSaid": string (the candidate's key sentence(s), verbatim, trimmed),
      "corrected": string (the same, grammatically corrected, minimal changes),
      "moreNatural": string (how a native speaker would phrase a strong answer with the same content, 2-4 sentences),
      "notes": string[] (each one specific correction explained),
      "contentTip": string (one tip to make the answer stronger for this job)
    }
  ],
  "vocabularyToLearn": [ { "da": string, "en": string, "example": string } ] (6-10, useful for this job),
  "caveat": string (one sentence: this is an informal estimate from a transcript, not a test result; pronunciation not assessed)
}`;

/** Report languages with notes on how their grammar differs from the interview language (prompts/grammar-contrasts.md). */
export const GRAMMAR_CONTRASTS = ["ro", "pl", "uk", "it", "es", "pt"] as const;

export function feedbackSystemPrompt(level: Level, language: FeedbackLanguage = "en"): string {
  const lang = `clear, natural ${REPORT_LANGUAGES[language].name}`;
  const main = ensureNoInvention(
    renderPrompt("feedback", "main", {
      level,
      explanation_language: lang,
    }),
    "Never invent answers.",
  );
  const contrast = (GRAMMAR_CONTRASTS as readonly string[]).includes(language)
    ? `\n${renderPrompt("feedback", "compare-grammar", {
        native_language: REPORT_LANGUAGES[language].name,
        contrast_notes: renderPrompt("grammar-contrasts", language),
      })}`
    : "";
  return `${withShape(main, FEEDBACK_SHAPE)}${contrast}`;
}

export function feedbackUserPrompt(args: { transcript: TranscriptTurn[]; plan: Plan; jobTitle: string; followUps: number }): string {
  const lines = args.transcript
    .filter((t) => t.message.trim())
    .map((t) => `${t.role === "agent" ? "INTERVIEWER" : "CANDIDATE"}: ${t.message.trim()}`)
    .join("\n");
  return `JOB: ${args.jobTitle}
SESSION TYPE: three questions, ${args.followUps} follow-up question(s) after each answer, a short language tip after each question

PLANNED QUESTIONS:
${args.plan.questions.map((q, i) => `${i + 1}. ${q.questionDa}`).join("\n")}

TRANSCRIPT:
${lines.slice(0, 40000)}`;
}
