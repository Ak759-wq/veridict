import { z } from "zod";
import type { Rule, Atom } from "../ai/schema";
// Push NOT to leaves before waivers so a waived prohibition is satisfied.
export function normalize(r: Rule, inverse = false): Rule {
  if ("not" in r) return normalize(r.not, !inverse);
  if ("field" in r) {
    const reverse = {
      "=": "!=",
      "!=": "=",
      ">": "<=",
      "<": ">=",
      ">=": "<",
      "<=": ">",
    } as const;
    return {
      field: r.field,
      op: inverse ? reverse[r.op] : r.op,
      value: r.value,
    };
  }
  const and = "all" in r !== inverse;
  const children = ("all" in r ? r.all : r.any).map((child) =>
    normalize(child, inverse),
  );
  return and ? { all: children } : { any: children };
}
// Canonicalize commutative groups without treating distinct thresholds as equal.
export function ruleKey(r: Rule): string {
  if ("not" in r) return ruleKey(normalize(r));
  if ("field" in r) return JSON.stringify([r.field, r.op, r.value]);
  const children = ("all" in r ? r.all : r.any).map(ruleKey);
  const unique = [...new Set(children)].sort();
  return unique.length === 1
    ? unique[0]
    : ("all" in r ? "all" : "any") + "(" + unique.join(",") + ")";
}
const iso = z.iso.date();
export function comparable(a: Atom, v: Atom["value"]) {
  if (typeof a.value !== typeof v) return false;
  if (typeof a.value === "string" && /^\d{4}-\d\d-\d\d$/.test(a.value))
    return iso.safeParse(a.value).success && iso.safeParse(v).success;
  return a.op === "=" || a.op === "!=" || typeof a.value === "number";
}
