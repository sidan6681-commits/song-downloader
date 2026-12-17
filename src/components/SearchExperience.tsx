"use client";

import { useState, FormEvent } from "react";
import { AlertCircle, Disc3, Search, Sparkles, X } from "lucide-react";
import type { SearchResponse, TrackItem } from "@/lib/types";
import { AudioPlayerProvider } from "./AudioPlayerContext";
import { Header } from "./Header";
import { TrackCard } from "./TrackCard";

const SUGGESTED_QUERIES = [
  "synthwave",
  "ambient",
  "acoustic guitar",
  "lo-fi jazz",
  "electronic",
];

function LoadingSkeleton() {
  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {Array.from({ length: 6 }).map((_, idx) => (
        <div
          key={idx}
          className="animate-pulse rounded-2xl border border-[var(--crate-border)] bg-[var(--crate-surface)] p-4"
        >
          <div className="flex gap-3.5">
            <div className="h-20 w-20 rounded-xl bg-[var(--crate-surface-muted)]" />
            <div className="flex-1 space-y-2 py-1">
              <div className="h-4 w-3/4 rounded bg-[var(--crate-surface-muted)]" />
              <div className="h-3 w-1/2 rounded bg-[var(--crate-surface-muted)]" />
              <div className="h-3 w-2/3 rounded bg-[var(--crate-surface-muted)]" />
            </div>
          </div>
          <div className="mt-4 h-12 rounded-xl bg-[var(--crate-surface-muted)]" />
          <div className="mt-3 h-7 w-1/2 rounded bg-[var(--crate-surface-muted)]" />
        </div>
      ))}
    </div>
  );
}

