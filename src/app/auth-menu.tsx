"use client";

import { useState } from "react";
import Link from "next/link";
import { getUserAvatarUrl } from "@/lib/auth-profile";
import { useAuth } from "./auth-provider";

/** 공급자 이미지가 없거나 로딩에 실패하면 사람 모양의 기본 프로필을 보여준다. */
function ProfileAvatar({ avatarUrl, name }: { avatarUrl: string | null; name: string }) {
  const [failed, setFailed] = useState(false);
  const showImage = Boolean(avatarUrl) && !failed;
  return <span className="relative flex size-8 shrink-0 items-center justify-center overflow-hidden rounded-full bg-purple-100 text-[#4a154b]" aria-hidden="true">
    {showImage ? <>
      {/* OAuth 공급자마다 이미지 호스트가 달라 onError 대체가 가능한 일반 img를 사용한다. */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={avatarUrl!} alt="" referrerPolicy="no-referrer" onError={() => setFailed(true)} className="size-full object-cover" />
    </> : <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="size-5"><circle cx="12" cy="8" r="3" /><path d="M5.5 20a6.5 6.5 0 0 1 13 0" /></svg>}
    <span className="sr-only">{name}</span>
  </span>;
}

/** 로그인 상태와 Google·Kakao OAuth 진입점을 작은 팝오버로 제공한다. */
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

  return <div className="relative justify-self-end text-left">
    <button type="button" disabled={loading} onClick={() => setOpen((current) => !current)} className="flex min-h-10 items-center gap-2 rounded-full border border-stone-300 bg-white/90 px-4 text-sm font-bold text-[#4a154b] shadow-sm disabled:opacity-50">
      {user ? <ProfileAvatar key={avatarUrl ?? "default"} avatarUrl={avatarUrl} name={`${displayName} 프로필`} /> : <span className="flex size-8 items-center justify-center rounded-full bg-purple-100" aria-hidden="true">♬</span>}
      {loading ? "확인 중" : user ? displayName : "로그인"}
    </button>
    {open && <div className="absolute right-0 top-full z-50 mt-2 grid w-[min(19rem,calc(100vw-2rem))] gap-3 rounded-2xl border border-stone-200 bg-white p-4 shadow-2xl">
      {user ? <>
        <div><p className="font-bold text-stone-800">{displayName}</p><p className="mt-1 truncate text-xs text-stone-500">{user.email || "소셜 계정으로 로그인됨"}</p></div>
        <p className="rounded-xl bg-purple-50 p-3 text-xs leading-relaxed text-[#4a154b]">로그인 상태에서는 셋리스트가 계정에 저장되어 다른 기기에서도 이어서 사용할 수 있어요.</p>
        <button type="button" disabled={pending} onClick={() => void handleSignOut()} className="min-h-11 rounded-full border border-stone-300 font-bold text-stone-600 disabled:opacity-50">로그아웃</button>
      </> : <>
        <div><p className="font-bold text-stone-800">셋리스트를 안전하게 보관하세요</p><p className="mt-1 text-xs leading-relaxed text-stone-500">로그인 전에는 이 브라우저에, 로그인 후에는 내 계정에 저장됩니다.</p></div>
        <button type="button" disabled={pending} onClick={() => void handleSignIn("kakao")} className="min-h-11 rounded-full bg-[#FEE500] font-bold text-[#191919] disabled:opacity-50">카카오로 계속하기</button>
        <button type="button" disabled={pending} onClick={() => void handleSignIn("google")} className="min-h-11 rounded-full border border-stone-300 bg-white font-bold text-stone-700 disabled:opacity-50">Google로 계속하기</button>
        <p className="text-[0.7rem] leading-relaxed text-stone-400">계속하면 <Link href="/terms" className="underline">이용약관</Link>과 <Link href="/privacy" className="underline">개인정보처리방침</Link>에 동의하는 것으로 간주합니다.</p>
      </>}
      {error && <p role="alert" className="rounded-lg bg-orange-50 p-2 text-xs text-orange-700">{error}</p>}
    </div>}
  </div>;
}
