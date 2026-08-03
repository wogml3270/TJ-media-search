import assert from "node:assert/strict";
import test from "node:test";
import { queryFromUrl, queryToUrl } from "../src/app/song-search";

test("검색 상태를 URL로 저장하고 다시 복원한다", () => {
  const url = queryToUrl({
    nationType: "KOR", searchType: "2", searchText: "장범준", page: 3, pageSize: 10, exactMatch: true,
  });
  const restored = queryFromUrl(url);

  assert.deepEqual(restored, {
    nationType: "KOR", searchType: "2", searchText: "장범준", page: 3, pageSize: 10, exactMatch: true,
  });
});

test("검색어가 없는 URL은 초기 화면으로 처리한다", () => {
  assert.equal(queryFromUrl("?nation=KOR&type=1"), null);
});

test("곡번호 검색 기준을 URL에서 복원한다", () => {
  assert.equal(queryFromUrl("?q=70509&nation=KOR&type=16&page=1&size=10")?.searchType, "16");
});
