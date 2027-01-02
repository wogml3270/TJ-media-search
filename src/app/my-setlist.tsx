"use client";

import { closestCenter, DndContext, KeyboardSensor, MouseSensor, TouchSensor, type DragEndEvent, useSensor, useSensors } from "@dnd-kit/core";
import { SortableContext, sortableKeyboardCoordinates, useSortable, verticalListSortingStrategy } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { type MouseEvent, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { EMPTY_SETLIST_LINKS } from "@/lib/app-view";
import { copyToClipboard } from "@/lib/clipboard";
import type { SetlistSong } from "@/lib/setlist-storage";
import { formatSetlistCopyText } from "@/lib/setlist-copy";
import { clearSungToday, readSungToday, toggleSungToday } from "@/lib/sung-today";
import { useAuth } from "./auth-provider";
import { useSetlist } from "./setlist-provider";
import { ListHeaderSkeleton, SongResultsSkeleton } from "./song-skeletons";
import { TjNumberBadge } from "./tj-number-badge";
import { useSongCardModal } from "./use-song-card";
import { ViewModeToggle } from "./view-mode-toggle";
import { useViewMode } from "./view-mode-provider";

/** 한 곡을 마우스·터치·키보드로 이동할 수 있는 셋리스트 행으로 렌더링한다. */
function SortableSetlistItem({ song, sung, onRemove, onToggleSung }: {
  song: SetlistSong;
  sung: boolean;
  onRemove: (tjNumber: string) => void;
  onToggleSung: (tjNumber: string) => void;
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: song.tj_number });
  const { open, setOpen, cardProps } = useSongCardModal();
  return <li {...cardProps} ref={setNodeRef} style={{ transform: CSS.Transform.toString(transform), transition }} className={`result-card flex min-w-0 cursor-pointer items-center gap-[clamp(0.35rem,1.8vw,0.75rem)] rounded-2xl bg-white p-[clamp(0.6rem,2.6vw,1rem)] shadow-sm transition-opacity focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#4a154b] ${sung ? "opacity-55" : ""} ${isDragging ? "relative z-20 scale-[1.02] opacity-80 shadow-xl" : ""}`}>
    <button type="button" {...attributes} {...listeners} onClick={(event) => event.stopPropagation()} aria-label={`${song.title} 순서 이동`} className="flex size-[clamp(2.25rem,9.5vw,2.75rem)] shrink-0 touch-none items-center justify-center rounded-xl text-stone-400 hover:bg-purple-50 hover:text-[#4a154b]">
      <svg viewBox="0 0 24 24" fill="currentColor" className="size-[clamp(1rem,4.2vw,1.25rem)]" aria-hidden="true"><circle cx="8" cy="7" r="1.5" /><circle cx="16" cy="7" r="1.5" /><circle cx="8" cy="12" r="1.5" /><circle cx="16" cy="12" r="1.5" /><circle cx="8" cy="17" r="1.5" /><circle cx="16" cy="17" r="1.5" /></svg>
    </button>
    <div className="min-w-0 flex-1">
      <div className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1">
        <h3 className={`min-w-0 break-words text-[clamp(0.88rem,3.6vw,1rem)] font-bold [overflow-wrap:anywhere] ${sung ? "line-through decoration-2" : ""}`}>{song.title}</h3>
        <TjNumberBadge song={song} open={open} onOpenChange={setOpen} />
      </div>
      <p className="mt-1 truncate text-[clamp(0.72rem,3vw,0.875rem)] text-stone-500">{song.artist}</p>
    </div>
    <button type="button" aria-pressed={sung} aria-label={`${song.title} 오늘 부른 곡 체크`} onClick={(event) => { event.stopPropagation(); onToggleSung(song.tj_number); }} className={`flex size-[clamp(2.25rem,9.5vw,2.75rem)] shrink-0 items-center justify-center rounded-full border-2 transition active:scale-95 ${sung ? "border-[#007a5a] bg-[#007a5a] text-white" : "border-stone-200 bg-white text-stone-300 hover:border-[#007a5a]/50 hover:text-[#007a5a]"}`}>
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" className="size-[clamp(1rem,4.2vw,1.25rem)]" aria-hidden="true"><path d="m5 12 5 5 9-10" /></svg>
    </button>
    <button type="button" onClick={(event) => { event.stopPropagation(); onRemove(song.tj_number); }} aria-label={`${song.title} 제거`} className="flex size-[clamp(2.25rem,9.5vw,2.75rem)] shrink-0 items-center justify-center rounded-full text-stone-400 hover:bg-red-50 hover:text-red-600">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="size-[clamp(1rem,4.2vw,1.25rem)]" aria-hidden="true"><path d="M4 7h16" /><path d="M9 7V4h6v3" /><path d="m6 7 1 13h10l1-13" /><path d="M10 11v5M14 11v5" /></svg>
    </button>
  </li>;
}

