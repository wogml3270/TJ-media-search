export type ViewMode = "list" | "grid";

export const VIEW_MODE_STORAGE_KEY = "tj-media-search:view-mode";

/** 저장된 보기 모드를 복원한다. 값이 없거나 손상되면 리스트 보기를 사용한다. */
export function readViewMode(storage: Pick<Storage, "getItem">): ViewMode {
  try {
    return storage.getItem(VIEW_MODE_STORAGE_KEY) === "grid" ? "grid" : "list";
  } catch {
    return "list";
  }
}

/** 보기 모드를 저장하고 정규화된 값을 반환한다. */
export function writeViewMode(storage: Pick<Storage, "setItem">, mode: ViewMode): ViewMode {
  const next: ViewMode = mode === "grid" ? "grid" : "list";
  try {
    storage.setItem(VIEW_MODE_STORAGE_KEY, next);
  } catch {
    // 저장소를 쓸 수 없는 환경에서도 현재 화면의 보기 전환은 유지한다.
  }
  return next;
}
