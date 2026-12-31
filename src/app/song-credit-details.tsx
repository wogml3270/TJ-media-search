"use client";

import type { ReactNode } from "react";
import { formatCredit } from "@/lib/format-song";

/**
 * 곡 카드에서 작사·작곡가 정보를 기본 상태에선 접어 두고 필요할 때만 펼쳐 보여준다.
 * 검색 결과에서는 renderCredit으로 검색어 강조를 그대로 유지할 수 있다.
 */
export function SongCreditDetails({ lyricist, composer, renderCredit }: {
  lyricist: string | null;
  composer: string | null;
  renderCredit?: (credit: string) => ReactNode;
}) {
  const lyric = formatCredit(lyricist);
  const composition = formatCredit(composer);
  const render = (credit: string) => renderCredit ? renderCredit(credit) : credit;

  return <details onClick={(event) => event.stopPropagation()} className="group/credit min-w-0 border-t border-stone-200 pt-1">
    <summary onClick={(event) => event.stopPropagation()} className="flex min-h-9 cursor-pointer list-none items-center justify-between gap-2 rounded-lg text-xs font-semibold text-stone-400 transition-colors hover:text-[#4a154b] [&::-webkit-details-marker]:hidden">
      <span>작사·작곡 크레딧</span>
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" className="size-4 shrink-0 transition-transform duration-200 group-open/credit:rotate-180" aria-hidden="true"><path d="m6 9 6 6 6-6" /></svg>
    </summary>
    <dl className="grid min-w-0 grid-cols-[2.75rem_minmax(0,1fr)] gap-x-2 gap-y-1 pb-1 text-[13px] leading-relaxed">
      <dt className="font-semibold text-stone-500">작사</dt>
      <dd className="min-w-0 break-words text-stone-700 [overflow-wrap:anywhere]">{render(lyric)}</dd>
      <dt className="font-semibold text-stone-500">작곡</dt>
      <dd className="min-w-0 break-words text-stone-700 [overflow-wrap:anywhere]">{render(composition)}</dd>
    </dl>
  </details>;
}
