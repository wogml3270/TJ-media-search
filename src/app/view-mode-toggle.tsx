"use client";

import { useViewMode } from "./view-mode-provider";

/** 리스트형·그리드형 보기 전환에 쓰는 아이콘 전용 세그먼트 토글이다. */
export function ViewModeToggle({ className = "" }: { className?: string }) {
  const { viewMode, setViewMode } = useViewMode();
  const options = [
    { value: "list" as const, label: "리스트", ariaLabel: "리스트형으로 보기" },
    { value: "grid" as const, label: "그리드", ariaLabel: "그리드형으로 보기" },
  ];
  return <div role="group" aria-label="보기 방식" className={`inline-flex shrink-0 items-center gap-0.5 rounded-full border border-stone-200 bg-white p-0.5 shadow-sm ${className}`}>
    {options.map((option) => {
      const active = viewMode === option.value;
      return <button
        key={option.value}
        type="button"
        aria-pressed={active}
        aria-label={option.ariaLabel}
        title={option.label}
        onClick={() => setViewMode(option.value)}
        className={`inline-flex size-[clamp(1.85rem,7.6vw,2.1rem)] shrink-0 items-center justify-center rounded-full leading-none transition-colors ${active ? "bg-[#4a154b] text-white shadow-sm" : "text-stone-500 hover:text-[#4a154b]"}`}
      >
        {option.value === "list" ? <ListIcon /> : <GridIcon />}
      </button>;
    })}
  </div>;
}

/** 리스트 보기 아이콘이다. */
function ListIcon() {
  return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" className="size-4 shrink-0" aria-hidden="true"><path d="M8 6h13M8 12h13M8 18h13" /><path d="M3.5 6h.01M3.5 12h.01M3.5 18h.01" /></svg>;
}

/** 그리드 보기 아이콘이다. */
function GridIcon() {
  return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" className="size-4 shrink-0" aria-hidden="true"><rect x="3" y="3" width="7" height="7" rx="1.5" /><rect x="14" y="3" width="7" height="7" rx="1.5" /><rect x="3" y="14" width="7" height="7" rx="1.5" /><rect x="14" y="14" width="7" height="7" rx="1.5" /></svg>;
}
