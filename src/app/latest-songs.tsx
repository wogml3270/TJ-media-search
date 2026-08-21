"use client";

import { useQuery } from "@tanstack/react-query";
import { useEffect, useMemo, useState } from "react";
import { SetlistButton } from "./setlist-button";

interface LatestSong {
  tj_number: string;
  title: string;
  artist: string;
  lyricist: string | null;
  composer: string | null;
  badges: string[];
  published_at: string;
}

interface LatestSongsResponse {
  month: string;
  monthLabel: string;
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
  songs: LatestSong[];
}

/** 한국 시간 기준 현재 연월을 YYYY-MM 형식으로 반환한다. */
function currentKoreaMonth(): string {
  const koreaNow = new Date(Date.now() + 9 * 60 * 60 * 1000);
  return `${koreaNow.getUTCFullYear()}-${String(koreaNow.getUTCMonth() + 1).padStart(2, "0")}`;
}

/** URL에 저장된 신곡 조회 월과 페이지를 안전한 초기 상태로 변환한다. */
function latestStateFromUrl(): { month: string; page: number } {
  const params = new URLSearchParams(window.location.search);
  const month = params.get("month") || currentKoreaMonth();
  const parsedPage = Number(params.get("page") || "1");
  return { month, page: Number.isInteger(parsedPage) && parsedPage > 0 ? parsedPage : 1 };
}

/** 페이지가 많을 때 현재 위치 주변과 처음·끝 페이지만 간결하게 노출한다. */
function paginationItems(currentPage: number, totalPages: number): Array<number | string> {
  if (totalPages <= 7) return Array.from({ length: totalPages }, (_, index) => index + 1);
  if (currentPage <= 4) return [1, 2, 3, 4, 5, "end-gap", totalPages];
  if (currentPage >= totalPages - 3) return [1, "start-gap", totalPages - 4, totalPages - 3, totalPages - 2, totalPages - 1, totalPages];
  return [1, "start-gap", currentPage - 1, currentPage, currentPage + 1, "end-gap", totalPages];
}

/** TJ 배지 코드를 신곡 목록에서 사용할 이름으로 변환한다. */
function badgeLabel(badge: string): string {
  return badge === "EXCLUSIVE" ? "60이상 반주기 전용곡" : badge;
}

/** API에서 선택된 월의 신곡 한 페이지를 조회하고 React Query 캐시에 저장한다. */
async function fetchLatestSongs(month: string, page: number, signal: AbortSignal): Promise<LatestSongsResponse> {
  const params = new URLSearchParams({ month, page: String(page) });
  const response = await fetch(`/api/latest-songs?${params}`, { signal });
  const body = await response.json();
  if (!response.ok) throw new Error(body.message ?? "최신곡을 불러오지 못했습니다.");
  return body as LatestSongsResponse;
}

