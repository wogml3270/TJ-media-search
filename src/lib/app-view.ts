/** 앱 하단·상단 탭에서 전환하는 최상위 화면 종류다. */
export type AppView = "search" | "latest" | "setlist";

/** 최상위 탭 순서와 라벨이다. */
export const VIEW_TABS: ReadonlyArray<{ view: AppView; label: string }> = [
  { view: "setlist", label: "내 셋리스트" },
  { view: "search", label: "노래 검색" },
  { view: "latest", label: "이달의 신곡" },
];

/** 셋리스트가 비었을 때 안내 문구에 녹여 쓰는 이동 링크다. */
export const EMPTY_SETLIST_LINKS: ReadonlyArray<{ view: AppView; label: string; href: string }> = [
  { view: "search", label: "노래 검색", href: "/?view=search" },
  { view: "latest", label: "이달의 신곡", href: "/?view=latest" },
];

/**
 * URL의 view·q 값을 화면 탭 상태로 변환한다.
 * view가 없으면 기본 화면인 내 셋리스트를 열고, ?q= 검색 공유 URL은 검색 탭을 연다.
 */
export function viewFromUrl(search: string): AppView {
  const params = new URLSearchParams(search);
  const view = params.get("view");
  if (view === "latest" || view === "search" || view === "setlist") return view;
  if (params.get("q")?.trim()) return "search";
  return "setlist";
}

/** 화면 종류에 대응하는 앱 내부 URL을 만든다. */
export function viewToUrl(view: AppView): string {
  return view === "search" ? "/?view=search" : `/?view=${view}`;
}
