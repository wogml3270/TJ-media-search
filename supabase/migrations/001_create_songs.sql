-- TJ 곡 정보를 저장하며 같은 곡명의 일반/MR/LIVE 버전은 서로 다른 곡 번호로 구분한다.
create table if not exists public.songs (
  id uuid primary key default gen_random_uuid(),
  tj_number text not null unique,
  title text not null,
  artist text not null,
  composer text,
  lyricist text,
  lyrics text,
  accompaniment_type text not null default 'STANDARD'
    check (accompaniment_type in ('STANDARD', 'MR', 'LIVE')),
  has_music_video boolean not null default false,
  badges text[] not null default '{}',
  source_url text not null,
  last_seen_at timestamptz not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 곡 제목과 가수의 일반 검색 성능을 위한 기본 인덱스다.
create index if not exists songs_title_idx on public.songs (title);
create index if not exists songs_artist_idx on public.songs (artist);

-- 브라우저의 직접 쓰기를 막고 서버 전용 키를 사용하는 Route에서만 관리한다.
alter table public.songs enable row level security;
