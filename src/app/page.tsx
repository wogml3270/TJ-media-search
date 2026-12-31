import Link from "next/link";
import { AuthMenu } from "./auth-menu";
import { SongExplorer } from "./song-explorer";

export default function Home() {
  const structuredData = {
    "@context": "https://schema.org",
    "@type": "WebApplication",
    name: "TJ 노래 검색",
    url: "https://tj-media-search.vercel.app",
    description: "TJ 노래방 곡을 제목, 가수, 작사가, 작곡가, 곡번호로 검색하는 서비스",
    applicationCategory: "MusicApplication",
    operatingSystem: "Web",
    offers: { "@type": "Offer", price: "0", priceCurrency: "KRW" },
    author: { "@type": "Person", name: "재희" },
  };

  return (
    <main className="mx-auto grid min-h-dvh w-full min-w-0 max-w-[1024px] grid-rows-[1fr_auto] px-[clamp(0.7rem,3.4vw,1.5rem)] pt-[clamp(0.55rem,2.2vw,1rem)] text-center">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData).replace(/</g, "\\u003c") }} />
      <div className="grid w-full min-w-0 content-start">
        <header className="flex w-full min-w-0 items-center justify-between gap-2 text-left">
          <div className="flex min-w-0 items-center gap-[clamp(0.4rem,1.8vw,0.6rem)]">
            {/* 파비콘(src/app/icon.svg)과 같은 마이크·검색 심볼을 그대로 사용한다. */}
            <svg aria-hidden="true" viewBox="0 0 64 64" className="size-[clamp(1.8rem,7.4vw,2.35rem)] shrink-0 drop-shadow-sm">
              <rect width="64" height="64" rx="16" fill="#4a154b" />
              <path d="M27 13a8 8 0 0 1 8 8v12a8 8 0 0 1-16 0V21a8 8 0 0 1 8-8Z" fill="#fff" />
              <path d="M14.5 31.5a2.5 2.5 0 0 1 5 0V33a7.5 7.5 0 0 0 15 0v-1.5a2.5 2.5 0 0 1 5 0V33A12.5 12.5 0 0 1 29.5 45.25V49H35a2.5 2.5 0 0 1 0 5H19a2.5 2.5 0 0 1 0-5h5.5v-3.75A12.5 12.5 0 0 1 14.5 33v-1.5Z" fill="#e9d5ff" />
              <circle cx="45" cy="19" r="7" fill="#f4ede4" />
              <path d="m50 24 5 5" stroke="#f4ede4" strokeWidth="4" strokeLinecap="round" />
              <path d="M43 16v5.2a2.6 2.6 0 1 1-2-2.53V14l5-1.2V18a2.6 2.6 0 1 1-2-2.53V15.1Z" fill="#4a154b" />
            </svg>
            <div className="flex min-w-0 flex-col justify-center">
              <h1 className="whitespace-nowrap text-[clamp(1.1rem,4.8vw,1.55rem)] font-bold leading-[1.12] tracking-tight text-[#4a154b]">TJ 노래 검색</h1>
              <p className="mt-[clamp(0.1rem,0.5vw,0.2rem)] whitespace-nowrap text-[clamp(0.66rem,2.6vw,0.8rem)] leading-none text-stone-500">나만의 셋리스트</p>
            </div>
          </div>
          <AuthMenu />
        </header>
        <SongExplorer />
      </div>
      <footer className="mx-auto mt-[clamp(1.25rem,4vw,2rem)] w-full min-w-0 border-t border-stone-300/70 py-[clamp(0.8rem,3vw,1.2rem)] text-[clamp(0.65rem,2.4vw,0.75rem)] text-stone-500">
        <p className="break-words">Made by 재희 and codex · TJ 노래방 셋리스트</p>
        <nav aria-label="법적 고지" className="mt-1.5 flex flex-wrap justify-center gap-x-4 gap-y-1">
          <Link href="/privacy" className="underline-offset-4 hover:underline"><span>개인정보처리방침</span></Link>
          <span>|</span>
          <Link href="/terms" className="underline-offset-4 hover:underline"><span>이용약관</span></Link>
        </nav>
      </footer>
    </main>
  );
}
