import { NextResponse } from "next/server";
import { z } from "zod";
import { interviewerPrompt, oneMinuteWarning } from "@/lib/prompts";
import { PromptError } from "@/lib/promptFiles.mjs";
import { CompanySchema, JobSchema, PlanSchema, SettingsSchema, sessionMinutes } from "@/lib/types";
import { handle, jsonError } from "@/lib/http";
import { getAgentSetup, OPENING_VARIABLE, PROMPT_VARIABLE } from "@/lib/elevenlabs";
import { lastFocus } from "@/lib/reports";

export const runtime = "nodejs";

const Body = z.object({
  job: JobSchema,
  company: CompanySchema,
  plan: PlanSchema,
  settings: SettingsSchema,
});

/**
 * Get a short-lived WebRTC conversation token for the ElevenLabs agent, and the dynamic variables that turn it
 * into this interview (the interviewer prompt and first line).
 * The API key never leaves the server.
 */
export const POST = handle(async (req: Request) => {
  const { ELEVENLABS_API_KEY, ELEVENLABS_AGENT_ID } = process.env;
  if (!ELEVENLABS_API_KEY || !ELEVENLABS_AGENT_ID) {
    return jsonError("ElevenLabs is not configured (ELEVENLABS_API_KEY / ELEVENLABS_AGENT_ID).", 500);
  }

  const parsed = Body.safeParse(await req.json());
  if (!parsed.success) return jsonError("Invalid session request: " + parsed.error.message);

  const { plan, job, company, settings } = parsed.data;

  // What the last report said to work on, so this interview gives chances to practise it.
  const previousFocus = await lastFocus();

  // Build the prompts first: a mistake in a prompt file should stop here, before a call is paid for.
  let dynamicVariables: Record<string, string>;
  let warning: string;
  try {
    dynamicVariables = {
      [PROMPT_VARIABLE]: interviewerPrompt({ plan, job, company, settings, previousFocus }),
      [OPENING_VARIABLE]: plan.openingDa,
    };
    warning = oneMinuteWarning();
  } catch (e) {
    if (e instanceof PromptError) return jsonError(`Prompt file problem: ${e.message}`, 500);
    throw e;
  }

  const setup = await getAgentSetup(ELEVENLABS_API_KEY, ELEVENLABS_AGENT_ID);
  if (!setup.usesPromptVariable || !setup.usesOpeningVariable) {
    return jsonError(
      `The ElevenLabs agent isn't set up for this app yet: its system prompt must be {{${PROMPT_VARIABLE}}} and its first message {{${OPENING_VARIABLE}}}. Run \`npm run setup\` (it updates your agent), then try again.`,
      409,
    );
  }

  const res = await fetch(
    `https://api.elevenlabs.io/v1/convai/conversation/token?agent_id=${encodeURIComponent(ELEVENLABS_AGENT_ID)}`,
    { headers: { "xi-api-key": ELEVENLABS_API_KEY }, cache: "no-store" },
  );
  if (!res.ok) {
    return jsonError(`ElevenLabs token request failed (${res.status}): ${(await res.text()).slice(0, 300)}`, 502);
  }
  const { token } = (await res.json()) as { token: string };

  return NextResponse.json({
    conversationToken: token,
    dynamicVariables,
    minutes: sessionMinutes(settings),
    oneMinuteWarning: warning,
  });
});
