"use client";

import React from "react";
import { ArrowUpRight } from "lucide-react";

interface GooeyButtonProps {
  label: string;
  href?: string;
  onClick?: () => void;
  variant?: "accent" | "solid";
  external?: boolean;
}

export function GooeyButton({
  label,
  href,
  onClick,
  variant = "accent",
  external = false,
}: GooeyButtonProps) {
  const isAccent = variant === "accent";

  const classes = `group inline-flex items-center gap-2 px-6 py-3 rounded-full text-sm font-semibold tracking-tight cursor-pointer select-none transition-all duration-200 hover:-translate-y-0.5 ${
    isAccent
      ? "bg-[var(--accent)] text-[var(--accent-contrast)] hover:brightness-110"
      : "bg-[var(--btn-bg)] text-[var(--btn-text)] hover:opacity-90"
  }`;

  const content = (
    <>
      {label}
      <ArrowUpRight className="w-4 h-4 stroke-[2.2] transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
    </>
  );

  if (href) {
    return (
      <a
        href={href}
        target={external ? "_blank" : undefined}
        rel={external ? "noopener noreferrer" : undefined}
        className={classes}
      >
        {content}
      </a>
    );
  }

  return (
    <button type="button" onClick={onClick} className={`${classes} border-0`}>
      {content}
    </button>
  );
}

interface StatusPillProps {
  label: string;
  active?: boolean;
}

export function StatusPill({ label, active = false }: StatusPillProps) {
  return (
    <span
      className={`inline-flex items-center gap-2 font-mono-tech text-[10px] uppercase tracking-[0.18em] ${
        active ? "text-[var(--accent)]" : "text-[var(--text-secondary)]"
      }`}
    >
      <span
        className={`w-1 h-1 rounded-full ${
          active ? "bg-[var(--accent)]" : "bg-[var(--text-secondary)] opacity-60"
        }`}
      />
      {label}
    </span>
  );
}

interface RadialGaugeProps {
  label: string;
  value: string;
  sublabel: string;
  percent: number;
}

export function RadialGauge({
  label,
  value,
  sublabel,
  percent,
}: RadialGaugeProps) {
  const radius = 58;
  const circumference = Math.PI * radius;
  const dashOffset =
    circumference - (Math.min(Math.max(percent, 5), 100) / 100) * circumference;

  return (
    <div className="glass-panel rounded-xl p-5 flex flex-col justify-between">
      <div className="flex items-center justify-between gap-2 mb-3">
        <span className="font-mono-tech text-[10px] uppercase tracking-[0.16em] text-[var(--text-secondary)]">
          {label}
        </span>
        <span className="inline-flex items-center gap-1.5 font-mono-tech text-[9px] uppercase tracking-[0.14em] text-[var(--accent)]">
          <span className="w-1 h-1 rounded-full bg-[var(--accent)]" />
          Live API
        </span>
      </div>

      <div className="relative flex flex-col items-center pt-1">
        <svg
          viewBox="0 0 140 82"
          className="w-full max-w-[168px] overflow-visible"
          aria-hidden="true"
        >
          <path
            d="M 12 72 A 58 58 0 0 1 128 72"
            fill="none"
            stroke="var(--border-hairline)"
            strokeWidth="7"
            strokeLinecap="round"
          />
          <path
            d="M 12 72 A 58 58 0 0 1 128 72"
            fill="none"
            stroke="var(--accent)"
            strokeWidth="7"
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={dashOffset}
            className="transition-all duration-700"
          />
        </svg>

        <div className="-mt-8 text-center">
          <div className="text-2xl sm:text-[28px] font-semibold tracking-tight text-[var(--text-primary)]">
            {value}
          </div>
          <div className="font-mono-tech text-[10px] uppercase tracking-[0.16em] text-[var(--text-secondary)] mt-0.5">
            {sublabel}
          </div>
        </div>
      </div>
    </div>
  );
}