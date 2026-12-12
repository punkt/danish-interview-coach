// Interactive first-time setup:  npm run setup
//
// 1. Asks for your Nebius and ElevenLabs keys (press Enter to keep a value you already have)
// 2. Checks each key with a free, read-only request
// 3. Writes them to .env.local (git-ignored, readable only by you)
// 4. Creates your own ElevenLabs interviewer agent, or updates the one you have
//
// Run it again any time (press Enter to keep each value) to update the agent, for example after changing ELEVENLABS_LLM.
// Without a terminal (`npm run setup < /dev/null`) it keeps every value already in .env.local and asks nothing.
//
// Your keys stay on your machine. They are only ever sent to the provider they belong to.

import { existsSync, readFileSync, writeFileSync, chmodSync } from "node:fs";
import { createInterface } from "node:readline";
import { stdin, stdout } from "node:process";

const FILE = ".env.local";

// A line reader that keeps answers typed (or piped) while a key check is still running.
const rl = createInterface({ input: stdin, output: stdout, terminal: stdin.isTTY });
const lines = [];
const waiting = [];
let closed = false;
rl.on("line", (l) => (waiting.length ? waiting.shift()(l) : lines.push(l)));
rl.on("close", () => {
  closed = true;
  while (waiting.length) waiting.shift()("");
});
rl.question = (prompt) => {
  stdout.write(prompt);
  if (lines.length) return Promise.resolve(lines.shift());
  if (closed) return Promise.resolve("");
  return new Promise((resolve) => waiting.push(resolve));
};

/* ---------- read what's there ---------- */
const env = {};
if (existsSync(FILE)) {
  for (const line of readFileSync(FILE, "utf8").split("\n")) {
    const m = line.match(/^([A-Z0-9_]+)=(.*)$/);
    if (m) env[m[1]] = m[2].trim();
  }
}

const mask = (v) => (v ? `${v.slice(0, 6)}…${v.slice(-4)}` : "");

async function ask(name, { label, help, required = true, check }) {
  for (;;) {
    console.log(`\n${label}`);
    if (help) console.log(`  ${help}`);
    const current = env[name];
    const answer = (await rl.question(current ? `  Key [Enter keeps ${mask(current)}]: ` : `  ${required ? "Key" : "Key (Enter to skip)"}: `)).trim();
    const value = answer || current || "";
    if (!value) {
      if (!required) return "";
      console.log("  ✗ This one is required.");
      if (closed) {
        // No more input (for example the command was piped): stop instead of asking forever.
        console.error("\nSetup needs you to type the keys. Run `npm run setup` in a terminal.");
        process.exit(1);
      }
      continue;
    }
    if (!check) return value;
    process.stdout.write("  Checking… ");
    const result = await check(value).catch((e) => ({ ok: false, why: `couldn't reach the service (${e.cause?.code ?? e.message}). Are you online?` }));
    if (result.ok) {
      console.log(`✓ ${result.note ?? "works"}`);
      return value;
    }
    console.log(`✗ ${result.why}`);
    const again = (await rl.question("  Try another key? [Y/n] ")).trim().toLowerCase();
    if (again === "n") return value;
  }
}

/* ---------- free, read-only checks ---------- */
const checks = {
  async nebius(key) {
    const base = (env.NEBIUS_BASE_URL || "https://api.tokenfactory.nebius.com/v1/").replace(/\/?$/, "/");
    const r = await fetch(`${base}models`, { headers: { authorization: `Bearer ${key}` } });
    if (!r.ok) return { ok: false, why: `Nebius said ${r.status}. Check the key at https://tokenfactory.nebius.com` };
    const { data = [] } = await r.json();
    return { ok: true, note: `works, ${data.length} models available`, models: data.map((m) => m.id) };
  },
  async elevenlabs(key) {
    const r = await fetch("https://api.elevenlabs.io/v1/convai/agents?page_size=1", { headers: { "xi-api-key": key } });
    if (r.status === 401) {
      const body = await r.text();
      return {
        ok: false,
        why: /missing_permissions|convai/.test(body)
          ? "the key has no access to Agents. Edit it at elevenlabs.io → Developers → API keys and give Agents (ConvAI) Write access."
          : "ElevenLabs rejected the key.",
      };
    }
    if (!r.ok) return { ok: false, why: `ElevenLabs said ${r.status}.` };
    return { ok: true };
  },
};

