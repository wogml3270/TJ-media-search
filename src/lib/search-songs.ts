import type { SupabaseClient } from "@supabase/supabase-js";
import { DEFAULT_SONG_SORT, sortSongsByTitle, type SongSort } from "@/lib/song-sort";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { SearchSectionType, TjSearchParams } from "@/scraper/types";

const SECTION_DEFINITIONS: Array<{ type: SearchSectionType; label: string }> = [
  { type: "1", label: "곡 제목" },
  { type: "2", label: "가수" },
  { type: "4", label: "작사가" },
  { type: "8", label: "작곡가" },
  { type: "16", label: "곡 번호" },
];

const SONG_COLUMNS = "tj_number,title,artist,lyricist,composer,badges";
// Supabase PostgREST는 한 요청에 최대 1000행을 돌려주므로 후보를 1000행씩 나눠 읽는다.
const FETCH_BATCH_SIZE = 1000;
// 가나다순은 제목 비교를 앱에서 해야 해서 후보를 모두 읽는다. 지나치게 넓은 검색에서 응답이 느려지지 않도록 최신순 상한을 두고,
// 상한을 넘으면 최신곡부터 상한만큼만 가나다순으로 보여준다.
const MAX_TITLE_SORT_CANDIDATES = 5000;
const ALIAS_FETCH_LIMIT = 1000;
const IN_CHUNK_SIZE = 100;

const HANGUL_INITIALS = ["ㄱ", "ㄲ", "ㄴ", "ㄷ", "ㄸ", "ㄹ", "ㅁ", "ㅂ", "ㅃ", "ㅅ", "ㅆ", "ㅇ", "ㅈ", "ㅉ", "ㅊ", "ㅋ", "ㅌ", "ㅍ", "ㅎ"];

interface PublicSong {
  tj_number: string;
  title: string;
  artist: string;
  lyricist: string | null;
  composer: string | null;
  badges: string[];
}

interface TitleCandidate {
  tj_number: string;
  title: string;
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
  sort?: SongSort;
  total?: number;
  sortCapped?: boolean;
}

/** 사용자 입력이 PostgREST 검색 패턴을 확장하지 않도록 와일드카드를 제거한다. */
function sanitizeKeyword(keyword: string): string {
  return keyword.replace(/[%_]/g, "").replace(/\s+/g, " ").trim();
}

/** 검색 비교 시 띄어쓰기와 영문 대소문자 차이를 제거한다. */
export function compactSearchText(keyword: string): string {
  return sanitizeKeyword(keyword).replace(/\s+/gu, "").toLocaleLowerCase();
}

/**
 * 한글 문자열에서 초성만 뽑고 나머지 문자는 소문자로 남긴다.
 * DB의 public.extract_korean_choseong()과 같은 규칙을 앱에서 재현한 것이다.
 */
export function extractChoseong(input: string): string {
  let result = "";
  for (const character of input) {
    const codepoint = character.codePointAt(0) ?? 0;
    if (codepoint >= 44032 && codepoint <= 55203) {
      result += HANGUL_INITIALS[Math.floor((codepoint - 44032) / 588)];
    } else if (!/\s/u.test(character)) {
      result += character.toLowerCase();
    }
  }
  return result;
}

/** PostgREST의 or 필터 안에서 쉼표·괄호·따옴표가 구분자로 해석되지 않도록 값을 큰따옴표로 감싼다. */
export function quotePostgrestValue(value: string): string {
  return `"${value.replace(/\\/g, "\\\\").replace(/"/g, '\\"')}"`;
}

/** 검색어(공백 제거)가 자음 ㄱ~ㅎ로만 이루어졌는지 검사한다. 초성 검색을 켜는 조건이다. */
function isChoseongKeyword(compactKeyword: string): boolean {
  return /^[ㄱ-ㅎ]+$/u.test(compactKeyword);
}

/** or 필터의 in 목록에 넣을 값이다. 영숫자만 있으면 그대로, 그 외에는 따옴표로 감싼다. */
function formatInValue(value: string): string {
  return /^[0-9A-Za-z]+$/u.test(value) ? value : quotePostgrestValue(value);
}

function chunkValues<T>(values: readonly T[], size: number): T[][] {
  const chunks: T[][] = [];
  for (let index = 0; index < values.length; index += size) chunks.push(values.slice(index, index + size));
  return chunks;
}

/**
 * 검색 기준 하나에 해당하는 PostgREST or 조건 목록을 만든다.
 * DB의 search_songs_flexible()과 같은 규칙(공백 제거 부분 일치·초성·발음 별칭)을 그대로 옮겼다.
 */
