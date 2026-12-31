"use client";

import { useInfiniteQuery } from "@tanstack/react-query";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  badgeLabel,
  currentKoreaMonth,
  dateFromUrlSearch,
  dedupeByTjNumber,
  formatCredit,
  formatMonthLabel,
  groupSongsByPublishedAt,
  isFutureMonth,
  isValidDate,
  latestSongsEndpoint,
  monthFromUrlSearch,
  NATION_FILTERS,
  nationFromUrlSearch,
  type NationFilter,
  nextLatestPageParam,
  progressPercent,
  shiftMonth,
} from "@/lib/format-song";
import { SetlistButton } from "./setlist-button";
import { SongCreditDetails } from "./song-credit-details";
import { TjNumberBadge } from "./tj-number-badge";
import { ViewModeToggle } from "./view-mode-toggle";
import { useViewMode } from "./view-mode-provider";

interface LatestSong {
  tj_number: string;
  title: string;
  artist: string;
  lyricist: string | null;
  composer: string | null;
  badges: string[];
  published_at: string | null;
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

/** API에서 선택된 월·국가·등록일의 신곡 한 페이지를 조회한다. */
async function fetchLatestSongs(month: string, page: number, nation: NationFilter, date: string | null, signal: AbortSignal): Promise<LatestSongsResponse> {
  const response = await fetch(latestSongsEndpoint(month, page, nation, date), { signal });
  const body = await response.json() as LatestSongsResponse & { message?: string };
  if (!response.ok) throw new Error(body.message ?? "최신곡을 불러오지 못했습니다.");
  return body as LatestSongsResponse;
}

/** Chevron 아이콘을 방향에 맞춰 그린다. */
function Chevron({ direction }: { direction: "left" | "right" }) {
  return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" className="size-5" aria-hidden="true">
    {direction === "left" ? <path d="m15 18-6-6 6-6" /> : <path d="m9 18 6-6-6-6" />}
  </svg>;
}

/** 날짜 그룹 헤더에 쓰는 달력 아이콘이다. */
function CalendarIcon() {
  return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="size-3.5 shrink-0" aria-hidden="true">
    <rect x="3" y="5" width="18" height="16" rx="2" /><path d="M16 3v4M8 3v4M3 10h18" />
  </svg>;
}

/** 모바일 친화적인 Slack 스타일 월 스텝퍼 pill 바다. */
function MonthNavigator({ month, currentMonth, onChange }: { month: string; currentMonth: string; onChange: (month: string) => void }) {
  const [yearText, monthText] = month.split("-");
  const selectedYear = Number(yearText);
  const currentYear = Number(currentMonth.slice(0, 4));
  const yearOptions = useMemo(() => {
    const years = Array.from({ length: 10 }, (_, index) => currentYear - index);
    if (!years.includes(selectedYear)) years.push(selectedYear);
    return years.sort((first, second) => second - first);
  }, [currentYear, selectedYear]);

  const previousMonth = shiftMonth(month, -1);
  const nextMonth = shiftMonth(month, 1);
  const canGoNext = !isFutureMonth(nextMonth);

  /** 연도 변경 시 미래 달이 되면 현재 월로 맞춘다. */
  function handleYearChange(year: number) {
    const candidate = `${year}-${monthText}`;
    onChange(candidate > currentMonth ? currentMonth : candidate);
  }

  /** 월 변경 시 미래 달이 되면 현재 월로 맞춘다. */
  function handleMonthChange(value: string) {
    const candidate = `${yearText}-${value}`;
    onChange(candidate > currentMonth ? currentMonth : candidate);
  }

  const selectClassName = "min-h-[clamp(1.9rem,8vw,2.5rem)] min-w-0 cursor-pointer appearance-none rounded-full bg-transparent py-1 pl-[clamp(0.55rem,2.4vw,0.875rem)] pr-[clamp(1.5rem,6.2vw,2rem)] text-[clamp(0.7rem,2.95vw,0.875rem)] font-bold tabular-nums text-stone-800 outline-none";
  const selectShellClassName = "relative inline-flex min-w-0 items-center rounded-full border border-stone-200 bg-white transition-colors focus-within:border-[#4a154b] focus-within:ring-2 focus-within:ring-purple-100";

  return <div className="flex w-full min-w-0 flex-nowrap items-center gap-1 rounded-full border border-white/70 bg-white/85 p-[clamp(0.2rem,1.1vw,0.375rem)] shadow-sm backdrop-blur">
    <button type="button" aria-label="이전 달" onClick={() => onChange(previousMonth)} className="flex size-[clamp(2rem,8.6vw,2.5rem)] shrink-0 items-center justify-center rounded-full text-[#4a154b] transition-colors hover:bg-[#f9f0ff] active:scale-95">
      <Chevron direction="left" />
    </button>
    <div className="flex min-w-0 flex-1 flex-nowrap items-center justify-center gap-[clamp(0.25rem,1.4vw,0.375rem)]">
      <label className={selectShellClassName}>
        <span className="sr-only">연도 선택</span>
        <select value={selectedYear} onChange={(event) => handleYearChange(Number(event.target.value))} className={selectClassName}>
          {yearOptions.map((year) => <option key={year} value={year}>{year}년</option>)}
        </select>
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" className="pointer-events-none absolute right-[clamp(0.4rem,1.8vw,0.625rem)] size-4 text-stone-400" aria-hidden="true"><path d="m6 9 6 6 6-6" /></svg>
      </label>
      <label className={selectShellClassName}>
        <span className="sr-only">월 선택</span>
        <select value={monthText} onChange={(event) => handleMonthChange(event.target.value)} className={selectClassName}>
          {Array.from({ length: 12 }, (_, index) => String(index + 1).padStart(2, "0")).map((value) => {
            const candidate = `${yearText}-${value}`;
            return <option key={value} value={value} disabled={candidate > currentMonth}>{Number(value)}월</option>;
          })}
        </select>
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" className="pointer-events-none absolute right-[clamp(0.4rem,1.8vw,0.625rem)] size-4 text-stone-400" aria-hidden="true"><path d="m6 9 6 6 6-6" /></svg>
      </label>
    </div>
    <button type="button" aria-label="다음 달" disabled={!canGoNext} onClick={() => onChange(nextMonth)} className="flex size-[clamp(2rem,8.6vw,2.5rem)] shrink-0 items-center justify-center rounded-full text-[#4a154b] transition-colors hover:bg-[#f9f0ff] active:scale-95 disabled:cursor-not-allowed disabled:opacity-30 disabled:hover:bg-transparent">
      <Chevron direction="right" />
    </button>
  </div>;
}

/** 로딩 중 진행률 트랙과 현재 불러온 곡 수를 보여준다. */
function LatestProgress({ loaded, total }: { loaded: number; total: number }) {
  const percent = progressPercent(loaded, total);
  return <div role="status" aria-live="polite" className="grid min-w-0 gap-2 rounded-2xl border border-purple-100/80 bg-white/90 p-[clamp(0.65rem,3vw,1rem)] shadow-sm">
    <div className="flex min-w-0 flex-wrap items-center justify-between gap-x-3 gap-y-1 text-sm">
      <span className="flex min-w-0 items-center gap-2 font-semibold text-[#4a154b]"><span className="loading-spinner" aria-hidden="true" />신곡을 불러오는 중…</span>
      <span className="shrink-0 font-bold tabular-nums text-stone-600">{total > 0 ? `${loaded} / ${total}곡` : "잠시만요"}</span>
    </div>
    <div role="progressbar" aria-label="신곡 불러오기 진행률" aria-valuemin={0} aria-valuemax={total > 0 ? total : 1} aria-valuenow={total > 0 ? loaded : undefined} className="h-1.5 w-full min-w-0 overflow-hidden rounded-full bg-purple-100">
      <div className={`h-full rounded-full bg-[#4a154b] transition-[width] duration-500 ${total > 0 ? "" : "progress-indeterminate"}`} style={{ width: total > 0 ? `${percent}%` : "100%" }} />
    </div>
  </div>;
}

/** 첫 페이지를 기다리는 동안 모바일 카드와 데스크톱 행 모양의 스켈레톤을 보여준다. */
function LatestSkeleton() {
  return <div aria-hidden="true" className="grid min-w-0 gap-3">
    <div className="grid gap-2.5 md:hidden">
      {Array.from({ length: 4 }, (_, index) => <div key={index} className="grid min-w-0 gap-2.5 rounded-2xl bg-white p-4 shadow-sm">
        <div className="flex items-start justify-between gap-3">
          <div className="grid min-w-0 flex-1 gap-2">
            <div className="skeleton-shimmer h-5 w-4/5 rounded-full" />
            <div className="skeleton-shimmer h-3.5 w-1/3 rounded-full" />
          </div>
          <div className="skeleton-shimmer h-6 w-20 shrink-0 rounded-full" />
        </div>
        <div className="grid gap-2 border-t border-stone-200 pt-2.5">
          <div className="skeleton-shimmer h-3.5 w-full rounded-full" />
          <div className="skeleton-shimmer h-3.5 w-2/3 rounded-full" />
        </div>
      </div>)}
    </div>
    <div className="hidden min-w-0 overflow-hidden rounded-2xl bg-white shadow-sm md:grid">
      <div className="skeleton-shimmer h-11 w-full" />
      {Array.from({ length: 6 }, (_, index) => <div key={index} className="grid h-12 min-w-0 grid-cols-[6rem_minmax(0,1fr)_minmax(0,1fr)_minmax(0,1fr)_3rem] items-center gap-4 border-b border-stone-100 px-3 last:border-0">
        <div className="skeleton-shimmer h-3.5 w-16 rounded-full" />
        <div className="skeleton-shimmer h-3.5 w-3/4 rounded-full" />
        <div className="skeleton-shimmer h-3.5 w-2/3 rounded-full" />
        <div className="skeleton-shimmer h-3.5 w-1/2 rounded-full" />
        <div className="skeleton-shimmer size-9 rounded-full" />
      </div>)}
    </div>
  </div>;
}

/** 모바일 곡 카드다. 제목·가수·TJ 번호(탭하면 크게 보기)·담기를 전면에 두고 크레딧은 접어 둔다. */
function LatestSongCard({ song }: { song: LatestSong }) {
  return <li className="result-card card-enter grid min-w-0 gap-[clamp(0.45rem,2vw,0.65rem)] rounded-2xl bg-white p-[clamp(0.65rem,3vw,1rem)] shadow-sm">
    <div className="flex min-w-0 items-start justify-between gap-2">
      <h4 className="min-w-0 flex-1 break-words text-[clamp(0.9rem,3.8vw,1.05rem)] font-bold leading-snug [overflow-wrap:anywhere]">{song.title}</h4>
      <TjNumberBadge song={song} />
    </div>
    <div className="flex min-w-0 items-center justify-between gap-2">
      <p className="min-w-0 flex-1 break-words text-[clamp(0.72rem,3vw,0.875rem)] text-stone-600 [overflow-wrap:anywhere]">{song.artist}</p>
      <SetlistButton song={song} compact />
    </div>
    {song.badges.length > 0 && <div className="flex min-w-0 flex-wrap gap-1.5">{song.badges.map((badge) => <span key={badge} className="rounded-full bg-purple-100 px-2.5 py-1 text-xs font-bold text-[#4a154b]">{badgeLabel(badge)}</span>)}</div>}
    <SongCreditDetails lyricist={song.lyricist} composer={song.composer} />
  </li>;
}

/** 그리드 보기에서 쓰는 2열 컴팩트 신곡 카드다. */
function LatestSongGridCard({ song }: { song: LatestSong }) {
  return <li className="result-card card-enter flex min-w-0 flex-col gap-[clamp(0.35rem,1.6vw,0.5rem)] rounded-2xl bg-white p-[clamp(0.55rem,2.5vw,0.85rem)] shadow-sm">
    <h4 className="min-w-0 break-words text-[clamp(0.8rem,3.3vw,0.95rem)] font-bold leading-snug [overflow-wrap:anywhere]">{song.title}</h4>
    <p className="min-w-0 break-words text-[clamp(0.64rem,2.6vw,0.75rem)] text-stone-600 [overflow-wrap:anywhere]">{song.artist}</p>
    {song.badges.length > 0 && <div className="flex min-w-0 flex-wrap gap-1">{song.badges.map((badge) => <span key={badge} className="max-w-full rounded-full bg-purple-100 px-2 py-0.5 text-[10px] font-bold leading-tight text-[#4a154b] [overflow-wrap:anywhere]">{badgeLabel(badge)}</span>)}</div>}
    <div className="mt-auto flex min-w-0 items-center justify-between gap-1 pt-0.5">
      <TjNumberBadge song={song} />
      <SetlistButton song={song} compact />
    </div>
    <SongCreditDetails lyricist={song.lyricist} composer={song.composer} />
  </li>;
}

/** 날짜 헤더를 탭하면 그날 등록된 곡만 남기고, 다시 탭하면 전체 월로 되돌린다. */
function DateFilterButton({ date, active, onSelect }: { date: string; active: boolean; onSelect: () => void }) {
  return <button
    type="button"
    onClick={onSelect}
    aria-pressed={active}
    aria-label={active ? `${date} 날짜 필터 해제` : `${date} 등록 곡만 보기`}
    className={`inline-flex min-h-[clamp(1.8rem,7.6vw,2rem)] max-w-full shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-[clamp(0.5rem,2.2vw,0.625rem)] py-1 text-[clamp(0.62rem,2.6vw,0.75rem)] font-bold tabular-nums shadow-sm transition-colors ${active ? "bg-[#4a154b] text-white" : "bg-white text-[#4a154b] hover:bg-[#f9f0ff]"}`}
  >
    <CalendarIcon />{date}
  </button>;
}

/** 같은 등록일의 곡 묶음 위에 붙는 날짜 구분 헤더다. */
function DateGroupHeader({ date, count, dateActive, onSelectDate }: { date: string; count: number; dateActive: boolean; onSelectDate: (date: string) => void }) {
  const selectable = isValidDate(date);
  return <div className="flex min-w-0 items-center gap-2">
    {selectable
      ? <DateFilterButton date={date} active={dateActive} onSelect={() => onSelectDate(date)} />
      : <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-white px-2.5 py-1 text-xs font-bold text-[#4a154b] shadow-sm tabular-nums"><CalendarIcon />{date || "등록일 미상"}</span>}
    <span className="shrink-0 text-xs font-semibold text-stone-500 tabular-nums">{count}곡</span>
    <span aria-hidden="true" className="h-px min-w-0 flex-1 bg-stone-200" />
  </div>;
}

/** 데이터가 없을 때의 빈 상태 카드다. */
function EmptyState({ monthLabel, nationLabel }: { monthLabel: string; nationLabel: string }) {
  return <div className="card-enter grid justify-items-center gap-2 rounded-2xl bg-white p-[clamp(1.1rem,5.5vw,2rem)] text-center shadow-sm">
    <span className="flex size-[clamp(2.25rem,9.5vw,3rem)] items-center justify-center rounded-full bg-[#f9f0ff] text-[clamp(1rem,4.4vw,1.25rem)] text-[#4a154b]" aria-hidden="true">♪</span>
    <p className="break-words font-bold text-stone-700">{monthLabel}에는 아직 등록된 신곡이 없어요.</p>
    <p className="break-words text-[clamp(0.72rem,3vw,0.875rem)] text-stone-500">
      {nationLabel === "전체" ? "다른 달을 선택하거나, 최신곡 동기화가 실행되면 이곳에 자동으로 표시됩니다." : `‘전체’로 바꾸면 이 달의 신곡을 모두 볼 수 있어요. 신곡 국가 정보가 입력되지 않은 곡은 국내곡으로 분류될 수 있습니다.`}
    </p>
  </div>;
}

/** 조회 실패 시 재시도 버튼과 함께 보여주는 오류 카드다. */
function ErrorState({ message, onRetry }: { message: string; onRetry: () => void }) {
  return <div role="alert" className="card-enter grid justify-items-center gap-3 rounded-2xl bg-white p-[clamp(0.9rem,4.5vw,1.5rem)] text-center shadow-sm">
    <span className="flex size-12 items-center justify-center rounded-full bg-orange-50 text-lg font-bold text-[#cc4117]" aria-hidden="true">!</span>
    <div className="grid min-w-0 gap-1">
      <p className="font-bold text-stone-800">신곡을 불러오지 못했어요</p>
      <p className="min-w-0 break-words text-sm text-stone-500 [overflow-wrap:anywhere]">{message}</p>
    </div>
    <button type="button" onClick={onRetry} className="min-h-11 rounded-full bg-[#4a154b] px-5 font-bold text-white shadow-sm transition hover:bg-[#611f69]">다시 시도</button>
  </div>;
}

/** 모바일 카드와 데스크톱 표(또는 그리드)로 이달의 TJ 신곡을 무한 스크롤로 보여준다. */
export function LatestSongs() {
  const { viewMode } = useViewMode();
  const [month, setMonth] = useState(() => currentKoreaMonth());
  const [nation, setNation] = useState<NationFilter>("ALL");
  const [date, setDate] = useState<string | null>(null);
  const [currentMonth, setCurrentMonth] = useState(() => currentKoreaMonth());
  const [showScrollTop, setShowScrollTop] = useState(false);
  const sentinelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const restore = () => {
      const now = currentKoreaMonth();
      setCurrentMonth(now);
      setMonth(monthFromUrlSearch(window.location.search, now));
      setNation(nationFromUrlSearch(window.location.search));
      setDate(dateFromUrlSearch(window.location.search));
    };
    restore();
    window.addEventListener("popstate", restore);
    return () => window.removeEventListener("popstate", restore);
  }, []);

  useEffect(() => {
    const handleScroll = () => setShowScrollTop(window.scrollY > 420);
    handleScroll();
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  const latest = useInfiniteQuery({
    queryKey: ["latest-tj-songs", month, nation, date],
    queryFn: ({ pageParam, signal }) => fetchLatestSongs(month, pageParam, nation, date, signal),
    initialPageParam: 1,
    getNextPageParam: nextLatestPageParam,
  });

  const pages = latest.data?.pages;
  const firstPage = pages?.[0];
  const total = firstPage?.total ?? 0;
  const songs = useMemo(() => dedupeByTjNumber(pages?.flatMap((page) => page.songs) ?? []), [pages]);
  const groups = useMemo(() => groupSongsByPublishedAt(songs), [songs]);
  const hasNextPage = latest.hasNextPage;
  const isFetchingNextPage = latest.isFetchingNextPage;
  const isFetchNextPageError = latest.isFetchNextPageError;
  const fetchNextPage = latest.fetchNextPage;
  const remaining = Math.max(total - songs.length, 0);

  useEffect(() => {
    const sentinel = sentinelRef.current;
    if (!sentinel || !hasNextPage || isFetchingNextPage || isFetchNextPageError) return;
    const observer = new IntersectionObserver((entries) => {
      if (entries.some((entry) => entry.isIntersecting)) void fetchNextPage();
    }, { rootMargin: "300px" });
    observer.observe(sentinel);
    return () => observer.disconnect();
  }, [hasNextPage, isFetchingNextPage, isFetchNextPageError, fetchNextPage, month, nation, date]);

  /** view·month·nation·date를 URL에 기록해 뒤로가기와 공유를 가능하게 한다. */
  function writeUrl(nextMonth: string, nextNation: NationFilter, nextDate: string | null) {
    const params = new URLSearchParams(window.location.search);
    params.set("view", "latest");
    params.set("month", nextMonth);
    if (nextNation === "ALL") params.delete("nation");
    else params.set("nation", nextNation);
    if (nextDate) params.set("date", nextDate);
    else params.delete("date");
    params.delete("page");
    window.history.pushState({}, "", `${window.location.pathname}?${params}`);
  }

  /** 선택한 월로 이동하고 날짜 필터를 초기화한 뒤 새 데이터를 조회한다. */
  function navigate(nextMonth: string) {
    writeUrl(nextMonth, nation, null);
    setMonth(nextMonth);
    setDate(null);
  }

  /** 국가 필터를 바꾸고 첫 페이지부터 다시 조회한다. */
  function changeNation(nextNation: NationFilter) {
    if (nextNation === nation) return;
    writeUrl(month, nextNation, null);
    setNation(nextNation);
    setDate(null);
  }

  /** 날짜 헤더를 탭하면 해당 날짜만, 다시 탭하면 전체 월로 되돌린다. */
  function changeDate(nextDate: string | null) {
    if (nextDate === date) return;
    writeUrl(month, nation, nextDate);
    setDate(nextDate);
  }

  const monthLabel = formatMonthLabel(month);
  const nationLabel = NATION_FILTERS.find((filter) => filter.value === nation)?.label ?? "전체";
  const errorMessage = latest.error instanceof Error ? latest.error.message : "최신곡을 불러오지 못했습니다.";

  return <section className="grid min-w-0 gap-[clamp(0.75rem,3vw,1rem)] pb-16 text-left md:pb-4">
    <header className="grid min-w-0 gap-[clamp(0.5rem,2.2vw,0.75rem)]">
      <div className="flex min-w-0 flex-nowrap items-end justify-between gap-x-2 gap-y-1">
        <div className="min-w-0">
          <p className="text-[clamp(0.7rem,2.8vw,0.85rem)] font-semibold text-[#4a154b] tabular-nums">{monthLabel}</p>
          <h2 className="mt-0.5 text-[clamp(1.2rem,5.2vw,1.75rem)] font-bold leading-tight whitespace-nowrap">월별 최신곡</h2>
        </div>
        <div className="flex min-w-0 shrink-0 flex-nowrap items-center gap-1.5">
          {firstPage && <span className="inline-flex shrink-0 items-center whitespace-nowrap rounded-full border border-purple-100 bg-[#f9f0ff] px-[clamp(0.5rem,2.4vw,0.75rem)] py-1 text-[clamp(0.65rem,2.8vw,0.8rem)] font-bold text-[#4a154b] tabular-nums">총 {total}곡</span>}
          <ViewModeToggle />
        </div>
      </div>
      <MonthNavigator month={month} currentMonth={currentMonth} onChange={navigate} />
      <div role="radiogroup" aria-label="국가 필터" className="h-scroll -mx-1 gap-1.5 px-1 py-0.5">
        {NATION_FILTERS.map((filter) => <button
          key={filter.value}
          type="button"
          role="radio"
          aria-checked={nation === filter.value}
          onClick={() => changeNation(filter.value)}
          className={`min-h-[clamp(2rem,8.4vw,2.5rem)] shrink-0 whitespace-nowrap rounded-full px-[clamp(0.65rem,2.9vw,1rem)] text-[clamp(0.7rem,2.9vw,0.875rem)] font-bold transition-colors ${nation === filter.value ? "bg-[#4a154b] text-white shadow-sm" : "border border-white/70 bg-white/80 text-stone-600 hover:bg-white hover:text-[#4a154b]"}`}
        >{filter.label}</button>)}
      </div>
      {date && <div className="flex min-w-0 flex-wrap items-center gap-2">
        <button type="button" onClick={() => changeDate(null)} aria-label={`${date} 날짜 필터 해제`} className="inline-flex min-h-9 max-w-full min-w-0 items-center gap-1.5 rounded-full bg-[#4a154b] px-3 text-sm font-bold text-white shadow-sm transition hover:bg-[#611f69] active:scale-95">
          <CalendarIcon />
          <span className="truncate tabular-nums">{date}</span>
          <span className="shrink-0 font-semibold text-white/80">· 필터 해제</span>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" className="size-3.5 shrink-0" aria-hidden="true"><path d="m7 7 10 10M17 7 7 17" /></svg>
        </button>
      </div>}
    </header>

    {latest.isPending ? <>
      <LatestProgress loaded={0} total={0} />
      <LatestSkeleton />
    </> : latest.isError && !latest.data ? <ErrorState message={errorMessage} onRetry={() => void latest.refetch()} /> : firstPage && total === 0 ? <EmptyState monthLabel={monthLabel} nationLabel={nationLabel} /> : latest.data ? <>
      {viewMode === "grid" ? <div className="grid min-w-0 gap-[clamp(0.9rem,4vw,1.25rem)]">
        {groups.map((group) => <section key={group.date || "unknown"} className="grid min-w-0 gap-[clamp(0.4rem,1.8vw,0.625rem)]">
          <DateGroupHeader date={group.date} count={group.songs.length} dateActive={date === group.date} onSelectDate={(nextDate) => changeDate(date === nextDate ? null : nextDate)} />
          <ul className="grid min-w-0 grid-cols-2 gap-[clamp(0.4rem,2.2vw,0.75rem)] sm:grid-cols-3 min-[1024px]:grid-cols-4">
            {group.songs.map((song) => <LatestSongGridCard key={song.tj_number} song={song} />)}
          </ul>
        </section>)}
      </div> : <>
        <div className="grid min-w-0 gap-[clamp(0.9rem,4vw,1.25rem)] md:hidden">
          {groups.map((group) => <section key={group.date || "unknown"} className="grid min-w-0 gap-[clamp(0.4rem,1.8vw,0.625rem)]">
            <DateGroupHeader date={group.date} count={group.songs.length} dateActive={date === group.date} onSelectDate={(nextDate) => changeDate(date === nextDate ? null : nextDate)} />
            <ul className="grid min-w-0 gap-[clamp(0.4rem,2vw,0.75rem)]">
              {group.songs.map((song) => <LatestSongCard key={song.tj_number} song={song} />)}
            </ul>
          </section>)}
        </div>

        <div className="hidden min-w-0 overflow-clip rounded-2xl bg-white shadow-sm md:block">
          <table className="w-full table-auto text-left text-sm">
            <thead className="sticky top-0 z-10 bg-[#4a154b] text-white">
              <tr>
                <th scope="col" className="px-3 py-3 font-semibold">TJ 번호</th>
                <th scope="col" className="px-3 py-3 font-semibold">곡 제목</th>
                <th scope="col" className="px-3 py-3 font-semibold">가수</th>
                <th scope="col" className="px-3 py-3 font-semibold">작사가</th>
                <th scope="col" className="px-3 py-3 font-semibold">작곡가</th>
                <th scope="col" className="px-3 py-3"><span className="sr-only">셋리스트</span></th>
              </tr>
            </thead>
            {groups.map((group) => <tbody key={group.date || "unknown"}>
              <tr>
                <th scope="colgroup" colSpan={6} className="border-b border-purple-100 bg-[#f9f0ff] px-3 py-2 text-left text-xs font-bold tracking-wide text-[#4a154b]">
                  {isValidDate(group.date)
                    ? <span className="inline-flex items-center gap-1.5">
                      <DateFilterButton date={group.date} active={date === group.date} onSelect={() => changeDate(date === group.date ? null : group.date)} />
                      <span className="font-semibold text-[#4a154b]/70">· {group.songs.length}곡</span>
                    </span>
                    : <span className="inline-flex items-center gap-1.5 tabular-nums">
                      <CalendarIcon />{group.date || "등록일 미상"}
                      <span className="font-semibold text-[#4a154b]/70">· {group.songs.length}곡</span>
                    </span>}
                </th>
              </tr>
              {group.songs.map((song) => <tr key={song.tj_number} className="result-row border-b border-stone-200 last:border-0">
                <td className="whitespace-nowrap px-3 py-3"><TjNumberBadge song={song} /></td>
                <td className="px-3 py-3 [overflow-wrap:anywhere]">
                  <span className="font-semibold">{song.title}</span>
                  {song.badges.map((badge) => <span key={badge} className="ml-1.5 inline-block rounded-full bg-purple-100 px-2 py-0.5 text-xs font-bold text-[#4a154b]">{badgeLabel(badge)}</span>)}
                </td>
                <td className="px-3 py-3 [overflow-wrap:anywhere]">{song.artist}</td>
                <td className="px-3 py-3 text-stone-600 [overflow-wrap:anywhere]">{formatCredit(song.lyricist)}</td>
                <td className="px-3 py-3 text-stone-600 [overflow-wrap:anywhere]">{formatCredit(song.composer)}</td>
                <td className="px-3 py-3"><SetlistButton song={song} compact /></td>
              </tr>)}
            </tbody>)}
          </table>
        </div>
      </>}

      {isFetchingNextPage && <LatestProgress loaded={songs.length} total={total} />}

      {isFetchNextPageError && <div role="alert" className="grid justify-items-center gap-2 rounded-2xl border border-orange-100 bg-white p-4 text-center shadow-sm">
        <p className="text-sm font-semibold text-orange-800">다음 신곡을 불러오지 못했어요.</p>
        <button type="button" onClick={() => void fetchNextPage()} className="min-h-11 rounded-full bg-[#4a154b] px-5 text-sm font-bold text-white shadow-sm transition hover:bg-[#611f69]">다시 시도</button>
      </div>}

      {hasNextPage && !isFetchNextPageError && <>
        <div ref={sentinelRef} aria-hidden="true" className="h-px w-full" />
        <button type="button" onClick={() => void fetchNextPage()} disabled={isFetchingNextPage} className="mx-auto flex min-h-[clamp(2.5rem,10.5vw,2.75rem)] w-full max-w-sm items-center justify-center gap-2 rounded-full border border-purple-200 bg-white px-5 text-[clamp(0.78rem,3.2vw,0.95rem)] font-bold text-[#4a154b] shadow-sm transition hover:bg-[#f9f0ff] disabled:opacity-60">
          {isFetchingNextPage ? <><span className="loading-spinner" aria-hidden="true" />불러오는 중…</> : `더 불러오기 · 남은 ${remaining}곡`}
        </button>
      </>}

      {!hasNextPage && !isFetchingNextPage && songs.length > 0 && <p className="card-enter mx-auto flex w-fit max-w-full flex-wrap items-center justify-center gap-1.5 rounded-full border border-purple-100 bg-[#f9f0ff] px-4 py-2 text-center text-sm font-semibold text-[#4a154b] tabular-nums">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" className="size-4 shrink-0" aria-hidden="true"><path d="m5 12 5 5 9-10" /></svg>
        {date ? `${date} 등록 신곡 ${total}곡을 모두 봤어요` : `${monthLabel}${nation === "ALL" ? "" : ` ${nationLabel}`} 신곡 ${total}곡을 모두 봤어요`}
      </p>}
    </> : null}

    <button type="button" aria-label="맨 위로" onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })} className={`fixed right-[clamp(0.65rem,2.6vw,1rem)] bottom-[max(0.75rem,env(safe-area-inset-bottom))] z-40 inline-flex min-h-[clamp(2.25rem,9.5vw,2.75rem)] items-center gap-1.5 rounded-full bg-[#4a154b] px-[clamp(0.75rem,3.2vw,1rem)] text-[clamp(0.72rem,3vw,0.875rem)] font-bold text-white shadow-lg transition-all duration-300 hover:bg-[#611f69] ${showScrollTop ? "translate-y-0 opacity-100" : "pointer-events-none translate-y-3 opacity-0"}`}>
      <span aria-hidden="true" className="text-base leading-none">↑</span>맨 위로
    </button>
  </section>;
}
