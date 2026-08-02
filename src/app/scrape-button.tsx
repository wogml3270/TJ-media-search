"use client";

import { useState } from "react";

interface SongPreview {
  tj_number: string;
  title: string;
  artist: string;
}

interface ScrapeResponse {
  songs: SongPreview[];
  parsed: number;
  saved: number;
  elapsedMs: number;
}

/**
 * 서버의 테스트 크롤링 API를 호출하고 실행 결과를 화면에 표시한다.
 * 실행 중에는 중복 요청을 막기 위해 버튼을 비활성화한다.
 */
export function ScrapeButton() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<ScrapeResponse | null>(null);

  async function handleScrape() {
    setLoading(true);
    setError(null);
    setResult(null);

    try {
      const response = await fetch("/api/scrape", { method: "POST" });
      const body = await response.json();

      if (!response.ok) {
        throw new Error(body.message ?? "크롤링 요청에 실패했습니다.");
      }

      setResult(body);
    } catch (caughtError: unknown) {
      setError(caughtError instanceof Error ? caughtError.message : "알 수 없는 오류가 발생했습니다.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <section className="scraper-panel">
      <button type="button" onClick={handleScrape} disabled={loading}>
        {loading ? "크롤링 중…" : "테스트 크롤링 실행"}
      </button>

      {error && <p className="message error">{error}</p>}

      {result && (
        <div className="result" aria-live="polite">
          <p className="message success">
            {result.parsed}곡 파싱 완료 · {result.elapsedMs}ms · DB 저장 {result.saved}건
          </p>
          <ul>
            {result.songs.map((song) => (
              <li key={song.tj_number}>
                <strong>{song.tj_number}</strong> {song.title} — {song.artist}
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}
