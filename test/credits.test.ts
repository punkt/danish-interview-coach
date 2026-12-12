import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const credits = await import("@/app/api/credits/route");
const realFetch = globalThis.fetch;
const get = async () => (await credits.GET()).json();

beforeEach(() => {
  process.env.ELEVENLABS_API_KEY = "xi-secret";
});
afterEach(() => {
  globalThis.fetch = realFetch;
});

describe("/api/credits", () => {
  it("returns the ElevenLabs credits left, without the key", async () => {
    globalThis.fetch = vi.fn(async () =>
      new Response(JSON.stringify({ character_count: 2500, character_limit: 100000, next_character_count_reset_unix: 1798761600 })),
    ) as unknown as typeof fetch;
    const body = await get();
    expect(body.credits).toMatchObject({ ok: true, used: 2500, limit: 100000 });
    expect(JSON.stringify(body)).not.toContain("xi-secret");
  });

  it("explains a key without User: Read access", async () => {
    globalThis.fetch = vi.fn(async () => new Response("no", { status: 401 })) as unknown as typeof fetch;
    expect((await get()).credits).toMatchObject({ ok: false, why: expect.stringContaining("User: Read") });
  });

  it("returns nothing without a key", async () => {
    delete process.env.ELEVENLABS_API_KEY;
    expect((await get()).credits).toBeNull();
  });
});
