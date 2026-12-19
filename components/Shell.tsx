"use client";
import { createContext, useContext, useState } from "react";
import { motion, MotionConfig } from "motion/react";
import { usePathname } from "next/navigation";
import Image from "next/image";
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
    home = path === "/",
    work = path === "/workspace";
  return (
    <Store.Provider value={{ session, update, reset: () => update(base) }}>
      <MotionConfig reducedMotion="user">
        <div className={home ? "site" : work ? "desk" : "tools"}>
          <header
            onKeyDown={(e) => {
              if (e.key === "Escape" && open) {
                toggle(false);
                e.currentTarget
                  .querySelector<HTMLButtonElement>(".menu")
                  ?.focus();
              }
            }}
            onBlur={(e) => {
              if (!e.currentTarget.contains(e.relatedTarget)) toggle(false);
            }}
          >
            <div className="top">
              <Link href="/" className="logo" onClick={() => toggle(false)}>
                <Image
                  src="/icon.svg"
                  alt=""
                  width={40}
                  height={40}
                  unoptimized
                  priority
                />
                Veridict
              </Link>
              <button
                className="menu"
                aria-label="Toggle navigation"
                aria-controls="main-navigation"
                aria-expanded={open}
                onClick={() => toggle(!open)}
              >
                {open ? <X /> : <Menu />}
              </button>
              <nav
                id="main-navigation"
                aria-label="Main"
                className={open ? "opened" : ""}
                onClick={() => toggle(false)}
              >
                {home ? (
                  <>
                    <a href="#pipeline">How it works</a>
                    <a href="#demo">Interactive demo</a>
                    <Link href="/evaluation">Evaluation Lab</Link>
                    <Link href="/docs">
                      API Docs
                      <ArrowUpRight />
                    </Link>
                  </>
                ) : (
                  nav.map(([url, title, Icon]) => (
                    <Link
                      key={url}
                      href={url}
                      aria-current={path === url ? "page" : undefined}
                    >
                      <Icon />
                      {title}
                    </Link>
                  ))
                )}
              </nav>
              {home && (
                <Link
                  href="/workspace"
                  className="navcta"
                  onClick={() => toggle(false)}
                >
                  Open Workspace
                  <ArrowUpRight />
                </Link>
              )}
            </div>
          </header>
          <motion.main
            key={path}
            initial={{ opacity: 0.72, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3 }}
          >
            {!home && !work && <h1>{nav.find((n) => n[0] === path)?.[1]}</h1>}
            <div className="frame">{children}</div>
          </motion.main>
        </div>
      </MotionConfig>
    </Store.Provider>
  );
}
