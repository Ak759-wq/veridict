import type { Extraction, Doc } from "../ai/schema";
import { Fault } from "../schemas";
export function resolve(x: Extraction) {
  const records = x.records
    .slice()
    .sort((a, b) => a.id.localeCompare(b.id, "en", { numeric: true }));
  const excluded = new Map<string, string>(),
    supersedes: { from: string; to: string; field: string }[] = [];
  const applies = (d: Doc) => {
    if (
      (d.student && d.student !== x.student) ||
      (d.drive && d.drive !== x.drive)
    )
      return "Different student or drive";
    if (
      x.date &&
      ((d.from && d.from > x.date) || (d.until && d.until < x.date))
    )
      return "Outside effective period";
    if (["Irrelevant", "Rumour", "Informal"].includes(d.kind))
      return "No applicable official evidence";
  };
  for (const d of records) {
    const reason = applies(d);
    if (reason) excluded.set(d.id, reason);
  }
  const pool = records.filter((d) => !excluded.has(d.id));
  const finals = pool.filter((d) => d.kind === "Final policy");
  const removed = new Map<string, Set<string>>();
  function replace(d: Doc, t: Doc, field: string) {
    const fields = removed.get(t.id) ?? new Set<string>();
    fields.add(field);
    removed.set(t.id, fields);
    supersedes.push({ from: d.id, to: t.id, field });
  }
  for (const d of pool) {
    if (d.kind === "Final policy")
      for (const t of pool) {
        if (
          t.scope === d.scope &&
          (t.kind === "Draft" ||
            (t.kind === "Final policy" && d.replaces.includes(t.id)))
        )
          replace(d, t, "policy");
      }
    if (d.kind === "Correction")
      for (const t of pool) {
        if (
          !d.replaces.includes(t.id) ||
          t.student !== d.student ||
          !["Correction", "Official record"].includes(t.kind)
        )
          continue;
        for (const f of d.facts)
          if (t.facts.some((a) => a.field === f.field)) replace(d, t, f.field);
      }
  }
  const visited = new Set<string>();
  function visit(id: string, path: string[]) {
    if (path.includes(id)) throw new Fault("Cyclic supersession references");
    if (visited.has(id)) return;
    for (const e of supersedes) if (e.from === id) visit(e.to, [...path, id]);
    visited.add(id);
  }
  for (const d of pool) visit(d.id, []);
  for (const d of pool) {
    const fields = removed.get(d.id);
    if (
      fields &&
      (d.kind === "Draft" ||
        d.kind === "Final policy" ||
        d.facts.every((f) => fields.has(f.field)))
    )
      excluded.set(
        d.id,
        "Superseded by " +
          supersedes
            .filter((e) => e.to === d.id)
            .map((e) => e.from)
            .join(", "),
      );
    else if (d.kind === "Draft") excluded.set(d.id, "Draft only");
  }
  const facts = pool
    .filter((d) => d.kind === "Official record" || d.kind === "Correction")
    .flatMap((d) =>
      d.facts
        .filter((f) => !removed.get(d.id)?.has(f.field))
        .map((f) => ({ ...f, id: d.id })),
    );
  return {
    records,
    excluded,
    supersedes,
    facts,
    policies: finals.filter((d) => !excluded.has(d.id)),
    waivers: pool.filter((d) => d.kind === "Exception"),
    drafts: pool.filter((d) => excluded.get(d.id) === "Draft only"),
    undated: pool.some(
      (d) => !x.date && (d.from || d.until) && !excluded.has(d.id),
    ),
  };
}
export type Context = ReturnType<typeof resolve>;
