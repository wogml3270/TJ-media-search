import { pathToFileURL } from "node:url";
import { loadScraperConfig } from "./config";
import { fetchPage } from "./fetch-page";
import { parseSongs, parseTotalPages } from "./parse-songs";
import { saveSongs } from "./save-songs";
import { buildTjSearchUrl } from "./tj-search";
import type { AccompanimentType, NationType, SongRecord } from "./types";

const REQUEST_TIMEOUT_MS = 15_000;
const DEFAULT_MONTH_COUNT = 2;
const MAX_MONTH_COUNT = 12;

// TJ 최신곡 API에는 국가 코드가 없어 국가별 검색(곡번호)으로 분류한다.
// 곡번호 앞 3자리를 공유하는 곡들을 한 번의 검색으로 묶어 확인하고,
// 결과가 잘렸거나 남은 곡은 곡번호 전체로 개별 확인한다.
const NATION_SEARCH_NATIONS: readonly NationType[] = ["KOR", "ENG", "JPN"];
const NATION_SEARCH_PREFIX_LENGTH = 3;
const NATION_SEARCH_PAGE_SIZE = 100;
const NATION_SEARCH_SONG_PAGE_SIZE = 15;
const DEFAULT_NATION_SEARCH_DELAY_MS = 750;
// TJ 검색이 연속으로 실패할 때 개별 확인이 폭주하지 않도록 한 실행에서 개별 확인할 곡 수를 제한한다.
const MAX_NATION_FALLBACK_SONGS = 50;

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

