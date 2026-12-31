"use client";

import { useEffect, useRef, useState } from "react";
import { type AppView, VIEW_TABS, viewFromUrl, viewToUrl } from "@/lib/app-view";
import { LatestSongs } from "./latest-songs";
import { MySetlist } from "./my-setlist";
import { SongSearch } from "./song-search";

export type View = AppView;
export { viewFromUrl };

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
    const nextUrl = nextView === "search" ? lastSearchUrl.current : viewToUrl(nextView);
    window.history.pushState({}, "", nextUrl);
    setView(nextView);
  }

  return <div className="mt-[clamp(0.6rem,2.6vw,1rem)] grid w-full min-w-0 gap-[clamp(0.75rem,3vw,1.25rem)]">
    <nav aria-label="노래 콘텐츠" className="mx-auto grid w-full min-w-0 max-w-lg grid-cols-3 gap-1 rounded-full bg-white/75 p-1 shadow-sm backdrop-blur">
      {VIEW_TABS.map((tab) => <button
        key={tab.view}
        type="button"
        aria-current={view === tab.view ? "page" : undefined}
        onClick={() => changeView(tab.view)}
        className={`min-h-[clamp(2.375rem,9.6vw,2.75rem)] min-w-0 overflow-hidden rounded-full px-1 text-[clamp(0.78rem,3.35vw,0.95rem)] font-bold leading-none tracking-tight whitespace-nowrap transition-colors sm:px-3 ${view === tab.view ? "bg-[#4a154b] text-white shadow-md" : "text-stone-500 hover:text-[#4a154b]"}`}
      >{tab.label}</button>)}
    </nav>
    <div className="grid min-w-0 w-full">
      {view === "search" ? <SongSearch /> : view === "latest" ? <LatestSongs /> : <MySetlist onNavigateView={changeView} />}
    </div>
  </div>;
}
