import { it, expect } from "vitest";
import { readFileSync, writeFileSync } from "node:fs";
import { corpus, variants, variant } from "../final/corpus";
import { metrics } from "../final/metrics";
it.skipIf(!process.env.RESULTS_DIR)(
  "scores saved responses without making requests",
  () => {
    const dir = process.env.RESULTS_DIR!;
    const tests = corpus().map((f) => ({ ...f, mode: "base" }));
    for (const [n] of variants)
      for (const mode of ["shuffle", "paraphrase"])
        tests.push({ ...tests[n - 1], mode, packet: variant(n, mode) });
    const results = tests.map((f, i) => ({
      mode: f.mode,
      ...metrics(f, JSON.parse(readFileSync(dir + "/" + i + ".json", "utf8"))),
    }));
    writeFileSync(dir + "/results.json", JSON.stringify(results, null, 2));
    expect(results.length).toBe(66);
  },
);
