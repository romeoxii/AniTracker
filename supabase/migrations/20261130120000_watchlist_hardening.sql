-- Watchlist hardening for AniTracker.
--
-- Apply this migration in the Supabase SQL editor (or with `supabase db push`).
-- The app still has a fallback for the new column, but duplicate prevention and
-- the status/RLS guarantees only apply after this has been run.

alter table public.anitracker_db
  add column if not exists anilist_id bigint;

create unique index if not exists anitracker_db_user_anilist_key
  on public.anitracker_db (user_id, anilist_id)
  where anilist_id is not null;

-- Keep existing rows untouched while enforcing the allowed values for new rows.
alter table public.anitracker_db
  drop constraint if exists anitracker_db_status_check;

alter table public.anitracker_db
  add constraint anitracker_db_status_check
  check (status in ('Watched', 'Watching', 'Interested in')) not valid;

alter table public.anitracker_db enable row level security;

drop policy if exists "Users can view their own watchlist" on public.anitracker_db;
create policy "Users can view their own watchlist"
  on public.anitracker_db
  for select
  using (auth.uid()::text = user_id::text);

drop policy if exists "Users can insert their own watchlist items" on public.anitracker_db;
create policy "Users can insert their own watchlist items"
  on public.anitracker_db
  for insert
  with check (auth.uid()::text = user_id::text);

drop policy if exists "Users can update their own watchlist items" on public.anitracker_db;
create policy "Users can update their own watchlist items"
  on public.anitracker_db
  for update
  using (auth.uid()::text = user_id::text)
  with check (auth.uid()::text = user_id::text);

drop policy if exists "Users can delete their own watchlist items" on public.anitracker_db;
create policy "Users can delete their own watchlist items"
  on public.anitracker_db
  for delete
  using (auth.uid()::text = user_id::text);

-- If this table already had permissive policies from the dashboard, review and
-- remove them. PostgreSQL policies are OR-ed together, so an old "allow all"
-- policy would bypass the four policies above.
