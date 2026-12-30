"use client";

import React, { Suspense, useCallback, useEffect, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import { ArrowLeft, ArrowUpRight, ChevronLeft, ChevronRight } from "lucide-react";
import SiteHeader from "@/components/SiteHeader";
import SeniorsLunarCanvas, { SeniorsView } from "@/components/SeniorsLunarCanvas";
import { useTheme } from "@/components/ThemeProvider";
import { PLACED_SENIORS, SeniorProfile } from "@/lib/seniorsData";

function LinkedinIcon({ className = "w-3.5 h-3.5" }: { className?: string }) {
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
      <path d="M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-2-2 2 2 0 0 0-2 2v7h-4v-7a6 6 0 0 1 6-6z" />
      <rect width="4" height="12" x="2" y="9" />
      <circle cx="4" cy="4" r="2" />
    </svg>
  );
}

/**
 * Editorial Portrait Frame:
 * Renders the senior's real photo from /public/seniors/ when available,
 * or a crisp Swiss-editorial typographic portrait plate when no image is added yet.
 */
function SeniorPortrait({ senior }: { senior: SeniorProfile }) {
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    setImgFailed(false);
  }, [senior.id]);

  const showImg = Boolean(senior.photo) && !imgFailed;

  return (
    <div className="relative w-28 sm:w-32 aspect-[4/5] shrink-0 overflow-hidden border border-[var(--border-strong)] bg-[var(--surface-elevated)]">
      {/* Subtle architectural corner ticks */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute top-1.5 left-1.5 z-10 w-2 h-2 border-t border-l border-[var(--accent)]"
      />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute bottom-1.5 right-1.5 z-10 w-2 h-2 border-b border-r border-[var(--accent)]"
      />

      {showImg ? (
        <img
          src={senior.photo}
          alt={senior.name}
          onError={() => setImgFailed(true)}
          className="w-full h-full object-cover object-top block"
        />
      ) : (
        <div className="relative w-full h-full flex flex-col justify-between p-3">
          {/* Subtle architectural dot grid */}
          <svg
            viewBox="0 0 120 150"
            className="pointer-events-none absolute inset-0 w-full h-full opacity-40"
            aria-hidden="true"
          >
            <defs>
              <pattern
                id={`sr-plate-${senior.id}`}
                width="12"
                height="12"
                patternUnits="userSpaceOnUse"
              >
                <circle
                  cx="2"
                  cy="2"
                  r="0.9"
                  fill="var(--text-secondary)"
                  fillOpacity="0.28"
                />
              </pattern>
            </defs>
            <rect width="120" height="150" fill={`url(#sr-plate-${senior.id})`} />
            <circle
              cx="60"
              cy="76"
              r="34"
              fill="none"
              stroke="var(--accent)"
              strokeOpacity="0.25"
              strokeWidth="1"
              strokeDasharray="2 4"
            />
          </svg>

          <span className="relative z-10 font-mono-tech text-[8.5px] uppercase tracking-[0.16em] text-[var(--text-muted)]">
            {senior.callsign}
          </span>

          <div className="relative z-10 font-display text-3xl font-semibold tracking-tight text-[var(--text-primary)] leading-none">
            {senior.initials}
          </div>

          <span className="relative z-10 font-mono-tech text-[8.5px] uppercase tracking-[0.14em] text-[var(--accent)]">
            {senior.batch.replace("Class of ", "'")}
          </span>
        </div>
      )}
    </div>
  );
}

