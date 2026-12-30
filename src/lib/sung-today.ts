export const SUNG_TODAY_STORAGE_KEY = "tj-media-search:sung-today";

interface SungTodayPayload {
  date: string;
  tjNumbers: string[];
}

/** 한국 시간 기준 오늘 날짜를 YYYY-MM-DD로 반환한다. */
export function currentKoreaDate(now: Date = new Date()): string {
  const koreaNow = new Date(now.getTime() + 9 * 60 * 60 * 1000);
  return koreaNow.toISOString().slice(0, 10);
}

/** 오늘 체크한 '부른 곡' TJ 번호 세트를 복원한다. 날짜가 바뀌었거나 값이 손상되면 빈 세트를 반환한다. */
export function readSungToday(storage: Pick<Storage, "getItem">, today: string = currentKoreaDate()): Set<string> {
  try {
    const parsed = JSON.parse(storage.getItem(SUNG_TODAY_STORAGE_KEY) ?? "null") as unknown;
    if (!parsed || typeof parsed !== "object") return new Set();
    const payload = parsed as Partial<SungTodayPayload>;
    if (payload.date !== today || !Array.isArray(payload.tjNumbers)) return new Set();
    return new Set(payload.tjNumbers.filter((value): value is string => typeof value === "string"));
  } catch {
    return new Set();
  }
}

/** 빈 세트는 저장소에서 항목을 지워 깔끔하게 유지한다. */
function writeSungToday(
  storage: Pick<Storage, "setItem" | "removeItem">,
  today: string,
  numbers: Set<string>,
): void {
  if (numbers.size === 0) {
    storage.removeItem(SUNG_TODAY_STORAGE_KEY);
    return;
  }
  const payload: SungTodayPayload = { date: today, tjNumbers: [...numbers] };
  storage.setItem(SUNG_TODAY_STORAGE_KEY, JSON.stringify(payload));
}

/** 한 곡의 '오늘 부른 곡' 체크를 토글하고 갱신된 세트를 반환한다. */
export function toggleSungToday(
  storage: Pick<Storage, "getItem" | "setItem" | "removeItem">,
  tjNumber: string,
  today: string = currentKoreaDate(),
): Set<string> {
  const next = readSungToday(storage, today);
  if (next.has(tjNumber)) next.delete(tjNumber);
  else next.add(tjNumber);
  writeSungToday(storage, today, next);
  return next;
}

/** 오늘 부른 곡 체크를 모두 지운다. */
export function clearSungToday(storage: Pick<Storage, "removeItem">): Set<string> {
  storage.removeItem(SUNG_TODAY_STORAGE_KEY);
  return new Set();
}