/* ---------- ask ---------- */
console.log("Danish Interview Coach – setup\n");
console.log("You need your own keys for two services. They are saved in .env.local on this machine only.");

env.NEBIUS_API_KEY = await ask("NEBIUS_API_KEY", {
  label: "1/2  Nebius Token Factory – writes the interview plan and the feedback (required)",
  help: "Get a key: https://tokenfactory.nebius.com → API keys",
  check: checks.nebius,
});

const model = env.NEBIUS_MODEL || "openai/gpt-oss-120b";
const nebiusModels = await checks.nebius(env.NEBIUS_API_KEY).catch(() => ({ models: [] }));
if (nebiusModels.models?.length && !nebiusModels.models.includes(model)) {
  console.log(`  ⚠ The model "${model}" isn't available to your key. Pick one from the list on tokenfactory.nebius.com and set NEBIUS_MODEL in .env.local.`);
}

env.ELEVENLABS_API_KEY = await ask("ELEVENLABS_API_KEY", {
  label: "2/2  ElevenLabs – the Danish voice interviewer (required)",
  help: "Get a key: https://elevenlabs.io → Developers → API keys. Give it Agents (ConvAI) Write access.",
  check: checks.elevenlabs,
});

const voice = (await rl.question(
  `\nOptional: a Danish voice id from the ElevenLabs Voice Library${env.ELEVENLABS_VOICE_ID ? ` [Enter keeps ${env.ELEVENLABS_VOICE_ID}]` : " (Enter to skip, you can pick one later)"}: `,
)).trim();
if (voice) env.ELEVENLABS_VOICE_ID = voice;
rl.close();

/* ---------- write ---------- */
// Keep every other setting already in .env.local (the interviewer's model, …).
function otherSettings() {
  const known = ["NEBIUS_API_KEY", "NEBIUS_BASE_URL", "NEBIUS_MODEL", "ELEVENLABS_API_KEY", "ELEVENLABS_AGENT_ID", "ELEVENLABS_VOICE_ID"];
  const rest = Object.entries(env).filter(([k]) => !known.includes(k));
  return rest.length ? `\n# --- Your other settings ---\n${rest.map(([k, v]) => `${k}=${v}`).join("\n")}\n` : "";
}

const out = `# Your keys. Git ignores this file. Never commit or share it.
# Re-run \`npm run setup\` any time to change them.

# --- Nebius Token Factory ---
NEBIUS_API_KEY=${env.NEBIUS_API_KEY}
NEBIUS_BASE_URL=${env.NEBIUS_BASE_URL || "https://api.tokenfactory.nebius.com/v1/"}
NEBIUS_MODEL=${model}

# --- ElevenLabs ---
ELEVENLABS_API_KEY=${env.ELEVENLABS_API_KEY}
ELEVENLABS_AGENT_ID=${env.ELEVENLABS_AGENT_ID || ""}
ELEVENLABS_VOICE_ID=${env.ELEVENLABS_VOICE_ID || ""}
${otherSettings()}
`;
writeFileSync(FILE, out, { mode: 0o600 });
chmodSync(FILE, 0o600);
console.log(`\n✓ Saved to ${FILE}`);

