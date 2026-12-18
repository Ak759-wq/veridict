"use client";
import { useEffect, useRef } from "react";
import { useReducedMotion } from "motion/react";
import {
  FileText,
  FileCheck2,
  GraduationCap,
  Check,
  ShieldCheck,
} from "lucide-react";

const inputs = [
  ["Final policy", "D1", FileText],
  ["Transcript", "D3", GraduationCap],
  ["Backlogs", "D5", FileCheck2],
] as const;
const paths = [
  "M91 82 C91 157 256 105 275 184",
  "M300 59V173",
  "M509 82 C509 157 344 105 325 184",
  "M266 241 C252 300 155 255 155 326",
  "M334 241 C348 300 445 255 445 326",
  "M155 382 C155 451 277 402 277 468",
  "M445 382 C445 451 323 402 323 468",
];
export function Workflow() {
  const reduce = useReducedMotion();
  return (
    <svg
      className="workflow"
      viewBox="0 0 600 550"
      role="img"
      aria-label="Final policy, transcript and backlog records flow through authority resolution, two passed checks and an eligible verdict"
    >
      <defs>
        <linearGradient id="card" x2="0" y2="1">
          <stop stopColor="#212722" />
          <stop offset="1" stopColor="#101510" />
        </linearGradient>
        <linearGradient id="core" x2="1" y2="1">
          <stop stopColor="#dfff92" />
          <stop offset="1" stopColor="#a0e937" />
        </linearGradient>
        <radialGradient id="haze">
          <stop stopColor="#abff21" stopOpacity=".22" />
          <stop offset="1" stopColor="#a7fb33" stopOpacity="0" />
        </radialGradient>
        <filter id="pulse" x="-500%" y="-500%" width="1100%" height="1100%">
          <feGaussianBlur stdDeviation="4" />
        </filter>
      </defs>
      <circle cx="300" cy="208" r="185" fill="url(#haze)" />
      {[73, 97, 125].map((r) => (
        <circle
          key={r}
          cx="300"
          cy="208"
          r={r}
          stroke="#b5fa61"
          strokeOpacity={r === 73 ? 0.22 : 0.13}
          fill="none"
          strokeDasharray={r === 97 ? "2 6" : ""}
        />
      ))}
      {paths.map((d, i) => (
        <g key={d}>
          <path
            d={d}
            stroke="#7da34d"
            strokeWidth="1.35"
            fill="none"
            opacity=".8"
          />
          {!reduce && (
            <g className="traveler">
              <animateMotion
                path={d}
                dur="5s"
                repeatCount="indefinite"
                keyTimes="0;0.25;1"
                keyPoints="0;1;1"
                calcMode="linear"
                begin={[-5, -4.8, -4.6, -3.35, -3.35, -1.92, -1.92][i] + "s"}
              />
              <circle r="7" fill="#bdff36" filter="url(#pulse)" />
              <circle r="3.3" fill="#deff94" />
            </g>
          )}
        </g>
      ))}
      {inputs.map(([title, id, Icon], i) => (
        <g
          key={id}
          transform={
            "translate(" + (i * 209 + 7) + " " + (i === 1 ? 1 : 24) + ")"
          }
        >
          <rect
            width="168"
            height="58"
            rx="13"
            className="flowbox filebox"
            fill="url(#card)"
          />
          <Icon x="15" y="17" width="23" height="23" stroke="#d4ddcf" />
          <text x="49" y="25">
            {title}
          </text>
          <text x="49" y="44" className="flowid">
            {id}
          </text>
          <circle cx="84" cy="58" r="3" fill="#c2f879" />
        </g>
      ))}
      <circle
        cx="300"
        cy="208"
        r="58"
        fill="#bdfc49"
        fillOpacity=".06"
        stroke="#c8ff5a"
        strokeOpacity=".44"
      />
      <rect
        x="258"
        y="166"
        rx="24"
        width="84"
        height="84"
        fill="url(#core)"
        className="processor"
      />
      <path
        transform="translate(277 190) scale(1.32)"
        d="M0 5h8l9 15L29 0h7L17 32zM11 5h12l-6 10z"
        fill="#10160b"
      />
      <text x="300" y="285" textAnchor="middle" className="authtext">
        Authority resolved
      </text>
      {["CGPA ≥ 7.0", "No active backlogs"].map((label, i) => (
        <g key={label} transform={"translate(" + (i * 290 + 45) + " 326)"}>
          <rect
            width="220"
            height="56"
            rx="13"
            fill="url(#card)"
            className="flowbox reqbox"
          />
          <circle cx="30" cy="28" r="10" stroke="#b9f458" fill="#25381e" />
          <Check
            x="23"
            y="21"
            width="14"
            height="14"
            stroke="#b9f458"
            strokeWidth="2.6"
          />
          <text x="51" y="34">
            {label}
          </text>
        </g>
      ))}
      <g transform="translate(192 466)">
        <rect
          width="216"
          height="72"
          rx="16"
          fill="#18250f"
          stroke="#bffa55"
          strokeWidth="1.4"
          className="finalbox"
        />
        <ShieldCheck x="24" y="18" width="35" height="35" stroke="#c2fc62" />
        <text className="flowid" x="74" y="26">
          FINAL VERDICT
        </text>
        <text x="74" y="53" className="flowverdict">
          Eligible
        </text>
      </g>
    </svg>
  );
}
// A sampled surface of tiny points traces the lower edge of the diagram.
export function Terrain() {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current!,
      ctx = canvas.getContext("2d")!;
    const draw = () => {
      const { width: w, height: h } = canvas.getBoundingClientRect(),
        s = Math.min(devicePixelRatio, 2);
      canvas.width = w * s;
      canvas.height = h * s;
      ctx.scale(s, s);
      for (let j = 0; j < 47; j++) {
        const z = j / 46;
        for (let i = 0; i < w + 60; i += 5) {
          const t = i / w,
            x = i - 50 * z;
          const y =
            h *
            (0.43 +
              z * 0.64 +
              0.19 * Math.sin(t * 9 + z * 4) +
              0.115 * Math.sin(t * 16 + z * 4.7) -
              0.25 * Math.pow(Math.abs(t - 0.5) * 2, 3));
          ctx.fillStyle =
            "rgba(182,241,91," +
            (0.09 + 0.4 * z) *
              (0.64 + 0.36 * Math.sin(t * 14 + z * 3)) *
              (0.8 + 0.2 * Math.sin(i * 342 + j * 9)) +
            ")";
          ctx.beginPath();
          ctx.arc(x, y, 0.55 + z * 0.46, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    };
    const ro = new ResizeObserver(draw);
    ro.observe(canvas);
    return () => ro.disconnect();
  }, []);
  return <canvas ref={ref} className="terrain" aria-hidden />;
}
