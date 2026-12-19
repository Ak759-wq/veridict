import { afterEach, expect, it, vi } from "vitest";
import { handle } from "../../lib/handler";
import { demo } from "../../lib/demo";
import { local } from "../../lib/ai/local";
import type { Packet } from "../../lib/schemas";

const response = () =>
  Response.json({
    choices: [{ message: { content: JSON.stringify(local(demo)) } }],
  });
function setup(id: string) {
  vi.stubEnv("OPENROUTER_API_KEY", "offline-" + id);
  const fetcher = vi.fn(async () => response());
  vi.stubGlobal("fetch", fetcher);
  return fetcher;
}
function post(packet: Packet = demo, detail = false) {
  return handle(
    new Request("http://localhost/api/context-war", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "x-forwarded-for": "192.0.2.1",
      },
      body: JSON.stringify(packet),
    }),
    detail,
  );
}
afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
  vi.useRealTimers();
});
it("shares identical work, expires successes and bypasses the cache for details", async () => {
  vi.useFakeTimers();
  const f = setup("same");
  const batch = await Promise.all(Array.from({ length: 20 }, () => post()));
  for (const r of batch) {
    expect(r.headers.get("cache-control")).toBe("no-store");
    expect(await r.json()).toEqual({
      decision: "eligible",
      evidence: ["D1", "D3", "D5"],
    });
  }
  await post();
  expect(f).toHaveBeenCalledTimes(1);
  expect(await (await post(demo, true)).json()).toHaveProperty("records");
  expect(f).toHaveBeenCalledTimes(2);
  vi.advanceTimersByTime(60001);
  await post();
  expect(f).toHaveBeenCalledTimes(3);
});
it("separates packets and model settings", async () => {
  const f = setup("different");
  await post();
  await post({ ...demo, question: demo.question + "?" });
  await post({ ...demo, documents: [...demo.documents].reverse() });
  await post({
    ...demo,
    documents: demo.documents.map((d, i) =>
      i ? d : { ...d, text: d.text + " Confirmed." },
    ),
  });
  vi.stubEnv("AI_MODEL", "offline/model");
  await post();
  vi.stubEnv("OPENROUTER_API_KEY", "rotated");
  await post();
  expect(f).toHaveBeenCalledTimes(6);
});
it("does not cache a rate limit or reuse a valid answer for an invalid packet", async () => {
  const f = setup("failure").mockResolvedValueOnce(
    new Response(null, { status: 429, headers: { "retry-after": "90" } }),
  );
  const r = await post();
  expect(r.status).toBe(429);
  expect(r.headers.get("cache-control")).toBe("no-store");
  expect((await post()).status).toBe(200);
  expect(
    (await post({ ...demo, documents: [...demo.documents, demo.documents[0]] }))
      .status,
  ).toBe(400);
  expect(f).toHaveBeenCalledTimes(2);
});
it("allows 130 concurrent submissions from one address and evicts old entries", async () => {
  const f = setup("burst");
  const packets = Array.from({ length: 130 }, (_, i) => ({
    ...demo,
    case_id: "burst" + i,
  }));
  const results = await Promise.all(packets.map((p) => post(p)));
  expect(results.every((r) => r.status === 200)).toBe(true);
  expect(f).toHaveBeenCalledTimes(130);
  for (const p of packets.slice(64)) await post(p);
  await post(packets[0]);
  expect(f).toHaveBeenCalledTimes(197);
});
