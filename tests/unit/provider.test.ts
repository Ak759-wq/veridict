import { it, expect, vi, afterEach } from "vitest";
import { demo } from "../../lib/demo";
import { openrouter } from "../../lib/ai/provider";
afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});
it("rejects absent key", async () => {
  vi.stubEnv("OPENROUTER_API_KEY", "");
  await expect(openrouter(demo)).rejects.toMatchObject({ status: 503 });
});
it("limits retry attempts for rate limits", async () => {
  vi.stubEnv("OPENROUTER_API_KEY", "unit-test");
  const request = vi.fn(async () => new Response("", { status: 429 }));
  vi.stubGlobal("fetch", request);
  await expect(openrouter(demo)).rejects.toMatchObject({ status: 429 });
  expect(request).toHaveBeenCalledTimes(2);
});
it("fails closed on malformed extraction", async () => {
  vi.stubEnv("OPENROUTER_API_KEY", "unit-test");
  vi.stubGlobal("fetch", async () =>
    Response.json({
      choices: [{ message: { content: '{"decision":"eligible"}' } }],
    }),
  );
  await expect(openrouter(demo)).rejects.toMatchObject({ status: 502 });
});
