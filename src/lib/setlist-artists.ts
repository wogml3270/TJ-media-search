/** 셋리스트 가수 칩을 만들기 위한 최소 곡 정보 타입이다. */
export interface ArtistSong {
  artist: string;
}

/**
 * 셋리스트에 담긴 가수 이름을 곡 수가 많은 순서로 최대 limit개 뽑는다.
 * 앞뒤 공백과 연속 공백을 정리하고 영문 대소문자는 합쳐 같은 가수로 세며,
 * 곡 수가 같으면 셋리스트에서 먼저 등장한 순서를 유지한다.
 */
export function topSetlistArtists(songs: readonly ArtistSong[], limit = 6): string[] {
  if (limit <= 0) return [];
  const counts = new Map<string, { label: string; count: number; firstIndex: number }>();
  songs.forEach((song, index) => {
    const label = song.artist.replace(/\s+/g, " ").trim();
    if (!label) return;
    const key = label.toLowerCase();
    const existing = counts.get(key);
    if (existing) existing.count += 1;
    else counts.set(key, { label, count: 1, firstIndex: index });
  });
  return [...counts.values()]
    .sort((first, second) => second.count - first.count || first.firstIndex - second.firstIndex)
    .slice(0, limit)
    .map((entry) => entry.label);
}
