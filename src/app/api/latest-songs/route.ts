import { NextResponse } from "next/server";
import { isValidDate } from "@/lib/format-song";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
const PAGE_SIZE = 10;

/** 한국 시간 기준 현재 월을 YYYY-MM 형식으로 만든다. */
function getKoreaMonth(now = new Date()): string {
  const koreaNow = new Date(now.getTime() + 9 * 60 * 60 * 1000);
  return `${koreaNow.getUTCFullYear()}-${String(koreaNow.getUTCMonth() + 1).padStart(2, "0")}`;
}

/** YYYY-MM 값을 해당 월의 시작일과 다음 달 시작일로 변환한다. */
function getMonthRange(month: string): { label: string; start: string; end: string } {
  if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(month)) throw new Error("조회할 월 형식이 올바르지 않습니다.");
  const [year, monthNumber] = month.split("-").map(Number);
  if (year < 2000 || year > 2100) throw new Error("조회할 연도가 올바르지 않습니다.");
  const monthIndex = monthNumber - 1;
  const toDate = (date: Date) => date.toISOString().slice(0, 10);
  return {
    label: `${year}년 ${monthNumber}월`,
    start: toDate(new Date(Date.UTC(year, monthIndex, 1))),
    end: toDate(new Date(Date.UTC(year, monthIndex + 1, 1))),
  };
}

/** Supabase에서 지정된 월의 TJ 신곡을 10곡씩 페이지 단위로 반환한다. */
export async function GET(request: Request) {
  try {
    const searchParams = new URL(request.url).searchParams;
    const selectedMonth = searchParams.get("month") || getKoreaMonth();
    const requestedPage = Number(searchParams.get("page") || "1");
    if (!Number.isInteger(requestedPage) || requestedPage < 1) throw new Error("페이지 번호가 올바르지 않습니다.");
    // nation은 선택 파라미터다. 없거나 잘못된 값이면 기존 호출과 동일하게 전체 국가를 조회한다.
    const requestedNation = searchParams.get("nation");
    const nation = requestedNation === "KOR" || requestedNation === "ENG" || requestedNation === "JPN" ? requestedNation : "ALL";
    // date(YYYY-MM-DD)는 선택 파라미터다. 주어지면 해당 등록일의 곡만 정확히 조회한다.
    const requestedDate = searchParams.get("date")?.trim() ?? "";
    if (requestedDate && !isValidDate(requestedDate)) throw new Error("조회할 날짜 형식이 올바르지 않습니다.");
    const date = requestedDate || null;

    const range = getMonthRange(selectedMonth);
    const from = (requestedPage - 1) * PAGE_SIZE;
    let query = createSupabaseServerClient()
      .from("songs")
      .select("tj_number,title,artist,lyricist,composer,badges,published_at", { count: "exact" })
      .gte("published_at", range.start)
      .lt("published_at", range.end);
    if (nation !== "ALL") query = query.eq("nation_type", nation);
    if (date) query = query.eq("published_at", date);
    const { data, error, count } = await query
      .order("published_at", { ascending: false })
      .order("tj_number", { ascending: false })
      .range(from, from + PAGE_SIZE - 1);

    if (error) throw new Error(error.message);
    const total = count ?? 0;
    return NextResponse.json({
      month: selectedMonth,
      monthLabel: range.label,
      date,
      page: requestedPage,
      pageSize: PAGE_SIZE,
      total,
      totalPages: Math.ceil(total / PAGE_SIZE),
      songs: data ?? [],
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "최신곡을 불러오지 못했습니다.";
    return NextResponse.json({ message }, { status: 500 });
  }
}
