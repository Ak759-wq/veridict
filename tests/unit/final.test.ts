import { ablate } from "../final/proof";
import { it, expect } from "vitest";
import { corpus, variant, variants } from "../final/corpus";
import { validate } from "../../lib/ai/schema";
import { resolve } from "../../lib/engine/authority";
import { evaluate } from "../../lib/engine/decision";
import { verify } from "../../lib/engine/verifier";
import { score } from "../../lib/evaluation/score";
import { local } from "../../lib/ai/local";
for (const f of [...corpus(), ...corpus("fresh"), ...corpus("calibration")])
  it("raw holdout reference " + f.packet.case_id, () => {
    expect(f.packet.documents).toHaveLength(30);
    expect(new Set(f.packet.documents.map((d) => d.text)).size).toBe(30);
    expect(local(f.packet)).toBeUndefined();
    const c = resolve(validate(f.packet, f.reference));
    const r = verify(c, evaluate(c));
    expect(ablate(c, r)).toEqual({ sufficient: true, removable: [] });
    expect(score(f, r).total, JSON.stringify({ r, f: f.reason })).toBe(100);
  });
it("pairs preserve document IDs and change only the source policy or order", () => {
  for (const [n] of variants) {
    const a = variant(n, "base").documents,
      b = variant(n, "paraphrase").documents,
      d = variant(n, "shuffle").documents;
    expect(b.filter((v, i) => v.text !== a[i].text)).toHaveLength(1);
    expect(d).not.toEqual(a);
    expect(d).toEqual(expect.arrayContaining(a));
  }
});
it("holds the semantic labels fixed during permutation and paraphrase replay", () => {
  const all = corpus();
  for (const [n] of variants) {
    const f = all[n - 1];
    const c = resolve(validate(f.packet, f.reference));
    const expected = verify(c, evaluate(c));
    for (const mode of ["paraphrase", "shuffle"]) {
      const p = variant(n, mode);
      const records = p.documents.map((d) => ({
        ...f.reference.records.find((r) => r.id === d.id)!,
        excerpt: d.text,
      }));
      const next = resolve(validate(p, { ...f.reference, records }));
      expect(verify(next, evaluate(next))).toEqual(expected);
    }
  }
});
