/** TJ 공식 유튜브 채널(ziller) 검색과 썸네일 미리보기·바로 재생 링크에 쓰는 순수 함수들이다. */

export const ZILLER_CHANNEL_SEARCH_URL = "https://www.youtube.com/user/ziller/search";
export const YOUTUBE_WATCH_URL = "https://www.youtube.com/watch";
export const YOUTUBE_RESULTS_URL = "https://www.youtube.com/results";
export const YOUTUBE_THUMBNAIL_BASE_URL = "https://i.ytimg.com/vi";

/** ziller 채널 검색 페이지에서 추출한 영상 후보다. */
export interface ZillerVideoCandidate {
  videoId: string;
  title: string;
}

/** TJ 번호로 ziller 채널 검색 URL을 만든다. */
export function buildZillerSearchUrl(tjNumber: string): string {
  return `${ZILLER_CHANNEL_SEARCH_URL}?query=${encodeURIComponent(tjNumber.trim())}`;
}

/** videoId로 유튜브 바로 재생 URL을 만든다. */
export function buildYoutubeWatchUrl(videoId: string): string {
  return `${YOUTUBE_WATCH_URL}?v=${encodeURIComponent(videoId)}`;
}

/** videoId로 유튜브 썸네일 이미지 URL을 만든다. hqdefault는 영상마다 항상 존재한다. */
export function buildYoutubeThumbnailUrl(videoId: string): string {
  return `${YOUTUBE_THUMBNAIL_BASE_URL}/${encodeURIComponent(videoId)}/hqdefault.jpg`;
}

/**
 * ziller 영상 제목에서 채널 접두어([TJ노래방])와 접미어(/ TJ Karaoke)를 떼어낸다.
 * 정리한 결과가 비면 원래 제목을 그대로 돌려주고, 제목이 없으면 null을 돌려준다.
 */
export function cleanZillerVideoTitle(title?: string | null): string | null {
  const trimmed = (title ?? "").replace(/\s+/g, " ").trim();
  if (!trimmed) return null;
  const cleaned = trimmed
    .replace(/^\[TJ\s*노래방\]\s*/i, "")
    .replace(/\s*\/\s*TJ\s*Karaoke\s*$/i, "")
    .trim();
  return cleaned || trimmed;
}

/** 유튜브 썸네일 프리뷰(JSON 응답)에 쓰는 응답 본문이다. */
export interface TjYoutubeResult {
  videoId: string | null;
  watchUrl: string;
  thumbnailUrl: string | null;
  videoTitle: string | null;
  fallbackUrl: string;
}

/** 영상을 찾았는지 여부에 따라 유튜브 썸네일 프리뷰용 JSON 응답 본문을 만든다. */
export function buildTjYoutubeResult(
  videoId: string | null,
  fallbackUrl: string,
  videoTitle?: string | null,
): TjYoutubeResult {
  return {
    videoId,
    watchUrl: videoId ? buildYoutubeWatchUrl(videoId) : fallbackUrl,
    thumbnailUrl: videoId ? buildYoutubeThumbnailUrl(videoId) : null,
    videoTitle: videoId ? cleanZillerVideoTitle(videoTitle) : null,
    fallbackUrl,
  };
}

/**
 * 영상을 찾지 못했을 때 이동할 유튜브 검색 URL을 만든다.
 * 제목·가수가 있으면 'TJ노래방 제목 가수', 없으면 'TJ노래방 번호'로 검색한다.
 */
export function buildYoutubeFallbackUrl(tjNumber: string, title?: string | null, artist?: string | null): string {
  const detail = [title, artist].map((value) => value?.trim() ?? "").filter(Boolean).join(" ");
  const query = detail ? `TJ노래방 ${detail}` : `TJ노래방 ${tjNumber.trim()}`;
  return `${YOUTUBE_RESULTS_URL}?search_query=${encodeURIComponent(query)}`;
}

/**
 * HTML 안의 ytInitialData JSON 객체를 중괄호 짝을 맞춰 잘라낸 뒤 파싱한다.
 * 정규식 한 줄 매칭에 기대지 않아 문자열 안의 중괄호나 이스케이프에 흔들리지 않는다.
 */
