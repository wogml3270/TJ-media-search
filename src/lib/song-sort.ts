/** 곡 목록 정렬 방식이다. 최신순이 기본값이고 가나다순은 언어별 가나다·ABC·あいう順이다. */
export type SongSort = "latest" | "title";

/** 기본 정렬 방식이다. */
export const DEFAULT_SONG_SORT: SongSort = "latest";

/** 정렬 토글에 표시할 순서와 이름이다. */
export const SONG_SORT_FILTERS: ReadonlyArray<{ value: SongSort; label: string }> = [
  { value: "latest", label: "최신순" },
  { value: "title", label: "가나다순" },
];

/** 쿼리·본문의 sort 값을 검증된 정렬 값으로 변환한다. 잘못된 값이나 없는 값은 최신순이다. */
export function sortFromQuery(value: string | null | undefined): SongSort {
  return value === "title" ? "title" : DEFAULT_SONG_SORT;
}

/** URL 쿼리에서 정렬 값을 복원한다. */
export function sortFromUrlSearch(search: string, key = "sort"): SongSort {
  return sortFromQuery(new URLSearchParams(search).get(key));
}

/** URL에 기록할 정렬 쿼리 값이다. 기본값(최신순)은 URL을 더럽히지 않도록 null을 돌려준다. */
export function sortToUrlValue(sort: SongSort): string | null {
  return sort === "title" ? "title" : null;
}

/** 제목을 이루는 문자권이다. 한글 → 영문 → 일본어 → 기타 순서로 묶어 정렬한다. */
export type TitleScriptGroup = "hangul" | "latin" | "japanese" | "other";

const GROUP_ORDER: Record<TitleScriptGroup, number> = { hangul: 0, latin: 1, japanese: 2, other: 3 };

const HANGUL_PATTERN = /[\u1100-\u11FF\u3130-\u318F\uAC00-\uD7A3]/u;
// 히라가나·가타카나(반각 포함)와 한자(CJK 통합 한자·호환 한자)를 일본어 권으로 묶는다.
const JAPANESE_PATTERN = /[\u3040-\u309F\u30A0-\u30FF\u3400-\u4DBF\u4E00-\u9FFF\uF900-\uFAFF\uFF66-\uFF9F]/u;
const LATIN_PATTERN = /[A-Za-z\u00C0-\u024F]/u;

/**
 * 곡 제목의 문자권을 판별한다.
 * 한글이 하나라도 있으면 한글, 없으면서 가나·한자가 있으면 일본어, 그 외 라틴 문자가 있으면 영문으로 본다.
 */
export function titleScriptGroup(title: string): TitleScriptGroup {
  const normalized = title.normalize("NFC");
  if (HANGUL_PATTERN.test(normalized)) return "hangul";
  if (JAPANESE_PATTERN.test(normalized)) return "japanese";
  if (LATIN_PATTERN.test(normalized)) return "latin";
  return "other";
}

// 각 문자권 안에서는 해당 언어 로케일 기준으로 비교하고, 대소문자·전각/반각 차이는 기본 수준에서 무시한다.
const HANGUL_COLLATOR = new Intl.Collator("ko", { sensitivity: "base", numeric: true });
const LATIN_COLLATOR = new Intl.Collator("en", { sensitivity: "base", numeric: true });
const JAPANESE_COLLATOR = new Intl.Collator("ja", { sensitivity: "base", numeric: true });
// 기본 비교가 같을 때만 쓰는 결정적 tie-break 비교기다(대소문자까지 구분).
const TIE_BREAK_COLLATOR = new Intl.Collator("ko", { sensitivity: "variant", numeric: true });

function collatorFor(group: TitleScriptGroup): Intl.Collator {
  if (group === "latin") return LATIN_COLLATOR;
  if (group === "japanese") return JAPANESE_COLLATOR;
  return HANGUL_COLLATOR;
}

/** 곡 제목 두 개를 한글 → 영문 → 일본어 순서와 각 언어 로케일 기준으로 비교한다. */
export function compareSongTitles(first: string, second: string): number {
  const firstGroup = titleScriptGroup(first);
  const secondGroup = titleScriptGroup(second);
  if (firstGroup !== secondGroup) return GROUP_ORDER[firstGroup] - GROUP_ORDER[secondGroup];

  const firstText = first.normalize("NFC");
  const secondText = second.normalize("NFC");
  const primary = collatorFor(firstGroup).compare(firstText, secondText);
  if (primary !== 0) return primary;

  const tieBreak = TIE_BREAK_COLLATOR.compare(firstText, secondText);
  if (tieBreak !== 0) return tieBreak;
  return firstText < secondText ? -1 : firstText > secondText ? 1 : 0;
}

/** TJ 곡번호를 숫자로 비교하고, 숫자가 아니면 문자열로 비교한다. */
export function compareTjNumbers(first: string, second: string): number {
  const firstNumber = Number(first);
  const secondNumber = Number(second);
  if (Number.isFinite(firstNumber) && Number.isFinite(secondNumber) && firstNumber !== secondNumber) {
    return firstNumber - secondNumber;
  }
  return first < second ? -1 : first > second ? 1 : 0;
}

/**
 * 곡 목록을 제목 가나다순으로 정렬한 새 배열을 돌려준다.
 * 제목이 같으면 TJ 곡번호 오름차순으로 결정적인 순서를 만든다.
 */
export function sortSongsByTitle<T extends { title: string; tj_number?: string }>(songs: readonly T[]): T[] {
  return [...songs].sort((first, second) => {
    const titleOrder = compareSongTitles(first.title, second.title);
    if (titleOrder !== 0) return titleOrder;
    if (first.tj_number !== undefined && second.tj_number !== undefined) {
      return compareTjNumbers(first.tj_number, second.tj_number);
    }
    return 0;
  });
}
