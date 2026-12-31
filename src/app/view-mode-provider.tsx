"use client";

import { createContext, type ReactNode, useCallback, useContext, useEffect, useState } from "react";
import { DEFAULT_VIEW_MODE, readViewMode, type ViewMode, writeViewMode } from "@/lib/view-mode";

interface ViewModeContextValue {
  viewMode: ViewMode;
  setViewMode: (mode: ViewMode) => void;
}

const ViewModeContext = createContext<ViewModeContextValue | null>(null);

/** 리스트·그리드 보기 설정을 세 화면이 공유하고 localStorage에 유지한다. */
export function ViewModeProvider({ children }: { children: ReactNode }) {
  const [viewMode, setViewModeState] = useState<ViewMode>(DEFAULT_VIEW_MODE);

  useEffect(() => {
    let active = true;
    queueMicrotask(() => { if (active) setViewModeState(readViewMode(window.localStorage)); });
    return () => { active = false; };
  }, []);

  const setViewMode = useCallback((mode: ViewMode) => {
    setViewModeState(writeViewMode(window.localStorage, mode));
  }, []);

  return <ViewModeContext.Provider value={{ viewMode, setViewMode }}>{children}</ViewModeContext.Provider>;
}

export function useViewMode(): ViewModeContextValue {
  const context = useContext(ViewModeContext);
  if (!context) throw new Error("useViewMode는 ViewModeProvider 안에서 사용해야 합니다.");
  return context;
}
