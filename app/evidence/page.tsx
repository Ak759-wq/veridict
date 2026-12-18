"use client";
import "@xyflow/react/dist/style.css";
import {
  Background,
  Controls,
  ReactFlow,
  Position,
  Node,
  Edge,
  MarkerType,
} from "@xyflow/react";
import { useState } from "react";
import { useCase } from "@/components/Shell";
import Link from "next/link";
export default function Evidence() {
  const { session, update } = useCase(),
    { report: r } = session;
  const [selected, set] = useState("");
  if (!r)
    return (
      <div className="lab">
        <Link href="/">Run a workspace analysis to view evidence.</Link>
      </div>
    );
  const nodes: Node[] = [],
    edges: Edge[] = [];
  const ids = r.answer.evidence;
  const include = new Set([
    ...ids,
    ...r.checks.flatMap((c) => [...c.ids, ...c.policy]),
    ...r.supersedes.flatMap((e) => [e.from, e.to]),
  ]);
  const docs = r.records.filter((d) => include.has(d.id));
  function node(
    id: string,
    label: string,
    x: number,
    y: number,
    on: boolean,
    detail: string,
  ) {
    nodes.push({
      id,
      data: { label, detail },
      position: { x, y },
      sourcePosition: Position.Right,
      targetPosition: Position.Left,
      style: {
        width: 162,
        padding: 16,
        borderRadius: 10,
        fontWeight: 550,
        fontSize: 13,
        background: on ? "#e2f4e9" : "white",
        border: on ? "1px solid #348365" : "1px solid #abb7af",
        color: "#12382c",
        overflowWrap: "anywhere",
      },
    });
  }
  function edge(source: string, target: string, label: string, on: boolean) {
    const color = on ? "#1e8059" : "#8d9791";
    edges.push({
      source,
      target,
      id: String(edges.length),
      label,
      style: {
        stroke: color,
        strokeWidth: on ? 2 : 1,
        strokeDasharray: on ? "" : "5 4",
      },
      markerEnd: { type: MarkerType.ArrowClosed, color },
    });
  }
  docs.forEach((d, i) =>
    node(
      "d" + d.id,
      d.id + " · " + d.kind,
      0,
      i * 122,
      ids.includes(d.id),
      d.text + " — " + d.reason,
    ),
  );
  const mid = (docs.length - 1) * 61;
  r.checks.forEach((c, i) => {
    const relevant = [...c.ids, ...c.policy].some((id) => ids.includes(id));
    node(
      "c" + i,
      c.label + " · " + c.state,
      345,
      mid + (i - (r.checks.length - 1) / 2) * 155,
      relevant,
      "Observed value: " + c.actual + " · " + c.state,
    );
    for (const id of new Set([...c.ids, ...c.policy]))
      edge(
        "d" + id,
        "c" + i,
        c.state === "CONFLICT"
          ? "Contradicts"
          : c.policy.includes(id)
            ? "Requires"
            : c.state === "FAIL"
              ? "Violates"
              : "Satisfies",
        ids.includes(id),
      );
    edge(
      "c" + i,
      "result",
      c.state === "UNKNOWN" ? "Missing" : "Supports",
      relevant,
    );
  });
  r.supersedes.forEach((e) =>
    edge("d" + e.from, "d" + e.to, "Supersedes", false),
  );
  node(
    "result",
    r.answer.decision.replace("_", " "),
    670,
    mid,
    true,
    "Minimal evidence: " + ids.join(", "),
  );
  const active = nodes.find((n) => n.id === selected) ?? nodes[0];
  return (
    <div className="graph">
      <article>
        <ReactFlow
          nodes={nodes}
          edges={edges}
          fitView
          nodesDraggable={false}
          onNodeClick={(_, n) => set(n.id)}
          minZoom={0.05}
        >
          <Background />
          <Controls showInteractive={false} />
        </ReactFlow>
      </article>
      <aside>
        <h2>Inspect evidence</h2>
        <p>
          Green lines highlight the selected proof. Select any node to inspect
          it.
        </p>
        <h3>{String(active.data.label)}</h3>
        <p>{String(active.data.detail)}</p>
        {active.id.startsWith("d") && (
          <Link
            href="/"
            className="graphlink"
            onClick={() => update({ ...session, id: active.id.slice(1) })}
          >
            Inspect in workspace
          </Link>
        )}
        <details>
          <summary>Excluded records ({r.records.length - ids.length})</summary>
          {r.records
            .filter((d) => !ids.includes(d.id))
            .map((d) => (
              <details key={d.id}>
                <summary>
                  {d.id} · {d.kind}
                </summary>
                <p>{d.text}</p>
                {d.reason}
              </details>
            ))}
        </details>
      </aside>
    </div>
  );
}
