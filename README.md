# TJ 노래 검색

노래방(TJ)에서 부를 곡을 **제목·가수·작사·작곡·곡번호**로 빠르게 검색하고, 마음에 드는 곡을 **개인 셋리스트**로 모아 노래방에서 바로 쓸 수 있게 돕는 웹 앱입니다.

- 라이브: <https://tj-media-search.vercel.app>
- 개인이 운영하는 **비공식** 무료 프로젝트이며, **TJ미디어의 공식 서비스가 아닙니다.**

## 주요 기능

- **내 셋리스트 (기본 진입 탭)**
  - 리스트 보기에서 드래그(dnd-kit)로 곡 순서 변경, 그리드/리스트 보기 전환(기본 그리드)
  - 오늘 부른 곡 체크(날짜가 바뀌면 자동 초기화), 카톡용 `목록 전체 복사`(부른 곡은 `✓` 표시), `전체 비우기`
  - 셋리스트에 담긴 가수 상위 최대 6명을 원탭 칩으로 제공 → 누르면 해당 가수 검색
  - 비로그인 시 브라우저 `localStorage`에만 저장, Google/Kakao 로그인 시 계정 셋리스트에 저장·동기화(로그인 전 셋리스트는 병합)
- **노래 검색**
  - 통합검색과 검색 기준(곡 제목·가수명·작사가·작곡가·곡번호), 정확히 일치 옵션, 초성·음차·유연 검색(DB RPC `search_songs_flexible`)
  - 입력창 안 아이콘 전용 검색 버튼, 접이식 `상세 필터`(국가: 전체/국내곡/팝송/일본곡 · 검색 기준 · 정확히 일치), `검색 조건 초기화`
  - 결과 `더 보기 →` 페이지네이션, 검색 조건은 URL에 반영되어 공유·복원 가능
- **이달의 신곡**
  - 월 스텝퍼(`← YYYY년 MM월 →`), 국가 필터 칩, 등록일 그룹 헤더 탭으로 해당 날짜만 보기, 무한 스크롤 + 진행률 표시
- **TJ 번호 리모컨 모달**
  - `TJ 12345` 배지를 누르면 큰 번호·곡 정보·`번호 복사` 버튼이 있는 모달이 열림(어두운 노래방에서 멀리 보이도록 큰 글씨)
- **TJ 유튜브 미리보기**
  - 모달의 `TJ 유튜브`를 누르면 서버(`/api/tj-youtube`)가 TJ 공식 YouTube 채널(`ziller`) 검색 결과를 조회해 **16:9 썸네일 + 실제 영상 제목** 카드를 띄우고, 카드를 누르면 **새 탭으로 `watch?v=`** 이동
  - 공식 채널이 외부 iframe 임베드를 차단해 임베드 대신 썸네일 프리뷰 + 새 탭 직결 방식을 사용
  - 영상이 없는 곡(일본곡 등)은 안내 문구와 `YouTube에서 검색` 새 탭 링크를 제공, 조회 실패 시 `다시 시도`
  - 뒤로가기(`popstate`)·`ESC`·닫기 버튼은 프리뷰만 닫고 리모컨 모달을 유지
- **반응형**: 320~1024px 앱 프레임, 모든 화면 가로 오버플로우 0
- **법적 고지**: `/privacy`(개인정보처리방침), `/terms`(이용약관)
- **기타**: PWA 매니페스트, Open Graph 이미지, `sitemap.xml`·`robots.txt`, 이달의 신곡은 매일 자동 동기화

## 기술 스택

- **Next.js 16**(App Router, Turbopack) · **React 19** · **TypeScript**
- **Tailwind CSS v4**, `YuhanKimberly` 웹폰트(`public/fonts`)
- **TanStack Query v5**(서버 상태·무한 스크롤), **@dnd-kit**(셋리스트 정렬)
- **Supabase**(@supabase/ssr Auth · Postgres · RPC · RLS)
- **cheerio**(TJ HTML 파싱 스크래퍼), `tsx`(테스트·스크립트 실행)
- **Vercel**(자동 배포), **GitHub Actions**(최신곡 정기 동기화)

## 디렉터리 구조

