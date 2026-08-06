import assert from "node:assert/strict";
import test from "node:test";
import { compactSearchText } from "../src/lib/search-songs";

test("검색어의 모든 띄어쓰기를 제거해 DB 검색용 값으로 변환한다", () => {
  assert.equal(compactSearchText("  어려운  여자 "), "어려운여자");
  assert.equal(compactSearchText("Love\tYourself"), "loveyourself");
});

test("PostgREST 와일드카드는 검색어로 전달하지 않는다", () => {
  assert.equal(compactSearchText("100% _LOVE"), "100love");
});
