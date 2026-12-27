-- =====================================================================
--  Hamle — Supabase database schema for optional user accounts
--  Run once in Supabase: Dashboard → SQL Editor → New query → Run.
--  The script can be run again safely (it drops and recreates policies).
-- =====================================================================
create extension if not exists pgcrypto;

-- Public profile: name, avatar and leaderboard statistics (no e-mail here).
create table if not exists public.profiles (
  id                  uuid primary key references auth.users(id) on delete cascade,
  display_name        text not null default 'Player' check (char_length(display_name) between 1 and 32),
  avatar              text not null default 'n-calm' check (char_length(avatar) <= 16),
  chess_names         text[] not null default '{}',
  show_on_leaderboard boolean not null default true,
  xp                  integer not null default 0 check (xp >= 0),
  level               integer not null default 1,
  streak              integer not null default 0,
  weekly_xp           integer not null default 0,
  week_start          date,
  games               integer not null default 0,
  created_at          timestamptz not null default now(),
  updated_at          timestamptz not null default now()
);

-- Private: learning progress and settings of each user.
create table if not exists public.user_state (
  user_id    uuid primary key references auth.users(id) on delete cascade,
  progress   jsonb not null default '{}'::jsonb,
  settings   jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

-- Private: analysed games (PGN + compact engine evaluations).
create table if not exists public.games (
  user_id    uuid not null references auth.users(id) on delete cascade,
  id         text not null,
  meta       jsonb not null default '{}'::jsonb,
  pgn        text not null default '',
  evals      jsonb,
  depth      integer,
  engine     text,
  updated_at timestamptz not null default now(),
  primary key (user_id, id)
);

-- Public by link: games that a user chose to share.
create table if not exists public.shared_games (
  id         uuid primary key default gen_random_uuid(),
  owner      uuid not null references auth.users(id) on delete cascade,
  title      text not null default '' check (char_length(title) <= 120),
  pgn        text not null check (char_length(pgn) <= 20000),
  created_at timestamptz not null default now()
);

create index if not exists profiles_xp_idx   on public.profiles (xp desc);
create index if not exists profiles_week_idx on public.profiles (week_start, weekly_xp desc);
create index if not exists games_user_idx    on public.games (user_id, updated_at desc);

-- ---------------------------------------------------------------------
--  Row-level security: every user sees and changes only their own rows.
-- ---------------------------------------------------------------------
alter table public.profiles     enable row level security;
alter table public.user_state   enable row level security;
alter table public.games        enable row level security;
alter table public.shared_games enable row level security;

drop policy if exists "profiles readable"   on public.profiles;
drop policy if exists "profiles insert own" on public.profiles;
drop policy if exists "profiles update own" on public.profiles;
create policy "profiles readable"   on public.profiles for select using (show_on_leaderboard or auth.uid() = id);
create policy "profiles insert own" on public.profiles for insert with check (auth.uid() = id);
create policy "profiles update own" on public.profiles for update using (auth.uid() = id) with check (auth.uid() = id);

drop policy if exists "state own" on public.user_state;
create policy "state own" on public.user_state for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "games own" on public.games;
create policy "games own" on public.games for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "shared readable"   on public.shared_games;
drop policy if exists "shared insert own" on public.shared_games;
drop policy if exists "shared delete own" on public.shared_games;
create policy "shared readable"   on public.shared_games for select using (true);
create policy "shared insert own" on public.shared_games for insert with check (auth.uid() = owner);
create policy "shared delete own" on public.shared_games for delete using (auth.uid() = owner);

-- ---------------------------------------------------------------------
--  A profile row is created automatically when someone signs up.
-- ---------------------------------------------------------------------
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, display_name)
  values (
    new.id,
    coalesce(
      nullif(left(new.raw_user_meta_data ->> 'display_name', 32), ''),
      nullif(left(split_part(coalesce(new.email, ''), '@', 1), 32), ''),
      'Player'
    )
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------------------------------------------------------------------
--  Users can delete their own account; all their rows are removed by
--  ON DELETE CASCADE.
-- ---------------------------------------------------------------------
create or replace function public.delete_my_account()
returns void language sql security definer set search_path = public as $$
  delete from auth.users where id = auth.uid();
$$;
revoke all on function public.delete_my_account() from public, anon;
grant execute on function public.delete_my_account() to authenticated;
