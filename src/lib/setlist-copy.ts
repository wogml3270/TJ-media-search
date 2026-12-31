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

/** TJ 번호로 ziller 채널 영상을 찾아 바로 재생 페이지로 보내는 내부 API 링크를 만든다. */
export function tjYoutubeUrl(tjNumber: string, title?: string, artist?: string): string {
  const params = new URLSearchParams();
  params.set("tj", tjNumber.trim());
  const trimmedTitle = title?.trim();
  const trimmedArtist = artist?.trim();
  if (trimmedTitle) params.set("title", trimmedTitle);
  if (trimmedArtist) params.set("artist", trimmedArtist);
  return `/api/tj-youtube?${params.toString()}`;
}

/** TJ 번호로 인앱 플레이어용 JSON 응답을 요청하는 내부 API 링크를 만든다. */
export function tjYoutubeJsonUrl(tjNumber: string, title?: string, artist?: string): string {
  return `${tjYoutubeUrl(tjNumber, title, artist)}&format=json`;
}
