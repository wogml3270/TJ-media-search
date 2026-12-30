export interface SetlistSong {
  tj_number: string;
  title: string;
  artist: string;
  lyricist: string | null;
  composer: string | null;
  badges: string[];
}

/** 셋리스트 저장·동기화에 필요한 6개 필드만 남겨 DB 스키마와 어긋나는 여분 필드를 제거한다. */
export function toSetlistSong(song: SetlistSong): SetlistSong {
  return {
    tj_number: song.tj_number,
    title: song.title,
    artist: song.artist,
    lyricist: song.lyricist ?? null,
    composer: song.composer ?? null,
    badges: Array.isArray(song.badges) ? [...song.badges] : [],
  };
}

export const SETLIST_STORAGE_KEY = "sing-search:setlist:anonymous";
export const MAX_SETLIST_ITEMS = 50;

/** 손상되거나 오래된 로컬 셋리스트 값을 검증된 곡 목록으로 복구한다. */
export function readLocalSetlist(storage: Pick<Storage, "getItem">): SetlistSong[] {
  try {
    const parsed = JSON.parse(storage.getItem(SETLIST_STORAGE_KEY) ?? "[]") as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((item): item is SetlistSong => Boolean(
      item && typeof item === "object"
      && typeof (item as SetlistSong).tj_number === "string"
      && typeof (item as SetlistSong).title === "string"
      && typeof (item as SetlistSong).artist === "string",
    )).slice(0, MAX_SETLIST_ITEMS);
  } catch { return []; }
}

/** 같은 TJ 곡번호를 중복 저장하지 않고 비로그인 셋리스트를 갱신한다. */
export function writeLocalSetlist(storage: Pick<Storage, "setItem">, songs: SetlistSong[]): SetlistSong[] {
  const unique = [...new Map(songs.map((song) => [song.tj_number, song])).values()].slice(0, MAX_SETLIST_ITEMS);
  storage.setItem(SETLIST_STORAGE_KEY, JSON.stringify(unique));
  return unique;
}

/** 계정 병합이 성공한 뒤 브라우저에 남은 익명 셋리스트를 제거한다. */
export function clearLocalSetlist(storage: Pick<Storage, "removeItem">): void {
  storage.removeItem(SETLIST_STORAGE_KEY);
}