/** 그리드 보기에서 쓰는 컴팩트 셋리스트 카드다. 체크·제거는 그대로 가능하고 순서 이동은 리스트 보기에서 한다. */
function SetlistGridItem({ song, sung, onRemove, onToggleSung }: {
  song: SetlistSong;
  sung: boolean;
  onRemove: (tjNumber: string) => void;
  onToggleSung: (tjNumber: string) => void;
}) {
  const { open, setOpen, cardProps } = useSongCardModal();
  return <li {...cardProps} className={`result-card flex min-w-0 cursor-pointer flex-col gap-[clamp(0.35rem,1.6vw,0.5rem)] rounded-2xl bg-white p-[clamp(0.55rem,2.5vw,0.85rem)] shadow-sm transition-opacity focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#4a154b] ${sung ? "opacity-55" : ""}`}>
    <div className="min-w-0">
      <h3 className={`min-w-0 break-words text-[clamp(0.8rem,3.3vw,0.95rem)] font-bold leading-snug [overflow-wrap:anywhere] ${sung ? "line-through decoration-2" : ""}`}>{song.title}</h3>
      <p className="mt-0.5 truncate text-[clamp(0.64rem,2.6vw,0.75rem)] text-stone-500">{song.artist}</p>
    </div>
    <div className="mt-auto grid min-w-0 gap-[clamp(0.3rem,1.4vw,0.45rem)] pt-0.5">
      <div className="min-w-0"><TjNumberBadge song={song} open={open} onOpenChange={setOpen} /></div>
      <div className="flex min-w-0 items-center justify-between gap-1">
        <button type="button" aria-pressed={sung} aria-label={`${song.title} 오늘 부른 곡 체크`} onClick={(event) => { event.stopPropagation(); onToggleSung(song.tj_number); }} className={`flex size-[clamp(2.1rem,8.8vw,2.375rem)] shrink-0 items-center justify-center rounded-full border-2 transition active:scale-95 ${sung ? "border-[#007a5a] bg-[#007a5a] text-white" : "border-stone-200 bg-white text-stone-300 hover:border-[#007a5a]/50 hover:text-[#007a5a]"}`}>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" className="size-[clamp(0.9rem,3.8vw,1rem)]" aria-hidden="true"><path d="m5 12 5 5 9-10" /></svg>
        </button>
        <button type="button" onClick={(event) => { event.stopPropagation(); onRemove(song.tj_number); }} aria-label={`${song.title} 제거`} className="flex size-[clamp(2.1rem,8.8vw,2.375rem)] shrink-0 items-center justify-center rounded-full text-stone-400 hover:bg-red-50 hover:text-red-600">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="size-[clamp(0.9rem,3.8vw,1rem)]" aria-hidden="true"><path d="M4 7h16" /><path d="M9 7V4h6v3" /><path d="m6 7 1 13h10l1-13" /><path d="M10 11v5M14 11v5" /></svg>
        </button>
      </div>
    </div>
  </li>;
}

