import { z } from "zod";
const id = z.string().trim().min(1).max(100);
export const packet = z
  .object({
    case_id: id,
    question: z.string().trim().min(1).max(1200),
    documents: z
      .array(z.object({ id, text: z.string().trim().min(1).max(4000) }))
      .min(1)
      .max(60),
  })
  .refine(
    (p) => new Set(p.documents.map((d) => d.id)).size === p.documents.length,
    "Duplicate document IDs",
  );
export type Packet = z.infer<typeof packet>;
export const decision = z.enum(["eligible", "ineligible", "insufficient_info"]);
export const answer = z.strictObject({
  decision,
  evidence: z
    .array(
      z
        .string()
        .min(1)
        .max(100)
        .refine((v) => v === v.trim()),
    )
    .min(1)
    .max(5)
    .refine((ids) => new Set(ids).size === ids.length),
});
export type Answer = z.infer<typeof answer>;
export class Fault extends Error {
  constructor(
    message: string,
    public status = 422,
  ) {
    super(message);
  }
}
export function mapped(raw: unknown) {
  if (!process.env.INPUT_MAP) return raw;
  const m = JSON.parse(process.env.INPUT_MAP);
  function get(obj: unknown, k: string) {
    const o = obj as Record<string, unknown>;
    return o?.[m[k] ?? k] ?? o?.[k];
  }
  const docs = get(raw, "documents");
  return {
    case_id: get(raw, "case_id"),
    question: get(raw, "question"),
    documents: Array.isArray(docs)
      ? docs.map((d) => ({ id: get(d, "id"), text: get(d, "text") }))
      : docs,
  };
}