/** 모바일 카드와 데스크톱 표로 이달의 TJ 신곡을 보여준다. */
export function LatestSongs() {
  const [selection, setSelection] = useState(() => ({ month: currentKoreaMonth(), page: 1 }));

  useEffect(() => {
    const restore = () => setSelection(latestStateFromUrl());
    restore();
    window.addEventListener("popstate", restore);
    return () => window.removeEventListener("popstate", restore);
  }, []);

  const [selectedYear, selectedMonth] = selection.month.split("-");
  const currentYear = Number(currentKoreaMonth().slice(0, 4));
  const yearOptions = useMemo(
    () => Array.from({ length: 10 }, (_, index) => currentYear - index),
    [currentYear],
  );

  const latest = useQuery({
    queryKey: ["latest-tj-songs", selection.month, selection.page],
    queryFn: ({ signal }) => fetchLatestSongs(selection.month, selection.page, signal),
    placeholderData: (previousData) => previousData,
  });

  /** 선택한 월과 페이지를 URL에 기록해 새 데이터를 조회한다. */
  function navigate(month: string, page: number) {
    const params = new URLSearchParams(window.location.search);
    params.set("view", "latest");
    params.set("month", month);
    params.set("page", String(page));
    window.history.pushState({}, "", `${window.location.pathname}?${params}`);
    setSelection({ month, page });
  }

  if (latest.isPending) return <div role="status" className="loading-panel flex items-center justify-center gap-3 rounded-2xl bg-white p-6 text-[#4a154b] shadow-sm"><span className="loading-spinner" aria-hidden="true" /><span className="font-semibold">이달의 신곡을 불러오고 있어요</span></div>;
  if (latest.error) return <p className="rounded-xl bg-orange-50 p-4 text-orange-800">{latest.error instanceof Error ? latest.error.message : "최신곡을 불러오지 못했습니다."}</p>;

  const { monthLabel, songs, total, totalPages, page } = latest.data;
  return <section className="result-enter grid gap-4 text-left">
    <header className="grid gap-3 sm:flex sm:items-end sm:justify-between">
      <div><p className="text-sm font-semibold text-[#4a154b]">{monthLabel}</p><h2 className="mt-1 text-[clamp(1.5rem,7vw,2.25rem)] font-bold">월별 최신곡</h2></div>
      <div className="flex items-end gap-2">
        <label className="grid gap-1 text-xs font-semibold text-stone-600">연도<select value={selectedYear} onChange={(event) => navigate(`${event.target.value}-${selectedMonth}`, 1)} className="min-h-11 rounded-xl border border-stone-300 bg-white px-3 text-base text-stone-900"><option value={selectedYear}>{selectedYear}</option>{yearOptions.filter((year) => String(year) !== selectedYear).map((year) => <option key={year} value={year}>{year}년</option>)}</select></label>
        <label className="grid gap-1 text-xs font-semibold text-stone-600">월<select value={selectedMonth} onChange={(event) => navigate(`${selectedYear}-${event.target.value}`, 1)} className="min-h-11 rounded-xl border border-stone-300 bg-white px-3 text-base text-stone-900">{Array.from({ length: 12 }, (_, index) => String(index + 1).padStart(2, "0")).map((month) => <option key={month} value={month}>{Number(month)}월</option>)}</select></label>
        <span className="mb-3 ml-auto shrink-0 text-sm text-stone-500">총 {total}곡</span>
      </div>
    </header>

    {songs.length === 0 ? <div className="rounded-2xl bg-white p-8 text-center shadow-sm"><p className="font-bold text-stone-700">아직 등록된 신곡이 없어요.</p><p className="mt-2 text-sm text-stone-500">최신곡 동기화가 실행되면 이곳에 자동으로 표시됩니다.</p></div> : <>
      <ul className="grid gap-3 md:hidden">
        {songs.map((song) => <li key={song.tj_number} className="result-card grid gap-3 rounded-2xl bg-white p-4 shadow-sm">
          <div className="flex items-start justify-between gap-3"><div className="min-w-0"><h3 className="break-words text-[clamp(1.05rem,4.8vw,1.3rem)] font-bold leading-snug">{song.title}</h3><p className="mt-1 text-stone-600">{song.artist}</p></div><div className="grid shrink-0 justify-items-end gap-2"><span className="rounded-full bg-[#4a154b] px-3 py-1 text-xs font-bold text-white">TJ {song.tj_number}</span><SetlistButton song={song} compact /></div></div>
          {song.badges.length > 0 && <div className="flex flex-wrap gap-1.5">{song.badges.map((badge) => <span key={badge} className="rounded-full bg-purple-100 px-2.5 py-1 text-xs font-bold text-[#4a154b]">{badgeLabel(badge)}</span>)}</div>}
          <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 border-t border-stone-200 pt-3 text-sm"><dt className="font-semibold">작사</dt><dd>{song.lyricist || "-"}</dd><dt className="font-semibold">작곡</dt><dd>{song.composer || "-"}</dd><dt className="font-semibold">등록일</dt><dd>{song.published_at}</dd></dl>
        </li>)}
      </ul>
      <div className="hidden overflow-x-auto rounded-2xl bg-white shadow-sm md:block"><table className="w-full min-w-[980px] text-sm"><thead className="bg-[#4a154b] text-white"><tr><th className="p-3">등록일</th><th className="p-3">TJ 번호</th><th className="p-3">곡 제목</th><th className="p-3">가수</th><th className="p-3">작사가</th><th className="p-3">작곡가</th><th className="p-3"><span className="sr-only">셋리스트</span></th></tr></thead><tbody>{songs.map((song) => <tr key={song.tj_number} className="result-row border-b border-stone-200 last:border-0"><td className="p-3 text-stone-500">{song.published_at}</td><td className="p-3 font-bold text-[#4a154b]">{song.tj_number}</td><td className="p-3 font-semibold">{song.title}{song.badges.map((badge) => <span key={badge} className="ml-1 inline-block rounded-full bg-purple-100 px-2 py-0.5 text-xs text-[#4a154b]">{badgeLabel(badge)}</span>)}</td><td className="p-3">{song.artist}</td><td className="p-3">{song.lyricist || "-"}</td><td className="p-3">{song.composer || "-"}</td><td className="p-3"><SetlistButton song={song} compact /></td></tr>)}</tbody></table></div>
      {totalPages > 1 && <nav aria-label="신곡 페이지" className="flex flex-wrap items-center justify-center gap-1 pt-2">
        <button type="button" disabled={page <= 1} onClick={() => navigate(selection.month, page - 1)} className="min-h-10 rounded-full border border-stone-300 bg-white px-4 font-semibold text-[#4a154b] disabled:cursor-not-allowed disabled:opacity-40">이전</button>
        {paginationItems(page, totalPages).map((item) => typeof item === "number"
          ? <button key={item} type="button" aria-current={item === page ? "page" : undefined} onClick={() => navigate(selection.month, item)} className={`min-h-10 min-w-10 rounded-full px-3 font-bold ${item === page ? "bg-[#4a154b] text-white" : "bg-white text-[#4a154b] hover:bg-purple-50"}`}>{item}</button>
          : <span key={item} aria-hidden="true" className="px-1 text-stone-400">…</span>)}
        <button type="button" disabled={page >= totalPages} onClick={() => navigate(selection.month, page + 1)} className="min-h-10 rounded-full border border-stone-300 bg-white px-4 font-semibold text-[#4a154b] disabled:cursor-not-allowed disabled:opacity-40">다음</button>
      </nav>}
    </>}
  </section>;
}
