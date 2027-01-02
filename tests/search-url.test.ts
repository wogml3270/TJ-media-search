import assert from "node:assert/strict";
import test from "node:test";
import { queryFromUrl, queryToUrl } from "../src/app/song-search";
import { viewFromUrl } from "../src/app/song-explorer";

test("검색 상태를 URL로 저장하고 다시 복원한다", () => {
  const url = queryToUrl({
    nationType: "KOR", searchType: "2", searchText: "장범준", page: 3, pageSize: 10, exactMatch: true, sort: "title",
  });
  const restored = queryFromUrl(url);

  assert.deepEqual(restored, {
    nationType: "KOR", searchType: "2", searchText: "장범준", page: 3, pageSize: 10, exactMatch: true, sort: "title",
  });
});

test("기본 정렬(최신순)은 URL에 sort를 붙이지 않고 가나다순만 기록한다", () => {
  const latestUrl = queryToUrl({
    nationType: "ALL", searchType: "0", searchText: "사랑", page: 1, pageSize: 30, exactMatch: false, sort: "latest",
  });
  assert.equal(latestUrl.includes("sort="), false);
  assert.equal(queryFromUrl(latestUrl)?.sort, "latest");

  const titleUrl = queryToUrl({
    nationType: "ALL", searchType: "0", searchText: "사랑", page: 1, pageSize: 30, exactMatch: false, sort: "title",
  });
  assert.equal(titleUrl.includes("sort=title"), true);
  assert.equal(queryFromUrl(titleUrl)?.sort, "title");
  assert.equal(queryFromUrl("?q=사랑&sort=unknown")?.sort, "latest");
});

test("검색어가 없는 URL은 초기 화면으로 처리한다", () => {
  assert.equal(queryFromUrl("?nation=KOR&type=1"), null);
});

test("곡번호 검색 기준을 URL에서 복원한다", () => {
  assert.equal(queryFromUrl("?q=70509&nation=KOR&type=16&page=1&size=10")?.searchType, "16");
});

test("결과 수가 없는 URL은 초기 조회량 30곡을 사용한다", () => {
  assert.equal(queryFromUrl("?q=노래&nation=KOR&type=1")?.pageSize, 30);
});

test("30곡을 넘는 URL 조회량은 초기 조회량 30곡으로 복원한다", () => {
  assert.equal(queryFromUrl("?q=노래&nation=KOR&type=1&size=100")?.pageSize, 30);
});

test("국가 값이 없으면 전체 국가 통합검색으로 복원한다", () => {
  assert.equal(queryFromUrl("?q=히토리&type=1")?.nationType, "ALL");
});

test("기본 진입 화면은 내 셋리스트이고 검색 공유 URL과 view 파라미터를 복원한다", () => {
  assert.equal(viewFromUrl(""), "setlist");
  assert.equal(viewFromUrl("?view="), "setlist");
  assert.equal(viewFromUrl("?view=search"), "search");
  assert.equal(viewFromUrl("?view=latest&month=2026-12"), "latest");
  assert.equal(viewFromUrl("?view=setlist"), "setlist");
  assert.equal(viewFromUrl("?q=장범준&nation=ALL&type=0&page=1&size=30"), "search");
  assert.equal(viewFromUrl("?q=%20%20"), "setlist");
});
