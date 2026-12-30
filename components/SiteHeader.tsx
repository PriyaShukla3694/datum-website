"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, Moon, Sun, X } from "lucide-react";
import DatumMark from "@/components/DatumMark";
import { useTheme } from "@/components/ThemeProvider";

const NAV_ROUTES = [
  { href: "/", index: "01", label: "Home" },
  { href: "/team", index: "02", label: "Team" },
  { href: "/seniors", index: "03", label: "Seniors" },
  { href: "/projects", index: "04", label: "Projects" },
  { href: "/career-planner", index: "05", label: "Career" },
] as const;

interface SiteHeaderProps {
  onLogoClick?: () => void;
  onJoinClick?: () => void;
}

export default function SiteHeader({
  onLogoClick,
  onJoinClick,
}: SiteHeaderProps) {
  const pathname = usePathname();
  const { theme, toggleTheme } = useTheme();
  const [mobileOpen, setMobileOpen] = useState(false);

  const isActive = (href: string) =>
    href === "/" ? pathname === "/" : pathname?.startsWith(href);

  return (
    <header className="header-bar fixed top-0 left-0 right-0 z-40 h-16 px-5 sm:px-10">
      <div className="max-w-[1320px] mx-auto h-full flex items-center justify-between gap-4">
        {pathname === "/" && onLogoClick ? (
          <button
            type="button"
            onClick={onLogoClick}
            className="flex items-center gap-2.5 text-left bg-transparent border-0 p-0 cursor-pointer"
          >
            <DatumMark theme={theme} size={34} />
            <div>
              <div className="font-display text-[15px] font-bold tracking-tight leading-none text-[var(--text-primary)]">
                DATUM
              </div>
              <div className="font-mono-tech text-[9px] uppercase tracking-[0.18em] text-[var(--text-secondary)] mt-1">
                GLA University
              </div>
            </div>
          </button>
        ) : (
          <Link
            href="/"
            className="flex items-center gap-2.5 text-left no-underline"
          >
            <DatumMark theme={theme} size={34} />
            <div>
              <div className="font-display text-[15px] font-bold tracking-tight leading-none text-[var(--text-primary)]">
                DATUM
              </div>
              <div className="font-mono-tech text-[9px] uppercase tracking-[0.18em] text-[var(--text-secondary)] mt-1">
                GLA University
              </div>
            </div>
          </Link>
        )}

        <nav className="hidden md:flex items-center gap-7" aria-label="Primary">
          {NAV_ROUTES.map((item) => {
            const active = isActive(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`text-[13px] font-medium tracking-tight no-underline relative py-1 transition-colors ${
                  active
                    ? "text-[var(--text-primary)]"
                    : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                }`}
              >
                <span className="font-mono-tech text-[9px] text-[var(--accent)] mr-1.5">
                  {item.index}
                </span>
                {item.label}
                {active && (
                  <span className="absolute left-0 right-0 -bottom-0.5 h-px bg-[var(--accent)]" />
                )}
              </Link>
            );
          })}
        </nav>

        <div className="flex items-center gap-2.5 sm:gap-3">
          <button
            type="button"
            onClick={toggleTheme}
            aria-label="Toggle light and dark theme"
            className="w-8 h-8 rounded-full border border-[var(--border-hairline)] bg-[var(--surface)] flex items-center justify-center text-[var(--text-primary)] hover:border-[var(--accent)] transition-colors cursor-pointer"
          >
            {theme === "dark" ? (
              <Sun className="w-3.5 h-3.5" />
            ) : (
              <Moon className="w-3.5 h-3.5" />
            )}
          </button>

          {pathname === "/" && onJoinClick ? (
            <button
              type="button"
              onClick={onJoinClick}
              className="hidden sm:inline-flex items-center px-4 py-2 rounded-full text-[12px] font-semibold tracking-tight bg-[var(--btn-bg)] text-[var(--btn-text)] hover:opacity-90 transition-opacity cursor-pointer border-0"
            >
              Join DATUM
            </button>
          ) : (
            <Link
              href="/#community"
              className="hidden sm:inline-flex items-center px-4 py-2 rounded-full text-[12px] font-semibold tracking-tight bg-[var(--btn-bg)] text-[var(--btn-text)] hover:opacity-90 transition-opacity no-underline"
            >
              Join DATUM
            </Link>
          )}

          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            aria-label={mobileOpen ? "Close menu" : "Open menu"}
            aria-expanded={mobileOpen}
            className="md:hidden w-8 h-8 rounded-full border border-[var(--border-hairline)] bg-[var(--surface)] flex items-center justify-center text-[var(--text-primary)] cursor-pointer"
          >
            {mobileOpen ? (
              <X className="w-4 h-4" />
            ) : (
              <Menu className="w-4 h-4" />
            )}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <nav
          aria-label="Mobile navigation"
          className="md:hidden absolute left-0 right-0 top-16 bg-[var(--surface-solid)] border-b border-[var(--border-hairline)] px-5 py-4 shadow-xl"
        >
          <div className="flex flex-col gap-1">
            {NAV_ROUTES.map((item) => {
              const active = isActive(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileOpen(false)}
                  className={`flex items-center justify-between px-3 py-2.5 rounded-lg text-sm font-medium no-underline transition-colors ${
                    active
                      ? "bg-[var(--accent-soft)] text-[var(--text-primary)]"
                      : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                  }`}
                >
                  <span>{item.label}</span>
                  <span className="font-mono-tech text-[10px] text-[var(--accent)]">
                    {item.index}
                  </span>
                </Link>
              );
            })}
          </div>
        </nav>
      )}
    </header>
  );
}