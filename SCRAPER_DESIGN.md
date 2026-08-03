# TJ 곡 정보 크롤러 설계

## 1. 첫 번째 목표

테스트 실행 한 번으로 아래 흐름만 검증한다.

```text
TJ HTML 1페이지 요청
  → 곡 정보 파싱
  → 데이터 정규화
  → 결과 미리보기
  → 선택적으로 Supabase upsert
```

초기 테스트에서는 전체 페이지를 순회하지 않는다. 기본 수집량은 최대 5곡으로 제한하고, DB 저장은 명시적으로 활성화했을 때만 수행한다.

## 2. 구현 원칙

- Node.js와 TypeScript를 사용한다.
- HTTP 요청과 HTML 파싱에 필요한 최소 의존성만 설치한다.
- 테스트 실행은 단일 페이지와 소량의 결과만 처리한다.
- 모든 중요한 함수 바로 위에 역할, 입력값, 반환값을 설명하는 한국어 주석을 작성한다.
- URL과 시크릿 키는 코드에 작성하지 않고 환경변수로만 전달한다.
- `.env.example`의 값은 비워 두고, 각 항목의 용도를 주석으로 설명한다.
- `.env*` 파일은 Git에 커밋하지 않는다. 단, 빈 템플릿인 `.env.example`은 커밋한다.
- HTML 요청 실패와 DOM 파싱 실패를 구분해 기록한다.
- 동일한 곡을 반복 저장해도 중복되지 않도록 `tj_number` 기준 upsert를 사용한다.

## 3. 최소 파일 구조

```text
sing-search-project/
├── src/
│   └── scraper/
│       ├── config.ts       # 환경변수 검증 및 테스트 설정
│       ├── fetch-page.ts   # HTML 한 페이지 요청
│       ├── parse-songs.ts  # HTML에서 곡 정보 추출
│       ├── normalize.ts    # 추출 데이터 정규화
│       ├── save-songs.ts   # Supabase batch upsert
│       ├── types.ts        # 원본/정규화 데이터 타입
│       └── run.ts          # 테스트 흐름 실행 진입점
├── tests/
│   ├── fixtures/
│   │   └── tj-sample.html  # 개인정보와 불필요한 내용을 제거한 응답 예시
│   └── parse-songs.test.ts
├── .env.example
├── .gitignore
├── package.json
└── tsconfig.json
```

첫 구현에서는 위 구조 이상으로 계층을 늘리지 않는다.

## 4. 환경변수 설계

`.env.example`에는 실제 값을 넣지 않는다.

```dotenv
# TJ미디어에서 테스트용 HTML 한 페이지를 요청할 URL
TJ_SOURCE_URL=

# TJ 페이지 요청에 필요한 경우에만 사용할 User-Agent
TJ_USER_AGENT=

# Supabase 프로젝트 URL
SUPABASE_URL=

# 서버 전용 Supabase 키. 브라우저 코드에 절대 노출하지 않는다.
SUPABASE_SERVICE_ROLE_KEY=

# true일 때만 DB upsert를 수행한다. 기본값은 false로 취급한다.
SCRAPER_WRITE_ENABLED=

# 테스트에서 처리할 최대 곡 수. 첫 실행 권장값은 5다.
SCRAPER_MAX_ITEMS=
```

`TJ_SOURCE_URL` 형식은 실제 요청 구조를 확인한 뒤 검색어 또는 페이지 번호를 안전하게 주입할 수 있도록 확정한다.

## 5. 데이터 타입

### 파싱 직후 데이터

```ts
interface RawSong {
  tjNumber: string;
  title: string;
  artist: string;
  composer?: string;
  lyricist?: string;
}
```

### 정규화 후 데이터

```ts
interface SongRecord {
  tj_number: string;
  title: string;
  artist: string;
  composer: string | null;
  lyricist: string | null;
  source_url: string;
  last_seen_at: string;
}
```

초기 크롤러에는 가사, 장르, 분위기 태그를 포함하지 않는다.

