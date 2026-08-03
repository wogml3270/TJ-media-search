import { readFile, rename, writeFile } from "node:fs/promises";
import path from "node:path";
import { loadScraperConfig } from "./config";
import { fetchPage } from "./fetch-page";
import { normalizeSong } from "./normalize";
import { parseSongs, parseTotalPages } from "./parse-songs";
import { saveSongs } from "./save-songs";
import { buildTjSearchUrl } from "./tj-search";
import type { NationType, SongRecord, TjSearchParams } from "./types";

const DEFAULT_NATIONS: NationType[] = ["KOR", "ENG", "JPN"];
const DEFAULT_DIGITS = [..."0123456789"];
const SOURCE_PAGE_SIZE = 100;
const DEFAULT_DELAY_MS = 750;
const MAX_RETRIES = 3;
const CHECKPOINT_VERSION = 1;

interface CrawlCheckpoint {
  version: number;
  nations: NationType[];
  digits: string[];
  nationIndex: number;
  digitIndex: number;
  page: number;
  totalPages: number | null;
  parsed: number;
  saved: number;
  requests: number;
  startedAt: string;
  updatedAt: string;
  completedAt?: string;
}

/** 쉼표로 입력한 국가 코드 중 TJ가 지원하는 값만 검증한다. */
function loadNations(): NationType[] {
  const input = process.env.CRAWL_NATIONS?.trim();
  if (!input) return DEFAULT_NATIONS;
  const nations = input.split(",").map((value) => value.trim()) as NationType[];
  if (nations.length === 0 || nations.some((nation) => !DEFAULT_NATIONS.includes(nation))) {
    throw new Error("CRAWL_NATIONS는 KOR,ENG,JPN 중 하나 이상이어야 합니다.");
  }
  return [...new Set(nations)];
}

/** 곡번호 전체 공간을 나눌 숫자 검색어를 검증한다. */
function loadDigits(): string[] {
  const input = process.env.CRAWL_DIGITS?.trim();
  const digits = input ? [...input] : DEFAULT_DIGITS;
  if (digits.length === 0 || digits.some((digit) => !/^\d$/.test(digit))) {
    throw new Error("CRAWL_DIGITS는 0~9 숫자로만 입력해 주세요.");
  }
  return [...new Set(digits)];
}

/** 체크포인트를 임시 파일에 먼저 기록한 뒤 원자적으로 교체한다. */
async function saveCheckpoint(filePath: string, checkpoint: CrawlCheckpoint): Promise<void> {
  const temporaryPath = `${filePath}.tmp`;
  await writeFile(temporaryPath, `${JSON.stringify(checkpoint, null, 2)}\n`, "utf8");
  await rename(temporaryPath, filePath);
}

/** 기존 체크포인트가 있으면 검증 후 복원하고 없으면 새 작업을 만든다. */
async function loadCheckpoint(filePath: string, nations: NationType[], digits: string[]): Promise<CrawlCheckpoint> {
  if (process.env.CRAWL_FORCE_RESTART === "true") return createCheckpoint(nations, digits);
  try {
    const checkpoint = JSON.parse(await readFile(filePath, "utf8")) as CrawlCheckpoint;
    if (checkpoint.version !== CHECKPOINT_VERSION) throw new Error("체크포인트 버전이 다릅니다.");
    if (JSON.stringify(checkpoint.nations) !== JSON.stringify(nations) || JSON.stringify(checkpoint.digits) !== JSON.stringify(digits)) {
      throw new Error("체크포인트의 국가/숫자 설정이 현재 환경변수와 다릅니다. CRAWL_FORCE_RESTART=true로 다시 시작해 주세요.");
    }
    return checkpoint;
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return createCheckpoint(nations, digits);
    throw error;
  }
}

/** 새로운 전곡 수집 진행 상태를 생성한다. */
function createCheckpoint(nations: NationType[], digits: string[]): CrawlCheckpoint {
  const now = new Date().toISOString();
  return {
    version: CHECKPOINT_VERSION,
    nations,
    digits,
    nationIndex: 0,
    digitIndex: 0,
    page: 1,
    totalPages: null,
    parsed: 0,
    saved: 0,
    requests: 0,
    startedAt: now,
    updatedAt: now,
  };
}

/** 중복 곡번호가 한 페이지에 나타나면 첫 행만 저장한다. */
function deduplicatePage(songs: SongRecord[]): SongRecord[] {
  return [...new Map(songs.map((song) => [song.tj_number, song])).values()];
}

