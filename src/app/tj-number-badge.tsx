"use client";

/* eslint-disable @next/next/no-img-element -- i.ytimg.com 썸네일은 최적화 프록시 없이 원본 이미지를 그대로 보여준다. */
import { type MouseEvent, useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { copyToClipboard } from "@/lib/clipboard";
import { tjYoutubeJsonUrl } from "@/lib/setlist-copy";
import { buildYoutubeFallbackUrl, buildYoutubeThumbnailUrl, type TjYoutubeResult } from "@/lib/tj-youtube";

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
 * 모달 안의 'TJ 유튜브'는 앱을 떠나지 않고 같은 모달에 썸네일+제목 프리뷰 카드를 띄우고,
 * 카드를 누르면 새 탭의 YouTube watch?v= 페이지로 연다.
 */
export function TjNumberBadge({ song, open: controlledOpen, onOpenChange }: {
  song: TjNumberSong;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
}) {
  const [internalOpen, setInternalOpen] = useState(false);
  const open = controlledOpen ?? internalOpen;
  const setOpen = useCallback((next: boolean) => {
    if (controlledOpen === undefined) setInternalOpen(next);
    else onOpenChange?.(next);
  }, [controlledOpen, onOpenChange]);
  const [player, setPlayer] = useState<PlayerState | null>(null);
  const [copied, setCopied] = useState(false);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const abortRef = useRef<AbortController | null>(null);
  const playerHistoryRef = useRef(false);

  useEffect(() => () => {
    if (timerRef.current) clearTimeout(timerRef.current);
    abortRef.current?.abort();
  }, []);

  /** 유튜브 프리뷰 패널만 닫는다. 패널이 push한 히스토리 항목이 있으면 함께 되돌린다. */
  const closePlayer = useCallback(() => {
    abortRef.current?.abort();
    setPlayer(null);
    if (playerHistoryRef.current) {
      playerHistoryRef.current = false;
      window.history.back();
    }
  }, []);

  /** 모달 전체를 닫는다. 프리뷰 패널이 열려 있었으면 히스토리 항목도 정리한다. */
  const closeModal = useCallback(() => {
    abortRef.current?.abort();
    const hadPlayerEntry = playerHistoryRef.current;
    playerHistoryRef.current = false;
    setPlayer(null);
    setOpen(false);
    if (hadPlayerEntry) window.history.back();
  }, [setOpen]);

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

  /** 브라우저 뒤로가기(popstate)는 앱을 닫지 않고 프리뷰 패널만 닫는다. */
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

  function handlePillClick(event: MouseEvent<HTMLButtonElement>) {
    // 카드 전체 클릭과 겹쳐도 모달을 한 번만 열도록 여기서 전파를 멈춘다.
    event.stopPropagation();
    setOpen(true);
  }

  /** 앱을 떠나지 않고 같은 모달 안에서 TJ 공식 유튜브 영상을 찾아 썸네일 프리뷰 카드를 띄운다. */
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
      const videoId = typeof body.videoId === "string" ? body.videoId : null;
      const thumbnailUrl = typeof body.thumbnailUrl === "string"
        ? body.thumbnailUrl
        : videoId ? buildYoutubeThumbnailUrl(videoId) : null;
      setPlayer({
        status: "ready",
        result: {
          videoId,
          watchUrl: typeof body.watchUrl === "string" ? body.watchUrl : body.fallbackUrl,
          thumbnailUrl,
          videoTitle: typeof body.videoTitle === "string" ? body.videoTitle : null,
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

  const searchLink = (url: string, label = "YouTube에서 검색") => <a href={url} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-10 items-center justify-center gap-1 rounded-full border border-white/40 bg-white/10 px-4 text-xs font-bold text-white transition hover:bg-white/20 active:scale-95">{label} <span aria-hidden="true">↗</span></a>;

  const previewTitle = player?.status === "ready"
    ? (player.result.videoTitle ?? `${song.title} · ${song.artist}`)
    : null;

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
            <p className="min-w-0 flex-1 truncate text-xs font-bold text-[#d9bdde]">YouTube 미리보기</p>
            <button type="button" aria-label="모달 닫기" onClick={closeModal} className="flex size-9 shrink-0 items-center justify-center rounded-full text-white/70 transition hover:bg-white/10 hover:text-white">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" className="size-5" aria-hidden="true"><path d="m7 7 10 10M17 7 7 17" /></svg>
            </button>
          </div>

          {player.status === "loading" && <div role="status" aria-busy="true" aria-live="polite" className="grid gap-2">
            <div className="skeleton-shimmer on-dark aspect-video w-full rounded-2xl" aria-hidden="true" />
            <div className="skeleton-shimmer on-dark mx-auto mt-1 h-3.5 w-4/5 rounded-full" aria-hidden="true" />
            <div className="skeleton-shimmer on-dark mx-auto h-2.5 w-2/5 rounded-full" aria-hidden="true" />
            <span className="sr-only">유튜브 영상을 찾는 중…</span>
          </div>}

          {player.status === "ready" && player.result.videoId && <a
            href={player.result.watchUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="group block overflow-hidden rounded-2xl bg-black/45 text-left shadow-lg ring-1 ring-white/10 transition hover:ring-white/30 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white active:scale-[0.99]"
          >
            <div className="relative aspect-video w-full overflow-hidden bg-black/65">
              {player.result.thumbnailUrl && <img
                src={player.result.thumbnailUrl}
                alt=""
                className="absolute inset-0 size-full object-cover transition duration-300 group-hover:scale-[1.04]"
              />}
              <span className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/5 to-black/15" aria-hidden="true" />
              <span className="absolute left-2 top-2 inline-flex items-center rounded-md bg-black/70 px-1.5 py-0.5 text-[10px] font-bold tracking-wide text-white" aria-hidden="true">YouTube</span>
              <span className="absolute inset-0 flex items-center justify-center" aria-hidden="true">
                <span className="flex size-[clamp(2.75rem,13vw,3.5rem)] items-center justify-center rounded-full bg-[#ff0000] text-white shadow-[0_6px_20px_rgba(0,0,0,0.45)] ring-4 ring-white/25 transition group-hover:scale-105 group-active:scale-95">
                  <svg viewBox="0 0 24 24" fill="currentColor" className="ml-0.5 size-[55%]"><path d="M8 5v14l11-7z" /></svg>
                </span>
              </span>
            </div>
            <div className="grid gap-1 px-3 pb-3 pt-2.5">
              <p className="line-clamp-2 break-words text-[clamp(0.82rem,3.4vw,0.95rem)] font-bold leading-snug text-white [overflow-wrap:anywhere]">{previewTitle}</p>
              <p className="flex items-center gap-1 text-[11px] font-semibold text-[#d9bdde] transition group-hover:text-white">새 탭에서 YouTube로 열기 <span aria-hidden="true">↗</span></p>
            </div>
          </a>}

          {player.status === "ready" && !player.result.videoId && <div className="grid justify-items-center gap-2 rounded-2xl bg-black/35 px-4 py-6 text-xs leading-relaxed text-white/85">
            <span className="flex size-11 items-center justify-center rounded-full bg-white/10 text-[clamp(1.25rem,5vw,1.6rem)] leading-none" aria-hidden="true">♪</span>
            <p className="text-sm font-bold">TJ 공식 유튜브 영상을 찾지 못했어요.</p>
            <p className="text-white/70">일본곡 등 ziller 채널에 없는 곡이에요.</p>
            <div className="mt-1">{searchLink(player.result.fallbackUrl)}</div>
            <p className="mt-1 max-w-full break-words text-xs text-[#d9bdde] [overflow-wrap:anywhere]">{song.title} · {song.artist}</p>
          </div>}

          {player.status === "error" && <div role="alert" className="grid justify-items-center gap-2 rounded-2xl bg-black/35 px-4 py-6 text-xs leading-relaxed text-white/85">
            <p className="text-sm font-bold">유튜브 영상을 불러오지 못했어요.</p>
            <p className="max-w-full break-words text-white/70 [overflow-wrap:anywhere]">{player.message}</p>
            <div className="mt-1 flex flex-wrap items-center justify-center gap-2">
              <button type="button" onClick={() => void openPlayer()} className="inline-flex min-h-10 items-center justify-center rounded-full bg-white px-4 text-xs font-bold text-[#4a154b] transition active:scale-95">다시 시도</button>
              {searchLink(player.fallbackUrl)}
            </div>
          </div>}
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
