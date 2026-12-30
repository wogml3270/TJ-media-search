"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { copyToClipboard } from "@/lib/clipboard";
import { youtubeSearchUrl } from "@/lib/setlist-copy";

interface TjNumberSong {
  tj_number: string;
  title: string;
  artist: string;
}

/**
 * TJ 번호 pill. 탭하면 번호를 클립보드에 복사하면서
 * 어두운 노래방에서도 멀리서 보이는 큰 번호(리모컨 모드) 모달을 함께 연다.
 */
export function TjNumberBadge({ song }: { song: TjNumberSong }) {
  const [open, setOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => () => {
    if (timerRef.current) clearTimeout(timerRef.current);
  }, []);

  useEffect(() => {
    if (!open) return;
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [open]);

  /** 번호를 복사하고 짧게 '복사됨!' 피드백을 표시한다. */
  async function copyNumber() {
    const ok = await copyToClipboard(song.tj_number);
    if (!ok) return;
    setCopied(true);
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => setCopied(false), 1800);
  }

  function handlePillClick() {
    setOpen(true);
    void copyNumber();
  }

  return <>
    <button
      type="button"
      onClick={handlePillClick}
      aria-label={`TJ 번호 ${song.tj_number} 복사하고 크게 보기`}
      aria-haspopup="dialog"
      className="inline-flex min-h-9 shrink-0 items-center justify-center whitespace-nowrap rounded-full bg-[#4a154b] px-3 text-xs font-bold leading-none tracking-wide text-white tabular-nums shadow-sm transition active:scale-95"
    >TJ {song.tj_number}</button>
    {open && createPortal(<div role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setOpen(false); }} className="fixed inset-0 z-100 flex items-end justify-center bg-stone-950/60 p-4 pb-[max(1rem,env(safe-area-inset-bottom))] backdrop-blur-sm sm:items-center sm:pb-4">
      <div role="dialog" aria-modal="true" aria-labelledby={`tj-remote-title-${song.tj_number}`} className="result-enter relative w-full max-w-sm rounded-3xl bg-[#4a154b] p-6 pt-8 text-center text-white shadow-2xl">
        <button type="button" autoFocus aria-label="번호 크게 보기 닫기" onClick={() => setOpen(false)} className="absolute right-3 top-3 flex size-10 items-center justify-center rounded-full text-white/70 transition hover:bg-white/10 hover:text-white">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" className="size-5" aria-hidden="true"><path d="m7 7 10 10M17 7 7 17" /></svg>
        </button>
        <p id={`tj-remote-title-${song.tj_number}`} className="text-xs font-bold tracking-[0.2em] text-[#d9bdde]">TJ 번호</p>
        <button type="button" onClick={() => void copyNumber()} aria-label={`TJ 번호 ${song.tj_number} 복사`} className="mt-1 block w-full rounded-2xl px-2 py-1 text-[clamp(3.25rem,18vw,5rem)] font-bold leading-none tracking-[0.06em] text-white tabular-nums transition hover:bg-white/5 active:scale-[0.98]">
          {song.tj_number}
        </button>
        <div className="mt-3 grid min-w-0 justify-items-center gap-1">
          <p className="max-w-full break-words text-lg font-bold leading-snug [overflow-wrap:anywhere]">{song.title}</p>
          <p className="max-w-full break-words text-sm text-[#d9bdde] [overflow-wrap:anywhere]">{song.artist}</p>
        </div>
        <div className="mt-5 grid grid-cols-2 gap-2">
          <button type="button" onClick={() => void copyNumber()} className="flex min-h-12 items-center justify-center gap-1.5 rounded-full bg-white px-4 font-bold text-[#4a154b] shadow-sm transition active:scale-95">
            {copied ? "복사됨!" : "번호 복사"}
          </button>
          <a href={youtubeSearchUrl(song.title, song.artist)} target="_blank" rel="noopener noreferrer" className="flex min-h-12 items-center justify-center gap-1.5 rounded-full border border-white/40 bg-white/5 px-4 font-bold text-white transition hover:bg-white/10 active:scale-95">
            YouTube 듣기
          </a>
        </div>
        <p role="status" aria-live="polite" className={`mt-3 text-xs font-semibold text-[#d9bdde] transition-opacity ${copied ? "opacity-100" : "opacity-0"}`}>{copied ? "번호가 복사됐어요. 리모컨에 입력하세요!" : "\u00a0"}</p>
      </div>
    </div>, document.body)}
  </>;
}
