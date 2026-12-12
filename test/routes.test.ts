import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { company, job, plan, post, settings } from "./fixtures";

// Fake services: no network, no keys.
const chatJSON = vi.fn();
vi.mock("@/lib/nebius", () => ({ chatJSON }));

const fetchJobPage = vi.fn();
vi.mock("@/lib/fetchPage", async (orig) => ({ ...(await orig<typeof import("@/lib/fetchPage")>()), fetchJobPage }));

const jobRoute = await import("@/app/api/job/route");
const planRoute = await import("@/app/api/plan/route");
const session = await import("@/app/api/session/route");
const feedback = await import("@/app/api/feedback/route");

const AD = "Solutions Engineer at Nordlys Cloud. ".repeat(10);
const realFetch = globalThis.fetch;

beforeEach(() => {
  chatJSON.mockReset();
  fetchJobPage.mockReset();
  process.env.ELEVENLABS_API_KEY = "xi-secret";
  process.env.ELEVENLABS_AGENT_ID = "agent_test";
});
afterEach(() => {
  globalThis.fetch = realFetch;
});

describe("POST /api/plan", () => {
  it("writes the company brief and the interview in one call, from the job ad and CV", async () => {
    chatJSON.mockResolvedValueOnce(structuredClone(plan));
    const body = await (await planRoute.POST(post({ job, resume: "Alex, platform engineer", settings }))).json();
    expect(chatJSON).toHaveBeenCalledTimes(1);
    expect(body.plan.company.about).toBe(company.about);
    expect(body.plan.questions[0].id).toBe("q1");
    expect(chatJSON.mock.calls[0][0].system).toContain('"company"');
    expect(chatJSON.mock.calls[0][0].user).not.toContain("COMPANY BRIEF");
  });
});

describe("POST /api/job", () => {
  it("understands pasted text", async () => {
    chatJSON.mockResolvedValueOnce({ ...job });
    const body = await (await jobRoute.POST(post({ jobText: AD }))).json();
    expect(body.job.companyName).toBe("Nordlys Cloud");
    expect(body.readWith).toBe("text");
    expect(fetchJobPage).not.toHaveBeenCalled();
  });

  it("reads a link directly", async () => {
    fetchJobPage.mockResolvedValueOnce({ title: "Job", content: AD });
    chatJSON.mockResolvedValueOnce({ ...job });
    const body = await (await jobRoute.POST(post({ jobUrl: "https://www.jobindex.dk/job/1" }))).json();
    expect(body.readWith).toBe("page");
    expect(body.source.url).toBe("https://www.jobindex.dk/job/1");
  });

  it("asks for pasted text when the page can't be read", async () => {
    fetchJobPage.mockResolvedValueOnce(null);
    const res = await jobRoute.POST(post({ jobUrl: "https://linkedin.com/jobs/1" }));
    expect(res.status).toBe(422);
    expect((await res.json()).error).toMatch(/Paste the job ad text/);
  });

  it("refuses private network addresses", async () => {
    const res = await jobRoute.POST(post({ jobUrl: "http://192.168.1.1/admin" }));
    expect(res.status).toBe(400);
    expect(fetchJobPage).not.toHaveBeenCalled();
  });

  it("uses the typed company name over the one in the ad", async () => {
    chatJSON.mockResolvedValueOnce({ ...job, companyName: "" });
    const body = await (await jobRoute.POST(post({ jobText: AD, companyName: "Acme ApS" }))).json();
    expect(body.job.companyName).toBe("Acme ApS");
  });

  it("rejects an ad that is too short", async () => {
    expect((await jobRoute.POST(post({ jobText: "too short" }))).status).toBe(400);
  });
});


