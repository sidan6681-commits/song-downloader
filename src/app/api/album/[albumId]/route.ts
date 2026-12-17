import { NextRequest, NextResponse } from "next/server";
import { jsonErrorResponse } from "@/lib/download-helper";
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
    return NextResponse.json(data.album);
  } catch (err) {
    return jsonErrorResponse(err);
  }
}
