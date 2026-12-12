import { describe, expect, it } from "vitest";
import { feedbackSystemPrompt, feedbackUserPrompt, interviewerPrompt, planSystemPrompt, planUserPrompt } from "@/lib/prompts";
import { sessionMinutes } from "@/lib/types";
import { company, job, plan, settings } from "./fixtures";

describe("the plan", () => {
  it("asks for three questions and reads the Danish level from the CV", () => {
    const sys = planSystemPrompt();
    expect(sys).toContain("exactly three questions");
    expect(sys).toContain("decide the candidate's Danish level from the CV");
    expect(sys).toContain("- B1: Simple, clear Danish");
    expect(sys).toMatch(/Never invent facts/);
    expect(sys).not.toContain("{{");
  });

  it("fills in the four-part introduction structure for this candidate", () => {
    const sys = planSystemPrompt();
    expect(sys).toContain("why this job");
    expect(sys).toContain("one hint per part");
  });

  it("sends the job and the CV, and says what to do without a CV", () => {
    expect(planUserPrompt({ job, resume: "Alex, platform engineer" })).toContain("Alex, platform engineer");
    expect(planUserPrompt({ job, resume: "" })).toContain("no CV provided");
  });
});

describe("interviewerPrompt", () => {
  it("contains the three questions, gaps, closing line, length and the no-invention rule", () => {
    const p = interviewerPrompt({ plan, job, company, settings });
    expect(p).toContain("Mette, HR-partner at Nordlys Cloud");
    expect(p).toContain("1. Vil du fortælle lidt om dig selv?");
    expect(p).toContain("3. Du har ikke arbejdet med salg før.");
    expect(p).toContain("No direct sales experience");
    expect(p).toContain(plan.closingDa);
    expect(p).toContain(`about ${sessionMinutes(settings)} minutes`);
    expect(p).toMatch(/Never invent facts/);
    expect(p).not.toContain("{{");
  });

  it("asks one or two follow-ups about the candidate's own contribution", () => {
    expect(interviewerPrompt({ plan, job, company, settings })).toContain("Ask exactly ONE short follow-up");
    const two = interviewerPrompt({ plan, job, company, settings: { ...settings, followUps: 2 } });
    expect(two).toContain("Ask exactly TWO short follow-up");
    expect(two).toContain("their OWN contribution");
  });

  it("gives a language tip after each question, and a word on structure after the introduction", () => {
    const p = interviewerPrompt({ plan, job, company, settings });
    expect(p).toContain("Lille sprogtip");
    expect(p).toContain("After the FIRST question (the introduction) only");
  });

  it("allows a little support in the candidate's language only for beginners", () => {
    expect(interviewerPrompt({ plan, job, company, settings: { ...settings, level: "A2" } })).toContain("one short sentence in English");
    expect(interviewerPrompt({ plan, job, company, settings: { ...settings, level: "C1" } })).toContain("Danish only");
  });

  it("returns to the last session's focus points, and says nothing about them on a first practice", () => {
    const p = interviewerPrompt({ plan, job, company, settings, previousFocus: ["Word order: inversion after adverbs"] });
    expect(p).toContain("The candidate's last practice");
    expect(p).toContain("- Word order: inversion after adverbs");
    expect(interviewerPrompt({ plan, job, company, settings })).not.toContain("last practice");
  });
});

describe("the length", () => {
  it("follows from the follow-ups", () => {
    expect(sessionMinutes({ followUps: 1 })).toBe(10);
    expect(sessionMinutes({ followUps: 2 })).toBe(13);
  });
});

describe("feedback", () => {
  it("writes explanations in the chosen language", () => {
    expect(feedbackSystemPrompt("B1", "en")).toContain("clear, natural English");
    expect(feedbackSystemPrompt("B1", "pt")).toContain("clear, natural Portuguese");
    expect(feedbackSystemPrompt("B1", "en")).not.toContain("{{");
  });

  it("checks the introduction against the four parts, without inventing facts", () => {
    const sys = feedbackSystemPrompt("B1", "en");
    expect(sys).toContain('"introduction"');
    expect(sys).toContain("built ONLY from what they said");
    expect(sys).not.toContain("{{");
  });

  it("tells the report about the follow-ups and the tips", () => {
    const u = feedbackUserPrompt({ transcript: [{ role: "user", message: "Hej" }], plan, jobTitle: "Engineer", followUps: 2 });
    expect(u).toContain("2 follow-up question(s) after each answer");
    expect(u).toContain("3. Du har ikke arbejdet med salg før.");
  });
});

describe("grammar explained through the candidate's language", () => {
  it("adds Romanian–Danish contrasts to a Romanian report", () => {
    const p = feedbackSystemPrompt("B1", "ro");
    expect(p).toContain("EXPLAIN GRAMMAR THROUGH Romanian");
    expect(p).toContain("den store mand");
    expect(p).not.toContain("{{");
  });
  it("has contrasts for Polish and Ukrainian too", () => {
    expect(feedbackSystemPrompt("B2", "pl")).toContain("Jestem inżynierem");
    expect(feedbackSystemPrompt("B2", "uk")).toContain("Я інженер");
  });
  it("has contrasts for Italian, Spanish and Portuguese, and stays generic for English", () => {
    expect(feedbackSystemPrompt("B1", "it")).toContain("EXPLAIN GRAMMAR THROUGH Italian");
    expect(feedbackSystemPrompt("B1", "es")).toContain("EXPLAIN GRAMMAR THROUGH Spanish");
    expect(feedbackSystemPrompt("B1", "pt")).toContain("o projeto → projektet");
    expect(feedbackSystemPrompt("B1", "en")).not.toContain("EXPLAIN GRAMMAR THROUGH");
  });
});
