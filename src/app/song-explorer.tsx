"use client";

import { useEffect, useRef, useState } from "react";
import { LatestSongs } from "./latest-songs";
import { MySetlist } from "./my-setlist";
import { SongSearch } from "./song-search";

type View = "search" | "latest" | "setlist";

/** URL의 view 값을 화면 탭 상태로 변환한다. */
function viewFromUrl(): View {
  const view = new URLSearchParams(window.location.search).get("view");
  return view === "latest" || view === "setlist" ? view : "search";
}

/** 검색과 이달의 신곡을 URL 뒤로가기와 함께 전환하는 최상위 탭이다. */
export function SongExplorer() {
  const [view, setView] = useState<View>("search");
  const lastSearchUrl = useRef("/");

  useEffect(() => {
    const restore = () => {
      const nextView = viewFromUrl();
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

  return <div className="mt-[clamp(1.25rem,6vw,2rem)] grid w-full max-w-5xl gap-[clamp(1rem,4vw,1.5rem)]">
    <nav aria-label="노래 콘텐츠" className="mx-auto grid w-full max-w-xl grid-cols-3 rounded-full whitespace-nowrap bg-white/70 p-1.5 shadow-sm backdrop-blur">
      <button type="button" aria-current={view === "search" ? "page" : undefined} onClick={() => changeView("search")} className={`min-h-11 rounded-full px-2 font-bold transition-colors ${view === "search" ? "bg-[#4a154b] text-white shadow-md" : "text-stone-500 hover:text-[#4a154b]"}`}>노래 검색</button>
      <button type="button" aria-current={view === "latest" ? "page" : undefined} onClick={() => changeView("latest")} className={`min-h-11 rounded-full px-2 font-bold transition-colors ${view === "latest" ? "bg-[#4a154b] text-white shadow-md" : "text-stone-500 hover:text-[#4a154b]"}`}>이달의 신곡</button>
      <button type="button" aria-current={view === "setlist" ? "page" : undefined} onClick={() => changeView("setlist")} className={`min-h-11 rounded-full px-2 font-bold transition-colors ${view === "setlist" ? "bg-[#4a154b] text-white shadow-md" : "text-stone-500 hover:text-[#4a154b]"}`}>내 셋리스트</button>
    </nav>
    {view === "search" ? <SongSearch /> : view === "latest" ? <LatestSongs /> : <MySetlist />}
  </div>;
}
