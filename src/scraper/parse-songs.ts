import { load } from "cheerio";
import type { RawSong } from "./types";

/**
 * HTML 한 페이지에서 TJ 곡 정보를 추출한다.
 * 선택자는 TJ미디어 반주곡 검색 결과의 목록 구조를 기준으로 관리한다.
 * @param html TJ 페이지의 원본 HTML 문자열
 * @returns 필수 필드가 확인된 곡 정보 목록
 */
export function parseSongs(html: string): RawSong[] {
  const $ = load(html);
  const songs: RawSong[] = [];

  $("ul.grid-container.list.ico").each((_, element) => {
    const row = $(element);
    const song: RawSong = {
      tjNumber: row.find("li.pos-type .num2").text(),
      title: row.find("li.title3 .flex-box > p:last-child span").text(),
      artist: row.find("li.title4.singer p span").text(),
      lyricist: row.find("li.title5 p span").text(),
      composer: row.find("li.title6 p span").text(),
    };

    if (song.tjNumber.trim() && song.title.trim() && song.artist.trim()) {
      songs.push(song);
    }
  });

  if (songs.length === 0) {
    throw new Error("곡 정보를 찾지 못했습니다. TJ 페이지의 DOM 선택자를 확인해 주세요.");
  }

  return songs;
}
