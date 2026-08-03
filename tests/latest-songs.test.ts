import assert from "node:assert/strict";
import test from "node:test";
import { createRecentMonths, normalizeLatestSong } from "../src/scraper/sync-latest";

test("한국 시간 기준 현재 달과 직전 달을 생성한다", () => {
  const months = createRecentMonths(2, new Date("2026-08-03T15:30:00.000Z"));
  assert.deepEqual(months, ["202608", "202607"]);
});

test("TJ 최신곡 JSON을 songs upsert 형식으로 변환한다", () => {
  const song = normalizeLatestSong({
    pro: 70660,
    indexTitle: "사랑해",
    indexSong: "편승엽",
    word: "노왕금",
    com: "김호남",
    mv_yn: "Y",
    publishdate: "2026-08-03",
  }, "https://www.tjmedia.com/legacy/api/newSongOfMonth", new Date("2026-08-04T00:00:00.000Z"));

  assert.equal(song.tj_number, "70660");
  assert.equal(song.title, "사랑해");
  assert.equal(song.has_music_video, true);
  assert.deepEqual(song.badges, ["MV"]);
  assert.equal(song.published_at, "2026-08-03");
});
