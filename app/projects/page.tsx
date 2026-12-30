"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { ArrowUpRight, ExternalLink, Search, X } from "lucide-react";

function Github({ className = "w-3.5 h-3.5" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <path d="M15 22v-4a4.8 4.8 0 0 0-1-3.5c3 0 6-2 6-5.5.08-1.25-.27-2.48-1-3.5.28-1.15.28-2.35 0-3.5 0 0-1 0-3 1.5-2.64-.5-5.36-.5-8 0C6 2 5 2 5 2c-.3 1.15-.3 2.35 0 3.5A5.403 5.403 0 0 0 4 9c0 3.5 3 5.5 6 5.5-.39.49-.68 1.05-.85 1.65-.17.6-.22 1.23-.15 1.85v4" />
      <path d="M9 18c-4.51 2-5-2-7-2" />
    </svg>
  );
}
import SubpageShell from "@/components/SubpageShell";

type DomainFilter =
  | "All"
  | "Computer Vision"
  | "NLP"
  | "Smart City"
  | "Systems"
  | "FinTech";

type CoverPattern = "neural" | "tensor" | "radar" | "wave";

interface ProjectItem {
  id: string;
  code: string;
  title: string;
  domain: Exclude<DomainFilter, "All">;
  featured?: boolean;
  year: string;
  summary: string;
  architecture: string;
  impact: string;
  stack: string[];
  team: string;
  repoUrl: string;
  demoUrl?: string;
  coverPattern: CoverPattern;
}

const DOMAINS: DomainFilter[] = [
  "All",
  "Computer Vision",
  "Smart City",
  "NLP",
  "Systems",
  "FinTech",
];

const PROJECTS: ProjectItem[] = [
  {
    id: "trafficflow-optimizer",
    code: "PLD-01",
    title: "TrafficFlow Optimizer",
    domain: "Smart City",
    featured: true,
    year: "2026",
    summary:
      "Adaptive intersection signal timing engine using real-time vehicle density estimation to cut peak-hour queue delays.",
    architecture:
      "YOLOv8 edge counter streams lane occupancy vectors into a lightweight Q-learning signal controller exposed over WebSockets.",
    impact: "Simulated 24% drop in average wait time across 4-way junctions.",
    stack: ["PyTorch", "OpenCV", "FastAPI", "WebSockets"],
    team: "Vision & Urban AI Squad",
    repoUrl: "https://github.com/PriyaShukla3694/Datum_official_website",
    coverPattern: "radar",
  },
  {
    id: "campus-telemetry-vision",
    code: "PLD-02",
    title: "Campus Lab Utilisation Analytics",
    domain: "Computer Vision",
    featured: true,
    year: "2026",
    summary:
      "Privacy-first edge occupancy tracker helping GLA departments schedule compute labs without storing raw camera frames.",
    architecture:
      "On-device quantized person-detection outputs anonymous count deltas every 30s to a TimescaleDB + Next.js dashboard.",
    impact: "Zero raw video storage; sub-40ms inference on edge CPU.",
    stack: ["ONNX", "FastAPI", "Next.js", "PostgreSQL"],
    team: "DATUM Core Systems",
    repoUrl: "https://github.com/PriyaShukla3694/Datum_official_website",
    coverPattern: "tensor",
  },
  {
    id: "gla-semantic-index",
    code: "PLD-03",
    title: "GLA Research Paper Semantic Index",
    domain: "NLP",
    featured: true,
    year: "2026",
    summary:
      "Departmental citation explorer letting students search faculty publications and thesis datasets by concept rather than keyword.",
    architecture:
      "Hybrid dense-embedding (pgvector) + BM25 reranker indexing 1,200+ departmental abstracts with topic clustering.",
    impact: "Cuts literature discovery time for capstone teams from hours to minutes.",
    stack: ["TypeScript", "pgvector", "SentenceTransformers", "Next.js"],
    team: "NLP Track",
    repoUrl: "https://github.com/PriyaShukla3694/Datum_official_website",
    coverPattern: "neural",
  },
  {
    id: "medscan-triage",
    code: "PLD-04",
    title: "MedScan Chest Triage Assistant",
    domain: "Computer Vision",
    year: "2025",
    summary:
      "Explainable Grad-CAM heatmaps layered over convolutional classifiers to highlight anomalous radiographic regions for academic study.",
    architecture:
      "DenseNet-121 fine-tuned on public benchmark datasets with calibrated uncertainty bounds and visual saliency overlays.",
    impact: "0.91 macro AUROC on held-out validation benchmark.",
    stack: ["PyTorch", "Grad-CAM", "Python", "React"],
    team: "Applied Healthcare Pod",
    repoUrl: "https://github.com/PriyaShukla3694/Datum_official_website",
    coverPattern: "wave",
  },
  {
    id: "datum-eval-suite",
    code: "PLD-05",
    title: "DATUM Open Evaluation Suite",
    domain: "Systems",
    year: "2026",
    summary:
      "Shared reproducible benchmark runner used across DATUM hackathons to score accuracy, latency, and model footprint fairly.",
    architecture:
      "Containerized CLI harness enforcing deterministic seeds, memory ceilings, and standardized JSON leaderboard exports.",
    impact: "Adopted across 6 consecutive internal club build sprints.",
    stack: ["Python", "Docker", "ONNX Runtime", "GitHub Actions"],
    team: "Infra & MLOps Track",
    repoUrl: "https://github.com/PriyaShukla3694/Datum_official_website",
    coverPattern: "tensor",
  },
  {
    id: "finpulse-anomaly",
    code: "PLD-06",
    title: "FinPulse Transaction Anomaly Radar",
    domain: "FinTech",
    year: "2025",
    summary:
      "Streaming graph-and-isolation-forest detector flagging unusual synthetic payment bursts in real time.",
    architecture:
      "Sliding-window feature aggregator feeding an ensemble of Isolation Forest and LightGBM scorers with drift alerts.",
    impact: "Processes 4,500 synthetic events/sec on a single node.",
    stack: ["LightGBM", "Scikit-learn", "FastAPI", "Redis"],
    team: "Quantitative Analytics Pod",
    repoUrl: "https://github.com/PriyaShukla3694/Datum_official_website",
    coverPattern: "wave",
  },
];

