import { it, expect, vi, afterEach } from "vitest";
import { handle } from "../../lib/handler";
import { demo } from "../../lib/demo";
import { local } from "../../lib/ai/local";
import { validateModel } from "../../lib/ai/schema";
import { packet } from "../../lib/schemas";
import type { Packet } from "../../lib/schemas";
const send = (p: Packet) =>
  handle(
    new Request("http://test/api/context-war", {
      method: "POST",
      headers: { "content-type": "application/json; charset=utf-8" },
      body: JSON.stringify(p),
    }),
  );
afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});
const reply = (content: unknown, finish_reason = "stop") =>
  Response.json({
    choices: [{ finish_reason, message: { content: JSON.stringify(content) } }],
  });
it("keeps interleaved requests isolated through retries and failed validation", async () => {
  vi.stubEnv("OPENROUTER_API_KEY", "fixture");
  const calls = new Map<string, number>();
  let active = 0,
    peak = 0;
  vi.stubGlobal("fetch", async (_: string, init: RequestInit) => {
    const p = JSON.parse(
      JSON.parse(String(init.body)).messages[1].content,
    ) as Packet;
    const n = Number(p.case_id),
      k = (calls.get(p.case_id) ?? 0) + 1;
    calls.set(p.case_id, k);
    peak = Math.max(peak, ++active);
    await new Promise((resolve) => setTimeout(resolve, (6 - n) * 4));
    active--;
    if (n === 1 && k === 1) return new Response(null, { status: 429 });
    if (n === 2) return reply({});
    if (n === 3) return new Response(null, { status: 503 });
    if (n === 4) throw new DOMException("expired", "TimeoutError");
    return reply(local(p));
  });
  const out = await Promise.all(
    Array.from({ length: 6 }, (_, i) =>
      send({
        ...demo,
        case_id: String(i),
        documents: demo.documents.map((d) => ({
          id: i + "-" + d.id,
          text: i % 2 ? d.text.replace("7.2", "6.1") : d.text,
        })),
      }),
    ),
  );
  expect(peak).toBe(6);
  expect(out.map((r) => r.status)).toEqual([200, 200, 502, 502, 504, 200]);
  expect(Array.from({ length: 6 }, (_, i) => calls.get(String(i)))).toEqual([
    1, 2, 2, 2, 2, 1,
  ]);
  for (const i of [0, 1, 5])
    expect(await out[i].json()).toEqual({
      decision: i ? "ineligible" : "eligible",
      evidence: (i ? ["D1", "D3"] : ["D1", "D3", "D5"]).map(
        (id) => i + "-" + id,
      ),
    });
});
it("rejects an explicitly truncated completion even when the JSON parses", async () => {
  vi.stubEnv("OPENROUTER_API_KEY", "fixture");
  vi.stubGlobal("fetch", async () => reply(local(demo), "length"));
  expect((await send(demo)).status).toBe(502);
});
it("rejects mutated source IDs on the wire", () => {
  const x = local(demo)!;
  x.records[0].id = " D1 ";
  expect(() => validateModel(demo, x)).toThrow();
});
it("does not silently change judge input IDs", () => {
  expect(
    packet.safeParse({ ...demo, documents: [{ id: " A ", text: "policy" }] })
      .success,
  ).toBe(false);
});
it("does not accept inverted effective intervals", () => {
  const x = local(demo)!;
  Object.assign(x.records[0], { from: "2027-12-01", until: "2026-01-01" });
  expect(() => validateModel(demo, x)).toThrow();
});
import { corpus } from "../final/corpus";
import { ablate } from "../final/proof";
import { evaluate } from "../../lib/engine/decision";
import { verify } from "../../lib/engine/verifier";
import { resolve } from "../../lib/engine/authority";
it("retains an explicit waiver deadline even when the model omits the date", () => {
  const f = corpus("calibration")[0];
  const wire = {
    ...f.reference,
    date: undefined,
    records: f.reference.records.map((r) => ({ ...r, until: undefined })),
  };
  const later = {
    ...f.packet,
    question: f.packet.question.replace("2026-05-12", "2026-06-02"),
  };
  const x = validateModel(later, wire);
  expect(x.date).toBe("2026-06-02");
  const c = resolve(x);
  expect(verify(c, evaluate(c)).decision).toBe("ineligible");
});
it("rejects redundant citations on replay and cannot revive the original score", () => {
  const f = corpus("calibration")[1],
    c = resolve(validateModel(f.packet, f.reference));
  const r = verify(c, evaluate(c)),
    prior = f.reference.records[1].id;
  expect(
    ablate(c, { ...r, evidence: [...r.evidence, prior] }).removable,
  ).toEqual([prior]);
  expect(
    ablate(c, {
      decision: "eligible",
      evidence: [f.reference.records[0].id, prior],
    }).sufficient,
  ).toBe(false);
});
