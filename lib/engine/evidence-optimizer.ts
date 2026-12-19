import { Fault } from "../schemas";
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
    if (minimal.length > 2048) throw new Fault("Proof search bound exceeded");
  }
  return minimal;
}
export function combine(groups: Proofs[]) {
  let result: Proofs = [[]];
  for (const candidates of groups) {
    if (result.length * candidates.length > 150000)
      throw new Fault("Proof search bound exceeded");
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
