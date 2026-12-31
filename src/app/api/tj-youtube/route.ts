import { NextResponse } from "next/server";
import {
  buildYoutubeFallbackUrl,
  buildYoutubeWatchUrl,
  buildZillerSearchUrl,
  findZillerVideoId,
} from "@/lib/tj-youtube";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const YOUTUBE_FETCH_TIMEOUT_MS = 5_000;
const DESKTOP_USER_AGENT =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";
const SUCCESS_CACHE_CONTROL = "public, s-maxage=86400, stale-while-revalidate=604800";
const FALLBACK_CACHE_CONTROL = "public, s-maxage=300, stale-while-revalidate=3600";

/** 302 리다이렉트 응답에 캐시 정책 헤더를 붙여 돌려준다. */
function redirectResponse(location: string, cacheControl: string): NextResponse {
  return new NextResponse(null, {
    status: 302,
    headers: {
      Location: location,
      "Cache-Control": cacheControl,
    },
  });
}

/**
 * TJ 번호로 ziller 유튜브 채널에서 곡 영상을 찾아 바로 재생으로 보낸다.
 * 찾지 못하거나 조회에 실패하면 유튜브 검색 결과 페이지로 폴백한다.
 */
export async function GET(request: Request) {
  const searchParams = new URL(request.url).searchParams;
  const tj = (searchParams.get("tj") ?? "").trim();
  const title = (searchParams.get("title") ?? "").trim();
  const artist = (searchParams.get("artist") ?? "").trim();

  if (!tj) {
    return NextResponse.json({ error: "tj 파라미터가 필요합니다." }, { status: 400 });
  }

  const fallbackUrl = buildYoutubeFallbackUrl(tj, title, artist);

  try {
    const response = await fetch(buildZillerSearchUrl(tj), {
      headers: {
        "User-Agent": DESKTOP_USER_AGENT,
        "Accept-Language": "ko-KR,ko;q=0.9",
        Accept: "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
      },
      signal: AbortSignal.timeout(YOUTUBE_FETCH_TIMEOUT_MS),
      cache: "no-store",
      redirect: "follow",
    });
    if (response.ok) {
      const html = await response.text();
      const videoId = findZillerVideoId(html, { title, artist });
      if (videoId) return redirectResponse(buildYoutubeWatchUrl(videoId), SUCCESS_CACHE_CONTROL);
    }
  } catch {
    // 타임아웃·네트워크 오류·파싱 실패 시 아래 폴백 검색으로 보낸다.
  }

  return redirectResponse(fallbackUrl, FALLBACK_CACHE_CONTROL);
}
