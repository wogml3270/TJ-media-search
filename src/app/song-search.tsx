"use client";

import { useInfiniteQuery } from "@tanstack/react-query";
import { type FormEvent, type ReactNode, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { badgeLabel, formatCredit, NATION_FILTERS } from "@/lib/format-song";
import { clearRecentSearches, readRecentSearches, removeRecentSearch, saveRecentSearch, type RecentSearch } from "@/lib/recent-searches";
import { SetlistButton } from "./setlist-button";
import { SongCreditDetails } from "./song-credit-details";
import { TjNumberBadge } from "./tj-number-badge";

type NationType = "ALL" | "KOR" | "ENG" | "JPN";
type SearchType = "0" | "1" | "2" | "4" | "8" | "16";

interface SearchQuery {
  nationType: NationType;
  searchType: SearchType;
  searchText: string;
  page: number;
  pageSize: number;
  exactMatch: boolean;
}

interface SongPreview {
  tj_number: string;
  title: string;
  artist: string;
  lyricist: string | null;
  composer: string | null;
  badges: string[];
}

interface SearchResponse {
  songs: SongPreview[];
  parsed: number;
  elapsedMs: number;
  page: number;
  pageSize: number;
  totalPages: number;
  sections?: Array<{ type: "1" | "2" | "4" | "8" | "16"; label: string; songs: SongPreview[] }>;
  sourcePagesScanned: number;
  truncated: boolean;
  nextCursor: string | null;
  source?: "supabase";
}

const DEFAULT_QUERY: SearchQuery = {
  nationType: "ALL", searchType: "0", searchText: "", page: 1, pageSize: 30, exactMatch: false,
};

const SEARCH_TYPE_OPTIONS: Array<{ value: SearchType; label: string }> = [
  { value: "0", label: "통합검색" },
  { value: "1", label: "곡 제목" },
  { value: "2", label: "가수명" },
  { value: "4", label: "작사가" },
  { value: "8", label: "작곡가" },
  { value: "16", label: "곡번호" },
];

/** URL 쿼리 문자열을 검증된 검색 상태로 변환한다. */
export function queryFromUrl(search: string): SearchQuery | null {
  const params = new URLSearchParams(search);
  const searchText = params.get("q")?.trim() ?? "";
  if (!searchText) return null;

  const nation = params.get("nation");
  const type = params.get("type");
  const size = Number(params.get("size") ?? 30);
  return {
    nationType: nation === "KOR" || nation === "ENG" || nation === "JPN" ? nation : "ALL",
    searchType: type === "1" || type === "2" || type === "4" || type === "8" || type === "16" ? type : "0",
    searchText,
    page: Math.max(1, Number(params.get("page") ?? 1) || 1),
    pageSize: [10, 15, 30].includes(size) ? size : 30,
    exactMatch: params.get("exact") === "1",
  };
}

/** 검색 상태를 공유 및 뒤로가기가 가능한 URL로 변환한다. */
export function queryToUrl(query: SearchQuery): string {
  const params = new URLSearchParams({
    q: query.searchText, nation: query.nationType, type: query.searchType,
    page: String(query.page), size: String(query.pageSize),
  });
  if (query.exactMatch) params.set("exact", "1");
  return `?${params.toString()}`;
}

/** 검색어와 일치하는 문자열 부분을 안전하게 강조한다. */
function highlightText(text: string | null, keyword: string): ReactNode {
  if (!text || !keyword) return text || "-";
  const compactKeyword = keyword.replace(/\s+/gu, "");
  if (!compactKeyword) return text;
  const flexiblePattern = Array.from(compactKeyword)
    .map((character) => character.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"))
    .join("\\s*");
  const parts = text.split(new RegExp(`(${flexiblePattern})`, "gi"));
  return parts.map((part, index) => index % 2 === 1
    ? <mark key={index} className="search-highlight">{part}</mark> : part);
}

/** 모바일 카드와 데스크톱 표를 각각 렌더링한다. */
function SongList({ songs, keyword }: { songs: SongPreview[]; keyword: string }) {
  if (songs.length === 0) return <p className="rounded-2xl bg-white p-6 text-center text-stone-500 shadow-sm">일치하는 결과가 없습니다.</p>;

  return <>
    <ul className="grid min-w-0 gap-2.5 md:hidden">
      {songs.map((song) => <li key={song.tj_number} className="result-card card-enter grid min-w-0 gap-2.5 rounded-2xl bg-white p-4 text-left shadow-sm">
        <div className="flex min-w-0 items-start justify-between gap-3">
          <h3 className="min-w-0 flex-1 break-words text-[1.05rem] font-bold leading-snug [overflow-wrap:anywhere]">{highlightText(song.title, keyword)}</h3>
          <TjNumberBadge song={song} />
        </div>
        <div className="flex min-w-0 items-center justify-between gap-3">
          <p className="min-w-0 flex-1 break-words text-sm text-stone-600 [overflow-wrap:anywhere]">{highlightText(song.artist, keyword)}</p>
          <SetlistButton song={song} compact />
        </div>
        {song.badges.length > 0 && <div className="flex min-w-0 flex-wrap gap-1.5">{song.badges.map((badge) => <span key={badge} className="rounded-full bg-purple-100 px-2.5 py-1 text-xs font-bold text-[#4a154b]">{badgeLabel(badge)}</span>)}</div>}
        <SongCreditDetails lyricist={song.lyricist} composer={song.composer} renderCredit={(credit) => highlightText(credit, keyword)} />
      </li>)}
    </ul>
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
        <tbody>
          {songs.map((song) => (
            <tr key={song.tj_number} className="result-row border-b border-stone-200 last:border-0">
              <td className="whitespace-nowrap px-3 py-3"><TjNumberBadge song={song} /></td>
              <td className="px-3 py-3 [overflow-wrap:anywhere]">
                <span className="flex flex-wrap items-center gap-x-1.5 gap-y-1">
                  <span className="font-semibold">{highlightText(song.title, keyword)}</span>
                  {song.badges.map((badge) => <span key={badge} className="rounded-full bg-purple-100 px-2 py-0.5 text-xs font-bold text-[#4a154b]">{badgeLabel(badge)}</span>)}
                </span>
              </td>
              <td className="px-3 py-3 [overflow-wrap:anywhere]">{highlightText(song.artist, keyword)}</td>
              <td className="px-3 py-3 text-stone-600 [overflow-wrap:anywhere]">{highlightText(formatCredit(song.lyricist), keyword)}</td>
              <td className="px-3 py-3 text-stone-600 [overflow-wrap:anywhere]">{highlightText(formatCredit(song.composer), keyword)}</td>
              <td className="px-3 py-3"><SetlistButton song={song} compact /></td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  </>;
}

/** 검색 결과가 없을 때 보여주는 빈 상태 카드다. */
function EmptyResults() {
  return <div className="card-enter grid justify-items-center gap-2 rounded-2xl bg-white p-8 text-center shadow-sm">
    <span className="flex size-12 items-center justify-center rounded-full bg-[#f9f0ff] text-xl text-[#4a154b]" aria-hidden="true">?</span>
    <p className="font-bold text-stone-700">일치하는 결과가 없어요.</p>
    <p className="text-sm text-stone-500">검색 기준을 넓히거나 다른 검색어로 다시 찾아보세요.</p>
  </div>;
}

/** URL과 동기화된 모바일 퍼스트 TJ 검색 화면이다. */
export function SongSearch() {
  const [form, setForm] = useState(DEFAULT_QUERY);
  const [activeQuery, setActiveQuery] = useState<SearchQuery | null>(null);
  const [searchFormVisible, setSearchFormVisible] = useState(true);
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);
  const [recentSearches, setRecentSearches] = useState<RecentSearch[]>([]);
  const [recentSearchOwner, setRecentSearchOwner] = useState<"primary" | "drawer" | null>(null);
  // null이면 기본(검색 기준 통합 + 정확히 일치 해제)에서 접힌 상태, 상세 조건이 활성화되면 자동으로 펼친다.
  const [advancedOpenState, setAdvancedOpenState] = useState<boolean | null>(null);
  const searchFormRef = useRef<HTMLFormElement>(null);

  /** 지정한 검색 조건을 활성화하면 React Query가 요청과 캐시 복원을 담당한다. */
  const runSearch = useCallback((query: SearchQuery, history: "push" | "none" = "push") => {
    setForm(query); setActiveQuery(query);
    if (history === "push") window.history.pushState({}, "", queryToUrl(query));
  }, []);

  /** cursor별 응답을 캐시하고 다음 TJ 원본 페이지를 필요할 때만 가져온다. */
  const search = useInfiniteQuery({
    queryKey: ["tj-search", activeQuery],
    enabled: activeQuery !== null,
    initialPageParam: null as string | null,
    queryFn: async ({ pageParam, signal }) => {
      if (!activeQuery) throw new Error("검색 조건이 없습니다.");
      const response = await fetch("/api/scrape", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...activeQuery, cursor: pageParam }),
        signal,
      });
      const body = await response.json();
      if (!response.ok) throw new Error(body.message ?? "검색에 실패했습니다.");
      return body as SearchResponse;
    },
    getNextPageParam: (lastPage) => lastPage.nextCursor ?? undefined,
  });

  /** 여러 cursor 응답의 곡을 TJ 번호 기준으로 합쳐 화면용 결과를 만든다. */
  const result = useMemo(() => {
    const pages = search.data?.pages;
    if (!pages?.length) return null;
    const uniqueSongs = (songs: SongPreview[]) => [...new Map(songs.map((song) => [song.tj_number, song])).values()];
    const latest = pages.at(-1)!;
    if (activeQuery?.searchType === "0") {
      const definitions = pages[0].sections ?? [];
      return {
        ...latest,
        sections: definitions.map((definition) => ({
          ...definition,
          songs: uniqueSongs(pages.flatMap((page) => page.sections?.find((section) => section.type === definition.type)?.songs ?? [])),
        })),
        sourcePagesScanned: pages.reduce((sum, page) => sum + page.sourcePagesScanned, 0),
      };
    }
    const songs = uniqueSongs(pages.flatMap((page) => page.songs));
    return {
      ...latest,
      songs,
      parsed: songs.length,
      sourcePagesScanned: pages.reduce((sum, page) => sum + page.sourcePagesScanned, 0),
    };
  }, [activeQuery?.searchType, search.data?.pages]);

  const loading = search.isFetching;
  const error = search.error instanceof Error ? search.error.message : null;

  /** 최초 URL과 브라우저 뒤로가기 URL에서 검색 상태를 복원한다. */
  useEffect(() => {
    const restore = () => {
      const query = queryFromUrl(window.location.search);
      if (query) runSearch(query, "none");
      else { setForm(DEFAULT_QUERY); setActiveQuery(null); }
    };
    restore();
    window.addEventListener("popstate", restore);
    return () => window.removeEventListener("popstate", restore);
  }, [runSearch]);

  /** 원래 검색 폼이 화면 밖으로 나간 동안에만 모바일 상단 드로어를 표시한다. */
  useEffect(() => {
    const formElement = searchFormRef.current;
    if (!formElement) return;
    const observer = new IntersectionObserver(([entry]) => {
      setSearchFormVisible(entry.isIntersecting);
      if (entry.isIntersecting) setMobileDrawerOpen(false);
    }, { threshold: 0.05 });
    observer.observe(formElement);
    return () => observer.disconnect();
  }, []);

  /** 브라우저에 저장된 최근 검색어를 hydration 이후 복원한다. */
  useEffect(() => {
    let active = true;
    queueMicrotask(() => { if (active) setRecentSearches(readRecentSearches(window.localStorage)); });
    return () => { active = false; };
  }, []);

  /** 사용자가 실행한 검색을 최근 검색어에 저장하고 실제 검색을 시작한다. */
  function rememberAndRun(query: SearchQuery) {
    const normalizedQuery = { ...query, searchText: query.searchText.trim(), page: 1 };
    if (!normalizedQuery.searchText) return;
    setRecentSearches(saveRecentSearch(window.localStorage, {
      keyword: normalizedQuery.searchText,
      nationType: normalizedQuery.nationType,
      searchType: normalizedQuery.searchType,
    }));
    runSearch(normalizedQuery);
    setMobileDrawerOpen(false);
    setRecentSearchOwner(null);
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) { event.preventDefault(); rememberAndRun(form); }
  function handleReset() { window.history.pushState({}, "", window.location.pathname); setForm(DEFAULT_QUERY); setAdvancedOpenState(null); setActiveQuery(null); setMobileDrawerOpen(false); }
  function updateForm<K extends keyof SearchQuery>(key: K, value: SearchQuery[K]) { setForm((current) => ({ ...current, [key]: value })); }
  function handleMore(searchType: "1" | "2" | "4" | "8" | "16") { if (activeQuery) runSearch({ ...activeQuery, searchType, page: 1 }); }
  function handleRecentSearch(searchItem: RecentSearch) {
    const nationType = searchItem.nationType === "KOR" || searchItem.nationType === "ENG" || searchItem.nationType === "JPN" ? searchItem.nationType : "ALL";
    const searchType = ["0", "1", "2", "4", "8", "16"].includes(searchItem.searchType) ? searchItem.searchType as SearchType : "0";
    rememberAndRun({ ...form, nationType, searchType, searchText: searchItem.keyword });
  }
  function handleClearRecentSearches() { clearRecentSearches(window.localStorage); setRecentSearches([]); }
  function handleRemoveRecentSearch(searchItem: RecentSearch) { setRecentSearches(removeRecentSearch(window.localStorage, searchItem)); }

  const keyword = activeQuery?.searchText ?? "";
  const visibleSections = result?.sections?.filter((section) => section.songs.length > 0) ?? [];
  const hasResettableState = activeQuery !== null
    || form.nationType !== DEFAULT_QUERY.nationType
    || form.searchType !== DEFAULT_QUERY.searchType
    || form.searchText !== DEFAULT_QUERY.searchText
    || form.exactMatch !== DEFAULT_QUERY.exactMatch;
  const advancedActive = form.searchType !== "0" || form.exactMatch;
  const advancedOpen = advancedOpenState ?? advancedActive;
  const selectClassName = "min-h-12 w-full min-w-0 rounded-lg border border-stone-300 bg-white px-3 font-normal outline-none focus:border-[#4a154b] focus:ring-2 focus:ring-purple-100";

  /** 원본 폼과 모바일 드로어가 동일한 검색 조건 UI를 공유한다. */
  const renderSearchFields = (owner: "primary" | "drawer") => <div className="grid min-w-0 gap-3">
    <div className="relative grid min-w-0 gap-1.5 text-left text-sm font-bold" onBlur={(event) => { if (!event.currentTarget.contains(event.relatedTarget)) setRecentSearchOwner(null); }}>
      <label htmlFor={`search-input-${owner}`}>검색어</label>
      <input id={`search-input-${owner}`} value={form.searchText} onFocus={() => setRecentSearchOwner(owner)} onKeyDown={(event) => { if (event.key === "Escape") setRecentSearchOwner(null); }} onChange={(event) => updateForm("searchText", event.target.value)} type="search" placeholder="곡 제목, 가수, 작사가 또는 작곡가" maxLength={100} required autoComplete="off" className="min-h-12 w-full min-w-0 rounded-xl border border-stone-300 px-4 text-[clamp(1rem,4vw,1.1rem)] font-normal outline-none focus:border-[#4a154b] focus:ring-2 focus:ring-purple-100" />
      {recentSearchOwner === owner && recentSearches.length > 0 && <div className="absolute inset-x-0 top-full z-40 mt-2 grid max-h-64 min-w-0 gap-1 overflow-y-auto rounded-xl border border-stone-200 bg-white p-2 shadow-2xl"><div className="flex items-center justify-between px-2 py-1"><span className="text-xs font-bold text-stone-500">최근 검색어</span><button type="button" onClick={handleClearRecentSearches} className="min-h-8 rounded-3xl px-2 text-xs font-semibold text-stone-400">전체 삭제</button></div>{recentSearches.map((searchItem) => <div key={`${searchItem.searchedAt}-${searchItem.keyword}-${searchItem.nationType}-${searchItem.searchType}`} className="flex min-w-0 items-center rounded-lg hover:bg-purple-50"><button type="button" onMouseDown={(event) => event.preventDefault()} onClick={() => handleRecentSearch(searchItem)} className="flex min-h-10 min-w-0 flex-1 items-center truncate px-3 text-left font-normal text-stone-700 hover:text-[#4a154b]">{searchItem.keyword}</button><button type="button" onMouseDown={(event) => event.preventDefault()} onClick={() => handleRemoveRecentSearch(searchItem)} aria-label={`${searchItem.keyword} 최근 검색어 삭제`} className="mr-1 flex size-9 shrink-0 items-center justify-center rounded-full font-normal text-stone-400 hover:bg-white hover:text-red-600"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" className="size-4" aria-hidden="true"><path d="m7 7 10 10M17 7 7 17" /></svg></button></div>)}</div>}
    </div>

    <div className="flex min-w-0 flex-wrap items-center gap-2 text-left">
      <span id={`nation-label-${owner}`} className="text-sm font-bold">국가</span>
      <div role="radiogroup" aria-labelledby={`nation-label-${owner}`} className="flex min-w-0 flex-wrap gap-1.5">
        {NATION_FILTERS.map((filter) => <button key={filter.value} type="button" role="radio" aria-checked={form.nationType === filter.value} onClick={() => updateForm("nationType", filter.value)} className={`min-h-10 shrink-0 rounded-full px-4 text-sm font-bold transition-colors ${form.nationType === filter.value ? "bg-[#4a154b] text-white shadow-sm" : "border border-stone-200 bg-white text-stone-600 hover:bg-[#f9f0ff] hover:text-[#4a154b]"}`}>{filter.label}</button>)}
      </div>
    </div>

    <div className="flex min-w-0 flex-wrap items-center gap-2">
      <button type="submit" disabled={loading} className="flex min-h-12 min-w-32 flex-1 items-center justify-center gap-2 rounded-full bg-[#4a154b] px-6 font-bold text-white shadow-sm disabled:opacity-60 sm:flex-none sm:px-8">{loading && <span className="loading-spinner on-dark" aria-hidden="true" />}{loading ? "검색 중…" : "검색"}</button>
      <button type="button" aria-expanded={advancedOpen} aria-controls={`advanced-filters-${owner}`} onClick={() => setAdvancedOpenState(!advancedOpen)} className={`inline-flex min-h-12 shrink-0 items-center gap-1.5 rounded-full border px-4 text-sm font-bold transition-colors ${advancedOpen ? "border-[#4a154b]/30 bg-[#f9f0ff] text-[#4a154b]" : "border-stone-200 bg-white text-stone-600 hover:bg-[#f9f0ff] hover:text-[#4a154b]"}`}>
        상세 필터
        {advancedActive && <span className="rounded-full bg-[#4a154b] px-2 py-0.5 text-[11px] font-bold leading-none text-white">적용됨</span>}
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" className={`size-4 shrink-0 transition-transform duration-200 ${advancedOpen ? "rotate-180" : ""}`} aria-hidden="true"><path d="m6 9 6 6 6-6" /></svg>
      </button>
      {hasResettableState && <button type="button" onClick={handleReset} disabled={loading} className="mx-auto min-h-10 whitespace-nowrap rounded-3xl px-3 text-sm font-semibold text-stone-400 underline-offset-4 hover:text-[#4a154b] hover:underline disabled:opacity-50 sm:mx-0 sm:min-h-12">검색 조건 초기화</button>}
    </div>

    {advancedOpen && <div id={`advanced-filters-${owner}`} className="grid min-w-0 gap-3 rounded-2xl bg-[#f4ede4]/70 p-3 text-left sm:grid-cols-2 sm:items-end">
      <label className="grid min-w-0 gap-1.5 text-sm font-bold">검색 기준<select value={form.searchType} onChange={(event) => updateForm("searchType", event.target.value as SearchType)} className={selectClassName}>{SEARCH_TYPE_OPTIONS.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}</select></label>
      <label className="flex min-h-12 min-w-0 items-center gap-2 self-end whitespace-nowrap text-sm"><input checked={form.exactMatch} onChange={(event) => updateForm("exactMatch", event.target.checked)} type="checkbox" className="size-5 shrink-0 accent-[#4a154b]" /> 정확히 일치</label>
    </div>}
  </div>;

  return <section className="grid w-full min-w-0 gap-[clamp(1rem,4vw,1.5rem)]">
    <form ref={searchFormRef} onSubmit={handleSubmit} className="min-w-0 rounded-[clamp(0.9rem,4vw,1.25rem)] border border-white/70 bg-white p-[clamp(1rem,5vw,1.5rem)] shadow-sm md:sticky md:top-2 md:z-30 md:self-start md:bg-white/95 md:shadow-lg md:backdrop-blur-md">
      {renderSearchFields("primary")}
    </form>

    {!searchFormVisible && mobileDrawerOpen && <button type="button" aria-label="검색 모달 닫기" onClick={() => setMobileDrawerOpen(false)} className="fixed inset-0 z-40 bg-stone-950/30 backdrop-blur-[2px] md:hidden" />}
    {!searchFormVisible && <div className={`mobile-search-sheet md:hidden ${mobileDrawerOpen ? "is-open" : ""}`}>
      <form onSubmit={handleSubmit} className="max-h-[calc(100dvh-4rem)] min-w-0 overflow-y-auto rounded-b-2xl bg-white p-4 shadow-2xl">{renderSearchFields("drawer")}</form>
      <button type="button" aria-expanded={mobileDrawerOpen} aria-label={mobileDrawerOpen ? "검색창 닫기" : "검색창 열기"} onClick={() => setMobileDrawerOpen((open) => !open)} className="drawer-handle group mx-auto flex size-13 items-center justify-center rounded-b-2xl bg-[#4a154b] text-white shadow-xl active:scale-90"><svg className={`size-6 transition-transform duration-300 group-hover:scale-110 ${mobileDrawerOpen ? "rotate-180" : ""}`} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6" /></svg></button>
    </div>}

    {loading && <div role="status" aria-live="polite" className="loading-panel flex min-w-0 items-center justify-center gap-3 rounded-2xl bg-white p-[clamp(1rem,5vw,1.5rem)] text-[#4a154b] shadow-sm"><span className="loading-spinner shrink-0" aria-hidden="true" /><span className="min-w-0 break-words font-semibold">TJ 곡 정보를 찾고 있어요</span></div>}
    {error && <div role="alert" className="result-enter flex min-w-0 flex-wrap items-center justify-between gap-3 rounded-2xl border border-orange-100 bg-white p-4 text-left text-orange-800 shadow-sm">
      <p className="min-w-0 flex-1 break-words text-sm font-semibold [overflow-wrap:anywhere]">{error}</p>
      <button type="button" onClick={() => void search.refetch()} className="min-h-11 shrink-0 rounded-full bg-[#4a154b] px-5 text-sm font-bold text-white shadow-sm transition hover:bg-[#611f69]">다시 시도</button>
    </div>}
    {result && activeQuery?.searchType === "0" && (visibleSections.length > 0
      ? <div key={queryToUrl(activeQuery)} className="result-enter grid min-w-0 gap-[clamp(1.75rem,8vw,3.5rem)]">{visibleSections.map((section) => <section key={section.type} className="grid min-w-0 gap-3">
        <div className="flex min-w-0 flex-wrap items-center justify-between gap-2">
          <h2 className="flex min-w-0 flex-wrap items-center gap-2 text-[clamp(1.35rem,5.5vw,2.1rem)] font-bold leading-tight">{section.label}<span className="shrink-0 whitespace-nowrap rounded-full border border-purple-100 bg-[#f9f0ff] px-2.5 py-1 text-xs font-bold text-[#4a154b] tabular-nums">{section.songs.length}곡</span></h2>
          <button type="button" onClick={() => handleMore(section.type)} className="min-h-10 shrink-0 rounded-full border border-purple-200 bg-white px-4 text-sm font-bold text-[#4a154b] shadow-sm transition hover:bg-[#f9f0ff]">더 보기 →</button>
        </div>
        <SongList songs={section.songs} keyword={keyword} />
      </section>)}</div>
      : <EmptyResults />)}
    {result && activeQuery && activeQuery.searchType !== "0" && <div key={queryToUrl(activeQuery)} className="result-enter grid min-w-0 gap-4">
      <span className="inline-flex w-fit shrink-0 items-center whitespace-nowrap rounded-full border border-purple-100 bg-[#f9f0ff] px-3 py-1.5 text-sm font-bold text-[#4a154b] tabular-nums">총 {result.parsed}곡</span>
      <SongList songs={result.songs} keyword={keyword} />
      {result.songs.length > 0 && search.hasNextPage && <button type="button" disabled={search.isFetchingNextPage} onClick={() => void search.fetchNextPage()} className="mx-auto flex min-h-12 w-full max-w-sm items-center justify-center gap-2 rounded-full border border-purple-200 bg-white px-5 font-bold text-[#4a154b] shadow-sm transition hover:bg-[#f9f0ff] disabled:opacity-60">{search.isFetchingNextPage ? <><span className="loading-spinner" aria-hidden="true" />검색 결과를 더 불러오는 중…</> : "검색 결과 더 불러오기"}</button>}
    </div>}
  </section>;
}
