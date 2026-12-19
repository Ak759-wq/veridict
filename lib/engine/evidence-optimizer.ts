import { Fault } from "../schemas";
class SearchLimit extends Error {}
export type Proofs = string[][];
const natural = new Intl.Collator("en", { numeric: true });
export const compareId = (a: string, b: string) =>
  natural.compare(a, b) || (a < b ? -1 : a > b ? 1 : 0);
export const cmp = (a: string[], b: string[]) =>
  a.length - b.length || compareId(JSON.stringify(a), JSON.stringify(b));
export function prune(sets: Proofs) {
  const minimal: Proofs = [];
  for (const s of sets.sort(cmp)) {
    if (!minimal.some((a) => a.every((id) => s.includes(id)))) minimal.push(s);
    if (minimal.length > 2048) throw new SearchLimit();
  }
  return minimal;
}
export function combine(groups: Proofs[]) {
  let result: Proofs = [[]];
  for (const candidates of groups) {
    if (result.length * candidates.length > 150000) throw new SearchLimit();
    const merged: Proofs = [];
    for (const a of result)
      for (const b of candidates) {
        const set = [...new Set([...a, ...b])].sort(compareId);
        if (set.length <= 5) merged.push(set);
      }
    result = prune(merged);
  }
  return result;
}

// Keep the proof obligations until the decisive branches are known. A leaf
// lists alternative bundles, including [] for an absent fact.
export type Plan = Proofs | { all: Plan[] } | { any: Plan[] };

export function covers(plan: Plan, ids: Set<string>): boolean {
  if (Array.isArray(plan))
    return plan.some((bundle) => bundle.every((id) => ids.has(id)));
  if ("all" in plan) return plan.all.every((child) => covers(child, ids));
  return plan.any.some((child) => covers(child, ids));
}

function expand(plan: Plan): Proofs {
  if (Array.isArray(plan)) return plan;
  if ("all" in plan) return combine(plan.all.map(expand));
  return prune(plan.any.flatMap(expand));
}

// Exact fallback over the same frozen authority and uncertainty witnesses.
// Positive obligations are monotone: if even every remaining source cannot
// satisfy them, no subset below this branch can. Never return a partial search.
function smallest(plan: Plan): Proofs {
  const sources = new Set<string>();
  function collect(node: Plan) {
    if (Array.isArray(node)) {
      for (const bundle of node) for (const id of bundle) sources.add(id);
    } else
      for (const child of "all" in node ? node.all : node.any) collect(child);
  }
  collect(plan);
  const ids = [...sources].sort(compareId);
  const chosen = new Set<string>();
  // Every proof needs each indispensable ID.
  for (const id of ids) {
    sources.delete(id);
    if (!covers(plan, sources)) chosen.add(id);
    sources.add(id);
  }
  const optional = ids.filter((id) => !chosen.has(id));
  let remaining = 500_000;
  function search(start: number, slots: number): string[] | undefined {
    if (--remaining < 0) throw new Fault("Exact proof search budget exceeded");
    if (!slots)
      return covers(plan, chosen) ? [...chosen].sort(compareId) : undefined;
    if (optional.length - start < slots || !covers(plan, sources)) return;
    const id = optional[start];
    chosen.add(id);
    const withId = search(start + 1, slots - 1);
    chosen.delete(id);
    if (withId) return withId;
    sources.delete(id);
    const without = search(start + 1, slots);
    sources.add(id);
    return without;
  }
  for (let size = chosen.size; size <= 5; size++) {
    const found = search(0, size - chosen.size);
    if (found) return [found];
  }
  return [];
}

export function optimize(plan: Plan): Proofs {
  try {
    return expand(plan);
  } catch (error) {
    if (!(error instanceof SearchLimit)) throw error;
    return smallest(plan);
  }
}
