import NodeID3 from "node-id3";

export interface TrackTagInput {
  title?: string;
  artist?: string;
  album?: string;
  trackNumber?: number | string | null;
  year?: string | null;
  genre?: string | null;
  licenseUrl?: string | null;
  coverBuffer?: Buffer | null;
  coverMime?: string | null;
}

/**
 * Writes ID3v2 tags to an MP3 buffer, gracefully omitting any missing metadata fields.
 */
export function tagMp3Buffer(mp3Buffer: Buffer, meta: TrackTagInput): Buffer {
  const tags: NodeID3.Tags = {};

  if (meta.title?.trim()) {
    tags.title = meta.title.trim();
  }
  if (meta.artist?.trim()) {
    tags.artist = meta.artist.trim();
  }
  if (meta.album?.trim()) {
    tags.album = meta.album.trim();
  }
  if (meta.trackNumber !== undefined && meta.trackNumber !== null && String(meta.trackNumber).trim() !== "") {
    tags.trackNumber = String(meta.trackNumber).trim();
  }
  if (meta.year?.trim()) {
    const yearMatch = meta.year.trim().match(/\d{4}/);
    if (yearMatch) {
      tags.year = yearMatch[0];
    }
  }
  if (meta.genre?.trim()) {
    tags.genre = meta.genre.trim();
  }
  if (meta.licenseUrl?.trim()) {
    const url = meta.licenseUrl.trim();
    tags.copyright = url;
    tags.copyrightUrl = url;
    tags.userDefinedText = [
      {
        description: "LICENSE_URL",
        value: url,
      },
    ];
  }
  if (meta.coverBuffer && meta.coverBuffer.length > 0) {
    tags.image = {
      mime: meta.coverMime || "image/jpeg",
      type: {
        id: 3,
        name: "front cover",
      },
      description: "Cover",
      imageBuffer: meta.coverBuffer,
    };
  }

  const tagged = NodeID3.write(tags, mp3Buffer);
  if (!Buffer.isBuffer(tagged)) {
    throw new Error("Failed to write ID3 tags to MP3 buffer.");
  }
  return tagged;
}

/**
 * Reads ID3 tags from an MP3 buffer (used for testing & verification).
 */
export function readMp3Tags(mp3Buffer: Buffer): NodeID3.Tags {
  return NodeID3.read(mp3Buffer);
}
