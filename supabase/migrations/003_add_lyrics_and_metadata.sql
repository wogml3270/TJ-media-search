begin;

-- 한국어/영문 부분 검색과 UUID 생성에 필요한 확장 기능이다.
create extension if not exists pgcrypto;
create extension if not exists pg_trgm;

-- 기존 songs.lyrics 컬럼은 호환성을 위해 삭제하지 않고 더 이상 사용하지 않는다.
comment on column public.songs.lyrics is
  'Deprecated: 실제 가사는 public.song_lyrics 테이블을 사용한다.';

-- 곡 제목과 가수의 부분 문자열 검색 성능을 높인다.
create index if not exists songs_title_trgm_idx
  on public.songs using gin (lower(title) gin_trgm_ops);

create index if not exists songs_artist_trgm_idx
  on public.songs using gin (lower(artist) gin_trgm_ops);

-- 한 곡에 언어/공급처별 가사를 별도로 저장한다.
create table if not exists public.song_lyrics (
  id uuid primary key default gen_random_uuid(),
  song_id uuid not null references public.songs(id) on delete cascade,
  provider text not null,
  provider_track_id text,
  language text not null default 'ko',
  lyrics_text text not null,
  lyrics_normalized text not null,
  synced_lyrics jsonb,
  copyright_notice text,
  last_synced_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (song_id, provider, language)
);

create index if not exists song_lyrics_song_id_idx
  on public.song_lyrics (song_id);

create index if not exists song_lyrics_provider_track_idx
  on public.song_lyrics (provider, provider_track_id);

create index if not exists song_lyrics_language_idx
  on public.song_lyrics (language);

create index if not exists song_lyrics_normalized_trgm_idx
  on public.song_lyrics using gin (lyrics_normalized gin_trgm_ops);

-- BewhY/비와이처럼 같은 가수의 여러 활동명과 표기를 관리한다.
create table if not exists public.artist_aliases (
  id uuid primary key default gen_random_uuid(),
  artist_name text not null,
  alias text not null,
  alias_normalized text not null,
  language text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (artist_name, alias_normalized)
);

create index if not exists artist_aliases_artist_name_idx
  on public.artist_aliases (artist_name);

create index if not exists artist_aliases_normalized_idx
  on public.artist_aliases (alias_normalized);

create index if not exists artist_aliases_trgm_idx
  on public.artist_aliases using gin (alias_normalized gin_trgm_ops);

-- 크롤링 실행 결과와 실패 원인을 추적한다.
create table if not exists public.crawl_runs (
  id uuid primary key default gen_random_uuid(),
  status text not null default 'RUNNING'
    check (status in ('RUNNING', 'COMPLETED', 'FAILED')),
  nation_type text,
  search_type text,
  search_text text,
  source_pages_scanned integer not null default 0
    check (source_pages_scanned >= 0),
  parsed_count integer not null default 0
    check (parsed_count >= 0),
  saved_count integer not null default 0
    check (saved_count >= 0),
  error_message text,
  started_at timestamptz not null default now(),
  finished_at timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists crawl_runs_status_idx
  on public.crawl_runs (status);

create index if not exists crawl_runs_started_at_idx
  on public.crawl_runs (started_at desc);

-- 가사와 별칭을 검색하기 전에 공백과 대소문자를 통일한다.
create or replace function public.normalize_search_text(input_text text)
returns text
language sql
immutable
as $$
  select lower(trim(regexp_replace(coalesce(input_text, ''), '\s+', ' ', 'g')));
$$;

-- 가사 저장/수정 시 검색용 문자열을 자동 생성한다.
create or replace function public.prepare_song_lyrics()
returns trigger
language plpgsql
as $$
begin
  new.lyrics_normalized := public.normalize_search_text(new.lyrics_text);
  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists song_lyrics_prepare_trigger on public.song_lyrics;
create trigger song_lyrics_prepare_trigger
before insert or update of lyrics_text
on public.song_lyrics
for each row
execute function public.prepare_song_lyrics();

-- 별칭 저장/수정 시 검색용 문자열을 자동 생성한다.
create or replace function public.prepare_artist_alias()
returns trigger
language plpgsql
as $$
begin
  new.alias_normalized := public.normalize_search_text(new.alias);
  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists artist_aliases_prepare_trigger on public.artist_aliases;
create trigger artist_aliases_prepare_trigger
before insert or update of alias
on public.artist_aliases
for each row
execute function public.prepare_artist_alias();

-- 가사에 검색어가 포함된 곡을 서버에서 조회한다.
create or replace function public.search_songs_by_lyrics(
  search_keyword text,
  result_limit integer default 10,
  result_offset integer default 0
)
returns table (
  song_id uuid,
  tj_number text,
  title text,
  artist text,
  lyricist text,
  composer text,
  accompaniment_type text,
  badges text[],
  lyrics_text text,
  language text,
  provider text
)
language sql
stable
security definer
set search_path = public
as $$
  select
    s.id,
    s.tj_number,
    s.title,
    s.artist,
    s.lyricist,
    s.composer,
    s.accompaniment_type,
    s.badges,
    sl.lyrics_text,
    sl.language,
    sl.provider
  from public.song_lyrics sl
  join public.songs s on s.id = sl.song_id
  where sl.lyrics_normalized like
    '%' || public.normalize_search_text(search_keyword) || '%'
  order by s.tj_number
  limit least(greatest(result_limit, 1), 100)
  offset greatest(result_offset, 0);
$$;

-- 모든 신규 테이블은 서버 전용 키만 접근하도록 RLS를 활성화한다.
alter table public.song_lyrics enable row level security;
alter table public.artist_aliases enable row level security;
alter table public.crawl_runs enable row level security;

revoke all on function public.search_songs_by_lyrics(text, integer, integer)
  from public, anon, authenticated;

grant execute on function public.search_songs_by_lyrics(text, integer, integer)
  to service_role;

commit;
