import { NextResponse } from "next/server";
import { scrapeSongs } from "@/scraper/scrape";
import { parseTjSearchParams } from "@/scraper/tj-search";
import type { SongRecord } from "@/scraper/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** 내부 저장 필드를 제외하고 검색 화면에 필요한 곡 정보만 반환한다. */
function toPublicSong({ tj_number, title, artist, lyricist, composer, badges }: SongRecord) {
  return { tj_number, title, artist, lyricist, composer, badges };
}

/**
 * UI의 테스트 버튼에서 요청한 크롤링을 서버에서 한 번 실행한다.
 * 환경변수의 URL과 시크릿은 응답에 포함하지 않는다.
 */
export async function POST(request: Request) {
  try {
    const body = await request.json() as Record<string, unknown>;
    const params = parseTjSearchParams(body);
    const cursor = typeof body.cursor === "string" ? body.cursor : null;
    const result = await scrapeSongs(params, cursor);
    return NextResponse.json({
      ...result,
      songs: result.songs.map(toPublicSong),
      sections: result.sections?.map((section) => ({
        ...section,
        songs: section.songs.map(toPublicSong),
      })),
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "크롤링 중 알 수 없는 오류가 발생했습니다.";
    return NextResponse.json({ message }, { status: 500 });
  }
}
