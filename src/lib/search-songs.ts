import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { SearchSectionType, TjSearchParams } from "@/scraper/types";

const SECTION_DEFINITIONS: Array<{ type: SearchSectionType; label: string }> = [
  { type: "1", label: "곡 제목" },
  { type: "2", label: "가수" },
  { type: "4", label: "작사가" },
  { type: "8", label: "작곡가" },
  { type: "16", label: "곡 번호" },
];

const FIELD_BY_TYPE = {
  "1": "title",
  "2": "artist",
  "4": "lyricist",
  "8": "composer",
  "16": "tj_number",
} as const;

const PUBLIC_COLUMNS = "tj_number,title,artist,lyricist,composer,badges";

interface PublicSong {
  tj_number: string;
  title: string;
  artist: string;
  lyricist: string | null;
  composer: string | null;
  badges: string[];
}

interface DatabaseSearchResult {
  songs: PublicSong[];
  parsed: number;
  elapsedMs: number;
  page: number;
  pageSize: number;
  totalPages: number;
  sections?: Array<{ type: SearchSectionType; label: string; songs: PublicSong[] }>;
  sourcePagesScanned: number;
  truncated: boolean;
  nextCursor: string | null;
  source: "supabase";
}

/** 사용자 입력이 PostgREST 검색 패턴을 확장하지 않도록 와일드카드를 제거한다. */
function sanitizeKeyword(keyword: string): string {
  return keyword.replace(/[%_]/g, "").replace(/\s+/g, " ").trim();
}

/** 다음 DB offset을 URL에 직접 노출하지 않는 cursor로 변환한다. */
function encodeCursor(offset: number): string {
  return Buffer.from(JSON.stringify({ offset })).toString("base64url");
}

/** 클라이언트가 보낸 cursor에서 검증된 DB offset만 복원한다. */
function decodeCursor(cursor?: string | null): number {
  if (!cursor) return 0;
  try {
    const value = JSON.parse(Buffer.from(cursor, "base64url").toString("utf8")) as { offset?: unknown };
    const offset = Number(value.offset);
    if (!Number.isInteger(offset) || offset < 0 || offset > 1_000_000) throw new Error();
    return offset;
  } catch {
    throw new Error("검색 cursor가 올바르지 않습니다.");
  }
}

/** 선택한 필드와 국가를 기준으로 Supabase에서 한 페이지보다 한 곡 더 조회한다. */
async function searchSection(
  params: TjSearchParams,
  searchType: SearchSectionType,
  limit: number,
  offset = 0,
): Promise<{ songs: PublicSong[]; hasMore: boolean }> {
  const keyword = sanitizeKeyword(params.searchText);
  if (!keyword) return { songs: [], hasMore: false };
  const field = FIELD_BY_TYPE[searchType];
  const client = createSupabaseServerClient();
  let query = client
    .from("songs")
    .select(PUBLIC_COLUMNS)
    .eq("nation_type", params.nationType)
    .order("tj_number", { ascending: true })
    .range(offset, offset + limit);

  query = params.exactMatch
    ? query.eq(field, keyword)
    : query.ilike(field, `%${keyword}%`);

  const { data, error } = await query;
  if (error) throw new Error(`Supabase 검색 실패: ${error.message}`);
  const rows = (data ?? []) as unknown as PublicSong[];
  return { songs: rows.slice(0, limit), hasMore: rows.length > limit };
}

/** UI 검색 조건을 Supabase 부분 검색과 cursor 페이지네이션으로 실행한다. */
export async function searchSongsFromDatabase(
  params: TjSearchParams,
  cursor?: string | null,
): Promise<DatabaseSearchResult> {
  const startedAt = performance.now();

  if (params.searchType === "0") {
    const sections = await Promise.all(SECTION_DEFINITIONS.map(async (definition) => ({
      ...definition,
      songs: (await searchSection(params, definition.type, 5)).songs,
    })));
    const parsed = new Set(sections.flatMap((section) => section.songs.map((song) => song.tj_number))).size;
    return {
      songs: [], parsed, elapsedMs: Math.round(performance.now() - startedAt),
      page: 1, pageSize: params.pageSize, totalPages: 1, sections,
      sourcePagesScanned: 0, truncated: false, nextCursor: null, source: "supabase",
    };
  }

  const offset = decodeCursor(cursor);
  const result = await searchSection(params, params.searchType, params.pageSize, offset);
  return {
    songs: result.songs,
    parsed: result.songs.length,
    elapsedMs: Math.round(performance.now() - startedAt),
    page: Math.floor(offset / params.pageSize) + 1,
    pageSize: params.pageSize,
    totalPages: result.hasMore ? Math.floor(offset / params.pageSize) + 2 : Math.floor(offset / params.pageSize) + 1,
    sourcePagesScanned: 0,
    truncated: result.hasMore,
    nextCursor: result.hasMore ? encodeCursor(offset + params.pageSize) : null,
    source: "supabase",
  };
}
