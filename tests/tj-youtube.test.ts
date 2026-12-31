import assert from "node:assert/strict";
import test from "node:test";
import {
  buildTjYoutubeResult,
  buildYoutubeFallbackUrl,
  buildYoutubeThumbnailUrl,
  buildYoutubeWatchUrl,
  buildZillerSearchUrl,
  cleanZillerVideoTitle,
  extractYtInitialData,
  extractZillerVideoCandidates,
  findZillerVideo,
  findZillerVideoId,
  pickZillerVideo,
  pickZillerVideoId,
} from "../src/lib/tj-youtube";

interface FakeVideo {
  videoId: string;
  title: string;
}

/** 실제 채널 검색 페이지와 같은 두 컬럼 탭 구조의 ytInitialData를 만든다. */
function buildSearchData(videos: FakeVideo[], options: { selected?: boolean } = {}) {
  const searchTab = {
    expandableTabRenderer: {
      title: "검색",
      selected: options.selected ?? true,
      content: {
        sectionListRenderer: {
          contents: videos.map((video) => ({
            itemSectionRenderer: {
              contents: [
                {
                  videoRenderer: {
                    videoId: video.videoId,
                    title: { runs: [{ text: video.title }] },
                  },
                },
              ],
            },
          })),
        },
      },
    },
  };
  return {
    contents: {
      twoColumnBrowseResultsRenderer: {
        tabs: [
          { tabRenderer: { title: "홈" } },
          { tabRenderer: { title: "동영상" } },
          searchTab,
        ],
      },
    },
  };
}

/** ytInitialData를 품은 유튜브 HTML 문서를 만든다. */
function buildHtml(data: unknown, prefix = ""): string {
  return `<!DOCTYPE html><html><head>${prefix}<script>var ytInitialData = ${JSON.stringify(data)};</script></head><body></body></html>`;
}

test("ziller 검색 결과의 videoRenderer에서 첫 영상 videoId를 추출한다", () => {
  const data = buildSearchData([
    { videoId: "43pbXgfMTLs", title: "[TJ노래방] 낙엽엔딩 - 장범준 / TJ Karaoke" },
    { videoId: "AAAAAAAAAAA", title: "[TJ노래방] 다른 곡 - 다른 가수 / TJ Karaoke" },
  ]);
  // 검색 탭 밖의 다른 videoId나 채널 링크가 앞에 있어도 검색 결과 videoRenderer만 본다.
  const html = buildHtml(data, `<script>window.WIZ_global_data = {"randomVideoId":"BBBBBBBBBBB","nested":{"videoId":"CCCCCCCCCCC"}};</script>`);
  assert.deepEqual(extractZillerVideoCandidates(html), [
    { videoId: "43pbXgfMTLs", title: "[TJ노래방] 낙엽엔딩 - 장범준 / TJ Karaoke" },
    { videoId: "AAAAAAAAAAA", title: "[TJ노래방] 다른 곡 - 다른 가수 / TJ Karaoke" },
  ]);
  assert.equal(findZillerVideoId(html, { title: "낙엽 엔딩", artist: "장범준" }), "43pbXgfMTLs");
});

test("ytInitialData 문자열 안의 중괄호와 따옴표·이스케이프를 깨뜨리지 않는다", () => {
  const data = buildSearchData([
    { videoId: "dQw4w9WgXcQ", title: "[TJ노래방] \"따옴표 } { 테스트\" - 가수 \\ / TJ Karaoke" },
  ]);
  const html = buildHtml(data);
  const candidates = extractZillerVideoCandidates(html);
  assert.equal(candidates.length, 1);
  assert.equal(candidates[0].videoId, "dQw4w9WgXcQ");
  assert.match(candidates[0].title, /따옴표 \} \{ 테스트/);
  assert.equal(findZillerVideoId(html, { title: "따옴표 } { 테스트", artist: "가수" }), "dQw4w9WgXcQ");
});

test("ziller 검색 결과가 없으면 videoId를 찾지 못한다", () => {
  const emptyHtml = buildHtml(buildSearchData([]));
  assert.equal(findZillerVideoId(emptyHtml, { title: "バブル - Bubble", artist: "tuki." }), null);
  assert.equal(findZillerVideoId("<html><body>no ytInitialData</body></html>"), null);
  assert.equal(extractYtInitialData("<html></html>"), null);
});

