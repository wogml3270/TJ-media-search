import { NextResponse } from "next/server";
import { scrapeSongs } from "@/scraper/scrape";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * UI의 테스트 버튼에서 요청한 크롤링을 서버에서 한 번 실행한다.
 * 환경변수의 URL과 시크릿은 응답에 포함하지 않는다.
 */
export async function POST() {
  if (process.env.NODE_ENV === "production") {
    return NextResponse.json(
      { message: "테스트 크롤링은 로컬 개발 환경에서만 실행할 수 있습니다." },
      { status: 403 },
    );
  }

  try {
    const result = await scrapeSongs();
    return NextResponse.json({
      ...result,
      songs: result.songs.map(({ tj_number, title, artist }) => ({
        tj_number,
        title,
        artist,
      })),
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "크롤링 중 알 수 없는 오류가 발생했습니다.";
    return NextResponse.json({ message }, { status: 500 });
  }
}
