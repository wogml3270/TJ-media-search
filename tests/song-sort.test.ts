import assert from "node:assert/strict";
import test from "node:test";
import {
  compareSongTitles,
  compareTjNumbers,
  DEFAULT_SONG_SORT,
  sortFromQuery,
  sortFromUrlSearch,
  SONG_SORT_FILTERS,
  sortSongsByTitle,
  sortToUrlValue,
  titleScriptGroup,
} from "../src/lib/song-sort";

test("정렬 기본값은 최신순이고 허용된 값만 가나다순으로 읽는다", () => {
  assert.equal(DEFAULT_SONG_SORT, "latest");
  assert.deepEqual(SONG_SORT_FILTERS.map((filter) => filter.label), ["최신순", "가나다순"]);
  assert.equal(sortFromQuery("title"), "title");
  assert.equal(sortFromQuery("latest"), "latest");
  assert.equal(sortFromQuery(""), "latest");
  assert.equal(sortFromQuery(null), "latest");
  assert.equal(sortFromUrlSearch("?view=latest&month=2026-12&sort=title"), "title");
  assert.equal(sortFromUrlSearch("?view=latest&month=2026-12"), "latest");
  assert.equal(sortToUrlValue("title"), "title");
  assert.equal(sortToUrlValue("latest"), null);
});

test("제목의 문자권을 한글·영문·일본어·기타로 구분한다", () => {
  assert.equal(titleScriptGroup("사랑해"), "hangul");
  assert.equal(titleScriptGroup("그 이 와 (Love)"), "hangul");
  assert.equal(titleScriptGroup("Love Yourself"), "latin");
  assert.equal(titleScriptGroup("Waste My Time️"), "latin");
  assert.equal(titleScriptGroup("あした"), "japanese");
  assert.equal(titleScriptGroup("バブル - Bubble"), "japanese");
  assert.equal(titleScriptGroup("怪盗"), "japanese");
  assert.equal(titleScriptGroup("2026"), "other");
});

test("가나다순은 한글 → 영문(대소문자 무시) → 일본어(가나다·가나·한자) 순서로 정렬한다", () => {
  const titles = [
    "하늘", "Apple", "あした", "가나다", "banana", "漢字", "노래 10", "노래 2", "apple", "バブル - Bubble", "나비", "cherry",
  ];
  const sorted = [...titles].sort(compareSongTitles);

  // 한글 블록: 가나다순, 숫자는 자연수 순서
  assert.deepEqual(sorted.slice(0, 5), ["가나다", "나비", "노래 2", "노래 10", "하늘"]);
  // 영문 블록: 대소문자를 무시한 A-Z 순서
  assert.deepEqual(sorted.slice(5, 9), ["apple", "Apple", "banana", "cherry"]);
  // 일본어 블록: 가나와 한자가 뒤에 모인다
  assert.deepEqual(sorted.slice(9), ["あした", "バブル - Bubble", "漢字"]);
});

test("같은 문자권 안에서 한글은 가나다, 영문은 A-Z, 일본어는 가나 순으로 비교한다", () => {
  assert.deepEqual(["다", "가", "하", "나"].sort(compareSongTitles), ["가", "나", "다", "하"]);
  assert.deepEqual(["Cherry", "apple", "Banana"].sort(compareSongTitles), ["apple", "Banana", "Cherry"]);
  assert.deepEqual(["ん", "あ", "か", "ア", "カ"].sort(compareSongTitles), ["あ", "ア", "か", "カ", "ん"]);
  assert.equal(compareSongTitles("사랑", "사랑"), 0);
  assert.equal(compareSongTitles("Apple", "apple") < 0 || compareSongTitles("Apple", "apple") > 0, true);
});

test("맨 앞의 보이지 않는 문자와 공백이 있어도 같은 글자 순서를 지킨다", () => {
  const sorted = ["️그때의 나", "가나다", "\u200b그 여인의 정", "하늘", "노래"].sort(compareSongTitles);
  assert.deepEqual(sorted, ["가나다", "\u200b그 여인의 정", "️그때의 나", "노래", "하늘"]);
});

test("가나다순 정렬은 원본을 바꾸지 않고 제목이 같으면 곡번호 오름차순으로 결정한다", () => {
  const songs = [
    { tj_number: "90293", title: "バブル" },
    { tj_number: "30500", title: "사랑" },
    { tj_number: "10553", title: "사랑" },
    { tj_number: "71898", title: "포근한 환상" },
  ];
  const sorted = sortSongsByTitle(songs);

  assert.deepEqual(sorted.map((song) => song.tj_number), ["10553", "30500", "71898", "90293"]);
  assert.deepEqual(songs.map((song) => song.tj_number), ["90293", "30500", "10553", "71898"]);
  assert.equal(compareTjNumbers("2604", "90293") < 0, true);
});
