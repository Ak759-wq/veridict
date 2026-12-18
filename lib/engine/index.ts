import { sample } from "../demo";
import { local } from "../ai/local";
import { validate, type Extraction } from "../ai/schema";
import { extract, Provider } from "../ai/provider";
import type { Packet } from "../schemas";
import { resolve } from "./authority";
import { evaluate } from "./decision";
import { verify } from "./verifier";
export async function analyze(packet: Packet, provider?: Provider) {
  const start = performance.now();
  const { data, source } = await extract(packet, provider);
  return decide(packet, data, source, start);
}
export function sampleReport() {
  const start = performance.now();
  return decide(
    sample,
    validate(sample, local(sample)),
    "Sample · offline",
    start,
  );
}
function decide(
  packet: Packet,
  data: Extraction,
  source: string,
  start: number,
) {
  const c = resolve(data),
    result = evaluate(c),
    answer = verify(c, result);
  const records = packet.documents.map((d) => {
    const row = c.records.find((r) => r.id === d.id)!;
    return {
      ...row,
      text: d.text,
      reason:
        c.excluded.get(d.id) ??
        (answer.evidence.includes(d.id)
          ? "Selected evidence"
          : "Not needed for the smallest proof"),
    };
  });
  return {
    answer,
    source,
    student: data.student,
    drive: data.drive,
    records,
    checks: result.checks,
    supersedes: c.supersedes,
    ms: Math.round((performance.now() - start) * 100) / 100,
  };
}
export type Report = Awaited<ReturnType<typeof analyze>>;
