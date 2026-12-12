"use client";

import { useEffect, useState } from "react";

interface Health {
  nebius: boolean;
  elevenlabs: boolean;
  agent: boolean;
  prompts?: { custom: string[]; problems: string[] };
}

/** Tells a new user which keys are missing, before they hit an error halfway through. */
export default function SetupBanner() {
  const [health, setHealth] = useState<Health | null>(null);

  useEffect(() => {
    fetch("/api/health")
      .then((r) => r.json())
      .then(setHealth)
      .catch(() => setHealth(null));
  }, []);

  if (!health) return null;
  const missing = [
    !health.nebius && "Nebius key (NEBIUS_API_KEY)",
    !health.elevenlabs && "ElevenLabs key (ELEVENLABS_API_KEY)",
    !health.agent && "ElevenLabs agent (ELEVENLABS_AGENT_ID)",
  ].filter(Boolean) as string[];

  const promptProblems = health.prompts?.problems ?? [];
  if (promptProblems.length) {
    return (
      <div className="error" style={{ marginBottom: 16 }}>
        <b>A prompt file needs fixing</b> before the AI can use it:
        <ul style={{ margin: "8px 0 0", paddingLeft: 20 }}>
          {promptProblems.map((p) => (
            <li key={p}>{p}</li>
          ))}
        </ul>
        <div style={{ marginTop: 8 }}>
          Fix the file and reload this page, or delete your copy in <code>prompts.local/</code> to use the default.
        </div>
      </div>
    );
  }

  if (missing.length === 0) return null;

  return (
    <section className="card setup">
      <h2>Almost ready: add your API keys</h2>
      <p>
        This app runs on your own keys. Missing: <b>{missing.join(", ")}</b>.
      </p>
      <p>Stop the app (Ctrl+C), then run this in the project folder and follow the questions:</p>
      <pre>npm run setup</pre>
      <p className="muted small">
        It checks each key, saves them in <code>.env.local</code> on your machine (Git ignores it), and creates your own
        ElevenLabs interviewer. Then start the app again with <code>npm run dev</code>. Details in the README.
      </p>
    </section>
  );
}
