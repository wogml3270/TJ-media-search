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
    <main className="grid min-h-dvh grid-rows-[1fr_auto] px-[clamp(1rem,5vw,2rem)] pt-[clamp(1.5rem,7vw,3rem)] text-center">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData).replace(/</g, "\\u003c") }} />
      <div className="grid w-full content-start justify-items-center md:content-center">
        <h1 className="text-[clamp(2rem,10vw,3.5rem)] font-bold tracking-tight text-[#4a154b]">TJ 노래 검색</h1>
        <p className="mt-2 text-[clamp(0.9rem,4vw,1.1rem)] text-stone-600">기억나는 곡 제목이나 가수로 검색해보세요.</p>
        <SongExplorer />
      </div>
      <footer className="mt-10 border-t border-stone-300/70 py-4 text-xs text-stone-500">
        <p>Made by 재희 and codex · TJ 노래 검색 프로젝트</p>
      </footer>
    </main>
  );
}
