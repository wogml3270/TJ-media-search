import {
  NATION_TYPES,
  PAGE_SIZES,
  SEARCH_TYPES,
  type NationType,
  type PageSize,
  type SearchType,
  type TjSearchParams,
} from "./types";

/**
 * 클라이언트에서 받은 검색 조건을 TJ가 허용하는 값으로 검증한다.
 * @param input API 요청 본문의 알 수 없는 값
 * @returns 안전하게 URL 생성에 사용할 검색 조건
 */
export function parseTjSearchParams(input: unknown): TjSearchParams {
  if (!input || typeof input !== "object") {
    throw new Error("검색 조건이 올바르지 않습니다.");
  }

  const value = input as Record<string, unknown>;
  const nationType = String(value.nationType ?? "") as NationType;
  const searchType = String(value.searchType ?? "") as SearchType;
  const searchText = String(value.searchText ?? "").trim();
  const page = Number(value.page);
  const pageSize = Number(value.pageSize) as PageSize;

  if (!NATION_TYPES.includes(nationType)) throw new Error("지원하지 않는 국가 분류입니다.");
  if (!SEARCH_TYPES.includes(searchType)) throw new Error("지원하지 않는 검색 기준입니다.");
  if (!searchText || searchText.length > 100) throw new Error("검색어를 1~100자로 입력해 주세요.");
  if (!Number.isInteger(page) || page < 1 || page > 10_000) throw new Error("페이지 번호가 올바르지 않습니다.");
  if (!PAGE_SIZES.includes(pageSize)) throw new Error("페이지당 결과 수가 올바르지 않습니다.");

  return {
    nationType,
    searchType,
    searchText,
    page,
    pageSize,
    exactMatch: value.exactMatch === true,
  };
}

/**
 * 검증된 검색 조건을 TJ 반주곡 검색 URL로 변환한다.
 * @param baseUrl 환경변수에 저장된 TJ 검색 기본 URL
 * @param params 검증을 마친 검색 조건
 * @returns TJ 검색 파라미터가 포함된 URL
 */
export function buildTjSearchUrl(baseUrl: string, params: TjSearchParams): URL {
  if (params.nationType === "ALL") throw new Error("TJ 원본 요청에는 국가 통합검색을 사용할 수 없습니다.");
  const url = new URL(baseUrl);
  url.searchParams.set("nationType", params.nationType);
  url.searchParams.set("strType", params.searchType);
  url.searchParams.set("searchTxt", params.searchText);
  url.searchParams.set("pageNo", String(params.page));
  url.searchParams.set("pageRowCnt", String(params.pageSize));
  url.searchParams.set("strSotrGubun", "ASC");
  // TJ는 정렬 필드를 명시하면 일부 검색 기준에서 결과를 누락하므로 기본 정렬을 사용한다.
  url.searchParams.set("strSortType", "");

  if (params.exactMatch) url.searchParams.set("strWord", "Y");

  return url;
}
