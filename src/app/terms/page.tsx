import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = { title: "이용약관", description: "TJ 노래 검색 이용약관", alternates: { canonical: "/terms" } };

export default function TermsPage() {
  return <main className="mx-auto min-h-dvh w-full max-w-3xl px-[clamp(1rem,5vw,2rem)] py-[clamp(2rem,8vw,4rem)] text-left">
    <Link href="/" className="font-bold text-[#4a154b]">← TJ 노래 검색</Link>
    <article className="mt-8 rounded-2xl bg-white p-[clamp(1.25rem,5vw,2.5rem)] shadow-sm">
      <h1 className="text-[clamp(1.8rem,8vw,2.6rem)] font-bold">이용약관</h1><p className="mt-2 text-sm text-stone-500">시행일: 2026년 8월 6일</p>
      <div className="mt-8 grid gap-7 leading-7 text-stone-700">
        <section><h2 className="text-lg font-bold text-stone-900">1. 서비스</h2><p className="mt-2">본 서비스는 노래 검색, 최신곡 확인과 개인 셋리스트 관리 기능을 제공합니다. 운영상 필요한 경우 기능이 변경되거나 일시 중단될 수 있습니다.</p></section>
        <section><h2 className="text-lg font-bold text-stone-900">2. 계정</h2><p className="mt-2">이용자는 Google 또는 Kakao 계정으로 로그인할 수 있으며 자신의 계정과 로그인 수단을 안전하게 관리해야 합니다. 타인의 계정을 사용하거나 서비스 운영을 방해해서는 안 됩니다.</p></section>
        <section><h2 className="text-lg font-bold text-stone-900">3. 데이터 이용</h2><p className="mt-2">로그인 전 셋리스트는 현재 브라우저에 저장되고, 로그인 시 계정 셋리스트로 병합될 수 있습니다. 이용자는 저장된 곡을 직접 제거할 수 있습니다.</p></section>
        <section><h2 className="text-lg font-bold text-stone-900">4. 정보의 정확성과 권리</h2><p className="mt-2">곡 정보는 원본 제공처의 변경이나 수집 시점에 따라 실제 정보와 다를 수 있습니다. TJ 및 관련 표장은 각 권리자에게 있으며, 본 프로젝트는 TJ미디어의 공식 서비스가 아닙니다.</p></section>
        <section><h2 className="text-lg font-bold text-stone-900">5. 책임 제한</h2><p className="mt-2">서비스는 개인적인 검색 편의를 위해 제공됩니다. 운영자는 고의 또는 중대한 과실이 없는 한 외부 서비스 장애, 정보 차이 또는 이용자의 기기 데이터 삭제로 발생한 손해에 책임을 지지 않습니다.</p></section>
        <section><h2 className="text-lg font-bold text-stone-900">6. 약관 변경</h2><p className="mt-2">약관이 변경되면 시행 전에 서비스 화면을 통해 알리며, 변경 이후 계속 이용하는 경우 변경된 약관이 적용됩니다.</p></section>
      </div>
    </article>
  </main>;
}
