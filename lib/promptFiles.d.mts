export type PromptFile = "read-job-ad" | "plan" | "feedback" | "levels" | "interviewer" | "coaching" | "grammar-contrasts";

export const PROMPT_SPEC: Record<PromptFile, { parts: string[]; placeholders: string[] }>;
export const PROMPT_FILES: PromptFile[];

export class PromptError extends Error {}

export interface PromptTemplate {
  text: string;
  where: string;
  raw: string;
}

export function promptSource(file: PromptFile): { path: string; display: string; custom: boolean };
export function parsePromptText(raw: string): {
  whole: { text: string; line: number; offset: number } | null;
  parts: Map<string, { text: string; line: number; offset: number }>;
  raw: string;
};
export function promptTemplate(file: PromptFile, part?: string): PromptTemplate;
export function fillTemplate(tpl: PromptTemplate, values: Record<string, string | number>): string;
export function renderPrompt(file: PromptFile, part?: string, values?: Record<string, string | number>): string;
export function checkPromptFiles(): {
  problems: string[];
  files: { file: PromptFile; path: string; custom: boolean }[];
};
