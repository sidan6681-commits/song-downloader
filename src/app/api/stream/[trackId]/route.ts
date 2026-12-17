import { NextRequest, NextResponse } from "next/server";
import { jsonErrorResponse } from "@/lib/download-helper";
import { fetchFromJamendo, isAllowedJamendoUrl } from "@/lib/domains";
import { getTrackForServerAction } from "@/lib/jamendo";

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ trackId: string }> }
) {
  const { trackId } = await context.params;
  if (!/^\d{1,20}$/.test(trackId)) {
    return NextResponse.json({ error: "Invalid track ID." }, { status: 400 });
  }

  try {
    const serverTrack = await getTrackForServerAction(trackId);
    if (!serverTrack || !serverTrack.audioUrl) {
      return NextResponse.json(
        { error: "Audio stream not available for this track." },
        { status: 404 }
      );
    }

    if (!isAllowedJamendoUrl(serverTrack.audioUrl)) {
      return NextResponse.json(
        { error: "Blocked non-Jamendo stream URL." },
        { status: 400 }
      );
    }

    const headers: HeadersInit = {};
    const range = request.headers.get("range");
    if (range) {
      headers["Range"] = range;
    }

    const upstream = await fetchFromJamendo(serverTrack.audioUrl, { headers }, 20000);
    if (!upstream.ok && upstream.status !== 206) {
      return NextResponse.json(
        { error: "Failed to stream audio from Jamendo." },
        { status: upstream.status }
      );
    }

    const responseHeaders = new Headers();
    responseHeaders.set(
      "Content-Type",
      upstream.headers.get("content-type") || "audio/mpeg"
    );
    responseHeaders.set("Accept-Ranges", "bytes");
    responseHeaders.set("Cache-Control", "public, max-age=3600");

    const contentLength = upstream.headers.get("content-length");
    if (contentLength) responseHeaders.set("Content-Length", contentLength);

    const contentRange = upstream.headers.get("content-range");
    if (contentRange) responseHeaders.set("Content-Range", contentRange);

    return new NextResponse(upstream.body, {
      status: upstream.status,
      headers: responseHeaders,
    });
  } catch (err) {
    return jsonErrorResponse(err);
  }
}
