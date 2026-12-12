import { z } from "zod";

/* ------------------------------------------------------------------ */
/* Options the candidate picks on the setup screen                     */
/* ------------------------------------------------------------------ */

export const LEVELS = ["A2", "B1", "B2", "C1"] as const;
export type Level = (typeof LEVELS)[number];

/**
 * Languages for the written report, and for beginners' short explanations during the call.
 * To add one: add a line here (code → label shown in the app, and the language's English name for the AI).
 */
export const REPORT_LANGUAGES = {
  en: { label: "English", name: "English" },
  ro: { label: "Română", name: "Romanian" },
  pl: { label: "Polski", name: "Polish" },
  uk: { label: "Українська", name: "Ukrainian" },
  it: { label: "Italiano", name: "Italian" },
  es: { label: "Español", name: "Spanish" },
  pt: { label: "Português", name: "Portuguese" },
} as const;
export type FeedbackLanguage = keyof typeof REPORT_LANGUAGES;
const LANGUAGE_CODES = Object.keys(REPORT_LANGUAGES) as [FeedbackLanguage, ...FeedbackLanguage[]];

/** The language a beginner gets short explanations in during the call. */
export function supportLanguage(lang: FeedbackLanguage): string {
  return REPORT_LANGUAGES[lang].name;
}

/** How many follow-up questions the interviewer asks after each answer, to find out the candidate's own contribution. */
export const FOLLOW_UPS = [1, 2] as const;
export type FollowUps = (typeof FOLLOW_UPS)[number];

/** Every interview asks this many questions: the introduction and two about the CV. */
export const QUESTION_COUNT = 3;

/**
 * About how long the interview takes: per question an answer (~1½ min), each follow-up (~1 min) and a short language tip,
 * plus a minute for the opening and the goodbye. The call ends on its own two minutes after this.
 */
export function sessionMinutes(settings: Pick<InterviewSettings, "followUps">): number {
  return 1 + QUESTION_COUNT * (2 + settings.followUps);
}

export interface InterviewSettings {
  /** The candidate's Danish level, read from the CV by the plan (B1 when the CV doesn't say). */
  level: Level;
  /** The language the report's explanations (and a beginner's short hints during the call) are in. */
  feedbackLanguage: FeedbackLanguage;
  /** Follow-up questions after each answer. */
  followUps: FollowUps;
}

/* ------------------------------------------------------------------ */
/* Job ad and company brief (Nebius)                                  */
/* ------------------------------------------------------------------ */

const str = z.string().catch("");
const strArr = z.array(z.string()).catch([]);

export const JobSchema = z.object({
  companyName: str,
  jobTitle: str,
  location: str,
  adLanguage: str,
  summary: str,
  responsibilities: strArr,
  requirements: strArr,
  niceToHave: strArr,
  companyWebsite: str,
});
export type Job = z.infer<typeof JobSchema>;

export const CompanySchema = z.object({
  about: str,
  productsAndServices: strArr,
  cultureAndValues: strArr,
  recentNews: strArr,
  talkingPoints: strArr,
});
export type Company = z.infer<typeof CompanySchema>;

export interface Source {
  title: string;
  url: string;
}

/** How the job ad was read: pasted text, or fetched directly from the link. */
export type ReadWith = "text" | "page";

export interface ResearchResult {
  job: Job;
  company: Company;
  sources: Source[];
  /** Non-fatal problems to show the candidate. */
  warnings: string[];
}

/* ------------------------------------------------------------------ */
/* Interview plan (Nebius)                                             */
/* ------------------------------------------------------------------ */

const Vocab = z.object({ da: str, en: str });

/** "intro" is question 1; the other two are about the CV ("experience"), or about the ad's requirements without a CV. */
export const QUESTION_CATEGORIES = ["intro", "experience", "technical", "behavioral"] as const;

export const QuestionSchema = z.object({
  id: z.string().catch(() => Math.random().toString(36).slice(2, 8)),
  category: z.enum(QUESTION_CATEGORIES).catch("experience"),
  questionDa: str,
  questionEn: str,
  whyTheyAsk: str,
  answerHints: strArr,
  vocabulary: z.array(Vocab).catch([]),
  /** "gap": probes a gap between CV and ad; "tricky": a hard or uncomfortable question; else "common". */
  tag: z.enum(["common", "tricky", "gap"]).catch("common"),
});
export type Question = z.infer<typeof QuestionSchema>;

export const EMPTY_COMPANY = { about: "", productsAndServices: [], cultureAndValues: [], recentNews: [], talkingPoints: [] };

export const PlanSchema = z.object({
  /** A short brief about the company, written from the job ad alone. */
  company: CompanySchema.catch(EMPTY_COMPANY),
  /** The candidate's Danish level as the CV shows it (B1 when it doesn't say). */
  level: z.enum(LEVELS).catch("B1"),
  interviewer: z
    .object({ name: z.string().catch("Mette"), title: z.string().catch("HR-partner") })
    .catch({ name: "Mette", title: "HR-partner" }),
  openingDa: str,
  closingDa: str,
  cvHighlights: strArr,
  gaps: strArr,
  /** The three questions: the introduction, then two about the CV. */
  questions: z.array(QuestionSchema).min(1),
});
export type Plan = z.infer<typeof PlanSchema>;

/* ------------------------------------------------------------------ */
/* Transcript + feedback                                               */
/* ------------------------------------------------------------------ */

export interface TranscriptTurn {
  role: "user" | "agent";
  message: string;
}

export const FeedbackSchema = z.object({
  cefrEstimate: str,
  summary: str,
  strengths: strArr,
  focusAreas: z
    .array(z.object({ title: str, explanation: str, example: str }))
    .catch([]),
  /** The introduction against the four-part structure (who you are, experience with a result, why this job, why Denmark). */
  introduction: z
    .object({ covered: strArr, missing: strArr, strongerVersion: str, tip: str })
    .catch({ covered: [], missing: [], strongerVersion: "", tip: "" }),
  answers: z
    .array(
      z.object({
        question: str,
        youSaid: str,
        corrected: str,
        moreNatural: str,
        notes: strArr,
        contentTip: str,
      }),
    )
    .catch([]),
  vocabularyToLearn: z.array(z.object({ da: str, en: str, example: str })).catch([]),
  caveat: str,
});
export type Feedback = z.infer<typeof FeedbackSchema>;

/* ------------------------------------------------------------------ */
/* Request validation shared by the API routes                         */
/* ------------------------------------------------------------------ */

export const SettingsSchema = z.object({
  level: z.enum(LEVELS).catch("B1"),
  // A language that is no longer offered falls back to English.
  feedbackLanguage: z.enum(LANGUAGE_CODES).catch("en"),
  followUps: z.coerce.number().pipe(z.union([z.literal(1), z.literal(2)])).catch(1),
});
