"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { ArrowLeft, ArrowUpRight, Check, RotateCcw } from "lucide-react";
import SubpageShell from "@/components/SubpageShell";

type TrackKey = "ml" | "systems" | "vision" | "analytics";

interface QuestionOption {
  key: "1" | "2" | "3" | "4";
  label: string;
  sub: string;
  weights: Partial<Record<TrackKey, number>>;
}

interface QuestionStep {
  index: string;
  prompt: string;
  options: QuestionOption[];
}

interface TrackProfile {
  key: TrackKey;
  code: string;
  title: string;
  tagline: string;
  summary: string;
  starterStack: string[];
  first30Days: string[];
  datumSquad: string;
  // Unit-circle radar quadrant direction
  angleDeg: number;
}

const TRACKS: Record<TrackKey, TrackProfile> = {
  ml: {
    key: "ml",
    code: "TRK-01",
    title: "Machine Learning & AI",
    tagline: "Models, reasoning & intelligent systems",
    summary:
      "You gravitate toward teaching machines to generalize—experimenting with deep architectures, NLP embeddings, and model evaluation.",
    starterStack: ["Python", "PyTorch", "Hugging Face", "Weights & Biases"],
    first30Days: [
      "Join DATUM's weekly ML paper reading room",
      "Train and evaluate a baseline classifier on a real campus dataset",
      "Contribute an evaluation metric to the DATUM Open Evaluation Suite",
    ],
    datumSquad: "ML & AI Research Track",
    angleDeg: -45, // Upper-right
  },
  systems: {
    key: "systems",
    code: "TRK-02",
    title: "Data & ML Systems Engineering",
    tagline: "Pipelines, APIs & production infrastructure",
    summary:
      "You love making complex ideas actually run reliably—building fast APIs, streaming pipelines, databases, and low-latency inference services.",
    starterStack: ["TypeScript", "FastAPI", "PostgreSQL", "Docker"],
    first30Days: [
      "Containerize an ML model behind a clean REST/WebSocket endpoint",
      "Explore DATUM's backend & data pipeline architecture",
      "Pair with the Tech & Systems squad on campus deployment tools",
    ],
    datumSquad: "Tech & Systems Track",
    angleDeg: 45, // Lower-right
  },
  analytics: {
    key: "analytics",
    code: "TRK-03",
    title: "Data Science & Forecasting",
    tagline: "Signals, statistics & predictive modeling",
    summary:
      "You enjoy turning noisy raw records into clear answers—uncovering hidden structure, building statistical models, and forecasting trends.",
    starterStack: ["Python", "Pandas / Polars", "SQL", "Scikit-learn"],
    first30Days: [
      "Run an end-to-end exploratory teardown on a Kaggle sprint dataset",
      "Master cross-validation, feature engineering, and gradient boosting",
      "Enter the next DATUM University Data Modeling Sprint",
    ],
    datumSquad: "Analytics & Forecasting Pod",
    angleDeg: 135, // Lower-left
  },
  vision: {
    key: "vision",
    code: "TRK-04",
    title: "Computer Vision & Edge Perception",
    tagline: "Real-time spatial & visual intelligence",
    summary:
      "You want software that perceives the physical world—from traffic density counters and medical imaging to lightweight edge inference.",
    starterStack: ["PyTorch", "OpenCV", "ONNX Runtime", "YOLOv8"],
    first30Days: [
      "Build a real-time webcam inference prototype at 30+ FPS",
      "Inspect Grad-CAM saliency and quantization trade-offs",
      "Review TrafficFlow Optimizer & Campus Telemetry builds",
    ],
    datumSquad: "Vision Lab",
    angleDeg: -135, // Upper-left
  },
};