test("번호 검색에 엉뚱한 영상만 나오면 곡 제목·가수가 맞는 결과만 고른다", () => {
  // 실제로 존재하지 않는 번호를 검색하면 ziller가 무관한 인기곡을 돌려주는 경우가 있다.
  const unrelated = buildSearchData([
    { videoId: "AmRrUn9nuqA", title: "[TJ노래방] 사나이는울지않는다 - 덕촌 / TJ Karaoke" },
    { videoId: "1EmR-Io19nM", title: "[TJ노래방] 사랑이뭐길래 - 일락 (What is Love - ILAC) / TJ Karaoke" },
  ]);
  assert.equal(findZillerVideoId(buildHtml(unrelated), { title: "없는노래", artist: "없는가수" }), null);
  assert.equal(findZillerVideoId(buildHtml(unrelated), { title: "없는노래" }), null);
  assert.equal(findZillerVideoId(buildHtml(unrelated), { artist: "일락" }), "1EmR-Io19nM");
  // 곡 정보 없이 번호만 넘기면 첫 결과를 그대로 쓴다.
  assert.equal(findZillerVideoId(buildHtml(unrelated)), "AmRrUn9nuqA");
});

test("제목·가수 표기의 공백·기호·대소문자 차이를 무시하고 일치시킨다", () => {
  const data = buildSearchData([
    { videoId: "0hy9iEYa_qQ", title: "[TJ노래방] Pop - 아일릿(ILLIT) / TJ Karaoke" },
  ]);
  const html = buildHtml(data);
  assert.equal(findZillerVideoId(html, { title: "Pop️", artist: "아일릿(ILLIT)️" }), "0hy9iEYa_qQ");
  assert.equal(findZillerVideoId(html, { title: "ｐｏｐ", artist: "아일릿" }), "0hy9iEYa_qQ");
  assert.equal(
    pickZillerVideoId([{ videoId: "short", title: "제목" }]),
    "short",
  );
  assert.equal(pickZillerVideoId([]), null);
});

test("다른 탭이 선택돼 있어도 검색 탭의 결과를 사용한다", () => {
  const data = buildSearchData(
    [{ videoId: "m4SLEqCTiHU", title: "[TJ노래방] Lunch Time - 오월오일(五月五日) / TJ Karaoke" }],
    { selected: false },
  );
  assert.equal(
    findZillerVideoId(buildHtml(data), { title: "Lunch Time", artist: "오월오일(五月五日)" }),
    "m4SLEqCTiHU",
  );
});

test("ziller 검색 URL과 바로 재생 URL을 만든다", () => {
  assert.equal(buildZillerSearchUrl(" 38992 "), "https://www.youtube.com/user/ziller/search?query=38992");
  assert.equal(buildYoutubeWatchUrl("43pbXgfMTLs"), "https://www.youtube.com/watch?v=43pbXgfMTLs");
})

test("썸네일 URL은 i.ytimg.com hqdefault를 사용한다", () => {
  assert.equal(buildYoutubeThumbnailUrl("43pbXgfMTLs"), "https://i.ytimg.com/vi/43pbXgfMTLs/hqdefault.jpg");
  assert.equal(buildYoutubeThumbnailUrl("ImOTydNPBNo"), "https://i.ytimg.com/vi/ImOTydNPBNo/hqdefault.jpg");
});

test("ziller 영상 제목에서 채널 접두어·접미어를 떼어내고 실제 곡 제목만 남긴다", () => {
  assert.equal(cleanZillerVideoTitle("[TJ노래방] 낙엽엔딩 - 장범준 / TJ Karaoke"), "낙엽엔딩 - 장범준");
  assert.equal(
    cleanZillerVideoTitle("[TJ노래방] 외로움증폭장치(브래드드럼한판쉬기) - 버스커버스커 / TJ Karaoke"),
    "외로움증폭장치(브래드드럼한판쉬기) - 버스커버스커",
  );
  assert.equal(cleanZillerVideoTitle("  평범한 제목  "), "평범한 제목");
  assert.equal(cleanZillerVideoTitle("[TJ노래방] / TJ Karaoke"), "[TJ노래방] / TJ Karaoke");
  assert.equal(cleanZillerVideoTitle(null), null);
  assert.equal(cleanZillerVideoTitle("   "), null);
});