export function buildMatchConditions(
  params: Pick<TjSearchParams, "searchType" | "searchText" | "exactMatch">,
  aliasTjNumbers: readonly string[] = [],
): string[] {
  const keyword = sanitizeKeyword(params.searchText);
  const compact = keyword.replace(/\s+/gu, "").toLocaleLowerCase();
  const operator = params.exactMatch ? "eq" : "like";
  const pattern = (value: string) => quotePostgrestValue(params.exactMatch ? value : `%${value}%`);
  const conditions: string[] = [];

  if (params.searchType === "16") {
    conditions.push(`tj_number.${operator}.${pattern(keyword.trim())}`);
  } else if (params.searchType === "1") {
    conditions.push(`title_search_compact.${operator}.${pattern(compact)}`);
    // 초성 검색은 검색어 전체가 자음(ㄱ~ㅎ)로만 이루어졌을 때만 켜진다. DB 함수의 is_choseong과 같은 기준이다.
    if (isChoseongKeyword(compact)) conditions.push(`title_search_choseong.${operator}.${pattern(extractChoseong(keyword))}`);
  } else if (params.searchType === "2") {
    conditions.push(`artist_search_compact.${operator}.${pattern(compact)}`);
    if (isChoseongKeyword(compact)) conditions.push(`artist_search_choseong.${operator}.${pattern(extractChoseong(keyword))}`);
  } else if (params.searchType === "4") {
    conditions.push(`lyricist_search_compact.${operator}.${pattern(compact)}`);
  } else if (params.searchType === "8") {
    conditions.push(`composer_search_compact.${operator}.${pattern(compact)}`);
  }

  const uniqueAliases = [...new Set(aliasTjNumbers)];
  for (const chunk of chunkValues(uniqueAliases, IN_CHUNK_SIZE)) {
    conditions.push(`tj_number.in.(${chunk.map(formatInValue).join(",")})`);
  }
  return conditions;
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

/** 발음 별칭(히토리 등)이 색인된 곡번호를 찾는다. */
async function findAliasTjNumbers(
  client: SupabaseClient,
  searchType: TjSearchParams["searchType"],
  compact: string,
  exact: boolean,
): Promise<string[]> {
  if (searchType === "0" || searchType === "16") return [];
  let query = client
    .from("song_search_aliases")
    .select("tj_number")
    .eq("search_type", searchType)
    .limit(ALIAS_FETCH_LIMIT);
  query = exact ? query.eq("alias_compact", compact) : query.like("alias_compact", `%${compact}%`);
  const { data, error } = await query;
  if (error) throw new Error(`Supabase 검색 실패: ${error.message}`);
  return [...new Set(((data ?? []) as Array<{ tj_number: string }>).map((row) => row.tj_number))];
}

/** 검색 기준 하나의 or 필터 문자열을 만든다. */
async function buildOrFilter(client: SupabaseClient, params: TjSearchParams): Promise<string> {
  const aliases = await findAliasTjNumbers(client, params.searchType, compactSearchText(params.searchText), params.exactMatch);
  return buildMatchConditions(params, aliases).join(",");
}

/** 최신순: 등록일 내림차순(등록일이 없으면 곡번호 내림차순)으로 DB에서 정렬해 한 페이지만 읽는다. */
async function queryLatestSongs(
  client: SupabaseClient,
  params: TjSearchParams,
  limit: number,
  offset: number,
): Promise<{ songs: PublicSong[]; total: number }> {
  const orFilter = await buildOrFilter(client, params);
  let query = client.from("songs").select(SONG_COLUMNS, { count: "exact" }).or(orFilter);
  if (params.nationType !== "ALL") query = query.eq("nation_type", params.nationType);
  const { data, error, count } = await query
    .order("published_at", { ascending: false, nullsFirst: false })
    .order("tj_number", { ascending: false })
    .range(offset, offset + limit - 1);
  if (error) throw new Error(`Supabase 검색 실패: ${error.message}`);
  return { songs: (data ?? []) as unknown as PublicSong[], total: count ?? 0 };
}

/** 가나다순: 한글→영문→일본어 규칙으로 앱에서 비교해야 해서 제목 후보만 가볍게 모두 읽는다. */
async function collectTitleCandidates(
  client: SupabaseClient,
  params: TjSearchParams,
): Promise<{ candidates: TitleCandidate[]; capped: boolean }> {
  const orFilter = await buildOrFilter(client, params);
  const baseQuery = (select: string, count?: "exact") => {
    let query = client
      .from("songs")
      .select(select, count ? { count } : undefined)
      .or(orFilter)
      .order("published_at", { ascending: false, nullsFirst: false })
      .order("tj_number", { ascending: false });
    if (params.nationType !== "ALL") query = query.eq("nation_type", params.nationType);
    return query;
  };
  const { data: firstData, error: firstError, count } = await baseQuery("tj_number,title", "exact").range(0, FETCH_BATCH_SIZE - 1);
  if (firstError) throw new Error(`Supabase 검색 실패: ${firstError.message}`);
  const firstRows = (firstData ?? []) as unknown as TitleCandidate[];
  const total = count ?? firstRows.length;
  const limit = Math.min(total, MAX_TITLE_SORT_CANDIDATES);
  const candidates = [...firstRows];

  // 남은 후보는 1000행씩 나눠 병렬로 읽는다.
  const offsets: number[] = [];
  for (let offset = FETCH_BATCH_SIZE; offset < limit; offset += FETCH_BATCH_SIZE) offsets.push(offset);
  if (offsets.length > 0) {
    const batches = await Promise.all(offsets.map(async (offset) => {
      const end = Math.min(offset + FETCH_BATCH_SIZE, limit) - 1;
      const { data, error } = await baseQuery("tj_number,title").range(offset, end);
      if (error) throw new Error(`Supabase 검색 실패: ${error.message}`);
      return (data ?? []) as unknown as TitleCandidate[];
    }));
    for (const batch of batches) candidates.push(...batch);
  }
  return { candidates, capped: total > MAX_TITLE_SORT_CANDIDATES };
}

/** 정렬된 곡번호 목록에서 화면에 보여줄 한 페이지 분량의 전체 곡 정보를 읽는다. */
async function fetchSongsByTjNumbers(client: SupabaseClient, numbers: string[]): Promise<Map<string, PublicSong>> {
  const songs = new Map<string, PublicSong>();
  for (const chunk of chunkValues(numbers, IN_CHUNK_SIZE)) {
    const { data, error } = await client.from("songs").select(SONG_COLUMNS).in("tj_number", chunk);
    if (error) throw new Error(`Supabase 검색 실패: ${error.message}`);
    for (const row of (data ?? []) as unknown as PublicSong[]) songs.set(row.tj_number, row);
  }
  return songs;
}

/** 검색 기준 하나를 정렬 방식에 맞춰 조회한다. */
async function queryFieldSongs(
  client: SupabaseClient,
  params: TjSearchParams,
  sort: SongSort,
  limit: number,
  offset: number,
): Promise<{ songs: PublicSong[]; total: number; capped: boolean }> {
  if (sort === "latest") {
    const result = await queryLatestSongs(client, params, limit, offset);
    return { ...result, capped: false };
  }
  const { candidates, capped } = await collectTitleCandidates(client, params);
  const sorted = sortSongsByTitle(candidates);
  const pageCandidates = sorted.slice(offset, offset + limit);
  const songsByNumber = await fetchSongsByTjNumbers(client, pageCandidates.map((candidate) => candidate.tj_number));
  const songs = pageCandidates
    .map((candidate) => songsByNumber.get(candidate.tj_number))
    .filter((song): song is PublicSong => Boolean(song));
  return { songs, total: sorted.length, capped };
}

/** UI 검색 조건을 정렬 방식(최신순·가나다순)에 맞춰 Supabase에서 조회한다. */
export async function searchSongsFromDatabase(
  params: TjSearchParams,
  cursor?: string | null,
  sort: SongSort = DEFAULT_SONG_SORT,
): Promise<DatabaseSearchResult> {
  const startedAt = performance.now();
  const client = createSupabaseServerClient();

  if (params.searchType === "0") {
    const results = await Promise.all(SECTION_DEFINITIONS.map(async (definition) => ({
      ...definition,
      result: await queryFieldSongs(client, { ...params, searchType: definition.type }, sort, 5, 0),
    })));
    const sections = results.map(({ type, label, result }) => ({ type, label, songs: result.songs }));
    const parsed = new Set(sections.flatMap((section) => section.songs.map((song) => song.tj_number))).size;
    return {
      songs: [], parsed, elapsedMs: Math.round(performance.now() - startedAt),
      page: 1, pageSize: params.pageSize, totalPages: 1, sections,
      sourcePagesScanned: 0, truncated: false, nextCursor: null, source: "supabase", sort,
    };
  }

  const offset = decodeCursor(cursor);
  const { songs, total, capped } = await queryFieldSongs(client, params, sort, params.pageSize, offset);
  const hasMore = offset + songs.length < total;
  return {
    songs,
    parsed: songs.length,
    elapsedMs: Math.round(performance.now() - startedAt),
    page: Math.floor(offset / params.pageSize) + 1,
    pageSize: params.pageSize,
    total,
    totalPages: Math.max(1, Math.ceil(total / params.pageSize)),
    sourcePagesScanned: 0,
    truncated: hasMore,
    nextCursor: hasMore ? encodeCursor(offset + params.pageSize) : null,
    source: "supabase",
    sort,
    sortCapped: capped,
  };
}
