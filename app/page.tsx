"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowUpRight, Play } from "lucide-react";
import OrbitalCanvas from "@/components/OrbitalCanvas";
import DatumMark from "@/components/DatumMark";
import SiteHeader from "@/components/SiteHeader";
import { useTheme } from "@/components/ThemeProvider";
import { GooeyButton } from "@/components/BiotixUI";
import { ChapterRail, OrbitalChapter } from "@/components/ChapterRail";
import { PLACED_SENIORS } from "@/lib/seniorsData";

const CHAPTERS: OrbitalChapter[] = [
  {
    id: "overview",
    index: "00",
    label: "Earth",
    telemetry: "ORBITAL OVERVIEW · EARTH + 4 SATELLITES + LUNA",
    morphName: "Constellation",
  },
  {
    id: "universe",
    index: "01",
    label: "Universe",
    telemetry: "SAT-01 · NEURAL GRAPH",
    morphName: "Neural Graph",
  },
  {
    id: "metrics",
    index: "02",
    label: "Metrics",
    telemetry: "SAT-02 · GAUSSIAN SURFACE",
    morphName: "Gaussian Curve",
  },
  {
    id: "work",
    index: "03",
    label: "Work",
    telemetry: "SAT-03 · TENSOR MATRIX",
    morphName: "Tensor Matrix",
  },
  {
    id: "seniors",
    index: "04",
    label: "Seniors",
    telemetry: "LUNA · PLACED SENIORS",
    morphName: "Apollo Alumni",
  },
  {
    id: "community",
    index: "05",
    label: "Community",
    telemetry: "SAT-04 · DATUM EMBLEM",
    morphName: "DATUM Emblem",
  },
];

const PILLARS = [
  {
    idx: "01",
    title: "Explore",
    desc: "Weekly ML reading rooms, dataset teardowns, and open technical talks.",
  },
  {
    idx: "02",
    title: "Build",
    desc: "Student squads shipping real AI pipelines, web tools, and campus systems.",
  },
  {
    idx: "03",
    title: "Connect",
    desc: "Peer mentorship linking first-year learners with senior engineers and alumni.",
  },
  {
    idx: "04",
    title: "Innovate",
    desc: "National hackathons, applied research sprints, and semester showcases.",
  },
];

const STATS = [
  { value: "180+", label: "Active members", detail: "Across B.Tech cohorts" },
  { value: "42", label: "Projects shipped", detail: "ML, analytics & systems" },
  { value: "28", label: "Events hosted", detail: "Workshops & build sprints" },
  { value: "19", label: "Distinctions", detail: "National & campus awards" },
];

const PROJECTS = [
  {
    title: "Campus Attendance & Telemetry Vision",
    stack: "PyTorch · FastAPI · Next.js",
    desc: "Real-time edge analytics tracking lab utilization without storing raw frames.",
  },
  {
    title: "GLA Research Paper Semantic Index",
    stack: "Embeddings · PostgreSQL · TypeScript",
    desc: "Departmental citation explorer helping students discover faculty domains and datasets.",
  },
  {
    title: "DATUM Open Evaluation Suite",
    stack: "Python · ONNX · Benchmarks",
    desc: "Shared reproducible benchmark harness used across club ML sprints.",
  },
];

const FEATURED_SENIORS = PLACED_SENIORS.slice(0, 6);

const ACHIEVEMENTS = [
  {
    year: "2026",
    milestone: "National AI Systems Hackathon",
    team: "DATUM Core",
    placement: "1st Place",
  },
  {
    year: "2026",
    milestone: "Kaggle University Data Sprint",
    team: "ML Squad",
    placement: "Top 3%",
  },
  {
    year: "2025",
    milestone: "Smart India Hackathon Finals",
    team: "Vision Lab",
    placement: "Finalist",
  },
  {
    year: "2025",
    milestone: "Open Source Data Tooling Grant",
    team: "Infra Track",
    placement: "Selected",
  },
];

const SAT_INDEX = [
  { sat: "SAT-01", name: "Our Universe", target: "Neural Graph", idx: 1 },
  { sat: "SAT-02", name: "Club Metrics", target: "Gaussian Curve", idx: 2 },
  { sat: "SAT-03", name: "Events & Builds", target: "Tensor Cube", idx: 3 },
  { sat: "LUNA", name: "Placed Seniors", target: "12 Astronauts", idx: 4 },
  { sat: "SAT-04", name: "Community & Join", target: "DATUM Emblem", idx: 5 },
];

