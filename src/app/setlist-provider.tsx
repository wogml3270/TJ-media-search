"use client";

import { createContext, type ReactNode, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import { clearLocalSetlist, readLocalSetlist, type SetlistSong, toSetlistSong, writeLocalSetlist } from "@/lib/setlist-storage";
import { useAuth } from "./auth-provider";

interface SetlistContextValue {
  songs: SetlistSong[];
  loading: boolean;
  addSong: (song: SetlistSong) => Promise<void>;
  removeSong: (tjNumber: string) => Promise<void>;
  moveSong: (activeTjNumber: string, overTjNumber: string) => Promise<void>;
  clearSongs: () => Promise<void>;
}

const SetlistContext = createContext<SetlistContextValue | null>(null);

type SetlistToastKind = "added" | "error";

interface SetlistToast {
  id: number;
  kind: SetlistToastKind;
  title?: string;
}

const TOAST_DURATION_MS = 2000;

/** 로그인 여부에 따라 localStorage 또는 Supabase RLS 테이블을 사용하는 셋리스트 Provider다. */
export function SetlistProvider({ children }: { children: ReactNode }) {
  const { user, loading: authLoading } = useAuth();
  const supabase = useMemo(() => createSupabaseBrowserClient(), []);
  const [songs, setSongs] = useState<SetlistSong[]>([]);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<SetlistToast | null>(null);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const toastIdRef = useRef(0);

  useEffect(() => () => {
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
  }, []);

  /** 같은 토스트를 연달아 띄우면 타이머를 새로 시작해 최신 알림만 남긴다. */
  const showToast = useCallback((next: { kind: SetlistToastKind; title?: string }) => {
    toastIdRef.current += 1;
    setToast({ ...next, id: toastIdRef.current });
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => setToast(null), TOAST_DURATION_MS);
  }, []);

  const loadAccountSongs = useCallback(async (userId: string, localSongs: SetlistSong[]) => {
    if (localSongs.length > 0) {
      const rows = localSongs.map((song, position) => ({ user_id: userId, ...toSetlistSong(song), position }));
      const { error } = await supabase.from("user_setlist_items").upsert(rows, { onConflict: "user_id,tj_number" });
      if (error) throw error;
      clearLocalSetlist(window.localStorage);
    }
    const { data, error } = await supabase.from("user_setlist_items").select("tj_number,title,artist,lyricist,composer,badges").order("position");
    if (error) throw error;
    setSongs((data ?? []) as SetlistSong[]);
  }, [supabase]);

  useEffect(() => {
    if (authLoading) return;
    let active = true;
    const localSongs = readLocalSetlist(window.localStorage);
    if (!user) {
      queueMicrotask(() => { if (active) { setSongs(localSongs); setLoading(false); } });
      return () => { active = false; };
    }
    queueMicrotask(() => {
      if (!active) return;
      setLoading(true);
      void loadAccountSongs(user.id, localSongs)
        .catch(() => { if (active) setSongs(localSongs); })
        .finally(() => { if (active) setLoading(false); });
    });
    return () => { active = false; };
  }, [authLoading, loadAccountSongs, user]);

  const persist = useCallback(async (nextSongs: SetlistSong[]) => {
    const previousSongs = songs;
    const normalizedSongs = nextSongs.map(toSetlistSong);
    setSongs(normalizedSongs);
    try {
      if (!user) { writeLocalSetlist(window.localStorage, normalizedSongs); return; }
      const rows = normalizedSongs.map((song, position) => ({ user_id: user.id, ...song, position }));
      if (rows.length > 0) {
        const { error: upsertError } = await supabase.from("user_setlist_items").upsert(rows, { onConflict: "user_id,tj_number" });
        if (upsertError) throw upsertError;
        const keptNumbers = new Set(nextSongs.map((song) => song.tj_number));
        const removedNumbers = previousSongs.filter((song) => !keptNumbers.has(song.tj_number)).map((song) => song.tj_number);
        if (removedNumbers.length > 0) {
          const { error: deleteError } = await supabase.from("user_setlist_items").delete().eq("user_id", user.id).in("tj_number", removedNumbers);
          if (deleteError) throw deleteError;
        }
      } else {
        const { error: deleteError } = await supabase.from("user_setlist_items").delete().eq("user_id", user.id);
        if (deleteError) throw deleteError;
      }
    } catch (error) {
      setSongs(previousSongs);
      throw error;
    }
  }, [songs, supabase, user]);

  const addSong = useCallback(async (song: SetlistSong) => {
    if (songs.some((item) => item.tj_number === song.tj_number)) return;
    try {
      await persist([...songs, toSetlistSong(song)]);
    } catch (error) {
      // 저장에 실패해 원래 목록으로 되돌아간 경우엔 추가 알림 대신 오류 알림을 띄운다.
      showToast({ kind: "error" });
      throw error;
    }
    showToast({ kind: "added", title: song.title });
  }, [persist, showToast, songs]);
  const removeSong = useCallback(async (tjNumber: string) => persist(songs.filter((song) => song.tj_number !== tjNumber)), [persist, songs]);
  /** 드래그한 곡을 대상 곡 위치로 옮기고 로컬 또는 DB position 순서를 저장한다. */
  const moveSong = useCallback(async (activeTjNumber: string, overTjNumber: string) => {
    const fromIndex = songs.findIndex((song) => song.tj_number === activeTjNumber);
    const toIndex = songs.findIndex((song) => song.tj_number === overTjNumber);
    if (fromIndex < 0 || toIndex < 0 || fromIndex === toIndex) return;
    const nextSongs = [...songs];
    const [movedSong] = nextSongs.splice(fromIndex, 1);
    nextSongs.splice(toIndex, 0, movedSong);
    await persist(nextSongs);
  }, [persist, songs]);
  const clearSongs = useCallback(async () => persist([]), [persist]);

  return <SetlistContext.Provider value={{ songs, loading, addSong, removeSong, moveSong, clearSongs }}>
    {children}
    {toast && <div className="pointer-events-none fixed inset-x-0 bottom-[max(4.5rem,calc(env(safe-area-inset-bottom)+4.5rem))] z-[110] flex justify-center px-4">
      <div key={toast.id} role="status" aria-live="polite" className={`toast-enter flex max-w-full items-center gap-1.5 rounded-full px-4 py-2.5 text-[clamp(0.75rem,3.2vw,0.875rem)] font-bold text-white shadow-lg ${toast.kind === "error" ? "bg-[#cc4117]" : "bg-[#007a5a]"}`}>
        {toast.kind === "added"
          ? <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" className="size-4 shrink-0" aria-hidden="true"><path d="m5 12 5 5 9-10" /></svg>
          : <span className="shrink-0" aria-hidden="true">!</span>}
        <span className="whitespace-nowrap">{toast.kind === "added" ? "셋리스트에 추가했어요" : "셋리스트에 추가하지 못했어요"}</span>
        {toast.title && <span className="min-w-0 max-w-[8.5rem] truncate font-semibold text-white/80">· {toast.title}</span>}
      </div>
    </div>}
  </SetlistContext.Provider>;
}

export function useSetlist(): SetlistContextValue {
  const context = useContext(SetlistContext);
  if (!context) throw new Error("useSetlist는 SetlistProvider 안에서 사용해야 합니다.");
  return context;
}
