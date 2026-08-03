-- 기존 songs 테이블에 TJ의 MR, LIVE, MV, EXCLUSIVE 등 복수 배지를 저장한다.
alter table public.songs
  add column if not exists badges text[] not null default '{}';
