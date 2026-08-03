begin;

-- 프로덕션 검색에서 TJ 사이트를 다시 호출하지 않고 국가별 곡을 구분한다.
alter table public.songs
  add column if not exists nation_type text;

-- 전곡 크롤링 당시 저장한 출처 URL에서 기존 곡의 국가 코드를 복원한다.
update public.songs
set nation_type = case
  when source_url like '%nationType=ENG%' then 'ENG'
  when source_url like '%nationType=JPN%' then 'JPN'
  else 'KOR'
end
where nation_type is null;

alter table public.songs
  alter column nation_type set default 'KOR',
  alter column nation_type set not null;

alter table public.songs
  drop constraint if exists songs_nation_type_check;

alter table public.songs
  add constraint songs_nation_type_check
  check (nation_type in ('KOR', 'ENG', 'JPN'));

create index if not exists songs_nation_type_idx
  on public.songs (nation_type);

commit;