/* ---------- agent ---------- */
// The interviewer: Danish, a low-latency voice (yours if ELEVENLABS_VOICE_ID is set), authentication on (the browser only
// ever gets a short-lived token), and a system prompt and first message the app fills in for every interview.
// ELEVENLABS_LLM, if set, is the language model that drives it: a stronger one asks better follow-ups, with a little more
// delay and cost per minute.
console.log(env.ELEVENLABS_AGENT_ID ? "\nUpdating your ElevenLabs agent…" : "\nCreating your ElevenLabs agent…");
const agentId = await saveAgent().catch((e) => {
  console.log(`✗ ${e.message}\n  Fix it and run \`npm run setup\` again (your keys are saved).`);
  process.exit(1);
});
if (agentId !== env.ELEVENLABS_AGENT_ID) {
  writeFileSync(FILE, out.replace(/^ELEVENLABS_AGENT_ID=.*$/m, `ELEVENLABS_AGENT_ID=${agentId}`), { mode: 0o600 });
  console.log(`✓ Created agent ${agentId} and saved its id in ${FILE}`);
} else {
  console.log(`✓ Updated agent ${agentId}`);
}

async function saveAgent() {
  const key = env.ELEVENLABS_API_KEY;
  const llm = env.ELEVENLABS_LLM?.trim();
  const api = (path, init) =>
    fetch(`https://api.elevenlabs.io/v1/convai/${path}`, { ...init, headers: { "xi-api-key": key, "Content-Type": "application/json" } }).catch(
      (e) => {
        throw new Error(`couldn't reach ElevenLabs (${e.cause?.code ?? e.message}). Are you online?`);
      },
    );

  // Check the model name against the models the account can use, so a typo fails here and not mid-call.
  if (llm) {
    const list = await api("llm/list").then((r) => (r.ok ? r.json() : null));
    const ids = (list?.llms ?? []).filter((m) => !m.deprecation_info).map((m) => m.llm);
    if (ids.length && !ids.includes(llm)) throw new Error(`ELEVENLABS_LLM="${llm}" isn't a model your account offers. Available:\n  ${ids.join("\n  ")}`);
  }

  const conversation_config = {
    agent: {
      language: "da",
      first_message: "{{opening_line}}",
      prompt: { prompt: "{{interview_prompt}}", ...(llm ? { llm } : {}) },
      // Used when you test the agent in the ElevenLabs dashboard; the app always sends its own.
      dynamic_variables: {
        dynamic_variable_placeholders: {
          interview_prompt:
            "Du er en venlig dansk rekrutteringskonsulent, der holder en øve-jobsamtale på dansk med en kandidat, som lærer dansk. Stil ét spørgsmål ad gangen, tal klart og hold dine svar korte.",
          opening_line: "Hej og velkommen! Vil du starte med at fortælle lidt om dig selv?",
        },
      },
    },
    tts: { model_id: "eleven_flash_v2_5", ...(env.ELEVENLABS_VOICE_ID ? { voice_id: env.ELEVENLABS_VOICE_ID } : {}) },
    conversation: { max_duration_seconds: 1800 },
  };
  const existing = env.ELEVENLABS_AGENT_ID?.startsWith("agent_") ? env.ELEVENLABS_AGENT_ID : "";
  const res = await api(existing ? `agents/${existing}` : "agents/create", {
    method: existing ? "PATCH" : "POST",
    body: JSON.stringify({ name: "Danish Interview Coach – interviewer", conversation_config, platform_settings: { auth: { enable_auth: true } } }),
  });
  const text = await res.text();
  if (!res.ok) throw new Error(`ElevenLabs returned ${res.status}:\n${text}`);
  return existing || JSON.parse(text).agent_id;
}

console.log(`
All set. Start the app with:

  npm run dev

then open http://127.0.0.1:3000 and try "Use a sample job and CV" first.
Tip: pick a Danish voice for your agent in the ElevenLabs dashboard (see docs/guide.md, step 6).

Keep your spending capped (you pay the providers directly):
  • ElevenLabs: use the smallest plan that fits, leave Auto Top Up off, and set a credit quota on the key.
  • Nebius: it bills every request in real time, with no limit on the key as far as we know. Keep automatic top-ups off
    and the balance small.`);
