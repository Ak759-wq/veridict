import { expect, it } from "vitest";
import { demo } from "../../lib/demo";
import { handle } from "../../lib/handler";
const run = (p: unknown) =>
  handle(
    new Request("http://localhost", {
      method: "POST",
      body: JSON.stringify(p),
      headers: { "Content-Type": "application/json" },
    }),
  );
it("judging contract", async () =>
  expect(await (await run(demo)).json()).toEqual({
    decision: "eligible",
    evidence: ["D1", "D3", "D5"],
  }));
it("rejects duplicate ids", async () =>
  expect(
    (await run({ ...demo, documents: demo.documents.concat(demo.documents) }))
      .status,
  ).toBe(400));
it("keeps earlier values suppressed", async () =>
  expect(
    await (
      await run({
        ...demo,
        documents: [
          ...demo.documents,
          { id: "D6", text: "Official correction to D3: Asha's CGPA is 6.1." },
        ],
      })
    ).json(),
  ).toEqual({ decision: "ineligible", evidence: ["D1", "D6"] }));
