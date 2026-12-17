import { describe, expect, it } from "vitest";
import {
  buildAlbumZipFilename,
  buildTrackFilename,
  deduplicateFilename,
  sanitizeFilenamePart,
} from "../filename";

describe("filename cleanup", () => {
  it("builds standard Artist - Title.mp3", () => {
    expect(buildTrackFilename("The Midnight", "Sunset")).toBe(
      "The Midnight - Sunset.mp3"
    );
  });

  it("removes unsafe filesystem characters", () => {
    expect(
      buildTrackFilename('AC/DC: "Rock"', 'Back*In\\Black?<2024>|')
    ).toBe("ACDC Rock - BackInBlack2024.mp3");
  });

  it("collapses extra whitespace and trims leading/trailing dots", () => {
    expect(sanitizeFilenamePart("...  Hello   World  ...", "Fallback")).toBe(
      "Hello World"
    );
  });

  it("falls back when artist or title is empty or only unsafe chars", () => {
    expect(buildTrackFilename("", "///")).toBe(
      "Unknown Artist - Untitled Track.mp3"
    );
    expect(buildTrackFilename(null, undefined)).toBe(
      "Unknown Artist - Untitled Track.mp3"
    );
  });

  it("builds safe album ZIP filenames", () => {
    expect(buildAlbumZipFilename("Artist?", "Live: 2024/Tour")).toBe(
      "Artist - Live 2024Tour.zip"
    );
  });

  it("deduplicates identical filenames case-insensitively", () => {
    const used = new Set<string>();
    expect(deduplicateFilename("Artist - Song.mp3", used)).toBe(
      "Artist - Song.mp3"
    );
    expect(deduplicateFilename("Artist - Song.mp3", used)).toBe(
      "Artist - Song (2).mp3"
    );
    expect(deduplicateFilename("artist - song.mp3", used)).toBe(
      "artist - song (3).mp3"
    );
  });
});