const STEPS: QuestionStep[] = [
  {
    index: "01",
    prompt: "What interests you most about data?",
    options: [
      {
        key: "1",
        label: "Finding hidden patterns",
        sub: "Turning noisy tables into clear explanations",
        weights: { analytics: 3, ml: 1 },
      },
      {
        key: "2",
        label: "Building complex systems",
        sub: "Designing pipelines, APIs, and scalable infra",
        weights: { systems: 3, ml: 1 },
      },
      {
        key: "3",
        label: "Teaching computers to think",
        sub: "Training neural networks and perception models",
        weights: { ml: 3, vision: 2 },
      },
      {
        key: "4",
        label: "Predicting future trends",
        sub: "Forecasting metrics, risk, and real-world demand",
        weights: { analytics: 3, systems: 1 },
      },
    ],
  },
  {
    index: "02",
    prompt: "Which kind of weekend build sounds most fun?",
    options: [
      {
        key: "1",
        label: "Live camera detector",
        sub: "Tracking objects or gestures right in the browser or edge",
        weights: { vision: 3, ml: 1 },
      },
      {
        key: "2",
        label: "Semantic search engine",
        sub: "Indexing research papers with embeddings and vector DBs",
        weights: { ml: 2, systems: 2 },
      },
      {
        key: "3",
        label: "Real-time telemetry dashboard",
        sub: "Streaming metrics into clean visual charts and alerts",
        weights: { analytics: 2, systems: 2 },
      },
      {
        key: "4",
        label: "Kaggle leaderboard sprint",
        sub: "Feature engineering and ensembling for top 3% accuracy",
        weights: { analytics: 3, ml: 2 },
      },
    ],
  },
  {
    index: "03",
    prompt: "Where do you naturally add the most value in a hackathon team?",
    options: [
      {
        key: "1",
        label: "Model architecture & training",
        sub: "Choosing architectures, loss functions, and benchmarks",
        weights: { ml: 3, vision: 1 },
      },
      {
        key: "2",
        label: "Shipping the working product",
        sub: "Wiring backend, frontend, and deployment cleanly",
        weights: { systems: 3 },
      },
      {
        key: "3",
        label: "Data cleaning & insight story",
        sub: "Spotting leaks, edge cases, and proving impact with stats",
        weights: { analytics: 3 },
      },
      {
        key: "4",
        label: "Visual & spatial demos",
        sub: "Making real-time camera or sensor input look effortless",
        weights: { vision: 3, systems: 1 },
      },
    ],
  },
  {
    index: "04",
    prompt: "Which tool stack feels closest to your curiosity?",
    options: [
      {
        key: "1",
        label: "PyTorch, Transformers & evals",
        sub: "Deep learning experimentation and LLM tooling",
        weights: { ml: 3 },
      },
      {
        key: "2",
        label: "FastAPI, Docker & PostgreSQL",
        sub: "Production services, queues, and clean schemas",
        weights: { systems: 3 },
      },
      {
        key: "3",
        label: "OpenCV, YOLO & ONNX",
        sub: "Spatial perception and quantized edge vision",
        weights: { vision: 3 },
      },
      {
        key: "4",
        label: "SQL, Polars & LightGBM",
        sub: "Tabular modeling, experiments, and clear visual analytics",
        weights: { analytics: 3 },
      },
    ],
  },
  {
    index: "05",
    prompt: "What do you want to walk away with this semester?",
    options: [
      {
        key: "1",
        label: "A published paper or research sprint",
        sub: "Deep technical rigor with DATUM's ML leads",
        weights: { ml: 2, vision: 2 },
      },
      {
        key: "2",
        label: "A live tool used by GLA students",
        sub: "Real campus traffic, uptime, and users",
        weights: { systems: 3 },
      },
      {
        key: "3",
        label: "A national hackathon podium finish",
        sub: "Rapid prototyping across vision and applied AI",
        weights: { vision: 2, ml: 2 },
      },
      {
        key: "4",
        label: "Strong data internship portfolio",
        sub: "Clean notebooks, dashboards, and reproducible stats",
        weights: { analytics: 3 },
      },
    ],
  },
];

function computeScores(answers: (number | null)[]) {
  const totals: Record<TrackKey, number> = {
    ml: 0,
    systems: 0,
    vision: 0,
    analytics: 0,
  };
  const trail: { x: number; y: number }[] = [{ x: 0, y: 0 }];

  answers.forEach((choiceIdx, stepIdx) => {
    if (choiceIdx === null) return;
    const opt = STEPS[stepIdx]?.options[choiceIdx];
    if (!opt) return;

    (Object.keys(opt.weights) as TrackKey[]).forEach((k) => {
      totals[k] += opt.weights[k] ?? 0;
    });

    // Compute normalized 2D radar coordinate after each step
    let vx = 0;
    let vy = 0;
    let totalWeight = 0;
    (Object.keys(totals) as TrackKey[]).forEach((k) => {
      const w = totals[k];
      const rad = (TRACKS[k].angleDeg * Math.PI) / 180;
      vx += Math.cos(rad) * w;
      vy += Math.sin(rad) * w;
      totalWeight += w;
    });

    if (totalWeight > 0) {
      const mag = Math.min(1, Math.hypot(vx, vy) / Math.max(totalWeight * 0.58, 1));
      const ang = Math.atan2(vy, vx);
      trail.push({
        x: Math.cos(ang) * mag,
        y: Math.sin(ang) * mag,
      });
    }
  });

  const sorted = (Object.keys(totals) as TrackKey[]).sort(
    (a, b) => totals[b] - totals[a]
  );
  const topKey = sorted[0];
  const sumAll = Math.max(
    1,
    totals.ml + totals.systems + totals.vision + totals.analytics
  );

  return { totals, sorted, topKey, sumAll, trail };
}