## 6. 함수 설계

### `loadScraperConfig()`

- 환경변수를 읽고 필수 설정을 검증한다.
- URL이나 키의 실제 값을 로그에 출력하지 않는다.
- DB 저장이 꺼져 있으면 Supabase 설정 없이도 실행할 수 있게 한다.

### `fetchPage(url)`

- 지정된 URL의 HTML 한 페이지만 요청한다.
- timeout을 적용하고 자동 재시도는 초기 버전에서 한 번 이하로 제한한다.
- 2xx가 아닌 응답은 상태 코드를 포함한 요청 오류로 반환한다.

### `parseSongs(html)`

- HTML 문자열을 받아 `RawSong[]`을 반환한다.
- 필수 필드인 곡 번호, 제목, 가수가 없는 행은 제외한다.
- DOM 선택자는 이 함수 한 곳에 모아 사이트 변경 대응 범위를 줄인다.
- 결과가 0건이면 성공으로 숨기지 않고 파싱 오류를 발생시킨다.

### `normalizeSong(rawSong, sourceUrl)`

- 공백, 개행 및 HTML entity를 정리한다.
- 선택 필드의 빈 문자열을 `null`로 변환한다.
- 원본 객체를 변경하지 않고 `SongRecord`를 새로 반환한다.

### `saveSongs(songs, supabase)`

- `tj_number` 충돌 기준으로 한 번의 batch upsert를 수행한다.
- 빈 배열이면 DB 요청을 보내지 않는다.
- service role key를 반환값이나 로그에 포함하지 않는다.

### `runScraper()`

- 설정 로드, 요청, 파싱, 정규화, 제한 적용, 저장을 순서대로 조정한다.
- `SCRAPER_WRITE_ENABLED`가 `true`가 아니면 결과 미리보기만 출력한다.
- 종료 시 요청 수, 파싱 수, 저장 수, 소요 시간만 요약한다.

모든 구현 함수에는 다음 형식의 한국어 주석을 붙인다.

```ts
/**
 * HTML 한 페이지에서 TJ 곡 정보를 추출한다.
 * @param html TJ 페이지의 원본 HTML 문자열
 * @returns 필수 필드가 확인된 곡 정보 목록
 */
```

## 7. 테스트 전략

첫 단계에서는 아래 세 테스트만 작성한다.

1. 정상 fixture에서 곡 번호, 제목, 가수를 추출한다.
2. 선택 필드가 비어 있으면 `null`로 정규화한다.
3. 필수 DOM 구조가 사라지면 파싱 실패를 명확히 보고한다.

실제 사이트 요청은 단위 테스트에 포함하지 않는다. 한 번 저장한 최소 HTML fixture로 파서를 반복 검증해 대상 사이트에 불필요한 요청을 보내지 않는다.

## 8. 안전한 실행 모드

### 기본 실행: 미리보기

```text
SCRAPER_WRITE_ENABLED=false
SCRAPER_MAX_ITEMS=5
```

- HTML은 한 번만 요청한다.
- 최대 5곡만 정규화한다.
- Supabase에는 저장하지 않는다.
- 민감한 환경변수는 출력하지 않는다.

### 저장 실행

파싱 결과를 사람이 확인하고 DB 스키마를 적용한 뒤에만 `SCRAPER_WRITE_ENABLED=true`로 변경한다.

## 9. 완료 기준

- 한 번의 요청으로 HTML을 가져올 수 있다.
- fixture 테스트 세 개가 통과한다.
- 최대 5곡의 정규화 결과를 미리 볼 수 있다.
- 기본 실행에서는 Supabase에 쓰지 않는다.
- 저장 모드에서 같은 데이터를 두 번 실행해도 중복 행이 생기지 않는다.
- 코드와 로그 어디에도 URL 또는 시크릿 키가 하드코딩되지 않는다.

## 10. 다음 구현 순서

