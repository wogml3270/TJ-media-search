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

/** 카카오 로그인 원형 버튼에 쓰는 공식 말풍선 심볼이다. */
function KakaoIcon() {
  return <svg viewBox="0 0 24 24" className="size-7" aria-hidden="true"><path fill="#191919" d="M12 3.2C6.62 3.2 2.2 6.52 2.2 10.62c0 2.58 1.68 4.85 4.24 6.16-.18.65-.62 2.33-.72 2.7-.11.45.16.44.34.32.14-.09 2.18-1.48 3.07-2.08.92.14 1.88.22 2.87.22 5.38 0 9.8-3.32 9.8-7.32S17.38 3.2 12 3.2Z" /></svg>;
}

/** Google 로그인 원형 버튼에 쓰는 공식 4색 G 로고다. */
function GoogleIcon() {
  return <svg viewBox="0 0 48 48" className="size-6" aria-hidden="true">
    <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5Z" />
    <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65Z" />
    <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19Z" />
    <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48Z" />
  </svg>;
}

/** 로그인 상태와 Google·Kakao OAuth 진입점을 화면 전체 모달로 제공한다. */
export function AuthMenu() {
  const { user, loading, signIn, signOut } = useAuth();
  const [open, setOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [agreedTerms, setAgreedTerms] = useState(false);
  const [agreedPrivacy, setAgreedPrivacy] = useState(false);
  const [hint, setHint] = useState(false);
  const agreed = agreedTerms && agreedPrivacy;
  const displayName = user?.user_metadata?.full_name || user?.user_metadata?.name || user?.email?.split("@")[0] || "사용자";
  const avatarUrl = getUserAvatarUrl(user);

  function closeModal() {
    if (pending) return;
    setOpen(false); setError(null); setHint(false); setAgreedTerms(false); setAgreedPrivacy(false);
  }

  async function handleSignIn(provider: "google" | "kakao") {
    if (!agreed) { setHint(true); return; }
    setPending(true); setError(null); setHint(false);
    try { await signIn(provider); }
    catch (cause) { setError(cause instanceof Error ? cause.message : "로그인을 시작하지 못했습니다."); setPending(false); }
  }

  async function handleSignOut() {
    setPending(true); setError(null);
    try { await signOut(); setOpen(false); }
    catch (cause) { setError(cause instanceof Error ? cause.message : "로그아웃하지 못했습니다."); }
    finally { setPending(false); }
  }

  const consentRowClass = `flex cursor-pointer items-center gap-2 rounded-xl px-2 py-1.5 transition-colors hover:bg-stone-50 ${hint ? "bg-purple-50 ring-1 ring-purple-200" : ""}`;
  const socialButtonClass = `inline-flex size-14 items-center justify-center rounded-full shadow-sm transition active:scale-95 disabled:cursor-not-allowed disabled:opacity-40 ${agreed ? "" : "pointer-events-none"}`;

  const modal = open ? <div role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) closeModal(); }} onKeyDown={(event) => { if (event.key === "Escape") closeModal(); }} className="fixed inset-0 z-100 flex items-center justify-center bg-stone-950/45 p-4 backdrop-blur-[3px]">
    <div role="dialog" aria-modal="true" aria-labelledby="auth-modal-title" className="result-enter relative grid w-full max-w-xs gap-4 rounded-3xl bg-white p-5 text-left shadow-2xl sm:p-6">
      <button type="button" autoFocus aria-label="로그인 창 닫기" disabled={pending} onClick={closeModal} className="absolute right-3 top-3 flex size-10 items-center justify-center rounded-full text-stone-400 hover:bg-stone-100 hover:text-stone-700 disabled:opacity-50"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" className="size-5" aria-hidden="true"><path d="m7 7 10 10M17 7 7 17" /></svg></button>
      {user ? <>
        <div className="flex items-center gap-3 pr-10"><ProfileAvatar key={avatarUrl ?? "default-modal"} avatarUrl={avatarUrl} name={`${displayName} 프로필`} /><div className="min-w-0"><h2 id="auth-modal-title" className="truncate text-lg font-bold text-stone-800">{displayName}</h2><p className="mt-0.5 truncate text-sm text-stone-500">{user.email || "소셜 계정으로 로그인됨"}</p></div></div>
        <button type="button" disabled={pending} onClick={() => void handleSignOut()} className="min-h-11 rounded-full border border-stone-300 font-bold text-stone-600 disabled:opacity-50">로그아웃</button>
      </> : <>
        <h2 id="auth-modal-title" className="pr-8 text-xl font-bold text-stone-800">로그인</h2>
        <div className="flex items-center justify-center gap-4 py-1">
          <span className="relative inline-flex" onClick={() => { if (!agreed && !pending) setHint(true); }}>
            <button type="button" disabled={!agreed || pending} aria-label="카카오 로그인" title="카카오 로그인" onClick={() => void handleSignIn("kakao")} className={`${socialButtonClass} bg-[#FEE500]`}><KakaoIcon /></button>
          </span>
          <span className="relative inline-flex" onClick={() => { if (!agreed && !pending) setHint(true); }}>
            <button type="button" disabled={!agreed || pending} aria-label="Google 로그인" title="Google 로그인" onClick={() => void handleSignIn("google")} className={`${socialButtonClass} border border-stone-200 bg-white hover:bg-stone-50`}><GoogleIcon /></button>
          </span>
        </div>
        <div className="grid gap-1">
          <label className={consentRowClass}>
            <input type="checkbox" checked={agreedTerms} onChange={(event) => { setAgreedTerms(event.target.checked); setHint(false); }} className="size-4 shrink-0 accent-[#4a154b]" />
            <span className="min-w-0 flex-1 whitespace-nowrap text-xs font-medium text-stone-600">(필수) 이용약관 동의</span>
            <Link href="/terms" target="_blank" rel="noopener noreferrer" onClick={(event) => event.stopPropagation()} className="shrink-0 rounded-full bg-[#f9f0ff] px-2 py-1 text-[11px] font-bold leading-none text-[#4a154b] hover:bg-purple-100">보기</Link>
          </label>
          <label className={consentRowClass}>
            <input type="checkbox" checked={agreedPrivacy} onChange={(event) => { setAgreedPrivacy(event.target.checked); setHint(false); }} className="size-4 shrink-0 accent-[#4a154b]" />
            <span className="min-w-0 flex-1 whitespace-nowrap text-xs font-medium text-stone-600">(필수) 개인정보처리방침 동의</span>
            <Link href="/privacy" target="_blank" rel="noopener noreferrer" onClick={(event) => event.stopPropagation()} className="shrink-0 rounded-full bg-[#f9f0ff] px-2 py-1 text-[11px] font-bold leading-none text-[#4a154b] hover:bg-purple-100">보기</Link>
          </label>
        </div>
        {hint && !agreed && <p role="status" className="text-center text-xs font-semibold text-[#4a154b]">약관에 먼저 동의해 주세요.</p>}
      </>}
      {error && <p role="alert" className="rounded-lg bg-orange-50 p-3 text-sm text-orange-700">{error}</p>}
    </div>
  </div> : null;

  return <div className="shrink-0 text-left">
    <button type="button" disabled={loading} aria-haspopup="dialog" aria-expanded={open} onClick={() => { if (open) closeModal(); else { setOpen(true); setError(null); setHint(false); } }} className="flex h-9 items-center gap-1.5 rounded-full border border-stone-200 bg-white/90 pl-1.5 pr-3 text-[clamp(0.7rem,2.9vw,0.8rem)] font-bold text-[#4a154b] shadow-sm transition active:scale-95 disabled:opacity-50">
      {user ? <ProfileAvatar key={avatarUrl ?? "default"} avatarUrl={avatarUrl} name={`${displayName} 프로필`} compact /> : <span className="flex size-6 items-center justify-center rounded-full bg-purple-100 text-sm leading-none" aria-hidden="true">♬</span>}
      <span className="max-w-[clamp(4.5rem,26vw,10rem)] truncate whitespace-nowrap">{loading ? "확인 중" : user ? displayName : "로그인"}</span>
    </button>
    {modal && createPortal(modal, document.body)}
  </div>;
}
