import { readFileSync } from "node:fs";
import type { Rule, Atom } from "../../lib/ai/schema";
import { fixture } from "../../lib/evaluation/score";
const lines = (path: string) =>
  readFileSync("tests/final/" + path + ".txt", "utf8")
    .trim()
    .replace(/^#.*\n/gm, "");
const filler = lines("noise").split("\n");
function parse(expr: string): Rule {
  let depth = 0;
  for (const [i, ch] of [...expr].entries()) {
    if (ch === "(") depth++;
    if (ch === ")") depth--;
    if (!depth && (ch === "&" || ch === "/")) {
      const pair = [parse(expr.slice(0, i)), parse(expr.slice(i + 1))];
      return ch === "&" ? { all: pair } : { any: pair };
    }
  }
  if (expr.startsWith("(")) return parse(expr.slice(1, -1));
  const [, field, op, v] = expr.match(/^(\w+)([!<>=]+)(.+)$/)!;
  const value =
    v === "true" || v === "false" || Number.isFinite(Number(v))
      ? JSON.parse(v)
      : v;
  return { field, op: op as Atom["op"], value };
}
function shuffled<T>(items: T[], seed: number) {
  const list = items.slice();
  for (let i = list.length - 1; i > 0; i--) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    const j = seed % (i + 1);
    [list[i], list[j]] = [list[j], list[i]];
  }
  return list;
}
export function corpus(source = "cases") {
  return lines(source)
    .split(/\n\n+/)
    .map((block, n) => {
      const [head, ...rows] = block.split("\n");
      const [student, drive, day, decision, proof, reason] = head.split("|");
      const date = day === "–" ? undefined : day;
      const ids = shuffled(
        Array.from({ length: 30 }, (_, i) => "D" + (i + 1)),
        (n + 1) * 817,
      );
      const id = (s: string) => ids[Number(s) - 1];
      const texts = rows.map((line) =>
        line.split("|")[1].replace(/@(\d+)/g, (_, k) => id(k)),
      );
      const documents = [
        ...texts,
        ...shuffled(filler, 431 * (n + 1)).slice(0, 30 - rows.length),
      ]
        .map((text, i) => ({ id: ids[i], text }))
        .sort((a, b) => Number(a.id.slice(1)) - Number(b.id.slice(1)));
      const question =
        [
          "May " + student + " take part in recruitment at " + drive,
          "Does " + student + " qualify for the " + drive + " placement drive",
          "Is " + student + " eligible to apply to " + drive,
        ][n % 3] +
        (date ? " as of " + date : "") +
        "?";
      const packet = { case_id: source + "-" + (n + 1), question, documents };
      const labels = fixture.parse({
        packet,
        expected: (
          { E: "eligible", I: "ineligible", U: "insufficient_info" } as Record<
            string,
            string
          >
        )[decision],
        accepted: proof.split(",").map((x) => [...x].map(id)),
      });
      const records = ids.map((key, i) => {
        const [tag, expr] = (rows[i]?.split("|")[0] ?? "O").split(" ");
        const kind = (
          {
            P: "Final policy",
            D: "Draft",
            F: "Official record",
            S: "Final policy",
            C: "Correction",
            W: "Exception",
            O: "Irrelevant",
            N: texts[i]?.startsWith("Rumour") ? "Rumour" : "Informal",
          } as Record<string, string>
        )[tag[0]];
        const replaces = tag.match(/^.(\d)/)?.[1];
        const facts =
          tag[0] === "F" || tag[0] === "C"
            ? expr.split("&").map((s) => {
                const { field, value } = parse(s) as Atom;
                return { field, value };
              })
            : [];
        return {
          id: key,
          kind,
          student: facts.length || tag[0] === "W" ? student : undefined,
          drive,
          scope: tag === "S" ? "rider" : "main",
          from: tag.split("+")[1],
          until: tag.split("~")[1],
          replaces: replaces ? [id(replaces)] : [],
          facts,
          rule: "PSD".includes(tag[0]) ? parse(expr) : undefined,
          waives: tag[0] === "W" ? [expr] : [],
          excerpt: documents.find((d) => d.id === key)!.text,
        };
      });
      return {
        ...labels,
        reference: { student, drive, date, records },
        reason,
      };
    });
}
export const variants = [
  [2, "Stellar requires an ECE major for this recruitment."],
  [6, "Oriole admits applicants scoring no less than 65 on aptitude."],
  [
    11,
    "Mosaic accepts a minimum CGPA of eight. Alternatively, fellowship holders qualify with an interview rating of four or higher.",
  ],
  [19, "Crane applications have to be filed by 2026-02-28 inclusive."],
  [21, "Kite accepts a CGPA of eight or higher."],
  [
    24,
    "To apply at Nimbus, graduate in 2026, score at least 80 on the test, have no active backlogs and earn CGPA 7 or above.",
  ],
  [38, "Elm Works requires at least 18 and at most 24 current units."],
  [
    50,
    "Quartz mandates an active badge, at least thirty service hours, no active backlogs and a CGPA of at least seven.",
  ],
] as const;
export function variant(i: number, mode: string) {
  const test = corpus()[i - 1],
    p = test.packet;
  const first = test.reference.records[0].id;
  const alt = variants.find(([k]) => k === i)?.[1];
  if (mode === "paraphrase" && !alt) throw Error("No paraphrase");
  return {
    ...p,
    documents:
      mode === "shuffle"
        ? shuffled(p.documents, i * 933)
        : mode === "paraphrase"
          ? p.documents.map((d) => (d.id === first ? { ...d, text: alt! } : d))
          : p.documents,
  };
}
