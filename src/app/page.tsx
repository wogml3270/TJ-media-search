import { SongSearch } from "./song-search";

export default function Home() {
  return (
    <main className="grid min-h-dvh place-items-start px-[clamp(1rem,5vw,2rem)] py-[clamp(1.5rem,7vw,3rem)] text-center md:place-items-center">
      <div className="grid w-full justify-items-center">
        <h1 className="text-[clamp(2rem,10vw,3.5rem)] font-bold tracking-tight text-[#4a154b]">TJ 노래 검색</h1>
        <p className="mt-2 text-[clamp(0.9rem,4vw,1.1rem)] text-stone-600">기억나는 곡 제목이나 가수로 검색해보세요.</p>
        <SongSearch />
      </div>
    </main>
  );
}
