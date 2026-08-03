import { load } from "cheerio";
import type { RawSong, RawSongSection, SearchSectionType } from "./types";

const SECTION_TYPES: Record<string, SearchSectionType> = {
  "곡 제목": "1",
  "가수": "2",
  "작사가": "4",
  "작곡가": "8",
  "곡 번호": "16",
};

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
    const badgeClasses = row
      .find("li.title3 .ico-flex > ul .ico")
      .map((_, badge) => $(badge).attr("class") ?? "")
      .get();
    const badges = badgeClasses
      .flatMap((className) => className.split(/\s+/).filter((name) => name && name !== "ico"))
      .map((name) => name.toUpperCase())
      .filter((name, index, names) => names.indexOf(name) === index);
    const hasMrBadge = badgeClasses.some((className) => className.split(/\s+/).includes("mr"));
    const hasLiveBadge = badgeClasses.some((className) => className.split(/\s+/).includes("live"));
    const song: RawSong = {
      tjNumber: row.find("li.pos-type .num2").text(),
      title: row.find("li.title3 .flex-box > p:last-child > span").text(),
      artist: row.find("li.title4.singer p > span").text(),
      lyricist: row.find("li.title5 p > span").text(),
      composer: row.find("li.title6 p > span").text(),
      accompanimentType: hasLiveBadge ? "LIVE" : hasMrBadge ? "MR" : "STANDARD",
      hasMusicVideo: badgeClasses.some((className) => className.split(/\s+/).includes("mv")),
      badges,
    };

    if (song.tjNumber.trim() && song.title.trim() && song.artist.trim()) {
      songs.push(song);
    }
  });

  if (songs.length === 0) {
    if ($("body").text().includes("검색 결과를 찾을 수 없습니다")) return [];
    throw new Error("곡 정보를 찾지 못했습니다. TJ 페이지의 DOM 선택자를 확인해 주세요.");
  }

  return songs;
}

/** TJ 통합검색 HTML에서 곡 번호 섹션의 일반곡만 분리한다. */
export function parseSongNumberSongs(html: string): RawSong[] {
  const $ = load(html);
  const numberSection = $(".music-search-list").filter((_, section) => {
    return $(section).find(".title-select-area h2").first().text().trim() === "곡 번호";
  }).first();
  const rowsHtml = numberSection.find("ul.grid-container.list.ico").map((_, row) => $.html(row)).get().join("");

  return rowsHtml ? parseSongs(rowsHtml) : [];
}

/**
 * TJ 통합검색 HTML을 곡 제목, 가수, 작사가, 작곡가 섹션으로 분리한다.
 * @param html TJ 통합검색 결과 HTML
 * @returns 화면에서 독립적으로 표시할 검색 섹션 목록
 */
export function parseSongSections(html: string): RawSongSection[] {
  const $ = load(html);
  const sections: RawSongSection[] = [];

  $(".music-search-list.type2").each((_, container) => {
    const section = $(container);
    const label = section.find(".title-select-area").text().trim();
    const type = SECTION_TYPES[label];
    const rowsHtml = section.find("ul.grid-container.list.ico").map((_, row) => $.html(row)).get().join("");

    if (type && rowsHtml) sections.push({ type, label, songs: parseSongs(rowsHtml) });
  });

  return sections;
}

/**
 * TJ 검색 결과 HTML에서 전체 페이지 수를 추출한다.
 * @param html TJ 검색 결과의 원본 HTML 문자열
 * @returns 최소 1 이상의 전체 페이지 수
 */
export function parseTotalPages(html: string): number {
  const $ = load(html);
  const pageTexts = $(".mo-pagenation-wrap .page-list .page-num a")
    .map((_, element) => $(element).text().trim())
    .get();
  const totalPages = Number(pageTexts.at(-1) ?? 1);

  return Number.isInteger(totalPages) && totalPages > 0 ? totalPages : 1;
}
