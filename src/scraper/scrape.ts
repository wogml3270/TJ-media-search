import { loadScraperConfig } from "./config";
import { fetchPage } from "./fetch-page";
import { normalizeSong } from "./normalize";
import { parseSongs } from "./parse-songs";
import type { SongRecord } from "./types";

export interface ScrapeResult {
  songs: SongRecord[];
  parsed: number;
  saved: number;
  writeEnabled: boolean;
  elapsedMs: number;
}

/**
 * HTML 요청부터 파싱과 정규화까지 크롤링 흐름을 한 번 실행한다.
 * URL과 시크릿은 서버 환경변수에서만 읽고 결과에는 포함하지 않는다.
 * @returns 화면에 안전하게 전달할 곡 목록과 실행 요약
 */
export async function scrapeSongs(): Promise<ScrapeResult> {
  const startedAt = performance.now();
  const config = loadScraperConfig();
  const html = await fetchPage(config.sourceUrl, config.userAgent);
  const songs = parseSongs(html)
    .slice(0, config.maxItems)
    .map((song) => normalizeSong(song, config.sourceUrl));

  if (config.writeEnabled) {
    throw new Error("DB 저장 함수는 스키마 적용 후 연결합니다. SCRAPER_WRITE_ENABLED를 false로 설정해 주세요.");
  }

  return {
    songs,
    parsed: songs.length,
    saved: 0,
    writeEnabled: false,
    elapsedMs: Math.round(performance.now() - startedAt),
  };
}
