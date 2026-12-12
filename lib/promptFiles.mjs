/**
 * Prompt files: the words the AI gets live in prompts/*.md, so anyone can change them without touching code.
 *
 * - prompts/<file>.md        the defaults, part of the project (updated with new versions)
 * - prompts.local/<file>.md  your own version of a file (ignored by Git; wins over the default)
 *
 * A file is plain text. Optional extras:
 * - <!-- comments --> are notes for people and are never sent to the AI.
 * - <!-- part: name --> splits a file into named parts (for example one per level).
 * - {{placeholders}} are filled in by the app. An unknown placeholder is an error with the file and line,
 *   so a typo never reaches the AI (or ElevenLabs, which would read {{…}} as one of its own variables).
 *
 * Plain JavaScript (with types in promptFiles.d.mts) so the scripts can use it without a build step.
 */
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";

const job = ["job.title", "job.summary", "job.requirements"];
const interviewerVars = ["interviewer.name", "interviewer.title"];

/**
 * Every prompt file in prompts/, the parts it must have ([] = the whole file is one text) and the placeholders it may use.
 */
export const PROMPT_SPEC = {
  "read-job-ad": { parts: [], placeholders: [] },
  plan: { parts: [], placeholders: ["levels"] },
  feedback: {
    parts: ["main", "compare-grammar"],
    placeholders: ["level", "explanation_language", "native_language", "contrast_notes"],
  },
  levels: {
    parts: ["A2", "B1", "B2", "C1"].flatMap((l) => [`${l}-writing`, `${l}-speaking`]),
    placeholders: [],
  },
  interviewer: {
    parts: ["main", "last-session", "closing-fallback", "one-minute-warning"],
    placeholders: [
      ...interviewerVars,
      ...job,
      "company.name",
      "company.about",
      "company.culture",
      "level",
      "level.speaking",
      "cv_highlights",
      "gaps",
      "questions",
      "follow_ups",
      "minutes",
      "closing_line",
      "support_language",
      "coaching",
      "last_session",
      "previous_focus",
    ],
  },
  coaching: {
    parts: ["per-answer", "per-answer-beginner", "per-answer-advanced"],
    placeholders: ["level_note", "support_language"],
  },
  "grammar-contrasts": { parts: ["ro", "pl", "uk", "it", "es", "pt"], placeholders: [] },
};

export const PROMPT_FILES = Object.keys(PROMPT_SPEC);

export class PromptError extends Error {
  constructor(message) {
    super(message);
    this.name = "PromptError";
  }
}

function root() {
  return process.env.PROMPTS_ROOT || process.cwd();
}

/** Where a prompt file is read from: your own copy in prompts.local/ if there is one, else the default. */
export function promptSource(file) {
  if (!(file in PROMPT_SPEC)) throw new PromptError(`Unknown prompt file "${file}".`);
  const local = path.join(root(), "prompts.local", `${file}.md`);
  if (existsSync(/* turbopackIgnore: true */ local)) return { path: local, display: `prompts.local/${file}.md`, custom: true };
  return { path: path.join(root(), "prompts", `${file}.md`), display: `prompts/${file}.md`, custom: false };
}

const PART = /<!--\s*part:\s*([A-Za-z0-9_-]+)\s*-->/g;
const COMMENT = /<!--[\s\S]*?-->/g;
const PLACEHOLDER = /\{\{\s*([A-Za-z0-9_.]+)\s*\}\}/g;

/** Split a file into its parts. Each part: its text (comments removed, trimmed) and the line it starts on. */
export function parsePromptText(raw) {
  const text = raw.replace(/\r\n?/g, "\n");
  const markers = [...text.matchAll(PART)];
  const clean = (s) => s.replace(COMMENT, "").trim();
  const lineAt = (index) => text.slice(0, index).split("\n").length;
  if (markers.length === 0) return { whole: { text: clean(text), line: 1, offset: 0 }, parts: new Map(), raw: text };
  const parts = new Map();
  markers.forEach((m, i) => {
    const start = m.index + m[0].length;
    const end = i + 1 < markers.length ? markers[i + 1].index : text.length;
    parts.set(m[1], { text: clean(text.slice(start, end)), line: lineAt(m.index), offset: start });
  });
  return { whole: null, parts, raw: text };
}

