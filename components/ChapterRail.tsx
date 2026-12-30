"use client";

import React from "react";

export interface OrbitalChapter {
  id: string;
  index: string;
  label: string;
  telemetry: string;
  morphName: string;
}

interface ChapterRailProps {
  chapters: OrbitalChapter[];
  activeChapter: number;
  onSelect: (index: number) => void;
}

/**
 * Vesper-style chapter rail, refined: a single hairline track with
 * dots. Labels appear only for the active chapter or on hover.
 */
export function ChapterRail({
  chapters,
  activeChapter,
  onSelect,
}: ChapterRailProps) {
  return (
    <aside
      className="fixed right-6 sm:right-8 top-1/2 -translate-y-1/2 z-30 hidden md:block"
      aria-label="Orbital chapters"
    >
      <div className="relative flex flex-col gap-5">
        <span
          className="absolute right-[4px] top-2 bottom-2 w-px bg-[var(--border-hairline)]"
          aria-hidden="true"
        />
        {chapters.map((ch, idx) => {
          const isActive = idx === activeChapter;
          return (
            <button
              key={ch.id}
              type="button"
              onClick={() => onSelect(idx)}
              className="group relative flex items-center gap-3 bg-transparent border-0 cursor-pointer"
            >
              <span
                className={`font-mono-tech text-[10px] tracking-[0.14em] uppercase whitespace-nowrap transition-all duration-300 ${
                  isActive
                    ? "opacity-100 translate-x-0 text-[var(--text-primary)]"
                    : "opacity-0 translate-x-2 group-hover:opacity-70 group-hover:translate-x-0 text-[var(--text-secondary)]"
                }`}
              >
                {ch.index} · {ch.label}
              </span>
              <span
                className={`relative z-10 block rounded-full border transition-all duration-300 ${
                  isActive
                    ? "w-2.5 h-2.5 bg-[var(--accent)] border-[var(--accent)]"
                    : "w-2 h-2 bg-transparent border-[var(--border-strong)] group-hover:border-[var(--accent)]"
                }`}
              />
            </button>
          );
        })}
      </div>
    </aside>
  );
}