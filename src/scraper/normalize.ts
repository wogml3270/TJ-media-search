import type { RawSong, SongRecord } from "./types";

/**
 * HTML에서 가져온 문자열의 연속 공백과 앞뒤 공백을 제거한다.
 * @param value 정리할 원본 문자열
 * @returns 공백이 정리된 문자열
 */
function cleanText(value: string): string {
  return value.replace(/\s+/g, " ").trim();
}

/**
 * 파싱된 곡 한 건을 DB 저장 형식으로 정규화한다.
 * @param rawSong HTML에서 파싱한 원본 곡 정보
 * @param sourceUrl 곡 정보를 가져온 출처 URL
 * @param now 테스트에서 고정할 수 있는 수집 시각
 * @returns Supabase songs 테이블에 저장할 곡 데이터
 */
export function normalizeSong(
  rawSong: RawSong,
  sourceUrl: string,
  now = new Date(),
): SongRecord {
  const collectedAt = now.toISOString();
  const optionalText = (value?: string) => {
    const cleaned = cleanText(value ?? "");
    return cleaned || null;
  };

  return {
    tj_number: cleanText(rawSong.tjNumber),
    title: cleanText(rawSong.title),
    artist: cleanText(rawSong.artist),
    composer: optionalText(rawSong.composer),
    lyricist: optionalText(rawSong.lyricist),
    accompaniment_type: rawSong.accompanimentType,
    has_music_video: rawSong.hasMusicVideo,
    badges: rawSong.badges,
    source_url: sourceUrl,
    last_seen_at: collectedAt,
    updated_at: collectedAt,
  };
}
