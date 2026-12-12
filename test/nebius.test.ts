import { beforeEach, describe, expect, it, vi } from "vitest";
import { z } from "zod";

const create = vi.fn();
vi.mock("openai", () => ({
  default: class {
    chat = { completions: { create } };
  },
}));

const { chatJSON, extractJson, resetJsonWays, jsonSchemaFor } = await import("@/lib/nebius");
const reply = (content: string) => ({ choices: [{ message: { content } }] });
const Schema = z.object({ ok: z.boolean() });

beforeEach(() => {
  create.mockReset();
  resetJsonWays();
  process.env.NEBIUS_API_KEY = "test-key";
});

describe("extractJson", () => {
  it("handles <think> blocks and code fences", () => {
    expect(extractJson('<think>hmm {"no":1}</think>\n```json\n{"ok": true}\n```')).toEqual({ ok: true });
  });
  it("throws when there is no JSON", () => {
    expect(() => extractJson("sorry")).toThrow();
  });
});

describe("chatJSON", () => {
  it("asks for structured output with the JSON schema and returns validated data", async () => {
    create.mockResolvedValueOnce(reply('{"ok": true}'));
    await expect(chatJSON({ system: "s", user: "u", schema: Schema })).resolves.toEqual({ ok: true });
    const rf = create.mock.calls[0][0].response_format;
    expect(rf.type).toBe("json_schema");
    expect(rf.json_schema.schema).toMatchObject({ type: "object", properties: { ok: { type: "boolean" } }, required: ["ok"] });
  });

  it("builds a schema that lists every field as required, without the $schema line", () => {
    const s = jsonSchemaFor(z.object({ a: z.string().catch(""), b: z.array(z.string()).catch([]) }));
    expect(s).toMatchObject({ type: "object", required: ["a", "b"] });
    expect(s).not.toHaveProperty("$schema");
  });

  it("falls back to JSON mode, then plain, when the model rejects a way, and remembers it", async () => {
    const bad = () => Object.assign(new Error("bad request"), { status: 400 });
    create.mockRejectedValueOnce(bad()).mockResolvedValueOnce(reply('{"ok": true}'));
    await expect(chatJSON({ system: "s", user: "u", schema: Schema })).resolves.toEqual({ ok: true });
    expect(create.mock.calls[1][0].response_format).toEqual({ type: "json_object" });
    // The next call starts with what worked.
    create.mockResolvedValueOnce(reply('{"ok": false}'));
    await chatJSON({ system: "s", user: "u", schema: Schema });
    expect(create.mock.calls[2][0].response_format).toEqual({ type: "json_object" });
  });

  it("does not hide real errors", async () => {
    create.mockRejectedValueOnce(Object.assign(new Error("unauthorised"), { status: 401 }));
    await expect(chatJSON({ system: "s", user: "u", schema: Schema })).rejects.toThrow(/unauthorised/);
  });

  it("retries once when the JSON is broken or wrong", async () => {
    create.mockResolvedValueOnce(reply("not json")).mockResolvedValueOnce(reply('{"ok": false}'));
    await expect(chatJSON({ system: "s", user: "u", schema: Schema })).resolves.toEqual({ ok: false });
    expect(create).toHaveBeenCalledTimes(2);
  });

  it("falls back to plain mode when the model rejects both structured ways", async () => {
    const bad = () => Object.assign(new Error("bad request"), { status: 400 });
    create.mockRejectedValueOnce(bad()).mockRejectedValueOnce(bad()).mockResolvedValueOnce(reply('{"ok": true}'));
    await expect(chatJSON({ system: "s", user: "u", schema: Schema })).resolves.toEqual({ ok: true });
    expect(create.mock.calls[2][0].response_format).toBeUndefined();
  });

  it("gives up with a readable error after two bad replies", async () => {
    create.mockResolvedValue(reply("nope"));
    await expect(chatJSON({ system: "s", user: "u", schema: Schema })).rejects.toThrow(/unusable JSON/);
  });
});
