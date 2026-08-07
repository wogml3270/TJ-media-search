export interface RecentSearch {
  keyword: string;
  nationType: string;
  searchType: string;
  searchedAt: string;
}

const STORAGE_PREFIX = "sing-search:recent";
const MAX_RECENT_SEARCHES = 8;

/** 로그인 사용자는 사용자 ID, 비로그인 사용자는 anonymous로 저장 공간을 분리한다. */
export function recentSearchStorageKey(userId?: string | null): string {
  return `${STORAGE_PREFIX}:${userId?.trim() || "anonymous"}`;
}

/** 손상된 localStorage 값은 빈 최근 검색어로 안전하게 복구한다. */
export function readRecentSearches(storage: Pick<Storage, "getItem">, userId?: string | null): RecentSearch[] {
  try {
    const parsed = JSON.parse(storage.getItem(recentSearchStorageKey(userId)) ?? "[]") as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((item): item is RecentSearch => Boolean(
      item && typeof item === "object"
      && typeof (item as RecentSearch).keyword === "string"
      && typeof (item as RecentSearch).nationType === "string"
      && typeof (item as RecentSearch).searchType === "string"
      && typeof (item as RecentSearch).searchedAt === "string",
    )).slice(0, MAX_RECENT_SEARCHES);
  } catch {
    return [];
  }
}

/** 같은 조건의 검색어를 중복 제거하고 최신순 최대 8개로 저장한다. */
export function saveRecentSearch(
  storage: Pick<Storage, "getItem" | "setItem">,
  search: Omit<RecentSearch, "searchedAt">,
  userId?: string | null,
): RecentSearch[] {
  const keyword = search.keyword.replace(/\s+/g, " ").trim();
  if (!keyword) return readRecentSearches(storage, userId);
  const next: RecentSearch[] = [
    { ...search, keyword, searchedAt: new Date().toISOString() },
    ...readRecentSearches(storage, userId).filter((item) => !(
      item.keyword.toLocaleLowerCase() === keyword.toLocaleLowerCase()
      && item.nationType === search.nationType
      && item.searchType === search.searchType
    )),
  ].slice(0, MAX_RECENT_SEARCHES);
  storage.setItem(recentSearchStorageKey(userId), JSON.stringify(next));
  return next;
}

/** 현재 로그인 범위의 최근 검색어만 삭제한다. */
export function clearRecentSearches(storage: Pick<Storage, "removeItem">, userId?: string | null): void {
  storage.removeItem(recentSearchStorageKey(userId));
}

/** 선택한 최근 검색 기록 한 건만 삭제하고 나머지 순서를 유지한다. */
export function removeRecentSearch(
  storage: Pick<Storage, "getItem" | "setItem" | "removeItem">,
  target: RecentSearch,
  userId?: string | null,
): RecentSearch[] {
  const next = readRecentSearches(storage, userId).filter((item) => !(
    item.searchedAt === target.searchedAt
    && item.keyword === target.keyword
    && item.nationType === target.nationType
    && item.searchType === target.searchType
  ));
  if (next.length === 0) storage.removeItem(recentSearchStorageKey(userId));
  else storage.setItem(recentSearchStorageKey(userId), JSON.stringify(next));
  return next;
}
