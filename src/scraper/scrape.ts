import { loadScraperConfig } from "./config";
import { fetchPage } from "./fetch-page";
import { normalizeSong } from "./normalize";
import { parseSongNumberSongs, parseSongs, parseTotalPages } from "./parse-songs";
import { buildTjSearchUrl } from "./tj-search";
import { saveSongs } from "./save-songs";
import type { SearchSectionType, SongRecord, TjSearchParams } from "./types";

export interface SongSection {
  type: SearchSectionType;
  label: string;
  songs: SongRecord[];
}

export interface ScrapeResult {
  songs: SongRecord[];
  parsed: number;
  saved: number;
  writeEnabled: boolean;
  elapsedMs: number;
  page: number;
  pageSize: number;
  totalPages: number;
  sections?: SongSection[];
  sourcePagesScanned: number;
  truncated: boolean;
  nextCursor: string | null;
}

const SOURCE_PAGE_SIZE = 15;
const SOURCE_PAGES_PER_REQUEST = 1;
interface CursorPosition { page: number; offset: number }

/**
 * 동일한 TJ 곡 번호가 여러 번 나타나면 첫 번째 곡만 유지한다.
 * @param songs 정규화를 마친 곡 목록
 * @returns tj_number가 유일한 곡 목록
 */
export function deduplicateSongs(songs: SongRecord[]): SongRecord[] {
  const uniqueSongs = new Map<string, SongRecord>();

  for (const song of songs) {
    const existing = uniqueSongs.get(song.tj_number);

    if (!existing) {
      uniqueSongs.set(song.tj_number, song);
      continue;
    }

    uniqueSongs.set(song.tj_number, {
      ...existing,
      composer: existing.composer ?? song.composer,
      lyricist: existing.lyricist ?? song.lyricist,
      badges: [...new Set([...existing.badges, ...song.badges])],
      has_music_video: existing.has_music_video || song.has_music_video,
    });
  }

  return [...uniqueSongs.values()];
}

/** 선택한 검색 필드가 사용자의 전체 검색어를 포함하는 곡만 남긴다. */
export function filterSongsBySearchField(songs: SongRecord[], params: TjSearchParams): SongRecord[] {
  // 일본곡은 한글 독음을 일본어 원문에 매칭하므로 문자열을 직접 비교할 수 없다.
  if (params.nationType === "JPN") return songs;

  const fieldByType = {
    "1": "title",
    "2": "artist",
    "4": "lyricist",
    "8": "composer",
    "16": "tj_number",
  } as const;
  const keyword = params.searchText.replace(/\s+/g, " ").trim().toLocaleLowerCase();

  // 정확히 일치를 선택한 곡번호 검색에서만 입력 번호와 완전히 같은 곡으로 제한한다.
  if (params.searchType === "16") {
    return songs.filter((song) => params.exactMatch
      ? song.tj_number.trim() === keyword
      : song.tj_number.trim().includes(keyword));
  }

  const field = fieldByType[params.searchType as keyof typeof fieldByType];
  if (!field) return songs;

  return songs.filter((song) => {
    const value = (song[field] ?? "").replace(/\s+/g, " ").trim().toLocaleLowerCase();
    return params.exactMatch ? value === keyword : value.includes(keyword);
  });
}

/** TJ가 다중 단어 검색을 지원하지 않아 가장 긴 단어를 후보 검색어로 선택한다. */
export function selectSourceSearchText(searchText: string): string {
  const tokens = searchText.trim().split(/\s+/).filter(Boolean);
  return tokens.reduce((longest, token) => token.length > longest.length ? token : longest, tokens[0] ?? "");
}

/** 필터링을 끝낸 곡 목록을 우리 서비스 기준 페이지로 나눈다. */
export function paginateSongs(songs: SongRecord[], page: number, pageSize: number): SongRecord[] {
  const startIndex = (page - 1) * pageSize;
  return songs.slice(startIndex, startIndex + pageSize);
}

/** 다음 원본 페이지 위치의 구현 세부사항을 감춘 cursor를 만든다. */
function encodeCursor(pages: Record<string, CursorPosition>): string {
  return Buffer.from(JSON.stringify(pages)).toString("base64url");
}

/** cursor를 검증하고 각 검색 기준에서 이어서 읽을 TJ 원본 페이지를 복원한다. */
function decodeCursor(cursor?: string | null): Record<string, CursorPosition> {
  if (!cursor) return {};
  try {
    const parsed = JSON.parse(Buffer.from(cursor, "base64url").toString("utf8")) as Record<string, unknown>;
    return Object.fromEntries(Object.entries(parsed).map(([key, value]) => {
      const position = value as Partial<CursorPosition>;
      const page = Number(position.page);
      const offset = Number(position.offset ?? 0);
      if (!Number.isInteger(page) || page < 1 || page > 10_000 || !Number.isInteger(offset) || offset < 0 || offset >= SOURCE_PAGE_SIZE) throw new Error();
      return [key, { page, offset }];
    }));
  } catch {
    throw new Error("검색 cursor가 올바르지 않습니다.");
  }
}

