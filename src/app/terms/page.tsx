import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "이용약관",
  description: "TJ 노래 검색 이용약관 — 서비스 내용, 회원가입, 데이터 저장, 이용자 의무, 책임 제한 안내",
  alternates: { canonical: "/terms" },
};

const H2 = "break-words text-[clamp(1rem,3.3vw,1.15rem)] font-bold leading-snug text-stone-900";
const P = "mt-2 break-words text-stone-700 [overflow-wrap:anywhere]";
const LIST = "mt-2 list-disc space-y-1 pl-5 text-stone-700 marker:text-[#4a154b]";

export default function TermsPage() {
  return <main className="mx-auto min-h-dvh w-full min-w-0 max-w-3xl px-[clamp(1rem,5vw,2rem)] py-[clamp(1.5rem,7vw,4rem)] text-left">
    <Link href="/" className="font-bold text-[#4a154b]">← TJ 노래 검색</Link>
    <article className="mt-6 min-w-0 rounded-2xl bg-white p-[clamp(1rem,4.6vw,2.5rem)] shadow-sm">
      <h1 className="text-[clamp(1.55rem,7vw,2.5rem)] font-bold leading-tight text-stone-900">이용약관</h1>
      <p className="mt-2 text-[13px] leading-relaxed text-stone-500">시행일: 2026년 8월 6일 · 최종 개정일: 2026년 12월 31일</p>
      <p className="mt-4 break-words text-[clamp(0.86rem,2.4vw,0.95rem)] leading-[1.8] text-stone-700 [overflow-wrap:anywhere]">
        본 약관은 재희(박재희)(이하 “운영자”)가 제공하는 TJ 노래 검색(<span className="break-all">https://tj-media-search.vercel.app</span>, 이하 “서비스”)의 이용 조건과 절차, 이용자와 운영자의 권리·의무 및 책임 사항을 정합니다.
      </p>

      <div className="mt-8 grid min-w-0 grid-cols-1 gap-9 text-[clamp(0.86rem,2.4vw,0.95rem)] leading-[1.8]">

        <section className="min-w-0">
          <h2 className={H2}>제1조 (목적)</h2>
          <p className={P}>이 약관은 운영자가 제공하는 서비스의 이용에 관하여 운영자와 이용자 간의 권리, 의무 및 책임 사항, 기타 필요한 사항을 규정하는 것을 목적으로 합니다.</p>
        </section>

        <section className="min-w-0">
          <h2 className={H2}>제2조 (용어의 정의)</h2>
          <ul className={LIST}>
            <li>“서비스”란 운영자가 TJ 노래방 반주곡 검색과 개인 셋리스트 관리를 위해 제공하는 웹 애플리케이션 및 관련 기능 일체를 말합니다.</li>
            <li>“이용자”란 이 약관에 따라 서비스를 이용하는 자(비로그인 이용자를 포함합니다)를 말합니다.</li>
            <li>“회원”이란 Google 또는 Kakao 계정으로 로그인하여 서비스를 이용하는 자를 말합니다.</li>
            <li>“셋리스트”란 이용자가 부를 곡을 모아 저장·정렬한 목록을 말합니다.</li>
            <li>“계정 셋리스트”란 회원의 계정과 연결되어 데이터베이스에 저장되는 셋리스트를, “비로그인 셋리스트”란 이용자 브라우저의 localStorage에만 저장되는 셋리스트를 말합니다.</li>
          </ul>
        </section>

        <section className="min-w-0">
          <h2 className={H2}>제3조 (약관의 효력 및 변경)</h2>
          <ul className={LIST}>
            <li>이 약관은 서비스 화면에 게시함으로써 효력이 발생합니다.</li>
            <li>운영자는 관련 법령을 위배하지 않는 범위에서 이 약관을 변경할 수 있습니다.</li>
            <li>약관을 변경하는 경우 운영자는 변경 내용과 시행일을 명시하여 시행일 최소 7일 전에 서비스 화면을 통해 공지합니다. 이용자에게 불리하거나 중요한 변경(수집 정보, 이용 제한, 책임 제한 등)은 시행일 최소 30일 전에 공지합니다.</li>
            <li>변경된 약관의 시행일 이후 이용자가 서비스를 계속 이용하는 경우 변경된 약관에 동의한 것으로 봅니다. 변경 내용에 동의하지 않는 이용자는 서비스 이용을 중단하고 회원 탈퇴를 요청할 수 있습니다.</li>
          </ul>
        </section>

        <section className="min-w-0">
          <h2 className={H2}>제4조 (서비스의 내용 및 변경·중단)</h2>
          <ul className={LIST}>
            <li>서비스는 TJ 노래방 반주곡을 제목·가수·작사·작곡·곡번호로 검색하는 기능, 이달의 신곡 확인 기능, 개인 셋리스트 기능(리스트·그리드 보기, 정렬, 목록 복사, 오늘 부른 곡 체크), TJ 유튜브 미리보기 및 연결 링크 기능을 제공합니다.</li>
            <li>서비스는 무료로 제공되며, 운영자는 별도의 대가를 요구하지 않습니다.</li>
            <li>서비스는 개인이 운영하는 비공식 프로젝트로서, 원본 데이터 제공처(TJ미디어 등)의 변경·점검, 외부 서비스(YouTube, Supabase, Vercel 등)의 장애, 시스템 점검, 운영상 필요에 따라 사전 고지 없이 일부 또는 전부 기능이 변경되거나 일시 중단될 수 있습니다.</li>
            <li>운영자는 서비스의 내용·기능을 변경하거나 종료할 수 있으며, 서비스 종료 시 합리적인 기간을 두고 서비스 화면을 통해 안내합니다. 서비스 종료 시 비로그인 localStorage 데이터와 계정 셋리스트는 복구할 수 없습니다.</li>
          </ul>
        </section>

        <section className="min-w-0">
          <h2 className={H2}>제5조 (회원가입 및 계정 관리)</h2>
          <ul className={LIST}>
            <li>회원가입은 이용자가 Google 또는 Kakao 계정으로 OAuth 로그인을 선택하고 인증을 완료하는 방법으로 이루어집니다. 별도의 회원가입 절차는 없습니다.</li>
            <li>이용자는 타인의 계정을 도용하거나 타인의 정보를 부정하게 사용해서는 안 됩니다.</li>
            <li>이용자는 자신의 Google·Kakao 계정과 로그인 수단을 안전하게 관리할 책임이 있으며, 계정 관리 소홀로 발생한 손해에 대해서는 운영자가 책임을 지지 않습니다.</li>
            <li>회원은 언제든지 화면의 계정 메뉴에서 로그아웃할 수 있고, 계정 삭제(회원 탈퇴)를 이메일로 요청할 수 있습니다. 탈퇴 시 계정 정보와 계정 셋리스트는 삭제되며 복구할 수 없습니다.</li>
          </ul>
        </section>

        <section className="min-w-0">
          <h2 className={H2}>제6조 (데이터 저장 및 병합)</h2>
          <ul className={LIST}>
            <li>비로그인 상태에서 만든 셋리스트, 오늘 부른 곡 체크, 보기 방식 설정은 이용자 브라우저의 localStorage에만 저장됩니다.</li>
            <li>이용자가 로그인하면 브라우저에 저장된 비로그인 셋리스트가 계정 셋리스트로 병합될 수 있으며, 이후 셋리스트는 계정과 연결되어 기기 간에 동기화됩니다.</li>
            <li>이용자가 브라우저(또는 앱) 데이터를 삭제하거나 기기를 초기화하면 localStorage에 저장된 비로그인 데이터는 복구할 수 없습니다. 계정 셋리스트도 회원 탈퇴·삭제 요청 또는 운영자의 데이터 정리로 삭제될 경우 복구할 수 없습니다.</li>
            <li>이용자는 ‘내 셋리스트’에서 저장된 곡을 직접 삭제하거나 ‘전체 비우기’로 비울 수 있습니다.</li>
          </ul>
        </section>

        <section className="min-w-0">
          <h2 className={H2}>제7조 (이용자의 의무 및 금지 행위)</h2>
          <p className={P}>이용자는 다음 각 호의 행위를 해서는 안 됩니다.</p>
          <ul className={LIST}>
            <li>비정상적으로 대량의 요청을 보내거나 자동화된 크롤링·스크래핑·어뷰징으로 서비스나 외부 데이터 제공처에 부담을 주는 행위</li>
            <li>서비스의 정상적인 운영을 방해하거나 장애를 유발하는 행위</li>
            <li>타인의 권리(저작권, 초상권, 개인정보 등)를 침해하는 행위</li>
            <li>서비스나 외부 서비스의 보안 취약점을 악용하거나 비인가된 접근을 시도하는 행위</li>
            <li>관련 법령, 공공질서 또는 미풍양속에 위반하는 행위</li>
            <li>그 밖에 운영자가 서비스의 목적에 비추어 부적절하다고 판단하는 행위</li>
          </ul>
        </section>

        <section className="min-w-0">
          <h2 className={H2}>제8조 (저작권 및 지식재산권·외부 링크)</h2>
          <ul className={LIST}>
            <li>서비스의 화면 구성, 디자인, 프로그램 등 운영자가 직접 제작한 콘텐츠의 저작권은 운영자에게 있습니다.</li>
            <li>‘TJ’, TJ 노래방 상표, 음원, 곡 정보, 영상 및 관련 콘텐츠의 권리는 각 권리자(TJ미디어, YouTube, 각 음원·영상 권리자 등)에게 있습니다.</li>
            <li>본 서비스는 TJ미디어의 공식 서비스가 아니며, TJ미디어와 제휴·후원 관계에 있지 않습니다.</li>
            <li>서비스에는 YouTube 등 외부 사이트로 이동하는 링크와 TJ 유튜브 미리보기가 포함됩니다. 이용자가 외부 링크를 통해 이동한 경우 해당 플랫폼의 이용약관과 개인정보처리방침이 적용되며, 운영자는 외부 플랫폼의 콘텐츠나 정책에 책임을 지지 않습니다.</li>
          </ul>
        </section>

        <section className="min-w-0">
          <h2 className={H2}>제9조 (면책 및 책임의 제한)</h2>
          <ul className={LIST}>
            <li>서비스가 제공하는 곡 번호, 제목, 가수, 작사·작곡가, 신곡 정보, TJ 유튜브 영상 매칭 정보는 원본 제공처의 사정이나 수집 시점에 따라 실제 정보와 차이가 있거나 누락·오류가 있을 수 있으며, 운영자는 정보의 완전성·정확성을 보증하지 않습니다.</li>
            <li>운영자는 천재지변, 전쟁, 통신 장애, 정전 등 불가항력과 TJ미디어, YouTube, Supabase, Vercel, Google, Kakao 등 외부 서비스의 장애·정책 변경으로 인한 서비스 중단·데이터 손실에 대해 책임을 지지 않습니다.</li>
            <li>운영자는 이용자의 귀책 사유(브라우저 데이터 삭제, 계정 관리 소홀, 약관 위반 등)로 발생한 손해에 대해 책임을 지지 않습니다.</li>
            <li>서비스는 개인적인 검색 편의를 위해 있는 그대로(AS-IS) 제공되며, 운영자는 고의 또는 중대한 과실이 없는 한 서비스 이용으로 발생한 손해에 대해 책임을 지지 않습니다. 다만 운영자의 고의 또는 중과실로 인한 손해는 그러하지 않습니다.</li>
          </ul>
        </section>

        <section className="min-w-0">
          <h2 className={H2}>제10조 (이용 제한 및 계약 해지)</h2>
          <ul className={LIST}>
            <li>운영자는 이용자가 제7조의 의무를 위반하거나 서비스 운영을 방해하는 경우, 사전 통지 없이 해당 이용자의 서비스 이용을 제한하거나 계정 셋리스트를 삭제할 수 있습니다.</li>
            <li>회원은 언제든지 로그아웃하거나 이메일로 회원 탈퇴(계정 삭제)를 요청하여 이용 계약을 해지할 수 있습니다.</li>
            <li>이용 제한 또는 탈퇴로 인해 저장된 셋리스트가 삭제될 수 있으며, 삭제된 데이터는 복구할 수 없습니다.</li>
          </ul>
        </section>

        <section className="min-w-0">
          <h2 className={H2}>제11조 (준거법 및 관할)</h2>
          <ul className={LIST}>
            <li>이 약관은 대한민국 법령에 따라 규율되고 해석됩니다.</li>
            <li>서비스 이용과 관련하여 운영자와 이용자 간에 분쟁이 발생한 경우, 관련 법령에 따른 협의 또는 조정으로 해결하도록 노력하며, 소송이 필요한 경우 「민사소송법」에 따른 관할 법원을 제1심 전속 관할 법원으로 합니다.</li>
          </ul>
        </section>

        <section className="min-w-0">
          <h2 className={H2}>제12조 (문의처)</h2>
          <ul className={LIST}>
            <li>운영자: 재희(박재희)</li>
            <li>이메일: <a href="mailto:wogml3270@gmail.com" className="break-all font-semibold text-[#4a154b] underline underline-offset-2">wogml3270@gmail.com</a></li>
          </ul>
        </section>

        <section className="min-w-0">
          <h2 className={H2}>부칙</h2>
          <ul className={LIST}>
            <li>이 약관은 2026년 12월 31일부터 시행합니다.</li>
            <li>최초 시행일: 2026년 8월 6일 / 최종 개정일: 2026년 12월 31일(전체 조항 상세 보강).</li>
          </ul>
        </section>

      </div>
    </article>
  </main>;
}
