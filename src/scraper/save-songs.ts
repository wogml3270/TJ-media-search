import type { SupabaseClient } from "@supabase/supabase-js";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { SongRecord } from "./types";

const UPSERT_BATCH_SIZE = 100;

/** 곡 목록을 Supabase 요청당 최대 100건의 작은 batch로 나눈다. */
export function createSongBatches(songs: SongRecord[]): SongRecord[][] {
  const batches: SongRecord[][] = [];
  for (let index = 0; index < songs.length; index += UPSERT_BATCH_SIZE) {
    batches.push(songs.slice(index, index + UPSERT_BATCH_SIZE));
  }
  return batches;
}

/**
 * 곡 번호 충돌 시 기존 행을 갱신하는 방식으로 크롤링 결과를 저장한다.
 * @param songs 중복 제거와 정규화를 마친 곡 목록
 * @param client 테스트에서 대체할 수 있는 Supabase 클라이언트
 * @returns 저장 요청을 완료한 곡 수
 */
export async function saveSongs(
  songs: SongRecord[],
  client: SupabaseClient = createSupabaseServerClient(),
): Promise<number> {
  if (songs.length === 0) return 0;

  let saved = 0;
  for (const batch of createSongBatches(songs)) {
    const { error } = await client.from("songs").upsert(batch, {
      onConflict: "tj_number",
      ignoreDuplicates: false,
    });
    if (error) throw new Error(`Supabase 곡 저장 실패: ${error.message}`);
    saved += batch.length;
  }

  return saved;
}
