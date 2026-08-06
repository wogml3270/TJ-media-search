import assert from "node:assert/strict";
import test from "node:test";
import { buildTjSearchUrl, parseTjSearchParams } from "../src/scraper/tj-search";

test("검색 조건을 TJ 쿼리 파라미터로 변환한다", () => {
  const params = parseTjSearchParams({
    nationType: "KOR",
    searchType: "1",
    searchText: "좋니",
    page: 2,
    pageSize: 15,
    exactMatch: true,
  });
  const url = buildTjSearchUrl("https://www.tjmedia.com/song/accompaniment_search", params);

  assert.equal(url.searchParams.get("searchTxt"), "좋니");
  assert.equal(url.searchParams.get("pageNo"), "2");
  assert.equal(url.searchParams.get("strWord"), "Y");
});

test("빈 검색어와 허용되지 않은 결과 수를 거부한다", () => {
  assert.throws(
    () => parseTjSearchParams({ nationType: "KOR", searchType: "1", searchText: "", page: 1, pageSize: 999 }),
    /검색어/,
  );
});

test("국가 통합검색은 DB 전용이므로 TJ 원본 URL로 만들지 않는다", () => {
  assert.throws(() => buildTjSearchUrl("https://www.tjmedia.com/song/accompaniment_search", {
    nationType: "ALL", searchType: "1", searchText: "노래", page: 1, pageSize: 30, exactMatch: false,
  }), /국가 통합검색/);
});
