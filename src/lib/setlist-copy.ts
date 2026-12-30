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

/** TJ 공식 유튜브 채널(ziller)에서 TJ 번호로 곡 영상을 검색하는 링크를 만든다. */
export function tjYoutubeUrl(tjNumber: string): string {
  return `https://www.youtube.com/user/ziller/search?query=${encodeURIComponent(tjNumber.trim())}`;
}
