import { it, expect, vi, afterEach } from "vitest";
import { demo } from "../../lib/demo";
import { local } from "../../lib/ai/local";
import { handle } from "../../lib/handler";
import { score } from "../../lib/evaluation/score";
import { dataset } from "../../lib/evaluation/cases";
const good = local(demo)!;
const reply = (data: unknown) =>
  Response.json({ choices: [{ message: { content: JSON.stringify(data) } }] });
const fail = (status: number, retry = "0") =>
  new Response("sensitive upstream error", {
    status,
    headers: { "Retry-After": retry },
  });
afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});
for (const [name, respond, code, count] of [
  [
    "timeout",
    () => Promise.reject(new DOMException("timeout", "TimeoutError")),
    504,
    2,
  ],
  [
    "network",
    () => Promise.reject(new Error("private transport details")),
    502,
    2,
  ],
  ["gateway", () => fail(503), 502, 2],
  ["quota", () => fail(402), 502, 1],
  ["auth", () => fail(401), 502, 1],
  ["rate", () => fail(429, "2"), 429, 2],
  ["long retry", () => fail(429, "90"), 429, 1],
  [
    "HTTP date",
    () => fail(429, new Date(Date.now() + 90000).toUTCString()),
    429,
    1,
  ],
  ["malformed envelope", () => new Response("{"), 502, 2],
  ["empty choices", () => Response.json({ choices: [] }), 502, 2],
  [
    "bad content",
    () => Response.json({ choices: [{ message: { content: "<html>" } }] }),
    502,
    2,
  ],
  [
    "ambiguous rule",
    () =>
      reply({
        ...good,
        records: good.records.map((d, i) =>
          i
            ? d
            : {
                ...d,
                rule: {
                  ...d.rule,
                  any: [{ field: "foo", op: "=", value: true }],
                },
              },
        ),
      }),
    502,
    2,
  ],
  [
    "injected verdict",
    () => reply({ ...good, decision: "eligible", evidence: ["D2"] }),
    502,
    2,
  ],
  ["recover", (n: number) => (n === 1 ? fail(503) : reply(good)), 200, 2],
] as const) {
  it(name, async () => {
    vi.useFakeTimers();
    vi.stubEnv("OPENROUTER_API_KEY", "offline-canary");
    const timeout = vi.spyOn(AbortSignal, "timeout");
    let n = 0;
    const fetcher = vi.fn(async (_url: string, init: RequestInit) => {
      expect(init.signal).toBeDefined();
      return respond(++n);
    });
    vi.stubGlobal("fetch", fetcher);
    const start = Date.now();
    const pending = handle(
      new Request("http://localhost/api/context-war", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(demo),
      }),
    );
    await vi.runAllTimersAsync();
    const res = await pending;
    expect(res.status).toBe(code);
    expect(n).toBe(count);
    expect(timeout).toHaveBeenCalledWith(24000);
    if (name === "rate")
      expect(Date.now() - start).toBeGreaterThanOrEqual(2000);
    const body = await res.json();
    if (code === 200)
      expect(body).toEqual({
        decision: "eligible",
        evidence: ["D1", "D3", "D5"],
      });
    else {
      expect(Object.keys(body)).toEqual(["error"]);
      expect(body.error).not.toMatch(/offline-canary|sensitive|private/);
    }
  });
}
it("does not repair unknown padded citations for scoring", () => {
  const f = dataset()[0];
  expect(score(f, { decision: f.expected, evidence: [" D1 "] }).valid).toBe(
    false,
  );
});
it("aborts stalled transport on both deadlines with separate signals", async () => {
  vi.useFakeTimers();
  vi.stubEnv("OPENROUTER_API_KEY", "offline-stalled");
  vi.spyOn(AbortSignal, "timeout").mockImplementation((ms) => {
    const c = new AbortController();
    setTimeout(() => c.abort(new DOMException("expired", "TimeoutError")), ms);
    return c.signal;
  });
  const signals = new Set<AbortSignal>();
  vi.stubGlobal(
    "fetch",
    (_url: string, { signal }: { signal: AbortSignal }) =>
      new Promise((_resolve, reject) => {
        signals.add(signal);
        signal.addEventListener("abort", () => reject(signal.reason));
      }),
  );
  const start = Date.now();
  const pending = handle(
    new Request("http://localhost/api/context-war", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(demo),
    }),
  );
  await vi.runAllTimersAsync();
  expect((await pending).status).toBe(504);
  expect(Date.now() - start).toBe(48600);
  expect(signals.size).toBe(2);
});
