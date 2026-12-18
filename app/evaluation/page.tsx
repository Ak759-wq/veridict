"use client";
import { useState } from "react";
import {
  BarChart,
  Bar,
  CartesianGrid,
  XAxis,
  YAxis,
  ResponsiveContainer,
  Tooltip,
} from "recharts";
import { dataset } from "@/lib/evaluation/cases";
import { score, fixture, Fixture } from "@/lib/evaluation/score";
import { save } from "@/components/Shell";
import { answer } from "@/lib/schemas";
import { Play, Download, Upload } from "lucide-react";
type Row = ReturnType<typeof score> & {
  raw: unknown;
  ms: number;
  index: number;
};
export default function Evaluation() {
  const [cases, set] = useState<Fixture[]>(() => dataset()),
    [rows, results] = useState<Row[]>([]),
    [busy, pending] = useState(false),
    [error, fail] = useState(""),
    [only, failed] = useState(false),
    [origin, label] = useState("Synthetic");
  async function execute(index?: number) {
    pending(true);
    fail("");
    if (index === undefined) results([]);
    let batch: Row[] = [];
    for (const i of index === undefined ? cases.keys() : [index]) {
      const t = performance.now();
      let raw: unknown;
      try {
        const res = await fetch("/api/context-war", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(cases[i].packet),
          signal: AbortSignal.timeout(60000),
        });
        raw = await res.json();
      } catch {
        raw = { error: "Request failed" };
      }
      const row = {
        ...score(cases[i], raw),
        ms: performance.now() - t,
        index: i,
        raw,
      };
      if (index !== undefined)
        results((old) => [...old.filter((r) => r.index !== i), row]);
      else {
        batch = [...batch, row];
        if (batch.length % 5 === 0 || batch.length === cases.length)
          results(batch);
      }
    }
    pending(false);
  }
  function load(f: Fixture[], name: string) {
    label(name);
    set(f);
    results([]);
    fail("");
    failed(false);
  }
  const avg = (fn: (r: Row) => number) =>
    rows.length
      ? (rows.reduce((s, r) => s + fn(r), 0) / rows.length).toFixed(1)
      : "—";
  const pairs = Array.from(new Set(cases.map((c) => c.pair).filter(Boolean)))
    .map((pair) =>
      cases
        .map((c, i) =>
          c.pair === pair ? rows.find((r) => r.index === i) : null,
        )
        .filter((r) => r !== null),
    )
    .filter((g) => g.length === 2 && g.every(Boolean));
  const metrics = [
    ["Decision accuracy", avg((r) => +r.correct * 100), "%"],
    ["Evidence", avg((r) => r.evidence), " / 60"],
    ["Overall", avg((r) => r.total), " / 100"],
    ["Invalid responses", avg((r) => +!r.valid * 100), "%"],
    ["Mean latency", avg((r) => r.ms), " ms"],
    [
      "Correct pairs",
      pairs.length
        ? (
            (100 * pairs.filter((g) => g.every((r) => r?.correct)).length) /
            pairs.length
          ).toFixed(1)
        : "—",
      "%",
    ],
  ];
  return (
    <div className="lab">
      <div className="labsbar">
        <h2 className="mr-auto">
          {origin} cases · {rows.length}/{cases.length}
        </h2>
        <button
          className="btn"
          disabled={busy}
          onClick={() => load(dataset(), "Synthetic")}
        >
          Load synthetic
        </button>
        <label className="btn pick relative">
          <Upload />
          Import dataset
          <input
            className="absolute inset-0 opacity-0 cursor-pointer"
            aria-label="Import dataset"
            type="file"
            accept=".json"
            disabled={busy}
            onChange={async (e) => {
              const file = e.target.files?.[0];
              if (!file) return;
              e.target.value = "";
              try {
                load(
                  fixture
                    .array()
                    .min(1)
                    .max(500)
                    .parse(JSON.parse(await file.text())),
                  "Imported",
                );
              } catch {
                fail(
                  "Use an array of 1–500 valid fixtures. Download the sample dataset for its format.",
                );
              }
            }}
          />
        </label>
        <button className="btn" onClick={() => save("dataset", cases)}>
          Download dataset
        </button>
        <button
          disabled={!rows.length || busy}
          className="btn"
          onClick={() =>
            save(
              "results",
              rows.map((r) => ({ ...cases[r.index], ...r })),
            )
          }
        >
          <Download />
          Export results
        </button>
        <button className="primary" disabled={busy} onClick={() => execute()}>
          <Play />
          {busy ? "Running…" : "Run batch"}
        </button>
      </div>
      <p>
        Each case calls the judging endpoint. Pairs count as consistent when
        both decisions match their expected outcomes. When configured, each case
        uses OpenRouter credits.
      </p>
      {error && <div role="alert">{error}</div>}
      <div className="stats">
        {metrics.map(([k, v, u]) => (
          <div key={k}>
            {k}
            <b>
              {v}
              {v !== "—" && u}
            </b>
          </div>
        ))}
      </div>
      {rows.length > 0 && (
        <div style={{ height: 175 }}>
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={rows.map((r) => ({
                name: cases[r.index].packet.case_id,
                Evidence: r.evidence,
                Decision: r.correct ? 40 : 0,
              }))}
            >
              <CartesianGrid vertical={false} />
              <XAxis dataKey="name" fontSize={11} />
              <YAxis width={32} domain={[0, 100]} fontSize={11} />
              <Tooltip />
              <Bar
                dataKey="Decision"
                stackId="a"
                fill="#0c6646"
                isAnimationActive={false}
              />
              <Bar
                dataKey="Evidence"
                stackId="a"
                fill="#89c8aa"
                isAnimationActive={false}
              />
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}
      <label className="row my-5">
        <input
          type="checkbox"
          style={{ width: 16 }}
          checked={only}
          onChange={() => failed(!only)}
        />
        Show failed cases only
      </label>
      <div className="overflow-auto">
        <table>
          <thead>
            <tr>
              {[
                "Case / inspect",
                "Expected",
                "Accepted IDs",
                "Actual",
                "Returned IDs",
                "Score",
                "Test",
              ].map((s) => (
                <th key={s}>{s}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {cases.map((f, i) => {
              const r = rows.find((row) => row.index === i),
                a = answer.safeParse(r?.raw).data;
              if (only && (!r || r.total === 100)) return null;
              return (
                <tr key={i}>
                  <td>
                    <details>
                      <summary>{f.packet.case_id}</summary>
                      <pre style={{ width: 320 }}>
                        {JSON.stringify(
                          { response: r?.raw, ...f.packet },
                          null,
                          2,
                        )}
                      </pre>
                    </details>
                  </td>
                  <td>{f.expected}</td>
                  <td>{f.accepted.map((s) => s.join(", ")).join(" or ")}</td>
                  <td>{a?.decision ?? (r ? "Invalid" : "—")}</td>
                  <td>{a?.evidence.join(", ") ?? "—"}</td>
                  <td>{r?.total.toFixed(1) ?? "—"}</td>
                  <td>
                    <button
                      className="btn"
                      disabled={busy}
                      onClick={() => execute(i)}
                    >
                      Run
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
