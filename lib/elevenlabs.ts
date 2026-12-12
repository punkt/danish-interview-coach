/**
 * ElevenLabs agent helpers (server only).
 *
 * The app fills in the interview through *dynamic variables*:
 *   agent system prompt  = "{{interview_prompt}}"
 *   agent first message  = "{{opening_line}}"
 * Dynamic variables need no permission switches on the agent. The agent itself speaks Danish (set by `npm run setup`).
 */

export const PROMPT_VARIABLE = "interview_prompt";
export const OPENING_VARIABLE = "opening_line";

interface AgentConfig {
  conversation_config?: {
    agent?: { language?: string; first_message?: string; prompt?: { prompt?: string } };
  };
}

export interface AgentSetup {
  usesPromptVariable: boolean;
  usesOpeningVariable: boolean;
  language?: string;
}

let cache: { at: number; agentId: string; setup: AgentSetup } | null = null;

/** Read the agent once a minute and check it is wired for the app's dynamic variables. */
export async function getAgentSetup(apiKey: string, agentId: string): Promise<AgentSetup> {
  if (cache && cache.agentId === agentId && Date.now() - cache.at < 60_000) return cache.setup;

  const res = await fetch(`https://api.elevenlabs.io/v1/convai/agents/${encodeURIComponent(agentId)}`, {
    headers: { "xi-api-key": apiKey },
    cache: "no-store",
  });
  if (!res.ok) {
    throw new Error(`Couldn't read the ElevenLabs agent (${res.status}): ${(await res.text()).slice(0, 200)}`);
  }
  const body = (await res.json()) as AgentConfig;
  const agent = body.conversation_config?.agent;
  const setup: AgentSetup = {
    usesPromptVariable: (agent?.prompt?.prompt ?? "").includes(`{{${PROMPT_VARIABLE}}}`),
    usesOpeningVariable: (agent?.first_message ?? "").includes(`{{${OPENING_VARIABLE}}}`),
    language: agent?.language,
  };
  cache = { at: Date.now(), agentId, setup };
  return setup;
}

/** Only for tests. */
export function clearAgentCache() {
  cache = null;
}

export type Credits =
  | { ok: true; used: number; limit: number; resetsAt?: string }
  | { ok: false; why: string };

/**
 * How many ElevenLabs credits this billing period has left (GET /v1/user/subscription, which calls them characters).
 * The key needs the "User: Read" permission for this; without it the app just says so.
 */
export async function getCredits(apiKey: string): Promise<Credits> {
  const res = await fetch("https://api.elevenlabs.io/v1/user/subscription", {
    headers: { "xi-api-key": apiKey },
    cache: "no-store",
  }).catch(() => null);
  if (!res) return { ok: false, why: "couldn't reach ElevenLabs" };
  if (res.status === 401 || res.status === 403) return { ok: false, why: "give your ElevenLabs key User: Read access to see your credits" };
  if (!res.ok) return { ok: false, why: `ElevenLabs answered ${res.status}` };
  const s = (await res.json()) as { character_count?: number; character_limit?: number; next_character_count_reset_unix?: number };
  if (typeof s.character_count !== "number" || typeof s.character_limit !== "number") return { ok: false, why: "no credit figures in ElevenLabs' answer" };
  return {
    ok: true,
    used: s.character_count,
    limit: s.character_limit,
    resetsAt: s.next_character_count_reset_unix ? new Date(s.next_character_count_reset_unix * 1000).toISOString() : undefined,
  };
}
