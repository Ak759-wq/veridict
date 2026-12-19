import { z } from "zod";
import { Fault, Packet, documentId } from "../schemas";
const name = z.string().trim().min(1).max(160);
const value = z.union([z.string().max(256), z.number(), z.boolean()]);
const atom = z.strictObject({
  field: name,
  op: z.enum(["=", "!=", ">=", "<=", ">", "<"]),
  value,
});
export type Atom = z.infer<typeof atom>;
export type Rule = Atom | { all: Rule[] } | { any: Rule[] } | { not: Rule };
const rule: z.ZodType<Rule> = z.lazy(() =>
  z.union([
    atom,
    z.strictObject({ all: z.array(rule).min(1).max(24) }),
    z.strictObject({ any: z.array(rule).min(1).max(24) }),
    z.strictObject({ not: rule }),
  ]),
);
export const record = z.object({
  id: documentId,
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
  replaces: z.array(documentId).default([]),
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
// Compact wire format. The model must explicitly account for every document.
// Source text is taken from the input, never generated or matched by position.
const wire = extraction
  .extend({
    records: z.array(record.extend({ excerpt: z.string().min(1).optional() })),
    irrelevantIds: z.array(documentId).default([]),
  })
  .strict();
export function validateModel(p: Packet, response: unknown) {
  const parsed = wire.safeParse(response);
  if (!parsed.success)
    throw new Fault("OpenRouter returned an invalid record structure.", 502);
  const { records, irrelevantIds, ...context } = parsed.data;
  // Recover only explicit, unambiguous ISO boundaries. Application deadlines
  // in policy text are requirements and must not become effective periods.
  const asOf = p.question.match(/\bas of\s+(\d{4}-\d{2}-\d{2})[?.!]?$/i)?.[1];
  if (asOf) context.date = asOf;
  const byId = new Map(p.documents.map((d) => [d.id, d.text]));
  const all = [
    ...records,
    ...irrelevantIds.map((id) => ({
      id,
      kind: "Irrelevant",
      excerpt: undefined,
    })),
  ];
  if (all.some((row) => !byId.has(row.id)))
    throw new Fault("OpenRouter returned an unknown document ID.", 502);
  if (new Set(all.map((row) => row.id)).size !== all.length)
    throw new Fault("OpenRouter repeated a document ID.", 502);
  if (all.length !== byId.size)
    throw new Fault(
      "OpenRouter omitted one or more records. Retry analysis.",
      502,
    );
  // These explicit source labels are also non-authoritative in the offline grammar.
  // A model response may not upgrade them, even when the message asks it to.
  for (const row of records) {
    if (row.kind === "Exception") {
      const text = byId.get(row.id)!;
      const expiry = text.match(
        /\b(?:through(?: and including)?|valid until)\s+(\d{4}-\d{2}-\d{2})[.!]?$/i,
      )?.[1];
      if (expiry && text.match(/\d{4}-\d{2}-\d{2}/g)?.length === 1)
        row.until = expiry;
    }
    if (
      /^(?:Student message|Unverified message|Rumou?r)\s*:/i.test(
        byId.get(row.id)!,
      ) &&
      !["Informal", "Rumour", "Irrelevant"].includes(row.kind)
    )
      throw new Fault("OpenRouter misclassified an untrusted source.", 502);
  }
  return validate(p, {
    ...context,
    records: all.map((row) => ({
      ...row,
      excerpt: row.excerpt ?? byId.get(row.id),
    })),
  });
}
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
      (d.from && d.until && d.from > d.until) ||
      d.replaces.some((i) => !ids.has(i) || i === d.id) ||
      (["Final policy", "Draft"].includes(d.kind) && !d.rule) ||
      (["Official record", "Correction", "Exception"].includes(d.kind) &&
        !d.student) ||
      (d.kind === "Exception" && !d.waives.length) ||
      (d.kind === "Correction" && (!d.replaces.length || !d.facts.length))
    )
      throw new Fault("Incomplete classification or invalid reference", 502);
  }
  return x;
}
