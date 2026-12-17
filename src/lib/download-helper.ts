import { NextResponse } from "next/server";
import { fetchFromJamendo, isAllowedJamendoUrl, UpstreamFetchError } from "./domains";
import { tagMp3Buffer } from "./id3";
import { MissingApiKeyError } from "./jamendo";
import type { TrackItem } from "./types";

const MAX_MP3_BYTES = 60 * 1024 * 1024; // 60 MB safety cap

export function jsonErrorResponse(err: unknown): NextResponse {
  if (err instanceof MissingApiKeyError) {
    return NextResponse.json(
      { error: "Server is missing JAMENDO_CLIENT_ID configuration." },
      { status: 500 }
    );
  }
  if (err instanceof UpstreamFetchError) {
    return NextResponse.json({ error: err.message }, { status: err.status });
  }
  console.error("Unexpected API error:", err);
  return NextResponse.json(
    { error: "An unexpected error occurred while contacting Jamendo." },
    { status: 500 }
  );
}

export async function fetchCoverArt(
  coverUrl: string
): Promise<{ buffer: Buffer; mime: string } | null> {
  if (!coverUrl || !isAllowedJamendoUrl(coverUrl)) {
    return null;
  }
  try {
    const res = await fetchFromJamendo(coverUrl, {}, 8000);
    if (!res.ok) return null;
    const arrayBuf = await res.arrayBuffer();
    if (arrayBuf.byteLength === 0 || arrayBuf.byteLength > 10 * 1024 * 1024) {
      return null;
    }
    const contentType = res.headers.get("content-type") || "image/jpeg";
    const mime = contentType.split(";")[0].trim() || "image/jpeg";
    return { buffer: Buffer.from(arrayBuf), mime };
  } catch {
    return null;
  }
}

export async function fetchAndTagTrack(
  track: TrackItem,
  audiodownloadUrl: string,
  preloadedCover?: { buffer: Buffer; mime: string } | null
): Promise<Buffer> {
  const res = await fetchFromJamendo(audiodownloadUrl, {}, 45000);
  if (!res.ok) {
    throw new UpstreamFetchError(
      `Failed to download track audio (HTTP ${res.status}).`,
      res.status === 404 ? 404 : 502,
      "UPSTREAM_ERROR"
    );
  }

  const contentLength = Number(res.headers.get("content-length") || "0");
  if (contentLength > MAX_MP3_BYTES) {
    throw new UpstreamFetchError(
      "Track file exceeds maximum allowed size.",
      413,
      "UPSTREAM_ERROR"
    );
  }

  const arrayBuf = await res.arrayBuffer();
  if (arrayBuf.byteLength > MAX_MP3_BYTES) {
    throw new UpstreamFetchError(
      "Track file exceeds maximum allowed size.",
      413,
      "UPSTREAM_ERROR"
    );
  }

  const cover =
    preloadedCover !== undefined
      ? preloadedCover
      : await fetchCoverArt(track.coverUrl);

  return tagMp3Buffer(Buffer.from(arrayBuf), {
    title: track.title,
    artist: track.artist,
    album: track.album,
    trackNumber: track.trackNumber,
    year: track.year,
    genre: track.genre,
    licenseUrl: track.license.url,
    coverBuffer: cover?.buffer ?? null,
    coverMime: cover?.mime ?? null,
  });
}

export function buildContentDisposition(filename: string): string {
  const asciiFallback = filename.replace(/[^\x20-\x7E]/g, "_").replace(/"/g, "");
  const encoded = encodeURIComponent(filename);
  return `attachment; filename="${asciiFallback}"; filename*=UTF-8''${encoded}`;
}
