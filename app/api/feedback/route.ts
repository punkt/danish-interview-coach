import { NextResponse } from "next/server";
import { z } from "zod";
import { chatJSON } from "@/lib/nebius";
import { feedbackSystemPrompt, feedbackUserPrompt } from "@/lib/prompts";
import { DANISH } from "@/lib/languages";
import { LEVELS, FeedbackSchema, PlanSchema, REPORT_LANGUAGES, type FeedbackLanguage, type TranscriptTurn } from "@/lib/types";
import { cleanTranscript } from "@/lib/transcript";
import { handle, jsonError } from "@/lib/http";
import { saveReport } from "@/lib/reports";

export const runtime = "nodejs";
export const maxDuration = 120;

const Turn = z.object({ role: z.enum(["user", "agent"]), message: z.string() });
const Body = z.object({
  conversationId: z.string().optional(),
  clientTranscript: z.array(Turn).default([]),
  plan: PlanSchema,
  jobTitle: z.string().default(""),
  /** For the saved report's title. */
  companyName: z.string().max(200).default(""),
  level: z.enum(LEVELS).catch("B1"),
  feedbackLanguage: z.enum(Object.keys(REPORT_LANGUAGES) as [FeedbackLanguage, ...FeedbackLanguage[]]).default("en"),
  followUps: z.coerce.number().min(1).max(2).catch(1),
});

/**
 * Fetch the official transcript from ElevenLabs. It can take a few seconds after
 * the call ends before it is complete, so poll briefly.
 */
async function fetchTranscript(conversationId: string): Promise<TranscriptTurn[] | null> {
  const key = process.env.ELEVENLABS_API_KEY;
  if (!key) return null;
  for (let i = 0; i < 8; i++) {
    const res = await fetch(
      `https://api.elevenlabs.io/v1/convai/conversations/${encodeURIComponent(conversationId)}`,
      { headers: { "xi-api-key": key }, cache: "no-store" },
    );
    if (res.ok) {
      const data = (await res.json()) as {
        status: string;
        transcript: { role: "user" | "agent"; message?: string | null }[];
      };
      if (data.status === "done" || data.status === "failed") {
        return (data.transcript ?? [])
          .filter((t) => t.message)
          .map((t) => ({ role: t.role, message: t.message as string }));
      }
    }
    await new Promise((r) => setTimeout(r, 2500));
  }
  return null;
}

/** Turn the interview transcript into a language feedback report (Nebius). */
export const POST = handle(async (req: Request) => {
  const parsed = Body.safeParse(await req.json());
  if (!parsed.success) return jsonError("Invalid feedback request: " + parsed.error.message);
  const {
    conversationId,
    clientTranscript,
    plan,
    jobTitle,
    companyName,
    level,
    feedbackLanguage,
    followUps,
  } = parsed.data;

  const official = conversationId ? await fetchTranscript(conversationId) : null;
  const local = cleanTranscript(clientTranscript);
  const transcript = official && official.length >= local.length ? cleanTranscript(official) : local;


  if (!transcript.some((t) => t.role === "user" && t.message.trim().split(/\s+/).length > 2)) {
    return jsonError("There's not enough of your speech in the transcript to give feedback. Try answering a few questions first.", 422);
  }

  const feedback = await chatJSON({
    system: feedbackSystemPrompt(level, feedbackLanguage),
    user: feedbackUserPrompt({ transcript, plan, jobTitle, followUps }),
    schema: FeedbackSchema,
    temperature: 0.3,
    maxTokens: 9000,
  });

  // Saved right away on this computer, so the report survives a closed tab or a click elsewhere.
  const savedReportId = await saveReport(
    {
      jobTitle,
      companyName,
      session: `Interview: ${plan.questions.length} questions, ${followUps} follow-up${followUps > 1 ? "s" : ""} each`,
      level,
      language: DANISH.name,
      createdAt: new Date().toISOString(),
    },
    feedback,
    transcript,
  );

  return NextResponse.json({ feedback, transcript, savedReportId });
});
