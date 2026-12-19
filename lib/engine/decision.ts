import { comparable, ruleKey } from "./rules";
import type { Rule, Atom } from "../ai/schema";
import type { Context } from "./authority";
import { covers, optimize, prune, type Plan } from "./evidence-optimizer";
export type State = "PASS" | "FAIL" | "UNKNOWN" | "CONFLICT";
export type Check = {
  label: string;
  state: State;
  ids: string[];
  actual: string;
  policy: string[];
};
type Result = { state: State; proofs: Plan };
function join(parts: Result[], and: boolean): Result {
  const decisive = and ? "FAIL" : "PASS",
    other = and ? "PASS" : "FAIL";
  const single = parts.filter((p) => p.state === decisive);
  if (single.length)
    return { state: decisive, proofs: { any: single.map((p) => p.proofs) } };
  if (parts.every((p) => p.state === other))
    return { state: other, proofs: { all: parts.map((p) => p.proofs) } };
  const conflict = parts.filter((p) => p.state === "CONFLICT");
  if (and) {
    // Compare complete uncertainty witnesses. A bare missing field has
    // no citation of its own and cannot displace a documented conflict
    // under the same policy. Independent scopes carry their own policy IDs.
    const witnesses = parts.filter(
      (p) =>
        p.state === "CONFLICT" ||
        (p.state === "UNKNOWN" &&
          (!conflict.length || !covers(p.proofs, new Set()))),
    );
    return {
      state: conflict.length ? "CONFLICT" : "UNKNOWN",
      proofs: { any: witnesses.map((p) => p.proofs) },
    };
  }
  // All routes must be accounted for to explain an unresolved disjunction.
  return {
    state: conflict.length ? "CONFLICT" : "UNKNOWN",
    proofs: { all: parts.map((p) => p.proofs) },
  };
}
function test(a: Atom, v: Atom["value"]): State {
  const t = a.value;
  if (!comparable(a, v)) return "UNKNOWN";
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
  // Equivalent sources after supersession cover exactly the same facts.
  // Keep all for diagnostics, but branch only on the first identical bundle.
  const bundles = new Set<string>(),
    representatives = new Set<string>();
  for (const id of new Set(c.facts.map((f) => f.id))) {
    const key = JSON.stringify(
      c.facts
        .filter((f) => f.id === id)
        .map((f) => JSON.stringify([f.field, f.value]))
        .sort(),
    );
    if (!bundles.has(key)) {
      bundles.add(key);
      representatives.add(id);
    }
  }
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
    const pending = [...rows, ...waivers].filter((d) => c.uncertain.has(d.id));
    if (pending.length && !waivers.some((d) => !c.uncertain.has(d.id))) {
      const ids = pending.map((d) => d.id);
      checks.push({
        label: r.field + " effective date needed",
        state: "UNKNOWN",
        actual: "Missing date",
        policy,
        ids,
      });
      return { state: "UNKNOWN", proofs: ids.map((id) => [id]) };
    }
    const unique = rows.filter((f) => representatives.has(f.id));
    const clash = unique.flatMap((f, i) =>
      unique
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
      ? waivers.filter((d) => !c.uncertain.has(d.id)).map((d) => d.id)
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
            ? ids
                .filter((id) => waivers.length || representatives.has(id))
                .map((id) => [id])
            : [[]],
    };
  }
  const groups: Result[] = [];
  for (const scope of new Set(c.policies.map((d) => d.scope))) {
    const docs = c.policies.filter((d) => d.scope === scope);
    const ids = docs.map((d) => d.id);
    const dated = ids.filter((id) => c.uncertain.has(id));
    if (dated.length) {
      checks.push({
        label: "Policy effective date needed",
        state: "UNKNOWN",
        actual: "Missing date",
        policy: ids,
        ids: dated,
      });
      groups.push({ state: "UNKNOWN", proofs: dated.map((id) => [id]) });
      continue;
    }
    const keys = new Map(docs.map((d) => [d.id, ruleKey(d.rule)]));
    const conflicts = docs.flatMap((d, i) =>
      docs
        .slice(i + 1)
        .filter((t) => keys.get(t.id) !== keys.get(d.id))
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
      groups.push({ ...a, proofs: { all: [ids.map((id) => [id]), a.proofs] } });
    }
  }
  if (!groups.length) {
    const options = c.drafts.length
      ? c.drafts
      : c.records.filter(
          (d) => c.facts.some((f) => f.id === d.id) || c.waivers.includes(d),
        );
    checks.push({
      label: "Final policy missing",
      policy: [],
      state: "UNKNOWN",
      ids: options.map((d) => d.id),
      actual: "Missing",
    });
    const proofs = options.map((d) => [d.id]);
    return { checks, state: "UNKNOWN" as const, proofs, plan: proofs };
  }
  const result = join(groups, true);
  return {
    state: result.state,
    proofs: optimize(result.proofs),
    plan: result.proofs,
    checks,
  };
}