test("검색 결과에서 일치하는 영상의 videoId와 제목을 함께 고른다", () => {
  const data = buildSearchData([
    { videoId: "43pbXgfMTLs", title: "[TJ노래방] 낙엽엔딩 - 장범준 / TJ Karaoke" },
  ]);
  const html = buildHtml(data);
  assert.deepEqual(findZillerVideo(html, { title: "낙엽 엔딩", artist: "장범준" }), {
    videoId: "43pbXgfMTLs",
    title: "[TJ노래방] 낙엽엔딩 - 장범준 / TJ Karaoke",
  });
  assert.equal(findZillerVideo(html, { title: "없는노래", artist: "없는가수" }), null);
  assert.deepEqual(pickZillerVideo([{ videoId: "short", title: "제목" }]), { videoId: "short", title: "제목" });
  assert.equal(pickZillerVideo([]), null);
});

test("썸네일 프리뷰 JSON 응답은 영상 발견·미발견 모두 같은 형식을 유지한다", () => {
  const found = buildTjYoutubeResult("43pbXgfMTLs", "https://www.youtube.com/results?search_query=x", "[TJ노래방] 낙엽엔딩 - 장범준 / TJ Karaoke");
  assert.deepEqual(found, {
    videoId: "43pbXgfMTLs",
    watchUrl: "https://www.youtube.com/watch?v=43pbXgfMTLs",
    thumbnailUrl: "https://i.ytimg.com/vi/43pbXgfMTLs/hqdefault.jpg",
    videoTitle: "낙엽엔딩 - 장범준",
    fallbackUrl: "https://www.youtube.com/results?search_query=x",
  });
  const noTitle = buildTjYoutubeResult("43pbXgfMTLs", "https://www.youtube.com/results?search_query=x");
  assert.equal(noTitle.videoTitle, null);
  assert.equal(noTitle.thumbnailUrl, "https://i.ytimg.com/vi/43pbXgfMTLs/hqdefault.jpg");
  const missing = buildTjYoutubeResult(null, "https://www.youtube.com/results?search_query=TJ%EB%85%B8%EB%9E%98%EB%B0%A9%2090293", "[TJ노래방] 어떤 곡");
  assert.deepEqual(missing, {
    videoId: null,
    watchUrl: "https://www.youtube.com/results?search_query=TJ%EB%85%B8%EB%9E%98%EB%B0%A9%2090293",
    thumbnailUrl: null,
    videoTitle: null,
    fallbackUrl: "https://www.youtube.com/results?search_query=TJ%EB%85%B8%EB%9E%98%EB%B0%A9%2090293",
  });
});

test("영상이 없을 때 쓰는 폴백 검색 URL은 곡 정보에 맞춰 쿼리를 만든다", () => {
  assert.equal(
    buildYoutubeFallbackUrl("90293", "バブル - Bubble", "tuki."),
    `https://www.youtube.com/results?search_query=${encodeURIComponent("TJ노래방 バブル - Bubble tuki.")}`,
  );
  assert.equal(
    buildYoutubeFallbackUrl("90293", "バブル - Bubble", ""),
    `https://www.youtube.com/results?search_query=${encodeURIComponent("TJ노래방 バブル - Bubble")}`,
  );
  assert.equal(
    buildYoutubeFallbackUrl("90293"),
    `https://www.youtube.com/results?search_query=${encodeURIComponent("TJ노래방 90293")}`,
  );
  assert.equal(
    buildYoutubeFallbackUrl(" 38992 ", "  낙엽 엔딩 ", " 장범준 "),
    "https://www.youtube.com/results?search_query=TJ%EB%85%B8%EB%9E%98%EB%B0%A9%20%EB%82%99%EC%97%BD%20%EC%97%94%EB%94%A9%20%EC%9E%A5%EB%B2%94%EC%A4%80",
  );
});
