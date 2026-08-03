-- TJ 최신곡 등록일을 저장해 증분 동기화 결과를 확인한다.
alter table public.songs
  add column if not exists published_at date;

create index if not exists songs_published_at_idx
  on public.songs (published_at desc nulls last);
