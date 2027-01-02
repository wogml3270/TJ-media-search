"use client";

import { SONG_SORT_FILTERS, type SongSort } from "@/lib/song-sort";

/** 최신순·가나다순을 전환하는 세그먼트형 정렬 토글이다. 노래 검색과 이달의 신곡 필터에 공통으로 쓴다. */
export function SortToggle({ value, onChange, className = "" }: {
  value: SongSort;
  onChange: (sort: SongSort) => void;
  className?: string;
}) {
  return <div role="radiogroup" aria-label="정렬" className={`inline-flex shrink-0 items-center gap-0.5 rounded-full border border-stone-200 bg-white p-0.5 shadow-sm ${className}`}>
    {SONG_SORT_FILTERS.map((option) => {
      const active = value === option.value;
      return <button
        key={option.value}
        type="button"
        role="radio"
        aria-checked={active}
        onClick={() => onChange(option.value)}
        className={`inline-flex min-h-[clamp(1.85rem,7.6vw,2.15rem)] shrink-0 items-center whitespace-nowrap rounded-full px-[clamp(0.5rem,2.2vw,0.8rem)] text-[clamp(0.66rem,2.7vw,0.82rem)] font-bold leading-none transition-colors ${active ? "bg-[#4a154b] text-white shadow-sm" : "text-stone-500 hover:text-[#4a154b]"}`}
      >{option.label}</button>;
    })}
  </div>;
}
