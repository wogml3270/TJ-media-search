import { NextResponse } from "next/server";
import { searchSongsFromDatabase } from "@/lib/search-songs";
import { sortFromQuery } from "@/lib/song-sort";
import { parseTjSearchParams } from "@/scraper/tj-search";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * UI 검색 조건으로 Supabase에 저장된 곡을 조회한다.
 * 환경변수의 URL과 시크릿은 응답에 포함하지 않는다.
 */
export async function POST(request: Request) {
  try {
    const body = await request.json() as Record<string, unknown>;
    const requestedPageSize = Number(body.pageSize);
    // 한 요청이 DB 결과를 과도하게 읽지 않도록 UI 검색 API는 최대 30곡으로 제한한다.
    const pageSize = requestedPageSize === 10 || requestedPageSize === 15 ? requestedPageSize : 30;
    const params = parseTjSearchParams({ ...body, pageSize });
    const cursor = typeof body.cursor === "string" ? body.cursor : null;
    const sort = sortFromQuery(typeof body.sort === "string" ? body.sort : null);
    return NextResponse.json(await searchSongsFromDatabase(params, cursor, sort));
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "검색 중 알 수 없는 오류가 발생했습니다.";
    return NextResponse.json({ message }, { status: 500 });
  }
}