1. Node.js + TypeScript 최소 프로젝트 구성
2. 빈 `.env.example`과 `.gitignore` 작성
3. 타입, 설정 검증, 정규화 함수 구현
4. 재희가 제공한 테스트 URL에 맞춰 요청 함수 구현
5. 실제 HTML에서 최소 fixture 생성
6. DOM 선택자 확정 및 파서 테스트 작성
7. 미리보기 실행 검증
8. Supabase 테이블 적용 후 선택적 upsert 연결

## 11. 전곡 수집 배치 설계

### 전제

TJ 반주곡 검색은 검색어가 있어야 결과를 반환한다. 따라서 임의의 검색어 하나에 대해 페이지를 끝까지 순회하는 것만으로는 전곡 수집을 보장할 수 없다. 전곡 수집 전에 누락 없이 데이터 공간을 나눌 수 있는 수집 기준을 먼저 검증한다.

가능한 기준은 다음 순서로 조사한다.

1. TJ가 제공하는 전체곡 또는 신곡 목록과 내려받기 자료
2. 곡 번호 검색의 prefix 및 부분검색 동작
3. 국가별 목록을 완전히 분할할 수 있는 검색 조건

검색어 조합을 무작정 늘리는 방식은 중복 요청과 누락 여부를 측정하기 어려우므로 사용하지 않는다.

### 단계별 실행

#### Phase 0: 수집 범위 발견

- 전곡을 열거할 수 있는 공식 목록 또는 검색 규칙을 확인한다.
- 같은 곡이 여러 조건에 나타나는 경우 `tj_number`로 중복을 제거한다.
- 작은 표본으로 페이지 수, 중복률, 누락 가능성을 측정한다.
- 이 단계에서는 Supabase에 저장하지 않는다.

#### Phase 1: 1페이지 미리보기

- 요청 수: 1회
- 페이지 크기: 최대 15곡
- DB 저장: 비활성화
- 목적: 선택자와 정규화 결과 확인

#### Phase 2: 소규모 배치

- 요청 수: 실행당 최대 5페이지
- 페이지 크기: 최대 100곡
- DB 저장: 테스트 테이블 또는 저장 비활성화
- 목적: 페이지네이션, 중복 제거, 종료 조건 확인

#### Phase 3: 제한된 저장 배치

- 요청 수: 실행당 최대 20페이지
- batch upsert: 최대 100곡 단위
- 목적: Supabase 저장, 체크포인트 및 재실행 검증

#### Phase 4: 전곡 수집

- 검증된 분할 기준별로 작업을 생성한다.
- 작업 하나가 끝날 때마다 체크포인트를 저장한다.
- 실패한 작업만 재개하며 완료된 페이지는 다시 요청하지 않는다.
- 요청 간 고정 지연과 일시 오류에 대한 제한된 backoff를 적용한다.
- 전체 요청량과 예상 시간을 계산한 뒤 수동 승인을 거쳐 시작한다.

### 체크포인트

각 배치는 다음 상태를 기록한다.

```ts
interface CrawlCheckpoint {
  jobKey: string;
  nationType: "KOR" | "ENG" | "JPN";
  searchType: string;
  searchText: string;
  nextPage: number;
  processedPages: number;
  parsedSongs: number;
  uniqueSongs: number;
  status: "pending" | "running" | "completed" | "failed";
  updatedAt: string;
}
```

체크포인트는 첫 구현에서 로컬 JSON으로 검증하고, 자동화 단계에서 Supabase의 `crawl_jobs` 및 `crawl_runs` 테이블로 이전한다.

### 실행 제한

- 기본값은 1페이지 미리보기다.
- 실행당 최대 페이지 수를 반드시 지정한다.
- `0` 또는 무제한 값은 허용하지 않는다.
- 연속 오류가 기준치를 넘으면 작업을 중단한다.
- 동일 페이지의 파싱 결과가 0건이면 정상 종료인지 DOM 변경인지 구분한다.
- 실제 전곡 실행 전 예상 요청 수와 소요 시간을 출력한다.
