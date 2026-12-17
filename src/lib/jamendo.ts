import { fetchFromJamendo, UpstreamFetchError } from "./domains";
import { parseCreativeCommonsUrl } from "./license";
import type { AlbumDetail, SearchResponse, TrackItem } from "./types";

const JAMENDO_API_BASE = "https://api.jamendo.com/v3.0";

export class MissingApiKeyError extends Error {
  constructor() {
    super("JAMENDO_CLIENT_ID is not configured on the server.");
    this.name = "MissingApiKeyError";
  }
}

function getClientId(): string {
  const clientId = process.env.JAMENDO_CLIENT_ID?.trim();
  if (!clientId) {
    throw new MissingApiKeyError();
  }
  return clientId;
}

interface RawJamendoTrack {
  id?: string | number;
  name?: string;
  duration?: number;
  artist_id?: string | number;
  artist_name?: string;
  album_id?: string | number;
  album_name?: string;
  album_image?: string;
  image?: string;
  position?: number;
  releasedate?: string;
  audio?: string;
  audiodownload?: string;
  audiodownload_allowed?: boolean;
  license_ccurl?: string;
  musicinfo?: {
    tags?: {
      genres?: string[];
    };
  };
}

interface RawJamendoAlbum {
  id?: string | number;
  name?: string;
  artist_id?: string | number;
  artist_name?: string;
  releasedate?: string;
  image?: string;
  tracks?: RawJamendoTrack[];
}

interface RawJamendoResponse<T> {
  headers?: {
    status?: string;
    code?: number;
    error_message?: string;
    results_count?: number;
  };
  results?: T[];
}

function extractYear(releaseDate?: string): string {
  if (!releaseDate) return "";
  const match = releaseDate.match(/^(\d{4})/);
  return match ? match[1] : "";
}

function formatGenre(rawTrack: RawJamendoTrack): string {
  const genres = rawTrack.musicinfo?.tags?.genres;
  if (!Array.isArray(genres) || genres.length === 0) return "";
  return genres
    .slice(0, 2)
    .map((g) => g.charAt(0).toUpperCase() + g.slice(1))
    .join(", ");
}

function normalizeTrack(raw: RawJamendoTrack, albumFallback?: RawJamendoAlbum): TrackItem {
  const releaseDate = raw.releasedate || albumFallback?.releasedate || "";
  const coverUrl = raw.album_image || raw.image || albumFallback?.image || "";

  return {
    id: String(raw.id ?? ""),
    title: raw.name?.trim() || "Untitled Track",
    artist: raw.artist_name?.trim() || albumFallback?.artist_name?.trim() || "Unknown Artist",
    artistId: String(raw.artist_id ?? albumFallback?.artist_id ?? ""),
    album: raw.album_name?.trim() || albumFallback?.name?.trim() || "",
    albumId: String(raw.album_id ?? albumFallback?.id ?? ""),
    duration: typeof raw.duration === "number" ? raw.duration : 0,
    trackNumber: typeof raw.position === "number" ? raw.position : null,
    releaseDate,
    year: extractYear(releaseDate),
    genre: formatGenre(raw),
    coverUrl,
    audiodownloadAllowed: raw.audiodownload_allowed === true && Boolean(raw.audiodownload),
    license: parseCreativeCommonsUrl(raw.license_ccurl),
  };
}

async function callJamendoJson<T>(
  endpoint: string,
  params: Record<string, string | number>
): Promise<RawJamendoResponse<T>> {
  const clientId = getClientId();
  const url = new URL(`${JAMENDO_API_BASE}${endpoint}`);
  url.searchParams.set("client_id", clientId);
  url.searchParams.set("format", "json");

  for (const [key, value] of Object.entries(params)) {
    url.searchParams.set(key, String(value));
  }

  const res = await fetchFromJamendo(url.toString(), {
    headers: { Accept: "application/json" },
    cache: "no-store",
  });

  if (!res.ok) {
    throw new UpstreamFetchError(
      `Jamendo API returned HTTP ${res.status}.`,
      res.status,
      "UPSTREAM_ERROR"
    );
  }

  const data = (await res.json()) as RawJamendoResponse<T>;
  if (data.headers?.status === "failed") {
    throw new UpstreamFetchError(
      data.headers.error_message || "Jamendo API returned an error.",
      502,
      "UPSTREAM_ERROR"
    );
  }

  return data;
}

export async function searchTracks(
  query: string,
  offset = 0,
  limit = 20
): Promise<SearchResponse> {
  const data = await callJamendoJson<RawJamendoTrack>("/tracks/", {
    search: query,
    include: "musicinfo",
    limit,
    offset,
  });

  const tracks = (data.results ?? []).map((t) => normalizeTrack(t));
  return {
    query,
    offset,
    limit,
    resultsCount: data.headers?.results_count ?? tracks.length,
    tracks,
  };
}

export interface ServerTrackUrls {
  track: TrackItem;
  audioUrl: string;
  audiodownloadUrl: string;
}

export async function getTrackForServerAction(trackId: string): Promise<ServerTrackUrls | null> {
  const data = await callJamendoJson<RawJamendoTrack>("/tracks/", {
    id: trackId,
    include: "musicinfo",
    limit: 1,
  });

  const raw = data.results?.[0];
  if (!raw) return null;

  return {
    track: normalizeTrack(raw),
    audioUrl: raw.audio ?? "",
    audiodownloadUrl: raw.audiodownload ?? "",
  };
}

export async function getAlbumWithTracks(albumId: string): Promise<{
  album: AlbumDetail;
  downloadUrlsByTrackId: Record<string, string>;
} | null> {
  const data = await callJamendoJson<RawJamendoAlbum>("/albums/tracks/", {
    id: albumId,
    limit: 1,
  });

  const rawAlbum = data.results?.[0];
  if (!rawAlbum) return null;

  const rawTracks = Array.isArray(rawAlbum.tracks) ? rawAlbum.tracks : [];
  const tracks = rawTracks.map((t) => normalizeTrack(t, rawAlbum));
  const downloadUrlsByTrackId: Record<string, string> = {};

  for (const rawTrack of rawTracks) {
    if (rawTrack.audiodownload_allowed === true && rawTrack.audiodownload) {
      downloadUrlsByTrackId[String(rawTrack.id ?? "")] = rawTrack.audiodownload;
    }
  }

  const releaseDate = rawAlbum.releasedate || "";
  const album: AlbumDetail = {
    id: String(rawAlbum.id ?? albumId),
    title: rawAlbum.name?.trim() || "Untitled Album",
    artist: rawAlbum.artist_name?.trim() || "Unknown Artist",
    artistId: String(rawAlbum.artist_id ?? ""),
    releaseDate,
    year: extractYear(releaseDate),
    coverUrl: rawAlbum.image || "",
    tracks,
    downloadableCount: tracks.filter((t) => t.audiodownloadAllowed).length,
  };

  return { album, downloadUrlsByTrackId };
}
