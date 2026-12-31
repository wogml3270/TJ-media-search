import { NextResponse } from "next/server";
import {
  buildTjYoutubeResult,
  buildYoutubeFallbackUrl,
  buildYoutubeWatchUrl,
  buildZillerSearchUrl,
  findZillerVideo,
  type ZillerVideoCandidate,
} from "@/lib/tj-youtube";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const YOUTUBE_FETCH_TIMEOUT_MS = 5_000;
const DESKTOP_USER_AGENT =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";
const SUCCESS_CACHE_CONTROL = "public, s-maxage=86400, stale-while-revalidate=604800";
const FALLBACK_CACHE_CONTROL = "no-store";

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

/** 유튜브 썸네일 프리뷰용 JSON 응답에 캐시 정책 헤더를 붙여 돌려준다. */
function jsonResponse(video: ZillerVideoCandidate | null, fallbackUrl: string, cacheControl: string): NextResponse {
  return NextResponse.json(buildTjYoutubeResult(video?.videoId ?? null, fallbackUrl, video?.title ?? null), {
    status: 200,
    headers: { "Cache-Control": cacheControl },
  });
}

/** TJ 번호로 ziller 채널에서 일치하는 영상(videoId·제목)을 찾는다. 없으면 null. */
async function findVideo(tj: string, title: string, artist: string): Promise<ZillerVideoCandidate | null> {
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
      return findZillerVideo(html, { title, artist });
    }
  } catch {
    // 타임아웃·네트워크 오류·파싱 실패 시 영상을 찾지 못한 것으로 처리한다.
  }
  return null;
}

/**
 * TJ 번호로 ziller 유튜브 채널에서 곡 영상을 찾는다.
 * 기본은 영상 바로 재생(또는 검색)으로 302 리다이렉트하고,
 * format=json이면 앱 안의 썸네일 프리뷰 카드가 쓸 JSON을 돌려준다.
 */
export async function GET(request: Request) {
  const searchParams = new URL(request.url).searchParams;
  const tj = (searchParams.get("tj") ?? "").trim();
  const title = (searchParams.get("title") ?? "").trim();
  const artist = (searchParams.get("artist") ?? "").trim();
  const wantsJson = searchParams.get("format") === "json";

  if (!tj) {
    return NextResponse.json({ error: "tj 파라미터가 필요합니다." }, { status: 400 });
  }

  const fallbackUrl = buildYoutubeFallbackUrl(tj, title, artist);
  const video = await findVideo(tj, title, artist);

  if (wantsJson) {
    return video
      ? jsonResponse(video, fallbackUrl, SUCCESS_CACHE_CONTROL)
      : jsonResponse(null, fallbackUrl, FALLBACK_CACHE_CONTROL);
  }

  if (video) return redirectResponse(buildYoutubeWatchUrl(video.videoId), SUCCESS_CACHE_CONTROL);
  return redirectResponse(fallbackUrl, FALLBACK_CACHE_CONTROL);
}
