import assert from "node:assert/strict";
import test from "node:test";
import {
  buildNationSearchPrefixes,
  createRecentMonths,
  normalizeLatestSong,
  resolveLatestNationTypes,
  splitSongsByNation,
} from "../src/scraper/sync-latest";
import type { SongRecord } from "../src/scraper/types";

const SEARCH_BASE_URL = "https://www.tjmedia.com/song/accompaniment_search";

test("한국 시간 기준 현재 달과 직전 달을 생성한다", () => {
  const months = createRecentMonths(2, new Date("2026-08-03T15:30:00.000Z"));
  assert.deepEqual(months, ["202608", "202607"]);
});

test("TJ 최신곡 JSON을 songs upsert 형식으로 변환한다", () => {
  const song = normalizeLatestSong({
    pro: 70660,
    indexTitle: "사랑해",
    indexSong: "편승엽",
    word: "노왕금",
    com: "김호남",
    mv_yn: "Y",
    publishdate: "2026-08-03",
  }, "https://www.tjmedia.com/legacy/api/newSongOfMonth", new Date("2026-08-04T00:00:00.000Z"));

  assert.equal(song.tj_number, "70660");
  assert.equal(song.title, "사랑해");
  assert.equal(song.has_music_video, true);
  assert.deepEqual(song.badges, ["MV"]);
  assert.equal(song.published_at, "2026-08-03");
  assert.equal("nation_type" in song, false);
});

test("국가를 확인한 최신곡만 nation_type을 넣는다", () => {
  const item = { pro: 90293, indexTitle: "バブル - Bubble", indexSong: "tuki.", publishdate: "2026-12-29" };

  const japanese = normalizeLatestSong(item, SEARCH_BASE_URL, new Date("2026-12-30T00:00:00.000Z"), "JPN");
  const unknown = normalizeLatestSong(item, SEARCH_BASE_URL, new Date("2026-12-30T00:00:00.000Z"));

  assert.equal(japanese.nation_type, "JPN");
  assert.equal("nation_type" in unknown, false);
});

test("곡번호 앞 3자리로 국가 검색 접두사를 만들고 짧은 곡번호는 제외한다", () => {
  assert.deepEqual(buildNationSearchPrefixes(["90293", "90286", "71627", "123", "74218"]), ["716", "742", "902"]);
});

test("확인된 국가만 곡에 넣고 확인하지 못한 곡은 nation_type 없이 남긴다", () => {
  const songs: SongRecord[] = [
    { tj_number: "90293", title: "バブル", artist: "tuki.", composer: null, lyricist: null, accompaniment_type: "STANDARD", has_music_video: false, badges: [], source_url: "", last_seen_at: "", updated_at: "" },
    { tj_number: "90088", title: "倍儿爽", artist: "大张伟", composer: null, lyricist: null, accompaniment_type: "STANDARD", has_music_video: false, badges: [], source_url: "", last_seen_at: "", updated_at: "" },
  ];
  const { classified, unclassified } = splitSongsByNation(songs, new Map([["90293", "JPN"]]));

  assert.deepEqual(classified.map((song) => [song.tj_number, song.nation_type]), [["90293", "JPN"]]);
  assert.deepEqual(unclassified.map((song) => song.tj_number), ["90088"]);
  assert.equal("nation_type" in unclassified[0], false);
});

/** TJ 곡번호 검색 결과 HTML을 흉내 낸다. 결과가 없으면 실제 페이지처럼 안내 문구를 넣는다. */
function createSearchHtml(numbers: string[], totalPages = 1): string {
  const pagination = `<div class="mo-pagenation-wrap"><div class="page-list"><ul class="page-num">${
    Array.from({ length: totalPages }, (_, index) => `<li><a href="javascript:void(0);">${index + 1}</a></li>`).join("")
  }</ul></div></div>`;
  if (numbers.length === 0) return `<p>검색 결과를 찾을 수 없습니다.</p>${pagination}`;
  const rows = numbers.map((number) => `
    <ul class="grid-container list ico">
      <li class="grid-item center pos-type"><p class="count"><span class="num2"><span class='highlight'>${number.slice(0, 3)}</span>${number.slice(3)}</span></p></li>
      <li class="grid-item title3"><div class="flex-box ico-flex"><ul><li><p class="no-ico"></p></li></ul><p><span>곡 ${number}</span></p></div></li>
      <li class="grid-item title4 singer"><p><span>가수</span></p></li>
      <li class="grid-item title5"><p><span></span></p></li>
      <li class="grid-item title6"><p><span></span></p></li>
    </ul>`).join("");
  return `${pagination}${rows}`;
}

