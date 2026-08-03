import { scrapeSongs } from "./scrape";

/**
 * HTML 요청부터 파싱과 정규화까지 테스트 흐름을 한 번 실행한다.
 * 초기 버전은 데이터를 저장하지 않고 최대 5건의 요약만 출력한다.
 */
export async function runScraper(): Promise<void> {
  const result = await scrapeSongs({
    nationType: "KOR",
    searchType: "1",
    searchText: process.env.TJ_SEARCH_TEXT?.trim() || "좋니",
    page: 1,
    pageSize: 15,
    exactMatch: false,
  });

  console.table(
    result.songs.map(({ tj_number, title, artist }) => ({ tj_number, title, artist })),
  );
  console.info({
    parsed: result.parsed,
    saved: result.saved,
    writeEnabled: result.writeEnabled,
    elapsedMs: result.elapsedMs,
  });
}

runScraper().catch((error: unknown) => {
  const message = error instanceof Error ? error.message : "알 수 없는 오류가 발생했습니다.";
  console.error(message);
  process.exitCode = 1;
});
