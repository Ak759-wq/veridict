import { it, expect } from "vitest";
import { writeFileSync } from "node:fs";
import { packets } from "../audit/packets";
import { score } from "../../lib/evaluation/score";
import { validateModel } from "../../lib/ai/schema";
import { analyze } from "../../lib/engine";
import { dataset } from "../../lib/evaluation/cases";
import { holdout } from "../holdout/cases";
import { handle } from "../../lib/handler";
function shuffle<T>(items: T[], seed: number) {
  const out = items.slice();
  for (let i = items.length - 1; i > 0; i--) {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    const j = seed % (i + 1);
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}
it("scores fixed engine cases and verifies stable proofs under reordering", async () => {
  const rows: (ReturnType<typeof score> & {
    id: string;
    seed: number;
    ms: number;
    raw: unknown;
  })[] = [];
  for (const f of packets) {
    const id = f.packet.case_id;
    const variants = [
      0,
      1,
      2,
      3,
      4,
      5,
      ...([
        "partial-chain",
        "conditional-entry",
        "five-proof",
        "forked-corrections",
        "injection",
      ].includes(id)
        ? [0, 0, 0, 0]
        : []),
    ];
    for (const seed of variants) {
      const documents = seed
        ? shuffle(f.packet.documents, seed)
        : f.packet.documents;
      const wire = {
        ...f.wire,
        records: documents.map((d) =>
          f.wire.records.find((r) => r.id === d.id),
        ),
      };
      let raw: unknown;
      const start = performance.now();
      try {
        raw = (
          await analyze({ ...f.packet, documents }, async (p) =>
            validateModel(p, wire),
          )
        ).answer;
      } catch (e) {
        raw = { error: (e as Error).message };
      }
      const ms = performance.now() - start;
      rows.push({ id, seed, ms, raw, ...score(f, raw) });
    }
  }
  const legacy = [];
  for (const [n, f] of [...dataset(), ...holdout].entries()) {
    const start = performance.now();
    const response = await handle(
      new Request("http://local/api/context-war", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(f.packet),
      }),
    );
    const raw = await response.json();
    legacy.push({ n, ms: performance.now() - start, raw, ...score(f, raw) });
  }
  const unstable = packets
    .map((f) => f.packet.case_id)
    .filter(
      (id) =>
        new Set(
          rows.filter((r) => r.id === id).map((r) => JSON.stringify(r.raw)),
        ).size > 1,
    );
  if (process.env.AUDIT_LOG)
    writeFileSync(
      process.env.AUDIT_LOG,
      JSON.stringify({ rows, legacy, unstable }, null, 2),
    );
  expect.soft(unstable).toEqual([]);
  expect
    .soft(
      rows.filter((r) => !r.seed && r.total !== 100).map((r) => [r.id, r.raw]),
    )
    .toEqual([]);
  expect(
    rows.every((r) => r.total === 100) && legacy.every((r) => r.total === 100),
  ).toBe(true);
}, 60000);
