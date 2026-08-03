import assert from "node:assert/strict";
import test from "node:test";
import { deduplicateSongs, filterSongsBySearchField, paginateSongs, selectSourceSearchText } from "../src/scraper/scrape";
import type { SongRecord } from "../src/scraper/types";

const baseSong: SongRecord = {
    tj_number: "70509",
    title: "테스트 곡",
    artist: "테스트 가수",
    composer: null,
    lyricist: null,
    accompaniment_type: "STANDARD",
    has_music_video: false,
    badges: [],
    source_url: "",
    last_seen_at: "2026-01-01T00:00:00.000Z",
    updated_at: "2026-01-01T00:00:00.000Z",
};

test("같은 TJ 곡 번호가 반복되면 첫 번째 곡만 유지한다", () => {

  const result = deduplicateSongs([
    baseSong,
    { ...baseSong, title: "중복 곡", composer: "작곡가", badges: ["MV"] },
  ]);

  assert.equal(result.length, 1);
  assert.equal(result[0].title, "테스트 곡");
  assert.equal(result[0].composer, "작곡가");
  assert.deepEqual(result[0].badges, ["MV"]);
});

test("다중 단어 검색은 TJ 후보 수집에 가장 긴 단어를 사용한다", () => {
  assert.equal(selectSourceSearchText("love yourself"), "yourself");
  assert.equal(selectSourceSearchText("jason mraz"), "jason");
});

test("일본곡 한글 독음 검색은 일본어 원문과 직접 비교하지 않는다", () => {
  const songs = [{ ...baseSong, title: "ひとりじゃない(ドラゴンボールGT ED)" }];
  const result = filterSongsBySearchField(songs, {
    nationType: "JPN", searchType: "1", searchText: "히토리", page: 1, pageSize: 10, exactMatch: false,
  });
  assert.equal(result.length, 1);
});

test("필터링이 끝난 결과를 우리 서비스 기준으로 10곡씩 나눈다", () => {
  const songs = Array.from({ length: 13 }, (_, index) => ({ ...baseSong, tj_number: String(index + 1) }));

  assert.equal(paginateSongs(songs, 1, 10).length, 10);
  assert.deepEqual(paginateSongs(songs, 2, 10).map((song) => song.tj_number), ["11", "12", "13"]);
});

test("곡 제목 검색은 전체 검색어가 실제 포함된 결과만 남긴다", () => {
  const songs: SongRecord[] = [
    { ...baseSong, tj_number: "1", title: "개천절노래" },
    { ...baseSong, tj_number: "2", title: "노래방에서" },
  ];
  const result = filterSongsBySearchField(songs, {
    nationType: "KOR", searchType: "1", searchText: "노래방에서", page: 1, pageSize: 10, exactMatch: false,
  });

  assert.deepEqual(result.map((song) => song.tj_number), ["2"]);
});

test("정확히 일치 곡번호 검색은 부분 일치 곡을 제외한다", () => {
  const songs = [
    { ...baseSong, tj_number: "1000" },
    { ...baseSong, tj_number: "10000" },
    { ...baseSong, tj_number: "21000" },
  ];
  const result = filterSongsBySearchField(songs, {
    nationType: "KOR", searchType: "16", searchText: "1000", page: 1, pageSize: 10, exactMatch: true,
  });

  assert.deepEqual(result.map((song) => song.tj_number), ["1000"]);
});

test("일반 곡번호 검색은 번호에 검색어가 포함된 곡을 반환한다", () => {
  const songs = [
    { ...baseSong, tj_number: "1000" },
    { ...baseSong, tj_number: "10000" },
    { ...baseSong, tj_number: "21000" },
  ];
  const result = filterSongsBySearchField(songs, {
    nationType: "KOR", searchType: "16", searchText: "1000", page: 1, pageSize: 10, exactMatch: false,
  });

  assert.deepEqual(result.map((song) => song.tj_number), ["1000", "10000", "21000"]);
});
