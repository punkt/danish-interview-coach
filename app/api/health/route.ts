import { NextResponse } from "next/server";
import { checkPromptFiles } from "@/lib/promptFiles.mjs";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Which keys are configured (never their values), and whether the prompt files are fine, so the page can show a setup banner. */
export function GET() {
  const set = (v?: string) => Boolean(v && v.trim());
  return NextResponse.json({
    nebius: set(process.env.NEBIUS_API_KEY),
    elevenlabs: set(process.env.ELEVENLABS_API_KEY),
    agent: set(process.env.ELEVENLABS_AGENT_ID),
    prompts: promptStatus(),
  });
}

function promptStatus() {
  try {
    const { problems, files } = checkPromptFiles();
    return { custom: files.filter((f) => f.custom).map((f) => f.path), problems };
  } catch (e) {
    return { custom: [], problems: [(e as Error).message] };
  }
}
