import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = { title: "개인정보처리방침", description: "TJ 노래 검색 개인정보처리방침", alternates: { canonical: "/privacy" } };

export default function PrivacyPage() {
  return <main className="mx-auto min-h-dvh w-full max-w-3xl px-[clamp(1rem,5vw,2rem)] py-[clamp(2rem,8vw,4rem)] text-left">
    <Link href="/" className="font-bold text-[#4a154b]">← TJ 노래 검색</Link>
    <article className="mt-8 rounded-2xl bg-white p-[clamp(1.25rem,5vw,2.5rem)] shadow-sm">
      <h1 className="text-[clamp(1.8rem,8vw,2.6rem)] font-bold">개인정보처리방침</h1><p className="mt-2 text-sm text-stone-500">시행일: 2026년 8월 6일</p>
      <div className="mt-8 grid gap-7 leading-7 text-stone-700">
        <section><h2 className="text-lg font-bold text-stone-900">1. 수집하는 정보</h2><p className="mt-2">Google 또는 Kakao 로그인 시 소셜 제공자가 전달하는 사용자 식별자, 이메일, 이름·프로필 이미지와 로그인 기록을 처리할 수 있습니다. 로그인 사용자가 만든 셋리스트의 곡 정보도 계정과 함께 저장합니다.</p></section>
        <section><h2 className="text-lg font-bold text-stone-900">2. 비로그인 이용</h2><p className="mt-2">비로그인 셋리스트, 오늘 부른 곡 체크, 보기 방식 설정은 사용자의 브라우저 localStorage에만 저장됩니다. 브라우저 데이터 삭제 시 함께 사라지며 서비스 서버로 동기화되지 않습니다.</p></section>
        <section><h2 className="text-lg font-bold text-stone-900">3. 이용 목적과 보유 기간</h2><p className="mt-2">정보는 로그인, 사용자 식별, 셋리스트 동기화와 서비스 보안을 위해 이용합니다. 계정 연동 정보와 셋리스트는 회원 탈퇴 또는 삭제 요청 시까지 보유하며, 법령상 의무가 있는 경우 해당 기간 동안 별도 보관할 수 있습니다.</p></section>
        <section><h2 className="text-lg font-bold text-stone-900">4. 외부 서비스</h2><p className="mt-2">인증과 데이터베이스에는 Supabase, 서비스 호스팅에는 Vercel을 이용합니다. 소셜 로그인 과정에는 사용자가 선택한 Google 또는 Kakao의 정책이 함께 적용됩니다.</p></section>
        <section><h2 className="text-lg font-bold text-stone-900">5. 이용자의 권리</h2><p className="mt-2">이용자는 자신의 셋리스트를 삭제하거나 로그아웃할 수 있으며, 개인정보 열람·정정·삭제 또는 계정 삭제가 필요한 경우 서비스 운영자가 안내한 연락 채널을 통해 요청할 수 있습니다.</p></section>
        <section><h2 className="text-lg font-bold text-stone-900">6. 변경 고지</h2><p className="mt-2">방침 내용이 변경되면 시행 전에 서비스 화면을 통해 알립니다.</p></section>
      </div>
    </article>
  </main>;
}
