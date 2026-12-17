import { NextRequest, NextResponse } from "next/server";
import {
  buildContentDisposition,
  fetchAndTagTrack,
  jsonErrorResponse,
} from "@/lib/download-helper";
import { buildTrackFilename } from "@/lib/filename";
import { getTrackForServerAction } from "@/lib/jamendo";

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ trackId: string }> }
) {
  const { trackId } = await context.params;
  if (!/^\d{1,20}$/.test(trackId)) {
    return NextResponse.json({ error: "Invalid track ID." }, { status: 400 });
  }

  try {
    const serverTrack = await getTrackForServerAction(trackId);
    if (!serverTrack) {
      return NextResponse.json({ error: "Track not found." }, { status: 404 });
    }

    if (!serverTrack.track.audiodownloadAllowed || !serverTrack.audiodownloadUrl) {
      return NextResponse.json(
        { error: "Artist has not permitted downloads for this track." },
        { status: 403 }
      );
    }

    const taggedBuffer = await fetchAndTagTrack(
      serverTrack.track,
      serverTrack.audiodownloadUrl
    );

    const filename = buildTrackFilename(
      serverTrack.track.artist,
      serverTrack.track.title
    );

    return new NextResponse(new Uint8Array(taggedBuffer), {
      status: 200,
      headers: {
        "Content-Type": "audio/mpeg",
        "Content-Length": String(taggedBuffer.length),
        "Content-Disposition": buildContentDisposition(filename),
        "Cache-Control": "no-store",
      },
    });
  } catch (err) {
    return jsonErrorResponse(err);
  }
}
