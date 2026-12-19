"use client";
import Link from "next/link";
import { useRef, useState, useEffect } from "react";
import { motion, useReducedMotion } from "motion/react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import {
  ArrowUpRight,
  FileStack,
  ShieldCheck,
  GitFork,
  ScanSearch,
  CheckCheck,
  Play,
  ArrowRight,
  FileText,
  X,
  Pause,
} from "lucide-react";
import { run } from "@/components/Shell";
import { Verdict, Citations } from "@/components/Shared";
import { sample } from "@/lib/demo";
import type { Report } from "@/lib/engine";
import { change } from "@/lib/evaluation/cases";
const steps = [
  ["Read records", FileStack],
  ["Resolve authority", ShieldCheck],
  ["Check requirements", GitFork],
  ["Select evidence", ScanSearch],
  ["Return verdict", CheckCheck],
] as const;
const scenes = [
  [
    "Classify the packet.",
    "Asha’s file contains 30 records. Separate the placement policy and academic records from messages and unrelated notices.",
  ],
  [
    "Resolve competing policies.",
    "The draft asks for 7.5. The final policy lowers the cutoff to 7.0. Asha’s verified CGPA of 7.2 clears that threshold.",
  ],
  [
    "Keep the smallest proof.",
    "Three records are enough to establish eligibility. The final policy defines the rules, and two official records confirm Asha meets them.",
  ],
];
function Scene({ index }: { index: number }) {
  return (
    <motion.div
      key={index}
      className="scene"
      initial={{ opacity: 0.4, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
    >
      <div className="row between">
        <span>Sample · Asha / Nexa</span>
        <code>0{index + 1} / 03</code>
      </div>
      {index === 0 ? (
        <div className="sorting">
          <div className="paperfan">
            {["Final policy", "Transcript", "Backlogs"].map((name, i) => (
              <motion.div
                key={name}
                initial={{ y: 28, opacity: 0, rotate: 0 }}
                animate={{
                  y: i === 1 ? -12 : 7,
                  opacity: 1,
                  rotate: (i - 1) * 13,
                }}
                transition={{ delay: 0.16 * i, duration: 0.55 }}
              >
                <code>D{2 * i + 1}</code>
                <FileText />
                <b>{name}</b>
                <i />
                <i />
                <i />
              </motion.div>
            ))}
          </div>
          <div className="recordstrip" aria-hidden="true">
            {sample.documents.map(({ id }, i) => (
              <motion.i
                key={id}
                className={["D1", "D3", "D5"].includes(id) ? "chosen" : ""}
                initial={{ scaleY: 0 }}
                animate={{ scaleY: 1 }}
                transition={{ delay: i * 0.021 }}
              />
            ))}
          </div>
          <div className="row between">
            <span>30 records</span>
            <span>3 selected</span>
          </div>
        </div>
      ) : index === 1 ? (
        <div className="compare">
          <s>
            D2 · Draft policy <b>CGPA ≥ 7.5</b>
          </s>
          <div className="lit">
            D1 · Final policy<b>CGPA ≥ 7.0</b>
          </div>
          <div>
            D3 · Transcript<b>CGPA 7.2</b>
          </div>
        </div>
      ) : (
        <div className="compare">
          {[
            "D1 · Final policy",
            "D3 · CGPA of 7.2",
            "D5 · No active backlogs",
          ].map((t, i) => (
            <motion.div
              key={t}
              initial={{ x: 12, opacity: 0 }}
              animate={{ x: 0, opacity: 1 }}
              transition={{ delay: i * 0.18 }}
            >
              <FileText />
              {t}
            </motion.div>
          ))}
          <strong>
            <ShieldCheck />
            Eligible
          </strong>
        </div>
      )}
    </motion.div>
  );
}
function Counter() {
  const [grade, choose] = useState("7.2"),
    [r, set] = useState<Report>(),
    [error, fail] = useState(""),
    [busy, wait] = useState(false);
  async function test() {
    wait(true);
    fail("");
    try {
      set(await run(change({ D3: "Asha's official CGPA is " + grade + "." })));
    } catch (e) {
      fail((e as Error).message);
    } finally {
      wait(false);
    }
  }
  return (
    <section className="experiment wrap">
      <div>
        <span className="eyeline">Counterfactual lab</span>
        <h2>
          Change <em>one fact.</em>
        </h2>
        <p>
          Would Asha still qualify with a lower grade? Keep the policy and
          backlog record fixed and run the same decision engine.
        </p>
      </div>
      <div className="experimentpanel">
        <label>
          <span className="row between">
            Verified CGPA <output>{grade}</output>
          </span>
          <input
            aria-label="CGPA"
            type="range"
            step=".1"
            min="6"
            max="8"
            value={grade}
            onChange={(e) => {
              choose(Number(e.target.value).toFixed(1));
              fail("");
              set(undefined);
            }}
            disabled={busy}
          />
        </label>
        <div className="row between">
          <span>6.0</span>
          <span>Cutoff 7.0</span>
          <span>8.0</span>
        </div>
        <button className="primary" onClick={test} disabled={busy}>
          {busy ? "Evaluating…" : "Test this grade"}
          <ArrowRight />
        </button>
        {r && (
          <motion.div
            className="row between flex-wrap mt-5"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
          >
            <Verdict answer={r.answer} />
            <Citations ids={r.answer.evidence} />
          </motion.div>
        )}
        {error && <p role="alert">{error}</p>}
      </div>
    </section>
  );
}
function Demo({ close }: { close: () => void }) {
  const [index, set] = useState(0),
    reduce = useReducedMotion(),
    [playing, toggle] = useState(!reduce);
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    ref.current?.showModal();
  }, []);
  useEffect(() => {
    if (!playing) return;
    const t = setTimeout(() => {
      if (index === 2) toggle(false);
      else set(index + 1);
    }, 4200);
    return () => clearTimeout(t);
  }, [playing, index]);
  return (
    <dialog
      ref={ref}
      onClose={close}
      className="movie"
      aria-label="Watch the evidence walkthrough"
    >
      <div className="row between mb-5">
        <h2>How VERIDICT works</h2>
        <button
          className="icon"
          aria-label="Close demo"
          onClick={() => ref.current?.close()}
        >
          <X />
        </button>
      </div>
      <Scene index={index} />
      <h3>{scenes[index][0]}</h3>
      <p>{scenes[index][1]}</p>
      <div className="row mt-5">
        <button
          className="icon"
          aria-label={playing ? "Pause" : "Play"}
          onClick={() => {
            if (!playing && index === 2) set(0);
            toggle(!playing);
          }}
        >
          {playing ? <Pause /> : <Play />}
        </button>
        {scenes.map(([name], i) => (
          <button
            className={"bar " + (i <= index ? "lit" : "")}
            key={name}
            aria-label={name}
            onClick={() => {
              set(i);
              toggle(false);
            }}
          />
        ))}
      </div>
    </dialog>
  );
}
export default function Landing() {
  const [show, toggle] = useState(false),
    [stage, set] = useState(0),
    root = useRef<HTMLDivElement>(null),
    reduce = useReducedMotion();
  useEffect(() => {
    gsap.registerPlugin(ScrollTrigger);
    const ctx = gsap.context(() => {
      if (!matchMedia("(prefers-reduced-motion: reduce)").matches) {
        gsap.fromTo(
          ".reveal",
          { y: 28, opacity: 0 },
          {
            y: 0,
            opacity: 1,
            stagger: 0.095,
            duration: 0.8,
            ease: "power3.out",
          },
        );
        gsap.fromTo(
          ".pipeline li",
          { y: 12, opacity: 0.35 },
          {
            scrollTrigger: { trigger: ".pipeline", start: "top 95%" },
            stagger: 0.12,
            y: 0,
            opacity: 1,
          },
        );
      }
      ScrollTrigger.create({
        trigger: ".journey",
        start: "top top",
        end: "bottom bottom",
        onUpdate: ({ progress }) => set(Math.min(2, Math.floor(progress * 3))),
      });
    }, root);
    return () => ctx.revert();
  }, []);
  return (
    <div ref={root}>
      <section className="intro">
        <svg
          className="proof-garden"
          viewBox="0 0 830 467"
          role="img"
          aria-label="Two glass records send evidence to a verified shield among wildflowers."
        >
          {["M309 302 Q327 276 347 294", "M523 302 Q505 276 483 294"].map(
            (d) => (
              <g key={d}>
                <path
                  d={d}
                  stroke="#ddffad"
                  strokeWidth=".85"
                  strokeDasharray="2 2"
                  fill="none"
                />
                {!reduce && (
                  <circle className="traveler" r="2.1" fill="#ffffdf">
                    <animateMotion
                      dur="1.65s"
                      path={d}
                      repeatCount="indefinite"
                    />
                  </circle>
                )}
              </g>
            ),
          )}
          {!reduce && (
            <ellipse cx="415" cy="405" rx="43" ry="5" fill="#ddff8e">
              <animate
                attributeName="opacity"
                values="0.5;0;0;0.5"
                keyTimes="0;0.45;0.8;1"
                dur="1.65s"
                repeatCount="indefinite"
              />
            </ellipse>
          )}
        </svg>
        <div className="wrap front">
          <div className="pitch">
            <div className="eyeline reveal">
              <i />
              Decision intelligence
            </div>
            <h1>
              <span className="reveal">The evidence</span>{" "}
              <em className="reveal">speaks for itself.</em>
            </h1>
            <p className="reveal">
              Check placement eligibility and trace every decision to its
              source.
            </p>
            <div className="actions reveal">
              <Link
                className="launch"
                href="/workspace"
                onPointerMove={(e) => {
                  if (reduce || e.pointerType !== "mouse") return;
                  const b = e.currentTarget.getBoundingClientRect();
                  gsap.to(e.currentTarget, {
                    x: (e.clientX - b.left - b.width / 2) * 0.065,
                    y: (e.clientY - b.top - b.height / 2) * 0.14,
                    duration: 0.25,
                  });
                }}
                onPointerLeave={(e) => gsap.to(e.currentTarget, { x: 0, y: 0 })}
              >
                Launch Workspace <ArrowUpRight />
              </Link>
              <motion.button whileHover={{ x: 2 }} onClick={() => toggle(true)}>
                <span>
                  <Play fill="currentColor" />
                </span>
                Watch Demo
              </motion.button>
            </div>
          </div>
        </div>
      </section>
      <div className="beyond">
        <section id="pipeline" className="pipeline">
          <div className="wrap">
            <span className="eyeline">How it works</span>
            <h2>
              From records to <em>a verdict.</em>
            </h2>
            <ol>
              {steps.map(([name, Icon]) => (
                <li key={name}>
                  <span>
                    <Icon />
                  </span>
                  {name}
                </li>
              ))}
            </ol>
          </div>
        </section>
        <section className="journey" id="demo">
          <div className="story wrap">
            <div>
              <span className="eyeline">
                <i />
                Asha’s placement review
              </span>
              <h2>
                30 records. <em>Three that matter.</em>
              </h2>
              {scenes.map(([title, desc], i) => (
                <article key={title} className={stage === i ? "current" : ""}>
                  <h3>
                    <button
                      aria-expanded={stage === i}
                      onClick={() => {
                        const track = document.getElementById("demo")!;
                        const offset = track.offsetHeight - window.innerHeight;
                        window.scrollBy({
                          top:
                            track.getBoundingClientRect().top +
                            (offset * (i + 0.5)) / 3,
                          behavior: reduce ? "instant" : "smooth",
                        });
                      }}
                    >
                      <code>0{i + 1}</code>
                      {title}
                      <ArrowRight />
                    </button>
                    <span>
                      0{i + 1} / {title}
                    </span>
                  </h3>
                  <p>{desc}</p>
                  <div className="compactscene">
                    <Scene index={i} />
                  </div>
                </article>
              ))}
            </div>
            <div className="stick">
              <Scene index={stage} />
            </div>
          </div>
        </section>
        <Counter />
        <footer>
          <h2>
            What does your <em>evidence say?</em>
          </h2>
          <div className="row">
            <Link href="/workspace" className="launch">
              Launch Workspace
              <ArrowUpRight />
            </Link>
            <Link href="/docs">API Docs ↗</Link>
          </div>
        </footer>
      </div>
      {show && <Demo close={() => toggle(false)} />}
    </div>
  );
}
