import type { ViewMode } from "@/lib/view-mode";

/** 스켈레톤이 흉내 낼 곡 목록 화면 종류다. */
export type SongSkeletonKind = "search" | "latest" | "setlist";

const BAR = "skeleton-shimmer rounded-full";

/** 그리드 보기의 컴팩트 카드와 같은 크기·구도의 스켈레톤이다. */
function GridCardSkeleton({ kind }: { kind: SongSkeletonKind }) {
  return <li aria-hidden="true" className="flex min-w-0 flex-col gap-[clamp(0.35rem,1.6vw,0.5rem)] rounded-2xl bg-white p-[clamp(0.55rem,2.5vw,0.85rem)] shadow-sm">
    <div className={`${BAR} h-[clamp(0.8rem,3.3vw,0.95rem)] w-4/5`} />
    <div className={`${BAR} h-[clamp(0.55rem,2.3vw,0.68rem)] w-1/2`} />
    {kind !== "setlist" && <div className={`${BAR} h-4 w-12`} />}
    <div className="mt-auto flex min-w-0 items-center justify-between gap-1 pt-0.5">
      <div className={`${BAR} h-[clamp(1.7rem,7vw,2.1rem)] w-[clamp(2.9rem,13vw,3.6rem)]`} />
      <div className={`${BAR} size-[clamp(1.9rem,7.6vw,2.2rem)]`} />
    </div>
    <div className={`${BAR} h-3 w-3/5`} />
  </li>;
}

/** 모바일 리스트 보기의 카드(셋리스트는 드래그 행)와 같은 구도의 스켈레톤이다. */
function ListCardSkeleton({ kind }: { kind: SongSkeletonKind }) {
  if (kind === "setlist") {
    return <li aria-hidden="true" className="flex min-w-0 items-center gap-[clamp(0.35rem,1.8vw,0.75rem)] rounded-2xl bg-white p-[clamp(0.6rem,2.6vw,1rem)] shadow-sm">
      <div className={`${BAR} size-[clamp(2.25rem,9.5vw,2.75rem)] shrink-0 rounded-xl`} />
      <div className="grid min-w-0 flex-1 gap-2">
        <div className={`${BAR} h-[clamp(0.88rem,3.6vw,1rem)] w-3/5`} />
        <div className={`${BAR} h-3 w-2/5`} />
      </div>
      <div className={`${BAR} size-[clamp(2.25rem,9.5vw,2.75rem)] shrink-0`} />
      <div className={`${BAR} size-[clamp(2.25rem,9.5vw,2.75rem)] shrink-0`} />
    </li>;
  }
  return <li aria-hidden="true" className="grid min-w-0 gap-[clamp(0.45rem,2vw,0.65rem)] rounded-2xl bg-white p-[clamp(0.65rem,3vw,1rem)] shadow-sm">
    <div className="flex min-w-0 items-start justify-between gap-2">
      <div className={`${BAR} h-[clamp(0.9rem,3.8vw,1.05rem)] w-3/4`} />
      <div className={`${BAR} h-[clamp(1.7rem,7vw,2.1rem)] w-[clamp(2.9rem,13vw,3.6rem)] shrink-0`} />
    </div>
    <div className="flex min-w-0 items-center justify-between gap-2">
      <div className={`${BAR} h-[clamp(0.68rem,2.8vw,0.8rem)] w-1/2`} />
      <div className={`${BAR} size-[clamp(1.9rem,7.6vw,2.2rem)] shrink-0`} />
    </div>
    <div className={`${BAR} h-3 w-3/5`} />
  </li>;
}

/** 데스크톱 리스트 보기의 표와 같은 열 구도의 스켈레톤이다. */
function TableSkeleton({ rows }: { rows: number }) {
  return <div aria-hidden="true" className="hidden min-w-0 overflow-hidden rounded-2xl bg-white shadow-sm md:grid">
    <div className="skeleton-shimmer h-11 w-full" />
    {Array.from({ length: rows }, (_, index) => <div key={index} className="grid h-12 min-w-0 grid-cols-[6rem_minmax(0,1fr)_minmax(0,1fr)_minmax(0,1fr)_3rem] items-center gap-4 border-b border-stone-100 px-3 last:border-0">
      <div className={`${BAR} h-3.5 w-16`} />
      <div className={`${BAR} h-3.5 w-3/4`} />
      <div className={`${BAR} h-3.5 w-2/3`} />
      <div className={`${BAR} h-3.5 w-1/2`} />
      <div className={`${BAR} size-9`} />
    </div>)}
  </div>;
}

/**
 * 현재 보기 모드(리스트·그리드)에 맞는 곡 목록 스켈레톤이다.
 * 화면 낭독기에는 로딩 상태를 알리고, 장식용 막대는 aria-hidden으로 숨긴다.
 */
export function SongResultsSkeleton({ viewMode, kind = "search", label = "불러오는 중…", count, tableRows, className = "" }: {
  viewMode: ViewMode;
  kind?: SongSkeletonKind;
  label?: string;
  count?: number;
  tableRows?: number;
  className?: string;
}) {
  const cardCount = count ?? (kind === "setlist" ? 4 : viewMode === "grid" ? 6 : 4);
  return <div role="status" aria-busy="true" aria-live="polite" className={`grid min-w-0 gap-3 ${className}`}>
    <span className="sr-only">{label}</span>
    {viewMode === "grid" ? <ul className="grid min-w-0 grid-cols-2 gap-[clamp(0.4rem,2.2vw,0.75rem)] sm:grid-cols-3">
      {Array.from({ length: cardCount }, (_, index) => <GridCardSkeleton key={index} kind={kind} />)}
    </ul> : <>
      <ul className="grid min-w-0 gap-[clamp(0.4rem,2vw,0.75rem)] md:hidden">
        {Array.from({ length: cardCount }, (_, index) => <ListCardSkeleton key={index} kind={kind} />)}
      </ul>
      {kind !== "setlist" && <TableSkeleton rows={tableRows ?? Math.max(cardCount + 2, 4)} />}
    </>}
  </div>;
}

/** 탭 머리글 자리의 제목·부제목 스켈레톤이다. */
export function ListHeaderSkeleton() {
  return <div aria-hidden="true" className="grid min-w-0 gap-2">
    <div className={`${BAR} h-3 w-24`} />
    <div className={`${BAR} h-6 w-36`} />
  </div>;
}
