import { z } from "zod";
import { answer, packet, decision } from "../schemas";
export const fixture = z
  .object({
    packet,
    expected: decision,
    accepted: z.array(z.array(z.string()).min(1).max(5)).min(1),
    pair: z.string().optional(),
  })
  .refine((f) =>
    f.accepted.every(
      (s) =>
        new Set(s).size === s.length &&
        s.every((i) => f.packet.documents.some((d) => d.id === i)),
    ),
  );
export type Fixture = z.infer<typeof fixture>;
export function score(f: Fixture, raw: unknown) {
  const a = answer.safeParse(raw).data;
  if (!a || a.evidence.some((i) => !f.packet.documents.some((d) => d.id === i)))
    return { valid: false, correct: false, evidence: 0, total: 0 };
  const correct = a.decision === f.expected;
  const evidence = Math.max(
    ...f.accepted.map(
      (s) =>
        (120 * s.filter((i) => a.evidence.includes(i)).length) /
        (s.length + a.evidence.length),
    ),
  );
  return {
    valid: true,
    correct,
    evidence,
    total: (correct ? 40 : 0) + evidence,
  };
}
