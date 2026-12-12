import { NextResponse } from "next/server";
import { z } from "zod";
import { chatJSON } from "@/lib/nebius";
import { planSystemPrompt, planUserPrompt } from "@/lib/prompts";
import { JobSchema, PlanSchema, QUESTION_COUNT } from "@/lib/types";
import { handle, jsonError } from "@/lib/http";

export const runtime = "nodejs";
export const maxDuration = 120;

const Body = z.object({
  job: JobSchema,
  resume: z.string().max(25000).default(""),
});

/** Nebius reads the job ad and the CV and writes the plan: a short company brief, the Danish level and the three questions. */
export const POST = handle(async (req: Request) => {
  const parsed = Body.safeParse(await req.json());
  if (!parsed.success) return jsonError("Invalid plan request: " + parsed.error.message);

  const plan = await chatJSON({
    system: planSystemPrompt(),
    user: planUserPrompt(parsed.data),
    schema: PlanSchema,
    temperature: 0.6,
    maxTokens: 8000,
  });

  plan.questions = plan.questions
    .filter((q) => q.questionDa.trim())
    .slice(0, QUESTION_COUNT)
    .map((q, i) => ({ ...q, id: `q${i + 1}` }));
  if (!plan.openingDa.trim() || plan.questions.length === 0) {
    return jsonError("The interview plan came back incomplete. Please try again.", 502);
  }
  return NextResponse.json({ plan });
});