```text
TJ-media-search/
├── src/
│   ├── app/                      # Next.js App Router
│   │   ├── page.tsx              # 레이아웃·헤더(파비콘과 같은 브랜드 마크)·푸터
│   │   ├── song-explorer.tsx     # 상단 탭(내 셋리스트·노래 검색·이달의 신곡)·뷰 전환
│   │   ├── my-setlist.tsx        # 내 셋리스트(드래그 정렬·부른 곡 체크·목록 복사)
│   │   ├── song-search.tsx       # 노래 검색·상세 필터
│   │   ├── latest-songs.tsx      # 이달의 신곡(월 스텝퍼·국가/날짜 필터·무한 스크롤)
│   │   ├── tj-number-badge.tsx   # TJ 번호 리모컨 모달 + 유튜브 썸네일 미리보기
│   │   ├── auth-menu.tsx / auth-provider.tsx / auth/callback/route.ts  # OAuth 로그인
│   │   ├── api/tj-youtube/       # TJ 유튜브 검색(JSON 프리뷰 / 302 리다이렉트)
│   │   ├── api/latest-songs/     # 이달의 신곡 조회 API
│   │   ├── api/scrape/           # TJ 검색 프록시 API
│   │   ├── privacy/ · terms/     # 개인정보처리방침 · 이용약관
│   │   └── icon.svg · apple-icon.tsx · opengraph-image.tsx · manifest.ts · sitemap.ts
│   ├── lib/                      # 검색·셋리스트 저장소·표시 형식·유튜브 매칭 등 순수 함수
│   └── scraper/                  # TJ 곡 수집·정규화·Supabase 저장·최신곡 동기화
├── supabase/migrations/          # DB 스키마 마이그레이션 001~009
├── tests/                        # node:test 단위 테스트 + fixtures
├── public/                       # 폰트, kakao-app-icon.png
└── .github/workflows/            # sync-latest-songs.yml (최신곡 정기 동기화)
```

## 로컬 실행 & 환경변수

```bash
npm install
cp .env.example .env.local   # 아래 값을 채운 뒤
npm run dev                  # http://localhost:3000
```

| 환경변수 | 설명 |
| --- | --- |
| `TJ_BASE_URL` | TJ미디어 반주곡 검색 기본 URL (예: `https://www.tjmedia.com/song/accompaniment_search`) |
| `TJ_USER_AGENT` | 필요할 때 사용할 요청 User-Agent |
| `SUPABASE_URL` | Supabase 프로젝트 URL (서버 스크래퍼용) |
| `NEXT_PUBLIC_SUPABASE_URL` | 브라우저 Auth·공개 조회에 쓰는 Supabase URL |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | 브라우저용 publishable key (`sb_publishable_...`) |
| `SUPABASE_SERVICE_ROLE_KEY` | 서버 전용 secret/service_role key. publishable key는 쓸 수 없음, `NEXT_PUBLIC_` 접두사 금지 |
| `SCRAPER_WRITE_ENABLED` | `true`일 때만 DB 저장 허용 |
| `SCRAPER_MAX_ITEMS` | 한 번에 처리할 최대 곡 수(비우면 안전 상한 100) |
| `CRAWL_DELAY_MS` | 전곡 수집 요청 간격(최소 750ms 적용) |
| `CRAWL_PAGE_BUDGET` | 한 실행에서 처리할 페이지 수(0 또는 비우면 완료까지) |
| `CRAWL_CHECKPOINT_FILE` | 중단 후 재개용 체크포인트 경로 |
| `CRAWL_FORCE_RESTART` | `true`면 체크포인트를 무시하고 처음부터 수집 |
| `LATEST_MONTH_COUNT` | 최신곡 동기화 시 다시 확인할 개월 수(기본 2, 최대 12) |

### Google · Kakao 로그인 설정

- Supabase Dashboard → Authentication → Providers에서 Google·Kakao 활성화 (각 개발자 콘솔의 Client ID/Secret)
- Supabase → Authentication → URL Configuration
  - Site URL: `https://tj-media-search.vercel.app`
  - Redirect URLs: `http://localhost:3000/auth/callback`, `https://tj-media-search.vercel.app/auth/callback`
- 각 공급자 개발자 콘솔의 Redirect URI에는 Supabase가 안내하는 callback URL(`https://<project-ref>.supabase.co/auth/v1/callback`) 등록
- Kakao는 OpenID Connect 활성화 및 `openid` 동의 항목 사용

## DB 마이그레이션

Supabase SQL Editor에서 `supabase/migrations/`의 파일을 **번호 순서대로** 실행합니다.

