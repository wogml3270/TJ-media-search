begin;

create extension if not exists pg_trgm;

-- 한글 문자열에서 초성만 추출한다. 비한글 문자는 공백을 제외하고 유지한다.
create or replace function public.extract_korean_choseong(input_text text)
returns text
language plpgsql
immutable
as $$
declare
  initials text[] := array['ㄱ','ㄲ','ㄴ','ㄷ','ㄸ','ㄹ','ㅁ','ㅂ','ㅃ','ㅅ','ㅆ','ㅇ','ㅈ','ㅉ','ㅊ','ㅋ','ㅌ','ㅍ','ㅎ'];
  result text := '';
  character text;
  codepoint integer;
  index_value integer;
begin
  for index_value in 1..char_length(coalesce(input_text, '')) loop
    character := substr(input_text, index_value, 1);
    codepoint := ascii(character);
    if codepoint between 44032 and 55203 then
      result := result || initials[((codepoint - 44032) / 588) + 1];
    elsif character !~ '[[:space:]]' then
      result := result || lower(character);
    end if;
  end loop;
  return result;
end;
$$;

alter table public.songs
  add column if not exists title_search_choseong text
    generated always as (public.extract_korean_choseong(title)) stored,
  add column if not exists artist_search_choseong text
    generated always as (public.extract_korean_choseong(artist)) stored;

create index if not exists songs_title_search_choseong_trgm_idx
  on public.songs using gin (title_search_choseong gin_trgm_ops);
create index if not exists songs_artist_search_choseong_trgm_idx
  on public.songs using gin (artist_search_choseong gin_trgm_ops);

-- 원문만으로 만들 수 없는 일본어 독음·외국어 한글 발음을 곡별로 관리한다.
create table if not exists public.song_search_aliases (
  id bigint generated always as identity primary key,
  tj_number text not null references public.songs(tj_number) on delete cascade,
  search_type text not null check (search_type in ('1', '2', '4', '8')),
  alias text not null,
  alias_compact text generated always as (lower(regexp_replace(alias, '[[:space:]]+', '', 'g'))) stored,
  source text not null default 'CURATED',
  created_at timestamptz not null default now(),
  unique (tj_number, search_type, alias_compact)
);

create index if not exists song_search_aliases_lookup_idx
  on public.song_search_aliases (search_type);
create index if not exists song_search_aliases_compact_trgm_idx
  on public.song_search_aliases using gin (alias_compact gin_trgm_ops);
alter table public.song_search_aliases enable row level security;

-- 현재 DB에서 확실하게 판별할 수 있는 대표 발음 별칭을 우선 채운다.
insert into public.song_search_aliases (tj_number, search_type, alias, source)
select tj_number, '1', '히토리', 'TITLE_PATTERN'
from public.songs
where nation_type = 'JPN' and (title ilike '%ひとり%' or title ilike '%ヒトリ%')
on conflict (tj_number, search_type, alias_compact) do nothing;

insert into public.song_search_aliases (tj_number, search_type, alias, source)
select tj_number, '1', '렛잇고', 'TITLE_PATTERN'
from public.songs
where nation_type = 'ENG'
  and regexp_replace(lower(title), '[[:space:]]+', '', 'g') like '%letitgo%'
on conflict (tj_number, search_type, alias_compact) do nothing;

-- 원문·공백 제거·초성·발음 별칭을 한 번의 안전한 DB 검색으로 합친다.
create or replace function public.search_songs_flexible(
  nation_filter text,
  field_type text,
  search_keyword text,
  exact_match boolean default false,
  result_limit integer default 30,
  result_offset integer default 0
)
returns table (
  tj_number text,
  title text,
  artist text,
  lyricist text,
  composer text,
  badges text[]
)
language sql
stable
security definer
set search_path = public
as $$
  with input as (
    select
      lower(regexp_replace(coalesce(search_keyword, ''), '[[:space:]]+', '', 'g')) as compact,
      public.extract_korean_choseong(search_keyword) as choseong
  )
  select s.tj_number, s.title, s.artist, s.lyricist, s.composer, s.badges
  from public.songs s
  cross join input i
  where (nation_filter = 'ALL' or s.nation_type = nation_filter)
    and case field_type
      when '16' then case when exact_match then s.tj_number = trim(search_keyword) else s.tj_number like '%' || trim(search_keyword) || '%' end
      when '1' then
        (case when exact_match then s.title_search_compact = i.compact else s.title_search_compact like '%' || i.compact || '%' end)
        or (i.choseong ~ '^[ㄱ-ㅎ]+$' and (case when exact_match then s.title_search_choseong = i.choseong else s.title_search_choseong like '%' || i.choseong || '%' end))
        or exists (select 1 from public.song_search_aliases a where a.tj_number = s.tj_number and a.search_type = '1' and (case when exact_match then a.alias_compact = i.compact else a.alias_compact like '%' || i.compact || '%' end))
      when '2' then
        (case when exact_match then s.artist_search_compact = i.compact else s.artist_search_compact like '%' || i.compact || '%' end)
        or (i.choseong ~ '^[ㄱ-ㅎ]+$' and (case when exact_match then s.artist_search_choseong = i.choseong else s.artist_search_choseong like '%' || i.choseong || '%' end))
        or exists (select 1 from public.song_search_aliases a where a.tj_number = s.tj_number and a.search_type = '2' and (case when exact_match then a.alias_compact = i.compact else a.alias_compact like '%' || i.compact || '%' end))
      when '4' then
        (case when exact_match then s.lyricist_search_compact = i.compact else s.lyricist_search_compact like '%' || i.compact || '%' end)
        or exists (select 1 from public.song_search_aliases a where a.tj_number = s.tj_number and a.search_type = '4' and (case when exact_match then a.alias_compact = i.compact else a.alias_compact like '%' || i.compact || '%' end))
      when '8' then
        (case when exact_match then s.composer_search_compact = i.compact else s.composer_search_compact like '%' || i.compact || '%' end)
        or exists (select 1 from public.song_search_aliases a where a.tj_number = s.tj_number and a.search_type = '8' and (case when exact_match then a.alias_compact = i.compact else a.alias_compact like '%' || i.compact || '%' end))
      else false
    end
  order by s.tj_number
  limit least(greatest(result_limit, 1), 31)
  offset greatest(result_offset, 0);
$$;

revoke all on function public.search_songs_flexible(text, text, text, boolean, integer, integer)
  from public, anon, authenticated;
grant execute on function public.search_songs_flexible(text, text, text, boolean, integer, integer)
  to service_role;

commit;