/** 국가/검색어 조합별 결과를 돌려주고, 요청 받은 검색 조건을 기록하는 가짜 TJ 검색기. */
function createSearchMock(resultNumbers: Record<string, string[]> = {}, totalPagesByKey: Record<string, number> = {}) {
  const calls: string[] = [];
  const fetchHtml = async (url: string) => {
    const params = new URL(url).searchParams;
    const key = `${params.get("nationType")}:${params.get("searchTxt")}`;
    calls.push(key);
    return createSearchHtml(resultNumbers[key] ?? [], totalPagesByKey[key] ?? 1);
  };
  return { calls, fetchHtml };
}

test("국가별 곡번호 검색 결과에 있는 곡만 KOR·ENG·JPN으로 분류한다", async () => {
  const mock = createSearchMock({
    "JPN:902": ["90293"],
    "ENG:742": ["74218"],
    "KOR:716": ["71627"],
    "KOR:442": ["44269"],
  });
  const targets = ["90293", "74218", "71627", "44269", "90088"];

  const result = await resolveLatestNationTypes(targets, {
    baseUrl: SEARCH_BASE_URL,
    fetchHtml: mock.fetchHtml,
    delayMs: 0,
  });

  assert.equal(result.get("90293"), "JPN");
  assert.equal(result.get("74218"), "ENG");
  assert.equal(result.get("71627"), "KOR");
  assert.equal(result.get("44269"), "KOR");
  // 어느 국가 검색에도 없는 곡(중국곡 등)은 결과에 넣지 않는다.
  assert.equal(result.has("90088"), false);
  assert.equal(result.size, 4);
  // 접두사 5개 × 국가 3개 = 15번만 검색하고, 해결되지 않은 곡도 잘리지 않은 접두사라면 개별 검색하지 않는다.
  assert.equal(mock.calls.length, 15);
  assert.equal(mock.calls.some((call) => call === "JPN:90293"), false);
});

test("결과가 잘린 접두사 검색에서 놓친 곡은 곡번호 전체로 다시 확인한다", async () => {
  const mock = createSearchMock(
    {
      "JPN:902": ["90293"],
      "JPN:90286": ["90286"],
    },
    { "JPN:902": 2 },
  );

  const result = await resolveLatestNationTypes(["90293", "90286"], {
    baseUrl: SEARCH_BASE_URL,
    fetchHtml: mock.fetchHtml,
    delayMs: 0,
  });

  assert.equal(result.get("90293"), "JPN");
  assert.equal(result.get("90286"), "JPN");
  assert.deepEqual(mock.calls, [
    "KOR:902", "ENG:902", "JPN:902",
    "KOR:90286", "ENG:90286", "JPN:90286",
  ]);
});

test("짧은 곡번호는 접두사 검색 없이 곡번호 전체로 확인한다", async () => {
  const mock = createSearchMock({ "KOR:123": ["123"] });

  const result = await resolveLatestNationTypes(["123"], {
    baseUrl: SEARCH_BASE_URL,
    fetchHtml: mock.fetchHtml,
    delayMs: 0,
  });

  assert.equal(result.get("123"), "KOR");
  // 국가를 찾으면 남은 국가는 검색하지 않는다.
  assert.deepEqual(mock.calls, ["KOR:123"]);
});

test("검색 요청이 실패한 곡은 국가를 추정하지 않고 결과에서 뺀다", async () => {
  const warnings: string[] = [];
  const result = await resolveLatestNationTypes(["90293"], {
    baseUrl: SEARCH_BASE_URL,
    fetchHtml: async () => { throw new Error("HTTP 503"); },
    delayMs: 0,
    onWarn: (message) => warnings.push(message),
  });

  assert.equal(result.size, 0);
  // 접두사 검색 3회 + 개별 검색 3회 모두 실패로 기록된다.
  assert.equal(warnings.length, 6);
});
