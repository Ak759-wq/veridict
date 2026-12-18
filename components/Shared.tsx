"use client";
import {
  Copy,
  Check,
  FileText,
  ShieldCheck,
  ShieldX,
  ShieldQuestion,
} from "lucide-react";
import { useState } from "react";
import type { Answer } from "@/lib/schemas";
export function CopyButton({
  text,
  label = "Copy JSON",
}: {
  text: string;
  label?: string;
}) {
  const [msg, set] = useState("");
  return (
    <button
      className="btn"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(text);
          set("Copied");
        } catch {
          set("Copy blocked");
        }
        setTimeout(() => set(""), 2000);
      }}
    >
      {msg === "Copied" ? <Check /> : <Copy />}
      {msg || label}
    </button>
  );
}
export function Verdict({ answer }: { answer: Answer }) {
  const [title, Icon] = {
    eligible: ["Eligible", ShieldCheck],
    ineligible: ["Ineligible", ShieldX],
    insufficient_info: ["Insufficient info", ShieldQuestion],
  }[answer.decision] as [string, typeof ShieldCheck];
  return (
    <div className={"verdict " + answer.decision}>
      <Icon />
      {title}
    </div>
  );
}
export function Citations({
  ids,
  select,
}: {
  ids: string[];
  select?: (id: string) => void;
}) {
  return (
    <div className="row flex-wrap">
      {ids.map((i) =>
        select ? (
          <button key={i} onClick={() => select(i)} className="chip">
            <FileText />
            {i}
          </button>
        ) : (
          <code className="chip" key={i}>
            {i}
          </code>
        ),
      )}
    </div>
  );
}