/** 비로그인 로컬 저장과 로그인 계정 저장을 동일한 셋리스트 화면으로 보여준다. */
export function MySetlist({ onNavigateView }: { onNavigateView?: (view: "search" | "latest" | "setlist") => void }) {
  const { user } = useAuth();
  const { songs, loading, removeSong, moveSong, clearSongs } = useSetlist();
  const { viewMode } = useViewMode();
  const [clearConfirmationOpen, setClearConfirmationOpen] = useState(false);
  const [clearing, setClearing] = useState(false);
  const [clearError, setClearError] = useState<string | null>(null);
  const [sortingError, setSortingError] = useState<string | null>(null);
  const [sungToday, setSungToday] = useState<Set<string>>(new Set());
  const [listCopied, setListCopied] = useState(false);
  const copyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const sensors = useSensors(
    useSensor(MouseSensor, { activationConstraint: { distance: 6 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 350, tolerance: 8 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  /** 오늘 부른 곡 체크(localStorage)를 hydration 이후 복원하고 타이머를 정리한다. */
  useEffect(() => {
    let active = true;
    queueMicrotask(() => { if (active) setSungToday(readSungToday(window.localStorage)); });
    return () => {
      active = false;
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
    };
  }, []);

  /** 체크 토글은 DB 스키마를 건드리지 않고 오늘 날짜와 함께 localStorage에만 저장한다. */
  function handleToggleSung(tjNumber: string) {
    setSungToday(toggleSungToday(window.localStorage, tjNumber));
  }
  function handleClearSung() {
    setSungToday(clearSungToday(window.localStorage));
  }

  /** 빈 셋리스트 안내의 이동 링크를 SPA 탭 전환으로 처리한다. 수정키 클릭·새 탭은 기본 동작을 둔다. */
  function handleEmptyLinkClick(event: MouseEvent<HTMLAnchorElement>, view: "search" | "latest") {
    if (!onNavigateView) return;
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    onNavigateView(view);
  }

  /** 셋리스트를 카톡에 붙여넣을 수 있는 번호 목록으로 복사한다. */
  async function handleCopyList() {
    const ok = await copyToClipboard(formatSetlistCopyText(songs, sungToday));
    if (!ok) return;
    setListCopied(true);
    if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
    copyTimerRef.current = setTimeout(() => setListCopied(false), 1800);
  }

  /** 드래그 종료 위치가 달라졌을 때만 저장 순서를 갱신한다. */
  function handleDragEnd(event: DragEndEvent) {
    if (!event.over || event.active.id === event.over.id) return;
    setSortingError(null);
    void moveSong(String(event.active.id), String(event.over.id)).catch(() => setSortingError("순서를 저장하지 못했습니다. 다시 시도해 주세요."));
  }

  /** 사용자가 한 번 더 확인한 경우에만 모든 셋리스트 곡을 삭제한다. */
  async function confirmClearSongs() {
    setClearing(true);
    setClearError(null);
    try {
      await clearSongs();
      setSungToday(clearSungToday(window.localStorage));
      setClearConfirmationOpen(false);
    } catch {
      setClearError("셋리스트를 비우지 못했습니다. 잠시 후 다시 시도해 주세요.");
    } finally {
      setClearing(false);
    }
  }

  if (loading) return <section className="grid min-w-0 gap-[clamp(0.75rem,3vw,1rem)] text-left">
    <header className="grid min-w-0 gap-2">
      <ListHeaderSkeleton />
    </header>
    <SongResultsSkeleton viewMode={viewMode} kind="setlist" label="셋리스트를 불러오고 있어요" />
  </section>;

  const sungCount = songs.reduce((count, song) => count + (sungToday.has(song.tj_number) ? 1 : 0), 0);

  return <section className="result-enter grid min-w-0 gap-[clamp(0.75rem,3vw,1rem)] text-left">
    <header className="grid min-w-0 gap-2">
      <div className="min-w-0">
        <p className="text-[clamp(0.7rem,2.8vw,0.85rem)] font-semibold text-[#4a154b]">{user ? "내 계정에 저장됨" : "이 브라우저에 저장됨"}</p>
        <h2 className="mt-0.5 flex min-w-0 flex-wrap items-center gap-x-2 gap-y-0.5 text-[clamp(1.2rem,5.2vw,1.75rem)] font-bold leading-tight">
          <span className="whitespace-nowrap">내 셋리스트</span>
          {songs.length > 0 && <span className="inline-flex shrink-0 items-center whitespace-nowrap rounded-full border border-purple-100 bg-[#f9f0ff] px-[clamp(0.5rem,2.4vw,0.75rem)] py-0.5 text-[clamp(0.65rem,2.7vw,0.8rem)] font-bold text-[#4a154b] tabular-nums">총 {songs.length}곡</span>}
        </h2>
      </div>
      {songs.length > 0 && <div className="h-scroll -mx-1 gap-1.5 px-1 pb-0.5">
        <button type="button" onClick={() => void handleCopyList()} className={`inline-flex min-h-[clamp(2.1rem,8.6vw,2.5rem)] shrink-0 items-center whitespace-nowrap rounded-full px-[clamp(0.65rem,2.8vw,1rem)] text-[clamp(0.7rem,2.9vw,0.875rem)] font-bold shadow-sm transition active:scale-95 ${listCopied ? "bg-[#007a5a] text-white" : "border border-purple-200 bg-white text-[#4a154b] hover:bg-[#f9f0ff]"}`}>{listCopied ? "복사됨!" : "목록 전체 복사"}</button>
        <button type="button" onClick={() => { setClearError(null); setClearConfirmationOpen(true); }} className="inline-flex min-h-[clamp(2.1rem,8.6vw,2.5rem)] shrink-0 items-center whitespace-nowrap rounded-full border border-stone-200 bg-white px-[clamp(0.65rem,2.8vw,1rem)] text-[clamp(0.7rem,2.9vw,0.875rem)] font-semibold text-stone-500 shadow-sm transition hover:text-[#cc4117]">전체 비우기</button>
      </div>}
    </header>
    {!user && <p className="min-w-0 break-words rounded-xl bg-purple-50 p-[clamp(0.65rem,3vw,1rem)] text-[clamp(0.72rem,3vw,0.875rem)] leading-relaxed text-[#4a154b] [overflow-wrap:anywhere]">현재 기기에만 보관 중이에요. 로그인하면 지금 담은 곡을 계정으로 옮겨 다른 기기에서도 볼 수 있어요.</p>}
    {sortingError && <p role="alert" className="min-w-0 break-words rounded-xl bg-red-50 p-3 text-sm text-red-700">{sortingError}</p>}
    {songs.length > 0 && <div className="min-w-0">
      <div className="h-scroll -mx-1 justify-between gap-2 px-1 pb-0.5">
        <div className="flex shrink-0 items-center gap-2">
          <span className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border border-stone-200 bg-white px-[clamp(0.5rem,2.2vw,0.75rem)] py-1 text-[clamp(0.62rem,2.6vw,0.75rem)] font-bold text-stone-600 shadow-sm tabular-nums">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" className="size-3.5 shrink-0 text-[#007a5a]" aria-hidden="true"><path d="m5 12 5 5 9-10" /></svg>
            부른 곡 {sungCount}/{songs.length}
          </span>
          {sungCount > 0 && <button type="button" onClick={handleClearSung} className="min-h-9 shrink-0 whitespace-nowrap rounded-full px-2 text-[clamp(0.62rem,2.6vw,0.75rem)] font-semibold text-stone-500 underline-offset-4 hover:text-[#4a154b] hover:underline">체크 초기화</button>}
        </div>
        <ViewModeToggle className="ml-auto" />
      </div>
    </div>}
    {songs.length > 0 && viewMode === "grid" && songs.length > 1 && <p className="text-[clamp(0.65rem,2.6vw,0.75rem)] text-stone-500">순서 변경은 리스트 보기에서 할 수 있어요.</p>}
    {songs.length === 0 ? <div className="grid justify-items-center gap-2 rounded-2xl bg-white p-[clamp(1.1rem,5.5vw,2rem)] text-center shadow-sm">
      <span className="flex size-[clamp(2.25rem,9.5vw,3rem)] items-center justify-center rounded-full bg-[#f9f0ff] text-[clamp(1rem,4.4vw,1.25rem)] text-[#4a154b]" aria-hidden="true">♬</span>
      <p className="text-[clamp(0.88rem,3.6vw,1rem)] font-bold text-stone-700">아직 담은 곡이 없어요.</p>
      <p className="min-w-0 break-words text-[clamp(0.72rem,3vw,0.875rem)] leading-relaxed text-stone-500 [overflow-wrap:anywhere]">
        {EMPTY_SETLIST_LINKS.map((link, index) => <span key={link.view}>
          {index > 0 && (index === EMPTY_SETLIST_LINKS.length - 1 ? " 또는 " : ", ")}
          <a
            href={link.href}
            onClick={(event) => handleEmptyLinkClick(event, link.view as "search" | "latest")}
            className="font-bold text-[#4a154b] underline decoration-purple-300 decoration-2 underline-offset-2 transition hover:decoration-[#4a154b]"
          >{link.label}</a>
        </span>)}에서 찾아보세요.
      </p>
    </div> : viewMode === "grid" ? <ul className="grid min-w-0 grid-cols-2 gap-[clamp(0.4rem,2.2vw,0.75rem)] sm:grid-cols-3">
      {songs.map((song) => <SetlistGridItem key={song.tj_number} song={song} sung={sungToday.has(song.tj_number)} onRemove={(tjNumber) => void removeSong(tjNumber)} onToggleSung={handleToggleSung} />)}
    </ul> : <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
      <SortableContext items={songs.map((song) => song.tj_number)} strategy={verticalListSortingStrategy}>
        <ul className="grid min-w-0 gap-[clamp(0.4rem,2vw,0.75rem)]">{songs.map((song) => <SortableSetlistItem key={song.tj_number} song={song} sung={sungToday.has(song.tj_number)} onRemove={(tjNumber) => void removeSong(tjNumber)} onToggleSung={handleToggleSung} />)}</ul>
      </SortableContext>
    </DndContext>}
    {clearConfirmationOpen && createPortal(<div role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget && !clearing) setClearConfirmationOpen(false); }} onKeyDown={(event) => { if (event.key === "Escape" && !clearing) setClearConfirmationOpen(false); }} className="fixed inset-0 z-100 flex items-center justify-center bg-stone-950/40 p-4 backdrop-blur-[2px]">
      <div role="alertdialog" aria-modal="true" aria-labelledby="clear-setlist-title" aria-describedby="clear-setlist-description" className="result-enter w-full max-w-sm rounded-2xl bg-white p-5 text-center shadow-2xl sm:p-6">
        <span className="mx-auto flex size-12 items-center justify-center rounded-full bg-red-50 text-xl text-red-600" aria-hidden="true">!</span>
        <h3 id="clear-setlist-title" className="mt-4 text-lg font-bold text-stone-900 sm:text-xl">셋리스트를 전부 비울까요?</h3>
        <p id="clear-setlist-description" className="mt-2 text-sm leading-relaxed text-stone-500">담아둔 {songs.length}곡이 모두 삭제됩니다. 이 작업은 되돌릴 수 없어요.</p>
        {clearError && <p role="alert" className="mt-3 rounded-xl bg-red-50 p-3 text-sm text-red-700">{clearError}</p>}
        <div className="mt-6 grid grid-cols-2 gap-2">
          <button type="button" autoFocus disabled={clearing} onClick={() => setClearConfirmationOpen(false)} className="min-h-12 rounded-full border border-stone-300 bg-white font-bold text-stone-600 disabled:opacity-50">취소</button>
          <button type="button" disabled={clearing} onClick={() => void confirmClearSongs()} className="flex min-h-12 items-center justify-center gap-2 rounded-full bg-red-600 font-bold text-white disabled:opacity-60">{clearing && <span className="loading-spinner on-dark" aria-hidden="true" />}{clearing ? "삭제 중…" : "전체 삭제"}</button>
        </div>
      </div>
    </div>, document.body)}
  </section>;
}
