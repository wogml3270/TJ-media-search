import { NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** 한국 시간 기준 이달의 시작일과 다음 달 시작일을 YYYY-MM-DD로 만든다. */
function getKoreaMonthRange(now = new Date()): { month: string; start: string; end: string } {
  const koreaNow = new Date(now.getTime() + 9 * 60 * 60 * 1000);
  const year = koreaNow.getUTCFullYear();
  const monthIndex = koreaNow.getUTCMonth();
  const toDate = (date: Date) => date.toISOString().slice(0, 10);
  return {
    month: `${year}년 ${monthIndex + 1}월`,
    start: toDate(new Date(Date.UTC(year, monthIndex, 1))),
    end: toDate(new Date(Date.UTC(year, monthIndex + 1, 1))),
  };
}

/** Supabase에서 이달에 등록된 TJ 신곡을 최신 등록일 순으로 반환한다. */
export async function GET() {
  try {
    const range = getKoreaMonthRange();
    const { data, error } = await createSupabaseServerClient()
      .from("songs")
      .select("tj_number,title,artist,lyricist,composer,badges,published_at")
      .gte("published_at", range.start)
      .lt("published_at", range.end)
      .order("published_at", { ascending: false })
      .order("tj_number", { ascending: false })
      .limit(200);

    if (error) throw new Error(error.message);
    return NextResponse.json({ month: range.month, songs: data ?? [] });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "최신곡을 불러오지 못했습니다.";
    return NextResponse.json({ message }, { status: 500 });
  }
}