export interface NationSearchOptions {
  baseUrl: string;
  userAgent?: string;
  fetchHtml?: (url: string, userAgent?: string) => Promise<string>;
  delayMs?: number;
  onWarn?: (message: string) => void;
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

/** 최신곡 API 한 항목을 songs 테이블 upsert 형식으로 정규화한다. 국가를 확인한 곡만 nation_type을 넣는다. */
export function normalizeLatestSong(
  item: LatestSongItem,
  sourceUrl: string,
  now = new Date(),
  nationType?: NationType,
): SongRecord {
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
    ...(nationType ? { nation_type: nationType } : {}),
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

/** 곡번호 앞자리가 같은 곡들을 국가별 검색 한 번으로 확인하기 위한 접두사 목록을 만든다. */
export function buildNationSearchPrefixes(tjNumbers: Iterable<string>): string[] {
  const prefixes = new Set<string>();
  for (const raw of tjNumbers) {
    const tjNumber = raw.trim();
    if (tjNumber.length <= NATION_SEARCH_PREFIX_LENGTH) continue;
    prefixes.add(tjNumber.slice(0, NATION_SEARCH_PREFIX_LENGTH));
  }
  return [...prefixes].sort();
}

/** 국가 분류 결과를 nation_type을 넣은 곡과 넣지 않은 곡으로 나눈다. */
export function splitSongsByNation(
  songs: SongRecord[],
  nationByNumber: Map<string, NationType>,
): { classified: SongRecord[]; unclassified: SongRecord[] } {
  const classified: SongRecord[] = [];
  const unclassified: SongRecord[] = [];
  for (const song of songs) {
    const nationType = nationByNumber.get(song.tj_number);
    if (nationType) classified.push({ ...song, nation_type: nationType });
    else unclassified.push(song);
  }
  return { classified, unclassified };
}

/**
 * 최신곡 곡번호들의 국가(KOR·ENG·JPN)를 TJ 국가별 검색으로 판별한다.
 * TJ 최신곡 API 응답에는 국가 필드가 없으므로, 곡번호 접두사로 묶어 국가별 곡번호 검색 결과에
 * 같은 곡번호가 있는지로 확인한다. 결과가 잘린 접두사나 남은 곡은 곡번호 전체로 다시 확인한다.
 * 확인하지 못한 곡(메들리·중국곡 등)은 결과에 넣지 않는다.
 */
export async function resolveLatestNationTypes(
  tjNumbers: string[],
  options: NationSearchOptions,
): Promise<Map<string, NationType>> {
  const targets = new Set(tjNumbers.map((number) => number.trim()).filter(Boolean));
  const resolved = new Map<string, NationType>();
  if (targets.size === 0) return resolved;

  const fetchHtml = options.fetchHtml ?? fetchPage;
  const delayMs = Math.max(0, options.delayMs ?? DEFAULT_NATION_SEARCH_DELAY_MS);
  const pause = () => delayMs > 0 ? new Promise<void>((resolve) => setTimeout(resolve, delayMs)) : Promise.resolve();
  const warn = options.onWarn ?? ((message: string) => console.warn(message));

  const searchNationNumbers = async (nationType: NationType, searchText: string, pageSize: 15 | 100) => {
    const url = buildTjSearchUrl(options.baseUrl, {
      nationType,
      searchType: "16",
      searchText,
      page: 1,
      pageSize,
      exactMatch: false,
    }).toString();
    try {
      const html = await fetchHtml(url, options.userAgent);
      const numbers = new Set(parseSongs(html).map((song) => song.tjNumber.trim()));
      return { numbers, totalPages: parseTotalPages(html) };
    } catch (error) {
      warn(`TJ 국가 검색 실패(${nationType} ${searchText}): ${error instanceof Error ? error.message : String(error)}`);
      return null;
    } finally {
      await pause();
    }
  };

  const prefixes = buildNationSearchPrefixes(targets);
  // 접두사 검색이 첫 페이지(100곡)만 읽었는지 국가별로 기록한다.
  const bucketStatus = new Map<string, "complete" | "truncated" | "failed">();

  for (const nationType of NATION_SEARCH_NATIONS) {
    for (const prefix of prefixes) {
      const key = `${nationType}:${prefix}`;
      const result = await searchNationNumbers(nationType, prefix, NATION_SEARCH_PAGE_SIZE);
      if (!result) {
        bucketStatus.set(key, "failed");
        continue;
      }
      bucketStatus.set(key, result.totalPages > 1 ? "truncated" : "complete");
      for (const number of result.numbers) {
        if (!targets.has(number) || resolved.has(number)) continue;
        resolved.set(number, nationType);
      }
    }
  }

  // 접두사 검색으로 끝까지 확인하지 못한 곡만 곡번호 전체로 개별 확인한다.
  const fallbackNumbers: string[] = [];
  for (const number of targets) {
    if (resolved.has(number)) continue;
    const prefix = number.slice(0, NATION_SEARCH_PREFIX_LENGTH);
    const needsFallback = number.length <= NATION_SEARCH_PREFIX_LENGTH || NATION_SEARCH_NATIONS.some((nationType) => {
      const status = bucketStatus.get(`${nationType}:${prefix}`);
      return status !== "complete";
    });
    if (needsFallback) fallbackNumbers.push(number);
  }

  for (const number of fallbackNumbers.slice(0, MAX_NATION_FALLBACK_SONGS)) {
    for (const nationType of NATION_SEARCH_NATIONS) {
      const result = await searchNationNumbers(nationType, number, NATION_SEARCH_SONG_PAGE_SIZE);
      if (result?.numbers.has(number)) {
        resolved.set(number, nationType);
        break;
      }
    }
  }
  if (fallbackNumbers.length > MAX_NATION_FALLBACK_SONGS) {
    warn(`국가 개별 확인 대상이 ${fallbackNumbers.length}곡이라 이번 실행에서는 ${MAX_NATION_FALLBACK_SONGS}곡만 확인합니다. 확인하지 못한 곡은 기존 국가 값을 유지합니다.`);
  }

  return resolved;
}

/** 현재 달과 직전 달 최신곡을 조회해 국가를 확인한 뒤 Supabase에 안전하게 upsert한다. */
export async function syncLatestSongs(): Promise<void> {
  const config = loadScraperConfig();
  if (!config.writeEnabled) throw new Error("최신곡 동기화는 SCRAPER_WRITE_ENABLED=true일 때만 실행할 수 있습니다.");
  const monthCount = Number(process.env.LATEST_MONTH_COUNT) || DEFAULT_MONTH_COUNT;
  const endpoint = new URL("/legacy/api/newSongOfMonth", config.baseUrl).toString();

  // TJ 최신곡 API는 지정한 달부터 현재까지의 곡을 돌려주므로 월별 결과에 겹치는 곡이 있다.
  const songsByNumber = new Map<string, SongRecord>();
  for (const month of createRecentMonths(monthCount)) {
    const items = await fetchLatestSongs(endpoint, month, config.userAgent);
    const monthSongs = items
      .map((item) => normalizeLatestSong(item, endpoint))
      .filter((song) => song.tj_number && song.title && song.artist);
    for (const song of monthSongs) {
      if (!songsByNumber.has(song.tj_number)) songsByNumber.set(song.tj_number, song);
    }
    console.info(`${month} 최신곡 ${monthSongs.length}곡 조회`);
  }

  let nationByNumber = new Map<string, NationType>();
  try {
    nationByNumber = await resolveLatestNationTypes([...songsByNumber.keys()], {
      baseUrl: config.baseUrl,
      userAgent: config.userAgent,
    });
  } catch (error) {
    console.warn(`최신곡 국가 분류를 건너뛰고 동기화를 계속합니다: ${error instanceof Error ? error.message : String(error)}`);
  }

  const { classified, unclassified } = splitSongsByNation([...songsByNumber.values()], nationByNumber);

  // 국가를 확인한 곡만 nation_type을 채우고, 확인하지 못한 곡은 nation_type을 보내지 않아 기존 DB 값을 유지한다.
  const savedClassified = await saveSongs(classified);
  const savedUnclassified = await saveSongs(unclassified);
  const nationSummary = NATION_SEARCH_NATIONS
    .map((nationType) => `${nationType} ${classified.filter((song) => song.nation_type === nationType).length}`)
    .join(" · ");
  console.info(`최신곡 ${songsByNumber.size}곡 upsert 완료 · 국가 ${nationSummary} · 미분류 ${unclassified.length}`);
  console.info(`최신곡 동기화 완료 · 총 ${savedClassified + savedUnclassified}건 upsert`);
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
