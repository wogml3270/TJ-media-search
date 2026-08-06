begin;

create extension if not exists pg_trgm;

-- 사용자가 띄어쓰기를 생략해도 같은 곡을 찾도록 검색 전용 값을 생성한다.
alter table public.songs
  add column if not exists title_search_compact text
    generated always as (lower(regexp_replace(coalesce(title, ''), '[[:space:]]+', '', 'g'))) stored,
  add column if not exists artist_search_compact text
    generated always as (lower(regexp_replace(coalesce(artist, ''), '[[:space:]]+', '', 'g'))) stored,
  add column if not exists lyricist_search_compact text
    generated always as (lower(regexp_replace(coalesce(lyricist, ''), '[[:space:]]+', '', 'g'))) stored,
  add column if not exists composer_search_compact text
    generated always as (lower(regexp_replace(coalesce(composer, ''), '[[:space:]]+', '', 'g'))) stored;

-- 공백 제거 후에도 부분 문자열 검색이 느려지지 않도록 trigram 인덱스를 둔다.
create index if not exists songs_title_search_compact_trgm_idx
  on public.songs using gin (title_search_compact gin_trgm_ops);
create index if not exists songs_artist_search_compact_trgm_idx
  on public.songs using gin (artist_search_compact gin_trgm_ops);
create index if not exists songs_lyricist_search_compact_trgm_idx
  on public.songs using gin (lyricist_search_compact gin_trgm_ops);
create index if not exists songs_composer_search_compact_trgm_idx
  on public.songs using gin (composer_search_compact gin_trgm_ops);

commit;
