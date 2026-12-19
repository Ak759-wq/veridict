import { comparable, ruleKey } from "./rules";
import type { Context } from "./authority";
import type { Rule } from "../ai/schema";
import { answer, Fault } from "../schemas";
import { evaluate } from "./decision";
import { cmp, covers } from "./evidence-optimizer";
// Independent Boolean replay over frozen authority, without enumerating proofs.
export function replay(c: Context, ids: string[]) {
  function read(r: Rule): boolean | null {
    if ("not" in r) {
      const n = read(r.not);
      return n === null ? null : !n;
    }
    if ("all" in r || "any" in r) {
      const and = "all" in r,
        values = (and ? r.all : r.any).map(read);
      return values.includes(!and) ? !and : values.includes(null) ? null : and;
    }
    const waived = c.waivers.filter((d) => d.waives.includes(r.field));
    if (waived.length)
      return waived.some((d) => !c.uncertain.has(d.id) && ids.includes(d.id))
        ? true
        : null;
    const rows = c.facts.filter((f) => f.field === r.field);
    if (rows.some((f) => c.uncertain.has(f.id))) return null;
    if (new Set(rows.map((f) => f.value)).size !== 1) return null;
    const v = rows.find((f) => ids.includes(f.id))?.value,
      t = r.value;
    if (v === undefined || !comparable(r, v)) return null;
    switch (r.op) {
      case "=":
        return v === t;
      case "!=":
        return v !== t;
    }
    if (typeof t !== "number" && !/^\d{4}-\d\d-\d\d$/.test(String(t)))
      return null;
    switch (r.op) {
      case ">":
        return v > t;
      case "<":
        return v < t;
      case ">=":
        return v >= t;
      case "<=":
        return v <= t;
    }
  }
  if (!c.policies.length) return null;
  let result: boolean | null = true;
  for (const scope of new Set(c.policies.map((d) => d.scope))) {
    const group = c.policies.filter((d) => d.scope === scope);
    const chosen = group.find((d) => ids.includes(d.id));
    const value =
      chosen &&
      group.every(
        (d) =>
          !c.uncertain.has(d.id) && ruleKey(d.rule) === ruleKey(chosen.rule),
      )
        ? read(chosen.rule!)
        : null;
    if (value === false) return false;
    if (value === null) result = null;
  }
  return result;
}
export function verify(c: Context, r: ReturnType<typeof evaluate>) {
  const truth = r.state === "PASS" ? true : r.state === "FAIL" ? false : null;
  const ids = c.records.map((d) => d.id);
  if (!r.proofs.length)
    throw new Fault("No sufficient proof within 1–5 citations");
  if (replay(c, ids) !== truth) throw new Fault("Proof verification failed");
  // Null replay alone is vacuous: even unrelated records replay as null.
  // Require a complete witness from the frozen packet for uncertainty.
  function sufficient(candidate: string[]) {
    return (
      replay(c, candidate) === truth &&
      (truth !== null || covers(r.plan, new Set(candidate)))
    );
  }
  const evidence = r.proofs
    .slice()
    .sort(cmp)
    .find(
      (candidate) =>
        candidate.length >= 1 &&
        candidate.length <= 5 &&
        new Set(candidate).size === candidate.length &&
        candidate.every((id) => ids.includes(id)) &&
        sufficient(candidate) &&
        candidate.every((id) => !sufficient(candidate.filter((i) => i !== id))),
    );
  if (!evidence) throw new Fault("Proof verification failed");
  return answer.parse({
    decision:
      truth === null ? "insufficient_info" : truth ? "eligible" : "ineligible",
    evidence,
  });
}
