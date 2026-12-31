import assert from "node:assert/strict";
import test from "node:test";
import { EMPTY_SETLIST_LINKS, VIEW_TABS, viewFromUrl, viewToUrl } from "../src/lib/app-view";

test("최상위 탭은 내 셋리스트·노래 검색·이달의 신곡 순서다", () => {
  assert.deepEqual(VIEW_TABS.map((tab) => tab.view), ["setlist", "search", "latest"]);
  assert.deepEqual(VIEW_TABS.map((tab) => tab.label), ["내 셋리스트", "노래 검색", "이달의 신곡"]);
});

test("셋리스트 빈 상태 링크는 노래 검색과 이달의 신곡 탭 URL을 가진다", () => {
  assert.deepEqual(EMPTY_SETLIST_LINKS.map((link) => link.label), ["노래 검색", "이달의 신곡"]);
  assert.deepEqual(EMPTY_SETLIST_LINKS.map((link) => link.href), ["/?view=search", "/?view=latest"]);
  for (const link of EMPTY_SETLIST_LINKS) {
    assert.equal(viewFromUrl(new URL(link.href, "https://example.com").search), link.view);
  }
});

test("화면 종류를 URL로 왕복 변환한다", () => {
  for (const view of ["search", "latest", "setlist"] as const) {
    assert.equal(viewFromUrl(viewToUrl(view).replace(/^\/\?/, "?")), view);
  }
  assert.equal(viewToUrl("search"), "/?view=search");
  assert.equal(viewToUrl("latest"), "/?view=latest");
});
