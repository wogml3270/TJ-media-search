"use client";

import { useInfiniteQuery } from "@tanstack/react-query";
import { type FormEvent, type ReactNode, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { badgeLabel, formatCredit, NATION_FILTERS } from "@/lib/format-song";
import { topSetlistArtists } from "@/lib/setlist-artists";
import { DEFAULT_SONG_SORT, sortFromQuery, sortToUrlValue, type SongSort } from "@/lib/song-sort";
import type { ViewMode } from "@/lib/view-mode";
import { ScrollToTopButton } from "./scroll-to-top-button";
import { SetlistButton } from "./setlist-button";
import { useSetlist } from "./setlist-provider";
import { SongCreditDetails } from "./song-credit-details";
import { SongResultsSkeleton } from "./song-skeletons";
import { SortToggle } from "./sort-toggle";
import { TjNumberBadge } from "./tj-number-badge";
import { ViewModeToggle } from "./view-mode-toggle";
import { useSongCardModal } from "./use-song-card";
import { useViewMode } from "./view-mode-provider";

type NationType = "ALL" | "KOR" | "ENG" | "JPN";
type SearchType = "0" | "1" | "2" | "4" | "8" | "16";

interface SearchQuery {
  nationType: NationType;
  searchType: SearchType;
  searchText: string;
  page: number;
  pageSize: number;
  exactMatch: boolean;
  sort: SongSort;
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
  total?: number;
  sortCapped?: boolean;
}

const DEFAULT_QUERY: SearchQuery = {
  nationType: "ALL", searchType: "0", searchText: "", page: 1, pageSize: 30, exactMatch: false, sort: DEFAULT_SONG_SORT,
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
    sort: sortFromQuery(params.get("sort")),
  };
}

