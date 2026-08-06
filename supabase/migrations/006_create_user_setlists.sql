begin;

-- 로그인 사용자의 셋리스트를 계정별로 저장한다.
create table if not exists public.user_setlist_items (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  tj_number text not null,
  title text not null,
  artist text not null,
  lyricist text,
  composer text,
  badges text[] not null default '{}',
  position integer not null default 0 check (position >= 0 and position < 50),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, tj_number)
);

create index if not exists user_setlist_items_user_position_idx
  on public.user_setlist_items (user_id, position);

alter table public.user_setlist_items enable row level security;

drop policy if exists "Users can read their own setlist" on public.user_setlist_items;
drop policy if exists "Users can add to their own setlist" on public.user_setlist_items;
drop policy if exists "Users can update their own setlist" on public.user_setlist_items;
drop policy if exists "Users can delete from their own setlist" on public.user_setlist_items;

create policy "Users can read their own setlist"
  on public.user_setlist_items for select to authenticated
  using ((select auth.uid()) = user_id);

create policy "Users can add to their own setlist"
  on public.user_setlist_items for insert to authenticated
  with check ((select auth.uid()) = user_id);

create policy "Users can update their own setlist"
  on public.user_setlist_items for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "Users can delete from their own setlist"
  on public.user_setlist_items for delete to authenticated
  using ((select auth.uid()) = user_id);

commit;
