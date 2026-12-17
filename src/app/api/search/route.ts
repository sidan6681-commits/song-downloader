import { NextRequest, NextResponse } from "next/server";
import { jsonErrorResponse } from "@/lib/download-helper";
import { searchTracks } from "@/lib/jamendo";

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const rawQuery = searchParams.get("q") ?? "";
  const query = rawQuery.trim();

  if (!query) {
    return NextResponse.json(
      { error: "Please enter a track, artist, or album to search." },
      { status: 400 }
    );
  }

  if (query.length > 120) {
    return NextResponse.json(
      { error: "Search query must be 120 characters or fewer." },
      { status: 400 }
    );
  }

  const rawOffset = Number(searchParams.get("offset") ?? "0");
  const rawLimit = Number(searchParams.get("limit") ?? "20");

  const offset = Number.isInteger(rawOffset) && rawOffset >= 0 && rawOffset <= 1000 ? rawOffset : 0;
  const limit = Number.isInteger(rawLimit) && rawLimit >= 1 && rawLimit <= 50 ? rawLimit : 20;

  try {
    const result = await searchTracks(query, offset, limit);
    return NextResponse.json(result);
  } catch (err) {
    return jsonErrorResponse(err);
  }
}
