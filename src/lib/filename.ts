const UNSAFE_CHARS_REGEX = /[<>:"/\\|?*\x00-\x1F]/g;

/**
 * Removes filesystem-unsafe characters and normalizes whitespace.
 */
export function sanitizeFilenamePart(
  value: string | null | undefined,
  fallback: string
): string {
  if (!value || typeof value !== "string") {
    return fallback;
  }
  const cleaned = value
    .replace(UNSAFE_CHARS_REGEX, "")
    .replace(/\s+/g, " ")
    .replace(/^[.\s]+|[.\s]+$/g, "")
    .slice(0, 100);

  return cleaned.length > 0 ? cleaned : fallback;
}

/**
 * Builds "Artist - Title.mp3" with unsafe characters removed.
 */
export function buildTrackFilename(
  artist: string | null | undefined,
  title: string | null | undefined
): string {
  const safeArtist = sanitizeFilenamePart(artist, "Unknown Artist");
  const safeTitle = sanitizeFilenamePart(title, "Untitled Track");
  return `${safeArtist} - ${safeTitle}.mp3`;
}

/**
 * Builds "Artist - Album.zip" with unsafe characters removed.
 */
export function buildAlbumZipFilename(
  artist: string | null | undefined,
  album: string | null | undefined
): string {
  const safeArtist = sanitizeFilenamePart(artist, "Unknown Artist");
  const safeAlbum = sanitizeFilenamePart(album, "Album");
  return `${safeArtist} - ${safeAlbum}.zip`;
}

/**
 * Ensures unique filenames inside a ZIP archive while preserving .mp3 extension.
 */
export function deduplicateFilename(
  filename: string,
  usedNames: Set<string>
): string {
  if (!usedNames.has(filename.toLowerCase())) {
    usedNames.add(filename.toLowerCase());
    return filename;
  }

  const dotIdx = filename.lastIndexOf(".");
  const base = dotIdx > 0 ? filename.slice(0, dotIdx) : filename;
  const ext = dotIdx > 0 ? filename.slice(dotIdx) : "";

  let counter = 2;
  while (true) {
    const candidate = `${base} (${counter})${ext}`;
    if (!usedNames.has(candidate.toLowerCase())) {
      usedNames.add(candidate.toLowerCase());
      return candidate;
    }
    counter++;
  }
}
