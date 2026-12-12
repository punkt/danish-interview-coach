"use client";

import { useCallback, useEffect, useState } from "react";
import type { Credits } from "@/lib/elevenlabs";

/** Ask the credits pill to refresh (after a call). */
export function refreshCredits() {
  window.dispatchEvent(new Event("klar:credits"));
}

const fmt = new Intl.NumberFormat("en");
const short = new Intl.NumberFormat("en", { notation: "compact", maximumFractionDigits: 1 });
const day = (iso: string) => new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short" });

/**
 * The pill at the top: the ElevenLabs credits left this billing period (voice is almost all of the cost).
 * Refreshes when it opens, after a call, when you come back to the tab, and on ↻. Hidden if the key can't read them.
 */
export default function CreditsPill() {
  const [credits, setCredits] = useState<Credits | null>(null);
  const [loading, setLoading] = useState(false);

  const load = useCallback(() => {
    setLoading(true);
    fetch("/api/credits", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((d: { credits: Credits | null } | null) => d && setCredits(d.credits))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    load();
    // ElevenLabs updates its count a little after a call ends, so look again shortly after.
    let later: ReturnType<typeof setTimeout> | undefined;
    const onCall = () => {
      load();
      clearTimeout(later);
      later = setTimeout(load, 20_000);
    };
    const onFocus = () => document.visibilityState === "visible" && load();
    window.addEventListener("klar:credits", onCall);
    document.addEventListener("visibilitychange", onFocus);
    return () => {
      clearTimeout(later);
      window.removeEventListener("klar:credits", onCall);
      document.removeEventListener("visibilitychange", onFocus);
    };
  }, [load]);

  if (!credits?.ok) return null;
  const left = Math.max(0, credits.limit - credits.used);
  const low = credits.limit > 0 && left / credits.limit < 0.1;
  const title = `ElevenLabs: ${fmt.format(left)} of ${fmt.format(credits.limit)} credits left${
    credits.resetsAt ? `, resets ${day(credits.resetsAt)}` : ""
  }`;

  return (
    <span className={`credits ${low ? "low" : ""}`} aria-live="polite" title={title}>
      🎙 <b>{short.format(left)}</b>voice credits left
      <button className="refresh" onClick={load} disabled={loading} aria-label="Refresh credits" title="Refresh">
        ↻
      </button>
    </span>
  );
}
