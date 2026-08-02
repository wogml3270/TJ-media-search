const REQUEST_TIMEOUT_MS = 10_000;

/**
 * 지정된 URL에서 HTML 한 페이지만 요청한다.
 * @param url 재희가 환경변수에 입력한 TJ 테스트 페이지 URL
 * @param userAgent 요청에 필요할 때만 사용할 User-Agent
 * @returns 응답으로 받은 원본 HTML 문자열
 */
export async function fetchPage(url: string, userAgent?: string): Promise<string> {
  const response = await fetch(url, {
    headers: userAgent ? { "User-Agent": userAgent } : undefined,
    signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
  });

  if (!response.ok) {
    throw new Error(`TJ 페이지 요청 실패: HTTP ${response.status}`);
  }

  return response.text();
}