export function SearchExperience() {
  const [inputValue, setInputValue] = useState("");
  const [activeQuery, setActiveQuery] = useState("");
  const [tracks, setTracks] = useState<TrackItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [hasSearched, setHasSearched] = useState(false);
  const [hasMore, setHasMore] = useState(false);

  const runSearch = async (query: string, offset = 0, append = false) => {
    const trimmed = query.trim();
    if (!trimmed) return;

    if (append) {
      setLoadingMore(true);
    } else {
      setLoading(true);
      setError(null);
      setHasSearched(true);
      setActiveQuery(trimmed);
    }

    try {
      const limit = 18;
      const res = await fetch(
        `/api/search?q=${encodeURIComponent(trimmed)}&offset=${offset}&limit=${limit}`
      );
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Search failed. Please try again.");
      }

      const payload = data as SearchResponse;
      setTracks((prev) => (append ? [...prev, ...payload.tracks] : payload.tracks));
      setHasMore(payload.tracks.length === limit);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to load search results."
      );
      if (!append) setTracks([]);
    } finally {
      setLoading(false);
      setLoadingMore(false);
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    runSearch(inputValue, 0, false);
  };

  const handleSuggestion = (term: string) => {
    setInputValue(term);
    runSearch(term, 0, false);
  };

  return (
    <AudioPlayerProvider>
      <div className="min-h-screen bg-[var(--crate-bg)] text-[var(--crate-text)]">
        <Header />

        <main className="mx-auto max-w-6xl px-4 pb-16 pt-8 sm:px-6 sm:pt-12">
          {/* Hero & Search Bar */}
          <section className="mx-auto max-w-3xl text-center">
            <h1
              className="text-3xl font-bold tracking-tight sm:text-5xl"
              style={{ fontFamily: "var(--font-display)" }}
            >
              Dig through free,{" "}
              <span className="text-[var(--crate-accent)]">licensed</span> music.
            </h1>
            <p className="mt-3 text-sm text-[var(--crate-text-muted)] sm:text-base">
              Preview Creative Commons tracks from Jamendo and download permitted
              MP3s with embedded ID3 tags, cover art, and license URLs.
            </p>

            <form onSubmit={handleSubmit} className="mt-7">
              <div className="relative flex items-center">
                <Search className="pointer-events-none absolute left-4 h-5 w-5 text-[var(--crate-text-muted)]" />
                <input
                  type="search"
                  value={inputValue}
                  onChange={(e) => setInputValue(e.target.value)}
                  placeholder="Search by track, artist, or album..."
                  aria-label="Search for track, artist, or album"
                  className="w-full rounded-2xl border border-[var(--crate-border)] bg-[var(--crate-surface)] py-4 pl-12 pr-28 text-base shadow-sm outline-none transition placeholder:text-[var(--crate-text-muted)] focus:border-[var(--crate-accent)] focus:ring-2 focus:ring-[var(--crate-accent)]/20"
                />
                {inputValue && (
                  <button
                    type="button"
                    onClick={() => setInputValue("")}
                    aria-label="Clear search"
                    className="absolute right-24 rounded-lg p-1.5 text-[var(--crate-text-muted)] hover:bg-[var(--crate-surface-muted)]"
                  >
                    <X className="h-4 w-4" />
                  </button>
                )}
                <button
                  type="submit"
                  disabled={!inputValue.trim() || loading}
                  className="absolute right-2 rounded-xl bg-[var(--crate-accent)] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[var(--crate-accent-hover)] disabled:opacity-50"
                >
                  Search
                </button>
              </div>
            </form>

            {/* Quick suggestions */}
            <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
              <span className="inline-flex items-center gap-1 text-xs text-[var(--crate-text-muted)]">
                <Sparkles className="h-3.5 w-3.5" />
                Try:
              </span>
              {SUGGESTED_QUERIES.map((term) => (
                <button
                  key={term}
                  type="button"
                  onClick={() => handleSuggestion(term)}
                  className="rounded-full border border-[var(--crate-border)] bg-[var(--crate-surface)] px-3 py-1 text-xs font-medium text-[var(--crate-text-muted)] transition hover:border-[var(--crate-accent)]/50 hover:text-[var(--crate-text)]"
                >
                  {term}
                </button>
              ))}
            </div>
          </section>

          {/* Results Area */}
          <section className="mt-10">
            {loading && <LoadingSkeleton />}

            {!loading && error && (
              <div className="mx-auto max-w-xl rounded-2xl border border-red-300 bg-red-50 p-6 text-center dark:border-red-900/60 dark:bg-red-950/30">
                <AlertCircle className="mx-auto h-8 w-8 text-red-600 dark:text-red-400" />
                <h2 className="mt-2 text-base font-semibold text-red-800 dark:text-red-200">
                  Something went wrong
                </h2>
                <p className="mt-1 text-sm text-red-700 dark:text-red-300">
                  {error}
                </p>
                <button
                  type="button"
                  onClick={() => runSearch(activeQuery, 0, false)}
                  className="mt-4 rounded-xl bg-red-600 px-4 py-2 text-xs font-semibold text-white transition hover:bg-red-700"
                >
                  Try again
                </button>
              </div>
            )}

            {!loading && !error && !hasSearched && (
              <div className="mx-auto max-w-lg rounded-2xl border border-dashed border-[var(--crate-border)] bg-[var(--crate-surface)]/50 p-10 text-center">
                <Disc3 className="mx-auto h-10 w-10 text-[var(--crate-text-muted)]" />
                <h2 className="mt-3 text-base font-semibold">
                  Your crate is empty
                </h2>
                <p className="mt-1 text-sm text-[var(--crate-text-muted)]">
                  Search for any artist, track, or album above to preview audio
                  and inspect Creative Commons licensing.
                </p>
              </div>
            )}

            {!loading && !error && hasSearched && tracks.length === 0 && (
              <div className="mx-auto max-w-lg rounded-2xl border border-[var(--crate-border)] bg-[var(--crate-surface)] p-10 text-center">
                <Search className="mx-auto h-10 w-10 text-[var(--crate-text-muted)]" />
                <h2 className="mt-3 text-base font-semibold">
                  No tracks found for &ldquo;{activeQuery}&rdquo;
                </h2>
                <p className="mt-1 text-sm text-[var(--crate-text-muted)]">
                  Try a broader keyword, artist name, or genre tag.
                </p>
              </div>
            )}

            {!loading && !error && tracks.length > 0 && (
              <>
                <div className="mb-4 flex items-center justify-between text-xs text-[var(--crate-text-muted)]">
                  <span>
                    Showing {tracks.length} results for{" "}
                    <strong className="text-[var(--crate-text)]">
                      &ldquo;{activeQuery}&rdquo;
                    </strong>
                  </span>
                  <span>
                    {tracks.filter((t) => t.audiodownloadAllowed).length}{" "}
                    downloadable on this page
                  </span>
                </div>

                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {tracks.map((track) => (
                    <TrackCard key={track.id} track={track} />
                  ))}
                </div>

                {hasMore && (
                  <div className="mt-8 text-center">
                    <button
                      type="button"
                      disabled={loadingMore}
                      onClick={() => runSearch(activeQuery, tracks.length, true)}
                      className="rounded-xl border border-[var(--crate-border)] bg-[var(--crate-surface)] px-6 py-2.5 text-sm font-medium transition hover:border-[var(--crate-accent)] disabled:opacity-50"
                    >
                      {loadingMore ? "Loading more..." : "Load more tracks"}
                    </button>
                  </div>
                )}
              </>
            )}
          </section>
        </main>
      </div>
    </AudioPlayerProvider>
  );
}
