import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { normalizeSong } from "../src/scraper/normalize";
import { parseSongs } from "../src/scraper/parse-songs";

const fixtureUrl = new URL("./fixtures/tj-sample.html", import.meta.url);

test("fixture에서 필수 곡 정보를 추출한다", async () => {
  const html = await readFile(fixtureUrl, "utf8");
  const [song] = parseSongs(html);

  assert.equal(song.tjNumber.trim(), "12345");
  assert.equal(song.title.trim(), "테스트 곡");
  assert.equal(song.artist.trim(), "테스트 가수");
});

test("선택 필드의 빈 문자열을 null로 정규화한다", async () => {
  const html = await readFile(fixtureUrl, "utf8");
  const [rawSong] = parseSongs(html);
  const song = normalizeSong(rawSong, "", new Date("2026-01-01T00:00:00.000Z"));

  assert.equal(song.composer, "테스트 작곡가");
  assert.equal(song.lyricist, null);
});

test("필수 DOM 구조가 없으면 명확한 오류를 반환한다", () => {
  assert.throws(() => parseSongs("<html></html>"), /DOM 선택자/);
});
