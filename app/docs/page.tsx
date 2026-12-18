"use client";
import { useState, useSyncExternalStore } from "react";
import { demo } from "@/lib/demo";
import { CopyButton } from "@/components/Shared";
const subscribe = () => () => {};
const body = JSON.stringify(demo, null, 2);
export default function Docs() {
  const [raw, set] = useState(body),
    [out, show] = useState(""),
    [busy, wait] = useState(false);
  const url =
    useSyncExternalStore(
      subscribe,
      () => location.origin,
      () => "",
    ) + "/api/context-war";
  const curl =
    'curl -X POST "' +
    url +
    '" -H "Content-Type: application/json" --data-binary @- <<\'JSON\'\n' +
    body +
    "\nJSON";
  const js =
    'const response = await fetch("' +
    url +
    '", {\n  method: "POST",\n  headers: {"Content-Type":"application/json"},\n  body: JSON.stringify(' +
    body +
    ")\n});\nconsole.log(await response.json());";
  async function send() {
    wait(true);
    try {
      const res = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: raw,
      });
      show(
        "HTTP " + res.status + "\n" + JSON.stringify(await res.json(), null, 2),
      );
    } catch {
      show("Request failed.");
    } finally {
      wait(false);
    }
  }
  return (
    <div className="lab">
      <h2>Judging endpoint</h2>
      <pre>POST {url}</pre>
      <div className="split">
        <section>
          <h3>Request</h3>
          <p>
            Send JSON with a nonempty <code>case_id</code> (up to 100
            characters), <code>question</code> (1,200) and{" "}
            <code>documents</code> (1–60 records, usually 30). Each record
            requires a unique string <code>id</code> (100) and nonempty{" "}
            <code>text</code> (4,000). Total limit 128 KB. No authentication
            required.
          </p>
          <h3>Response</h3>
          <p>
            The decision is eligible, ineligible or insufficient_info. Evidence
            contains one to five distinct input IDs.
          </p>
          <pre>
            {JSON.stringify(
              { decision: "eligible", evidence: ["D1", "D3", "D5"] },
              null,
              2,
            )}
          </pre>
          <h3>Errors</h3>
          <p>
            400 invalid input · 413 packet too large · 415 wrong content type ·
            422 insufficient proof within limits · 429 rate limit · 502 provider
            or extraction error · 503 missing configuration · 504 model timeout.
            Errors return an error string in JSON.
          </p>
          <p>
            Use POST /api/analyze with the same input for full diagnostics.
            Configured servers send every submitted packet to OpenRouter.
            Without a key, only the offline grammar works. Submit fictional data
            only.
          </p>
        </section>
        <section>
          <h3>Try a request</h3>
          <textarea
            className="mono"
            aria-label="Request body"
            rows={15}
            value={raw}
            onChange={(e) => {
              set(e.target.value);
              show("");
            }}
            disabled={busy}
          />
          <div className="row flex-wrap">
            <button className="primary" onClick={send} disabled={busy}>
              {busy ? "Sending…" : "Send request"}
            </button>
            <CopyButton text={raw} />
            <button
              disabled={busy}
              className="btn"
              onClick={() => {
                set(body);
                show("");
              }}
            >
              Reset
            </button>
          </div>
          {out && <pre aria-live="polite">{out}</pre>}
        </section>
      </div>
      <div className="split">
        {[curl, js].map((s, i) => (
          <section key={i}>
            <h3>{i ? "JavaScript" : "cURL"}</h3>
            <pre>{s}</pre>
            <CopyButton label="Copy example" text={s} />
          </section>
        ))}
      </div>
    </div>
  );
}