/** TJ 원본을 요청당 한 페이지만 읽고 다음 조회 위치를 함께 반환한다. */
async function collectMatchingSongChunk(
  params: TjSearchParams,
  baseUrl: string,
  userAgent?: string,
  startPosition: CursorPosition = { page: 1, offset: 0 },
): Promise<{ songs: SongRecord[]; sourcePagesScanned: number; nextPosition: CursorPosition | null }> {
  const collected: SongRecord[] = [];
  const startPage = startPosition.page;
  let totalSourcePages = startPage;
  let sourcePagesScanned = 0;
  const lastPage = startPage + SOURCE_PAGES_PER_REQUEST - 1;

  for (let page = startPage; page <= Math.min(totalSourcePages, lastPage); page += 1) {
    const sourceParams = {
      ...params,
      // TJ 직접 곡번호 검색이 결과를 누락할 수 있어 통합검색의 곡 번호 영역을 사용한다.
      searchType: params.searchType === "16" ? "0" as const : params.searchType,
      searchText: selectSourceSearchText(params.searchText),
      exactMatch: false,
      page,
      pageSize: SOURCE_PAGE_SIZE as 15,
    };
    const sourceUrl = buildTjSearchUrl(baseUrl, sourceParams);
    const html = await fetchPage(sourceUrl.toString(), userAgent);
    if (page === startPage) totalSourcePages = Math.max(page, parseTotalPages(html));

    const rawSongs = params.searchType === "16" ? parseSongNumberSongs(html) : parseSongs(html);
    const normalized = rawSongs.map((song) => normalizeSong(song, sourceUrl.toString()));
    collected.push(...filterSongsBySearchField(normalized, params));
    sourcePagesScanned += 1;

    // 연속 요청 사이에 짧은 간격을 두어 TJ 서버에 순간 부하를 주지 않는다.
    if (page < Math.min(totalSourcePages, lastPage)) {
      await new Promise((resolve) => setTimeout(resolve, 75));
    }
  }

  const uniqueSongs = deduplicateSongs(collected);
  const songs = uniqueSongs.slice(startPosition.offset, startPosition.offset + params.pageSize);
  const nextOffset = startPosition.offset + songs.length;
  const hasMoreInCurrentPage = nextOffset < uniqueSongs.length;
  return {
    songs,
    sourcePagesScanned,
    nextPosition: hasMoreInCurrentPage
      ? { page: startPage, offset: nextOffset }
      : lastPage < totalSourcePages ? { page: lastPage + 1, offset: 0 } : null,
  };
}

/**
 * HTML 요청부터 파싱과 정규화까지 크롤링 흐름을 한 번 실행한다.
 * URL과 시크릿은 서버 환경변수에서만 읽고 결과에는 포함하지 않는다.
 * @returns 화면에 안전하게 전달할 곡 목록과 실행 요약
 */
export async function scrapeSongs(searchParams: TjSearchParams, cursor?: string | null): Promise<ScrapeResult> {
  const startedAt = performance.now();
  const config = loadScraperConfig();

  if (searchParams.searchType === "0") {
    const sectionDefinitions: Array<{ type: SearchSectionType; label: string }> = [
      { type: "1", label: "곡 제목" },
      { type: "2", label: "가수" },
      { type: "4", label: "작사가" },
      { type: "8", label: "작곡가" },
      { type: "16", label: "곡 번호" },
    ];
    const sections: SongSection[] = [];
    let sourcePagesScanned = 0;
    const cursorPages = decodeCursor(cursor);
    const isContinuedSearch = Boolean(cursor);
    const nextCursorPages: Record<string, CursorPosition> = {};

    // 섹션을 순차 조회해 TJ 서버에 네 검색을 동시에 몰아 보내지 않는다.
    for (const definition of sectionDefinitions) {
      // 이전 cursor에 없는 검색 기준은 이미 마지막 TJ 페이지까지 확인한 상태다.
      if (isContinuedSearch && !cursorPages[definition.type]) {
        sections.push({ ...definition, songs: [] });
        continue;
      }
      const collected = await collectMatchingSongChunk(
        { ...searchParams, searchType: definition.type },
        config.baseUrl,
        config.userAgent,
        cursorPages[definition.type] ?? { page: 1, offset: 0 },
      );
      sourcePagesScanned += collected.sourcePagesScanned;
      if (collected.nextPosition) nextCursorPages[definition.type] = collected.nextPosition;
      sections.push({ ...definition, songs: collected.songs.slice(0, 5) });
    }

    const recordsToSave = deduplicateSongs(sections.flatMap((section) => section.songs));
    const saved = config.writeEnabled ? await saveSongs(recordsToSave) : 0;

    return {
      songs: [],
      parsed: recordsToSave.length,
      saved,
      writeEnabled: config.writeEnabled,
      elapsedMs: Math.round(performance.now() - startedAt),
      page: 1,
      pageSize: searchParams.pageSize,
      totalPages: 1,
      sections,
      sourcePagesScanned,
      truncated: Object.keys(nextCursorPages).length > 0,
      nextCursor: Object.keys(nextCursorPages).length > 0 ? encodeCursor(nextCursorPages) : null,
    };
  }

  const cursorPages = decodeCursor(cursor);
  const collected = await collectMatchingSongChunk(
    searchParams,
    config.baseUrl,
    config.userAgent,
    cursorPages[searchParams.searchType] ?? { page: 1, offset: 0 },
  );
  const songs = collected.songs;
  const saved = config.writeEnabled ? await saveSongs(collected.songs) : 0;

  return {
    songs,
    parsed: collected.songs.length,
    saved,
    writeEnabled: config.writeEnabled,
    elapsedMs: Math.round(performance.now() - startedAt),
    page: searchParams.page,
    pageSize: searchParams.pageSize,
    totalPages: 1,
    sourcePagesScanned: collected.sourcePagesScanned,
    truncated: collected.nextPosition !== null,
    nextCursor: collected.nextPosition ? encodeCursor({ [searchParams.searchType]: collected.nextPosition }) : null,
  };
}
