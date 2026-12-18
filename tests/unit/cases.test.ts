import { it, expect } from "vitest";
import { dataset } from "../../lib/evaluation/cases";
import { score, fixture } from "../../lib/evaluation/score";
import { analyze } from "../../lib/engine";
import { holdout } from "../holdout/cases";
const suite = dataset();
for (const f of [...suite, ...holdout])
  it(f.packet.case_id + " " + f.expected, async () => {
    const r = await analyze(fixture.parse(f).packet);
    expect(score(f, r.answer).total, JSON.stringify(r.answer)).toBe(100);
  });
it("rejects invalid replies and scores partial matches", () => {
  const f = suite[0];
  for (const evidence of [
    [],
    ["D1", "D1"],
    ["X"],
    ["D1", "D2", "D3", "D4", "D5", "D6"],
  ])
    expect(score(f, { decision: f.expected, evidence }).total).toBe(0);
  expect(score(f, { decision: f.expected, evidence: ["D1"] }).total).toBe(70);
});
