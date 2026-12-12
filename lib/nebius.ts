import OpenAI from "openai";
import { z } from "zod";

let client: OpenAI | null = null;

function nebius(): OpenAI {
  if (!process.env.NEBIUS_API_KEY) throw new Error("NEBIUS_API_KEY is not set");
  client ??= new OpenAI({
    apiKey: process.env.NEBIUS_API_KEY,
    baseURL: process.env.NEBIUS_BASE_URL || "https://api.tokenfactory.nebius.com/v1/",
  });
  return client;
}

const model = () => process.env.NEBIUS_MODEL || "openai/gpt-oss-120b";

/** Pull the first JSON object out of a model reply (handles <think> blocks and ``` fences). */
export function extractJson(text: string): unknown {
  const cleaned = text
    .replace(/<think>[\s\S]*?<\/think>/g, "")
    .replace(/```(?:json)?/g, "")
    .trim();
  const start = cleaned.indexOf("{");
  const end = cleaned.lastIndexOf("}");
  if (start === -1 || end === -1) throw new Error("Model reply contained no JSON object");
  return JSON.parse(cleaned.slice(start, end + 1));
}

/**
 * How to ask for JSON, best first. Not every model supports every way, so a model that rejects one (HTTP 400)
 * moves down the list, and the app remembers that for the rest of the run.
 * - schema: structured output; the model is held to the exact JSON schema (built from the zod schema)
 * - object: "JSON mode"; any valid JSON object
 * - plain:  just the instructions; the reply is cleaned up and parsed
 */
type JsonWay = "schema" | "object" | "plain";
const WAYS: JsonWay[] = ["schema", "object", "plain"];
const bestWay = new Map<string, JsonWay>();
/** For tests: forget which ways each model supports. */
export const resetJsonWays = () => bestWay.clear();

/** The JSON schema the model is asked to follow, from the same zod schema that checks the answer. */
export function jsonSchemaFor(schema: z.ZodTypeAny): Record<string, unknown> {
  // "output": every field is listed as required, so the model fills them all in (zod still checks the answer).
  const { $schema: _drop, ...json } = z.toJSONSchema(schema, { io: "output", unrepresentable: "any" }) as Record<string, unknown>;
  return json;
}

function responseFormat(way: JsonWay, schema: z.ZodTypeAny) {
  if (way === "schema") {
    return { response_format: { type: "json_schema", json_schema: { name: "answer", schema: jsonSchemaFor(schema), strict: false } } };
  }
  if (way === "object") return { response_format: { type: "json_object" } };
  return {};
}

/**
 * Ask a Nebius model for JSON and validate it against a zod schema.
 * Uses structured output when the model supports it, with fallbacks (see JsonWay).
 * Retries once, telling the model what was wrong, if parsing or validation fails.
 */
export async function chatJSON<S extends z.ZodTypeAny>(opts: {
  system: string;
  user: string;
  schema: S;
  temperature?: number;
  maxTokens?: number;
}): Promise<z.infer<S>> {
  const messages: OpenAI.Chat.ChatCompletionMessageParam[] = [
    { role: "system", content: opts.system + "\n\nRespond with a single valid JSON object only." },
    { role: "user", content: opts.user },
  ];

  let lastError = "";
  let way: JsonWay = bestWay.get(model()) ?? "schema";
  for (let attempt = 0; attempt < 2; attempt++) {
      const request = {
        model: model(),
        messages,
        temperature: opts.temperature ?? 0.4,
        max_tokens: opts.maxTokens ?? 6000,
      };
      let res: OpenAI.Chat.ChatCompletion | undefined;
      while (!res) {
        try {
          res = (await nebius().chat.completions.create({
            ...request,
            ...responseFormat(way, opts.schema),
          } as OpenAI.Chat.ChatCompletionCreateParamsNonStreaming)) as OpenAI.Chat.ChatCompletion;
          bestWay.set(model(), way);
        } catch (e) {
          const next = WAYS[WAYS.indexOf(way) + 1];
          if ((e as { status?: number }).status !== 400 || !next) throw e;
          way = next; // this model doesn't support that way of asking for JSON
        }
      }
      const text = res.choices[0]?.message?.content ?? "";
      try {
        const parsed = opts.schema.safeParse(extractJson(text));
        if (parsed.success) return parsed.data;
        lastError = parsed.error.message;
      } catch (e) {
        lastError = (e as Error).message;
      }
      messages.push(
        { role: "assistant", content: text },
        {
          role: "user",
          content: `That reply could not be used (${lastError.slice(0, 500)}). Return the complete JSON object again, matching the requested shape exactly.`,
        },
      );
    }
    throw new Error(`Nebius returned unusable JSON: ${lastError.slice(0, 300)}`);
}
