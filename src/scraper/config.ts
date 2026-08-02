import type { ScraperConfig } from "./types";

const DEFAULT_MAX_ITEMS = 5;
const MAX_TEST_ITEMS = 20;

/**
 * 실행 환경변수를 읽고 안전한 테스트 설정으로 변환한다.
 * DB 저장이 비활성화된 초기 단계에서도 Supabase 설정 없이 실행할 수 있다.
 */
export function loadScraperConfig(): ScraperConfig {
  const sourceUrl = process.env.TJ_SOURCE_URL?.trim() ?? "";
  const requestedMax = Number(process.env.SCRAPER_MAX_ITEMS ?? DEFAULT_MAX_ITEMS);

  if (!sourceUrl) {
    throw new Error("TJ_SOURCE_URL이 비어 있습니다. .env.local에 테스트 URL을 입력해 주세요.");
  }

  return {
    sourceUrl,
    userAgent: process.env.TJ_USER_AGENT?.trim() || undefined,
    writeEnabled: process.env.SCRAPER_WRITE_ENABLED === "true",
    maxItems: Number.isInteger(requestedMax)
      ? Math.min(Math.max(requestedMax, 1), MAX_TEST_ITEMS)
      : DEFAULT_MAX_ITEMS,
  };
}
