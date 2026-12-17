"use client";

import Link from "next/link";
import { useState } from "react";
import {
  ChevronDown,
  ChevronUp,
  Disc,
  Download,
  ExternalLink,
  Loader2,
  Pause,
  Play,
  ShieldCheck,
} from "lucide-react";
import type { TrackItem } from "@/lib/types";
import { useAudioPlayer } from "./AudioPlayerContext";

export function formatDuration(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds <= 0) return "0:00";
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${mins}:${secs.toString().padStart(2, "0")}`;
}

interface TrackCardProps {
  track: TrackItem;
  hideAlbumLink?: boolean;
}

export function TrackCard({ track, hideAlbumLink = false }: TrackCardProps) {
  const {
    activeTrackId,
    isPlaying,
    isLoading,
    currentTime,
    duration,
    errorTrackId,
    toggleTrack,
    seek,
  } = useAudioPlayer();

  const [imgError, setImgError] = useState(false);
  const [showTerms, setShowTerms] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [downloadError, setDownloadError] = useState<string | null>(null);

  const isActive = activeTrackId === track.id;
  const effectiveDuration = isActive && duration > 0 ? duration : track.duration;
  const progress =
    isActive && effectiveDuration > 0
      ? Math.min(100, (currentTime / effectiveDuration) * 100)
      : 0;

  const handleDownload = async () => {
    if (!track.audiodownloadAllowed || downloading) return;
    setDownloading(true);
    setDownloadError(null);

    try {
      const res = await fetch(`/api/download/${encodeURIComponent(track.id)}`);
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error || `Download failed (${res.status})`);
      }

      const blob = await res.blob();
      const disposition = res.headers.get("content-disposition") || "";
      const utf8Match = disposition.match(/filename\*=UTF-8''([^;]+)/i);
      const asciiMatch = disposition.match(/filename="([^"]+)"/i);
      const filename = utf8Match
        ? decodeURIComponent(utf8Match[1])
        : asciiMatch
          ? asciiMatch[1]
          : `${track.artist} - ${track.title}.mp3`;

      const objectUrl = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = objectUrl;
      anchor.download = filename;
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      URL.revokeObjectURL(objectUrl);
    } catch (err) {
      setDownloadError(
        err instanceof Error ? err.message : "Failed to download track."
      );
    } finally {
      setDownloading(false);
    }
  };

  return (
    <article className="group flex flex-col justify-between rounded-2xl border border-[var(--crate-border)] bg-[var(--crate-surface)] p-4 transition hover:border-[var(--crate-accent)]/40 hover:shadow-md">
      <div className="flex gap-3.5">
        {/* Cover art */}
        <div className="relative h-20 w-20 shrink-0 overflow-hidden rounded-xl border border-[var(--crate-border)] bg-[var(--crate-surface-muted)]">
          {track.coverUrl && !imgError ? (
            <img
              src={track.coverUrl}
              alt={`${track.title} cover art`}
              onError={() => setImgError(true)}
              className="h-full w-full object-cover"
              loading="lazy"
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center text-[var(--crate-text-muted)]">
              <Disc className="h-8 w-8" />
            </div>
          )}
        </div>

        {/* Metadata */}
        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-2">
            <h3
              className="truncate text-base font-semibold leading-snug"
              title={track.title}
            >
              {track.title}
            </h3>
            <span
              className="shrink-0 rounded-md bg-[var(--crate-surface-muted)] px-1.5 py-0.5 text-xs text-[var(--crate-text-muted)]"
              style={{ fontFamily: "var(--font-mono)" }}
            >
              {formatDuration(track.duration)}
            </span>
          </div>

          <p className="mt-0.5 truncate text-sm font-medium text-[var(--crate-text-muted)]">
            {track.artist}
          </p>

          <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[var(--crate-text-muted)]">
            {!hideAlbumLink && track.album && track.albumId ? (
              <Link
                href={`/album/${encodeURIComponent(track.albumId)}`}
                className="truncate underline decoration-[var(--crate-border)] underline-offset-2 transition hover:text-[var(--crate-accent)] hover:decoration-[var(--crate-accent)]"
                title={`View album: ${track.album}`}
              >
                {track.album}
              </Link>
            ) : track.album ? (
              <span className="truncate">{track.album}</span>
            ) : (
              <span className="italic">Single</span>
            )}

            {track.genre && (
              <>
                <span aria-hidden="true">•</span>
                <span className="truncate">{track.genre}</span>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Inline preview player */}
      <div className="mt-4 flex items-center gap-3 rounded-xl bg-[var(--crate-surface-muted)] px-3 py-2">
        <button
          type="button"
          onClick={() => toggleTrack(track.id, track.duration)}
          aria-label={
            isActive && isPlaying
              ? `Pause ${track.title}`
              : `Play preview of ${track.title}`
          }
          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[var(--crate-accent)] text-white transition hover:bg-[var(--crate-accent-hover)]"
        >
          {isActive && isLoading ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : isActive && isPlaying ? (
            <Pause className="h-4 w-4" />
          ) : (
            <Play className="ml-0.5 h-4 w-4" />
          )}
        </button>

        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <input
            type="range"
            min={0}
            max={effectiveDuration || 100}
            step={1}
            value={isActive ? currentTime : 0}
            disabled={!isActive}
            onChange={(e) => seek(track.id, Number(e.target.value))}
            aria-label={`Seek ${track.title}`}
            className="h-1.5 w-full cursor-pointer appearance-none rounded-full bg-[var(--crate-border)] accent-[var(--crate-accent)] disabled:cursor-default"
            style={{
              background: isActive
                ? `linear-gradient(to right, var(--crate-accent) ${progress}%, var(--crate-border) ${progress}%)`
                : undefined,
            }}
          />
          <div
            className="flex justify-between text-[10px] text-[var(--crate-text-muted)]"
            style={{ fontFamily: "var(--font-mono)" }}
          >
            <span>{isActive ? formatDuration(currentTime) : "0:00"}</span>
            <span>{formatDuration(effectiveDuration)}</span>
          </div>
        </div>
      </div>

      {errorTrackId === track.id && (
        <p className="mt-2 text-xs text-red-600 dark:text-red-400">
          Preview unavailable for this track.
        </p>
      )}

      {/* License & Download row */}
      <div className="mt-3.5 border-t border-[var(--crate-border)] pt-3">
        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => setShowTerms((v) => !v)}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--crate-surface-muted)] px-2.5 py-1 text-xs font-medium text-[var(--crate-text)] transition hover:bg-[var(--crate-border)]/70"
          >
            <ShieldCheck className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
            <span>{track.license.code}</span>
            {showTerms ? (
              <ChevronUp className="h-3.5 w-3.5 text-[var(--crate-text-muted)]" />
            ) : (
              <ChevronDown className="h-3.5 w-3.5 text-[var(--crate-text-muted)]" />
            )}
          </button>

          {/* Download button ONLY when audiodownload_allowed is true */}
          {track.audiodownloadAllowed && (
            <button
              type="button"
              onClick={handleDownload}
              disabled={downloading}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--crate-text)] px-3 py-1.5 text-xs font-semibold text-[var(--crate-bg)] transition hover:opacity-90 disabled:opacity-60"
            >
              {downloading ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  <span>Tagging MP3...</span>
                </>
              ) : (
                <>
                  <Download className="h-3.5 w-3.5" />
                  <span>Download MP3</span>
                </>
              )}
            </button>
          )}
        </div>

        {/* Plain-words Creative Commons summary */}
        <p className="mt-2 text-xs leading-relaxed text-[var(--crate-text-muted)]">
          {track.license.summary}
        </p>

        {showTerms && (
          <div className="mt-2 rounded-xl border border-[var(--crate-border)] bg-[var(--crate-bg)] p-2.5 text-xs">
            <ul className="space-y-1 text-[var(--crate-text-muted)]">
              {track.license.terms.map((term) => (
                <li key={term} className="flex items-start gap-1.5">
                  <span className="mt-1 h-1 w-1 shrink-0 rounded-full bg-[var(--crate-accent)]" />
                  <span>{term}</span>
                </li>
              ))}
            </ul>
            {track.license.url && (
              <a
                href={track.license.url}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-2 inline-flex items-center gap-1 font-medium text-[var(--crate-accent)] hover:underline"
              >
                <span>Read full Creative Commons deed</span>
                <ExternalLink className="h-3 w-3" />
              </a>
            )}
          </div>
        )}

        {downloadError && (
          <p className="mt-2 text-xs text-red-600 dark:text-red-400">
            {downloadError}
          </p>
        )}
      </div>
    </article>
  );
}
