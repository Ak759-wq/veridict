import type { Rule, Atom } from "../ai/schema";
import type { Context } from "./authority";
import { combine, prune, Proofs } from "./evidence-optimizer";
export type State = "PASS" | "FAIL" | "UNKNOWN" | "CONFLICT";
export type Check = {
  label: string;
  state: State;
  ids: string[];
  actual: string;
  policy: string[];
};
type Result = { state: State; proofs: Proofs };
function join(parts: Result[], and: boolean): Result {
  const decisive = and ? "FAIL" : "PASS",
    other = and ? "PASS" : "FAIL";
  const single = parts.filter((p) => p.state === decisive);
  if (single.length)
    return { state: decisive, proofs: prune(single.flatMap((p) => p.proofs)) };
  if (parts.every((p) => p.state === other))
    return { state: other, proofs: combine(parts.map((p) => p.proofs)) };
  const conflict = parts.filter((p) => p.state === "CONFLICT");
  // A failing alternative must be established to explain why a missing branch matters.
  if (and && conflict.length)
    return {
      state: "CONFLICT",
      proofs: prune(conflict.flatMap((p) => p.proofs)),
    };
  const groups = and ? conflict : parts.filter((p) => p.state !== "UNKNOWN");
  return {
    state: conflict.length ? "CONFLICT" : "UNKNOWN",
    proofs: combine(groups.map((p) => p.proofs)),
  };
}
function test(a: Atom, v: Atom["value"]): State {
  const t = a.value;
  if (typeof v !== typeof t) return "UNKNOWN";
  if (
    !["=", "!="].includes(a.op) &&
    typeof t !== "number" &&
    !(typeof t === "string" && /^\d{4}-\d\d-\d\d$/.test(t))
  )
    return "UNKNOWN";
  return {
    "=": v === t,
    "!=": v !== t,
    ">": v > t,
    "<": v < t,
    ">=": v >= t,
    "<=": v <= t,
  }[a.op]
    ? "PASS"
    : "FAIL";
}
export function evaluate(c: Context) {
  const checks: Check[] = [];
  function walk(r: Rule, policy: string[]): Result {
    if ("all" in r || "any" in r)
      return join(
        ("all" in r ? r.all : r.any).map((x) => walk(x, policy)),
        "all" in r,
      );
    if ("not" in r) {
      const a = walk(r.not, policy);
      return {
        ...a,
        state:
          a.state === "PASS" ? "FAIL" : a.state === "FAIL" ? "PASS" : a.state,
      };
    }
    const rows = c.facts.filter((f) => f.field === r.field);
    const waivers = c.waivers.filter((d) => d.waives.includes(r.field));
    const clash = rows.flatMap((f, i) =>
      rows
        .slice(i + 1)
        .filter((g) => f.value !== g.value)
        .map((g) => [f.id, g.id]),
    );
    const state = waivers.length
      ? "PASS"
      : clash.length
        ? "CONFLICT"
        : rows.length
          ? test(r, rows[0].value)
          : "UNKNOWN";
    const ids = waivers.length
      ? waivers.map((d) => d.id)
      : rows.map((d) => d.id);
    checks.push({
      label:
        r.field +
        " " +
        { "=": "=", "!=": "≠", ">=": "≥", "<=": "≤", ">": ">", "<": "<" }[
          r.op
        ] +
        " " +
        r.value,
      policy,
      ids,
      state,
      actual: waivers.length
        ? "Waived"
        : rows.length
          ? [...new Set(rows.map((f) => String(f.value)))].join(" / ")
          : "Missing",
    });
    return {
      state,
      proofs:
        state === "CONFLICT"
          ? prune(clash)
          : ids.length
            ? ids.map((id) => [id])
            : [[]],
    };
  }
  const groups: Result[] = [];
  for (const scope of new Set(c.policies.map((d) => d.scope))) {
    const docs = c.policies.filter((d) => d.scope === scope);
    const ids = docs.map((d) => d.id);
    const conflicts = docs.flatMap((d, i) =>
      docs
        .slice(i + 1)
        .filter((t) => JSON.stringify(t.rule) !== JSON.stringify(d.rule))
        .map((t) => [d.id, t.id]),
    );
    if (conflicts.length) {
      checks.push({
        label: "Conflicting policies",
        ids,
        policy: ids,
        state: "CONFLICT",
        actual: scope,
      });
      groups.push({ state: "CONFLICT", proofs: conflicts });
    } else {
      const a = walk(docs[0].rule!, ids);
      groups.push({ ...a, proofs: combine([ids.map((id) => [id]), a.proofs]) });
    }
  }
  if (!groups.length || c.undated) {
    const options = c.undated
      ? c.records.filter((d) => (d.from || d.until) && !c.excluded.has(d.id))
      : c.drafts.length
        ? c.drafts
        : c.records.filter((d) => c.facts.some((f) => f.id === d.id));
    checks.push({
      label: c.undated ? "Effective date needed" : "Final policy missing",
      policy: [],
      state: "UNKNOWN",
      ids: options.map((d) => d.id),
      actual: "Missing",
    });
    return {
      checks,
      state: "UNKNOWN" as const,
      proofs: options.map((d) => [d.id]),
    };
  }
  const result = join(groups, true);
  if (result.state === "UNKNOWN")
    result.proofs = prune(
      groups.filter((g) => g.state === "UNKNOWN").flatMap((g) => g.proofs),
    );
  return { ...result, checks };
}