function SeniorsExperience() {
  const { theme } = useTheme();
  const searchParams = useSearchParams();

  const [view, setView] = useState<SeniorsView>("orbit");
  const [selectedSenior, setSelectedSenior] = useState<number | null>(null);
  const [reducedMotion, setReducedMotion] = useState<boolean>(false);

  const scrollShellRef = useRef<HTMLDivElement | null>(null);
  const surfaceSectionRef = useRef<HTMLElement | null>(null);
  const orbitSectionRef = useRef<HTMLElement | null>(null);
  const scrollProgressRef = useRef<number>(0);
  const viewRef = useRef<SeniorsView>("orbit");
  const programmaticScrollRef = useRef<boolean>(false);

  viewRef.current = view;

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReducedMotion(mq.matches);
    const onChange = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  const pushStepUrl = useCallback(
    (nextView: SeniorsView, seniorIdx: number | null = null) => {
      if (typeof window === "undefined") return;
      const params = new URLSearchParams();
      if (nextView === "surface") {
        params.set("view", "surface");
      } else if (nextView === "focus" && seniorIdx !== null) {
        params.set("view", "focus");
        params.set("senior", PLACED_SENIORS[seniorIdx].id);
      }
      const query = params.toString();
      const targetUrl = query ? `/seniors?${query}` : "/seniors";
      const currentUrl = window.location.pathname + window.location.search;
      if (currentUrl !== targetUrl) {
        window.history.pushState(null, "", targetUrl);
      }
    },
    []
  );

  const scrollToStage = useCallback(
    (target: "orbit" | "surface", smooth = true) => {
      const el =
        target === "surface" ? surfaceSectionRef.current : orbitSectionRef.current;
      if (!el) return;
      programmaticScrollRef.current = true;
      el.scrollIntoView({
        behavior: reducedMotion || !smooth ? "auto" : "smooth",
        block: "start",
      });
      window.setTimeout(() => {
        programmaticScrollRef.current = false;
      }, 650);
    },
    [reducedMotion]
  );

  // Sync React state directly from URL query params (drives Chrome Back / Forward stepping)
  useEffect(() => {
    const urlView = searchParams.get("view");
    const seniorParam = searchParams.get("senior");

    if (urlView === "focus" && seniorParam) {
      const idx = PLACED_SENIORS.findIndex((s) => s.id === seniorParam);
      if (idx >= 0) {
        setSelectedSenior(idx);
        setView("focus");
        scrollProgressRef.current = 1;
        scrollToStage("surface", false);
        return;
      }
    }

    if (urlView === "surface") {
      setSelectedSenior(null);
      setView("surface");
      scrollProgressRef.current = 1;
      scrollToStage("surface", true);
      return;
    }

    setSelectedSenior(null);
    setView("orbit");
    scrollProgressRef.current = 0;
    scrollToStage("orbit", true);
  }, [searchParams, scrollToStage]);

  // Listen to vertical scroll to drive Moon -> Lunar Horizon + 12 Astronauts smoothly
  useEffect(() => {
    const shell = scrollShellRef.current;
    if (!shell) return;

    let rafId = 0;

    const handleScroll = () => {
      cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(() => {
        if (viewRef.current === "focus") return;
        const maxScroll = Math.max(shell.scrollHeight - shell.clientHeight, 1);
        const p = Math.min(Math.max(shell.scrollTop / maxScroll, 0), 1);
        scrollProgressRef.current = p;

        if (programmaticScrollRef.current) return;

        if (p >= 0.72 && viewRef.current === "orbit") {
          setView("surface");
          pushStepUrl("surface");
        } else if (p <= 0.25 && viewRef.current === "surface") {
          setView("orbit");
          pushStepUrl("orbit");
        }
      });
    };

    shell.addEventListener("scroll", handleScroll, { passive: true });
    return () => {
      cancelAnimationFrame(rafId);
      shell.removeEventListener("scroll", handleScroll);
    };
  }, [pushStepUrl]);

  const handleDescendToSurface = useCallback(() => {
    setSelectedSenior(null);
    setView("surface");
    pushStepUrl("surface");
    scrollToStage("surface", true);
  }, [pushStepUrl, scrollToStage]);

  const handleSelectSenior = useCallback(
    (index: number) => {
      setSelectedSenior(index);
      setView("focus");
      scrollProgressRef.current = 1;
      pushStepUrl("focus", index);
    },
    [pushStepUrl]
  );

  const handleBackToGroup = useCallback(() => {
    setSelectedSenior(null);
    setView("surface");
    pushStepUrl("surface");
  }, [pushStepUrl]);

  // Keyboard navigation: Escape returns to group photo; Left/Right step across the 12 seniors
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (view !== "focus" || selectedSenior === null) return;
      if (e.key === "Escape") {
        handleBackToGroup();
      } else if (e.key === "ArrowRight") {
        handleSelectSenior((selectedSenior + 1) % PLACED_SENIORS.length);
      } else if (e.key === "ArrowLeft") {
        handleSelectSenior(
          (selectedSenior - 1 + PLACED_SENIORS.length) % PLACED_SENIORS.length
        );
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [handleBackToGroup, handleSelectSenior, selectedSenior, view]);

  const activeSenior =
    selectedSenior !== null ? PLACED_SENIORS[selectedSenior] : null;

  return (
    <div className="relative h-screen w-screen overflow-hidden bg-[var(--bg)] text-[var(--text-primary)] selection:bg-[var(--accent)] selection:text-[var(--accent-contrast)]">
      {/* Fullscreen 3D Moon -> Lunar Surface + 12 Posed Astronauts */}
      <SeniorsLunarCanvas
        view={view}
        scrollProgressRef={scrollProgressRef}
        selectedSenior={selectedSenior}
        theme={theme}
        reducedMotion={reducedMotion}
        onSelectSenior={handleSelectSenior}
        onDescendToSurface={handleDescendToSurface}
      />

      <div className="noise-overlay" aria-hidden="true" />
      <div className="vignette" aria-hidden="true" />

      <SiteHeader />

      {/* =========================================================
          2-STAGE SCROLL SHELL (Stage 0: Moon Orbit -> Stage 1: 12 Astronauts)
          Disabled while inspecting a single astronaut so focus stays locked
          ========================================================= */}
      <div
        ref={scrollShellRef}
        className={`snap-shell relative z-10 h-screen w-full snap-y snap-mandatory scroll-smooth ${
          view === "focus"
            ? "overflow-hidden pointer-events-none"
            : "overflow-y-auto pointer-events-auto"
        }`}
      >
        {/* STAGE 00 — LUNAR ORBIT */}
        <section
          ref={orbitSectionRef}
          className="relative h-screen snap-start snap-always flex flex-col justify-between pt-24 pb-8 px-5 sm:px-10 pointer-events-none"
        >
          <div className="max-w-[1320px] w-full mx-auto flex items-start justify-between gap-4">
            <div>
              <div className="eyebrow text-[var(--accent)]">
                LUNA // PLACED SENIORS
              </div>
              <h1 className="m-0 mt-2 font-display text-3xl sm:text-5xl font-semibold tracking-[-0.03em] leading-[1.03]">
                Those who
                <span className="block font-medium text-[var(--secondary-display)] mt-1">
                  stepped beyond orbit.
                </span>
              </h1>
              <p className="m-0 mt-3 text-[13.5px] leading-relaxed text-[var(--text-secondary)] max-w-sm">
                Twelve DATUM alumni now engineering ML systems, data platforms,
                and applied AI across industry teams.
              </p>
            </div>

            <div className="hidden sm:block text-right font-mono-tech text-[10px] uppercase tracking-[0.16em] text-[var(--text-muted)]">
              <div>12 Placed Alumni</div>
              <div className="text-[var(--text-secondary)] mt-1">
                2024 – 2025 Cohorts
              </div>
            </div>
          </div>

          <div className="flex flex-col items-center gap-2.5">
            <button
              type="button"
              onClick={handleDescendToSurface}
              className="pointer-events-auto font-mono-tech text-[9.5px] uppercase tracking-[0.22em] text-[var(--text-secondary)] hover:text-[var(--accent)] bg-transparent border-0 p-0 cursor-pointer transition-colors"
            >
              Scroll to descend to the lunar ridge
            </button>
            <span className="scroll-line" aria-hidden="true" />
          </div>
        </section>

        {/* STAGE 01 — LUNAR SURFACE GROUP PHOTO (12 ASTRONAUTS) */}
        <section
          ref={surfaceSectionRef}
          className="relative h-screen snap-start snap-always flex flex-col justify-between pt-24 pb-6 px-5 sm:px-10 pointer-events-none"
        >
          <div
            className="max-w-[1320px] w-full mx-auto flex items-start justify-between gap-4 transition-opacity duration-500"
            style={{ opacity: view === "surface" ? 1 : 0 }}
          >
            <div>
              <div className="eyebrow text-[var(--accent)]">
                SURFACE // TRANQUILITY RIDGE
              </div>
              <h2 className="m-0 mt-1.5 font-display text-2xl sm:text-3xl font-semibold tracking-tight leading-none">
                Placed Seniors
              </h2>
            </div>

            <div className="hidden sm:block text-right font-mono-tech text-[10px] uppercase tracking-[0.16em] text-[var(--text-secondary)]">
              <div>12 Astronauts · Group Portrait</div>
              <div className="text-[var(--accent)] mt-1">
                Hover an astronaut · Click to inspect
              </div>
            </div>
          </div>

          <div
            className="text-center transition-opacity duration-500"
            style={{ opacity: view === "surface" ? 0.68 : 0 }}
          >
            <span className="font-mono-tech text-[10px] uppercase tracking-[0.2em] text-[var(--text-secondary)]">
              Hover any astronaut to identify · Click to zoom in
            </span>
          </div>
        </section>
      </div>

      {/* =========================================================
          STAGE 02 — SINGLE ASTRONAUT FOCUS DOSSIER
          Left Half: Open for the zoomed-in 3D Astronaut
          Right Half: Editorial Dossier (Photo, Name, Company, LinkedIn)
          ========================================================= */}
      <div
        data-senior-panel="true"
        className="fixed inset-0 z-20 pointer-events-none pt-16 transition-all duration-700 ease-out"
        style={{
          opacity: view === "focus" && activeSenior ? 1 : 0,
          transform:
            view === "focus" && activeSenior
              ? "translateY(0)"
              : "translateY(14px)",
        }}
      >
        {activeSenior && (
          <>
            {/* Seamless atmospheric fade behind right dossier column */}
            <div
              aria-hidden="true"
              className="hidden lg:block fixed inset-y-0 right-0 w-[56%] pointer-events-none"
              style={{
                background:
                  "linear-gradient(to left, var(--bg) 44%, color-mix(in srgb, var(--bg) 72%, transparent) 74%, transparent 100%)",
              }}
            />

            <div className="relative max-w-[1320px] mx-auto h-full px-6 sm:px-10 grid grid-cols-1 lg:grid-cols-12 items-stretch">
              {/* Left Half: Open stage for zoomed astronaut */}
              <div className="hidden lg:flex lg:col-span-6 flex-col justify-end items-start pb-7 pointer-events-none">
                <div className="font-mono-tech text-[10px] uppercase tracking-[0.2em] text-[var(--text-muted)] flex items-center gap-2">
                  <span className="w-1.5 h-1.5 rounded-full bg-[var(--accent)]" />
                  <span>{activeSenior.callsign}</span>
                </div>
              </div>

              {/* Right Half: Minimal Matte Editorial Dossier */}
              <div
                className={`lg:col-span-6 lg:pl-12 h-full flex flex-col justify-between py-7 sm:py-10 overflow-y-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden ${
                  view === "focus" ? "pointer-events-auto" : "pointer-events-none"
                }`}
              >
                <div className="max-w-[500px] w-full lg:ml-auto my-auto">
                  {/* Top Bar: Quiet Back + Index + Step Arrows */}
                  <div className="flex items-center justify-between gap-4 pb-5 border-b border-[var(--border-hairline)]">
                    <button
                      type="button"
                      onClick={handleBackToGroup}
                      className="inline-flex items-center gap-2 text-[13px] font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] bg-transparent border-0 p-0 cursor-pointer transition-colors"
                    >
                      <ArrowLeft className="w-3.5 h-3.5" />
                      All 12 seniors
                    </button>

                    <div className="flex items-center gap-3">
                      <span className="font-mono-tech text-[11px] text-[var(--text-muted)] tabular-nums">
                        {(activeSenior.index + 1).toString().padStart(2, "0")} / 12
                      </span>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() =>
                            handleSelectSenior(
                              (activeSenior.index - 1 + PLACED_SENIORS.length) %
                                PLACED_SENIORS.length
                            )
                          }
                          aria-label="Previous senior"
                          className="w-7 h-7 rounded-full border border-[var(--border-hairline)] bg-transparent flex items-center justify-center text-[var(--text-secondary)] hover:border-[var(--accent)] hover:text-[var(--accent)] cursor-pointer transition-colors"
                        >
                          <ChevronLeft className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            handleSelectSenior(
                              (activeSenior.index + 1) % PLACED_SENIORS.length
                            )
                          }
                          aria-label="Next senior"
                          className="w-7 h-7 rounded-full border border-[var(--border-hairline)] bg-transparent flex items-center justify-center text-[var(--text-secondary)] hover:border-[var(--accent)] hover:text-[var(--accent)] cursor-pointer transition-colors"
                        >
                          <ChevronRight className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Portrait + Name + Placement */}
                  <div className="mt-8 flex items-start gap-5 sm:gap-6">
                    <SeniorPortrait senior={activeSenior} />

                    <div className="min-w-0 flex-1 pt-0.5">
                      <div className="font-mono-tech text-[10px] uppercase tracking-[0.18em] text-[var(--accent)]">
                        {activeSenior.batch} · {activeSenior.location}
                      </div>

                      <h1 className="m-0 mt-2 font-display text-3xl sm:text-[38px] font-semibold leading-[1.06] tracking-[-0.03em] text-[var(--text-primary)]">
                        {activeSenior.name}
                      </h1>

                      <div className="mt-4 pt-3.5 border-t border-[var(--border-strong)]">
                        <div className="font-mono-tech text-[9.5px] uppercase tracking-[0.16em] text-[var(--text-muted)]">
                          Placed at
                        </div>
                        <div className="mt-1 font-display text-xl sm:text-2xl font-semibold tracking-tight text-[var(--secondary-display)]">
                          {activeSenior.company}
                        </div>
                        <div className="mt-0.5 text-[13.5px] text-[var(--text-secondary)]">
                          {activeSenior.role}
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Concise Club Legacy Note */}
                  <p className="m-0 mt-7 text-[14px] leading-[1.65] text-[var(--text-secondary)]">
                    {activeSenior.note}
                  </p>

                  {/* Clean Editorial LinkedIn Action */}
                  <div className="mt-7 pt-5 border-t border-[var(--border-hairline)] flex items-center justify-between gap-4">
                    <a
                      href={activeSenior.linkedin}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="link-arrow inline-flex items-center gap-2"
                    >
                      <LinkedinIcon className="w-3.5 h-3.5 text-[var(--accent)]" />
                      Connect on LinkedIn
                      <ArrowUpRight className="w-3.5 h-3.5" />
                    </a>

                    <span className="font-mono-tech text-[10px] text-[var(--text-muted)]">
                      Use ← → keys
                    </span>
                  </div>
                </div>

                {/* Quiet Bottom 12-Index Strip (Jump directly to any astronaut) */}
                <div className="max-w-[500px] w-full lg:ml-auto pt-6 mt-6 border-t border-[var(--border-hairline)] flex flex-wrap items-center gap-x-4 gap-y-2">
                  {PLACED_SENIORS.map((s, i) => {
                    const current = i === selectedSenior;
                    return (
                      <button
                        key={s.id}
                        type="button"
                        onClick={() => handleSelectSenior(i)}
                        title={`${s.name} · ${s.company}`}
                        className={`font-mono-tech text-[11px] tabular-nums bg-transparent border-0 p-0 cursor-pointer transition-colors ${
                          current
                            ? "text-[var(--accent)] font-semibold"
                            : "text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                        }`}
                      >
                        {(i + 1).toString().padStart(2, "0")}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

export default function SeniorsPage() {
  return (
    <Suspense fallback={<div className="h-screen w-screen bg-[var(--bg)]" />}>
      <SeniorsExperience />
    </Suspense>
  );
}