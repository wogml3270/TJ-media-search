import { NextResponse } from "next/server";
import { searchSongsFromDatabase } from "@/lib/search-songs";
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
    const params = parseTjSearchParams(body);
    const cursor = typeof body.cursor === "string" ? body.cursor : null;
    return NextResponse.json(await searchSongsFromDatabase(params, cursor));
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "검색 중 알 수 없는 오류가 발생했습니다.";
    return NextResponse.json({ message }, { status: 500 });
  }
}