function OrbitalRadar({
  trail,
  topKey,
  answeredCount,
  isComplete,
}: {
  trail: { x: number; y: number }[];
  topKey: TrackKey;
  answeredCount: number;
  isComplete: boolean;
}) {
  const cx = 160;
  const cy = 160;
  const maxR = 104;
  const current = trail[trail.length - 1] ?? { x: 0, y: 0 };
  const px = cx + current.x * maxR;
  const py = cy + current.y * maxR;

  const polylinePts = trail
    .map((pt) => `${(cx + pt.x * maxR).toFixed(1)},${(cy + pt.y * maxR).toFixed(1)}`)
    .join(" ");

  return (
    <div className="border border-[var(--border-hairline)] bg-[var(--surface)] rounded-xl p-5 sm:p-6">
      <div className="flex items-center justify-between gap-2 pb-4 border-b border-[var(--border-hairline)]">
        <span className="eyebrow text-[var(--accent)]">
          {isComplete ? "Trajectory Locked" : "Live Vector Plot"}
        </span>
        <span className="font-mono-tech text-[10px] text-[var(--text-muted)] tabular-nums">
          X {current.x >= 0 ? "+" : ""}
          {current.x.toFixed(2)} · Y {current.y >= 0 ? "+" : ""}
          {(-current.y).toFixed(2)}
        </span>
      </div>

      <div className="relative flex items-center justify-center py-4">
        <svg
          viewBox="0 0 320 320"
          className="w-full max-w-[300px] h-auto overflow-visible"
          role="img"
          aria-label="Orbital career trajectory radar"
        >
          {/* Concentric orbital rings */}
          {[36, 70, 104].map((r, i) => (
            <circle
              key={r}
              cx={cx}
              cy={cy}
              r={r}
              fill="none"
              stroke={i === 2 ? "var(--border-strong)" : "var(--border-hairline)"}
              strokeWidth="1"
              strokeDasharray={i === 1 ? "3 4" : undefined}
            />
          ))}

          {/* Crosshair axes */}
          <line
            x1={cx - 114}
            y1={cy}
            x2={cx + 114}
            y2={cy}
            stroke="var(--border-hairline)"
            strokeWidth="1"
          />
          <line
            x1={cx}
            y1={cy - 114}
            x2={cx}
            y2={cy + 114}
            stroke="var(--border-hairline)"
            strokeWidth="1"
          />

          {/* Quadrant Labels */}
          <text
            x="24"
            y="26"
            fill={
              answeredCount > 0 && topKey === "vision"
                ? "var(--accent)"
                : "var(--text-muted)"
            }
            fontSize="9.5"
            fontFamily="monospace"
            letterSpacing="1.2"
          >
            VISION
          </text>
          <text
            x="296"
            y="26"
            textAnchor="end"
            fill={
              answeredCount > 0 && topKey === "ml"
                ? "var(--accent)"
                : "var(--text-muted)"
            }
            fontSize="9.5"
            fontFamily="monospace"
            letterSpacing="1.2"
          >
            ML &amp; AI
          </text>
          <text
            x="24"
            y="304"
            fill={
              answeredCount > 0 && topKey === "analytics"
                ? "var(--accent)"
                : "var(--text-muted)"
            }
            fontSize="9.5"
            fontFamily="monospace"
            letterSpacing="1.2"
          >
            ANALYTICS
          </text>
          <text
            x="296"
            y="304"
            textAnchor="end"
            fill={
              answeredCount > 0 && topKey === "systems"
                ? "var(--accent)"
                : "var(--text-muted)"
            }
            fontSize="9.5"
            fontFamily="monospace"
            letterSpacing="1.2"
          >
            SYSTEMS
          </text>

          {/* Historical trajectory path */}
          {trail.length > 1 && (
            <polyline
              points={polylinePts}
              fill="none"
              stroke="var(--accent)"
              strokeOpacity="0.45"
              strokeWidth="1.2"
              strokeDasharray="3 3"
            />
          )}

          {/* Active vector line from origin */}
          <line
            x1={cx}
            y1={cy}
            x2={px}
            y2={py}
            stroke="var(--accent)"
            strokeWidth="1.6"
            style={{ transition: "all 420ms cubic-bezier(0.22, 1, 0.36, 1)" }}
          />

          {/* Origin pin */}
          <circle cx={cx} cy={cy} r="2.5" fill="var(--text-muted)" />

          {/* Active plotted beacon */}
          <g
            style={{
              transform: `translate(${px}px, ${py}px)`,
              transition: "transform 480ms cubic-bezier(0.22, 1, 0.36, 1)",
            }}
          >
            <circle
              cx="0"
              cy="0"
              r={isComplete ? "11" : "8"}
              fill="var(--accent)"
              fillOpacity="0.16"
            />
            <circle cx="0" cy="0" r="4" fill="var(--accent)" />
          </g>
        </svg>
      </div>

      <div className="pt-4 border-t border-[var(--border-hairline)] flex items-center justify-between gap-2 text-xs">
        <span className="font-mono-tech text-[10px] uppercase tracking-[0.14em] text-[var(--text-muted)]">
          Leading orbit
        </span>
        <span className="font-medium text-[var(--text-primary)]">
          {answeredCount === 0 ? "Awaiting input" : TRACKS[topKey].title}
        </span>
      </div>
    </div>
  );
}

