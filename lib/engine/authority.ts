import { compareId } from "./evidence-optimizer";
import { normalize } from "./rules";
import type { Extraction, Doc } from "../ai/schema";
import { Fault } from "../schemas";
export function resolve(x: Extraction) {
  const records = x.records.slice().sort((a, b) => compareId(a.id, b.id));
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
  // Only corrections rooted in an applicable official fact can contribute.
  // Propagate each field independently through chains, regardless of input order.
  const usable = new Map<string, Set<string>>();
  for (const d of records)
    if (!excluded.has(d.id) && d.kind === "Official record")
      usable.set(d.id, new Set(d.facts.map((f) => f.field)));
  const corrections = records.filter(
    (d) => !excluded.has(d.id) && d.kind === "Correction",
  );
  const byId = new Map(records.map((d) => [d.id, d]));
  let changed = true;
  while (changed) {
    changed = false;
    for (const d of corrections) {
      const valid = usable.get(d.id) ?? new Set<string>();
      for (const { field } of d.facts)
        if (
          !valid.has(field) &&
          d.replaces.some(
            (id) =>
              byId.get(id)?.student === d.student && usable.get(id)?.has(field),
          )
        ) {
          valid.add(field);
          changed = true;
        }
      usable.set(d.id, valid);
    }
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
  // Check cycles before removing orphaned corrections. An orphan can never
  // suppress a rooted field, because the edge would itself ground the orphan.
  for (const d of corrections)
    if (!usable.get(d.id)?.size)
      excluded.set(d.id, "No applicable correction target");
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
        .filter(
          (f) =>
            usable.get(d.id)?.has(f.field) && !removed.get(d.id)?.has(f.field),
        )
        .map((f) => ({ ...f, id: d.id })),
    );
  const policies = finals
    .filter((d) => !excluded.has(d.id))
    .map((d) => ({ ...d, rule: normalize(d.rule!) }));
  const uncertain = new Set(
    pool
      .filter((d) => !x.date && (d.from || d.until) && !excluded.has(d.id))
      .map((d) => d.id),
  );
  return {
    records,
    excluded,
    supersedes,
    facts,
    policies,
    waivers: pool.filter((d) => d.kind === "Exception"),
    drafts: pool.filter((d) => excluded.get(d.id) === "Draft only"),
    uncertain,
  };
}
export type Context = ReturnType<typeof resolve>;
