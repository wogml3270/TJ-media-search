begin;

-- 초성 검색은 사용자가 자음만 입력했을 때만 켜고, 일치도가 높은 곡부터 정렬한다.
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
      public.extract_korean_choseong(search_keyword) as choseong,
      regexp_replace(coalesce(search_keyword, ''), '[[:space:]]+', '', 'g') ~ '^[ㄱ-ㅎ]+$' as is_choseong
  ), matched as (
    select
      s.*,
      i.compact,
      i.choseong,
      i.is_choseong
    from public.songs s
    cross join input i
    where (nation_filter = 'ALL' or s.nation_type = nation_filter)
      and case field_type
        when '16' then case when exact_match then s.tj_number = trim(search_keyword) else s.tj_number like '%' || trim(search_keyword) || '%' end
        when '1' then
          (case when exact_match then s.title_search_compact = i.compact else s.title_search_compact like '%' || i.compact || '%' end)
          or (i.is_choseong and (case when exact_match then s.title_search_choseong = i.choseong else s.title_search_choseong like '%' || i.choseong || '%' end))
          or exists (select 1 from public.song_search_aliases a where a.tj_number = s.tj_number and a.search_type = '1' and (case when exact_match then a.alias_compact = i.compact else a.alias_compact like '%' || i.compact || '%' end))
        when '2' then
          (case when exact_match then s.artist_search_compact = i.compact else s.artist_search_compact like '%' || i.compact || '%' end)
          or (i.is_choseong and (case when exact_match then s.artist_search_choseong = i.choseong else s.artist_search_choseong like '%' || i.choseong || '%' end))
          or exists (select 1 from public.song_search_aliases a where a.tj_number = s.tj_number and a.search_type = '2' and (case when exact_match then a.alias_compact = i.compact else a.alias_compact like '%' || i.compact || '%' end))
        when '4' then
          (case when exact_match then s.lyricist_search_compact = i.compact else s.lyricist_search_compact like '%' || i.compact || '%' end)
          or exists (select 1 from public.song_search_aliases a where a.tj_number = s.tj_number and a.search_type = '4' and (case when exact_match then a.alias_compact = i.compact else a.alias_compact like '%' || i.compact || '%' end))
        when '8' then
          (case when exact_match then s.composer_search_compact = i.compact else s.composer_search_compact like '%' || i.compact || '%' end)
          or exists (select 1 from public.song_search_aliases a where a.tj_number = s.tj_number and a.search_type = '8' and (case when exact_match then a.alias_compact = i.compact else a.alias_compact like '%' || i.compact || '%' end))
        else false
      end
  )
  select m.tj_number, m.title, m.artist, m.lyricist, m.composer, m.badges
  from matched m
  order by
    case field_type
      when '1' then case
        when m.is_choseong and m.title_search_choseong = m.choseong then 0
        when m.title_search_compact = m.compact then 0
        when exists (select 1 from public.song_search_aliases a where a.tj_number = m.tj_number and a.search_type = '1' and a.alias_compact = m.compact) then 0
        when m.is_choseong and m.title_search_choseong like m.choseong || '%' then 1
        when m.title_search_compact like m.compact || '%' then 1
        else 2 end
      when '2' then case
        when m.is_choseong and m.artist_search_choseong = m.choseong then 0
        when m.artist_search_compact = m.compact then 0
        when exists (select 1 from public.song_search_aliases a where a.tj_number = m.tj_number and a.search_type = '2' and a.alias_compact = m.compact) then 0
        when m.is_choseong and m.artist_search_choseong like m.choseong || '%' then 1
        when m.artist_search_compact like m.compact || '%' then 1
        else 2 end
      when '4' then case when m.lyricist_search_compact = m.compact then 0 when m.lyricist_search_compact like m.compact || '%' then 1 else 2 end
      when '8' then case when m.composer_search_compact = m.compact then 0 when m.composer_search_compact like m.compact || '%' then 1 else 2 end
      when '16' then case when m.tj_number = trim(search_keyword) then 0 when m.tj_number like trim(search_keyword) || '%' then 1 else 2 end
      else 2
    end,
    case
      when field_type = '1' and m.is_choseong then abs(char_length(m.title_search_choseong) - char_length(m.choseong))
      when field_type = '2' and m.is_choseong then abs(char_length(m.artist_search_choseong) - char_length(m.choseong))
      when field_type = '1' then abs(char_length(m.title_search_compact) - char_length(m.compact))
      when field_type = '2' then abs(char_length(m.artist_search_compact) - char_length(m.compact))
      else 0
    end,
    m.tj_number
  limit least(greatest(result_limit, 1), 31)
  offset greatest(result_offset, 0);
$$;

revoke all on function public.search_songs_flexible(text, text, text, boolean, integer, integer)
  from public, anon, authenticated;
grant execute on function public.search_songs_flexible(text, text, text, boolean, integer, integer)
  to service_role;

commit;
