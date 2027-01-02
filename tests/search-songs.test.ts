import assert from "node:assert/strict";
import test from "node:test";
import { buildMatchConditions, compactSearchText, extractChoseong, quotePostgrestValue } from "../src/lib/search-songs";

test("검색어의 모든 띄어쓰기를 제거해 DB 검색용 값으로 변환한다", () => {
  assert.equal(compactSearchText("  어려운  여자 "), "어려운여자");
  assert.equal(compactSearchText("Love\tYourself"), "loveyourself");
});

test("PostgREST 와일드카드는 검색어로 전달하지 않는다", () => {
  assert.equal(compactSearchText("100% _LOVE"), "100love");
});

test("한글 초성을 DB 함수와 같은 규칙으로 추출한다", () => {
  assert.equal(extractChoseong("사랑"), "ㅅㄹ");
  assert.equal(extractChoseong("어려운 여자"), "ㅇㄹㅇㅇㅈ");
  assert.equal(extractChoseong("Love 사랑"), "loveㅅㄹ");
  assert.equal(extractChoseong("ㅅㄹ"), "ㅅㄹ");
  assert.equal(extractChoseong("バブル"), "バブル");
});

test("PostgREST or 필터 값은 따옴표와 역슬래시를 이스케이프한다", () => {
  assert.equal(quotePostgrestValue("%사랑%"), "\"%사랑%\"");
  assert.equal(quotePostgrestValue("a,b(c)\"d\\e"), "\"a,b(c)\\\"d\\\\e\"");
});

test("곡 제목 검색 조건은 공백 제거 부분 일치를 만들고, 일반 한글 검색에는 초성 조건을 붙이지 않는다", () => {
  const conditions = buildMatchConditions({ searchType: "1", searchText: "사랑", exactMatch: false });
  assert.deepEqual(conditions, ["title_search_compact.like.\"%사랑%\""]);
  assert.deepEqual(buildMatchConditions({ searchType: "1", searchText: "김", exactMatch: false }), [
    "title_search_compact.like.\"%김%\"",
  ]);
});

test("초성만 입력하면 초성 조건을 함께 만들고 정확히 일치일 때는 eq 조건을 쓴다", () => {
  assert.deepEqual(buildMatchConditions({ searchType: "1", searchText: "ㅅㄹ", exactMatch: false }), [
    "title_search_compact.like.\"%ㅅㄹ%\"",
    "title_search_choseong.like.\"%ㅅㄹ%\"",
  ]);
  assert.deepEqual(buildMatchConditions({ searchType: "2", searchText: "ㅈㅂㅈ", exactMatch: true }), [
    "artist_search_compact.eq.\"ㅈㅂㅈ\"",
    "artist_search_choseong.eq.\"ㅈㅂㅈ\"",
  ]);
  assert.deepEqual(buildMatchConditions({ searchType: "2", searchText: "장범준", exactMatch: true }), [
    "artist_search_compact.eq.\"장범준\"",
  ]);
  assert.deepEqual(buildMatchConditions({ searchType: "4", searchText: "김작사", exactMatch: false }), [
    "lyricist_search_compact.like.\"%김작사%\"",
  ]);
  assert.deepEqual(buildMatchConditions({ searchType: "8", searchText: "박작곡", exactMatch: false }), [
    "composer_search_compact.like.\"%박작곡%\"",
  ]);
  assert.deepEqual(buildMatchConditions({ searchType: "16", searchText: " 9029 ", exactMatch: false }), [
    "tj_number.like.\"%9029%\"",
  ]);
  assert.deepEqual(buildMatchConditions({ searchType: "16", searchText: "90293", exactMatch: true }), [
    "tj_number.eq.\"90293\"",
  ]);
});

test("발음 별칭 곡번호는 or 조건의 in 목록으로 합치고 중복과 특수문자를 안전하게 다룬다", () => {
  const conditions = buildMatchConditions(
    { searchType: "1", searchText: "히토리", exactMatch: false },
    ["90244", "90244", "90245"],
  );
  assert.equal(conditions.length, 2);
  assert.equal(conditions[1], "tj_number.in.(90244,90245)");

  const special = buildMatchConditions({ searchType: "1", searchText: "사랑, (Love)", exactMatch: false });
  // 쉼표와 괄호가 or 구분자로 해석되지 않도록 값 전체가 따옴표로 감싸진다.
  assert.equal(special[0], "title_search_compact.like.\"%사랑,(love)%\"");
});
