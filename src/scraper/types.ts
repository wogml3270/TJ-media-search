export type AccompanimentType = "STANDARD" | "MR" | "LIVE";

export interface RawSong {
  tjNumber: string;
  title: string;
  artist: string;
  composer?: string;
  lyricist?: string;
  accompanimentType: AccompanimentType;
  hasMusicVideo: boolean;
  badges: string[];
}

export interface SongRecord {
  tj_number: string;
  title: string;
  artist: string;
  composer: string | null;
  lyricist: string | null;
  accompaniment_type: AccompanimentType;
  has_music_video: boolean;
  badges: string[];
  source_url: string;
  nation_type?: NationType;
  published_at?: string | null;
  last_seen_at: string;
  updated_at: string;
}

export interface ScraperConfig {
  baseUrl: string;
  userAgent?: string;
  writeEnabled: boolean;
  maxItems: number;
}

export const NATION_TYPES = ["ALL", "KOR", "ENG", "JPN"] as const;
export const SEARCH_TYPES = ["0", "1", "2", "4", "8", "16"] as const;
export const PAGE_SIZES = [10, 15, 30, 50, 100] as const;

export type NationType = (typeof NATION_TYPES)[number];
export type SearchType = (typeof SEARCH_TYPES)[number];
export type PageSize = (typeof PAGE_SIZES)[number];

export interface TjSearchParams {
  nationType: NationType;
  searchType: SearchType;
  searchText: string;
  page: number;
  pageSize: PageSize;
  exactMatch: boolean;
}

export type SearchSectionType = "1" | "2" | "4" | "8" | "16";

export interface RawSongSection {
  type: SearchSectionType;
  label: string;
  songs: RawSong[];
}
