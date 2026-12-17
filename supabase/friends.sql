-- ============================================================
-- SUPABASE: SISTEMA DE LISTA DE AMIGOS (BUSCA POR LOGIN)
-- ============================================================

-- Garante que profiles tenha coluna login (caso ainda não tenha rodado)
alter table public.profiles
  add column if not exists login text unique,
  add column if not exists email text,
  add column if not exists birth_date date;

create table if not exists public.friendships (
  id bigint generated always as identity primary key,
  requester_id uuid not null references auth.users(id) on delete cascade,
  addressee_id uuid not null references auth.users(id) on delete cascade,
  status text not null default 'pending' check (status in ('pending', 'accepted')),
  created_at timestamptz not null default now(),
  check (requester_id <> addressee_id),
  unique (requester_id, addressee_id)
);

alter table public.friendships enable row level security;

drop policy if exists "friendships_select_own" on public.friendships;
create policy "friendships_select_own" on public.friendships
  for select to authenticated
  using (auth.uid() = requester_id or auth.uid() = addressee_id);

drop policy if exists "friendships_insert_own" on public.friendships;
create policy "friendships_insert_own" on public.friendships
  for insert to authenticated
  with check (auth.uid() = requester_id and status = 'pending');

drop policy if exists "friendships_update_addressee" on public.friendships;
create policy "friendships_update_addressee" on public.friendships
  for update to authenticated
  using (auth.uid() = addressee_id)
  with check (auth.uid() = addressee_id and status in ('accepted'));

drop policy if exists "friendships_delete_own" on public.friendships;
create policy "friendships_delete_own" on public.friendships
  for delete to authenticated
  using (auth.uid() = requester_id or auth.uid() = addressee_id);

-- Busca segura por login ou nome de exibição (sem expor email/birth_date)
create or replace function public.search_duelist_by_login(p_query text)
returns table (
  user_id uuid,
  login text,
  display_name text,
  avatar text
)
language sql
security definer
set search_path = public
as $$
  select
    p.id as user_id,
    coalesce(p.login, '') as login,
    coalesce(p.username, 'Duelista') as display_name,
    coalesce(p.avatar, '') as avatar
  from public.profiles p
  where p.id <> auth.uid()
    and (
      lower(coalesce(p.login, '')) like '%' || lower(trim(p_query)) || '%'
      or lower(coalesce(p.username, '')) like '%' || lower(trim(p_query)) || '%'
    )
  limit 12;
$$;

grant execute on function public.search_duelist_by_login(text) to authenticated;

-- Retorna amigos aceitos, pedidos recebidos e pedidos enviados com perfil público
create or replace function public.get_my_friends_bundle()
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_friends jsonb;
  v_incoming jsonb;
  v_outgoing jsonb;
begin
  if v_uid is null then
    return jsonb_build_object('ok', false, 'error', 'Não autenticado');
  end if;

  select coalesce(jsonb_agg(jsonb_build_object(
    'friendship_id', f.id,
    'user_id', p.id,
    'login', coalesce(p.login, ''),
    'display_name', coalesce(p.username, 'Duelista'),
    'avatar', coalesce(p.avatar, '')
  )), '[]'::jsonb)
  into v_friends
  from public.friendships f
  join public.profiles p on p.id = case when f.requester_id = v_uid then f.addressee_id else f.requester_id end
  where f.status = 'accepted' and (f.requester_id = v_uid or f.addressee_id = v_uid);

  select coalesce(jsonb_agg(jsonb_build_object(
    'friendship_id', f.id,
    'user_id', p.id,
    'login', coalesce(p.login, ''),
    'display_name', coalesce(p.username, 'Duelista'),
    'avatar', coalesce(p.avatar, '')
  )), '[]'::jsonb)
  into v_incoming
  from public.friendships f
  join public.profiles p on p.id = f.requester_id
  where f.status = 'pending' and f.addressee_id = v_uid;

  select coalesce(jsonb_agg(jsonb_build_object(
    'friendship_id', f.id,
    'user_id', p.id,
    'login', coalesce(p.login, ''),
    'display_name', coalesce(p.username, 'Duelista'),
    'avatar', coalesce(p.avatar, '')
  )), '[]'::jsonb)
  into v_outgoing
  from public.friendships f
  join public.profiles p on p.id = f.addressee_id
  where f.status = 'pending' and f.requester_id = v_uid;

  return jsonb_build_object(
    'ok', true,
    'friends', v_friends,
    'incoming', v_incoming,
    'outgoing', v_outgoing
  );
end;
$$;

grant execute on function public.get_my_friends_bundle() to authenticated;
