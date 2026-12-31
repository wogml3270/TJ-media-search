"use client";

import { useState } from "react";
import Link from "next/link";
import { createPortal } from "react-dom";
import { getUserAvatarUrl } from "@/lib/auth-profile";
import { useAuth } from "./auth-provider";

/** 공급자 이미지가 없거나 로딩에 실패하면 사람 모양의 기본 프로필을 보여준다. */
function ProfileAvatar({ avatarUrl, name, compact = false }: { avatarUrl: string | null; name: string; compact?: boolean }) {
  const [failed, setFailed] = useState(false);
  const showImage = Boolean(avatarUrl) && !failed;
  return <span className={`relative flex shrink-0 items-center justify-center overflow-hidden rounded-full bg-purple-100 text-[#4a154b] ${compact ? "size-6" : "size-8"}`} aria-hidden="true">
    {showImage ? <>
      {/* OAuth 공급자마다 이미지 호스트가 달라 onError 대체가 가능한 일반 img를 사용한다. */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={avatarUrl!} alt="" referrerPolicy="no-referrer" onError={() => setFailed(true)} className="size-full object-cover" />
    </> : <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className={compact ? "size-4" : "size-5"}><circle cx="12" cy="8" r="3" /><path d="M5.5 20a6.5 6.5 0 0 1 13 0" /></svg>}
    <span className="sr-only">{name}</span>
  </span>;
}

/** 로그인 상태와 Google·Kakao OAuth 진입점을 화면 전체 모달로 제공한다. */
export function AuthMenu() {
  const { user, loading, signIn, signOut } = useAuth();
  const [open, setOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const displayName = user?.user_metadata?.full_name || user?.user_metadata?.name || user?.email?.split("@")[0] || "사용자";
  const avatarUrl = getUserAvatarUrl(user);

  async function handleSignIn(provider: "google" | "kakao") {
    setPending(true); setError(null);
    try { await signIn(provider); }
    catch (cause) { setError(cause instanceof Error ? cause.message : "로그인을 시작하지 못했습니다."); setPending(false); }
  }

  async function handleSignOut() {
    setPending(true); setError(null);
    try { await signOut(); setOpen(false); }
    catch (cause) { setError(cause instanceof Error ? cause.message : "로그아웃하지 못했습니다."); }
    finally { setPending(false); }
  }

  const modal = open ? <div role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget && !pending) setOpen(false); }} onKeyDown={(event) => { if (event.key === "Escape" && !pending) setOpen(false); }} className="fixed inset-0 z-100 flex items-center justify-center bg-stone-950/45 p-4 backdrop-blur-[3px]">
    <div role="dialog" aria-modal="true" aria-labelledby="auth-modal-title" className="result-enter relative grid w-full max-w-sm gap-4 rounded-3xl bg-white p-5 text-left shadow-2xl sm:p-6">
      <button type="button" autoFocus aria-label="로그인 창 닫기" disabled={pending} onClick={() => setOpen(false)} className="absolute right-3 top-3 flex size-10 items-center justify-center rounded-full text-stone-400 hover:bg-stone-100 hover:text-stone-700 disabled:opacity-50"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" className="size-5" aria-hidden="true"><path d="m7 7 10 10M17 7 7 17" /></svg></button>
      {user ? <>
        <div className="flex items-center gap-3 pr-10"><ProfileAvatar key={avatarUrl ?? "default-modal"} avatarUrl={avatarUrl} name={`${displayName} 프로필`} /><div className="min-w-0"><h2 id="auth-modal-title" className="truncate text-xl font-bold text-stone-800">{displayName}</h2><p className="mt-0.5 truncate text-sm text-stone-500">{user.email || "소셜 계정으로 로그인됨"}</p></div></div>
        <p className="rounded-xl bg-purple-50 p-4 text-sm leading-relaxed text-[#4a154b]">로그인 상태에서는 셋리스트가 계정에 저장되어 다른 기기에서도 이어서 사용할 수 있어요.</p>
        <button type="button" disabled={pending} onClick={() => void handleSignOut()} className="min-h-12 rounded-full border border-stone-300 font-bold text-stone-600 disabled:opacity-50">로그아웃</button>
      </> : <>
        <div className="pr-10"><h2 id="auth-modal-title" className="text-lg font-bold text-stone-800 sm:text-xl">셋리스트를 안전하게 보관하세요</h2><p className="mt-2 text-sm leading-relaxed text-stone-500">로그인 전에는 이 브라우저에, 로그인 후에는 내 계정에 저장됩니다.</p></div>
        <button type="button" disabled={pending} onClick={() => void handleSignIn("kakao")} className="min-h-12 rounded-full bg-[#FEE500] font-bold text-[#191919] disabled:opacity-50">카카오로 계속하기</button>
        <button type="button" disabled={pending} onClick={() => void handleSignIn("google")} className="min-h-12 rounded-full border border-stone-300 bg-white font-bold text-stone-700 disabled:opacity-50">Google로 계속하기</button>
        <p className="text-xs leading-relaxed text-stone-400">계속하면 <Link href="/terms" className="underline">이용약관</Link>과 <Link href="/privacy" className="underline">개인정보처리방침</Link>에 동의하는 것으로 간주합니다.</p>
      </>}
      {error && <p role="alert" className="rounded-lg bg-orange-50 p-3 text-sm text-orange-700">{error}</p>}
    </div>
  </div> : null;

  return <div className="shrink-0 text-left">
    <button type="button" disabled={loading} aria-haspopup="dialog" aria-expanded={open} onClick={() => setOpen((current) => !current)} className="flex h-9 items-center gap-1.5 rounded-full border border-stone-200 bg-white/90 pl-1.5 pr-3 text-[clamp(0.7rem,2.9vw,0.8rem)] font-bold text-[#4a154b] shadow-sm transition active:scale-95 disabled:opacity-50">
      {user ? <ProfileAvatar key={avatarUrl ?? "default"} avatarUrl={avatarUrl} name={`${displayName} 프로필`} compact /> : <span className="flex size-6 items-center justify-center rounded-full bg-purple-100 text-sm leading-none" aria-hidden="true">♬</span>}
      <span className="max-w-[clamp(4.5rem,26vw,10rem)] truncate whitespace-nowrap">{loading ? "확인 중" : user ? displayName : "로그인"}</span>
    </button>
    {modal && createPortal(modal, document.body)}
  </div>;
}
