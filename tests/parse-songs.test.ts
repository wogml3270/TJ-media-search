import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { normalizeSong } from "../src/scraper/normalize";
import { parseSongNumberSongs, parseSongSections, parseSongs, parseTotalPages } from "../src/scraper/parse-songs";

const fixtureUrl = new URL("./fixtures/tj-sample.html", import.meta.url);

test("fixture에서 필수 곡 정보를 추출한다", async () => {
  const html = await readFile(fixtureUrl, "utf8");
  const [song] = parseSongs(html);

  assert.equal(song.tjNumber.trim(), "12345");
  assert.equal(song.title.trim(), "테스트 곡");
  assert.equal(song.artist.trim(), "테스트 가수");
  assert.equal(song.accompanimentType, "STANDARD");
  assert.equal(song.hasMusicVideo, true);
  assert.deepEqual(song.badges, ["MV"]);
});

test("MR과 LIVE 배지를 반주 타입으로 구분한다", () => {
  const createRow = (badge: string, number: string) => `
    <ul class="grid-container list ico">
      <li class="pos-type"><span class="num2">${number}</span></li>
      <li class="title3"><div class="flex-box ico-flex"><ul><li><p class="ico ${badge}">${badge}</p></li></ul><p><span>곡</span></p></div></li>
      <li class="title4 singer"><p><span>가수</span></p></li>
      <li class="title5"><p><span></span></p></li><li class="title6"><p><span></span></p></li>
    </ul>`;
  const [mrSong, liveSong] = parseSongs(createRow("mr", "1") + createRow("live", "2"));

  assert.equal(mrSong.accompanimentType, "MR");
  assert.equal(liveSong.accompanimentType, "LIVE");
  assert.deepEqual(mrSong.badges, ["MR"]);
});

test("검색어 강조용 중첩 span이 있어도 제목을 한 번만 추출한다", async () => {
  const html = await readFile(fixtureUrl, "utf8");
  const [song] = parseSongs(html);

  assert.equal(song.title.trim(), "테스트 곡");
});

test("선택 필드의 빈 문자열을 null로 정규화한다", async () => {
  const html = await readFile(fixtureUrl, "utf8");
  const [rawSong] = parseSongs(html);
  const song = normalizeSong(rawSong, "", new Date("2026-01-01T00:00:00.000Z"));

  assert.equal(song.composer, "테스트 작곡가");
  assert.equal(song.lyricist, null);
  assert.equal(song.accompaniment_type, "STANDARD");
  assert.equal(song.has_music_video, true);
  assert.deepEqual(song.badges, ["MV"]);
  assert.equal(song.updated_at, "2026-01-01T00:00:00.000Z");
});

test("필수 DOM 구조가 없으면 명확한 오류를 반환한다", () => {
  assert.throws(() => parseSongs("<html></html>"), /DOM 선택자/);
});

test("모바일 페이지네이션에서 전체 페이지 수를 추출한다", async () => {
  const html = await readFile(fixtureUrl, "utf8");
  assert.equal(parseTotalPages(html), 12);
});

test("통합검색 결과를 제목이 있는 독립 섹션으로 분리한다", async () => {
  const rows = await readFile(fixtureUrl, "utf8");
  const sections = parseSongSections(`<div class="music-search-list type2"><div class="title-select-area">곡 제목</div>${rows}</div>`);

  assert.equal(sections.length, 1);
  assert.equal(sections[0].type, "1");
  assert.equal(sections[0].songs[0].tjNumber.trim(), "12345");
});

test("통합검색 HTML에서는 곡 번호 영역의 일반곡만 분리한다", async () => {
  const rows = await readFile(fixtureUrl, "utf8");
  const songs = parseSongNumberSongs(`<div class="music-search-list"><div class="title-select-area"><h2>곡 번호</h2></div>${rows}</div>`);
  assert.deepEqual(songs.map((song) => song.tjNumber.trim()), ["12345"]);
});
