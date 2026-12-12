/**
 * Saved reports (server only).
 *
 * Every feedback report is saved on this computer as soon as it's written, in reports/ (ignored by Git):
 * a Markdown file to read, print or share, and a JSON file the Reports page uses. Nothing leaves the computer.
 * Turn it off with SAVE_REPORTS=false in .env.local.
 */
import { mkdir, readdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import type { Feedback, TranscriptTurn } from "./types";

export interface ReportMeta {
  jobTitle: string;
  companyName: string;
  /** "Full interview" or "Practised one answer: …" */
  session: string;
  level: string;
  createdAt: string;
  /** The interview language, e.g. "Danish" (older reports have none). */
  language?: string;
}

export interface SavedReport {
  id: string;
  meta: ReportMeta;
  feedback: Feedback;
  transcript: TranscriptTurn[];
}

export function reportsEnabled(): boolean {
  return (process.env.SAVE_REPORTS ?? "").trim().toLowerCase() !== "false";
}

/** The reports/ folder in the project (REPORTS_DIR moves it, e.g. for tests). */
function reportsDir() {
  return process.env.REPORTS_DIR || path.join(/* turbopackIgnore: true */ process.cwd(), "reports");
}

/** A readable, safe file name with the time first: "2026-12-06 20-14-05 Example Voice Labs Solutions Engineer". */
export function reportId(meta: Pick<ReportMeta, "createdAt" | "companyName" | "jobTitle">): string {
  const d = new Date(meta.createdAt);
  const local = new Date(d.getTime() - d.getTimezoneOffset() * 60_000).toISOString();
  const stamp = `${local.slice(0, 10)} ${local.slice(11, 13)}-${local.slice(14, 16)}-${local.slice(17, 19)}`;
  const name = [meta.companyName, meta.jobTitle]
    .filter(Boolean)
    .join(" ")
    .normalize("NFKD")
    .replace(/[^\p{L}\p{N} -]+/gu, "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 60);
  return `${stamp}${name ? ` ${name}` : ""}`;
}

/** Only ids the app itself made: no slashes or dots, so a request can never reach other files. */
export function isReportId(id: string): boolean {
  return /^\d{4}-\d{2}-\d{2} \d{2}-\d{2}-\d{2}[\p{L}\p{N} -]*$/u.test(id) && id.length <= 90;
}

const list = (xs: string[]) => xs.filter(Boolean).map((x) => `- ${x}`);

/** The report as Markdown: what the candidate sees on screen, plus the transcript. */
export function reportMarkdown(meta: ReportMeta, feedback: Feedback, transcript: TranscriptTurn[]): string {
  const out: string[] = [];
  const title = [meta.jobTitle, meta.companyName].filter(Boolean).join(" · ") || "Practice interview";
  out.push(`# Feedback: ${title}`, "");
  const session = meta.language ? `${meta.session} in ${meta.language}` : meta.session;
  out.push(`${session} · level ${meta.level} · ${new Date(meta.createdAt).toLocaleString("en-GB")}`, "");
  if (feedback.cefrEstimate) out.push(`**Estimated level:** ${feedback.cefrEstimate} (informal)`, "");
  if (feedback.summary) out.push(feedback.summary, "");
  if (feedback.strengths.length) out.push("## What went well", "", ...list(feedback.strengths), "");
  if (feedback.focusAreas.length) {
    out.push("## Focus on next time", "");
    for (const f of feedback.focusAreas) {
      out.push(`### ${f.title}`, "", f.explanation, "");
      if (f.example) out.push(`_${f.example}_`, "");
    }
  }
  const intro = feedback.introduction;
  if (intro.covered.length || intro.missing.length || intro.strongerVersion) {
    out.push("## Your introduction", "");
    if (intro.covered.length) out.push("**You covered:**", "", ...list(intro.covered), "");
    if (intro.missing.length) out.push("**Add next time:**", "", ...list(intro.missing), "");
    if (intro.strongerVersion) out.push("**A stronger version, from your own words** (say it out loud):", "", `> ${intro.strongerVersion}`, "");
    if (intro.tip) out.push(`**Tip:** ${intro.tip}`, "");
  }
  if (feedback.answers.length) {
    out.push("## Answer by answer", "");
    feedback.answers.forEach((a, i) => {
      out.push(`### ${i + 1}. ${a.question}`, "");
      if (a.youSaid) out.push(`**You said:** ${a.youSaid}`, "");
      if (a.corrected) out.push(`**Corrected:** ${a.corrected}`, "");
      if (a.moreNatural) out.push(`**More natural:** ${a.moreNatural}`, "");
      if (a.notes.length) out.push(...list(a.notes), "");
      if (a.contentTip) out.push(`**Tip:** ${a.contentTip}`, "");
    });
  }
  if (feedback.vocabularyToLearn.length) {
    out.push(
      "## Words to learn",
      "",
      "| Word or phrase | Translation | Example |",
      "| --- | --- | --- |",
      ...feedback.vocabularyToLearn.map((v) => `| ${v.da} | ${v.en} | ${v.example} |`),
      "",
    );
  }
  if (feedback.caveat) out.push(`_${feedback.caveat}_`, "");
  if (transcript.length) {
    out.push("## Transcript", "");
    for (const t of transcript) out.push(`**${t.role === "agent" ? "Interviewer" : "You"}:** ${t.message}`, "");
  }
  return out.join("\n");
}

/** Saves the report and returns its id, or null when saving is off or fails (the report is still shown). */
export async function saveReport(meta: ReportMeta, feedback: Feedback, transcript: TranscriptTurn[]): Promise<string | null> {
  if (!reportsEnabled()) return null;
  try {
    await mkdir(/* turbopackIgnore: true */ reportsDir(), { recursive: true });
    let id = reportId(meta);
    // Two reports in the same second (a retried feedback): keep both.
    const existing = new Set(await readdir(/* turbopackIgnore: true */ reportsDir()));
    for (let n = 2; existing.has(`${id}.json`); n++) id = `${reportId(meta)} ${n}`;
    const saved: SavedReport = { id, meta, feedback, transcript };
    await writeFile(/* turbopackIgnore: true */ path.join(reportsDir(), `${id}.json`), JSON.stringify(saved, null, 2), "utf8");
    await writeFile(/* turbopackIgnore: true */ path.join(reportsDir(), `${id}.md`), reportMarkdown(meta, feedback, transcript), "utf8");
    return id;
  } catch (e) {
    console.warn("Couldn't save the report:", (e as Error).message);
    return null;
  }
}

export interface ReportSummary {
  id: string;
  meta: ReportMeta;
  cefrEstimate: string;
}

/** Newest first. */
export async function listReports(): Promise<ReportSummary[]> {
  let files: string[] = [];
  try {
    files = await readdir(/* turbopackIgnore: true */ reportsDir());
  } catch {
    return [];
  }
  const out: ReportSummary[] = [];
  for (const f of files.filter((f) => f.endsWith(".json"))) {
    try {
      const r = JSON.parse(await readFile(/* turbopackIgnore: true */ path.join(reportsDir(), f), "utf8")) as SavedReport;
      out.push({ id: r.id, meta: r.meta, cefrEstimate: r.feedback?.cefrEstimate ?? "" });
    } catch {
      /* skip a damaged file */
    }
  }
  return out.sort((a, b) => b.meta.createdAt.localeCompare(a.meta.createdAt));
}

export async function readReport(id: string): Promise<SavedReport | null> {
  if (!isReportId(id)) return null;
  try {
    return JSON.parse(await readFile(/* turbopackIgnore: true */ path.join(reportsDir(), `${id}.json`), "utf8")) as SavedReport;
  } catch {
    return null;
  }
}

export async function readReportMarkdown(id: string): Promise<string | null> {
  if (!isReportId(id)) return null;
  try {
    return await readFile(/* turbopackIgnore: true */ path.join(reportsDir(), `${id}.md`), "utf8");
  } catch {
    return null;
  }
}

/**
 * What the candidate's most recent report said to work on: its focus areas, as short lines ("Word order after fordi: …").
 * The next interview gives them chances to practise exactly that. Empty when there's no report (or saving is off).
 */
export async function lastFocus(): Promise<string[]> {
  if (!reportsEnabled()) return [];
  const latest = (await listReports()).find((r) => (r.meta.language ?? "Danish") === "Danish"); // skip reports from older English interviews
  if (!latest) return [];
  const report = await readReport(latest.id);
  return (report?.feedback?.focusAreas ?? [])
    .filter((f) => f.title?.trim())
    .slice(0, 3)
    .map((f) => {
      const why = f.explanation?.trim() ?? "";
      return why ? `${f.title.trim()}: ${why.length > 160 ? `${why.slice(0, 157).trimEnd()}…` : why}` : f.title.trim();
    });
}
