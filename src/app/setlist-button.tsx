"use client";

import type { SetlistSong } from "@/lib/setlist-storage";
import { useSetlist } from "./setlist-provider";

/** 검색 결과 한 곡을 현재 사용자의 저장소에 추가하거나 제거한다. */
export function SetlistButton({ song, compact = false }: { song: SetlistSong; compact?: boolean }) {
  const { songs, addSong, removeSong } = useSetlist();
  const saved = songs.some((item) => item.tj_number === song.tj_number);

  return <button
    type="button"
    aria-pressed={saved}
    aria-label={`${song.title} 셋리스트 ${saved ? "제거" : "추가"}`}
    onClick={() => void (saved ? removeSong(song.tj_number) : addSong(song))}
    className={`shrink-0 rounded-full border font-bold transition active:scale-95 ${compact ? "min-h-8 px-2.5 text-xs" : "min-h-10 px-3 text-sm"} ${saved ? "border-[#4a154b] bg-[#4a154b] text-white" : "border-purple-200 bg-purple-50 text-[#4a154b] hover:bg-purple-100"}`}
  >{saved ? "✓" : "+"}</button>;
}
