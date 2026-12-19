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
import { unseen } from "../integration/unseen";
import { analyze } from "../../lib/engine";
import { local } from "../../lib/ai/local";
it("does not decide unseen cases without credentials", async () => {
  vi.stubEnv("OPENROUTER_API_KEY", "");
  const { packet } = unseen();
  expect(local(packet)).toBeUndefined();
  await expect(analyze(packet)).rejects.toMatchObject({ status: 503 });
});
it("routes both familiar and unseen packets to OpenRouter when configured and never silently falls back", async () => {
  vi.stubEnv("OPENROUTER_API_KEY", "unit-test");
  vi.stubEnv("AI_PROVIDER", "openrouter");
  vi.stubEnv("AI_MODEL", "unit-model");
  for (const p of [demo, unseen().packet]) {
    const request = vi.fn<
      (url: string, init: RequestInit) => Promise<Response>
    >(async () => new Response("", { status: 401 }));
    vi.stubGlobal("fetch", request);
    await expect(analyze(p)).rejects.toMatchObject({ status: 502 });
    const [url, init] = request.mock.calls[0];
    expect(url).toEqual("https://openrouter.ai/api/v1/chat/completions");
    const body = JSON.parse(String(init.body));
    expect(body.model).toBe("unit-model");
    expect(JSON.parse(body.messages[1].content)).toEqual(p);
  }
});
it("uses the production alias instead of offline parsing", async () => {
  vi.stubEnv("OPENROUTER_KEY", "test-only");
  const request = vi.fn(async () => new Response("", { status: 401 }));
  vi.stubGlobal("fetch", request);
  await expect(analyze(demo)).rejects.toMatchObject({ status: 502 });
  expect(request).toHaveBeenCalledTimes(1);
});
