import assert from "node:assert/strict";
import test from "node:test";
import type { SupabaseClient } from "@supabase/supabase-js";
import { createSongBatches, saveSongs } from "../src/scraper/save-songs";
import type { SongRecord } from "../src/scraper/types";

const song: SongRecord = {
  tj_number: "1", title: "곡", artist: "가수", composer: null, lyricist: null,
  accompaniment_type: "STANDARD", has_music_video: false, badges: [], source_url: "",
  last_seen_at: "2026-01-01T00:00:00.000Z", updated_at: "2026-01-01T00:00:00.000Z",
};

test("Supabase 저장 목록을 최대 100곡 단위로 나눈다", () => {
  const songs = Array.from({ length: 205 }, (_, index) => ({ ...song, tj_number: String(index) }));
  const batches = createSongBatches(songs);

  assert.deepEqual(batches.map((batch) => batch.length), [100, 100, 5]);
});

test("tj_number 충돌 기준으로 batch upsert를 요청한다", async () => {
  const calls: Array<{ table: string; count: number; onConflict?: string }> = [];
  const client = {
    from(table: string) {
      return {
        async upsert(payload: SongRecord[], options: { onConflict?: string }) {
          calls.push({ table, count: payload.length, onConflict: options.onConflict });
          return { error: null };
        },
      };
    },
  } as unknown as SupabaseClient;

  const saved = await saveSongs([{ ...song, tj_number: "1" }, { ...song, tj_number: "2" }], client);

  assert.equal(saved, 2);
  assert.deepEqual(calls, [{ table: "songs", count: 2, onConflict: "tj_number" }]);
});

test("nation_type이 있는 곡은 그대로 보내고 없는 곡은 nation_type 키를 빼서 보낸다", async () => {
  const payloads: SongRecord[][] = [];
  const client = {
    from() {
      return {
        async upsert(payload: SongRecord[]) {
          payloads.push(payload);
          return { error: null };
        },
      };
    },
  } as unknown as SupabaseClient;

  await saveSongs([{ ...song, tj_number: "90293", nation_type: "JPN" }], client);
  await saveSongs([{ ...song, tj_number: "90088" }], client);

  assert.equal(payloads[0][0].nation_type, "JPN");
  // 확인하지 못한 곡은 nation_type을 보내지 않아 upsert 시 기존 DB 값을 유지한다.
  assert.equal("nation_type" in payloads[1][0], false);
});
