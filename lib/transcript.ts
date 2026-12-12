import type { TranscriptTurn } from "./types";
/** Keep only real turns and drop consecutive duplicates (the SDK can resend a message). */
export function cleanTranscript(turns: TranscriptTurn[]): TranscriptTurn[] {
  const out: TranscriptTurn[] = [];
  for (const t of turns) {
    const message = t.message.trim();
    const last = out[out.length - 1];
    if (!message || (last && last.role === t.role && last.message === message)) continue;
    out.push({ role: t.role, message });
  }
  return out;
}
