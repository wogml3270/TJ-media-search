# 프로덕션 Supabase 설정

## 1. Migration 적용

Supabase Dashboard의 SQL Editor에서 아래 파일을 번호 순서대로 실행한다.

1. `supabase/migrations/001_create_songs.sql`
2. `supabase/migrations/002_add_song_badges.sql`
3. `supabase/migrations/003_add_lyrics_and_metadata.sql`
4. `supabase/migrations/004_add_song_published_at.sql`
5. `supabase/migrations/005_add_song_nation_type.sql`
6. `supabase/migrations/006_create_user_setlists.sql`
7. `supabase/migrations/007_add_compact_search_columns.sql`
8. `supabase/migrations/008_add_phonetic_and_choseong_search.sql`
9. `supabase/migrations/009_rank_flexible_search_results.sql`

## 2. 서버 환경변수 설정

로컬 `.env.local`과 Vercel Project Settings → Environment Variables에 다음 값을 설정한다.

```text
SUPABASE_URL=프로젝트 URL
NEXT_PUBLIC_SUPABASE_URL=프로젝트 URL
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=sb_publishable_...
SUPABASE_SERVICE_ROLE_KEY=sb_secret_... 또는 legacy service_role key
SCRAPER_WRITE_ENABLED=true
```

`sb_publishable_...` 키는 브라우저용이므로 서버의 곡 upsert에 사용할 수 없다. 모든 secret은 `NEXT_PUBLIC_` 접두사를 붙이지 않는다.

## 3. Google·Kakao 소셜 로그인 설정

Supabase Dashboard → Authentication → Providers에서 Google과 Kakao를 활성화하고 각 개발자 콘솔에서 발급한 Client ID와 Client Secret을 입력한다.

Supabase Dashboard → Authentication → URL Configuration에는 아래 주소를 설정한다.

- Site URL: `https://tj-media-search.vercel.app`
- Redirect URLs: `http://localhost:3000/auth/callback`
- Redirect URLs: `https://tj-media-search.vercel.app/auth/callback`

Kakao 개발자 콘솔에서는 OpenID Connect를 활성화하고 `openid` 동의 항목을 사용할 수 있게 설정한다. 각 공급자 개발자 콘솔의 Redirect URI에는 Supabase Dashboard가 안내하는 callback URL(`https://<project-ref>.supabase.co/auth/v1/callback`)을 등록한다.

## 4. 저장 확인

배포 후 검색을 한 번 실행하고 Supabase Table Editor에서 확인한다.

- `songs`: 검색 결과 곡이 `tj_number` 기준 upsert됨
- `user_setlist_items`: 로그인 사용자가 담은 곡이 `user_id`별로 저장됨

DB 저장에 실패하면 API 오류 메시지를 확인하되 secret 값 자체는 로그에 출력하지 않는다.
