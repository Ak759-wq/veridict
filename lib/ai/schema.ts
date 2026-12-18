import { z } from "zod";
import { Fault, Packet } from "../schemas";
const name = z.string().trim().min(1).max(160);
const value = z.union([z.string().max(256), z.number(), z.boolean()]);
const atom = z.object({
  field: name,
  op: z.enum(["=", "!=", ">=", "<=", ">", "<"]),
  value,
});
export type Atom = z.infer<typeof atom>;
export type Rule = Atom | { all: Rule[] } | { any: Rule[] } | { not: Rule };
const rule: z.ZodType<Rule> = z.lazy(() =>
  z.union([
    atom,
    z.object({ all: z.array(rule).min(1).max(24) }),
    z.object({ any: z.array(rule).min(1).max(24) }),
    z.object({ not: rule }),
  ]),
);
export const record = z.object({
  id: name,
  kind: z.enum([
    "Final policy",
    "Draft",
    "Official record",
    "Correction",
    "Exception",
    "Informal",
    "Rumour",
    "Irrelevant",
  ]),
  student: name.optional(),
  drive: name.optional(),
  scope: name.default("main"),
  version: name.optional(),
  from: z.iso.date().optional(),
  until: z.iso.date().optional(),
  replaces: z.array(name).default([]),
  facts: z.array(z.object({ field: name, value })).default([]),
  rule: rule.optional(),
  waives: z.array(name).default([]),
  excerpt: z.string().min(1),
});
export type Doc = z.infer<typeof record>;
export const extraction = z.object({
  student: name,
  drive: name,
  date: z.iso.date().optional(),
  records: z.array(record),
});
export type Extraction = z.infer<typeof extraction>;
export function validate(p: Packet, response: unknown) {
  const parsed = extraction.safeParse(response);
  if (!parsed.success) throw new Fault("Invalid extraction schema", 502);
  const x = parsed.data;
  const ids = new Map(x.records.map((d) => [d.id, d]));
  if (
    ids.size !== p.documents.length ||
    ids.size !== x.records.length ||
    p.documents.some(
      (d) => !ids.has(d.id) || !d.text.includes(ids.get(d.id)!.excerpt),
    )
  )
    throw new Fault("Incomplete packet or unverifiable source excerpt", 502);
  for (const d of x.records) {
    if (
      d.replaces.some((i) => !ids.has(i) || i === d.id) ||
      (["Final policy", "Draft"].includes(d.kind) && !d.rule) ||
      (["Official record", "Correction", "Exception"].includes(d.kind) &&
        !d.student) ||
      (d.kind === "Exception" && !d.waives.length) ||
      (d.kind === "Correction" && !d.rule && !d.facts.length)
    )
      throw new Fault("Incomplete classification or invalid reference", 502);
  }
  return x;
}