export default function HomePage() {
  const router = useRouter();
  const { theme } = useTheme();
  const [activeChapter, setActiveChapter] = useState<number>(0);
  const [reducedMotion, setReducedMotion] = useState<boolean>(false);
  const [inReturnFlight, setInReturnFlight] = useState<boolean>(false);

  const progressRef = useRef<number>(0);
  const scrollShellRef = useRef<HTMLDivElement | null>(null);
  const sectionRefs = useRef<(HTMLElement | null)[]>([]);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReducedMotion(mq.matches);
    const onChange = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  // Failsafe so Hero content can never stay hidden if the browser throttles RAF mid-flight
  useEffect(() => {
    if (!inReturnFlight) return;
    const guard = window.setTimeout(() => {
      setInReturnFlight(false);
    }, 2400);
    return () => window.clearTimeout(guard);
  }, [inReturnFlight]);

  useEffect(() => {
    const shell = scrollShellRef.current;
    if (!shell) return;

    let rafId = 0;

    const updateScroll = () => {
      const scrollTop = shell.scrollTop;
      const tops = CHAPTERS.map((_, i) => {
        const el = sectionRefs.current[i];
        return el ? el.offsetTop : i * shell.clientHeight;
      });

      let progress = 0;
      const lastIdx = tops.length - 1;

      if (scrollTop <= tops[0]) {
        progress = 0;
      } else if (scrollTop >= tops[lastIdx]) {
        progress = lastIdx;
      } else {
        for (let i = 0; i < lastIdx; i++) {
          if (scrollTop >= tops[i] && scrollTop <= tops[i + 1]) {
            const span = Math.max(tops[i + 1] - tops[i], 1);
            progress = i + (scrollTop - tops[i]) / span;
            break;
          }
        }
      }

      progressRef.current = progress;
      const nearest = Math.round(progress);
      setActiveChapter((prev) => (prev === nearest ? prev : nearest));
    };

    const onScroll = () => {
      cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(updateScroll);
    };

    updateScroll();
    shell.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      cancelAnimationFrame(rafId);
      shell.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, []);

  const scrollToChapter = useCallback(
    (index: number, pushHistory = true) => {
      const el = sectionRefs.current[index];
      if (!el) return;

      if (pushHistory && typeof window !== "undefined") {
        const hash = index === 0 ? "/" : `/#${CHAPTERS[index].id}`;
        if (window.location.pathname + window.location.hash !== hash) {
          window.history.pushState({ datumChapter: index }, "", hash);
        }
      }

      el.scrollIntoView({
        behavior: reducedMotion ? "auto" : "smooth",
        block: "start",
      });
    },
    [reducedMotion]
  );

  // Chrome Back / Forward steps cleanly through visited Home chapters
  useEffect(() => {
    const onPopState = (e: PopStateEvent) => {
      const stateIdx =
        typeof e.state?.datumChapter === "number"
          ? e.state.datumChapter
          : CHAPTERS.findIndex((c) => `#${c.id}` === window.location.hash);
      const targetIdx = stateIdx >= 0 ? stateIdx : 0;
      scrollToChapter(targetIdx, false);
    };
    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, [scrollToChapter]);

  const handleOpenSeniors = useCallback(() => {
    router.push("/seniors?view=surface");
  }, [router]);

  return (
    <div className="relative h-screen w-screen overflow-hidden selection:bg-[var(--accent)] selection:text-[var(--accent-contrast)]">
      {/* Fixed 3D WebGL Orbital Canvas (Earth + 4 Satellites + Natural Moon) */}
      <OrbitalCanvas
        activeChapter={activeChapter}
        progressRef={progressRef}
        theme={theme}
        reducedMotion={reducedMotion}
        onSelectChapter={(idx) => scrollToChapter(idx, true)}
        onOpenSeniors={handleOpenSeniors}
        onReturnFlightState={setInReturnFlight}
      />

      <div className="noise-overlay" aria-hidden="true" />
      <div className="vignette" aria-hidden="true" />

      <SiteHeader
        onLogoClick={() => scrollToChapter(0, true)}
        onJoinClick={() => scrollToChapter(5, true)}
      />

      <ChapterRail
        chapters={CHAPTERS}
        activeChapter={activeChapter}
        onSelect={(idx) => scrollToChapter(idx, true)}
      />

      <div
        ref={scrollShellRef}
        className="snap-shell relative z-10 h-screen w-full overflow-y-auto snap-y lg:snap-mandatory scroll-smooth transition-opacity duration-700 ease-out"
        style={{ opacity: inReturnFlight ? 0 : 1 }}
      >
        <main>
          {/* CHAPTER 00 — HERO */}
          <section
            id="overview"
            ref={(el) => {
              sectionRefs.current[0] = el;
            }}
            className="relative min-h-screen snap-start snap-always hero-grid flex flex-col justify-between pt-24 sm:pt-28 pb-7 px-5 sm:px-10"
          >
            <div className="max-w-[1160px] w-full mx-auto text-center flex flex-col items-center">
              <div className="eyebrow text-[var(--text-secondary)] flex items-center gap-4 mb-6">
                <span className="h-px w-10 bg-[var(--border-strong)]" />
                Data Science Club · GLA University, Mathura
                <span className="h-px w-10 bg-[var(--border-strong)]" />
              </div>

              <h1 className="m-0 font-display font-semibold text-[40px] sm:text-6xl lg:text-[78px] leading-[1.02] tracking-[-0.03em] max-w-4xl">
                Curiosity has no boundaries.
                <span className="block font-medium text-[var(--secondary-display)] mt-1.5">
                  Neither should innovation.
                </span>
              </h1>

              <p className="m-0 mt-6 text-sm sm:text-[15px] leading-relaxed text-[var(--text-secondary)] max-w-md">
                Exploring machine learning, building intelligent systems, and
                shipping real student engineering projects from campus.
              </p>

              <div className="mt-8 flex flex-wrap items-center justify-center gap-7">
                <GooeyButton
                  label="Explore the orbit"
                  onClick={() => scrollToChapter(1, true)}
                  variant="accent"
                />
                <button
                  type="button"
                  onClick={() => scrollToChapter(4, true)}
                  className="link-arrow bg-transparent border-0 p-0 cursor-pointer"
                >
                  Placed seniors <ArrowUpRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            <div className="max-w-[1180px] w-full mx-auto mt-10 border-t border-[var(--border-hairline)]">
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5">
                {SAT_INDEX.map((item) => (
                  <button
                    key={item.sat}
                    type="button"
                    onClick={() => scrollToChapter(item.idx, true)}
                    className="sat-row group text-left px-4 sm:px-5 py-3.5 border-b lg:border-b-0 border-r last:border-r-0 border-[var(--border-hairline)] cursor-pointer bg-transparent"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-mono-tech text-[10px] tracking-[0.18em] text-[var(--accent)]">
                        {item.sat}
                      </span>
                      <ArrowUpRight className="w-3.5 h-3.5 text-[var(--text-secondary)] opacity-0 -translate-x-1 translate-y-1 group-hover:opacity-100 group-hover:translate-x-0 group-hover:translate-y-0 transition-all duration-200" />
                    </div>
                    <div className="text-[14px] font-medium tracking-tight mt-1.5 text-[var(--text-primary)]">
                      {item.name}
                    </div>
                    <div className="font-mono-tech text-[10px] text-[var(--text-secondary)] mt-0.5">
                      → {item.target}
                    </div>
                  </button>
                ))}
              </div>
            </div>

            <div className="flex flex-col items-center gap-2 pt-4">
              <span className="font-mono-tech text-[9px] uppercase tracking-[0.22em] text-[var(--text-secondary)]">
                Scroll to enter orbit
              </span>
              <span className="scroll-line" aria-hidden="true" />
            </div>
          </section>

          {/* CHAPTER 01 — OUR UNIVERSE (SAT-01) */}
          <section
            id="universe"
            ref={(el) => {
              sectionRefs.current[1] = el;
            }}
            className="min-h-screen snap-start snap-always flex items-center pt-24 pb-10 px-5 sm:px-10"
          >
            <div className="max-w-[1200px] w-full mx-auto grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
              <div className="lg:col-span-5">
                <p className="m-0 eyebrow text-[var(--accent)] mb-4">
                  01 · Our Universe
                </p>

                <h2 className="m-0 font-display font-semibold text-3xl sm:text-[44px] leading-[1.06] tracking-[-0.025em]">
                  Built by students
                  <span className="block font-medium text-[var(--secondary-display)] mt-1">
                    who prefer shipping.
                  </span>
                </h2>

                <p className="m-0 mt-4 text-[14px] leading-relaxed text-[var(--text-secondary)]">
                  DATUM turns classroom theory in machine learning, analytics,
                  and systems engineering into working tools across GLA
                  University.
                </p>

                <div className="mt-7 border-t border-[var(--border-hairline)] divide-y divide-[var(--border-hairline)]">
                  {PILLARS.map((p) => (
                    <div
                      key={p.idx}
                      className="py-3.5 grid grid-cols-12 gap-3 items-baseline"
                    >
                      <span className="col-span-2 font-mono-tech text-[11px] text-[var(--secondary-display)]">
                        {p.idx}
                      </span>
                      <span className="col-span-3 text-[14px] font-semibold tracking-tight text-[var(--text-primary)]">
                        {p.title}
                      </span>
                      <p className="m-0 col-span-7 text-[12.5px] leading-relaxed text-[var(--text-secondary)]">
                        {p.desc}
                      </p>
                    </div>
                  ))}
                </div>
              </div>

              <div className="lg:col-span-7 min-h-[240px] lg:min-h-[420px]" />
            </div>
          </section>

          {/* CHAPTER 02 — CLUB METRICS (SAT-02) */}
          <section
            id="metrics"
            ref={(el) => {
              sectionRefs.current[2] = el;
            }}
            className="min-h-screen snap-start snap-always flex items-center pt-24 pb-10 px-5 sm:px-10"
          >
            <div className="max-w-[1200px] w-full mx-auto grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
              <div className="lg:col-span-5">
                <p className="m-0 eyebrow text-[var(--accent)] mb-4">
                  02 · By The Numbers
                </p>

                <h2 className="m-0 font-display font-semibold text-3xl sm:text-[44px] leading-[1.06] tracking-[-0.025em]">
                  Compounding work,
                  <span className="block font-medium text-[var(--secondary-display)] mt-1">
                    semester after semester.
                  </span>
                </h2>

                <p className="m-0 mt-4 text-[14px] leading-relaxed text-[var(--text-secondary)]">
                  Measured in active builders, open-source repositories, campus
                  workshops, and national finishes.
                </p>

                <div className="mt-8 grid grid-cols-2 gap-x-8 gap-y-7">
                  {STATS.map((stat) => (
                    <div
                      key={stat.label}
                      className="pt-4 border-t border-[var(--border-strong)]"
                    >
                      <div className="font-display font-semibold text-4xl sm:text-[46px] leading-none tracking-[-0.03em] text-[var(--text-primary)] tabular-nums">
                        {stat.value}
                      </div>
                      <div className="mt-2.5 text-[13px] font-medium text-[var(--text-primary)]">
                        {stat.label}
                      </div>
                      <div className="mt-0.5 text-[12px] text-[var(--text-secondary)]">
                        {stat.detail}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="lg:col-span-7 min-h-[240px] lg:min-h-[420px]" />
            </div>
          </section>

          {/* CHAPTER 03 — EVENTS & BUILDS (SAT-03) */}
          <section
            id="work"
            ref={(el) => {
              sectionRefs.current[3] = el;
            }}
            className="min-h-screen snap-start snap-always flex items-center pt-24 pb-10 px-5 sm:px-10"
          >
            <div className="max-w-[1200px] w-full mx-auto grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
              <div className="lg:col-span-5">
                <p className="m-0 eyebrow text-[var(--accent)] mb-4">
                  03 · Events &amp; Builds
                </p>

                <h2 className="m-0 font-display font-semibold text-3xl sm:text-[44px] leading-[1.06] tracking-[-0.025em]">
                  What we host,
                  <span className="block font-medium text-[var(--secondary-display)] mt-1">
                    and what we ship.
                  </span>
                </h2>

                <div className="mt-7 py-4 px-4 rounded-lg border border-[var(--border-strong)] bg-[var(--surface)]">
                  <div className="flex items-center justify-between gap-2 font-mono-tech text-[10px] uppercase tracking-[0.14em]">
                    <span className="text-[var(--accent)]">Next Event</span>
                    <span className="text-[var(--text-secondary)]">
                      Jan 2027 · AB-1 Auditorium
                    </span>
                  </div>
                  <div className="mt-2 flex items-baseline justify-between gap-3">
                    <h3 className="m-0 text-[16px] font-semibold tracking-tight text-[var(--text-primary)]">
                      Applied AI &amp; Systems Sprint
                    </h3>
                    <a
                      href="#work"
                      className="shrink-0 inline-flex items-center gap-1 text-[12px] font-medium text-[var(--accent)] no-underline hover:underline"
                    >
                      DATUM Events <ArrowUpRight className="w-3.5 h-3.5" />
                    </a>
                  </div>
                </div>

                <div className="mt-6 border-t border-[var(--border-hairline)] divide-y divide-[var(--border-hairline)]">
                  {PROJECTS.map((proj) => (
                    <Link
                      key={proj.title}
                      href="/projects"
                      className="editorial-row group block py-3.5 px-2 -mx-2 rounded-md no-underline"
                    >
                      <div className="flex items-baseline justify-between gap-3">
                        <h3 className="m-0 text-[14px] font-semibold tracking-tight text-[var(--text-primary)] group-hover:text-[var(--accent)] transition-colors">
                          {proj.title}
                        </h3>
                        <ArrowUpRight className="w-3.5 h-3.5 shrink-0 text-[var(--text-muted)] group-hover:text-[var(--accent)] transition-colors" />
                      </div>
                      <p className="m-0 mt-1 text-[12.5px] leading-relaxed text-[var(--text-secondary)]">
                        {proj.desc}
                      </p>
                      <div className="mt-1.5 font-mono-tech text-[10px] text-[var(--text-muted)]">
                        {proj.stack}
                      </div>
                    </Link>
                  ))}
                </div>

                <div className="mt-5">
                  <Link href="/projects" className="link-arrow">
                    Explore full project archive{" "}
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </div>

              <div className="lg:col-span-7 min-h-[240px] lg:min-h-[420px]" />
            </div>
          </section>

          {/* CHAPTER 04 — PLACED SENIORS (LUNA · NATURAL SATELLITE) */}
          <section
            id="seniors"
            ref={(el) => {
              sectionRefs.current[4] = el;
            }}
            className="min-h-screen snap-start snap-always flex items-center pt-24 pb-10 px-5 sm:px-10"
          >
            <div className="max-w-[1200px] w-full mx-auto grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
              <div className="lg:col-span-5">
                <p className="m-0 eyebrow text-[var(--accent)] mb-4">
                  04 · Placed Seniors · Luna
                </p>

                <h2 className="m-0 font-display font-semibold text-3xl sm:text-[44px] leading-[1.06] tracking-[-0.025em]">
                  Those who stepped
                  <span className="block font-medium text-[var(--secondary-display)] mt-1">
                    beyond orbit.
                  </span>
                </h2>

                <p className="m-0 mt-4 text-[14px] leading-relaxed text-[var(--text-secondary)]">
                  Twelve DATUM alumni now engineering ML systems, data
                  platforms, and applied AI across industry teams.
                </p>

                <div className="mt-6 border-t border-[var(--border-strong)] divide-y divide-[var(--border-hairline)]">
                  {FEATURED_SENIORS.map((senior) => (
                    <Link
                      key={senior.id}
                      href={`/seniors?view=focus&senior=${senior.id}`}
                      className="editorial-row group py-2.5 px-2 -mx-2 rounded-md flex items-baseline justify-between gap-4 no-underline"
                    >
                      <div className="min-w-0">
                        <span className="text-[13.5px] font-medium text-[var(--text-primary)] group-hover:text-[var(--accent)] transition-colors">
                          {senior.name}
                        </span>
                        <span className="ml-2.5 text-[12px] text-[var(--text-muted)] hidden sm:inline">
                          {senior.role.split("·")[0].trim()}
                        </span>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <span className="font-mono-tech text-[10.5px] uppercase tracking-[0.12em] text-[var(--secondary-display)]">
                          {senior.company}
                        </span>
                        <ArrowUpRight className="w-3.5 h-3.5 text-[var(--text-muted)] group-hover:text-[var(--accent)] transition-colors" />
                      </div>
                    </Link>
                  ))}
                </div>

                <div className="mt-7 flex flex-wrap items-center gap-6">
                  <GooeyButton
                    label="Step onto the Moon"
                    href="/seniors?view=surface"
                    variant="accent"
                  />
                  <Link href="/seniors" className="link-arrow">
                    All 12 astronauts <ArrowUpRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </div>

              <div className="lg:col-span-7 min-h-[240px] lg:min-h-[420px]" />
            </div>
          </section>

          {/* CHAPTER 05 — COMMUNITY & JOIN (SAT-04) */}
          <section
            id="community"
            ref={(el) => {
              sectionRefs.current[5] = el;
            }}
            className="min-h-screen snap-start snap-always flex items-center pt-24 pb-10 px-5 sm:px-10"
          >
            <div className="max-w-[1200px] w-full mx-auto grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
              <div className="lg:col-span-6">
                <p className="m-0 eyebrow text-[var(--accent)] mb-4">
                  05 · Community &amp; Join
                </p>

                <h2 className="m-0 font-display font-semibold text-3xl sm:text-[44px] leading-[1.06] tracking-[-0.025em]">
                  Built by a legacy.
                  <span className="block font-medium text-[var(--secondary-display)] mt-1">
                    Open to the next cohort.
                  </span>
                </h2>

                <div className="mt-6 border-t border-[var(--border-strong)]">
                  <div className="grid grid-cols-12 py-2.5 border-b border-[var(--border-hairline)] font-mono-tech text-[9.5px] uppercase tracking-[0.16em] text-[var(--text-muted)]">
                    <div className="col-span-2">Year</div>
                    <div className="col-span-6">Milestone</div>
                    <div className="col-span-4 text-right">Result</div>
                  </div>
                  <div className="divide-y divide-[var(--border-hairline)]">
                    {ACHIEVEMENTS.map((row) => (
                      <div
                        key={row.milestone}
                        className="editorial-row grid grid-cols-12 py-3 text-[13px] items-baseline"
                      >
                        <div className="col-span-2 font-mono-tech text-[11px] text-[var(--text-secondary)]">
                          {row.year}
                        </div>
                        <div className="col-span-6 font-medium text-[var(--text-primary)] pr-2">
                          {row.milestone}
                        </div>
                        <div className="col-span-4 text-right font-mono-tech text-[11px] text-[var(--accent)]">
                          {row.placement}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="mt-5 pt-4 border-t border-[var(--border-hairline)] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="text-[12.5px] text-[var(--text-secondary)] leading-relaxed max-w-sm">
                    <span className="text-[var(--text-primary)] font-medium">
                      Senior mentorship
                    </span>{" "}
                    across Artificial Intelligence, Machine Learning, Data
                    Engineering, and Computer Vision.
                  </div>

                  <button
                    type="button"
                    className="shrink-0 inline-flex items-center gap-2.5 px-3.5 py-2 rounded-full border border-[var(--border-strong)] bg-[var(--surface)] text-[12px] font-medium text-[var(--text-primary)] hover:border-[var(--accent)] hover:text-[var(--accent)] transition-colors cursor-pointer"
                  >
                    <Play className="w-3 h-3 fill-current text-[var(--accent)]" />
                    2026 Highlights
                  </button>
                </div>

                <div className="mt-7 flex flex-wrap items-center gap-6">
                  <GooeyButton
                    label="Become a member"
                    href="mailto:datum@gla.ac.in"
                    variant="accent"
                  />
                  <Link href="/seniors?view=surface" className="link-arrow">
                    Meet placed seniors <ArrowUpRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </div>

              <div className="lg:col-span-6 min-h-[260px] lg:min-h-[440px]" />
            </div>
          </section>
        </main>

        <footer className="snap-end relative z-10 border-t border-[var(--border-hairline)] bg-[var(--surface-solid)] px-5 sm:px-10 pt-14 pb-9">
          <div className="max-w-[1200px] mx-auto">
            <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4">
              <DatumMark theme={theme} size={44} />
              <div className="font-display font-medium text-2xl sm:text-3xl tracking-[-0.02em] leading-tight text-[var(--text-secondary)] max-w-xl">
                DATUM — the club that ships from orbit.
              </div>
            </div>
            <div className="mt-8 pt-6 border-t border-[var(--border-hairline)] flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 font-mono-tech text-[11px] text-[var(--text-secondary)]">
              <span>Data Science Club · GLA University, Mathura</span>
              <div className="flex flex-wrap items-center gap-5">
                <Link
                  href="/team"
                  className="no-underline text-inherit hover:text-[var(--accent)] transition-colors"
                >
                  Team
                </Link>
                <Link
                  href="/seniors"
                  className="no-underline text-inherit hover:text-[var(--accent)] transition-colors"
                >
                  Placed Seniors
                </Link>
                <Link
                  href="/projects"
                  className="no-underline text-inherit hover:text-[var(--accent)] transition-colors"
                >
                  Projects
                </Link>
                <Link
                  href="/career-planner"
                  className="no-underline text-inherit hover:text-[var(--accent)] transition-colors"
                >
                  Career Planner
                </Link>
                <a
                  href="mailto:datum@gla.ac.in"
                  className="no-underline text-inherit hover:text-[var(--accent)] transition-colors"
                >
                  datum@gla.ac.in
                </a>
                <a
                  href="https://www.gla.ac.in"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="no-underline text-inherit hover:text-[var(--accent)] transition-colors"
                >
                  gla.ac.in
                </a>
              </div>
            </div>
          </div>
        </footer>
      </div>
    </div>
  );
}