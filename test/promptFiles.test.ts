import { cp, mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { checkPromptFiles, parsePromptText, PromptError, renderPrompt } from "@/lib/promptFiles.mjs";
import { interviewerPrompt, jobParseSystem } from "@/lib/prompts";
import { company, job, plan, settings } from "./fixtures";

describe("the project's prompt files", () => {
  it("are complete and use only known placeholders (yours in prompts.local/ too)", () => {
    const { problems, files } = checkPromptFiles();
    expect(problems).toEqual([]);
    expect(files.map((f) => f.file)).toEqual(expect.arrayContaining(["plan", "feedback", "interviewer", "coaching", "grammar-contrasts"]));
  });
});

describe("parsing", () => {
  it("drops comments and splits parts", () => {
    const p = parsePromptText("<!-- note -->\n<!-- part: a -->\nHello <!-- hidden --> there\n\n<!-- part: b -->\r\nBye\r\n");
    expect(p.parts.get("a")?.text).toBe("Hello  there");
    expect(p.parts.get("b")?.text).toBe("Bye");
  });
});

describe("your own prompt files", () => {
  let root = "";
  beforeEach(async () => {
    root = await mkdtemp(path.join(os.tmpdir(), "klar-prompts-"));
    await cp(path.join(process.cwd(), "prompts"), path.join(root, "prompts"), { recursive: true });
    await mkdir(path.join(root, "prompts.local"));
    process.env.PROMPTS_ROOT = root;
  });
  afterEach(async () => {
    delete process.env.PROMPTS_ROOT;
    await rm(root, { recursive: true, force: true });
  });
  const local = async (file: string, text: string) => {
    await mkdir(path.dirname(path.join(root, "prompts.local", `${file}.md`)), { recursive: true });
    await writeFile(path.join(root, "prompts.local", `${file}.md`), text);
  };
  const original = (file: string) => readFile(path.join(root, "prompts", `${file}.md`), "utf8");

  it("win over the defaults, and changes apply without a restart", async () => {
    await local("read-job-ad", "Read the ad carefully. Answer in German.");
    expect(jobParseSystem()).toMatch(/^Read the ad carefully\. Answer in German\.\n\nJSON shape:/);
    await local("read-job-ad", "Changed again.");
    expect(jobParseSystem()).toMatch(/^Changed again\./);
    const { files } = checkPromptFiles();
    expect(files.find((f) => f.file === "read-job-ad")).toMatchObject({ custom: true, path: "prompts.local/read-job-ad.md" });
    expect(files.find((f) => f.file === "plan")).toMatchObject({ custom: false });
  });

  it("name the file and line of an unknown placeholder", async () => {
    const text = (await original("interviewer")).replace('position "{{job.title}}"', 'position "{{job.titel}}"');
    await local("interviewer", text);
    const line = text.split("\n").findIndex((l) => l.includes("{{job.titel}}")) + 1;
    expect(() => interviewerPrompt({ plan, job, company, settings })).toThrow(PromptError);
    expect(() => interviewerPrompt({ plan, job, company, settings })).toThrow(
      new RegExp(`prompts.local/interviewer.md \\(part "main"\\), line ${line}: unknown placeholder \\{\\{job.titel\\}\\}`),
    );
    expect(checkPromptFiles().problems[0]).toMatch(/interviewer\.md, line \d+: unknown placeholder \{\{job\.titel\}\}/);
  });

  it("report a missing part", async () => {
    await local("levels", "<!-- part: A2-writing -->\nEasy Danish.");
    expect(() => renderPrompt("levels", "B1-writing")).toThrow(/missing the part "B1-writing"/);
    expect(checkPromptFiles().problems.some((p) => p.includes('missing the part "C1-speaking"'))).toBe(true);
  });

  it("always keep the no-invention rule", async () => {
    const text = (await original("interviewer")).replace(
      "Use ONLY the facts below and what the candidate says. Never invent facts about the candidate, the company or the job.",
      "Use the facts below.",
    );
    await local("interviewer", text);
    const prompt = interviewerPrompt({ plan, job, company, settings });
    expect(prompt).not.toContain("Use ONLY the facts below");
    expect(prompt.trimEnd()).toMatch(/Never invent facts about the candidate, the company or the job\.$/);
  });

  it("leave no gap where an optional section is empty", async () => {
    await local("read-job-ad", "Intro\n\n{{x}}\n\nEnd");
    // read-job-ad allows no placeholders in the app, so render with a value directly:
    expect(renderPrompt("read-job-ad", undefined, { x: "" })).toBe("Intro\n\nEnd");
    expect(renderPrompt("read-job-ad", undefined, { x: "Middle" })).toBe("Intro\n\nMiddle\n\nEnd");
  });
});