function load(file) {
  const src = promptSource(file);
  let raw;
  try {
    raw = readFileSync(/* turbopackIgnore: true */ src.path, "utf8");
  } catch {
    throw new PromptError(`Can't read ${src.display}. Restore it from the project (or delete your copy in prompts.local/).`);
  }
  return { src, parsed: parsePromptText(raw) };
}

/** The template text of a file (or one part of it), as written. Read fresh every time, so edits apply at once. */
export function promptTemplate(file, part) {
  const { src, parsed } = load(file);
  if (!part) {
    if (parsed.whole) return { text: parsed.whole.text, where: src.display, raw: parsed.raw };
    throw new PromptError(`${src.display} is split into parts; the app expected one text. Remove the "part:" markers.`);
  }
  const p = parsed.parts.get(part);
  if (!p) {
    throw new PromptError(
      `${src.display} is missing the part "${part}". Add a line <!-- part: ${part} --> with its text, ` +
        `or delete your copy to use the default.`,
    );
  }
  return { text: p.text, where: `${src.display} (part "${part}")`, raw: parsed.raw };
}

/** Line of the first occurrence outside comments (a comment can mention placeholders as documentation). */
function lineOf(raw, needle) {
  const masked = raw.replace(COMMENT, (m) => m.replace(/[^\n]/g, " "));
  const i = masked.indexOf(needle);
  return i < 0 ? null : raw.slice(0, i).split("\n").length;
}

/**
 * Fill the placeholders. Every placeholder must have a value (an unknown one is an error that names the file and line).
 * An empty value also removes the blank lines around it, so an optional section leaves no gap.
 */
export function fillTemplate(tpl, values) {
  const unknown = new Set();
  const EMPTY = "\u0000";
  let out = tpl.text.replace(PLACEHOLDER, (whole, key) => {
    if (!Object.prototype.hasOwnProperty.call(values, key)) {
      unknown.add(whole);
      return whole;
    }
    const v = values[key];
    return v === "" ? EMPTY : String(v);
  });
  if (unknown.size) {
    const first = [...unknown][0];
    const line = lineOf(tpl.raw, first);
    throw new PromptError(
      `${tpl.where}${line ? `, line ${line}` : ""}: unknown placeholder ${[...unknown].join(", ")}. ` +
        `Available here: ${Object.keys(values).map((k) => `{{${k}}}`).join(", ") || "none"}.`,
    );
  }
  out = out.replace(/(\n*)\u0000(\n*)/g, (_m, a, b) => "\n".repeat(Math.max(a.length, b.length)));
  return out;
}

/** Load and fill in one go. */
export function renderPrompt(file, part, values = {}) {
  return fillTemplate(promptTemplate(file, part), values);
}

/**
 * Check every prompt file (yours and the defaults): present, all parts there, only known placeholders.
 * Returns a list of problems (empty = all good) and which files are your own versions.
 */
export function checkPromptFiles() {
  const problems = [];
  const files = [];
  for (const [file, spec] of Object.entries(PROMPT_SPEC)) {
    let src;
    let parsed;
    try {
      ({ src, parsed } = load(file));
    } catch (e) {
      problems.push(e.message);
      continue;
    }
    files.push({ file, path: src.display, custom: src.custom });
    const allowed = new Set(spec.placeholders);
    const texts = [];
    if (spec.parts.length === 0) {
      if (!parsed.whole) problems.push(`${src.display}: should be one text, without "part:" markers.`);
      else texts.push({ name: null, text: parsed.whole.text });
    } else {
      for (const part of spec.parts) {
        const p = parsed.parts.get(part);
        if (!p) problems.push(`${src.display}: missing the part "${part}".`);
        else texts.push({ name: part, text: p.text });
      }
      for (const name of parsed.parts.keys()) {
        if (!spec.parts.includes(name)) problems.push(`${src.display}: unknown part "${name}" (it will be ignored).`);
      }
    }
    for (const { name, text } of texts) {
      if (!text) problems.push(`${src.display}${name ? ` (part "${name}")` : ""}: is empty.`);
      for (const m of text.matchAll(PLACEHOLDER)) {
        if (!allowed.has(m[1])) {
          const line = lineOf(parsed.raw, m[0]);
          problems.push(
            `${src.display}${line ? `, line ${line}` : ""}: unknown placeholder ${m[0]}. ` +
              `Available: ${[...allowed].map((k) => `{{${k}}}`).join(", ") || "none"}.`,
          );
        }
      }
    }
  }
  return { problems, files };
}
