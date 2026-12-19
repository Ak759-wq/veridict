"use client";
import { motion, AnimatePresence } from "motion/react";
import dynamic from "next/dynamic";
import { useState, useRef, useEffect } from "react";
import Link from "next/link";
import {
  GitBranch,
  ScanText,
  FileSearch,
  Link2,
  Search,
  SlidersHorizontal,
  FileText,
  Upload,
  Files,
  Plus,
  Play,
  Trash2,
  Pencil,
  Clock3,
  CircleCheck,
  CircleX,
  CircleHelp,
  ArrowUpRight,
  LoaderCircle,
  Database,
  ChevronDown,
  BookmarkCheck,
  Download,
  Check,
  FolderOpen,
  Network,
  PanelLeftClose,
  PanelLeftOpen,
  ChevronRight,
  ListChecks,
} from "lucide-react";
import { packet as schema, Packet } from "@/lib/schemas";
import { useCase, run, save } from "./Shell";
import { Verdict, Citations, CopyButton } from "./Shared";
import { demo } from "@/lib/demo";
import { change } from "@/lib/evaluation/cases";
const Graph = dynamic(() => import("./Graph"), { ssr: false });
export default function Workspace() {
  const { session, update, reset } = useCase(),
    { packet, report, id } = session;
  const { documents, question, case_id } = packet;
  const [query, search] = useState(""),
    [filter, apply] = useState("All records"),
    [error, fail] = useState(""),
    [busy, setBusy] = useState(false),
    [edit, editing] = useState(false),
    [raw, input] = useState("");
  const [graph, view] = useState(false),
    [collapsed, collapse] = useState(false),
    [detail, expand] = useState(true),
    [provider, configure] = useState<boolean>();
  useEffect(() => {
    fetch("/api/analyze", { cache: "no-store" })
      .then((r) => r.json())
      .then((data) => configure(data.configured))
      .catch(() => configure(undefined));
  }, []);
  const modal = useRef<HTMLDialogElement>(null),
    viewer = useRef<HTMLDivElement>(null),
    result = useRef<HTMLElement>(null);
  const selected = documents.find((d) => d.id === id)!,
    meta = report?.records.find((d) => d.id === id);
  const evidence = report?.answer.evidence ?? [];
  function select(next: string, scroll = false) {
    update({ ...session, id: next });
    editing(false);
    view(false);
    expand(true);
    if (scroll || window.innerWidth < 880)
      setTimeout(
        () => viewer.current?.scrollIntoView({ block: "nearest" }),
        50,
      );
  }
  function modify(diff: Partial<Packet>, next = id) {
    update({ packet: { ...packet, ...diff }, id: next });
    fail("");
    apply("All records");
  }
  function load(p?: Packet) {
    search("");
    apply("All records");
    fail("");
    editing(false);
    view(false);
    expand(true);
    if (!p) reset();
    else modify(p, p.documents[0].id);
  }
  async function analyze() {
    fail("");
    setBusy(true);
    update({ packet, id });
    try {
      const report = await run(packet);
      update({ ...session, report });
      if (window.innerWidth < 880)
        setTimeout(() => result.current?.scrollIntoView(), 50);
    } catch (e) {
      result.current?.scrollIntoView({ block: "nearest" });
      fail((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  const list = documents.filter((d) => {
    const r = report?.records.find((row) => row.id === d.id);
    return (
      (d.id + " " + d.text + " " + (r?.kind ?? ""))
        .toLowerCase()
        .includes(query.toLowerCase()) &&
      (filter === "All records" ||
        (filter === "Evidence"
          ? evidence.includes(d.id)
          : filter === "Superseded"
            ? r?.reason.startsWith("Superseded")
            : r?.kind === filter))
    );
  });
  const answer = report?.answer;
  return (
    <div
      className={"workspace " + (collapsed ? "collapsed" : "")}
      aria-busy={busy}
    >
      <fieldset disabled={busy} className="toolbar row">
        <button
          className="icon collapseBtn"
          aria-label={collapsed ? "Show documents" : "Hide documents"}
          onClick={() => collapse(!collapsed)}
        >
          {collapsed ? <PanelLeftOpen /> : <PanelLeftClose />}
        </button>
        <label className="row caseID">
          <FolderOpen />
          <input
            aria-label="Case ID"
            value={case_id}
            onChange={(e) => modify({ case_id: e.target.value })}
          />
        </label>
        <div className="row controls">
          {" "}
          <button
            className="btn"
            onClick={() => {
              input("");
              fail("");
              modal.current?.showModal();
            }}
          >
            <Upload />
            Import JSON
          </button>
          <label className="btn pick">
            <Database />
            Load sample
            <ChevronDown />
            <select
              aria-label="Load sample"
              value=""
              onChange={(e) => {
                const v = e.target.value;
                load(
                  v === "sample"
                    ? undefined
                    : v === "demo"
                      ? demo
                      : {
                          ...change(
                            v === "fail"
                              ? { D5: "Asha has 1 active backlog." }
                              : { D5: "" },
                          ),
                          case_id: v === "fail" ? "case_002" : "case_003",
                        },
                );
              }}
            >
              <option value="" disabled>
                Load sample
              </option>
              <option value="sample">30 records · Eligible</option>
              <option value="demo">Brief example · 4 records</option>
              <option value="fail">Active backlog</option>
              <option value="missing">Missing record</option>
            </select>
          </label>
          <button
            className="icon"
            title="Export case"
            aria-label="Export case"
            onClick={() => save(case_id, packet)}
          >
            <Download />
          </button>
        </div>
        <button className="primary" onClick={analyze}>
          {busy ? (
            <LoaderCircle className="animate-spin" />
          ) : (
            <Play fill="currentColor" />
          )}
          {busy ? "Analyzing records…" : "Run analysis"}
        </button>
      </fieldset>
      <fieldset className="packet" disabled={busy}>
        <div className="row between">
          <h2>
            <Files />
            Documents <small>{documents.length}</small>
          </h2>
          <button
            title="Add record"
            aria-label="Add record"
            className="icon"
            disabled={documents.length >= 60}
            onClick={() => {
              let i = 1;
              while (documents.some((d) => d.id === "D" + i)) i++;
              modify(
                { documents: [...documents, { id: "D" + i, text: "" }] },
                "D" + i,
              );
              editing(true);
              view(false);
              expand(true);
              search("");
              apply("All records");
              setTimeout(
                () => viewer.current?.scrollIntoView({ block: "nearest" }),
                50,
              );
            }}
          >
            <Plus />
          </button>
        </div>
        <div className="row search">
          <label>
            <Search />
            <input
              type="search"
              aria-label="Search documents"
              placeholder="Search documents..."
              value={query}
              onChange={(e) => search(e.target.value)}
            />
          </label>
          <label
            className={"btn pick " + (filter !== "All records" ? "on" : "")}
            title={filter}
          >
            <SlidersHorizontal />
            <select
              aria-label="Filter by classification"
              value={filter}
              onChange={(e) => apply(e.target.value)}
            >
              {[
                "All records",
                "Evidence",
                "Superseded",
                ...new Set(report?.records.map((d) => d.kind)),
              ].map((s) => (
                <option key={s}>{s}</option>
              ))}
            </select>
          </label>
        </div>
        <div className="row filters">
          {["All records", "Evidence", "Superseded"].map((t) => (
            <button
              key={t}
              aria-pressed={filter === t}
              onClick={() => apply(t)}
            >
              {t === "All records" ? "All" : t}
            </button>
          ))}
        </div>
        <div className="doclist">
          {!list.length && (
            <p>No matches. Clear search or change the filter.</p>
          )}
          {list.map((d) => {
            const m = report?.records.find((r) => r.id === d.id);
            return (
              <button
                key={d.id}
                className={"doc " + (id === d.id ? "active" : "")}
                onClick={() => select(d.id)}
              >
                <span className="row">
                  <FileText />
                  <code>{d.id}</code>
                  <span className={"tag " + (m?.kind ?? "").split(" ")[0]}>
                    {m?.kind ?? "Unclassified"}
                  </span>
                  {evidence.includes(d.id) && (
                    <BookmarkCheck
                      className="ml-auto"
                      aria-label="Selected evidence"
                    />
                  )}
                </span>
                <span className="snippet">{d.text || "Empty record"}</span>
                {m?.reason.startsWith("Superseded") && (
                  <span className="muted">{m.reason}</span>
                )}
              </button>
            );
          })}
        </div>
      </fieldset>
      <fieldset className="case" disabled={busy}>
        <label className="question">
          <span className="question-caption">
            <ScanText /> Placement question
          </span>
          <textarea
            rows={2}
            value={question}
            onChange={(e) => modify({ question: e.target.value })}
          />
        </label>
        <div className="viewer" ref={viewer}>
          <div className="row between switch">
            <div className="row">
              <button aria-pressed={!graph} onClick={() => view(false)}>
                <FileText />
                Document
              </button>
              <button aria-pressed={graph} onClick={() => view(true)}>
                <Network />
                Evidence graph
              </button>
            </div>
            <div className="row">
              <button
                className="textbtn"
                hidden={graph}
                onClick={() => {
                  editing(!edit);
                  expand(true);
                }}
              >
                {edit ? (
                  <>
                    <Check />
                    Done
                  </>
                ) : (
                  <>
                    <Pencil />
                    Edit
                  </>
                )}
              </button>
              {edit && !graph && documents.length > 1 && (
                <button
                  className="icon"
                  aria-label="Remove record"
                  onClick={() => {
                    const docs = documents.filter((d) => d.id !== id);
                    modify({ documents: docs }, docs[0].id);
                    editing(false);
                    view(false);
                    expand(true);
                  }}
                >
                  <Trash2 />
                </button>
              )}
            </div>
          </div>
          <AnimatePresence mode="wait" initial={false}>
            {graph ? (
              <motion.div
                className="graphframe"
                key="graph"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.13 }}
              >
                <Graph inline onSelect={(i) => select(i, true)} />
              </motion.div>
            ) : (
              <motion.div
                className="sourcefile"
                key={id}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.15 }}
              >
                <div className="paper">
                  <div className="row">
                    <FileText />
                    <code>{id}</code>
                    <span className={"tag " + meta?.kind.split(" ")[0]}>
                      {meta?.kind ?? "Unclassified"}
                    </span>
                    <button
                      className="ml-auto icon"
                      aria-label="Expand document"
                      aria-expanded={detail}
                      onClick={() => expand(!detail)}
                    >
                      {detail ? <ChevronDown /> : <ChevronRight />}
                    </button>
                  </div>
                  <motion.div
                    initial={false}
                    animate={{
                      height: detail ? "auto" : 0,
                      opacity: detail ? 1 : 0,
                    }}
                    className="overflow-hidden"
                    inert={!detail}
                  >
                    {edit ? (
                      <textarea
                        aria-label="Document text"
                        rows={4}
                        autoFocus
                        value={selected.text}
                        onChange={(e) =>
                          modify({
                            documents: documents.map((d) =>
                              d.id === id ? { ...d, text: e.target.value } : d,
                            ),
                          })
                        }
                      />
                    ) : (
                      <p>{selected.text}</p>
                    )}
                    {meta && (
                      <div className="row muted">
                        {evidence.includes(id) && <BookmarkCheck />}
                        {meta.reason}
                      </div>
                    )}
                  </motion.div>
                </div>
                {meta && report && (
                  <section className="provenance">
                    <h3>
                      <FileSearch /> Source details
                    </h3>
                    <dl>
                      <dt>Classification</dt>
                      <dd>{meta.kind}</dd>
                      <dt>Applies to</dt>
                      <dd>
                        {meta.drive ??
                          meta.student ??
                          (meta.rule ? report.drive : "—")}
                      </dd>
                      {meta.facts.map((f, i) => (
                        <div className="contents" key={i}>
                          <dt>{f.field}</dt>
                          <dd>{String(f.value)}</dd>
                        </div>
                      ))}
                      {report.supersedes
                        .filter((edge) => edge.from === id)
                        .map((e) => (
                          <div className="contents" key={e.to + e.field}>
                            <dt>Supersedes</dt>
                            <dd>
                              <button
                                className="ref"
                                onClick={() => select(e.to)}
                              >
                                {e.to}
                              </button>
                            </dd>
                          </div>
                        ))}
                    </dl>
                    {report.checks.some(
                      (c) => c.policy.includes(id) || c.ids.includes(id),
                    ) && (
                      <>
                        <h3>
                          <Link2 /> Linked requirements
                        </h3>
                        {report.checks
                          .filter(
                            (c) => c.policy.includes(id) || c.ids.includes(id),
                          )
                          .map((c, i) => (
                            <div key={i} className="row linked">
                              <GitBranch />
                              {c.label}
                              <div className="ml-auto row">
                                {[...new Set([...c.ids, ...c.policy])]
                                  .filter((d) => d !== id)
                                  .map((d) => (
                                    <button
                                      key={d}
                                      className="ref"
                                      onClick={() => select(d)}
                                    >
                                      {d}
                                    </button>
                                  ))}
                              </div>
                            </div>
                          ))}
                      </>
                    )}
                  </section>
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </fieldset>
      <section className="results" ref={result} aria-live="polite">
        <div className="row between">
          <h2>
            <ListChecks />
            Final verdict
          </h2>
          {report?.source === "Sample · offline" ? (
            <small>Sample</small>
          ) : (
            report && (
              <span className="row muted">
                <Clock3 />
                {report.ms >= 1000
                  ? (report.ms / 1000).toFixed(2) + " s"
                  : report.ms + " ms"}
              </span>
            )
          )}
        </div>
        {error && <p role="alert">{error}</p>}
        {busy ? (
          <p>Checking {documents.length} records…</p>
        ) : report && answer ? (
          <>
            <motion.div
              initial={{ opacity: 0, y: 7 }}
              animate={{ opacity: 1, y: 0 }}
              key={answer.decision}
              className={"summary " + answer.decision}
            >
              <Verdict answer={answer} />
              <p>
                {answer.decision === "eligible"
                  ? report.student +
                    " meets the requirements for the " +
                    report.drive +
                    " placement drive."
                  : answer.decision === "ineligible"
                    ? "Verified records rule out every qualifying path."
                    : "The available records cannot establish eligibility. Check missing or conflicting evidence."}
              </p>
            </motion.div>
            <h3>
              Requirements{" "}
              <span className="passcount">
                {report.checks.filter((c) => c.state === "PASS").length} of{" "}
                {report.checks.length} passed
              </span>
            </h3>
            {report.checks.map((c, i) => {
              const Icon =
                c.state === "PASS"
                  ? CircleCheck
                  : c.state === "FAIL"
                    ? CircleX
                    : CircleHelp;
              return (
                <div key={i} className="check">
                  <span className="sr-only">{c.state}</span>
                  <Icon className={c.state} />
                  <div>
                    {c.label}
                    <span>
                      {c.state === "PASS" || c.state === "FAIL"
                        ? "Recorded · "
                        : ""}
                      {c.state === "CONFLICT" ? "Conflict · " : ""}
                      {c.actual}
                    </span>
                  </div>
                  <div className="ml-auto flex flex-wrap gap-1">
                    {c.ids
                      .filter(
                        (i) => evidence.includes(i) || c.state === "CONFLICT",
                      )
                      .map((i) => (
                        <button
                          className="ref"
                          key={i}
                          onClick={() => select(i, true)}
                        >
                          {i}
                        </button>
                      ))}
                  </div>
                </div>
              );
            })}
            <h3>
              Minimal evidence <small>{evidence.length}</small>
            </h3>
            <Citations ids={evidence} select={(i) => select(i, true)} />
            <Link className="graphlink" href="/evidence">
              View evidence graph <ArrowUpRight />
            </Link>
            <div className="row between exportrow">
              <span className="muted">{report.source}</span>
              <CopyButton text={JSON.stringify(answer, null, 2)} />
            </div>
          </>
        ) : error ? null : (
          <p>
            Run analysis to check the current packet. Changes clear the previous
            decision.
          </p>
        )}
        <div className="runtime">
          <i className={provider ? "ready" : ""} />
          {provider === undefined
            ? "Provider status unavailable"
            : provider
              ? "OpenRouter configured"
              : "Offline · OpenRouter key required"}
        </div>
      </section>
      <dialog ref={modal}>
        <h2>Import case JSON</h2>
        <input
          aria-label="Choose packet"
          type="file"
          accept=".json"
          onChange={async (e) =>
            input((await e.target.files?.[0]?.text()) || "")
          }
        />
        <textarea
          aria-label="Packet JSON"
          rows={10}
          placeholder="Paste a case packet"
          value={raw}
          onChange={(e) => input(e.target.value)}
        />
        {error && <p role="alert">{error}</p>}
        <div className="row mt-4">
          <button
            className="btn"
            onClick={() => {
              fail("");
              modal.current?.close();
            }}
          >
            Cancel
          </button>
          <button
            className="primary"
            onClick={() => {
              try {
                load(schema.parse(JSON.parse(raw)));
                modal.current?.close();
              } catch {
                fail(
                  "Check case_id, question and unique document IDs and text.",
                );
              }
            }}
          >
            Import case
          </button>
        </div>
      </dialog>
    </div>
  );
}
