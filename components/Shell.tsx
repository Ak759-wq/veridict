"use client";
import { createContext, useContext, useState } from "react";
import { usePathname } from "next/navigation";
import Link from "next/link";
import {
  PanelsTopLeft,
  Network,
  ChartNoAxesColumn,
  GitCompareArrows,
  BookOpen,
  Menu,
  X,
  ArrowUpRight,
} from "lucide-react";
import type { Report } from "@/lib/engine";
import type { Packet } from "@/lib/schemas";
import { sample } from "@/lib/demo";
export async function run(packet: Packet): Promise<Report> {
  const r = await fetch("/api/analyze", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(packet),
  });
  const result = await r.json();
  if (!r.ok) throw new Error(result.error || "Analysis failed");
  return result;
}
export function save(name: string, data: unknown) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(
    new Blob([JSON.stringify(data, null, 2)], { type: "application/json" }),
  );
  a.download = name + ".json";
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}
type Session = { packet: Packet; report?: Report; id: string };
const Store = createContext<{
  session: Session;
  update: (s: Session) => void;
  reset: () => void;
}>(null!);
export const useCase = () => useContext(Store);
const nav = [
  ["/workspace", "Workspace", PanelsTopLeft],
  ["/evidence", "Evidence Explorer", Network],
  ["/evaluation", "Evaluation Lab", ChartNoAxesColumn],
  ["/counterfactual", "Counterfactual Lab", GitCompareArrows],
  ["/docs", "API Docs", BookOpen],
] as const;
export default function Shell({
  initial,
  children,
}: {
  initial: Report;
  children: React.ReactNode;
}) {
  const base = { packet: sample, report: initial, id: "D1" };
  const [session, update] = useState<Session>(base),
    [open, toggle] = useState(false);
  const path = usePathname(),
    home = ["/", "/workspace"].includes(path);
  return (
    <Store.Provider value={{ session, update, reset: () => update(base) }}>
      <header>
        <div className="top">
          <Link className="logo" href="/" onClick={() => toggle(false)}>
            <svg width="33" height="30" viewBox="0 0 36 32" aria-hidden>
              <path
                fill="#a4edc6"
                d="M0 5h8l9 15L29 0h7L17 32zM11 5h12l-6 10z"
              />
            </svg>
            VERIDICT
          </Link>
          <nav className={open ? "opened" : ""}>
            {nav.map(([url, title, Icon]) => (
              <Link
                key={url}
                href={url}
                onClick={() => toggle(false)}
                aria-current={
                  (home && url === "/workspace") || path === url
                    ? "page"
                    : undefined
                }
              >
                <Icon />
                {title}
                {url === "/docs" && <ArrowUpRight />}
              </Link>
            ))}
          </nav>
          <button
            className="menu"
            aria-label="Toggle navigation"
            aria-expanded={open}
            onClick={() => toggle(!open)}
          >
            {open ? <X /> : <Menu />}
          </button>
        </div>
      </header>
      <main>
        <div className="hero">
          {home ? (
            <>
              <h1>
                Every decision deserves <em>proof.</em>
              </h1>
              <p>
                Check placement eligibility and trace each decision to its
                source.
              </p>
            </>
          ) : (
            <h1>{nav.find((n) => n[0] === path)?.[1]}</h1>
          )}
        </div>
        <div className="frame">{children}</div>
      </main>
    </Store.Provider>
  );
}
