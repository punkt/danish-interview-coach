import { describe, expect, it } from "vitest";
import { GET } from "@/app/api/health/route";

describe("GET /api/health", () => {
  it("reports which keys are set, never their values", async () => {
    process.env.NEBIUS_API_KEY = "secret-nebius";
    process.env.ELEVENLABS_API_KEY = "";
    const text = await GET().text();
    expect(text).not.toContain("secret-nebius");
    const body = JSON.parse(text);
    expect(body).toMatchObject({ nebius: true, elevenlabs: false, prompts: { problems: [] } });
    expect(body).not.toHaveProperty("tavily");
  });
});
