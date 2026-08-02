import { ScrapeButton } from "./scrape-button";

export default function Home() {
  return (
    <main>
      <h1>노래 검색</h1>
      <p>한 페이지에서 최대 5곡만 가져오는 안전한 테스트 모드입니다.</p>
      <ScrapeButton />
    </main>
  );
}
