import { it, expect } from "vitest";
import { validate, record, Rule } from "../../lib/ai/schema";
import { resolve } from "../../lib/engine/authority";
import { evaluate } from "../../lib/engine/decision";
import { verify } from "../../lib/engine/verifier";
import { demo } from "../../lib/demo";
const make = (
  rule: Rule,
  values: Record<string, string | number | boolean>,
) => {
  const records = [
    record.parse({ id: "P", kind: "Final policy", rule, excerpt: "rule" }),
    ...Object.entries(values).map(([field, value]) =>
      record.parse({
        id: field,
        kind: "Official record",
        student: "A",
        facts: [{ field, value }],
        excerpt: "fact",
      }),
    ),
  ];
  const ctx = resolve({ student: "A", drive: "X", records });
  return verify(ctx, evaluate(ctx));
};
it("NOT, dates and category", () =>
  expect(
    make(
      {
        all: [
          { not: { field: "blocked", op: "=", value: true } },
          { field: "date", op: "<=", value: "2026-02-03" },
          { field: "course", op: "=", value: "CS" },
        ],
      },
      { blocked: false, date: "2026-01-01", course: "CS" },
    ).decision,
  ).toBe("eligible"));
it("rejects unknown provenance", () =>
  expect(() =>
    validate(demo, {
      student: "A",
      drive: "B",
      records: demo.documents.map((d) => ({
        id: "fake" + d.id,
        kind: "Informal",
        excerpt: d.text,
      })),
    }),
  ).toThrow());
it("doesn't truncate", () =>
  expect(() =>
    make(
      {
        all: ["a", "b", "c", "d", "e"].map((field) => ({
          field,
          op: "=",
          value: 1,
        })),
      },
      { a: 1, b: 1, c: 1, d: 1, e: 1 },
    ),
  ).toThrow(/sufficient/));
