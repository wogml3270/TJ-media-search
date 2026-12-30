import assert from "node:assert/strict";
import test from "node:test";
import { clearLocalSetlist, MAX_SETLIST_ITEMS, readLocalSetlist, SETLIST_STORAGE_KEY, toSetlistSong, writeLocalSetlist } from "../src/lib/setlist-storage";

function createMemoryStorage() {
  const values = new Map<string, string>();
  return {
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => { values.set(key, value); },
    removeItem: (key: string) => { values.delete(key); },
  };
}

const song = (number: string) => ({ tj_number: number, title: `노래 ${number}`, artist: "가수", lyricist: null, composer: null, badges: [] });

test("로컬 셋리스트는 곡번호 중복을 제거하고 최대 개수를 제한한다", () => {
  const storage = createMemoryStorage();
  const result = writeLocalSetlist(storage, [song("1"), song("1"), ...Array.from({ length: 60 }, (_, index) => song(String(index + 2)))]);
  assert.equal(result.length, MAX_SETLIST_ITEMS);
  assert.equal(result.filter((item) => item.tj_number === "1").length, 1);
  assert.deepEqual(readLocalSetlist(storage), result);
});

test("toSetlistSong은 published_at 같은 여분 필드를 제거하고 6개 필드만 남긴다", () => {
  const dirty = {
    ...song("12345"),
    badges: ["신곡"],
    lyricist: "작사가",
    composer: undefined as unknown as null,
    published_at: "2026-12-01",
    nation_type: "KOR",
  };
  const result = toSetlistSong(dirty);
  assert.deepEqual(Object.keys(result).sort(), ["artist", "badges", "composer", "lyricist", "title", "tj_number"]);
  assert.deepEqual(result, { tj_number: "12345", title: "노래 12345", artist: "가수", lyricist: "작사가", composer: null, badges: ["신곡"] });
  assert.notEqual(result.badges, dirty.badges);
});

test("손상된 값은 빈 셋리스트로 복구하고 삭제할 수 있다", () => {
  const storage = createMemoryStorage();
  storage.setItem(SETLIST_STORAGE_KEY, "broken-json");
  assert.deepEqual(readLocalSetlist(storage), []);
  clearLocalSetlist(storage);
  assert.equal(storage.getItem(SETLIST_STORAGE_KEY), null);
});
