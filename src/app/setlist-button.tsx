"use client";

import type { SetlistSong } from "@/lib/setlist-storage";
import { useSetlist } from "./setlist-provider";

/** 검색 결과 한 곡을 현재 사용자의 저장소에 추가하거나 제거한다. */
export function SetlistButton({ song, compact = false }: { song: SetlistSong; compact?: boolean }) {
  const { songs, addSong, removeSong } = useSetlist();
  const saved = songs.some((item) => item.tj_number === song.tj_number);

  const tooltip = saved ? "내 셋리스트에서 제거" : "내 셋리스트에 추가";
  return <span className="group/setlist relative inline-flex shrink-0">
    <button
      type="button"
      aria-pressed={saved}
      aria-label={`${song.title} 셋리스트 ${saved ? "제거" : "추가"}`}
      onClick={(event) => { event.stopPropagation(); void (saved ? removeSong(song.tj_number) : addSong(song)); }}
      className={`inline-flex shrink-0 items-center justify-center rounded-full border font-bold leading-none transition active:scale-95 ${compact ? "min-h-[clamp(2rem,8.4vw,2.25rem)] min-w-[clamp(2rem,8.4vw,2.25rem)] px-[clamp(0.5rem,2.1vw,0.75rem)] text-[clamp(0.75rem,3vw,0.875rem)]" : "min-h-11 min-w-11 px-4 text-base"} ${saved ? "border-[#4a154b] bg-[#4a154b] text-white shadow-sm" : "border-purple-200 bg-[#f9f0ff] text-[#4a154b] hover:bg-purple-100"}`}
    >{saved ? "✓" : "+"}</button>
    <span role="tooltip" className="pointer-events-none absolute bottom-[calc(100%+0.55rem)] right-0 z-50 hidden w-max max-w-44 rounded-lg bg-stone-900 px-2.5 py-1.5 text-xs font-medium text-white opacity-0 shadow-lg transition-opacity after:absolute after:right-3 after:top-full after:border-4 after:border-transparent after:border-t-stone-900 group-hover/setlist:opacity-100 group-focus-visible/setlist:opacity-100 md:block">{tooltip}</span>
  </span>;
}
