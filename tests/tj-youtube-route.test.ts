import assert from "node:assert/strict";
import test from "node:test";
import { GET } from "../src/app/api/tj-youtube/route";

/** ziller 채널 검색 페이지와 같은 모양의 HTML을 만든다. */
function buildSearchHtml(videos: Array<{ videoId: string; title: string }>): string {
  const data = {
    contents: {
      twoColumnBrowseResultsRenderer: {
        tabs: [{
          expandableTabRenderer: {
            selected: true,
            content: {
              sectionListRenderer: {
                contents: videos.map((video) => ({
                  itemSectionRenderer: {
                    contents: [{ videoRenderer: { videoId: video.videoId, title: { runs: [{ text: video.title }] } } }],
                  },
                })),
              },
            },
          },
        }],
      },
    },
  };
  return `<!DOCTYPE html><html><head><script>var ytInitialData = ${JSON.stringify(data)};</script></head><body></body></html>`;
}

async function withFetchMock<T>(html: string, run: () => Promise<T>): Promise<T> {
  const originalFetch = globalThis.fetch;
  globalThis.fetch = (async () => new Response(html, { status: 200, headers: { "Content-Type": "text/html" } })) as typeof fetch;
  try {
    return await run();
  } finally {
    globalThis.fetch = originalFetch;
  }
}

test("format=json이면 일치하는 영상의 videoId·썸네일·제목을 JSON으로 돌려준다", async () => {
  const html = buildSearchHtml([{ videoId: "43pbXgfMTLs", title: "[TJ노래방] 낙엽엔딩 - 장범준 / TJ Karaoke" }]);
  await withFetchMock(html, async () => {
    const response = await GET(new Request("https://example.com/api/tj-youtube?tj=38992&title=%EB%82%99%EC%97%BD%20%EC%97%94%EB%94%A9&artist=%EC%9E%A5%EB%B2%94%EC%A4%80&format=json"));
    assert.equal(response.status, 200);
    const body = await response.json();
    assert.equal(body.videoId, "43pbXgfMTLs");
    assert.equal(body.watchUrl, "https://www.youtube.com/watch?v=43pbXgfMTLs");
    assert.equal(body.thumbnailUrl, "https://i.ytimg.com/vi/43pbXgfMTLs/hqdefault.jpg");
    assert.equal(body.videoTitle, "낙엽엔딩 - 장범준");
    assert.equal("embedUrl" in body, false);
    assert.match(body.fallbackUrl, /^https:\/\/www\.youtube\.com\/results\?search_query=/);
    assert.match(response.headers.get("Cache-Control") ?? "", /s-maxage=86400/);
  });
});

test("format=json인데 영상을 못 찾으면 videoId·thumbnailUrl·videoTitle이 null이고 검색 폴백 URL을 준다", async () => {
  const html = buildSearchHtml([]);
  await withFetchMock(html, async () => {
    const response = await GET(new Request("https://example.com/api/tj-youtube?tj=90293&title=%E3%83%90%E3%83%96%E3%83%AB&artist=tuki.&format=json"));
    assert.equal(response.status, 200);
    const body = await response.json();
    assert.equal(body.videoId, null);
    assert.equal(body.thumbnailUrl, null);
    assert.equal(body.videoTitle, null);
    assert.equal(body.watchUrl, body.fallbackUrl);
    assert.match(body.fallbackUrl, /^https:\/\/www\.youtube\.com\/results\?search_query=/);
    assert.equal(response.headers.get("Cache-Control"), "no-store");
  });
});

test("format이 없으면 기존처럼 302 리다이렉트를 유지한다", async () => {
  const html = buildSearchHtml([{ videoId: "43pbXgfMTLs", title: "[TJ노래방] 낙엽엔딩 - 장범준 / TJ Karaoke" }]);
  await withFetchMock(html, async () => {
    const found = await GET(new Request("https://example.com/api/tj-youtube?tj=38992&title=%EB%82%99%EC%97%BD%20%EC%97%94%EB%94%A9&artist=%EC%9E%A5%EB%B2%94%EC%A4%80"));
    assert.equal(found.status, 302);
    assert.equal(found.headers.get("Location"), "https://www.youtube.com/watch?v=43pbXgfMTLs");

    const missing = await GET(new Request("https://example.com/api/tj-youtube?tj=90293&title=%E3%83%90%E3%83%96%E3%83%AB&artist=tuki."));
    assert.equal(missing.status, 302);
    assert.match(missing.headers.get("Location") ?? "", /^https:\/\/www\.youtube\.com\/results\?search_query=/);
  });
});

test("tj 파라미터가 없으면 400을 돌려준다", async () => {
  const response = await GET(new Request("https://example.com/api/tj-youtube?format=json"));
  assert.equal(response.status, 400);
});