| 파일 | 내용 |
| --- | --- |
| `001_create_songs.sql` | 곡 정보 테이블 `songs`(tj_number unique, RLS 등) |
| `002_add_song_badges.sql` | MR·LIVE·MV·EXCLUSIVE 등 배지 배열 |
| `003_add_lyrics_and_metadata.sql` | 가사·메타데이터, 작사/작곡가, `artist_aliases`, `crawl_runs` |
| `004_add_song_published_at.sql` | 최신곡 등록일 `published_at` |
| `005_add_song_nation_type.sql` | 국가 구분 `nation_type`(KOR/ENG/JPN) |
| `006_create_user_setlists.sql` | 회원 셋리스트 `user_setlist_items` + 본인 행만 접근하는 RLS 정책 |
| `007_add_compact_search_columns.sql` | 압축 검색용 컬럼·`pg_trgm` 인덱스 |
| `008_add_phonetic_and_choseong_search.sql` | 음차 검색·초성 검색 함수 |
| `009_rank_flexible_search_results.sql` | 통합 검색 RPC `search_songs_flexible`(국가·검색 기준·정확히 일치·정렬) |

## 스크래퍼 및 자동 동기화

| 스크립트 | 용도 |
| --- | --- |
| `npm run scrape:test` | `src/scraper/run.ts` — 소량 테스트 수집(+`SCRAPER_WRITE_ENABLED=true`면 저장) |
| `npm run scrape:all` | `src/scraper/crawl-all.ts` — 전곡 수집(체크포인트로 재개 가능, 요청 간 지연) |
| `npm run scrape:latest` | `src/scraper/sync-latest.ts` — 최근 `LATEST_MONTH_COUNT`개월 최신곡 동기화 |

- 모든 저장은 `tj_number` 기준 upsert라 여러 번 실행해도 중복되지 않습니다.
- **국가 분류**: TJ 최신곡 API에는 국가 필드가 없어, 곡번호 앞 3자리 접두사로 TJ 국가별 검색(`KOR`/`ENG`/`JPN`)을 조회해 `nation_type`을 판별합니다. 확인하지 못한 곡은 국가를 추정하지 않고 비워 둡니다.
- **GitHub Actions** `.github/workflows/sync-latest-songs.yml`
  - 매일 **03:20 KST**(cron `20 18 * * *` UTC)에 `npm run scrape:latest`를 실행하고 수동 실행(`workflow_dispatch`)도 지원
  - 사용 Secrets: `TJ_USER_AGENT`, `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY` (`TJ_BASE_URL`, `SCRAPER_WRITE_ENABLED=true`, `LATEST_MONTH_COUNT=2`는 워크플로에 고정)

## 테스트 · 검증

```bash
npm test           # node:test 단위 테스트 (tsx 실행)
npm run lint       # eslint
npx tsc --noEmit   # 타입 검사
npm run build      # 프로덕션 빌드 (Supabase env 없으면 더미 값 필요)
```

- `npm run build`는 빌드 시점에 `NEXT_PUBLIC_SUPABASE_URL`·`NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`가 비어 있으면 실패할 수 있습니다. 로컬 검증용으로는 더미 값을 넣어 실행해도 됩니다.

## 디자인 토큰 요약

| 토큰 | 값 |
| --- | --- |
| Primary (aubergine) | `#4a154b` |
| Canvas (cream) | `#f4ede4` |
| Lavender tint | `#f9f0ff` |
| On-aubergine muted | `#d9bdde` |
| Ink | `#1d1d1d` |
| Success / Error | `#007a5a` / `#cc4117` |
| Font | `YuhanKimberly` (300~900), `system-ui` 대체 |

Slack에서 영감을 받은 오베르진+크림 팔레트에 라운드 pill 버튼·카드, `clamp()` 기반 반응형 타이포를 사용합니다. 헤더 타이틀 로고는 파비콘(`src/app/icon.svg`)과 같은 마이크·검색 심볼입니다.

## 법적 고지 · 제작

- 개인정보처리방침: <https://tj-media-search.vercel.app/privacy>
- 이용약관: <https://tj-media-search.vercel.app/terms>
- Made by 재희 · 문의: <wogml3270@gmail.com>
- 본 서비스는 TJ미디어의 공식 서비스가 아니며, `TJ`·음원·영상 등 관련 권리는 각 권리자에게 있습니다.
