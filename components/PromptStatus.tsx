"use client";

import { useEffect, useState } from "react";

/** One line before the call: are your own prompt versions in use? */
export default function PromptStatus() {
  const [custom, setCustom] = useState<string[] | null>(null);

  useEffect(() => {
    fetch("/api/health", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((d: { prompts?: { custom: string[] } } | null) => setCustom(d?.prompts?.custom ?? null))
      .catch(() => {});
  }, []);

  if (!custom || custom.length === 0) return null;
  return (
    <li>
      Your own prompts are in use: {custom.map((c) => c.replace("prompts.local/", "")).join(", ")} (in{" "}
      <code>prompts.local/</code>).
    </li>
  );
}
