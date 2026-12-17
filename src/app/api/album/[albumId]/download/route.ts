import JSZip from "jszip";
import { NextRequest, NextResponse } from "next/server";
import {
  buildContentDisposition,
  fetchAndTagTrack,
  fetchCoverArt,
  jsonErrorResponse,
} from "@/lib/download-helper";
import {
  buildAlbumZipFilename,
  buildTrackFilename,
  deduplicateFilename,
} from "@/lib/filename";
import { getAlbumWithTracks } from "@/lib/jamendo";

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ albumId: string }> }
) {
  const { albumId } = await context.params;
  if (!/^\d{1,20}$/.test(albumId)) {
    return NextResponse.json({ error: "Invalid album ID." }, { status: 400 });
  }

  try {
    const data = await getAlbumWithTracks(albumId);
    if (!data) {
      return NextResponse.json({ error: "Album not found." }, { status: 404 });
    }

    const { album, downloadUrlsByTrackId } = data;
    const permittedTracks = album.tracks.filter(
      (t) => t.audiodownloadAllowed && Boolean(downloadUrlsByTrackId[t.id])
    );

    if (permittedTracks.length === 0) {
      return NextResponse.json(
        { error: "No tracks in this album are permitted for download." },
        { status: 403 }
      );
    }

    const albumCover = await fetchCoverArt(album.coverUrl);
    const zip = new JSZip();
    const usedNames = new Set<string>();

    for (const track of permittedTracks) {
      const url = downloadUrlsByTrackId[track.id];
      const taggedBuffer = await fetchAndTagTrack(track, url, albumCover);
      const rawName = buildTrackFilename(track.artist, track.title);
      const uniqueName = deduplicateFilename(rawName, usedNames);
      zip.file(uniqueName, taggedBuffer);
    }

    const zipBuffer = await zip.generateAsync({
      type: "nodebuffer",
      compression: "STORE", // MP3s are already compressed; STORE is fast and saves CPU
    });

    const zipFilename = buildAlbumZipFilename(album.artist, album.title);

    return new NextResponse(new Uint8Array(zipBuffer), {
      status: 200,
      headers: {
        "Content-Type": "application/zip",
        "Content-Length": String(zipBuffer.length),
        "Content-Disposition": buildContentDisposition(zipFilename),
        "Cache-Control": "no-store",
      },
    });
  } catch (err) {
    return jsonErrorResponse(err);
  }
}