export function extractYtInitialData(html: string): unknown | null {
  const markerPattern = /(?:var\s+ytInitialData|window\[["']ytInitialData["']\])\s*=\s*/g;
  let marker = markerPattern.exec(html);
  while (marker) {
    const braceIndex = html.indexOf("{", marker.index + marker[0].length - 1);
    if (braceIndex >= 0) {
      const jsonText = sliceBalancedJsonObject(html, braceIndex);
      if (jsonText) {
        try {
          return JSON.parse(jsonText) as unknown;
        } catch {
          // 다른 ytInitialData 할당이 있으면 이어서 찾는다.
        }
      }
    }
    marker = markerPattern.exec(html);
  }
  return null;
}

/** start 위치의 '{'부터 짝이 맞는 '}'까지 문자열 리터럴을 건너뛰며 잘라낸다. */
function sliceBalancedJsonObject(source: string, start: number): string | null {
  let depth = 0;
  let inString = false;
  let escaped = false;
  for (let index = start; index < source.length; index++) {
    const char = source[index];
    if (inString) {
      if (escaped) escaped = false;
      else if (char === "\\") escaped = true;
      else if (char === '"') inString = false;
      continue;
    }
    if (char === '"') {
      inString = true;
      continue;
    }
    if (char === "{") depth++;
    else if (char === "}") {
      depth--;
      if (depth === 0) return source.slice(start, index + 1);
    }
  }
  return null;
}

interface YtTextRun {
  text?: unknown;
}

interface YtText {
  simpleText?: unknown;
  runs?: YtTextRun[];
}

interface YtVideoRenderer {
  videoId?: unknown;
  title?: YtText;
}

/** 렌더러 제목(simpleText 또는 runs)을 하나의 문자열로 합친다. */
function readYtText(text: YtText | undefined): string {
  if (!text || typeof text !== "object") return "";
  if (typeof text.simpleText === "string") return text.simpleText;
  if (!Array.isArray(text.runs)) return "";
  return text.runs.map((run) => (typeof run?.text === "string" ? run.text : "")).join("");
}

/** 채널 검색 페이지의 선택된 '검색' 탭 콘텐츠를 우선 사용하고, 없으면 문서 전체를 사용한다. */
function selectSearchResultsRoot(data: unknown): unknown {
  if (!data || typeof data !== "object") return data;
  const contents = (data as Record<string, unknown>).contents;
  const twoColumn = contents && typeof contents === "object"
    ? (contents as Record<string, unknown>).twoColumnBrowseResultsRenderer
    : undefined;
  const tabs = twoColumn && typeof twoColumn === "object"
    ? (twoColumn as Record<string, unknown>).tabs
    : undefined;
  if (!Array.isArray(tabs)) return data;
  const expandableTabs = tabs
    .map((tab) => (tab && typeof tab === "object" ? (tab as Record<string, unknown>).expandableTabRenderer : undefined))
    .filter((tab): tab is Record<string, unknown> => Boolean(tab && typeof tab === "object"));
  const selected = expandableTabs.find((tab) => tab.selected === true) ?? expandableTabs[0];
  return selected?.content ?? data;
}

/** 검색 결과 트리에서 문서 순서대로 videoRenderer의 videoId와 제목을 모은다. */
function collectVideoCandidates(node: unknown, out: ZillerVideoCandidate[]): void {
  if (Array.isArray(node)) {
    for (const item of node) collectVideoCandidates(item, out);
    return;
  }
  if (!node || typeof node !== "object") return;
  const record = node as Record<string, unknown>;
  const renderer = record.videoRenderer;
  if (renderer && typeof renderer === "object") {
    const video = renderer as YtVideoRenderer;
    if (typeof video.videoId === "string" && /^[A-Za-z0-9_-]{11}$/.test(video.videoId)) {
      out.push({ videoId: video.videoId, title: readYtText(video.title) });
    }
  }
  for (const value of Object.values(record)) collectVideoCandidates(value, out);
}

/** HTML에서 ziller 채널 검색 결과의 videoRenderer 후보들을 순서대로 추출한다. */
export function extractZillerVideoCandidates(html: string): ZillerVideoCandidate[] {
  const data = extractYtInitialData(html);
  if (!data) return [];
  const candidates: ZillerVideoCandidate[] = [];
  collectVideoCandidates(selectSearchResultsRoot(data), candidates);
  return candidates;
}

/** 제목·가수 비교용으로 유니코드 정규화 후 문자·숫자만 남기고 소문자로 바꾼다. */
export function normalizeYoutubeMatchText(text: string): string {
  return text.normalize("NFKC").toLowerCase().replace(/[^\p{L}\p{N}]+/gu, "");
}

/**
 * 검색 결과 후보 중 곡 정보와 맞는 첫 영상(videoId·제목)을 고른다.
 * 제목·가수가 주어지면 영상 제목에 정규화된 제목과 가수가 모두 들어 있어야 오탐으로 보지 않는다.
 */
export function pickZillerVideo(
  candidates: ZillerVideoCandidate[],
  song: { title?: string | null; artist?: string | null } = {},
): ZillerVideoCandidate | null {
  const title = normalizeYoutubeMatchText(song.title ?? "");
  const artist = normalizeYoutubeMatchText(song.artist ?? "");
  if (!title && !artist) return candidates[0] ?? null;
  for (const candidate of candidates) {
    const videoTitle = normalizeYoutubeMatchText(candidate.title);
    if (title && !videoTitle.includes(title)) continue;
    if (artist && !videoTitle.includes(artist)) continue;
    return candidate;
  }
  return null;
}

/**
 * 검색 결과 후보 중 곡 정보와 맞는 첫 영상을 고른다.
 * 제목·가수가 주어지면 영상 제목에 정규화된 제목과 가수가 모두 들어 있어야 오탐으로 보지 않는다.
 */
export function pickZillerVideoId(
  candidates: ZillerVideoCandidate[],
  song: { title?: string | null; artist?: string | null } = {},
): string | null {
  return pickZillerVideo(candidates, song)?.videoId ?? null;
}

/** ziller 검색 HTML에서 곡과 일치하는 첫 영상(videoId·제목)을 찾는다. 없으면 null. */
export function findZillerVideo(
  html: string,
  song: { title?: string | null; artist?: string | null } = {},
): ZillerVideoCandidate | null {
  return pickZillerVideo(extractZillerVideoCandidates(html), song);
}

/** ziller 검색 HTML에서 곡과 일치하는 첫 영상의 videoId를 찾는다. 없으면 null. */
export function findZillerVideoId(
  html: string,
  song: { title?: string | null; artist?: string | null } = {},
): string | null {
  return findZillerVideo(html, song)?.videoId ?? null;
}
