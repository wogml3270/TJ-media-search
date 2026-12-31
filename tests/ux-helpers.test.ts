import assert from "node:assert/strict";
import test from "node:test";
import { formatSetlistCopyText, tjYoutubeJsonUrl, tjYoutubeUrl } from "../src/lib/setlist-copy";
import { clearSungToday, currentKoreaDate, readSungToday, SUNG_TODAY_STORAGE_KEY, toggleSungToday } from "../src/lib/sung-today";

/** 테스트용 메모리 Storage 구현이다. */
function createMemoryStorage() {
  const values = new Map<string, string>();
  return {
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => { values.set(key, value); },
    removeItem: (key: string) => { values.delete(key); },
  };
}

test("셋리스트를 카톡용 번호 목록 문자열로 만든다", () => {
  const text = formatSetlistCopyText([
    { tj_number: "90249", title: "怪盗", artist: "back number" },
    { tj_number: "90244", title: "첫 눈", artist: "성시경" },
  ]);
  assert.equal(text, "1. 怪盗 - back number (TJ 90249)\n2. 첫 눈 - 성시경 (TJ 90244)");
});

test("부른 곡 체크가 있는 곡은 목록 끝에 ✓를 붙인다", () => {
  const text = formatSetlistCopyText([
    { tj_number: "90249", title: "怪盗", artist: "back number" },
    { tj_number: "90244", title: "첫 눈", artist: "성시경" },
  ], new Set(["90244"]));
  assert.equal(text, "1. 怪盗 - back number (TJ 90249)\n2. 첫 눈 - 성시경 (TJ 90244) ✓");
});

test("TJ 유튜브 링크는 TJ 번호와 곡 정보를 내부 리다이렉트 API로 넘긴다", () => {
  assert.equal(tjYoutubeUrl("38992"), "/api/tj-youtube?tj=38992");
  assert.equal(tjYoutubeUrl(" 90293 "), "/api/tj-youtube?tj=90293");
  const withSong = new URL(tjYoutubeUrl("38992", " 낙엽 엔딩 ", "장범준"), "https://example.com");
  assert.equal(withSong.pathname, "/api/tj-youtube");
  assert.equal(withSong.searchParams.get("tj"), "38992");
  assert.equal(withSong.searchParams.get("title"), "낙엽 엔딩");
  assert.equal(withSong.searchParams.get("artist"), "장범준");
  const withoutSong = new URL(tjYoutubeUrl("90293"), "https://example.com");
  assert.equal(withoutSong.searchParams.has("title"), false);
  assert.equal(withoutSong.searchParams.has("artist"), false);
});

test("TJ 유튜브 JSON 링크는 format=json을 붙이고 기본 리다이렉트 링크와 구분된다", () => {
  assert.equal(tjYoutubeJsonUrl("38992"), "/api/tj-youtube?tj=38992&format=json");
  const withSong = new URL(tjYoutubeJsonUrl(" 38992 ", " 낙엽 엔딩 ", "장범준"), "https://example.com");
  assert.equal(withSong.pathname, "/api/tj-youtube");
  assert.equal(withSong.searchParams.get("tj"), "38992");
  assert.equal(withSong.searchParams.get("title"), "낙엽 엔딩");
  assert.equal(withSong.searchParams.get("artist"), "장범준");
  assert.equal(withSong.searchParams.get("format"), "json");
});

test("한국 시간 기준 오늘 날짜를 계산한다", () => {
  assert.equal(currentKoreaDate(new Date("2026-12-30T14:59:00.000Z")), "2026-12-30");
  assert.equal(currentKoreaDate(new Date("2026-12-30T15:00:00.000Z")), "2026-12-31");
});

test("오늘 부른 곡 체크를 토글하고 같은 날 복원한다", () => {
  const storage = createMemoryStorage();
  assert.deepEqual([...readSungToday(storage, "2026-12-30")], []);

  const added = toggleSungToday(storage, "90249", "2026-12-30");
  assert.deepEqual([...added], ["90249"]);
  assert.deepEqual([...readSungToday(storage, "2026-12-30")], ["90249"]);

  const both = toggleSungToday(storage, "90244", "2026-12-30");
  assert.deepEqual([...both].sort(), ["90244", "90249"]);

  const removed = toggleSungToday(storage, "90249", "2026-12-30");
  assert.deepEqual([...removed], ["90244"]);
  assert.equal(JSON.parse(storage.getItem(SUNG_TODAY_STORAGE_KEY) ?? "{}").date, "2026-12-30");
});

test("날짜가 바뀌면 어제 체크는 빈 세트로 복원된다", () => {
  const storage = createMemoryStorage();
  toggleSungToday(storage, "90249", "2026-12-30");
  assert.deepEqual([...readSungToday(storage, "2026-12-31")], []);
});

test("마지막 곡 체크를 해제하면 저장소 항목을 지우고, 초기화도 비운다", () => {
  const storage = createMemoryStorage();
  toggleSungToday(storage, "90249", "2026-12-30");
  toggleSungToday(storage, "90249", "2026-12-30");
  assert.equal(storage.getItem(SUNG_TODAY_STORAGE_KEY), null);

  toggleSungToday(storage, "90249", "2026-12-30");
  assert.deepEqual([...clearSungToday(storage)], []);
  assert.equal(storage.getItem(SUNG_TODAY_STORAGE_KEY), null);
});

test("손상된 부른 곡 저장 값은 빈 세트로 복구한다", () => {
  const storage = createMemoryStorage();
  storage.setItem(SUNG_TODAY_STORAGE_KEY, "{broken json");
  assert.deepEqual([...readSungToday(storage, "2026-12-30")], []);
  storage.setItem(SUNG_TODAY_STORAGE_KEY, JSON.stringify({ date: "2026-12-30", tjNumbers: [1, "90249", null] }));
  assert.deepEqual([...readSungToday(storage, "2026-12-30")], ["90249"]);
});