export default function CareerPlannerPage() {
  const [stepIdx, setStepIdx] = useState<number>(0);
  const [answers, setAnswers] = useState<(number | null)[]>(() =>
    STEPS.map(() => null)
  );
  const [finished, setFinished] = useState<boolean>(false);

  const selectOption = useCallback(
    (optIdx: number) => {
      setAnswers((prev) => {
        const next = [...prev];
        next[stepIdx] = optIdx;
        return next;
      });
      if (stepIdx < STEPS.length - 1) {
        setStepIdx((s) => s + 1);
      } else {
        setFinished(true);
      }
    },
    [stepIdx]
  );

  const goBack = useCallback(() => {
    if (finished) {
      setFinished(false);
      return;
    }
    setStepIdx((s) => Math.max(0, s - 1));
  }, [finished]);

  const resetAll = () => {
    setAnswers(STEPS.map(() => null));
    setStepIdx(0);
    setFinished(false);
  };

  // Keyboard shortcuts: 1-4 selects option, Backspace steps back
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target?.tagName === "INPUT" || target?.tagName === "TEXTAREA") return;

      if (!finished && ["1", "2", "3", "4"].includes(e.key)) {
        e.preventDefault();
        selectOption(Number(e.key) - 1);
      } else if (e.key === "Backspace" && (stepIdx > 0 || finished)) {
        e.preventDefault();
        goBack();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [finished, goBack, selectOption, stepIdx]);

  const { totals, sorted, topKey, sumAll, trail } = useMemo(
    () => computeScores(answers),
    [answers]
  );
  const answeredCount = answers.filter((a) => a !== null).length;
  const activeStep = STEPS[stepIdx];
  const matchedTrack = TRACKS[topKey];

  return (
    <SubpageShell
      telemetry="ORBIT // 04 TRAJECTORY PLANNER"
      title="Map your path"
      subtitleAccent="in data science."
      description="Five quick questions to plot your technical focus across Machine Learning, Data Systems, Vision, and Analytics—zero guesswork, deterministic scoring."
      headerAside={
        <div className="border-t border-[var(--border-strong)] pt-3 min-w-[160px]">
          <div className="font-display text-3xl font-semibold tabular-nums leading-none">
            {finished
              ? "05/05"
              : `${(stepIdx + 1).toString().padStart(2, "0")}/05`}
          </div>
          <div className="font-mono-tech text-[10px] uppercase tracking-[0.16em] text-[var(--text-secondary)] mt-1.5">
            {finished ? "Calibration complete" : "Press 1–4 on keyboard"}
          </div>
        </div>
      }
    >
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-start">
        {/* Left Column: Question Flow or Locked Result */}
        <div className="lg:col-span-7">
          {!finished ? (
            <div>
              <div className="flex items-center justify-between gap-4 mb-4">
                <span className="eyebrow text-[var(--accent)]">
                  Step {activeStep.index} of 05
                </span>
                {stepIdx > 0 && (
                  <button
                    type="button"
                    onClick={goBack}
                    className="inline-flex items-center gap-1.5 font-mono-tech text-[10px] uppercase tracking-[0.14em] text-[var(--text-secondary)] hover:text-[var(--text-primary)] bg-transparent border-0 p-0 cursor-pointer"
                  >
                    <ArrowLeft className="w-3 h-3" /> Back
                  </button>
                )}
              </div>

              <h2 className="m-0 font-display text-2xl sm:text-4xl font-semibold tracking-tight leading-[1.12]">
                {activeStep.prompt}
              </h2>

              {/* Clean Hairline Option Rows (replaces purple icon boxes) */}
              <div className="mt-7 border-t border-[var(--border-strong)] divide-y divide-[var(--border-hairline)]">
                {activeStep.options.map((opt, idx) => {
                  const wasPicked = answers[stepIdx] === idx;
                  return (
                    <button
                      key={opt.key}
                      type="button"
                      onClick={() => selectOption(idx)}
                      className={`editorial-row group w-full text-left py-4 px-3 -mx-3 rounded-lg bg-transparent border-0 cursor-pointer flex items-center justify-between gap-4 ${
                        wasPicked ? "bg-[var(--accent-soft)]" : ""
                      }`}
                    >
                      <div className="flex items-baseline gap-4 min-w-0">
                        <span
                          className={`font-mono-tech text-[11px] px-1.5 py-0.5 rounded border shrink-0 transition-colors ${
                            wasPicked
                              ? "border-[var(--accent)] text-[var(--accent)]"
                              : "border-[var(--border-hairline)] text-[var(--text-muted)] group-hover:border-[var(--accent)] group-hover:text-[var(--accent)]"
                          }`}
                        >
                          {opt.key}
                        </span>
                        <div className="min-w-0">
                          <div className="text-[15px] font-semibold tracking-tight text-[var(--text-primary)] group-hover:text-[var(--accent)] transition-colors">
                            {opt.label}
                          </div>
                          <div className="text-[12.5px] text-[var(--text-secondary)] mt-0.5">
                            {opt.sub}
                          </div>
                        </div>
                      </div>

                      <ArrowUpRight className="w-4 h-4 shrink-0 text-[var(--text-muted)] group-hover:text-[var(--accent)] group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-all" />
                    </button>
                  );
                })}
              </div>

              {/* Orbital Node Stepper (replaces flat purple progress bar) */}
              <div className="mt-8 pt-6 border-t border-[var(--border-hairline)] flex items-center justify-between gap-3">
                <div className="flex items-center gap-2 sm:gap-3">
                  {STEPS.map((s, idx) => {
                    const done = answers[idx] !== null;
                    const current = idx === stepIdx;
                    return (
                      <button
                        key={s.index}
                        type="button"
                        onClick={() => setStepIdx(idx)}
                        aria-label={`Jump to step ${idx + 1}`}
                        className="flex items-center gap-2 bg-transparent border-0 p-0 cursor-pointer"
                      >
                        <span
                          className={`font-mono-tech text-[10px] px-2 py-0.5 rounded-full border transition-colors ${
                            current
                              ? "border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]"
                              : done
                                ? "border-[var(--border-strong)] text-[var(--text-primary)]"
                                : "border-[var(--border-hairline)] text-[var(--text-muted)]"
                          }`}
                        >
                          {s.index}
                        </span>
                        {idx < STEPS.length - 1 && (
                          <span
                            className="hidden sm:block w-5 h-px bg-[var(--border-hairline)]"
                            aria-hidden="true"
                          />
                        )}
                      </button>
                    );
                  })}
                </div>

                {answeredCount > 0 && (
                  <button
                    type="button"
                    onClick={resetAll}
                    className="inline-flex items-center gap-1.5 font-mono-tech text-[10px] uppercase tracking-[0.14em] text-[var(--text-muted)] hover:text-[var(--text-primary)] bg-transparent border-0 p-0 cursor-pointer"
                  >
                    <RotateCcw className="w-3 h-3" /> Reset
                  </button>
                )}
              </div>
            </div>
          ) : (
            /* Locked Trajectory Result View */
            <div className="space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <span className="hud-chamfer inline-flex items-center gap-2 px-3 py-1 border border-[var(--accent)] bg-[var(--accent-soft)] font-mono-tech text-[10px] uppercase tracking-[0.18em] text-[var(--accent)]">
                  <Check className="w-3 h-3" />
                  {matchedTrack.code} · Primary Match
                </span>

                <button
                  type="button"
                  onClick={resetAll}
                  className="inline-flex items-center gap-1.5 font-mono-tech text-[10px] uppercase tracking-[0.14em] text-[var(--text-secondary)] hover:text-[var(--accent)] bg-transparent border-0 p-0 cursor-pointer"
                >
                  <RotateCcw className="w-3 h-3" /> Recalibrate
                </button>
              </div>

              <div>
                <h2 className="m-0 font-display text-3xl sm:text-5xl font-semibold tracking-tight leading-[1.05]">
                  {matchedTrack.title}
                </h2>
                <p className="m-0 mt-1.5 font-display text-lg text-[var(--secondary-display)]">
                  {matchedTrack.tagline}
                </p>
                <p className="m-0 mt-4 text-sm sm:text-[15px] leading-relaxed text-[var(--text-secondary)]">
                  {matchedTrack.summary}
                </p>
              </div>

              {/* Affinity Breakdown Bars */}
              <div className="pt-5 border-t border-[var(--border-hairline)] space-y-3">
                <div className="eyebrow text-[var(--text-muted)]">
                  Track Affinity Breakdown
                </div>
                {sorted.map((k) => {
                  const pct = Math.round((totals[k] / sumAll) * 100);
                  const isTop = k === topKey;
                  return (
                    <div key={k} className="space-y-1">
                      <div className="flex items-center justify-between text-xs">
                        <span
                          className={
                            isTop
                              ? "font-semibold text-[var(--text-primary)]"
                              : "text-[var(--text-secondary)]"
                          }
                        >
                          {TRACKS[k].title}
                        </span>
                        <span className="font-mono-tech text-[11px] tabular-nums text-[var(--accent)]">
                          {pct}%
                        </span>
                      </div>
                      <div className="h-1.5 w-full rounded-full bg-[var(--border-hairline)] overflow-hidden">
                        <div
                          className="h-full rounded-full transition-all duration-500"
                          style={{
                            width: `${pct}%`,
                            backgroundColor: isTop
                              ? "var(--accent)"
                              : "var(--secondary-display)",
                          }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Starter Stack + First 30 Days in DATUM */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 pt-5 border-t border-[var(--border-hairline)]">
                <div>
                  <div className="eyebrow text-[var(--accent)] mb-3">
                    Starter Stack
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {matchedTrack.starterStack.map((tool) => (
                      <span
                        key={tool}
                        className="font-mono-tech text-[11px] px-2.5 py-1 rounded-md border border-[var(--border-hairline)] bg-[var(--surface)] text-[var(--text-primary)]"
                      >
                        {tool}
                      </span>
                    ))}
                  </div>
                  <div className="mt-4 font-mono-tech text-[10px] uppercase tracking-[0.14em] text-[var(--text-muted)]">
                    Recommended Squad · {matchedTrack.datumSquad}
                  </div>
                </div>

                <div>
                  <div className="eyebrow text-[var(--accent)] mb-3">
                    First 30 Days at DATUM
                  </div>
                  <ol className="m-0 pl-4 space-y-2 text-[13px] text-[var(--text-secondary)] leading-relaxed">
                    {matchedTrack.first30Days.map((item) => (
                      <li key={item}>{item}</li>
                    ))}
                  </ol>
                </div>
              </div>

              {/* Direct Next-Step Links */}
              <div className="pt-5 border-t border-[var(--border-hairline)] flex flex-wrap items-center gap-6">
                <Link href="/projects" className="link-arrow">
                  Inspect matching projects{" "}
                  <ArrowUpRight className="w-3.5 h-3.5" />
                </Link>
                <Link href="/team" className="link-arrow">
                  Meet track mentors <ArrowUpRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </div>
          )}
        </div>

        {/* Right Column: Live SVG Orbital Radar */}
        <div className="lg:col-span-5 lg:sticky lg:top-24">
          <OrbitalRadar
            trail={trail}
            topKey={topKey}
            answeredCount={answeredCount}
            isComplete={finished}
          />
        </div>
      </div>
    </SubpageShell>
  );
}