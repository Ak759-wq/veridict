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
export default function Graph({
  inline = false,
  onSelect,
}: {
  inline?: boolean;
  onSelect?: (id: string) => void;
}) {
  const { session, update } = useCase(),
    { report: r } = session;
  const [selected, set] = useState("");
  if (!r)
    return (
      <div className="lab">
        <Link href="/workspace">
          Run a workspace analysis to view evidence.
        </Link>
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
        background: on ? "#202a19" : "#1b1d1b",
        border: on ? "1px solid #91bd5c" : "1px solid #4c534a",
        color: "#f1f5ec",
        overflowWrap: "anywhere",
      },
    });
  }
  function edge(source: string, target: string, label: string, on: boolean) {
    const color = on ? "#acd973" : "#8d9791";
    edges.push({
      source,
      target,
      id: String(edges.length),
      label,
      labelStyle: { fill: "#d8dfd4" },
      labelBgStyle: { fill: "#121412" },
      animated: on,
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
    <div className={inline ? "graph inlinegraph" : "graph"}>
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
          <Controls position="bottom-center" showInteractive={false} />
        </ReactFlow>
      </article>
      <aside>
        {!inline && <h2>Inspect evidence</h2>}
        {!inline && (
          <p>
            Lime lines highlight the selected proof. Select any node to inspect
            it.
          </p>
        )}
        <h3>{String(active.data.label)}</h3>
        <p>{String(active.data.detail)}</p>
        {active.id.startsWith("d") && (
          <Link
            href="/workspace"
            className="graphlink"
            onClick={(e) => {
              if (onSelect) {
                e.preventDefault();
                onSelect(active.id.slice(1));
              } else update({ ...session, id: active.id.slice(1) });
            }}
          >
            {inline ? "Open document" : "Inspect in workspace"}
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
