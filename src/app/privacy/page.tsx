import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "개인정보처리방침",
  description: "TJ 노래 검색 개인정보처리방침 — 수집 항목, 이용 목적, 보유 기간, 위탁·국외 이전, 이용자 권리 안내",
  alternates: { canonical: "/privacy" },
};

const H2 = "break-words text-[clamp(1rem,3.3vw,1.15rem)] font-bold leading-snug text-stone-900";
const P = "mt-2 break-words text-stone-700 [overflow-wrap:anywhere]";
const LIST = "mt-2 list-disc space-y-1 pl-5 text-stone-700 marker:text-[#4a154b]";
const TABLE_WRAP = "mt-3 min-w-0 max-w-full overflow-x-auto rounded-xl border border-stone-200";
const TABLE = "w-full min-w-[36rem] border-collapse text-left text-[13px] leading-relaxed";
const TH = "whitespace-nowrap border-b border-stone-200 bg-stone-50 px-3 py-2 align-top font-bold text-stone-700";
const TD = "border-b border-stone-100 px-3 py-2 align-top text-stone-600";
const NOTE = "mt-2 rounded-xl bg-[#f9f0ff] px-3 py-2.5 text-[13px] leading-relaxed text-stone-600";

export default function PrivacyPage() {
  return <main className="mx-auto min-h-dvh w-full min-w-0 max-w-3xl px-[clamp(1rem,5vw,2rem)] py-[clamp(1.5rem,7vw,4rem)] text-left">
    <Link href="/" className="font-bold text-[#4a154b]">← TJ 노래 검색</Link>
    <article className="mt-6 min-w-0 rounded-2xl bg-white p-[clamp(1rem,4.6vw,2.5rem)] shadow-sm">
      <h1 className="text-[clamp(1.55rem,7vw,2.5rem)] font-bold leading-tight text-stone-900">개인정보처리방침</h1>
      <p className="mt-2 text-[13px] leading-relaxed text-stone-500">시행일: 2026년 8월 6일 · 최종 개정일: 2026년 12월 31일</p>
      <p className="mt-4 break-words text-[clamp(0.86rem,2.4vw,0.95rem)] leading-[1.8] text-stone-700 [overflow-wrap:anywhere]">
        본 개인정보처리방침은 TJ 노래 검색(<span className="break-all">https://tj-media-search.vercel.app</span>, 이하 “서비스”)을 운영하는 재희(박재희)(이하 “운영자”)가 「개인정보 보호법」 등 관련 법령에 따라 이용자의 개인정보를 어떻게 수집·이용·보관·파기하는지 안내하는 문서입니다. 서비스는 개인이 직접 운영하는 무료 프로젝트이며 TJ미디어의 공식 서비스가 아닙니다.
      </p>

      <div className="mt-8 grid min-w-0 grid-cols-1 gap-9 text-[clamp(0.86rem,2.4vw,0.95rem)] leading-[1.8]">

        <section className="min-w-0">
          <h2 className={H2}>1. 수집하는 개인정보 항목 및 수집 방법</h2>
          <p className={P}>서비스는 서비스 제공에 필요한 최소한의 개인정보만 수집합니다.</p>
          <div className={TABLE_WRAP}>
            <table className={TABLE}>
              <thead>
                <tr>
                  <th className={TH}>구분</th>
                  <th className={TH}>수집 항목</th>
                  <th className={TH}>수집 방법</th>
                  <th className={TH}>필수·선택</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td className={`${TD} whitespace-nowrap font-semibold text-stone-700`}>회원(소셜 로그인)</td>
                  <td className={TD}>고유 식별자(user ID), 이메일, 이름(닉네임), 프로필 이미지 URL, 로그인 공급자 정보(Google 또는 Kakao), 인증·세션 기록</td>
                  <td className={TD}>이용자가 Google 또는 Kakao 소셜 로그인을 선택할 때 Supabase Auth를 거쳐 해당 제공자로부터 전달받음</td>
                  <td className={`${TD} whitespace-nowrap`}>필수(로그인 시)</td>
                </tr>
                <tr>
                  <td className={`${TD} whitespace-nowrap font-semibold text-stone-700`}>로그인 서비스 이용</td>
                  <td className={TD}>개인 셋리스트 곡 정보(tj_number, title, artist, lyricist, composer, badges) 및 정렬 순서</td>
                  <td className={TD}>이용자가 셋리스트에 곡을 추가·정렬·삭제할 때 계정(user_id)과 연결해 Supabase 데이터베이스에 저장</td>
                  <td className={`${TD} whitespace-nowrap`}>필수(로그인 후 셋리스트 이용 시)</td>
                </tr>
                <tr>
                  <td className={`${TD} whitespace-nowrap font-semibold text-stone-700`}>자동 생성 정보</td>
                  <td className={TD}>접속 IP, 브라우저·기기 유형, HTTP 요청 로그</td>
                  <td className={TD}>호스팅 사업자 Vercel과 인프라 사업자 Supabase의 보안·운영 로그로 자동 생성</td>
                  <td className={`${TD} whitespace-nowrap`}>자동 수집</td>
                </tr>
                <tr>
                  <td className={`${TD} whitespace-nowrap font-semibold text-stone-700`}>비로그인 이용 정보</td>
                  <td className={TD}>비로그인 셋리스트, 오늘 부른 곡 체크, 보기 방식(grid/list)</td>
                  <td className={TD}>이용자 브라우저의 localStorage에만 저장하며 서버로 전송하지 않음</td>
                  <td className={`${TD} whitespace-nowrap`}>선택(이용자 기기 저장)</td>
                </tr>
                <tr>
                  <td className={`${TD} whitespace-nowrap font-semibold text-stone-700`}>TJ 유튜브 미리보기</td>
                  <td className={TD}>곡 번호, 곡 제목, 가수(검색어)</td>
                  <td className={TD}>서비스 서버(/api/tj-youtube)가 YouTube의 TJ 공식 채널(ziller) 검색 결과를 조회해 영상 ID·썸네일·제목을 반환. 이용자의 개인정보는 YouTube로 전달하지 않음</td>
                  <td className={`${TD} whitespace-nowrap`}>이용 시 조회</td>
                </tr>
              </tbody>
            </table>
          </div>
          <p className={NOTE}>
            비로그인 상태에서 브라우저 localStorage에 저장되는 항목과 키: 비로그인 셋리스트(<code className="break-all">sing-search:setlist:anonymous</code>), 오늘 부른 곡 체크(<code className="break-all">tj-media-search:sung-today</code>), 보기 방식(<code className="break-all">tj-media-search:view-mode</code>). 이 값들은 서버로 전송되지 않습니다.
          </p>
          <p className={P}>
            TJ 유튜브 미리보기 카드에서 썸네일을 누르면 새 탭으로 YouTube가 열리며, 그 시점부터는 Google·YouTube의 이용약관과 개인정보처리방침이 적용됩니다.
          </p>
        </section>

        <section className="min-w-0">
          <h2 className={H2}>2. 개인정보의 수집·이용 목적</h2>
          <ul className={LIST}>
            <li>회원 식별 및 Google·Kakao OAuth 로그인 인증</li>
            <li>계정 기반 개인 셋리스트 저장·동기화(기기 간 연동)</li>
            <li>비로그인 상태에서 만든 셋리스트의 로그인 후 계정 셋리스트 병합</li>
            <li>부정 이용 방지, 서비스 보안 유지 및 장애 대응</li>
            <li>고객 문의·요청 접수 및 처리</li>
          </ul>
          <p className={P}>위 목적 이외의 용도로는 이용하지 않으며, 이용 목적이 변경되는 경우 관련 법령에 따라 필요한 조치를 하고 이 방침을 통해 알립니다.</p>
        </section>

        <section className="min-w-0">
          <h2 className={H2}>3. 개인정보의 보유 및 이용 기간</h2>
          <ul className={LIST}>
            <li><strong className="font-bold text-stone-800">회원 계정 정보 및 계정 셋리스트:</strong> 회원 탈퇴 또는 삭제 요청 시까지 보유하며, 요청을 확인한 뒤 지체 없이 파기합니다.</li>
            <li><strong className="font-bold text-stone-800">비로그인 localStorage 데이터:</strong> 이용자가 브라우저·앱 데이터를 삭제하거나 해당 항목을 직접 제거할 때까지 이용자 기기에 보관합니다. 운영자는 이 데이터를 서버에 보관하지 않습니다.</li>
            <li><strong className="font-bold text-stone-800">관계 법령에 따른 예외:</strong> 아래 법령에 해당하는 경우에 한해 법령이 정한 기간 동안 다른 개인정보와 분리해 보관합니다.
              <ul className="mt-1.5 list-[circle] space-y-1 pl-5 text-stone-600">
                <li>「전자상거래 등에서의 소비자보호에 관한 법률」: 표시·광고에 관한 기록 6개월, 계약 또는 청약철회 등에 관한 기록 5년, 대금결제 및 재화 등의 공급에 관한 기록 5년, 소비자 불만 또는 분쟁처리에 관한 기록 3년. (현재 서비스는 무료로 제공되어 결제·거래 기록은 원칙적으로 생성되지 않습니다.)</li>
                <li>「통신비밀보호법」: 접속 로그 등 통신사실확인자료에 해당하는 경우 최대 3개월.</li>
              </ul>
            </li>
          </ul>
        </section>

        <section className="min-w-0">
          <h2 className={H2}>4. 개인정보의 파기 절차 및 방법</h2>
          <ul className={LIST}>
            <li><strong className="font-bold text-stone-800">파기 절차:</strong> 수집·이용 목적이 달성되거나 보유 기간이 끝나면 지체 없이 파기합니다. 회원 탈퇴 또는 삭제 요청을 받으면 본인 확인 후 해당 계정의 개인정보와 셋리스트를 파기합니다. 법령에 따라 별도 보관해야 하는 정보는 해당 기간 동안 다른 개인정보와 분리해 보관합니다.</li>
            <li><strong className="font-bold text-stone-800">파기 방법:</strong> 데이터베이스에 저장된 전자적 파일은 복구할 수 없는 기술적 방법으로 영구 삭제합니다. 브라우저 localStorage 데이터는 이용자가 브라우저(또는 앱) 설정에서 직접 삭제합니다.</li>
          </ul>
        </section>

        <section className="min-w-0">
          <h2 className={H2}>5. 개인정보 처리 위탁 및 제3자 제공</h2>
          <p className={P}><strong className="font-bold text-stone-800">제3자 제공:</strong> 운영자는 이용자의 개인정보를 원칙적으로 제3자에게 제공하지 않습니다. 다만 법률에 특별한 규정이 있거나 수사기관이 법령에 따라 요청하는 경우 등 법령에 근거한 경우에만 예외적으로 제공할 수 있습니다.</p>
          <p className={P}><strong className="font-bold text-stone-800">처리 위탁:</strong> 서비스 운영을 위해 아래 사업자에게 개인정보 처리를 위탁하고 있습니다.</p>
          <div className={TABLE_WRAP}>
            <table className={TABLE}>
              <thead>
                <tr>
                  <th className={TH}>위탁받는 자</th>
                  <th className={TH}>위탁 업무</th>
                </tr>
              </thead>
              <tbody>
                <tr><td className={`${TD} whitespace-nowrap font-semibold text-stone-700`}>Supabase Inc.</td><td className={TD}>회원 인증(OAuth 연동) 및 데이터베이스 저장·운영</td></tr>
                <tr><td className={`${TD} whitespace-nowrap font-semibold text-stone-700`}>Vercel Inc.</td><td className={TD}>웹 애플리케이션 호스팅, 콘텐츠 전송 및 접속·운영 로그 처리</td></tr>
                <tr><td className={`${TD} whitespace-nowrap font-semibold text-stone-700`}>Google LLC / Kakao Corp.</td><td className={TD}>이용자가 선택한 소셜 로그인 인증</td></tr>
              </tbody>
            </table>
          </div>
          <p className={P}>운영자는 위탁 계약 시 개인정보 보호 관련 법령을 준수하도록 관리·감독합니다.</p>
        </section>

        <section className="min-w-0">
          <h2 className={H2}>6. 개인정보의 국외 이전</h2>
          <p className={P}>Supabase, Vercel, Google, Kakao 등 클라우드 서비스의 특성상 인증·호스팅·로그 데이터가 대한민국 밖(미국 등)의 서버에서 처리·저장될 수 있습니다. 국외 이전 현황은 다음과 같습니다.</p>
          <div className={TABLE_WRAP}>
            <table className={TABLE}>
              <thead>
                <tr>
                  <th className={TH}>이전받는 자</th>
                  <th className={TH}>이전 국가(지역)</th>
                  <th className={TH}>이전 항목</th>
                  <th className={TH}>이전 목적</th>
                  <th className={TH}>보유 기간</th>
                  <th className={TH}>전송 방법</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td className={`${TD} whitespace-nowrap font-semibold text-stone-700`}>Supabase Inc.</td>
                  <td className={TD}>미국 등(데이터센터 소재지에 따라 달라질 수 있음)</td>
                  <td className={TD}>로그인 식별자, 이메일, 이름(닉네임), 프로필 이미지 URL, 셋리스트 정보, 인증·세션 기록</td>
                  <td className={TD}>회원 인증 및 데이터베이스 저장</td>
                  <td className={TD}>회원 탈퇴·삭제 요청 시까지</td>
                  <td className={TD}>서비스 이용 시 HTTPS/TLS 암호화 네트워크를 통한 전송</td>
                </tr>
                <tr>
                  <td className={`${TD} whitespace-nowrap font-semibold text-stone-700`}>Vercel Inc.</td>
                  <td className={TD}>미국 등</td>
                  <td className={TD}>접속 IP, 브라우저·기기 정보, HTTP 요청 로그</td>
                  <td className={TD}>웹 호스팅·전송 및 보안·장애 대응</td>
                  <td className={TD}>각 사업자의 보안·로그 보존 정책에 따른 기간</td>
                  <td className={TD}>서비스 접속 시 HTTPS/TLS 암호화 네트워크를 통한 전송</td>
                </tr>
                <tr>
                  <td className={`${TD} whitespace-nowrap font-semibold text-stone-700`}>Google LLC / Kakao Corp.</td>
                  <td className={TD}>각 사업자의 서버 소재지</td>
                  <td className={TD}>소셜 로그인 요청 정보 및 인증 결과</td>
                  <td className={TD}>이용자가 선택한 소셜 로그인 인증</td>
                  <td className={TD}>각 사업자의 개인정보처리방침에 따른 기간</td>
                  <td className={TD}>OAuth 인증 시 HTTPS/TLS 암호화 네트워크를 통한 전송</td>
                </tr>
              </tbody>
            </table>
          </div>
          <p className={P}>이용자는 국외 이전을 거부할 수 있으나, 이 경우 Google·Kakao 로그인과 계정 셋리스트 동기화 등 일부 기능을 이용할 수 없습니다. 비로그인 이용자는 계정 개인정보가 저장되지 않지만, 서비스 접속 과정의 호스팅 로그는 위와 같이 처리될 수 있습니다.</p>
        </section>

        <section className="min-w-0">
          <h2 className={H2}>7. 쿠키 및 브라우저 저장소(localStorage) 운영과 거부 방법</h2>
          <ul className={LIST}>
            <li><strong className="font-bold text-stone-800">쿠키:</strong> 로그인 상태 유지(인증 세션)를 위해 Supabase Auth가 발급하는 인증 쿠키를 사용합니다. 이 쿠키는 로그인 기능에 필수적입니다.</li>
            <li><strong className="font-bold text-stone-800">localStorage:</strong> 로그인하지 않아도 셋리스트·오늘 부른 곡 체크·보기 방식을 유지하기 위해 브라우저 localStorage를 사용합니다. 저장 항목은 비로그인 셋리스트(<code className="break-all">sing-search:setlist:anonymous</code>), 오늘 부른 곡 체크(<code className="break-all">tj-media-search:sung-today</code>), 보기 방식(<code className="break-all">tj-media-search:view-mode</code>)이며 서버로 전송되지 않습니다.</li>
            <li><strong className="font-bold text-stone-800">광고·분석 도구:</strong> 현재 서비스는 광고·행태정보 수집을 위한 제3자 쿠키나 분석 도구를 사용하지 않습니다.</li>
            <li><strong className="font-bold text-stone-800">거부·삭제 방법:</strong> 브라우저 설정(개인정보 및 보안 → 쿠키 및 사이트 데이터)에서 쿠키와 사이트 데이터를 차단하거나 삭제할 수 있습니다. 쿠키를 차단하면 로그인과 계정 셋리스트 동기화가 제한되고, localStorage를 삭제하면 비로그인 셋리스트와 설정이 사라집니다.</li>
          </ul>
        </section>

        <section className="min-w-0">
          <h2 className={H2}>8. 개인정보의 안전성 확보 조치</h2>
          <ul className={LIST}>
            <li><strong className="font-bold text-stone-800">전송 구간 암호화:</strong> 모든 서비스 접속과 API 요청은 HTTPS/TLS로 암호화해 전송합니다.</li>
            <li><strong className="font-bold text-stone-800">비밀번호 미보관:</strong> Google·Kakao OAuth 로그인만 사용하므로 서비스는 이용자의 비밀번호를 직접 수집·저장하지 않습니다.</li>
            <li><strong className="font-bold text-stone-800">접근 권한 제한:</strong> 데이터베이스의 셋리스트 테이블에 행 수준 보안(RLS) 정책을 적용해 로그인한 이용자가 자신의 셋리스트에만 접근할 수 있도록 제한하고, 운영에 필요한 최소 권한만 사용합니다.</li>
            <li><strong className="font-bold text-stone-800">최소 수집 원칙:</strong> 서비스 제공에 필요한 최소한의 정보만 수집합니다.</li>
          </ul>
        </section>

        <section className="min-w-0">
          <h2 className={H2}>9. 정보주체(이용자)의 권리와 행사 방법</h2>
          <p className={P}>이용자는 언제든지 자신의 개인정보에 대해 열람·정정·삭제·처리정지를 요구하거나 동의를 철회할 수 있습니다.</p>
          <ul className={LIST}>
            <li><strong className="font-bold text-stone-800">셋리스트 조회·편집·삭제:</strong> 로그인 후 ‘내 셋리스트’에서 곡을 직접 추가·삭제·정렬할 수 있고, ‘전체 비우기’로 셋리스트를 비울 수 있습니다.</li>
            <li><strong className="font-bold text-stone-800">로그아웃:</strong> 화면 상단 계정 메뉴에서 로그아웃할 수 있습니다.</li>
            <li><strong className="font-bold text-stone-800">열람·정정·삭제·처리정지·회원 탈퇴 요청:</strong> 아래 문의처 이메일로 요청하면 본인 확인 후 지체 없이 처리합니다. 법정대리인 등 대리인을 통해서도 권리를 행사할 수 있습니다.</li>
            <li>권리 행사로 인한 불이익은 없으며, 다만 회원 탈퇴·삭제 요청 시 계정 셋리스트가 함께 삭제되어 복구할 수 없습니다.</li>
          </ul>
        </section>

        <section className="min-w-0">
          <h2 className={H2}>10. 개인정보 보호 문의처</h2>
          <ul className={LIST}>
            <li>운영자: 재희(박재희)</li>
            <li>이메일: <a href="mailto:wogml3270@gmail.com" className="break-all font-semibold text-[#4a154b] underline underline-offset-2">wogml3270@gmail.com</a></li>
          </ul>
          <p className={P}>개인정보 침해에 대한 신고·상담이 필요한 경우 아래 기관에 문의할 수 있습니다.</p>
          <ul className={LIST}>
            <li>개인정보분쟁조정위원회: 1833-6972 (www.kopico.go.kr)</li>
            <li>개인정보침해신고센터: 국번 없이 118 (privacy.kisa.or.kr)</li>
            <li>대검찰청 사이버수사과: 국번 없이 1301 (www.spo.go.kr)</li>
            <li>경찰청 사이버수사국: 국번 없이 182 (ecrm.police.go.kr)</li>
          </ul>
        </section>

        <section className="min-w-0">
          <h2 className={H2}>11. 아동의 개인정보 및 고지 의무</h2>
          <ul className={LIST}>
            <li>서비스는 만 14세 미만 아동을 대상으로 하지 않으며, 아동의 개인정보를 의도적으로 수집하지 않습니다. 만 14세 미만 아동의 개인정보가 수집된 사실이 확인되면 지체 없이 삭제합니다.</li>
            <li>이 방침이 변경되는 경우 시행일 최소 7일 전에 서비스 화면을 통해 공지하며, 수집 항목·이용 목적·제3자 제공 등 이용자 권리에 중요한 변경은 시행일 최소 30일 전에 공지합니다.</li>
            <li>변경 이력: 최초 시행 2026년 8월 6일 / 최종 개정 2026년 12월 31일(수집 항목·보유 기간·위탁·국외 이전 등 전체 항목 상세 보강).</li>
          </ul>
        </section>

      </div>
    </article>
  </main>;
}
