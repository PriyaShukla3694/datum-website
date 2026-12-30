"use client";

import React from "react";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import SiteHeader from "@/components/SiteHeader";
import DatumMark from "@/components/DatumMark";
import { useTheme } from "@/components/ThemeProvider";

interface SubpageShellProps {
  /** e.g. "ORBIT // 02 CREW MANIFEST" */
  telemetry: string;
  /** Primary headline line */
  title: string;
  /** Secondary logo-indigo display line */
  subtitleAccent?: string;
  /** Short intro paragraph */
  description: string;
  /** Optional right-side header slot (live count, cohort summary, etc.) */
  headerAside?: React.ReactNode;
  children: React.ReactNode;
}

export default function SubpageShell({
  telemetry,
  title,
  subtitleAccent,
  description,
  headerAside,
  children,
}: SubpageShellProps) {
  const { theme } = useTheme();

  return (
    <div className="relative h-screen w-screen overflow-hidden bg-[var(--bg)] text-[var(--text-primary)] selection:bg-[var(--accent)] selection:text-[var(--accent-contrast)]">
      {/* Subtle film grain + theme-aware vignette */}
      <div className="noise-overlay" aria-hidden="true" />
      <div className="vignette" aria-hidden="true" />

      <SiteHeader />

      {/* Scrollable subpage shell (keeps Home's body overflow:hidden intact) */}
      <div className="snap-shell relative z-10 h-screen w-full overflow-y-auto scroll-smooth">
        {/* Editorial Orbital Hero Band */}
        <section className="hero-grid relative border-b border-[var(--border-hairline)] pt-28 pb-12 px-5 sm:px-10">
          {/* Ultra-light decorative orbital arc in upper-right corner */}
          <svg
            viewBox="0 0 420 260"
            className="pointer-events-none absolute right-0 top-16 w-[320px] sm:w-[420px] h-auto opacity-30 hidden md:block"
            aria-hidden="true"
          >
            <ellipse
              cx="340"
              cy="120"
              rx="220"
              ry="92"
              transform="rotate(-14 340 120)"
              fill="none"
              stroke="var(--accent)"
              strokeWidth="1"
              strokeOpacity="0.45"
            />
            <ellipse
              cx="340"
              cy="120"
              rx="155"
              ry="62"
              transform="rotate(12 340 120)"
              fill="none"
              stroke="var(--border-strong)"
              strokeWidth="1"
              strokeDasharray="3 5"
            />
            <circle cx="195" cy="96" r="3" fill="var(--accent)" />
          </svg>

          <div className="max-w-[1200px] mx-auto relative z-10">
            <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
              <div className="inline-flex items-center gap-3">
                <span className="w-1.5 h-1.5 rounded-full bg-[var(--accent)]" />
                <span className="eyebrow text-[var(--accent)]">{telemetry}</span>
              </div>

              <Link
                href="/"
                className="inline-flex items-center gap-1.5 font-mono-tech text-[10px] uppercase tracking-[0.16em] text-[var(--text-secondary)] hover:text-[var(--accent)] no-underline transition-colors"
              >
                <ArrowLeft className="w-3 h-3" />
                Back to orbital hub
              </Link>
            </div>

            <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
              <div className="max-w-2xl">
                <h1 className="m-0 font-display font-semibold text-4xl sm:text-5xl lg:text-[58px] leading-[1.03] tracking-[-0.03em]">
                  {title}
                  {subtitleAccent && (
                    <span className="block font-medium text-[var(--secondary-display)] mt-1">
                      {subtitleAccent}
                    </span>
                  )}
                </h1>

                <p className="m-0 mt-4 text-sm sm:text-[15px] leading-relaxed text-[var(--text-secondary)] max-w-xl">
                  {description}
                </p>
              </div>

              {headerAside && <div className="shrink-0">{headerAside}</div>}
            </div>
          </div>
        </section>

        {/* Main Page Content */}
        <main className="max-w-[1200px] mx-auto px-5 sm:px-10 py-12 sm:py-16">
          {children}
        </main>

        {/* Unified Editorial Footer */}
        <footer className="border-t border-[var(--border-hairline)] bg-[var(--surface-solid)] px-5 sm:px-10 py-10 mt-8">
          <div className="max-w-[1200px] mx-auto flex flex-col sm:flex-row items-start sm:items-center justify-between gap-5">
            <div className="flex items-center gap-3">
              <DatumMark theme={theme} size={32} />
              <div>
                <div className="font-display text-sm font-bold tracking-tight">
                  DATUM
                </div>
                <div className="font-mono-tech text-[10px] text-[var(--text-secondary)]">
                  Data Science Club · GLA University, Mathura
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-5 font-mono-tech text-[11px] text-[var(--text-secondary)]">
              <Link
                href="/"
                className="no-underline text-inherit hover:text-[var(--accent)] transition-colors"
              >
                Home
              </Link>
              <Link
                href="/team"
                className="no-underline text-inherit hover:text-[var(--accent)] transition-colors"
              >
                Team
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
            </div>
          </div>
        </footer>
      </div>
    </div>
  );
}