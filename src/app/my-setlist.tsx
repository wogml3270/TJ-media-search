"use client";

import { useState } from "react";
import { useAuth } from "./auth-provider";
import { useSetlist } from "./setlist-provider";

/** 비로그인 로컬 저장과 로그인 계정 저장을 동일한 셋리스트 화면으로 보여준다. */
export function MySetlist() {
  const { user } = useAuth();
  const { songs, loading, removeSong, clearSongs } = useSetlist();
  const [clearConfirmationOpen, setClearConfirmationOpen] = useState(false);
  const [clearing, setClearing] = useState(false);
  const [clearError, setClearError] = useState<string | null>(null);

  /** 사용자가 한 번 더 확인한 경우에만 모든 셋리스트 곡을 삭제한다. */
  async function confirmClearSongs() {
    setClearing(true);
    setClearError(null);
    try {
      await clearSongs();
      setClearConfirmationOpen(false);
    } catch {
      setClearError("셋리스트를 비우지 못했습니다. 잠시 후 다시 시도해 주세요.");
    } finally {
      setClearing(false);
    }
  }

  if (loading) return <div role="status" className="loading-panel flex items-center justify-center gap-3 rounded-2xl bg-white p-6 text-[#4a154b] shadow-sm"><span className="loading-spinner" aria-hidden="true" /><span className="font-semibold">셋리스트를 불러오고 있어요</span></div>;

  return <section className="result-enter grid gap-4 text-left">
    <header className="flex items-end justify-between gap-4">
      <div><p className="text-sm font-semibold text-[#4a154b]">{user ? "내 계정에 저장됨" : "이 브라우저에 저장됨"}</p><h2 className="mt-1 text-[clamp(1.5rem,7vw,2.25rem)] font-bold">내 셋리스트</h2></div>
      {songs.length > 0 && <button type="button" onClick={() => { setClearError(null); setClearConfirmationOpen(true); }} className="min-h-10 shrink-0 rounded-full px-3 text-sm font-semibold text-stone-500 hover:bg-white">전체 비우기</button>}
    </header>
    {!user && <p className="rounded-xl bg-purple-50 p-4 text-sm leading-relaxed text-[#4a154b]">현재 기기에만 보관 중이에요. 로그인하면 지금 담은 곡을 계정으로 옮겨 다른 기기에서도 볼 수 있어요.</p>}
    {songs.length === 0 ? <div className="rounded-2xl bg-white p-8 text-center shadow-sm"><p className="font-bold text-stone-700">아직 담은 곡이 없어요.</p><p className="mt-2 text-sm text-stone-500">‘+’ 버튼으로 곡을 추가해보세요.</p></div> : <ol className="grid gap-3">
      {songs.map((song, index) => <li key={song.tj_number} className="result-card flex items-center gap-3 rounded-2xl bg-white p-4 shadow-sm">
        <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-purple-50 text-sm font-bold text-[#4a154b]">{index + 1}</span>
        <div className="min-w-0 flex-1"><h3 className="break-words font-bold">{song.title}</h3><p className="mt-0.5 truncate text-sm text-stone-500">{song.artist} · TJ {song.tj_number}</p></div>
        <button type="button" onClick={() => void removeSong(song.tj_number)} aria-label={`${song.title} 제거`} className="min-h-10 shrink-0 rounded-full px-3 text-sm font-semibold text-stone-500 hover:bg-stone-100">제거</button>
      </li>)}
    </ol>}
    {clearConfirmationOpen && <div role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget && !clearing) setClearConfirmationOpen(false); }} onKeyDown={(event) => { if (event.key === "Escape" && !clearing) setClearConfirmationOpen(false); }} className="fixed inset-0 z-60 flex items-center justify-center bg-stone-950/40 p-4 backdrop-blur-[2px]">
      <div role="alertdialog" aria-modal="true" aria-labelledby="clear-setlist-title" aria-describedby="clear-setlist-description" className="result-enter w-full max-w-sm rounded-2xl bg-white p-6 text-center shadow-2xl">
        <span className="mx-auto flex size-12 items-center justify-center rounded-full bg-red-50 text-xl text-red-600" aria-hidden="true">!</span>
        <h3 id="clear-setlist-title" className="mt-4 text-xl font-bold text-stone-900">셋리스트를 전부 비울까요?</h3>
        <p id="clear-setlist-description" className="mt-2 text-sm leading-relaxed text-stone-500">담아둔 {songs.length}곡이 모두 삭제됩니다. 이 작업은 되돌릴 수 없어요.</p>
        {clearError && <p role="alert" className="mt-3 rounded-xl bg-red-50 p-3 text-sm text-red-700">{clearError}</p>}
        <div className="mt-6 grid grid-cols-2 gap-2">
          <button type="button" autoFocus disabled={clearing} onClick={() => setClearConfirmationOpen(false)} className="min-h-12 rounded-full border border-stone-300 bg-white font-bold text-stone-600 disabled:opacity-50">취소</button>
          <button type="button" disabled={clearing} onClick={() => void confirmClearSongs()} className="flex min-h-12 items-center justify-center gap-2 rounded-full bg-red-600 font-bold text-white disabled:opacity-60">{clearing && <span className="loading-spinner on-dark" aria-hidden="true" />}{clearing ? "삭제 중…" : "전체 삭제"}</button>
        </div>
      </div>
    </div>}
  </section>;
}
