"use client";

import { useEffect, useRef, useState } from "react";
import { LatestSongs } from "./latest-songs";
import { MySetlist } from "./my-setlist";
import { SongSearch } from "./song-search";

export type View = "search" | "latest" | "setlist";

const TABS: Array<{ view: View; label: string }> = [
  { view: "setlist", label: "내 셋리스트" },
  { view: "search", label: "노래 검색" },
  { view: "latest", label: "이달의 신곡" },
];

/**
 * URL의 view·q 값을 화면 탭 상태로 변환한다.
 * view가 없으면 기본 화면인 내 셋리스트를 열고, ?q= 검색 공유 URL은 검색 탭을 연다.
 */
export function viewFromUrl(search: string): View {
  const params = new URLSearchParams(search);
  const view = params.get("view");
  if (view === "latest" || view === "search" || view === "setlist") return view;
  if (params.get("q")?.trim()) return "search";
  return "setlist";
}

/** 검색·신곡·셋리스트를 URL 뒤로가기와 함께 전환하는 최상위 탭이다. */
export function SongExplorer() {
  const [view, setView] = useState<View>("setlist");
  const lastSearchUrl = useRef("/?view=search");

  useEffect(() => {
    const restore = () => {
      const nextView = viewFromUrl(window.location.search);
      setView(nextView);
      if (nextView === "search") lastSearchUrl.current = `${window.location.pathname}${window.location.search}`;
    };
    restore();
    window.addEventListener("popstate", restore);
    return () => window.removeEventListener("popstate", restore);
  }, []);

  /** 탭을 바꾸면서 검색 URL을 보존해 다시 돌아왔을 때 기존 결과를 복원한다. */
  function changeView(nextView: View) {
    if (nextView === view) return;
    if (view === "search") lastSearchUrl.current = `${window.location.pathname}${window.location.search}`;
    const nextUrl = nextView === "search" ? lastSearchUrl.current : `${window.location.pathname}?view=${nextView}`;
    window.history.pushState({}, "", nextUrl);
    setView(nextView);
  }

  return <div className="mt-[clamp(1.25rem,6vw,2rem)] grid w-full min-w-0 max-w-5xl gap-[clamp(1rem,4vw,1.5rem)]">
    <nav aria-label="노래 콘텐츠" className="mx-auto grid w-full min-w-0 max-w-xl grid-cols-3 gap-1 rounded-full bg-white/75 p-1.5 shadow-sm backdrop-blur">
      {TABS.map((tab) => <button
        key={tab.view}
        type="button"
        aria-current={view === tab.view ? "page" : undefined}
        onClick={() => changeView(tab.view)}
        className={`min-h-11 min-w-0 whitespace-nowrap rounded-full px-1.5 text-sm font-bold transition-colors sm:px-4 sm:text-base ${view === tab.view ? "bg-[#4a154b] text-white shadow-md" : "text-stone-500 hover:text-[#4a154b]"}`}
      >{tab.label}</button>)}
    </nav>
    <div className="grid min-w-0 w-full">
      {view === "search" ? <SongSearch /> : view === "latest" ? <LatestSongs /> : <MySetlist />}
    </div>
  </div>;
}
