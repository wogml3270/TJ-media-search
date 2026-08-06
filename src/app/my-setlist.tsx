"use client";

import { useAuth } from "./auth-provider";
import { useSetlist } from "./setlist-provider";

/** 비로그인 로컬 저장과 로그인 계정 저장을 동일한 셋리스트 화면으로 보여준다. */
export function MySetlist() {
  const { user } = useAuth();
  const { songs, loading, removeSong, clearSongs } = useSetlist();

  if (loading) return <div role="status" className="loading-panel flex items-center justify-center gap-3 rounded-2xl bg-white p-6 text-[#4a154b] shadow-sm"><span className="loading-spinner" aria-hidden="true" /><span className="font-semibold">셋리스트를 불러오고 있어요</span></div>;

  return <section className="result-enter grid gap-4 text-left">
    <header className="flex items-end justify-between gap-4">
      <div><p className="text-sm font-semibold text-[#4a154b]">{user ? "내 계정에 저장됨" : "이 브라우저에 저장됨"}</p><h2 className="mt-1 text-[clamp(1.5rem,7vw,2.25rem)] font-bold">내 셋리스트</h2></div>
      {songs.length > 0 && <button type="button" onClick={() => void clearSongs()} className="min-h-10 shrink-0 rounded-full px-3 text-sm font-semibold text-stone-500 hover:bg-white">전체 비우기</button>}
    </header>
    {!user && <p className="rounded-xl bg-purple-50 p-4 text-sm leading-relaxed text-[#4a154b]">현재 기기에만 보관 중이에요. 로그인하면 지금 담은 곡을 계정으로 옮겨 다른 기기에서도 볼 수 있어요.</p>}
    {songs.length === 0 ? <div className="rounded-2xl bg-white p-8 text-center shadow-sm"><p className="font-bold text-stone-700">아직 담은 곡이 없어요.</p><p className="mt-2 text-sm text-stone-500">‘+’ 버튼으로 곡을 추가해보세요.</p></div> : <ol className="grid gap-3">
      {songs.map((song, index) => <li key={song.tj_number} className="result-card flex items-center gap-3 rounded-2xl bg-white p-4 shadow-sm">
        <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-purple-50 text-sm font-bold text-[#4a154b]">{index + 1}</span>
        <div className="min-w-0 flex-1"><h3 className="break-words font-bold">{song.title}</h3><p className="mt-0.5 truncate text-sm text-stone-500">{song.artist} · TJ {song.tj_number}</p></div>
        <button type="button" onClick={() => void removeSong(song.tj_number)} aria-label={`${song.title} 제거`} className="min-h-10 shrink-0 rounded-full px-3 text-sm font-semibold text-stone-500 hover:bg-stone-100">제거</button>
      </li>)}
    </ol>}
  </section>;
}
