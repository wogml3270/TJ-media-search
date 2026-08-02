export interface RawSong {
  tjNumber: string;
  title: string;
  artist: string;
  composer?: string;
  lyricist?: string;
}

export interface SongRecord {
  tj_number: string;
  title: string;
  artist: string;
  composer: string | null;
  lyricist: string | null;
  source_url: string;
  last_seen_at: string;
}

export interface ScraperConfig {
  sourceUrl: string;
  userAgent?: string;
  writeEnabled: boolean;
  maxItems: number;
}
