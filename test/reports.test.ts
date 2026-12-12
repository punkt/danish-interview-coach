import { mkdtemp, readFile, rm } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { FeedbackSchema } from "@/lib/types";
import { job, plan, post } from "./fixtures";

const chatJSON = vi.fn();
vi.mock("@/lib/nebius", () => ({ chatJSON }));

const { isReportId, lastFocus, listReports, readReport, readReportMarkdown, reportId, reportMarkdown, saveReport } = await import("@/lib/reports");
const feedbackRoute = await import("@/app/api/feedback/route");
const reportsRoute = await import("@/app/api/reports/route");

const feedback = FeedbackSchema.parse({
  cefrEstimate: "B1+",
  summary: "Clear answers with good examples.",
  strengths: ["Concrete examples"],
  focusAreas: [{ title: "Word order", explanation: "Inversion after adverbs.", example: "I går jeg arbejdede → I går arbejdede jeg" }],
  introduction: {
    covered: ["Who you are now: engineer"],
    missing: ["Why this job: connect to the ad's cloud work"],
    strongerVersion: "Jeg hedder Alex, og jeg arbejder som ingeniør. [resultat: hvad opnåede du?]",
    tip: "Add why you want this job.",
  },
  answers: [{ question: "Fortæl om dig selv", youSaid: "Jeg er ingeniør", corrected: "Jeg er ingeniør", moreNatural: "Jeg arbejder som ingeniør", notes: [], contentTip: "Add a number" }],
  vocabularyToLearn: [{ da: "erfaring", en: "experience", example: "Jeg har erfaring med…" }],
  caveat: "Informal estimate.",
});
const meta = {
  jobTitle: "Solutions Engineer",
  companyName: "Nordlys Cloud",
  session: "Full interview",
  level: "B1",
  createdAt: "2026-12-06T18:12:45.000Z",
};
const transcript = [
  { role: "agent" as const, message: "Vil du fortælle lidt om dig selv?" },
  { role: "user" as const, message: "Jeg hedder Alex og jeg er ingeniør." },
];

let dir = "";
beforeEach(async () => {
  dir = await mkdtemp(path.join(os.tmpdir(), "klar-reports-"));
  process.env.COST_DATA_DIR = dir;
  process.env.REPORTS_DIR = path.join(dir, "reports");
  delete process.env.SAVE_REPORTS;
  chatJSON.mockReset();
});
afterEach(async () => {
  await rm(dir, { recursive: true, force: true });
});

describe("report files", () => {
  it("get a readable, safe name", () => {
    const id = reportId(meta);
    expect(id).toMatch(/^2026-12-06 \d{2}-\d{2}-45 Nordlys Cloud Solutions Engineer$/);
    expect(isReportId(id)).toBe(true);
    expect(isReportId("../../.env.local")).toBe(false);
    expect(isReportId("2026-12-06 19-12-45/../x")).toBe(false);
  });

  it("read like the screen, with the transcript", () => {
    const md = reportMarkdown(meta, feedback, transcript);
    expect(md).toContain("# Feedback: Solutions Engineer · Nordlys Cloud");
    expect(md).toContain("**Estimated level:** B1+");
    expect(md).toContain("## Focus on next time");
    expect(md).toContain("## Your introduction");
    expect(md).toContain("> Jeg hedder Alex, og jeg arbejder som ingeniør. [resultat: hvad opnåede du?]");
    expect(md).toContain("I går jeg arbejdede → I går arbejdede jeg");
    expect(md).toContain("| erfaring | experience | Jeg har erfaring med… |");
    expect(md).toContain("**You:** Jeg hedder Alex og jeg er ingeniør.");
  });

  it("are saved, listed newest first, and read back", async () => {
    const a = await saveReport(meta, feedback, transcript);
    const b = await saveReport({ ...meta, createdAt: "2026-12-07T09:00:00.000Z" }, feedback, transcript);
    const c = await saveReport(meta, feedback, transcript); // same second: kept as a second file
    expect(c).toBe(`${a} 2`);
    const ids = (await listReports()).map((r) => r.id);
    expect(ids[0]).toBe(b);
    expect(new Set(ids)).toEqual(new Set([a, b, c]));
    expect((await readReport(a!))?.feedback.cefrEstimate).toBe("B1+");
    expect(await readReportMarkdown(a!)).toContain("# Feedback:");
    expect(await readReport("../secret")).toBeNull();
  });

  it("can be switched off", async () => {
    process.env.SAVE_REPORTS = "false";
    expect(await saveReport(meta, feedback, transcript)).toBeNull();
    expect(await listReports()).toEqual([]);
  });
});

describe("the feedback route saves the report right away", () => {
  it("returns the saved id, and the reports API serves it", async () => {
    chatJSON.mockResolvedValueOnce(feedback);
    const res = await feedbackRoute.POST(
      post({
        clientTranscript: transcript,
        plan,
        jobTitle: job.jobTitle,
        companyName: job.companyName,
        level: "B1",
        feedbackMode: "end",
      }),
    );
    const body = await res.json();
    expect(body.savedReportId).toMatch(/Nordlys Cloud Solutions Engineer Nordics$/);
    const list = await (await reportsRoute.GET(new Request("http://localhost/api/reports"))).json();
    expect(list.reports[0]).toMatchObject({ id: body.savedReportId, cefrEstimate: "B1+" });
    const md = await reportsRoute.GET(new Request(`http://localhost/api/reports?id=${encodeURIComponent(body.savedReportId)}&format=md`));
    expect(md.headers.get("content-disposition")).toContain("attachment");
    expect(await md.text()).toContain("Interview: 3 questions, 1 follow-up each");
    expect((await reportsRoute.GET(new Request("http://localhost/api/reports?id=..%2F.env"))).status).toBe(404);
    const onDisk = await readFile(path.join(dir, "reports", `${body.savedReportId}.md`), "utf8");
    expect(onDisk).toContain("Clear answers with good examples.");
  });
});

describe("the last session's focus", () => {
  it("comes from the newest Danish report, skipping older English interviews", async () => {
    expect(await lastFocus()).toEqual([]);
    await saveReport({ ...meta, language: "Danish" }, feedback, transcript);
    const later = { ...feedback, focusAreas: [{ title: "Articles", explanation: "en/et before nouns.", example: "" }] };
    await saveReport({ ...meta, createdAt: "2026-12-07T09:00:00.000Z", language: "English" }, later, transcript);
    expect(await lastFocus()).toEqual(["Word order: Inversion after adverbs."]);
  });

  it("counts reports without a language as Danish, and is empty when saving is off", async () => {
    await saveReport(meta, feedback, transcript);
    expect(await lastFocus()).toHaveLength(1);
    process.env.SAVE_REPORTS = "false";
    expect(await lastFocus()).toEqual([]);
  });
});
