export interface LicenseInfo {
  code: string;
  url: string;
  summary: string;
  terms: string[];
}

export interface TrackItem {
  id: string;
  title: string;
  artist: string;
  artistId: string;
  album: string;
  albumId: string;
  duration: number;
  trackNumber: number | null;
  releaseDate: string;
  year: string;
  genre: string;
  coverUrl: string;
  audiodownloadAllowed: boolean;
  license: LicenseInfo;
}

export interface AlbumDetail {
  id: string;
  title: string;
  artist: string;
  artistId: string;
  releaseDate: string;
  year: string;
  coverUrl: string;
  tracks: TrackItem[];
  downloadableCount: number;
}

export interface SearchResponse {
  query: string;
  offset: number;
  limit: number;
  resultsCount: number;
  tracks: TrackItem[];
}
