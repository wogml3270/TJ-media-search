import { sortToUrlValue, type SongSort } from "./song-sort";

/** 화면 표시용 곡 정보의 공통 타입이다. */
export interface DisplaySong {
  tj_number: string;
  title: string;
  artist: string;
  lyricist: string | null;
  composer: string | null;
  badges: string[];
}

/** 등록일 순 정렬에 사용하는 곡 정보 타입이다. */
export interface DatedSong {
  published_at: string | null;
}

/** 한국 시간 기준 현재 연월을 YYYY-MM 형식으로 반환한다. */
export function currentKoreaMonth(now: Date = new Date()): string {
  const koreaNow = new Date(now.getTime() + 9 * 60 * 60 * 1000);
  return `${koreaNow.getUTCFullYear()}-${String(koreaNow.getUTCMonth() + 1).padStart(2, "0")}`;
}

/** YYYY-MM 형식의 월 문자열이 올바른지 검사한다. */
export function isValidMonth(month: string): boolean {
  return /^\d{4}-(0[1-9]|1[0-2])$/.test(month);
}

/** YYYY-MM-DD 형식의 날짜가 실제 달력에 존재하는지 검사한다. */
export function isValidDate(date: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return false;
  const [year, month, day] = date.split("-").map(Number);
  if (year < 2000 || year > 2100) return false;
  const parsed = new Date(Date.UTC(year, month - 1, day));
  return parsed.getUTCFullYear() === year && parsed.getUTCMonth() === month - 1 && parsed.getUTCDate() === day;
}

/** YYYY-MM 월을 지정한 개월 수만큼 앞뒤로 이동한다. */
export function shiftMonth(month: string, delta: number): string {
  const [year, monthNumber] = month.split("-").map(Number);
  const shifted = new Date(Date.UTC(year, monthNumber - 1 + delta, 1));
  return `${shifted.getUTCFullYear()}-${String(shifted.getUTCMonth() + 1).padStart(2, "0")}`;
}

/** YYYY-MM 월을 'YYYY년 N월' 표기로 통일한다. */
export function formatMonthLabel(month: string): string {
  const [year, monthNumber] = month.split("-").map(Number);
  return `${year}년 ${monthNumber}월`;
}

/** 기준 시각의 한국 시간 현재 월보다 미래인 달인지 판별한다. */
export function isFutureMonth(month: string, now: Date = new Date()): boolean {
  return month > currentKoreaMonth(now);
}

/** 곡 국가 필터 값이다. DB의 songs.nation_type 제약(KOR·ENG·JPN)과 ALL을 함께 사용한다. */
export type NationFilter = "ALL" | "KOR" | "ENG" | "JPN";

/** 국가 필터 칩에 표시할 순서와 이름이다. */
export const NATION_FILTERS: Array<{ value: NationFilter; label: string }> = [
  { value: "ALL", label: "전체" },
  { value: "KOR", label: "국내곡" },
  { value: "ENG", label: "팝송" },
  { value: "JPN", label: "일본곡" },
];

/** 쿼리의 nation 값을 검증된 국가 필터로 변환한다. 잘못된 값은 전체로 처리한다. */
export function nationFromQuery(value: string | null | undefined): NationFilter {
  return value === "KOR" || value === "ENG" || value === "JPN" ? value : "ALL";
}

/** URL 쿼리에서 검증된 신곡 조회 월을 복원한다. 잘못된 값이면 기본 월을 사용한다. */
export function monthFromUrlSearch(search: string, fallbackMonth: string): string {
  const month = new URLSearchParams(search).get("month")?.trim() ?? "";
  return isValidMonth(month) ? month : fallbackMonth;
}

/** URL 쿼리에서 검증된 국가 필터를 복원한다. */
export function nationFromUrlSearch(search: string): NationFilter {
  return nationFromQuery(new URLSearchParams(search).get("nation"));
}

/** URL 쿼리에서 검증된 신곡 등록일 필터(YYYY-MM-DD)를 복원한다. 잘못된 값이면 null이다. */
export function dateFromUrlSearch(search: string): string | null {
  const date = new URLSearchParams(search).get("date")?.trim() ?? "";
  return isValidDate(date) ? date : null;
}

/** 신곡 API 호출 주소를 만든다. month·page 계약은 유지하고 nation·date·sort는 선택적으로만 붙인다. */
export function latestSongsEndpoint(month: string, page: number, nation: NationFilter = "ALL", date: string | null = null, sort: SongSort = "latest"): string {
  const params = new URLSearchParams({ month, page: String(page) });
  if (nation !== "ALL") params.set("nation", nation);
  if (date && isValidDate(date)) params.set("date", date);
  const sortValue = sortToUrlValue(sort);
  if (sortValue) params.set("sort", sortValue);
  return `/api/latest-songs?${params}`;
}

/** 신곡 목록의 다음 페이지 번호를 계산한다. 마지막 페이지면 undefined다. */
export function nextLatestPageParam(lastPage: { page: number; totalPages: number }): number | undefined {
  return lastPage.page < lastPage.totalPages ? lastPage.page + 1 : undefined;
}

/** 지금까지 불러온 곡 수와 전체 곡 수로 진행률(0~100)을 계산한다. */
export function progressPercent(loaded: number, total: number): number {
  if (total <= 0) return 0;
  return Math.max(0, Math.min(100, Math.round((loaded / total) * 100)));
}

/** TJ 배지 코드를 사용자에게 보여줄 짧은 이름으로 변환한다. */
export function badgeLabel(badge: string): string {
  return badge === "EXCLUSIVE" ? "60이상 반주기 전용곡" : badge;
}

/**
 * 작사·작곡가 문자열을 화면에서 읽기 좋게 정규화한다.
 * 원본 데이터는 바꾸지 않고, 쉼표 뒤에 공백이 없는 문자열에만 ', '를 적용한다.
 */
export function formatCredit(value: string | null | undefined): string {
  const normalized = (value ?? "").replace(/\s+/gu, " ").trim();
  if (!normalized) return "-";
  const formatted = normalized
    .replace(/\s*,\s*/gu, ", ")
    .replace(/(?:,\s*){2,}/gu, ", ")
    .replace(/^,\s*|,\s*$/gu, "")
    .trim();
  return formatted || "-";
}

/** TJ 곡번호 기준으로 중복 곡을 제거한다. 먼저 나온 곡의 순서와 값을 유지한다. */
export function dedupeByTjNumber<T extends { tj_number: string }>(songs: T[]): T[] {
  const seen = new Set<string>();
  return songs.filter((song) => {
    if (seen.has(song.tj_number)) return false;
    seen.add(song.tj_number);
    return true;
  });
}

/** 연속된 같은 등록일의 곡을 하나의 그룹으로 묶는다. */
export function groupSongsByPublishedAt<T extends DatedSong>(songs: T[]): Array<{ date: string; songs: T[] }> {
  const groups: Array<{ date: string; songs: T[] }> = [];
  for (const song of songs) {
    const date = song.published_at ?? "";
    const last = groups.at(-1);
    if (last && last.date === date) last.songs.push(song);
    else groups.push({ date, songs: [song] });
  }
  return groups;
}
