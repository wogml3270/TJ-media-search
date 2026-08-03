import { pathToFileURL } from "node:url";
import { loadScraperConfig } from "./config";
import { saveSongs } from "./save-songs";
import type { AccompanimentType, SongRecord } from "./types";

const REQUEST_TIMEOUT_MS = 15_000;
const DEFAULT_MONTH_COUNT = 2;
const MAX_MONTH_COUNT = 12;

interface LatestSongItem {
  pro: number | string;
  indexTitle: string;
  indexSong: string;
  word?: string;
  com?: string;
  icongubun?: string;
  mv_yn?: string;
  publishdate?: string;
}

interface LatestSongResponse {
  resultCode?: string;
  resultMsg?: string;
  resultData?: {
    items?: LatestSongItem[];
  };
}

/** 한국 시간 기준 현재 달부터 지정한 개수만큼 YYYYMM 목록을 만든다. */
export function createRecentMonths(count: number, now = new Date()): string[] {
  const safeCount = Math.min(Math.max(Math.trunc(count), 1), MAX_MONTH_COUNT);
  const koreaNow = new Date(now.getTime() + 9 * 60 * 60 * 1000);
  return Array.from({ length: safeCount }, (_, index) => {
    const date = new Date(Date.UTC(koreaNow.getUTCFullYear(), koreaNow.getUTCMonth() - index, 1));
    return `${date.getUTCFullYear()}${String(date.getUTCMonth() + 1).padStart(2, "0")}`;
  });
}

/** TJ 최신곡 아이콘 값을 기존 badges와 반주 타입 형식으로 변환한다. */
function parseLatestBadges(item: LatestSongItem): { badges: string[]; accompanimentType: AccompanimentType } {
  const iconBadges = (item.icongubun ?? "")
    .toUpperCase()
    .split(/[^A-Z]+/)
    .filter(Boolean);
  if (item.mv_yn?.toUpperCase() === "Y") iconBadges.push("MV");
  const badges = [...new Set(iconBadges)];
  return {
    badges,
    accompanimentType: badges.includes("LIVE") ? "LIVE" : badges.includes("MR") ? "MR" : "STANDARD",
  };
}

/** 최신곡 API 한 항목을 songs 테이블 upsert 형식으로 정규화한다. */
export function normalizeLatestSong(item: LatestSongItem, sourceUrl: string, now = new Date()): SongRecord {
  const { badges, accompanimentType } = parseLatestBadges(item);
  const timestamp = now.toISOString();
  const clean = (value: unknown) => String(value ?? "").replace(/\s+/g, " ").trim();
  const optional = (value: unknown) => clean(value) || null;
  return {
    tj_number: clean(item.pro),
    title: clean(item.indexTitle),
    artist: clean(item.indexSong),
    lyricist: optional(item.word),
    composer: optional(item.com),
    accompaniment_type: accompanimentType,
    has_music_video: badges.includes("MV"),
    badges,
    source_url: sourceUrl,
    published_at: optional(item.publishdate),
    last_seen_at: timestamp,
    updated_at: timestamp,
  };
}

/** TJ 최신곡 API에서 특정 월의 전체 목록을 한 번 조회한다. */
async function fetchLatestSongs(
  endpoint: string,
  searchMonth: string,
  userAgent?: string,
): Promise<LatestSongItem[]> {
  const response = await fetch(endpoint, {
    method: "POST",
    headers: {
      "Content-Type": "application/x-www-form-urlencoded; charset=UTF-8",
      ...(userAgent ? { "User-Agent": userAgent } : {}),
    },
    body: new URLSearchParams({ searchYm: searchMonth }),
    signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
  });
  if (!response.ok) throw new Error(`TJ 최신곡 요청 실패: HTTP ${response.status}`);
  const body = await response.json() as LatestSongResponse;
  if (body.resultCode !== "99") throw new Error(`TJ 최신곡 응답 실패: ${body.resultMsg || "알 수 없는 오류"}`);
  return body.resultData?.items ?? [];
}

/** 현재 달과 직전 달 최신곡을 조회해 Supabase에 안전하게 upsert한다. */
export async function syncLatestSongs(): Promise<void> {
  const config = loadScraperConfig();
  if (!config.writeEnabled) throw new Error("최신곡 동기화는 SCRAPER_WRITE_ENABLED=true일 때만 실행할 수 있습니다.");
  const monthCount = Number(process.env.LATEST_MONTH_COUNT) || DEFAULT_MONTH_COUNT;
  const endpoint = new URL("/legacy/api/newSongOfMonth", config.baseUrl).toString();
  let totalSaved = 0;

  for (const month of createRecentMonths(monthCount)) {
    const items = await fetchLatestSongs(endpoint, month, config.userAgent);
    const songs = [...new Map(items
      .map((item) => normalizeLatestSong(item, endpoint))
      .filter((song) => song.tj_number && song.title && song.artist)
      .map((song) => [song.tj_number, song])).values()];
    const saved = await saveSongs(songs);
    totalSaved += saved;
    console.info(`${month} 최신곡 ${songs.length}곡 upsert 완료`);
  }

  console.info(`최신곡 동기화 완료 · 총 ${totalSaved}건 upsert`);
}

// 테스트에서 이 파일을 import할 때는 네트워크 동기화를 실행하지 않는다.
const isDirectExecution = process.argv[1]
  ? import.meta.url === pathToFileURL(process.argv[1]).href
  : false;

if (isDirectExecution) {
  syncLatestSongs().catch((error: unknown) => {
    console.error(error instanceof Error ? error.message : "최신곡 동기화 중 알 수 없는 오류가 발생했습니다.");
    process.exitCode = 1;
  });
}
