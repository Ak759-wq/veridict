import type { Packet } from "../schemas";
import { record, Rule } from "./schema";
export function local(p: Packet) {
  const q =
    /^Is ([A-Za-z]+) eligible for the ([A-Za-z]+) placement drive\?$/.exec(
      p.question,
    );
  if (!q) return;
  const [, student, drive] = q;
  const records = [];
  for (const { id, text } of p.documents) {
    const base = { id, excerpt: text };
    const policy =
      /^(?:([A-Za-z]+) )?(Final|Draft) policy: (?:minimum CGPA is|CGPA must be at least) (\d+(?:\.\d+)?)(?: (and|or) active backlogs must be zero)?\.$/.exec(
        text,
      );
    const score = /^([A-Za-z]+)'s official CGPA is (\d+(?:\.\d+)?)\.$/.exec(
      text,
    );
    const backlog =
      /^([A-Za-z]+) has (zero|\d+) (active|historical) backlogs?\.$/.exec(text);
    const fix =
      /^Official correction to ([\w-]+): ([A-Za-z]+)'s (CGPA|active backlogs) (?:is|are) (\d+(?:\.\d+)?)\.$/.exec(
        text,
      );
    const waiver =
      /^Verified exception: ([A-Za-z]+) waives (CGPA|Active backlogs) for ([A-Za-z]+)\.$/.exec(
        text,
      );
    const both =
      /^Official record: ([A-Za-z]+) has CGPA (\d+(?:\.\d+)?) and (\d+) active backlogs?\.$/.exec(
        text,
      );
    let d;
    if (policy) {
      const a: Rule = { field: "CGPA", op: ">=", value: +policy[3] },
        b: Rule = { field: "Active backlogs", op: "=", value: 0 };
      d = {
        kind: policy[2] === "Final" ? "Final policy" : "Draft",
        drive: policy[1] || drive,
        rule:
          policy[4] === "and"
            ? { all: [a, b] }
            : policy[4]
              ? { any: [a, b] }
              : a,
      };
    } else if (score)
      d = {
        kind: "Official record",
        student: score[1],
        facts: [{ field: "CGPA", value: +score[2] }],
      };
    else if (backlog)
      d = {
        kind: "Official record",
        student: backlog[1],
        facts: [
          {
            field:
              backlog[3] === "active"
                ? "Active backlogs"
                : "Historical backlogs",
            value: backlog[2] === "zero" ? 0 : +backlog[2],
          },
        ],
      };
    else if (both)
      d = {
        kind: "Official record",
        student: both[1],
        facts: [
          { field: "CGPA", value: +both[2] },
          { field: "Active backlogs", value: +both[3] },
        ],
      };
    else if (fix)
      d = {
        kind: "Correction",
        student: fix[2],
        replaces: [fix[1]],
        facts: [
          {
            field: fix[3] === "CGPA" ? "CGPA" : "Active backlogs",
            value: +fix[4],
          },
        ],
      };
    else if (waiver)
      d = {
        kind: "Exception",
        student: waiver[3],
        drive: waiver[1],
        waives: [waiver[2]],
      };
    else if (/^(Student message|Unverified message): .+$/.test(text))
      d = { kind: "Informal" };
    else if (/^Rumour: .+$/.test(text)) d = { kind: "Rumour" };
    else if (/^Campus notice: Room \d+ is reserved\.$/.test(text))
      d = { kind: "Irrelevant" };
    else return;
    records.push(record.parse({ ...base, ...d }));
  }
  return { student, drive, records };
}
