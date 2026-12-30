"use client";

import React, { Suspense, useCallback, useEffect, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import { ArrowLeft, ArrowUpRight, X } from "lucide-react";
import SiteHeader from "@/components/SiteHeader";
import TeamOrbitalCanvas, { TeamStage } from "@/components/TeamOrbitalCanvas";
import { useTheme } from "@/components/ThemeProvider";
import { LEADERSHIP, TEAMS } from "@/lib/teamData";

function GithubIcon({ className = "w-3.5 h-3.5" }: { className?: string }) {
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

function TeamExperience() {
  const { theme } = useTheme();
  const searchParams = useSearchParams();

  const [stage, setStage] = useState<TeamStage>("entering");
  const [selectedTeam, setSelectedTeam] = useState<number | null>(null);
  const [selectedLeader, setSelectedLeader] = useState<number | null>(null);
  const [enteredFrom, setEnteredFrom] = useState<"planetary" | "tree">(
    "planetary"
  );
  const [reducedMotion, setReducedMotion] = useState<boolean>(false);
  const [showcaseMode, setShowcaseMode] = useState<"graphic" | "moon">(
    "graphic"
  );

  const stageRef = useRef<TeamStage>("entering");
  const timerRefs = useRef<number[]>([]);
  const mountedRef = useRef<boolean>(false);

  stageRef.current = stage;

  const clearScheduled = useCallback(() => {
    timerRefs.current.forEach((id) => window.clearTimeout(id));
    timerRefs.current = [];
  }, []);

  const pushTeamUrl = useCallback(
    (mode: "orbit" | "tree" | "team", squadIdx: number | null = null) => {
      if (typeof window === "undefined") return;
      const params = new URLSearchParams();
      if (mode === "tree") {
        params.set("mode", "tree");
      } else if (mode === "team" && squadIdx !== null) {
        params.set("mode", "team");
        params.set("squad", TEAMS[squadIdx].id);
      }
      const query = params.toString();
      const nextUrl = query ? `/team?${query}` : "/team";
      const curUrl = window.location.pathname + window.location.search;
      if (curUrl !== nextUrl) {
        window.history.pushState(null, "", nextUrl);
      }
    },
    []
  );

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReducedMotion(mq.matches);
    const onChange = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    mq.addEventListener("change", onChange);
    return () => {
      mq.removeEventListener("change", onChange);
      clearScheduled();
    };
  }, [clearScheduled]);

  // Sync Chrome Back / Forward stepping with 3D orbital stages
  useEffect(() => {
    const mode = searchParams.get("mode");
    const squad = searchParams.get("squad");

    if (!mountedRef.current) {
      mountedRef.current = true;
      if (!mode) return; // Let initial entry glide play naturally on /team
    }

    clearScheduled();
    setSelectedLeader(null);

    if (mode === "team" && squad) {
      const idx = TEAMS.findIndex((t) => t.id === squad);
      if (idx >= 0) {
        if (stageRef.current === "tree") {
          setEnteredFrom("tree");
          setStage("collapsing_to_team");
          const t = window.setTimeout(
            () => {
              setSelectedTeam(idx);
              setShowcaseMode("graphic");
              setStage("team_focus");
            },
            reducedMotion ? 60 : 880
          );
          timerRefs.current.push(t);
        } else {
          setSelectedTeam(idx);
          setShowcaseMode("graphic");
          setStage("team_focus");
        }
        return;
      }
    }

    if (mode === "tree") {
      if (stageRef.current === "team_focus") {
        setSelectedTeam(null);
        setStage("returning_to_tree");
        const t = window.setTimeout(
          () => {
            setStage("tree");
          },
          reducedMotion ? 60 : 980
        );
        timerRefs.current.push(t);
      } else {
        setSelectedTeam(null);
        setStage("tree");
      }
      return;
    }

    // Default /team -> Planetary mode
    if (stageRef.current !== "entering") {
      setSelectedTeam(null);
      setStage("planetary");
    }
  }, [clearScheduled, reducedMotion, searchParams]);

  const handleEntryComplete = useCallback(() => {
    setStage((prev) => (prev === "entering" ? "planetary" : prev));
  }, []);

  const handleEnterTree = useCallback(() => {
    clearScheduled();
    setSelectedLeader(null);
    setSelectedTeam(null);
    setStage("tree");
    pushTeamUrl("tree");
  }, [clearScheduled, pushTeamUrl]);

  const handleCollapseToPlanet = useCallback(() => {
    clearScheduled();
    setSelectedLeader(null);
    setSelectedTeam(null);
    setStage("planetary");
    pushTeamUrl("orbit");
  }, [clearScheduled, pushTeamUrl]);

  const handleSelectTeam = useCallback(
    (index: number) => {
      clearScheduled();
      setSelectedLeader(null);

      if (stageRef.current === "tree") {
        setEnteredFrom("tree");
        setStage("collapsing_to_team");
        pushTeamUrl("team", index);
        const t = window.setTimeout(
          () => {
            setSelectedTeam(index);
            setShowcaseMode("graphic");
            setStage("team_focus");
          },
          reducedMotion ? 60 : 880
        );
        timerRefs.current.push(t);
      } else {
        if (stageRef.current === "planetary") setEnteredFrom("planetary");
        setSelectedTeam(index);
        setShowcaseMode("graphic");
        setStage("team_focus");
        pushTeamUrl("team", index);
      }
    },
    [clearScheduled, pushTeamUrl, reducedMotion]
  );

  const handleBack = useCallback(() => {
    clearScheduled();
    setSelectedTeam(null);
    setSelectedLeader(null);

    if (enteredFrom === "tree") {
      setStage("returning_to_tree");
      pushTeamUrl("tree");
      const t = window.setTimeout(
        () => {
          setStage("tree");
        },
        reducedMotion ? 60 : 980
      );
      timerRefs.current.push(t);
    } else {
      setStage("planetary");
      pushTeamUrl("orbit");
    }
  }, [clearScheduled, enteredFrom, pushTeamUrl, reducedMotion]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      if (selectedLeader !== null) {
        setSelectedLeader(null);
      } else if (stage === "team_focus") {
        handleBack();
      } else if (stage === "tree") {
        handleCollapseToPlanet();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [handleBack, handleCollapseToPlanet, selectedLeader, stage]);

  const activeTeam = selectedTeam !== null ? TEAMS[selectedTeam] : null;
  const activeLeader =
    selectedLeader !== null ? LEADERSHIP[selectedLeader] : null;

  const showPlanetaryHeader =
    stage === "planetary" ||
    stage === "collapsing_to_team" ||
    stage === "returning_to_tree";

  return (
    <div className="relative h-screen w-screen overflow-hidden bg-[var(--bg)] text-[var(--text-primary)] selection:bg-[var(--accent)] selection:text-[var(--accent-contrast)]">
      <TeamOrbitalCanvas
        stage={stage}
        selectedTeam={selectedTeam}
        selectedLeader={selectedLeader}
        theme={theme}
        reducedMotion={reducedMotion}
        onEntryComplete={handleEntryComplete}
        onEnterTree={handleEnterTree}
        onCollapseToPlanet={handleCollapseToPlanet}
        onSelectTeam={handleSelectTeam}
        onSelectLeader={setSelectedLeader}
        onShowcaseCycleChange={setShowcaseMode}
      />

      <div className="noise-overlay" aria-hidden="true" />
      <div className="vignette" aria-hidden="true" />

      <SiteHeader />

      {/* Minimal Top-Left Title in Planetary Mode */}
      <div
        className="fixed top-20 left-0 right-0 z-20 pointer-events-none px-5 sm:px-10 pt-4 transition-all duration-700 ease-out"
        style={{
          opacity: showPlanetaryHeader ? 1 : 0,
          transform: showPlanetaryHeader ? "translateY(0)" : "translateY(-8px)",
        }}
      >
        <div className="max-w-[1320px] mx-auto">
          <div className="eyebrow text-[var(--accent)]">ORBIT // 02 COUNCIL</div>
          <h1 className="m-0 mt-1.5 font-display text-2xl sm:text-4xl font-semibold tracking-tight leading-none">
            DATUM Crew
          </h1>
        </div>
      </div>

      {/* Whisper-Quiet Gesture Hint */}
      <div
        className="fixed inset-x-0 bottom-5 z-20 px-5 pointer-events-none text-center transition-opacity duration-700 ease-out"
        style={{
          opacity: stage === "planetary" || stage === "tree" ? 0.68 : 0,
        }}
      >
        <span className="font-mono-tech text-[10px] uppercase tracking-[0.2em] text-[var(--text-secondary)]">
          {stage === "tree"
            ? "Select a leader or squad · Hold anywhere to return to orbit"
            : "Hold the planet to unfold hierarchy · Hover a moon to inspect"}
        </span>
      </div>

      {/* Executive Profile Drawer (President, Vice President, General Manager) */}
      {stage === "tree" && activeLeader && (
        <div
          data-leader-card="true"
          className="fixed bottom-12 left-1/2 -translate-x-1/2 z-30 w-[calc(100%-2.5rem)] max-w-md transition-all duration-300 ease-out"
        >
          <div className="border-t-2 border-t-[var(--accent)] border-x border-b border-[var(--border-hairline)] bg-[var(--surface-solid)]/95 backdrop-blur-md p-5 shadow-2xl">
            <div className="flex items-start justify-between gap-4">
              <div>
                <div className="font-mono-tech text-[10px] uppercase tracking-[0.16em] text-[var(--accent)]">
                  {activeLeader.title}
                </div>
                <h2 className="m-0 mt-1 font-display text-xl font-semibold tracking-tight">
                  {activeLeader.name}
                </h2>
              </div>

              <button
                type="button"
                onClick={() => setSelectedLeader(null)}
                aria-label="Close leadership card"
                className="bg-transparent border-0 p-1 text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="m-0 mt-3 text-[13.5px] leading-relaxed text-[var(--text-secondary)]">
              {activeLeader.bio}
            </p>

            <div className="mt-4 pt-3 border-t border-[var(--border-hairline)] flex items-center justify-between gap-3">
              <span className="text-[12px] text-[var(--text-muted)]">
                {activeLeader.focus}
              </span>
              <div className="flex items-center gap-3">
                {activeLeader.github && (
                  <a
                    href={activeLeader.github}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-[var(--text-secondary)] hover:text-[var(--accent)] transition-colors"
                  >
                    <GithubIcon />
                  </a>
                )}
                {activeLeader.linkedin && (
                  <a
                    href={activeLeader.linkedin}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-[var(--text-secondary)] hover:text-[var(--accent)] transition-colors"
                  >
                    <LinkedinIcon />
                  </a>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Individual Team Focus View (Right Studio-Credits Roster) */}
      <div
        data-team-panel="true"
        className="fixed inset-0 z-20 pointer-events-none pt-16 transition-all duration-700 ease-out"
        style={{
          opacity: stage === "team_focus" && activeTeam ? 1 : 0,
          transform:
            stage === "team_focus" && activeTeam
              ? "translateY(0)"
              : "translateY(12px)",
        }}
      >
        {activeTeam && (
          <>
            <div
              aria-hidden="true"
              className="hidden lg:block fixed inset-y-0 right-0 w-[56%] pointer-events-none"
              style={{
                background:
                  "linear-gradient(to left, var(--bg) 42%, color-mix(in srgb, var(--bg) 72%, transparent) 72%, transparent 100%)",
              }}
            />

            <div className="relative max-w-[1320px] mx-auto h-full px-6 sm:px-10 grid grid-cols-1 lg:grid-cols-12 items-stretch">
              <div className="hidden lg:flex lg:col-span-6 flex-col justify-end items-start pb-7 pointer-events-none">
                <div className="font-mono-tech text-[10px] uppercase tracking-[0.2em] text-[var(--text-muted)] flex items-center gap-2">
                  <span className="w-1.5 h-1.5 rounded-full bg-[var(--accent)]" />
                  <span>
                    {showcaseMode === "graphic"
                      ? activeTeam.graphicName
                      : activeTeam.moonName}
                  </span>
                </div>
              </div>

              <div
                className={`lg:col-span-6 lg:pl-12 h-full flex flex-col justify-between py-7 sm:py-9 overflow-y-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden ${
                  stage === "team_focus"
                    ? "pointer-events-auto"
                    : "pointer-events-none"
                }`}
              >
                <div className="max-w-[520px] w-full lg:ml-auto">
                  <div className="flex items-center justify-between gap-4">
                    <button
                      type="button"
                      onClick={handleBack}
                      className="inline-flex items-center gap-2 text-[13px] font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] bg-transparent border-0 p-0 cursor-pointer transition-colors"
                    >
                      <ArrowLeft className="w-3.5 h-3.5" />
                      Back
                    </button>

                    <span className="font-mono-tech text-[11px] text-[var(--text-muted)] tabular-nums">
                      {(activeTeam.index + 1).toString().padStart(2, "0")} / 05
                    </span>
                  </div>

                  <div className="mt-7">
                    <h1 className="m-0 font-display text-3xl sm:text-[44px] font-semibold leading-[1.04] tracking-[-0.03em] text-[var(--text-primary)]">
                      {activeTeam.name}
                    </h1>
                    <p className="m-0 mt-3 text-[14.5px] leading-[1.6] text-[var(--text-secondary)] max-w-[46ch]">
                      {activeTeam.mission}
                    </p>
                  </div>

                  <div className="mt-9">
                    <div className="text-[11px] font-medium uppercase tracking-[0.14em] text-[var(--text-muted)] pb-2.5 border-b border-[var(--border-strong)]">
                      Co-Heads
                    </div>

                    <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-5">
                      {activeTeam.coHeads.map((lead) => (
                        <div key={lead.id} className="group">
                          <div className="flex items-baseline justify-between gap-2">
                            <h2 className="m-0 text-[16px] font-semibold tracking-tight text-[var(--text-primary)]">
                              {lead.name}
                            </h2>
                            <div className="flex items-center gap-2.5">
                              {lead.github && (
                                <a
                                  href={lead.github}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  aria-label={`${lead.name} GitHub`}
                                  className="text-[var(--text-muted)] hover:text-[var(--accent)] transition-colors"
                                >
                                  <GithubIcon className="w-3.5 h-3.5" />
                                </a>
                              )}
                              {lead.linkedin && (
                                <a
                                  href={lead.linkedin}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  aria-label={`${lead.name} LinkedIn`}
                                  className="text-[var(--text-muted)] hover:text-[var(--accent)] transition-colors"
                                >
                                  <LinkedinIcon className="w-3.5 h-3.5" />
                                </a>
                              )}
                            </div>
                          </div>
                          <p className="m-0 mt-1 text-[13px] leading-snug text-[var(--text-secondary)]">
                            {lead.specialty}
                          </p>
                          <div className="mt-1 text-[11.5px] text-[var(--text-muted)]">
                            {lead.year}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="mt-9">
                    <div className="text-[11px] font-medium uppercase tracking-[0.14em] text-[var(--text-muted)] pb-2.5 border-b border-[var(--border-hairline)]">
                      Members
                    </div>

                    <div className="divide-y divide-[var(--border-hairline)]">
                      {activeTeam.members.map((m) => (
                        <div
                          key={m.id}
                          className="py-3 flex items-baseline justify-between gap-4 group"
                        >
                          <span className="text-[14px] font-medium text-[var(--text-primary)] shrink-0">
                            {m.name}
                          </span>
                          <div className="flex items-baseline gap-2.5 min-w-0">
                            <span className="text-[12.5px] text-[var(--text-secondary)] truncate text-right">
                              {m.specialty}
                            </span>
                            {m.github && (
                              <a
                                href={m.github}
                                target="_blank"
                                rel="noopener noreferrer"
                                aria-label={`${m.name} GitHub`}
                                className="text-[var(--text-muted)] hover:text-[var(--accent)] shrink-0 transition-colors"
                              >
                                <ArrowUpRight className="w-3.5 h-3.5" />
                              </a>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="max-w-[520px] w-full lg:ml-auto pt-8 mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-[var(--border-hairline)]">
                  {TEAMS.map((t, i) => {
                    const isCurrent = i === selectedTeam;
                    return (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => handleSelectTeam(i)}
                        className={`text-[12px] bg-transparent border-0 p-0 cursor-pointer transition-colors ${
                          isCurrent
                            ? "text-[var(--accent)] font-medium"
                            : "text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                        }`}
                      >
                        {t.shortName}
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

export default function TeamPage() {
  return (
    <Suspense fallback={<div className="h-screen w-screen bg-[var(--bg)]" />}>
      <TeamExperience />
    </Suspense>
  );
}