/** 네트워크 일시 오류를 최대 세 번까지 지수 간격으로 재시도한다. */
async function fetchWithRetry(url: string, userAgent?: string): Promise<string> {
  let lastError: unknown;
  for (let attempt = 1; attempt <= MAX_RETRIES; attempt += 1) {
    try {
      return await fetchPage(url, userAgent);
    } catch (error) {
      lastError = error;
      if (attempt < MAX_RETRIES) await new Promise((resolve) => setTimeout(resolve, attempt * 2_000));
    }
  }
  throw lastError;
}

/** 현재 국가/숫자의 다음 위치로 체크포인트를 이동한다. */
function advanceCheckpoint(checkpoint: CrawlCheckpoint, totalPages: number): void {
  if (checkpoint.page < totalPages) {
    checkpoint.page += 1;
    return;
  }
  checkpoint.page = 1;
  checkpoint.totalPages = null;
  checkpoint.digitIndex += 1;
  if (checkpoint.digitIndex >= checkpoint.digits.length) {
    checkpoint.digitIndex = 0;
    checkpoint.nationIndex += 1;
  }
}

/** 국내곡·팝송·일본곡의 곡번호 숫자 검색 결과를 끝까지 순회해 Supabase에 upsert한다. */
async function crawlAllSongs(): Promise<void> {
  const config = loadScraperConfig();
  if (!config.writeEnabled) throw new Error("전곡 수집은 SCRAPER_WRITE_ENABLED=true일 때만 실행할 수 있습니다.");

  const nations = loadNations();
  const digits = loadDigits();
  const delayMs = Math.max(DEFAULT_DELAY_MS, Number(process.env.CRAWL_DELAY_MS) || DEFAULT_DELAY_MS);
  const pageBudget = Math.max(0, Number(process.env.CRAWL_PAGE_BUDGET) || 0);
  const checkpointPath = path.resolve(process.cwd(), process.env.CRAWL_CHECKPOINT_FILE?.trim() || ".crawl-all-checkpoint.json");
  const checkpoint = await loadCheckpoint(checkpointPath, nations, digits);
  let pagesThisRun = 0;

  if (checkpoint.completedAt) {
    console.info("전곡 수집이 이미 완료됐습니다. 다시 실행하려면 CRAWL_FORCE_RESTART=true를 사용하세요.");
    return;
  }

  while (checkpoint.nationIndex < nations.length) {
    const nationType = nations[checkpoint.nationIndex];
    const digit = digits[checkpoint.digitIndex];
    const params: TjSearchParams = {
      nationType,
      searchType: "16",
      searchText: digit,
      page: checkpoint.page,
      pageSize: SOURCE_PAGE_SIZE,
      exactMatch: false,
    };
    const sourceUrl = buildTjSearchUrl(config.baseUrl, params);
    const html = await fetchWithRetry(sourceUrl.toString(), config.userAgent);
    const totalPages = checkpoint.totalPages ?? parseTotalPages(html);
    const songs = deduplicatePage(parseSongs(html).map((song) => ({
      ...normalizeSong(song, sourceUrl.toString()),
      nation_type: nationType,
    })));
    const saved = await saveSongs(songs);

    checkpoint.totalPages = totalPages;
    checkpoint.parsed += songs.length;
    checkpoint.saved += saved;
    checkpoint.requests += 1;
    checkpoint.updatedAt = new Date().toISOString();
    pagesThisRun += 1;

    console.info(`[${nationType}] 숫자 ${digit} · ${checkpoint.page}/${totalPages}페이지 · ${songs.length}곡 저장 · 누적 ${checkpoint.saved}건`);
    advanceCheckpoint(checkpoint, totalPages);

    if (checkpoint.nationIndex >= nations.length) checkpoint.completedAt = new Date().toISOString();
    await saveCheckpoint(checkpointPath, checkpoint);

    if (pageBudget > 0 && pagesThisRun >= pageBudget) {
      console.info(`이번 실행의 ${pageBudget}페이지 예산을 완료했습니다. 같은 명령으로 이어서 실행할 수 있습니다.`);
      return;
    }
    if (!checkpoint.completedAt) await new Promise((resolve) => setTimeout(resolve, delayMs));
  }

  console.info(`전곡 수집 완료 · 요청 ${checkpoint.requests}회 · 파싱 ${checkpoint.parsed}건 · upsert ${checkpoint.saved}건`);
}

crawlAllSongs().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : "전곡 수집 중 알 수 없는 오류가 발생했습니다.");
  process.exitCode = 1;
});
