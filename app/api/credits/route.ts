import { NextResponse } from "next/server";
import { handle } from "@/lib/http";
import { getCredits } from "@/lib/elevenlabs";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * GET /api/credits → the ElevenLabs credits left this billing period.
 * Asks ElevenLabs with your key, on the server; the key never reaches the browser.
 */
export const GET = handle(async () => {
  const key = process.env.ELEVENLABS_API_KEY;
  return NextResponse.json({ credits: key ? await getCredits(key) : null });
});