/** 검색 상태를 공유 및 뒤로가기가 가능한 URL로 변환한다. 기본값(최신순)은 sort를 붙이지 않는다. */
export function queryToUrl(query: SearchQuery): string {
  const params = new URLSearchParams({
    q: query.searchText, nation: query.nationType, type: query.searchType,
    page: String(query.page), size: String(query.pageSize),
  });
  if (query.exactMatch) params.set("exact", "1");
  const sortValue = sortToUrlValue(query.sort);
  if (sortValue) params.set("sort", sortValue);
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

/** 그리드 보기에서 쓰는 2열 컴팩트 검색 결과 카드다. */
function SearchGridCard({ song, keyword }: { song: SongPreview; keyword: string }) {
  const { open, setOpen, cardProps } = useSongCardModal();
  return <li {...cardProps} className="result-card card-enter flex min-w-0 cursor-pointer flex-col gap-[clamp(0.35rem,1.6vw,0.5rem)] rounded-2xl bg-white p-[clamp(0.55rem,2.5vw,0.85rem)] text-left shadow-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#4a154b]">
    <h3 className="min-w-0 break-words text-[clamp(0.8rem,3.3vw,0.95rem)] font-bold leading-snug [overflow-wrap:anywhere]">{highlightText(song.title, keyword)}</h3>
    <p className="min-w-0 break-words text-[clamp(0.64rem,2.6vw,0.75rem)] text-stone-600 [overflow-wrap:anywhere]">{highlightText(song.artist, keyword)}</p>
    {song.badges.length > 0 && <div className="flex min-w-0 flex-wrap gap-1">{song.badges.map((badge) => <span key={badge} className="max-w-full rounded-full bg-purple-100 px-2 py-0.5 text-[10px] font-bold leading-tight text-[#4a154b] [overflow-wrap:anywhere]">{badgeLabel(badge)}</span>)}</div>}
    <div className="mt-auto flex min-w-0 items-center justify-between gap-1 pt-0.5">
      <TjNumberBadge song={song} open={open} onOpenChange={setOpen} />
      <SetlistButton song={song} compact />
    </div>
    <SongCreditDetails lyricist={song.lyricist} composer={song.composer} renderCredit={(credit) => highlightText(credit, keyword)} />
  </li>;
}

/** 모바일 리스트 보기에서 쓰는 검색 결과 카드다. 카드 아무 곳이나 누르면 TJ 번호 모달이 열린다. */
function SearchListCard({ song, keyword }: { song: SongPreview; keyword: string }) {
  const { open, setOpen, cardProps } = useSongCardModal();
  return <li {...cardProps} className="result-card card-enter grid min-w-0 cursor-pointer gap-[clamp(0.45rem,2vw,0.65rem)] rounded-2xl bg-white p-[clamp(0.65rem,3vw,1rem)] text-left shadow-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#4a154b]">
    <div className="flex min-w-0 items-start justify-between gap-2">
      <h3 className="min-w-0 flex-1 break-words text-[clamp(0.9rem,3.8vw,1.05rem)] font-bold leading-snug [overflow-wrap:anywhere]">{highlightText(song.title, keyword)}</h3>
      <TjNumberBadge song={song} open={open} onOpenChange={setOpen} />
    </div>
    <div className="flex min-w-0 items-center justify-between gap-2">
      <p className="min-w-0 flex-1 break-words text-[clamp(0.72rem,3vw,0.875rem)] text-stone-600 [overflow-wrap:anywhere]">{highlightText(song.artist, keyword)}</p>
      <SetlistButton song={song} compact />
    </div>
    {song.badges.length > 0 && <div className="flex min-w-0 flex-wrap gap-1.5">{song.badges.map((badge) => <span key={badge} className="rounded-full bg-purple-100 px-2.5 py-1 text-xs font-bold text-[#4a154b]">{badgeLabel(badge)}</span>)}</div>}
    <SongCreditDetails lyricist={song.lyricist} composer={song.composer} renderCredit={(credit) => highlightText(credit, keyword)} />
  </li>;
}

/** 모바일 카드·데스크톱 표(리스트형)와 2~4열 그리드를 각각 렌더링한다. */
function SongList({ songs, keyword, viewMode }: { songs: SongPreview[]; keyword: string; viewMode: ViewMode }) {
  if (songs.length === 0) return <p className="rounded-2xl bg-white p-6 text-center text-stone-500 shadow-sm">일치하는 결과가 없습니다.</p>;

  if (viewMode === "grid") return <ul className="grid min-w-0 grid-cols-2 gap-[clamp(0.4rem,2.2vw,0.75rem)] sm:grid-cols-3">
    {songs.map((song) => <SearchGridCard key={song.tj_number} song={song} keyword={keyword} />)}
  </ul>;

  return <>
    <ul className="grid min-w-0 gap-[clamp(0.4rem,2vw,0.75rem)] md:hidden">
      {songs.map((song) => <SearchListCard key={song.tj_number} song={song} keyword={keyword} />)}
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
    <span className="flex size-[clamp(2.25rem,9.5vw,3rem)] items-center justify-center rounded-full bg-[#f9f0ff] text-[clamp(1rem,4.4vw,1.25rem)] text-[#4a154b]" aria-hidden="true">?</span>
    <p className="font-bold text-stone-700">일치하는 결과가 없어요.</p>
    <p className="text-[clamp(0.72rem,3vw,0.875rem)] text-stone-500">검색 기준을 넓히거나 다른 검색어로 다시 찾아보세요.</p>
  </div>;
}

/** URL과 동기화된 모바일 퍼스트 TJ 검색 화면이다. */
export function SongSearch() {
  const { songs: setlistSongs } = useSetlist();
  const { viewMode } = useViewMode();
  const [form, setForm] = useState(DEFAULT_QUERY);
  const [activeQuery, setActiveQuery] = useState<SearchQuery | null>(null);
  const [searchFormVisible, setSearchFormVisible] = useState(true);
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);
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

  /** 최근 검색어 대신 셋리스트에 담긴 가수 빈도 상위 최대 6명을 원탭 칩으로 보여준다. */
  const setlistArtists = useMemo(() => topSetlistArtists(setlistSongs, 6), [setlistSongs]);

  /** 사용자가 실행한 검색을 실제 검색에 반영하고 URL을 기록한다. */
  function submitSearch(query: SearchQuery) {
    const normalizedQuery = { ...query, searchText: query.searchText.trim(), page: 1 };
    if (!normalizedQuery.searchText) return;
    runSearch(normalizedQuery);
    setMobileDrawerOpen(false);
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) { event.preventDefault(); submitSearch(form); }
  function handleReset() { window.history.pushState({}, "", window.location.pathname); setForm(DEFAULT_QUERY); setAdvancedOpenState(null); setActiveQuery(null); setMobileDrawerOpen(false); }
  function updateForm<K extends keyof SearchQuery>(key: K, value: SearchQuery[K]) { setForm((current) => ({ ...current, [key]: value })); }
  /** 검색 결과가 있으면 정렬을 즉시 다시 조회하고, 없으면 다음 검색에 쓸 정렬만 바꾼다. */
  function changeSort(nextSort: SongSort) {
    if (nextSort === (activeQuery?.sort ?? form.sort)) return;
    setForm((current) => ({ ...current, sort: nextSort }));
    if (activeQuery) runSearch({ ...activeQuery, sort: nextSort, page: 1 });
  }
  function handleMore(searchType: "1" | "2" | "4" | "8" | "16") { if (activeQuery) runSearch({ ...activeQuery, searchType, page: 1 }); }
  /** 셋리스트 가수 칩을 탭하면 그 가수의 곡을 가수명 기준으로 바로 검색한다. */
  function handleArtistChip(artist: string) {
    submitSearch({ ...DEFAULT_QUERY, searchType: "2", searchText: artist, page: 1 });
  }

  const keyword = activeQuery?.searchText ?? "";
  const visibleSections = result?.sections?.filter((section) => section.songs.length > 0) ?? [];
  const hasResettableState = activeQuery !== null
    || form.nationType !== DEFAULT_QUERY.nationType
    || form.searchType !== DEFAULT_QUERY.searchType
    || form.searchText !== DEFAULT_QUERY.searchText
    || form.exactMatch !== DEFAULT_QUERY.exactMatch
    || form.sort !== DEFAULT_QUERY.sort;
  const advancedActive = form.nationType !== "ALL" || form.searchType !== "0" || form.exactMatch;
  const advancedOpen = advancedOpenState ?? advancedActive;
  const showArtistSuggestions = form.searchText.trim() === "" && activeQuery === null && setlistArtists.length > 0;
  const selectClassName = "min-h-[clamp(2.2rem,9vw,2.75rem)] w-full min-w-0 rounded-lg border border-stone-300 bg-white px-3 text-[clamp(0.78rem,3.2vw,0.875rem)] font-normal outline-none focus:border-[#4a154b] focus:ring-2 focus:ring-purple-100";

  /** 원본 폼과 모바일 드로어가 동일한 검색 조건 UI를 공유한다. */
  const renderSearchFields = (owner: "primary" | "drawer") => <div className="grid min-w-0 gap-[clamp(0.5rem,2.2vw,0.75rem)]">
    <div className="grid min-w-0 gap-1 text-left text-[clamp(0.72rem,3vw,0.875rem)] font-bold">
      <div className="flex min-w-0 items-center justify-between gap-2">
        <label htmlFor={`search-input-${owner}`}>검색어</label>
        {hasResettableState && <button type="button" onClick={handleReset} disabled={loading} aria-label="검색 조건 초기화" className="shrink-0 whitespace-nowrap rounded-full px-1 py-0.5 text-[clamp(0.6rem,2.45vw,0.72rem)] font-semibold leading-none text-stone-400 transition hover:text-[#4a154b] hover:underline disabled:opacity-50">검색 조건 초기화</button>}
      </div>
      <div className="relative min-w-0">
        <input
          id={`search-input-${owner}`}
          value={form.searchText}
          onChange={(event) => updateForm("searchText", event.target.value)}
          type="search"
          placeholder="곡 제목, 가수, 작사가 또는 작곡가"
          maxLength={100}
          required
          autoComplete="off"
          className="min-h-[clamp(2.5rem,10.4vw,2.875rem)] w-full min-w-0 rounded-xl border border-stone-300 bg-white pl-[clamp(0.7rem,3vw,0.95rem)] pr-[clamp(2.6rem,10.6vw,3.15rem)] text-[clamp(0.86rem,3.6vw,1.05rem)] font-normal outline-none focus:border-[#4a154b] focus:ring-2 focus:ring-purple-100"
        />
        <span className="absolute inset-y-0 right-[clamp(0.25rem,1.2vw,0.35rem)] flex items-center">
          <button
            type="submit"
            disabled={loading}
            aria-label="검색"
            className="flex size-[clamp(2rem,8.4vw,2.35rem)] shrink-0 items-center justify-center rounded-[0.7rem] bg-[#4a154b] text-white shadow-sm transition active:scale-95 disabled:opacity-60"
          >
            {loading
              ? <span className="loading-spinner on-dark" aria-hidden="true" />
              : <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" className="size-[clamp(1rem,4vw,1.15rem)]" aria-hidden="true"><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></svg>}
          </button>
        </span>
      </div>
    </div>

    <div className="flex min-w-0 flex-nowrap items-center justify-between gap-2">
      <button type="button" aria-expanded={advancedOpen} aria-controls={`advanced-filters-${owner}`} onClick={() => setAdvancedOpenState(!advancedOpen)} className={`inline-flex min-h-[clamp(2rem,8.4vw,2.4rem)] min-w-0 shrink items-center gap-1.5 whitespace-nowrap rounded-full border px-[clamp(0.55rem,2.4vw,0.9rem)] text-[clamp(0.68rem,2.8vw,0.84rem)] font-bold transition-colors ${advancedOpen || advancedActive ? "border-[#4a154b]/30 bg-[#f9f0ff] text-[#4a154b]" : "border-stone-200 bg-white text-stone-600 hover:bg-[#f9f0ff] hover:text-[#4a154b]"}`}>
        상세 필터
        {advancedActive && <span className="rounded-full bg-[#4a154b] px-2 py-0.5 text-[11px] font-bold leading-none text-white">적용됨</span>}
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" className={`size-4 shrink-0 transition-transform duration-200 ${advancedOpen ? "rotate-180" : ""}`} aria-hidden="true"><path d="m6 9 6 6 6-6" /></svg>
      </button>
      <SortToggle value={activeQuery?.sort ?? form.sort} onChange={changeSort} />
    </div>

    {advancedOpen && <div id={`advanced-filters-${owner}`} className="grid min-w-0 gap-[clamp(0.5rem,2.2vw,0.75rem)] rounded-2xl bg-[#f4ede4]/70 p-[clamp(0.6rem,2.8vw,0.75rem)] text-left">
      <div className="flex min-w-0 items-center gap-2">
        <span id={`nation-label-${owner}`} className="shrink-0 text-[clamp(0.72rem,3vw,0.875rem)] font-bold">국가</span>
        <div role="radiogroup" aria-labelledby={`nation-label-${owner}`} className="h-scroll -mx-1 min-w-0 flex-1 gap-1.5 px-1 py-0.5">
          {NATION_FILTERS.map((filter) => <button key={filter.value} type="button" role="radio" aria-checked={form.nationType === filter.value} onClick={() => updateForm("nationType", filter.value)} className={`min-h-[clamp(1.9rem,8vw,2.4rem)] shrink-0 whitespace-nowrap rounded-full px-[clamp(0.6rem,2.6vw,0.9rem)] text-[clamp(0.68rem,2.8vw,0.84rem)] font-bold transition-colors ${form.nationType === filter.value ? "bg-[#4a154b] text-white shadow-sm" : "border border-stone-200 bg-white text-stone-600 hover:bg-[#f9f0ff] hover:text-[#4a154b]"}`}>{filter.label}</button>)}
        </div>
      </div>
      <div className="grid min-w-0 gap-[clamp(0.5rem,2.2vw,0.75rem)] sm:grid-cols-2 sm:items-end">
        <label className="grid min-w-0 gap-1.5 text-[clamp(0.72rem,3vw,0.875rem)] font-bold">검색 기준<select value={form.searchType} onChange={(event) => updateForm("searchType", event.target.value as SearchType)} className={selectClassName}>{SEARCH_TYPE_OPTIONS.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}</select></label>
        <label className="flex min-h-[clamp(2.2rem,9vw,2.75rem)] min-w-0 items-center gap-2 self-end whitespace-nowrap text-[clamp(0.72rem,3vw,0.875rem)]"><input checked={form.exactMatch} onChange={(event) => updateForm("exactMatch", event.target.checked)} type="checkbox" className="size-5 shrink-0 accent-[#4a154b]" /> 정확히 일치</label>
      </div>
    </div>}
  </div>;

  return <section className="grid w-full min-w-0 gap-[clamp(0.75rem,3vw,1.25rem)]">
    <form ref={searchFormRef} onSubmit={handleSubmit} className="min-w-0 rounded-[clamp(0.85rem,3.5vw,1.15rem)] border border-white/70 bg-white p-[clamp(0.75rem,3.5vw,1.25rem)] shadow-sm md:sticky md:top-2 md:z-30 md:self-start md:bg-white/95 md:shadow-lg md:backdrop-blur-md">
      {renderSearchFields("primary")}
    </form>

    {showArtistSuggestions && <div className="grid min-w-0 gap-1.5 text-left">
      <p className="text-[clamp(0.65rem,2.6vw,0.75rem)] font-bold tracking-wide text-stone-500">내 셋리스트 가수</p>
      <div className="h-scroll -mx-1 gap-1.5 px-1 pb-0.5">
        {setlistArtists.map((artist) => <button
          key={artist}
          type="button"
          onClick={() => handleArtistChip(artist)}
          aria-label={`${artist} 가수의 곡 검색`}
          className="inline-flex min-h-[clamp(2rem,8.4vw,2.5rem)] max-w-[70vw] shrink-0 items-center gap-1.5 rounded-full border border-purple-200 bg-white px-[clamp(0.65rem,2.8vw,0.9rem)] text-[clamp(0.7rem,2.9vw,0.875rem)] font-bold text-[#4a154b] shadow-sm transition hover:bg-[#f9f0ff] active:scale-95"
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" className="size-3.5 shrink-0" aria-hidden="true"><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></svg>
          <span className="min-w-0 truncate">{artist}</span>
        </button>)}
      </div>
    </div>}

    {!searchFormVisible && mobileDrawerOpen && <button type="button" aria-label="검색 모달 닫기" onClick={() => setMobileDrawerOpen(false)} className="fixed inset-0 z-40 bg-stone-950/30 backdrop-blur-[2px] md:hidden" />}
    {!searchFormVisible && <div className={`mobile-search-sheet md:hidden ${mobileDrawerOpen ? "is-open" : ""}`}>
      <form onSubmit={handleSubmit} className="max-h-[calc(100dvh-4rem)] min-w-0 overflow-y-auto rounded-b-2xl bg-white p-4 shadow-2xl">{renderSearchFields("drawer")}</form>
      <button type="button" aria-expanded={mobileDrawerOpen} aria-label={mobileDrawerOpen ? "검색창 닫기" : "검색창 열기"} onClick={() => setMobileDrawerOpen((open) => !open)} className="mx-auto flex h-7 items-center justify-center gap-1 rounded-b-2xl border border-t-0 border-white/15 bg-[#4a154b]/85 px-3.5 text-[11px] font-bold tracking-wide text-white/95 shadow-[0_4px_14px_rgb(74_21_75/0.22)] backdrop-blur-md transition active:scale-95">
        <span>검색창</span>
        <svg className={`size-3.5 transition-transform duration-300 ${mobileDrawerOpen ? "rotate-180" : ""}`} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6" /></svg>
      </button>
    </div>}

    {activeQuery && loading && !result && <SongResultsSkeleton viewMode={viewMode} kind="search" label="TJ 곡 정보를 찾고 있어요" />}
    {error && <div role="alert" className="result-enter flex min-w-0 flex-wrap items-center justify-between gap-3 rounded-2xl border border-orange-100 bg-white p-4 text-left text-orange-800 shadow-sm">
      <p className="min-w-0 flex-1 break-words text-sm font-semibold [overflow-wrap:anywhere]">{error}</p>
      <button type="button" onClick={() => void search.refetch()} className="min-h-11 shrink-0 rounded-full bg-[#4a154b] px-5 text-sm font-bold text-white shadow-sm transition hover:bg-[#611f69]">다시 시도</button>
    </div>}
    {result && activeQuery && <div className={`flex min-w-0 flex-nowrap items-center gap-2 ${activeQuery.searchType === "0" ? "justify-end" : "justify-between"}`}>
      {activeQuery.searchType !== "0" && <span className="inline-flex w-fit shrink-0 items-center whitespace-nowrap rounded-full border border-purple-100 bg-[#f9f0ff] px-[clamp(0.5rem,2.4vw,0.75rem)] py-1 text-[clamp(0.65rem,2.8vw,0.85rem)] font-bold text-[#4a154b] tabular-nums">총 {result.total ?? result.parsed}곡</span>}
      <ViewModeToggle />
    </div>}
    {result && activeQuery?.sort === "title" && result.sortCapped && <p className="min-w-0 rounded-2xl border border-purple-100 bg-white/80 p-3 text-center text-[clamp(0.68rem,2.8vw,0.8rem)] font-semibold text-stone-600 [overflow-wrap:anywhere]">검색 결과가 많아 가나다순은 최신곡부터 5000곡까지 정렬해 보여줘요. 검색어를 좁히면 전체 순서를 볼 수 있어요.</p>}
    {result && activeQuery?.searchType === "0" && (visibleSections.length > 0
      ? <div key={queryToUrl(activeQuery)} className="result-enter grid min-w-0 gap-[clamp(1.25rem,5vw,2.5rem)]">{visibleSections.map((section) => <section key={section.type} className="grid min-w-0 gap-[clamp(0.5rem,2.2vw,0.75rem)]">
        <div className="flex min-w-0 flex-nowrap items-center justify-between gap-2">
          <h2 className="flex min-w-0 items-center gap-2 text-[clamp(1.05rem,4.4vw,1.5rem)] font-bold leading-tight whitespace-nowrap">{section.label}<span className="shrink-0 whitespace-nowrap rounded-full border border-purple-100 bg-[#f9f0ff] px-2 py-0.5 text-[clamp(0.62rem,2.6vw,0.75rem)] font-bold text-[#4a154b] tabular-nums">{section.songs.length}곡</span></h2>
          <button type="button" onClick={() => handleMore(section.type)} className="min-h-[clamp(2rem,8.5vw,2.5rem)] shrink-0 whitespace-nowrap rounded-full border border-purple-200 bg-white px-[clamp(0.6rem,2.6vw,1rem)] text-[clamp(0.68rem,2.8vw,0.875rem)] font-bold text-[#4a154b] shadow-sm transition hover:bg-[#f9f0ff]">더 보기 →</button>
        </div>
        <SongList songs={section.songs} keyword={keyword} viewMode={viewMode} />
      </section>)}</div>
      : <EmptyResults />)}
    {result && activeQuery && activeQuery.searchType !== "0" && <div key={queryToUrl(activeQuery)} className="result-enter grid min-w-0 gap-[clamp(0.75rem,3vw,1rem)]">
      <SongList songs={result.songs} keyword={keyword} viewMode={viewMode} />
      {search.isFetchingNextPage && <SongResultsSkeleton viewMode={viewMode} kind="search" label="검색 결과를 더 불러오는 중…" count={viewMode === "grid" ? 3 : 2} tableRows={2} className="opacity-80" />}
      {result.songs.length > 0 && search.hasNextPage && <button type="button" disabled={search.isFetchingNextPage} onClick={() => void search.fetchNextPage()} className="mx-auto flex min-h-[clamp(2.5rem,10.5vw,2.75rem)] w-full max-w-sm items-center justify-center gap-2 rounded-full border border-purple-200 bg-white px-5 text-[clamp(0.78rem,3.2vw,0.95rem)] font-bold text-[#4a154b] shadow-sm transition hover:bg-[#f9f0ff] disabled:opacity-60">{search.isFetchingNextPage ? <><span className="loading-spinner" aria-hidden="true" />검색 결과를 더 불러오는 중…</> : "검색 결과 더 불러오기"}</button>}
    </div>}
    <ScrollToTopButton />
  </section>;
}
