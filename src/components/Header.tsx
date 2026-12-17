"use client";

import Link from "next/link";
import { Disc3, Moon, Sun } from "lucide-react";
import { useTheme } from "./ThemeProvider";

export function Header() {
  const { theme, toggleTheme } = useTheme();

  return (
    <header className="sticky top-0 z-30 border-b border-[var(--crate-border)] bg-[var(--crate-bg)]/90 backdrop-blur-md">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3.5 sm:px-6">
        <Link
          href="/"
          className="group flex items-center gap-2.5 focus:outline-none"
        >
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[var(--crate-accent)] text-white shadow-sm transition-transform group-hover:rotate-12">
            <Disc3 className="h-5 w-5" />
          </span>
          <div className="flex flex-col">
            <span
              className="text-lg font-bold tracking-tight"
              style={{ fontFamily: "var(--font-display)" }}
            >
              Crate
            </span>
            <span className="hidden text-[11px] leading-none text-[var(--crate-text-muted)] sm:block">
              Free, licensed music with complete ID3 tags
            </span>
          </div>
        </Link>

        <button
          type="button"
          onClick={toggleTheme}
          aria-label={`Switch to ${theme === "dark" ? "light" : "dark"} mode`}
          className="inline-flex items-center gap-2 rounded-xl border border-[var(--crate-border)] bg-[var(--crate-surface)] px-3 py-2 text-xs font-medium text-[var(--crate-text)] transition hover:border-[var(--crate-accent)]/50 hover:bg-[var(--crate-surface-muted)]"
        >
          {theme === "dark" ? (
            <>
              <Sun className="h-4 w-4 text-amber-400" />
              <span className="hidden sm:inline">Light</span>
            </>
          ) : (
            <>
              <Moon className="h-4 w-4 text-[var(--crate-text-muted)]" />
              <span className="hidden sm:inline">Dark</span>
            </>
          )}
        </button>
      </div>
    </header>
  );
}
