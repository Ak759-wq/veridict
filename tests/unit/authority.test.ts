import { expect, it } from "vitest";
import { resolve } from "../../lib/engine/authority";
import { evaluate } from "../../lib/engine/decision";
import { local } from "../../lib/ai/local";
import { demo } from "../../lib/demo";
it("supersedes draft and proves sample", () =>
  expect(evaluate(resolve(local(demo)!)).proofs).toEqual([["D1", "D3", "D5"]]));
it("preserves a conflict", () =>
  expect(
    evaluate(
      resolve(
        local({
          ...demo,
          documents: [
            ...demo.documents,
            { id: "D6", text: "Asha's official CGPA is 6.5." },
          ],
        })!,
      ),
    ).state,
  ).toBe("CONFLICT"));
