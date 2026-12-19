import { expect, it, vi } from "vitest";
import { sample } from "../../lib/demo";
import { local } from "../../lib/ai/local";
import { validateModel } from "../../lib/ai/schema";
import { analyze } from "../../lib/engine";
const full = local(sample)!;
const compact = {
  ...full,
  records: full.records
    .filter((r) => r.kind !== "Irrelevant")
    .map((r) => ({ ...r, excerpt: undefined }))
    .reverse(),
  irrelevantIds: full.records
    .filter((r) => r.kind === "Irrelevant")
    .map((r) => r.id),
};
it("hydrates all 30 sources by ID after reordering", () => {
  const r = validateModel(sample, compact);
  expect(r.records).toHaveLength(30);
  for (const d of sample.documents)
    expect(r.records.find((row) => row.id === d.id)?.excerpt).toBe(d.text);
});
it("rejects incomplete, duplicate, unknown and fabricated provenance", () => {
  for (const ids of [
    compact.irrelevantIds.slice(1),
    [...compact.irrelevantIds, "D1"],
    [...compact.irrelevantIds, "fake"],
  ])
    expect(() =>
      validateModel(sample, { ...compact, irrelevantIds: ids }),
    ).toThrow();
  expect(() =>
    validateModel(sample, {
      ...full,
      records: full.records.map((d) => ({ ...d, excerpt: "invented" })),
    }),
  ).toThrow();
});
it("retries incomplete coverage with full context before deciding", async () => {
  const fetcher = vi
    .fn()
    .mockImplementationOnce(() =>
      Response.json({
        choices: [
          {
            message: {
              content: JSON.stringify({ ...compact, irrelevantIds: [] }),
            },
          },
        ],
      }),
    )
    .mockImplementationOnce(() =>
      Response.json({
        choices: [{ message: { content: JSON.stringify(compact) } }],
      }),
    );
  vi.stubEnv("OPENROUTER_API_KEY", "unit-test");
  vi.stubGlobal("fetch", fetcher);
  try {
    expect((await analyze(sample)).answer).toEqual({
      decision: "eligible",
      evidence: ["D1", "D3", "D5"],
    });
    expect(fetcher).toHaveBeenCalledTimes(2);
  } finally {
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
  }
});
