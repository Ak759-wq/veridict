"use client";
import { useState } from "react";
import { scenarios, change } from "@/lib/evaluation/cases";
import { useCase, run } from "@/components/Shell";
import { Citations, Verdict } from "@/components/Shared";
import type { Report } from "@/lib/engine";
import { GitCompareArrows } from "lucide-react";
export default function Counterfactual() {
  const { session } = useCase();
  const [n, pick] = useState(0),
    [id, select] = useState("D3"),
    [text, edit] = useState(scenarios[0][3]),
    [pair, set] = useState<Report[]>([]),
    [busy, wait] = useState(false),
    [error, fail] = useState("");
  const packet = n < 0 ? session.packet : change(scenarios[n][1]);
  const before = packet.documents.find((d) => d.id === id);
  function clear() {
    set([]);
    fail("");
  }
  async function compare() {
    clear();
    wait(true);
    const documents = before
      ? packet.documents.map((d) => (d.id === id ? { id, text } : d))
      : [...packet.documents, { id, text }];
    try {
      set(await Promise.all([run(packet), run({ ...packet, documents })]));
    } catch (e) {
      fail((e as Error).message);
    } finally {
      wait(false);
    }
  }
  return (
    <fieldset disabled={busy} className="lab">
      <h2>Change one record</h2>
      <p>
        Compare two runs with the same question. Choose a scenario or edit a
        record from your workspace.
      </p>
      <div className="labsbar">
        <select
          className="control"
          aria-label="Scenario"
          value={n}
          onChange={(e) => {
            const v = +e.target.value;
            pick(v);
            clear();
            select(v < 0 ? session.packet.documents[0].id : scenarios[v][2]);
            edit(v < 0 ? session.packet.documents[0].text : scenarios[v][3]);
          }}
        >
          <option value={-1}>Current workspace</option>
          {scenarios.map(([name], i) => (
            <option key={name} value={i}>
              {name}
            </option>
          ))}
        </select>
        <select
          className="control"
          aria-label="Record"
          value={id}
          onChange={(e) => {
            select(e.target.value);
            edit(
              packet.documents.find((d) => d.id === e.target.value)?.text ??
                scenarios[n]?.[3] ??
                "",
            );
            clear();
          }}
        >
          {packet.documents.map((d) => (
            <option key={d.id}>{d.id}</option>
          ))}
          {n >= 0 &&
            !packet.documents.some((d) => d.id === scenarios[n][2]) && (
              <option value={scenarios[n][2]}>Add {scenarios[n][2]}</option>
            )}
        </select>
        <button className="primary" disabled={!text.trim()} onClick={compare}>
          <GitCompareArrows />
          {busy ? "Running…" : "Compare decisions"}
        </button>
      </div>
      <strong>{packet.question}</strong>
      <div className="split">
        {["Original", "Modified"].map((title, i) => (
          <section key={title}>
            <h3>
              {title} · {id}
            </h3>
            <textarea
              rows={4}
              aria-label={title}
              readOnly={!i}
              value={i ? text : (before?.text ?? "Record absent")}
              onChange={(e) => {
                edit(e.target.value);
                clear();
              }}
            />
            {pair[i] && (
              <>
                <Verdict answer={pair[i].answer} />
                <h3>Evidence</h3>
                <Citations ids={pair[i].answer.evidence} />
                <details className="mt-5">
                  <summary>Inspect packet</summary>
                  <pre>
                    {pair[i].records.map((d) => d.id + " " + d.text).join("\n")}
                  </pre>
                </details>
              </>
            )}
          </section>
        ))}
      </div>
      {pair.length > 0 && (
        <p>
          {pair[0].answer.decision === pair[1].answer.decision
            ? "Decision unchanged."
            : "Decision changed."}{" "}
          Added citations{" "}
          {pair[1].answer.evidence
            .filter((v) => !pair[0].answer.evidence.includes(v))
            .join(", ") || "none"}
          . Removed citations{" "}
          {pair[0].answer.evidence
            .filter((v) => !pair[1].answer.evidence.includes(v))
            .join(", ") || "none"}
          .
        </p>
      )}
      {error && <div role="alert">{error}</div>}
    </fieldset>
  );
}