describe("POST /api/session", () => {
  const agent = (prompt: string, first: string, language = "da") => ({
    conversation_config: { agent: { language, first_message: first, prompt: { prompt } } },
  });
  const ready = agent("{{interview_prompt}}", "{{opening_line}}");

  function fakeElevenLabs(agentConfig: unknown) {
    const fetchMock = vi.fn(async (url: string, _init?: RequestInit) =>
      url.includes("/convai/agents/")
        ? new Response(JSON.stringify(agentConfig))
        : new Response(JSON.stringify({ token: "tok", conversation_id: "c1" })),
    );
    globalThis.fetch = fetchMock as unknown as typeof fetch;
    return fetchMock;
  }

  beforeEach(async () => (await import("@/lib/elevenlabs")).clearAgentCache());

  it("builds on the last report's focus points", async () => {
    const { mkdtemp, rm } = await import("node:fs/promises");
    const os = await import("node:os");
    const path = await import("node:path");
    const dir = await mkdtemp(path.join(os.tmpdir(), "klar-last-"));
    const before = process.env.REPORTS_DIR; // the temp folder from vitest.config.ts
    process.env.REPORTS_DIR = dir;
    try {
      const { saveReport } = await import("@/lib/reports");
      const { FeedbackSchema } = await import("@/lib/types");
      const fb = FeedbackSchema.parse({ focusAreas: [{ title: "Ordstilling", explanation: "Verbet på plads to.", example: "" }] });
      await saveReport({ jobTitle: "X", companyName: "Y", session: "Full interview", level: "B1", createdAt: new Date().toISOString(), language: "Danish" }, fb, []);
      fakeElevenLabs(ready);
      const built = await (await session.POST(post({ plan, job, company, settings }))).json();
      expect(built.dynamicVariables.interview_prompt).toContain("- Ordstilling: Verbet på plads to.");
    } finally {
      process.env.REPORTS_DIR = before; // never fall back to the real reports/ folder
      await rm(dir, { recursive: true, force: true });
    }
  });

  it("returns a token and the interview as dynamic variables, never the key", async () => {
    const fetchMock = fakeElevenLabs(ready);
    const res = await session.POST(post({ plan, job, company, settings }));
    expect(res.status).toBe(200);
    const text = await res.text();
    expect(text).not.toContain("xi-secret");
    const body = JSON.parse(text);
    expect(body.conversationToken).toBe("tok");
    expect(body.dynamicVariables.opening_line).toBe(plan.openingDa);
    expect(body.dynamicVariables.interview_prompt).toContain("Vil du fortælle lidt om dig selv?");
    expect(body.minutes).toBe(10);
    expect(body.oneMinuteWarning).toContain("ét minut");
    const tokenCall = fetchMock.mock.calls.find(([u]) => String(u).includes("/conversation/token"))!;
    expect(tokenCall[0]).toContain("agent_id=agent_test");
    expect((tokenCall[1] as unknown as { headers: Record<string, string> }).headers["xi-api-key"]).toBe("xi-secret");
  });

  it("asks the chosen number of follow-ups, and the interview gets longer with two", async () => {
    fakeElevenLabs(ready);
    const body = await (await session.POST(post({ plan, job, company, settings: { ...settings, followUps: 2 } }))).json();
    expect(body.dynamicVariables.interview_prompt).toContain("Ask exactly TWO short follow-up");
    expect(body.minutes).toBe(13);
  });

  it("asks to run setup when the agent isn't wired for the variables", async () => {
    fakeElevenLabs(agent("You are a helpful assistant", "Hello!"));
    const res = await session.POST(post({ plan, job, company, settings }));
    expect(res.status).toBe(409);
    expect((await res.json()).error).toMatch(/npm run setup/);
  });

  it("explains when ElevenLabs isn't configured", async () => {
    delete process.env.ELEVENLABS_AGENT_ID;
    const res = await session.POST(post({ plan, job, company, settings }));
    expect(res.status).toBe(500);
    expect((await res.json()).error).toMatch(/ELEVENLABS_AGENT_ID/);
  });
});


describe("POST /api/feedback", () => {
  const transcript = [
    { role: "agent", message: "Vil du fortælle lidt om dig selv?" },
    { role: "user", message: "Jeg hedder Alex og jeg har arbejdet som platform engineer i otte år." },
    { role: "user", message: "Jeg hedder Alex og jeg har arbejdet som platform engineer i otte år." },
  ];

  it("falls back to the browser transcript, cleaned, without a conversation id", async () => {
    chatJSON.mockResolvedValueOnce({ summary: "Godt" });
    const res = await feedback.POST(
      post({ clientTranscript: transcript, plan, jobTitle: job.jobTitle, level: "B1", feedbackMode: "end", feedbackLanguage: "ro" }),
    );
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.transcript).toHaveLength(2);
    expect(chatJSON.mock.calls[0][0].system).toContain("EXPLAIN GRAMMAR THROUGH Romanian");
  });

  it("says so when the candidate barely spoke", async () => {
    const res = await feedback.POST(
      post({ clientTranscript: [{ role: "user", message: "Hej" }], plan, level: "B1", feedbackMode: "end" }),
    );
    expect(res.status).toBe(422);
    expect(chatJSON).not.toHaveBeenCalled();
  });
});
