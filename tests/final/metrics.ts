import { answer } from "../../lib/schemas";
import { score } from "../../lib/evaluation/score";
import { normalize } from "../../lib/engine/rules";
import { resolve } from "../../lib/engine/authority";
import { evaluate } from "../../lib/engine/decision";
import { verify } from "../../lib/engine/verifier";
import { validate, type Rule } from "../../lib/ai/schema";
import { ablate } from "./proof";
import { corpus } from "./corpus";
type Case = ReturnType<typeof corpus>[number];
type Received = {
  route: string;
  ms: number;
  status: string;
  data: {
    answer?: unknown;
    records?: unknown[];
    student?: string;
    drive?: string;
    error?: string;
    source?: string;
  };
};
// Independent extraction probes. Ignore arbitrary vocabulary for field names.
// Retain Boolean grouping, comparator, value and type. This is a projection,
// so passing the probes is not semantic equivalence of the whole extraction.
function shape(rule: Rule): string {
  const r = normalize(rule);
  function parts(t: Rule, mode: string): string[] {
    if ("all" in t && mode === "all")
      return t.all.flatMap((c) => parts(c, mode));
    if ("any" in t && mode === "any")
      return t.any.flatMap((c) => parts(c, mode));
    return [shape(t)];
  }
  if ("field" in r) return JSON.stringify([r.op, r.value]);
  const mode = "all" in r ? "all" : "any";
  return mode + "(" + parts(r, mode).sort().join(",") + ")";
}
const same = (a: unknown[], b: unknown[]) =>
  JSON.stringify([...a].sort()) === JSON.stringify([...b].sort());
export function metrics(f: Case, { route, ms, status, data }: Received) {
  const obs = route === "analyze" ? data.answer : data;
  const s = score(f, obs);
  const a = answer.safeParse(obs).data;
  const base = {
    id: f.packet.case_id,
    ms,
    status,
    ...s,
    exact: s.evidence === 60,
    answer: a,
    error: data.error,
  };
  if (!s.valid || !a) return base;
  const reference = resolve(validate(f.packet, f.reference));
  const gold = ablate(reference, a);
  if (!data.records) return { ...base, gold };
  const x = validate(f.packet, {
    student: data.student,
    drive: data.drive,
    date: f.reference.date,
    records: data.records,
  });
  const missed: string[] = [];
  const target = f.reference.records.filter((d) => d.kind !== "Irrelevant");
  if (x.student !== f.reference.student || x.drive !== f.reference.drive)
    missed.push("identity");
  let kinds = 0;
  for (const expected of target) {
    const d = x.records.find((r) => r.id === expected.id)!;
    if (d.kind !== expected.kind) {
      missed.push(d.id + " class");
      continue;
    }
    kinds++;
    if (
      (expected.student && d.student !== x.student) ||
      (d.drive && d.drive !== x.drive)
    )
      missed.push(d.id + " attribution");
    if (expected.rule && (!d.rule || shape(d.rule) !== shape(expected.rule)))
      missed.push(d.id + " rule");
    if (
      expected.facts.length &&
      !same(
        expected.facts.map((f) => f.value),
        d.facts.map((f) => f.value),
      )
    )
      missed.push(d.id + " values");
    if (!same(expected.replaces, d.replaces)) missed.push(d.id + " references");
    if (expected.from !== d.from || expected.until !== d.until)
      missed.push(d.id + " dates");
    if (expected.waives.length !== d.waives.length)
      missed.push(d.id + " waiver");
  }
  const c = resolve(x);
  const unexpected = c.records.filter(
    (d) => !target.some((t) => t.id === d.id) && !c.excluded.has(d.id),
  );
  for (const d of unexpected) missed.push(d.id + " distractor");
  let current;
  try {
    current = verify(c, evaluate(c));
  } catch {
    current = undefined;
  }
  return {
    ...base,
    gold,
    kinds,
    target: target.length,
    missed,
    engine: score(f, current),
    sameDecision: current?.decision === a.decision,
    proof: ablate(c, a),
  };
}
