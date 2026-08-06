"use client";

import { useQuery } from "@tanstack/react-query";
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
  songs: LatestSong[];
}

/** TJ 배지 코드를 신곡 목록에서 사용할 이름으로 변환한다. */
function badgeLabel(badge: string): string {
  return badge === "EXCLUSIVE" ? "60이상 반주기 전용곡" : badge;
}

/** API에서 이달의 신곡을 조회하고 React Query 캐시에 저장한다. */
async function fetchLatestSongs(signal: AbortSignal): Promise<LatestSongsResponse> {
  const response = await fetch("/api/latest-songs", { signal });
  const body = await response.json();
  if (!response.ok) throw new Error(body.message ?? "최신곡을 불러오지 못했습니다.");
  return body as LatestSongsResponse;
}

/** 모바일 카드와 데스크톱 표로 이달의 TJ 신곡을 보여준다. */
export function LatestSongs() {
  const latest = useQuery({
    queryKey: ["latest-tj-songs"],
    queryFn: ({ signal }) => fetchLatestSongs(signal),
  });

  if (latest.isPending) return <div role="status" className="loading-panel flex items-center justify-center gap-3 rounded-2xl bg-white p-6 text-[#4a154b] shadow-sm"><span className="loading-spinner" aria-hidden="true" /><span className="font-semibold">이달의 신곡을 불러오고 있어요</span></div>;
  if (latest.error) return <p className="rounded-xl bg-orange-50 p-4 text-orange-800">{latest.error instanceof Error ? latest.error.message : "최신곡을 불러오지 못했습니다."}</p>;

  const { month, songs } = latest.data;
  return <section className="result-enter grid gap-4 text-left">
    <header className="flex items-end justify-between gap-4">
      <div><p className="text-sm font-semibold text-[#4a154b]">{month}</p><h2 className="mt-1 text-[clamp(1.5rem,7vw,2.25rem)] font-bold">이달의 최신곡</h2></div>
      <span className="shrink-0 text-sm text-stone-500">총 {songs.length}곡</span>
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
    </>}
  </section>;
}
