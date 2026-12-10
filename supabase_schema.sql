-- =========================================================
-- YGO TCG — Supabase Schema (Profiles + Cloud Saves + RLS)
-- Cole este script no SQL Editor do Supabase e clique em RUN
-- =========================================================

-- 1. Perfis públicos dos duelistas
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  username text not null default 'Duelista',
  avatar text not null default 'assets/bosses/boss_4.png',
  ranked_tier text not null default 'MADEIRA',
  duels_won integer not null default 0,
  pvp_won integer not null default 0,
  updated_at timestamptz not null default now()
);

alter table public.profiles enable row level security;

drop policy if exists "Perfis visiveis para todos" on public.profiles;
create policy "Perfis visiveis para todos"
  on public.profiles for select
  using (true);

drop policy if exists "Usuario cria proprio perfil" on public.profiles;
create policy "Usuario cria proprio perfil"
  on public.profiles for insert
  with check (auth.uid() = id);

drop policy if exists "Usuario edita proprio perfil" on public.profiles;
create policy "Usuario edita proprio perfil"
  on public.profiles for update
  using (auth.uid() = id)
  with check (auth.uid() = id);

-- 2. Saves na nuvem (privados por usuário)
create table if not exists public.player_saves (
  user_id uuid primary key references auth.users(id) on delete cascade,
  save_data jsonb not null,
  updated_at timestamptz not null default now()
);

alter table public.player_saves enable row level security;

drop policy if exists "Usuario le proprio save" on public.player_saves;
create policy "Usuario le proprio save"
  on public.player_saves for select
  using (auth.uid() = user_id);

drop policy if exists "Usuario cria proprio save" on public.player_saves;
create policy "Usuario cria proprio save"
  on public.player_saves for insert
  with check (auth.uid() = user_id);

drop policy if exists "Usuario atualiza proprio save" on public.player_saves;
create policy "Usuario atualiza proprio save"
  on public.player_saves for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);


-- ==================== USER TELEMETRY & BATTLE BUG LOGS ====================
create table if not exists public.user_logs (
  id bigint generated always as identity primary key,
  device_id text not null,
  user_tag text default 'Visitante',
  event_type text not null,
  payload jsonb default '{}'::jsonb,
  created_at timestamptz default now()
);

alter table public.user_logs enable row level security;

drop policy if exists "Allow insert user_logs" on public.user_logs;
create policy "Allow insert user_logs"
  on public.user_logs for insert
  to anon, authenticated
  with check (true);
