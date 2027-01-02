import { SongResultsSkeleton } from "./song-skeletons";

/** 첫 진입 시 화면을 그리는 동안 실제 홈 화면과 같은 골격의 스켈레톤을 보여준다. */
export default function Loading() {
  return <main aria-busy="true" className="mx-auto grid min-h-dvh w-full min-w-0 max-w-[1024px] grid-rows-[1fr_auto] px-[clamp(0.7rem,3.4vw,1.5rem)] pt-[clamp(0.55rem,2.2vw,1rem)] text-center">
    <div className="grid w-full min-w-0 content-start">
      <header className="flex w-full min-w-0 items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-[clamp(0.4rem,1.8vw,0.6rem)]">
          <div aria-hidden="true" className="skeleton-shimmer size-[clamp(1.8rem,7.4vw,2.35rem)] shrink-0 rounded-2xl" />
          <div aria-hidden="true" className="grid gap-1.5">
            <div className="skeleton-shimmer h-4 w-28 rounded-full" />
            <div className="skeleton-shimmer h-2.5 w-16 rounded-full" />
          </div>
        </div>
        <div aria-hidden="true" className="skeleton-shimmer h-9 w-20 shrink-0 rounded-full" />
      </header>
      <div className="mt-[clamp(0.6rem,2.6vw,1rem)] grid w-full min-w-0 gap-[clamp(0.75rem,3vw,1.25rem)]">
        <div aria-hidden="true" className="mx-auto h-[clamp(2.5rem,10vw,3rem)] w-full max-w-lg rounded-full bg-white/75 shadow-sm" />
        <SongResultsSkeleton viewMode="grid" kind="search" label="TJ 노래 검색을 불러오는 중" />
      </div>
    </div>
  </main>;
}