function DotMatrixCover({
  pattern,
  code,
}: {
  pattern: CoverPattern;
  code: string;
}) {
  return (
    <div className="relative w-full aspect-[16/10] bg-[var(--surface-elevated)] border-b border-[var(--border-hairline)] overflow-hidden">
      <svg
        viewBox="0 0 320 200"
        className="w-full h-full block"
        aria-hidden="true"
      >
        <defs>
          <pattern
            id={`proj-grid-${code}`}
            width="14"
            height="14"
            patternUnits="userSpaceOnUse"
          >
            <circle
              cx="2"
              cy="2"
              r="1"
              fill="var(--text-secondary)"
              fillOpacity="0.2"
            />
          </pattern>
        </defs>
        <rect width="320" height="200" fill={`url(#proj-grid-${code})`} />

        {pattern === "radar" && (
          <g fill="none" stroke="var(--accent)">
            <circle cx="160" cy="105" r="72" strokeOpacity="0.24" strokeWidth="1" />
            <circle
              cx="160"
              cy="105"
              r="48"
              strokeOpacity="0.38"
              strokeWidth="1"
              strokeDasharray="3 4"
            />
            <circle cx="160" cy="105" r="22" strokeOpacity="0.6" strokeWidth="1" />
            <line x1="82" y1="105" x2="238" y2="105" strokeOpacity="0.22" strokeWidth="1" />
            <line x1="160" y1="28" x2="160" y2="182" strokeOpacity="0.22" strokeWidth="1" />
            <line x1="160" y1="105" x2="212" y2="62" strokeWidth="1.4" strokeOpacity="0.85" />
            <circle cx="212" cy="62" r="3.5" fill="var(--accent)" />
            <circle cx="122" cy="82" r="2.5" fill="var(--secondary-display)" stroke="none" />
            <circle cx="192" cy="134" r="2.5" fill="var(--secondary-display)" stroke="none" />
          </g>
        )}

        {pattern === "tensor" && (
          <g fill="none" stroke="var(--accent)">
            {[0, 1, 2, 3].map((i) => (
              <React.Fragment key={i}>
                <line
                  x1={102 + i * 26}
                  y1={46}
                  x2={102 + i * 26}
                  y2={132}
                  strokeOpacity="0.34"
                  strokeWidth="1"
                />
                <line
                  x1={102}
                  y1={46 + i * 28.6}
                  x2={180}
                  y2={46 + i * 28.6}
                  strokeOpacity="0.34"
                  strokeWidth="1"
                />
                <line
                  x1={134 + i * 26}
                  y1={68}
                  x2={134 + i * 26}
                  y2={154}
                  stroke="var(--secondary-display)"
                  strokeOpacity="0.45"
                  strokeWidth="1"
                />
                <line
                  x1={134}
                  y1={68 + i * 28.6}
                  x2={212}
                  y2={68 + i * 28.6}
                  stroke="var(--secondary-display)"
                  strokeOpacity="0.45"
                  strokeWidth="1"
                />
              </React.Fragment>
            ))}
            <line x1="102" y1="46" x2="134" y2="68" strokeOpacity="0.55" strokeWidth="1" />
            <line x1="180" y1="46" x2="212" y2="68" strokeOpacity="0.55" strokeWidth="1" />
            <line x1="102" y1="132" x2="134" y2="154" strokeOpacity="0.55" strokeWidth="1" />
            <line x1="180" y1="132" x2="212" y2="154" strokeOpacity="0.55" strokeWidth="1" />
            <circle cx="180" cy="46" r="3" fill="var(--accent)" />
            <circle cx="134" cy="154" r="3" fill="var(--accent)" />
          </g>
        )}

        {pattern === "neural" && (
          <g>
            {[
              [84, 62, 160, 48],
              [84, 62, 160, 100],
              [84, 102, 160, 48],
              [84, 102, 160, 100],
              [84, 102, 160, 152],
              [84, 142, 160, 100],
              [84, 142, 160, 152],
              [160, 48, 236, 78],
              [160, 100, 236, 78],
              [160, 100, 236, 126],
              [160, 152, 236, 126],
            ].map(([x1, y1, x2, y2], idx) => (
              <line
                key={idx}
                x1={x1}
                y1={y1}
                x2={x2}
                y2={y2}
                stroke="var(--accent)"
                strokeOpacity="0.32"
                strokeWidth="1"
              />
            ))}
            {[
              [84, 62],
              [84, 102],
              [84, 142],
              [160, 48],
              [160, 100],
              [160, 152],
              [236, 78],
              [236, 126],
            ].map(([cx, cy], idx) => (
              <circle
                key={idx}
                cx={cx}
                cy={cy}
                r={idx >= 3 && idx <= 5 ? 5 : 4}
                fill="var(--surface-solid)"
                stroke={idx >= 3 && idx <= 5 ? "var(--accent)" : "var(--secondary-display)"}
                strokeWidth="1.5"
              />
            ))}
          </g>
        )}

        {pattern === "wave" && (
          <g fill="none">
            {[0, 1, 2, 3, 4].map((row) => {
              const baseY = 64 + row * 19;
              const amp = 26 - row * 3;
              const d = `M 36 ${baseY} Q 100 ${baseY - amp}, 160 ${baseY} T 284 ${baseY}`;
              return (
                <path
                  key={row}
                  d={d}
                  stroke={row === 2 ? "var(--accent)" : "var(--secondary-display)"}
                  strokeOpacity={row === 2 ? 0.85 : 0.38}
                  strokeWidth={row === 2 ? 1.5 : 1}
                />
              );
            })}
            <circle cx="160" cy="102" r="3.5" fill="var(--accent)" />
          </g>
        )}
      </svg>

      <span className="absolute bottom-2.5 left-3.5 font-mono-tech text-[9.5px] uppercase tracking-[0.16em] text-[var(--text-muted)]">
        {code}
      </span>
    </div>
  );
}

