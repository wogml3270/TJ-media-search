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
            <span aria-hidden="true" className="flex size-[clamp(1.8rem,7.4vw,2.35rem)] shrink-0 items-center justify-center rounded-[clamp(0.5rem,2.2vw,0.7rem)] bg-[#4a154b] text-[clamp(0.9rem,3.8vw,1.15rem)] leading-none text-white shadow-sm">♬</span>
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
