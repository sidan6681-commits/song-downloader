"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import {
  AlertCircle,
  ArrowLeft,
  Disc,
  FolderArchive,
  Loader2,
} from "lucide-react";
import type { AlbumDetail } from "@/lib/types";
import { AudioPlayerProvider } from "./AudioPlayerContext";
import { Header } from "./Header";
import { TrackCard } from "./TrackCard";

export function AlbumExperience({ albumId }: { albumId: string }) {
  const [album, setAlbum] = useState<AlbumDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [downloadingZip, setDownloadingZip] = useState(false);
  const [zipError, setZipError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);

    fetch(`/api/album/${encodeURIComponent(albumId)}`)
      .then(async (res) => {
        const data = await res.json();
        if (!res.ok) {
          throw new Error(data.error || "Failed to load album.");
        }
        return data as AlbumDetail;
      })
      .then((data) => {
        if (!cancelled) setAlbum(data);
      })
      .catch((err) => {
        if (!cancelled) {
          setError(
            err instanceof Error ? err.message : "Unable to load album details."
          );
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [albumId]);

  const handleDownloadZip = async () => {
    if (!album || album.downloadableCount === 0 || downloadingZip) return;
    setDownloadingZip(true);
    setZipError(null);

    try {
      const res = await fetch(
        `/api/album/${encodeURIComponent(album.id)}/download`
      );
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error || `ZIP download failed (${res.status})`);
      }

      const blob = await res.blob();
      const disposition = res.headers.get("content-disposition") || "";
      const utf8Match = disposition.match(/filename\*=UTF-8''([^;]+)/i);
      const asciiMatch = disposition.match(/filename="([^"]+)"/i);
      const filename = utf8Match
        ? decodeURIComponent(utf8Match[1])
        : asciiMatch
          ? asciiMatch[1]
          : `${album.artist} - ${album.title}.zip`;

      const objectUrl = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = objectUrl;
      anchor.download = filename;
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      URL.revokeObjectURL(objectUrl);
    } catch (err) {
      setZipError(
        err instanceof Error ? err.message : "Failed to create album ZIP."
      );
    } finally {
      setDownloadingZip(false);
    }
  };

  return (
    <AudioPlayerProvider>
      <div className="min-h-screen bg-[var(--crate-bg)] text-[var(--crate-text)]">
        <Header />

        <main className="mx-auto max-w-6xl px-4 pb-16 pt-6 sm:px-6 sm:pt-10">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-[var(--crate-text-muted)] transition hover:text-[var(--crate-accent)]"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Back to search</span>
          </Link>

          {loading && (
            <div className="mt-6 animate-pulse space-y-6">
              <div className="flex flex-col gap-6 rounded-2xl border border-[var(--crate-border)] bg-[var(--crate-surface)] p-6 sm:flex-row">
                <div className="h-40 w-40 rounded-2xl bg-[var(--crate-surface-muted)]" />
                <div className="flex-1 space-y-3 py-2">
                  <div className="h-7 w-2/3 rounded bg-[var(--crate-surface-muted)]" />
                  <div className="h-4 w-1/3 rounded bg-[var(--crate-surface-muted)]" />
                  <div className="h-10 w-48 rounded-xl bg-[var(--crate-surface-muted)]" />
                </div>
              </div>
            </div>
          )}

          {!loading && error && (
            <div className="mx-auto mt-8 max-w-xl rounded-2xl border border-red-300 bg-red-50 p-6 text-center dark:border-red-900/60 dark:bg-red-950/30">
              <AlertCircle className="mx-auto h-8 w-8 text-red-600 dark:text-red-400" />
              <h2 className="mt-2 text-base font-semibold text-red-800 dark:text-red-200">
                Could not load album
              </h2>
              <p className="mt-1 text-sm text-red-700 dark:text-red-300">
                {error}
              </p>
            </div>
          )}

          {!loading && !error && album && (
            <>
              {/* Album Header */}
              <section className="mt-6 flex flex-col gap-6 rounded-2xl border border-[var(--crate-border)] bg-[var(--crate-surface)] p-5 sm:flex-row sm:items-center sm:p-6">
                <div className="h-36 w-36 shrink-0 overflow-hidden rounded-2xl border border-[var(--crate-border)] bg-[var(--crate-surface-muted)] sm:h-44 sm:w-44">
                  {album.coverUrl ? (
                    <img
                      src={album.coverUrl}
                      alt={`${album.title} cover art`}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center text-[var(--crate-text-muted)]">
                      <Disc className="h-12 w-12" />
                    </div>
                  )}
                </div>

                <div className="min-w-0 flex-1">
                  <span className="text-xs font-semibold uppercase tracking-wider text-[var(--crate-accent)]">
                    Album
                  </span>
                  <h1
                    className="mt-1 text-2xl font-bold tracking-tight sm:text-4xl"
                    style={{ fontFamily: "var(--font-display)" }}
                  >
                    {album.title}
                  </h1>
                  <p className="mt-1 text-base font-medium text-[var(--crate-text-muted)]">
                    {album.artist}
                    {album.year ? ` • ${album.year}` : ""}
                  </p>
                  <p className="mt-2 text-xs text-[var(--crate-text-muted)]">
                    {album.tracks.length} tracks total •{" "}
                    {album.downloadableCount} permitted for download
                  </p>

                  <div className="mt-5 flex flex-wrap items-center gap-3">
                    {album.downloadableCount > 0 ? (
                      <button
                        type="button"
                        onClick={handleDownloadZip}
                        disabled={downloadingZip}
                        className="inline-flex items-center gap-2 rounded-xl bg-[var(--crate-accent)] px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[var(--crate-accent-hover)] disabled:opacity-60"
                      >
                        {downloadingZip ? (
                          <>
                            <Loader2 className="h-4 w-4 animate-spin" />
                            <span>Tagging & zipping {album.downloadableCount} tracks...</span>
                          </>
                        ) : (
                          <>
                            <FolderArchive className="h-4 w-4" />
                            <span>
                              Download all ({album.downloadableCount}{" "}
                              {album.downloadableCount === 1 ? "track" : "tracks"} ZIP)
                            </span>
                          </>
                        )}
                      </button>
                    ) : (
                      <span className="inline-flex items-center rounded-xl border border-[var(--crate-border)] bg-[var(--crate-surface-muted)] px-4 py-2 text-xs font-medium text-[var(--crate-text-muted)]">
                        Artist has disabled downloads for tracks in this album
                      </span>
                    )}
                  </div>

                  {zipError && (
                    <p className="mt-2 text-xs text-red-600 dark:text-red-400">
                      {zipError}
                    </p>
                  )}
                </div>
              </section>

              {/* Album Tracks */}
              <section className="mt-8">
                <h2
                  className="mb-4 text-lg font-semibold"
                  style={{ fontFamily: "var(--font-display)" }}
                >
                  Tracks
                </h2>

                {album.tracks.length === 0 ? (
                  <div className="rounded-2xl border border-[var(--crate-border)] bg-[var(--crate-surface)] p-8 text-center text-sm text-[var(--crate-text-muted)]">
                    No tracks were returned for this album.
                  </div>
                ) : (
                  <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                    {album.tracks.map((track) => (
                      <TrackCard key={track.id} track={track} hideAlbumLink />
                    ))}
                  </div>
                )}
              </section>
            </>
          )}
        </main>
      </div>
    </AudioPlayerProvider>
  );
}