export default function ProjectsPage() {
  const [query, setQuery] = useState("");
  const [domain, setDomain] = useState<DomainFilter>("All");
  const [selected, setSelected] = useState<ProjectItem | null>(null);
  const searchRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const inInput =
        target?.tagName === "INPUT" || target?.tagName === "TEXTAREA";

      if (e.key === "/" && !inInput) {
        e.preventDefault();
        searchRef.current?.focus();
      } else if (e.key === "Escape") {
        if (selected) {
          setSelected(null);
        } else if (inInput && query) {
          setQuery("");
        } else if (inInput) {
          searchRef.current?.blur();
        }
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [query, selected]);

  const filteredProjects = useMemo(() => {
    const q = query.trim().toLowerCase();
    return PROJECTS.filter((p) => {
      if (domain !== "All" && p.domain !== domain) return false;
      if (!q) return true;
      return (
        p.title.toLowerCase().includes(q) ||
        p.summary.toLowerCase().includes(q) ||
        p.domain.toLowerCase().includes(q) ||
        p.stack.some((t) => t.toLowerCase().includes(q))
      );
    });
  }, [domain, query]);

  return (
    <SubpageShell
      telemetry="ORBIT // 03 DEPLOYED PAYLOADS"
      title="Student builds"
      subtitleAccent="shipped from campus."
      description="Applied machine learning, computer vision, NLP, and systems tooling engineered by DATUM project squads at GLA University."
      headerAside={
        <div className="border-t border-[var(--border-strong)] pt-3 min-w-[160px]">
          <div className="font-display text-3xl font-semibold tabular-nums leading-none">
            {filteredProjects.length.toString().padStart(2, "0")}
          </div>
          <div className="font-mono-tech text-[10px] uppercase tracking-[0.16em] text-[var(--text-secondary)] mt-1.5">
            {filteredProjects.length === 1 ? "Build matched" : "Builds matched"}
          </div>
        </div>
      }
    >
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-6 border-b border-[var(--border-hairline)]">
        <div className="relative w-full lg:max-w-xs">
          <Search
            className="w-3.5 h-3.5 text-[var(--text-muted)] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
          <input
            ref={searchRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search builds, stack, domain..."
            aria-label="Search projects"
            className="w-full pl-9 pr-10 py-2 rounded-md border border-[var(--border-hairline)] bg-[var(--surface)] text-[13px] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent)] focus:outline-none transition-colors"
          />
          {query ? (
            <button
              type="button"
              onClick={() => setQuery("")}
              aria-label="Clear search"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[var(--text-muted)] hover:text-[var(--text-primary)] bg-transparent border-0 p-0.5 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          ) : (
            <kbd className="hidden sm:inline-block absolute right-2.5 top-1/2 -translate-y-1/2 font-mono-tech text-[10px] px-1.5 py-0.5 rounded border border-[var(--border-hairline)] text-[var(--text-muted)] pointer-events-none">
              /
            </kbd>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {DOMAINS.map((d) => {
            const active = domain === d;
            return (
              <button
                key={d}
                type="button"
                onClick={() => setDomain(d)}
                className={`font-mono-tech text-[10.5px] uppercase tracking-[0.12em] px-3 py-1.5 rounded-md border cursor-pointer transition-colors ${
                  active
                    ? "border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]"
                    : "border-[var(--border-hairline)] bg-transparent text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]"
                }`}
              >
                {d}
              </button>
            );
          })}
        </div>
      </div>

      {filteredProjects.length === 0 ? (
        <div className="py-20 text-center border-b border-[var(--border-hairline)]">
          <p className="m-0 text-sm text-[var(--text-secondary)]">
            No builds match &ldquo;{query}&rdquo; in {domain}.
          </p>
          <button
            type="button"
            onClick={() => {
              setQuery("");
              setDomain("All");
            }}
            className="mt-4 font-mono-tech text-[11px] uppercase tracking-[0.14em] text-[var(--accent)] bg-transparent border-0 cursor-pointer hover:underline"
          >
            Reset archive filters
          </button>
        </div>
      ) : (
        <div className="mt-8 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredProjects.map((project) => (
            <article
              key={project.id}
              onClick={() => setSelected(project)}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  setSelected(project);
                }
              }}
              className="group relative flex flex-col justify-between rounded-lg border border-[var(--border-hairline)] bg-[var(--surface)] overflow-hidden cursor-pointer transition-colors duration-200 hover:border-[var(--border-strong)]"
            >
              <div>
                <div className="relative">
                  <DotMatrixCover
                    pattern={project.coverPattern}
                    code={project.code}
                  />

                  {project.featured && (
                    <span className="hud-chamfer absolute top-3 right-3 px-2.5 py-1 bg-[var(--surface-solid)] border border-[var(--accent)] font-mono-tech text-[9px] uppercase tracking-[0.16em] text-[var(--accent)]">
                      Featured
                    </span>
                  )}
                </div>

                <div className="p-5">
                  <div className="flex items-center justify-between gap-2 font-mono-tech text-[10px] uppercase tracking-[0.14em] text-[var(--text-muted)]">
                    <span>{project.domain}</span>
                    <span>{project.year}</span>
                  </div>

                  <h2 className="m-0 mt-2 font-display text-[17px] font-semibold tracking-tight text-[var(--text-primary)] group-hover:text-[var(--accent)] transition-colors">
                    {project.title}
                  </h2>

                  <p className="m-0 mt-2 text-[13px] leading-relaxed text-[var(--text-secondary)]">
                    {project.summary}
                  </p>
                </div>
              </div>

              <div className="px-5 pb-5 pt-3 border-t border-[var(--border-hairline)] flex items-center justify-between gap-3">
                <span className="font-mono-tech text-[10px] text-[var(--text-muted)] truncate">
                  {project.stack.slice(0, 3).join(" · ")}
                </span>
                <span className="shrink-0 inline-flex items-center gap-1 font-mono-tech text-[10px] uppercase tracking-[0.12em] text-[var(--text-primary)] group-hover:text-[var(--accent)] transition-colors">
                  Inspect <ArrowUpRight className="w-3 h-3" />
                </span>
              </div>
            </article>
          ))}
        </div>
      )}

      {selected && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="project-modal-title"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/65 backdrop-blur-sm"
          onClick={(e) => {
            if (e.target === e.currentTarget) setSelected(null);
          }}
        >
          <div className="w-full max-w-xl rounded-xl border border-[var(--border-strong)] bg-[var(--surface-solid)] overflow-hidden shadow-2xl">
            <div className="flex items-center justify-between gap-4 px-6 py-4 border-b border-[var(--border-hairline)]">
              <div className="flex items-center gap-3">
                <span className="font-mono-tech text-[10px] uppercase tracking-[0.16em] text-[var(--accent)]">
                  {selected.code}
                </span>
                <span className="font-mono-tech text-[10px] uppercase tracking-[0.14em] text-[var(--text-muted)]">
                  {selected.domain} · {selected.year}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setSelected(null)}
                aria-label="Close project details"
                className="w-8 h-8 rounded-full border border-[var(--border-hairline)] bg-[var(--surface)] flex items-center justify-center text-[var(--text-primary)] hover:border-[var(--accent)] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 space-y-5">
              <div>
                <h3
                  id="project-modal-title"
                  className="m-0 font-display text-2xl font-semibold tracking-tight"
                >
                  {selected.title}
                </h3>
                <p className="m-0 mt-2 text-sm leading-relaxed text-[var(--text-secondary)]">
                  {selected.summary}
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-4 border-t border-[var(--border-hairline)]">
                <div>
                  <div className="eyebrow text-[var(--accent)] mb-1.5">
                    Architecture
                  </div>
                  <p className="m-0 text-[13px] leading-relaxed text-[var(--text-secondary)]">
                    {selected.architecture}
                  </p>
                </div>
                <div>
                  <div className="eyebrow text-[var(--accent)] mb-1.5">
                    Measured Outcome
                  </div>
                  <p className="m-0 text-[13px] leading-relaxed text-[var(--text-secondary)]">
                    {selected.impact}
                  </p>
                </div>
              </div>

              <div className="pt-4 border-t border-[var(--border-hairline)] flex flex-wrap items-center justify-between gap-4">
                <div>
                  <div className="font-mono-tech text-[10px] uppercase tracking-[0.14em] text-[var(--text-muted)]">
                    Built by {selected.team}
                  </div>
                  <div className="font-mono-tech text-[11px] text-[var(--text-secondary)] mt-1">
                    {selected.stack.join(" · ")}
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <a
                    href={selected.repoUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full border border-[var(--border-strong)] text-xs font-medium text-[var(--text-primary)] hover:border-[var(--accent)] hover:text-[var(--accent)] no-underline transition-colors"
                  >
                    <Github className="w-3.5 h-3.5" />
                    Source
                  </a>
                  {selected.demoUrl && (
                    <a
                      href={selected.demoUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[var(--accent)] text-[var(--accent-contrast)] text-xs font-semibold no-underline hover:brightness-110"
                    >
                      Live Demo <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </SubpageShell>
  );
}