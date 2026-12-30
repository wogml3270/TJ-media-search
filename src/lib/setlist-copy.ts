/** 카톡 공유와 유튜브 검색 링크에 쓰는 최소 곡 정보 타입이다. */
export interface CopyableSong {
  tj_number: string;
  title: string;
  artist: string;
}

/**
 * 셋리스트를 카톡에 붙여넣기 좋은 번호 목록으로 만든다.
 * '1. 곡 제목 - 가수 (TJ 90249)' 형식이며, 부른 곡 체크가 있으면 끝에 ✓를 붙인다.
 */
export function formatSetlistCopyText(songs: CopyableSong[], sungNumbers?: ReadonlySet<string>): string {
  return songs.map((song, index) => {
    const sungMark = sungNumbers?.has(song.tj_number) ? " ✓" : "";
    return `${index + 1}. ${song.title} - ${song.artist} (TJ ${song.tj_number})${sungMark}`;
  }).join("\n");
}

/** 곡 제목과 가수로 유튜브 검색 결과 링크를 만든다. */
export function youtubeSearchUrl(title: string, artist: string): string {
  return `https://www.youtube.com/results?search_query=${encodeURIComponent(`${title} ${artist}`)}`;
}
