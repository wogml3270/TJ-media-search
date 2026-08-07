import assert from "node:assert/strict";
import test from "node:test";
import { clearRecentSearches, readRecentSearches, recentSearchStorageKey, removeRecentSearch, saveRecentSearch } from "../src/lib/recent-searches";

function createMemoryStorage() {
  const values = new Map<string, string>();
  return {
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => { values.set(key, value); },
    removeItem: (key: string) => { values.delete(key); },
  };
}

test("비로그인과 로그인 사용자의 최근 검색어 저장 키를 분리한다", () => {
  assert.equal(recentSearchStorageKey(), "sing-search:recent:anonymous");
  assert.equal(recentSearchStorageKey("user-1"), "sing-search:recent:user-1");
});

test("최근 검색어는 같은 조건을 중복 제거하고 최신순 8개만 저장한다", () => {
  const storage = createMemoryStorage();
  for (let index = 0; index < 10; index += 1) {
    saveRecentSearch(storage, { keyword: `검색${index}`, nationType: "KOR", searchType: "0" });
  }
  saveRecentSearch(storage, { keyword: "검색5", nationType: "KOR", searchType: "0" });
  const searches = readRecentSearches(storage);

  assert.equal(searches.length, 8);
  assert.equal(searches[0].keyword, "검색5");
  assert.equal(searches.filter((item) => item.keyword === "검색5").length, 1);
});

test("최근 검색어 전체 삭제는 현재 사용자 범위만 제거한다", () => {
  const storage = createMemoryStorage();
  saveRecentSearch(storage, { keyword: "익명", nationType: "KOR", searchType: "0" });
  saveRecentSearch(storage, { keyword: "로그인", nationType: "KOR", searchType: "0" }, "user-1");

  clearRecentSearches(storage, "user-1");
  assert.equal(readRecentSearches(storage, "user-1").length, 0);
  assert.equal(readRecentSearches(storage).length, 1);
});

test("최근 검색어 한 건만 선택해서 삭제한다", () => {
  const storage = createMemoryStorage();
  saveRecentSearch(storage, { keyword: "장범준", nationType: "KOR", searchType: "2" });
  saveRecentSearch(storage, { keyword: "노래방", nationType: "ALL", searchType: "1" });
  const target = readRecentSearches(storage).find((item) => item.keyword === "장범준")!;

  const remaining = removeRecentSearch(storage, target);
  assert.deepEqual(remaining.map((item) => item.keyword), ["노래방"]);
});
