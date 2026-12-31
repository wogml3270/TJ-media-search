"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { copyToClipboard } from "@/lib/clipboard";
import { tjYoutubeJsonUrl } from "@/lib/setlist-copy";
import { buildYoutubeFallbackUrl, type TjYoutubeResult } from "@/lib/tj-youtube";

interface TjNumberSong {
  tj_number: string;
  title: string;
  artist: string;
}

type PlayerState =
  | { status: "loading" }
  | { status: "ready"; result: TjYoutubeResult }
  | { status: "error"; message: string; fallbackUrl: string };

/**
 * TJ 번호 pill. 탭하면 번호를 자동으로 복사하지 않고
 * 어두운 노래방에서도 멀리서 보이는 큰 번호(리모컨 모드) 모달을 연다.
 * 모달 안의 'TJ 유튜브'는 앱을 떠나지 않고 같은 모달의 인앱 플레이어(iframe)로 재생한다.
 */
export function TjNumberBadge({ song }: { song: TjNumberSong }) {
  const [open, setOpen] = useState(false);
  const [player, setPlayer] = useState<PlayerState | null>(null);
  const [copied, setCopied] = useState(false);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const abortRef = useRef<AbortController | null>(null);
  const playerHistoryRef = useRef(false);

  useEffect(() => () => {
    if (timerRef.current) clearTimeout(timerRef.current);
    abortRef.current?.abort();
  }, []);

  /** 인앱 플레이어만 닫는다. 플레이어가 push한 히스토리 항목이 있으면 함께 되돌린다. */
  const closePlayer = useCallback(() => {
    abortRef.current?.abort();
    setPlayer(null);
    if (playerHistoryRef.current) {
      playerHistoryRef.current = false;
      window.history.back();
    }
  }, []);

  /** 모달 전체를 닫는다. 인앱 플레이어가 열려 있었으면 히스토리 항목도 정리한다. */
  const closeModal = useCallback(() => {
    abortRef.current?.abort();
    const hadPlayerEntry = playerHistoryRef.current;
    playerHistoryRef.current = false;
    setPlayer(null);
    setOpen(false);
    if (hadPlayerEntry) window.history.back();
  }, []);

  useEffect(() => {
    if (!open) return;
    const handleKey = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      if (player) closePlayer();
      else closeModal();
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [open, player, closePlayer, closeModal]);

  /** 브라우저 뒤로가기(popstate)는 앱을 닫지 않고 인앱 플레이어만 닫는다. */
  useEffect(() => {
    if (!open) return;
    const handlePop = () => {
      if (!playerHistoryRef.current) return;
      playerHistoryRef.current = false;
      abortRef.current?.abort();
      setPlayer(null);
    };
    window.addEventListener("popstate", handlePop);
    return () => window.removeEventListener("popstate", handlePop);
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
  }

  /** 앱을 떠나지 않고 같은 모달 안에서 TJ 공식 유튜브 영상을 찾아 인앱 플레이어로 재생한다. */
  async function openPlayer() {
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;
    setPlayer({ status: "loading" });
    if (!playerHistoryRef.current) {
      window.history.pushState({ ...(window.history.state ?? {}), tjYoutubePlayer: true }, "", window.location.href);
      playerHistoryRef.current = true;
    }
    try {
      const response = await fetch(tjYoutubeJsonUrl(song.tj_number, song.title, song.artist), { signal: controller.signal });
      const body = await response.json() as Partial<TjYoutubeResult> & { error?: string };
      if (!response.ok || typeof body.fallbackUrl !== "string") {
        throw new Error(body.error ?? "유튜브 영상을 불러오지 못했어요.");
      }
      if (controller.signal.aborted) return;
      setPlayer({
        status: "ready",
        result: {
          videoId: typeof body.videoId === "string" ? body.videoId : null,
          watchUrl: typeof body.watchUrl === "string" ? body.watchUrl : body.fallbackUrl,
          embedUrl: typeof body.embedUrl === "string" ? body.embedUrl : null,
          fallbackUrl: body.fallbackUrl,
        },
      });
    } catch (error) {
      if (controller.signal.aborted) return;
      setPlayer({
        status: "error",
        message: error instanceof Error ? error.message : "유튜브 영상을 불러오지 못했어요.",
        fallbackUrl: buildYoutubeFallbackUrl(song.tj_number, song.title, song.artist),
      });
    }
  }

  const searchLink = (url: string, label = "YouTube에서 검색") => <a href={url} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-9 items-center justify-center rounded-full border border-white/40 bg-white/10 px-4 text-xs font-bold text-white transition hover:bg-white/20 active:scale-95">{label}</a>;

  return <>
    <button
      type="button"
      onClick={handlePillClick}
      aria-label={`TJ 번호 ${song.tj_number} 크게 보기`}
      aria-haspopup="dialog"
      className="inline-flex min-h-[clamp(1.8rem,7.8vw,2.25rem)] shrink-0 items-center justify-center whitespace-nowrap rounded-full bg-[#4a154b] px-[clamp(0.5rem,2.1vw,0.75rem)] text-[clamp(0.62rem,2.65vw,0.75rem)] font-bold leading-none tracking-wide text-white tabular-nums shadow-sm transition active:scale-95"
    >TJ {song.tj_number}</button>
    {open && createPortal(<div role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget && !player) closeModal(); }} className="fixed inset-0 z-100 flex items-end justify-center bg-stone-950/60 p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] backdrop-blur-sm sm:items-center sm:p-4">
      <div role="dialog" aria-modal="true" aria-labelledby={`tj-remote-title-${song.tj_number}`} className={`result-enter relative w-full ${player ? "max-w-md" : "max-w-sm"} rounded-3xl bg-[#4a154b] p-[clamp(0.95rem,4.5vw,1.5rem)] text-center text-white shadow-2xl`}>
        {player ? <>
          <h2 id={`tj-remote-title-${song.tj_number}`} className="sr-only">TJ {song.tj_number} 리모컨</h2>
          <div className="mb-2 flex items-center justify-between gap-2">
            <button type="button" autoFocus onClick={closePlayer} aria-label="번호 화면으로 돌아가기" className="inline-flex h-9 shrink-0 items-center gap-1 rounded-full px-2 text-xs font-bold text-white/85 transition hover:bg-white/10 hover:text-white">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" className="size-4" aria-hidden="true"><path d="m15 18-6-6 6-6" /></svg>
              TJ {song.tj_number}
            </button>
            <p className="min-w-0 flex-1 truncate text-xs font-bold text-[#d9bdde]">인앱 유튜브</p>
            <button type="button" aria-label="모달 닫기" onClick={closeModal} className="flex size-9 shrink-0 items-center justify-center rounded-full text-white/70 transition hover:bg-white/10 hover:text-white">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" className="size-5" aria-hidden="true"><path d="m7 7 10 10M17 7 7 17" /></svg>
            </button>
          </div>
          <div className="relative aspect-video w-full overflow-hidden rounded-2xl bg-black/65">
            {player.status === "loading" && <div role="status" aria-live="polite" className="absolute inset-0 flex flex-col items-center justify-center gap-2 px-4 text-xs font-semibold text-white/85">
              <span className="loading-spinner on-dark" aria-hidden="true" />
              유튜브 영상을 찾는 중…
            </div>}
            {player.status === "ready" && player.result.embedUrl && <iframe
              src={player.result.embedUrl}
              title={`${song.title} - ${song.artist} 유튜브 영상`}
              className="absolute inset-0 size-full border-0"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
              allowFullScreen
              referrerPolicy="strict-origin-when-cross-origin"
            />}
            {player.status === "ready" && !player.result.embedUrl && <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 p-3 text-xs leading-relaxed text-white/85">
              <span className="text-[clamp(1.25rem,5vw,1.75rem)] leading-none" aria-hidden="true">♪</span>
              <p className="font-bold">TJ 공식 유튜브 영상을 찾지 못했어요.</p>
              <p className="text-white/70">일본곡 등 ziller 채널에 없는 곡이에요.</p>
              {searchLink(player.result.fallbackUrl)}
            </div>}
            {player.status === "error" && <div role="alert" className="absolute inset-0 flex flex-col items-center justify-center gap-2 p-3 text-xs leading-relaxed text-white/85">
              <p className="font-bold">유튜브 영상을 불러오지 못했어요.</p>
              <p className="break-words text-white/70 [overflow-wrap:anywhere]">{player.message}</p>
              <div className="flex flex-wrap items-center justify-center gap-2">
                <button type="button" onClick={() => void openPlayer()} className="inline-flex min-h-9 items-center justify-center rounded-full bg-white px-4 text-xs font-bold text-[#4a154b] transition active:scale-95">다시 시도</button>
                {searchLink(player.fallbackUrl)}
              </div>
            </div>}
          </div>
          <div className="mt-2 flex min-w-0 items-end justify-between gap-2 text-left">
            <div className="min-w-0">
              <p className="truncate text-sm font-bold leading-snug">{song.title}</p>
              <p className="truncate text-xs text-[#d9bdde]">{song.artist}</p>
            </div>
            {player.status === "ready" && player.result.videoId && <a href={player.result.watchUrl} target="_blank" rel="noopener noreferrer" className="shrink-0 whitespace-nowrap text-[11px] font-semibold text-white/55 underline-offset-2 transition hover:text-white hover:underline">외부 앱에서 열기</a>}
          </div>
        </> : <>
          <button type="button" autoFocus aria-label="번호 크게 보기 닫기" onClick={closeModal} className="absolute right-2.5 top-2.5 flex size-10 items-center justify-center rounded-full text-white/70 transition hover:bg-white/10 hover:text-white">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" className="size-5" aria-hidden="true"><path d="m7 7 10 10M17 7 7 17" /></svg>
          </button>
          <p id={`tj-remote-title-${song.tj_number}`} className="text-xs font-bold tracking-[0.2em] text-[#d9bdde]">TJ 번호</p>
          <button type="button" onClick={() => void copyNumber()} aria-label={`TJ 번호 ${song.tj_number} 복사`} className="mt-1 block w-full rounded-2xl px-2 py-1 text-[clamp(3rem,17vw,5rem)] font-bold leading-none tracking-[0.06em] text-white tabular-nums transition hover:bg-white/5 active:scale-[0.98]">
            {song.tj_number}
          </button>
          <div className="mt-3 grid min-w-0 justify-items-center gap-1">
            <p className="max-w-full break-words text-[clamp(1rem,4.4vw,1.15rem)] font-bold leading-snug [overflow-wrap:anywhere]">{song.title}</p>
            <p className="max-w-full break-words text-[clamp(0.78rem,3.2vw,0.9rem)] text-[#d9bdde] [overflow-wrap:anywhere]">{song.artist}</p>
          </div>
          <div className="mt-5 grid grid-cols-2 gap-2">
            <button type="button" onClick={() => void copyNumber()} className="flex min-h-[clamp(2.5rem,11vw,3rem)] items-center justify-center gap-1.5 rounded-full bg-white px-4 text-[clamp(0.8rem,3.4vw,0.95rem)] font-bold text-[#4a154b] shadow-sm transition active:scale-95">
              {copied ? "복사됨!" : "번호 복사"}
            </button>
            <button type="button" onClick={() => void openPlayer()} className="flex min-h-[clamp(2.5rem,11vw,3rem)] items-center justify-center gap-1.5 rounded-full border border-white/40 bg-white/5 px-4 text-[clamp(0.8rem,3.4vw,0.95rem)] font-bold text-white transition hover:bg-white/10 active:scale-95">
              TJ 유튜브
            </button>
          </div>
          <p role="status" aria-live="polite" className={`mt-3 text-xs font-semibold text-[#d9bdde] transition-opacity ${copied ? "opacity-100" : "opacity-0"}`}>{copied ? "번호가 복사됐어요. 리모컨에 입력하세요!" : "\u00a0"}</p>
        </>}
      </div>
    </div>, document.body)}
  </>;
}
