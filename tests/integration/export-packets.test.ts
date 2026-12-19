import { it } from "vitest";
import { writeFileSync } from "node:fs";
import { corpus, variants, variant } from "../final/corpus";
it.skipIf(!process.env.RAW_EXPORT)("exports only raw document packets", () => {
  const fresh = corpus("fresh").map((f) => f.packet);
  const samples = corpus("calibration").map((f) => f.packet);
  const cases = corpus().map((f) => f.packet);
  const transform = variants.flatMap(([n]) =>
    ["shuffle", "paraphrase"].map((mode) => variant(n, mode)),
  );
  writeFileSync(
    process.env.RAW_EXPORT!,
    JSON.stringify({ samples, cases, transform, fresh }),
  );
});
