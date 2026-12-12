import { describe, expect, it } from "vitest";
import { FeedbackSchema, PlanSchema, SettingsSchema } from "@/lib/types";
import { cleanTranscript } from "@/lib/transcript";

describe("PlanSchema", () => {
  it("fills in missing optional fields instead of failing", () => {
    const p = PlanSchema.parse({ openingDa: "Hej", questions: [{ questionDa: "Hvem er du?", category: "nonsense" }] });
    expect(p.interviewer.name).toBe("Mette");
    expect(p.questions[0].category).toBe("experience");
    expect(p.gaps).toEqual([]);
    expect(p.closingDa).toBe("");
  });

  it("rejects a plan with no questions", () => {
    expect(PlanSchema.safeParse({ openingDa: "Hej", questions: [] }).success).toBe(false);
  });
});

describe("FeedbackSchema", () => {
  it("fills in missing sections instead of failing", () => {
    const f = FeedbackSchema.parse({ summary: "Godt", focusAreas: "not a list" });
    expect(f.focusAreas).toEqual([]);
    expect(f.answers).toEqual([]);
    expect(f.introduction).toEqual({ covered: [], missing: [], strongerVersion: "", tip: "" });
  });
});

describe("SettingsSchema", () => {
  it("defaults to one follow-up, questions shown first, explanations in English and level B1", () => {
    expect(SettingsSchema.parse({})).toEqual({ level: "B1", feedbackLanguage: "en", followUps: 1 });
    expect(SettingsSchema.parse({ followUps: 2, level: "C1" })).toMatchObject({ followUps: 2, level: "C1" });
    expect(SettingsSchema.parse({ followUps: 7 }).followUps).toBe(1);
  });

});

describe("cleanTranscript", () => {
  it("drops empty turns and consecutive duplicates", () => {
    expect(
      cleanTranscript([
        { role: "agent", message: "Hej" },
        { role: "agent", message: " Hej " },
        { role: "user", message: "  " },
        { role: "user", message: "Hej Mette" },
        { role: "agent", message: "Hej" },
      ]),
    ).toEqual([
      { role: "agent", message: "Hej" },
      { role: "user", message: "Hej Mette" },
      { role: "agent", message: "Hej" },
    ]);
  });
});

describe("feedback language", () => {
  it("falls back to English for a language no longer offered", async () => {
    const { SettingsSchema } = await import("@/lib/types");
    const s = SettingsSchema.parse({ level: "B1", feedbackMode: "end", feedbackLanguage: "hi" });
    expect(s.feedbackLanguage).toBe("en");
    expect(SettingsSchema.parse({ level: "B1", feedbackMode: "end", feedbackLanguage: "pt" }).feedbackLanguage).toBe("pt");
  });
});
