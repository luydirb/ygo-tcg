-- =====================================================================
-- YGO TCG Pocket — Auth v2 Migration (Idempotente)
-- Execute no SQL Editor do Supabase (Database -> SQL Editor -> Run)
--
-- Recursos:
--   1. Colunas em public.profiles: login, email, birth_date, friend_code (8 dígitos),
--      terms_accepted_at, profile_completed, avatar padrão 'assets/avatars/default.jpg'
--   2. Índices únicos case-insensitive para login, username (nick) e friend_code
--   3. Código de Amizade de 8 dígitos gerado automaticamente e IMUTÁVEL via trigger
--   4. Trigger on_auth_user_created em auth.users (suporta E-mail e Google OAuth)
--   5. RPCs seguras:
--        - check_identity_availability(p_nick, p_login)
--        - resolve_login_email(p_login)
--        - complete_duelist_profile(p_nick, p_login, p_birth_date, p_avatar, p_terms_accepted)
--        - update_duelist_nick(p_nick)
--        - search_duelist_by_login(p_query)  [agora busca por login, nick OU friend_code]
--        - get_my_friends_bundle()           [agora inclui friend_code]
-- =====================================================================

-- 1. Colunas em public.profiles
alter table public.profiles
  add column if not exists login text,
  add column if not exists email text,
  add column if not exists birth_date date,
  add column if not exists friend_code char(8),
  add column if not exists terms_accepted_at timestamptz,
  add column if not exists profile_completed boolean not null default false;

alter table public.profiles
  alter column avatar set default 'assets/avatars/default.jpg';

-- 2. Índices únicos case-insensitive
create unique index if not exists profiles_login_lower_uniq
  on public.profiles (lower(login))
  where login is not null and btrim(login) <> '';

create unique index if not exists profiles_username_lower_uniq
  on public.profiles (lower(username))
  where username is not null
    and btrim(username) <> ''
    and lower(btrim(username)) not in ('duelista', 'visitante');

create unique index if not exists profiles_friend_code_uniq
  on public.profiles (friend_code)
  where friend_code is not null;

-- 3. Gerador de Código de Amizade único de 8 dígitos (10000000..99999999)
create or replace function public.generate_unique_friend_code()
returns char(8)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_code char(8);
  v_tries integer := 0;
begin
  loop
    v_code := lpad((10000000 + floor(random() * 90000000)::bigint)::text, 8, '0');
    exit when not exists (select 1 from public.profiles where friend_code = v_code);
    v_tries := v_tries + 1;
    if v_tries > 40 then
      raise exception 'Não foi possível gerar um código de amizade único.';
    end if;
  end loop;
  return v_code;
end;
$$;

-- Trigger de geração e imutabilidade do friend_code
create or replace function public.enforce_friend_code_immutable()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if tg_op = 'INSERT' then
    if new.friend_code is null or btrim(new.friend_code) = '' then
      new.friend_code := public.generate_unique_friend_code();
    end if;
  elsif tg_op = 'UPDATE' then
    if old.friend_code is not null and btrim(old.friend_code) <> '' then
      if new.friend_code is distinct from old.friend_code then
        new.friend_code := old.friend_code;
      end if;
    elsif new.friend_code is null or btrim(new.friend_code) = '' then
      new.friend_code := public.generate_unique_friend_code();
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists trg_profiles_friend_code_immutable on public.profiles;
create trigger trg_profiles_friend_code_immutable
  before insert or update on public.profiles
  for each row
  execute function public.enforce_friend_code_immutable();

-- 4. Backfill para perfis existentes
update public.profiles
set friend_code = public.generate_unique_friend_code()
where friend_code is null or btrim(friend_code) = '';

update public.profiles
set profile_completed = true
where login is not null and btrim(login) <> '' and profile_completed = false;

-- 5. Trigger ao criar usuário em auth.users (E-mail ou Google OAuth)
create or replace function public.handle_new_auth_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_meta jsonb := coalesce(new.raw_user_meta_data, '{}'::jsonb);
  v_login text := nullif(lower(regexp_replace(coalesce(v_meta->>'login', ''), '[^a-zA-Z0-9._]', '', 'g')), '');
  v_nick text := nullif(btrim(coalesce(v_meta->>'username', '')), '');
  v_avatar text := coalesce(nullif(btrim(coalesce(v_meta->>'avatar', '')), ''), 'assets/avatars/default.jpg');
  v_birth date := null;
  v_terms timestamptz := null;
  v_completed boolean := false;
begin
  if coalesce(v_meta->>'birth_date', '') ~ '^\d{4}-\d{2}-\d{2}$' then
    v_birth := (v_meta->>'birth_date')::date;
  end if;
  if coalesce(v_meta->>'terms_accepted_at', '') <> '' then
    begin
      v_terms := (v_meta->>'terms_accepted_at')::timestamptz;
    exception when others then
      v_terms := now();
    end;
  end if;

  if v_login is not null and v_nick is not null then
    v_completed := true;
  else
    v_nick := coalesce(v_nick, 'Duelista');
    v_completed := false;
  end if;

  -- Evita colisão se já existir um perfil com mesmo login/nick
  if v_login is not null and exists (select 1 from public.profiles where lower(login) = lower(v_login)) then
    v_login := null;
    v_completed := false;
  end if;
  if v_nick is not null and lower(v_nick) not in ('duelista', 'visitante')
     and exists (select 1 from public.profiles where lower(username) = lower(v_nick)) then
    v_nick := 'Duelista';
    v_completed := false;
  end if;

  insert into public.profiles (
    id, username, login, email, birth_date, avatar,
    friend_code, terms_accepted_at, profile_completed, updated_at
  )
  values (
    new.id,
    v_nick,
    v_login,
    lower(new.email),
    v_birth,
    v_avatar,
    public.generate_unique_friend_code(),
    v_terms,
    v_completed,
    now()
  )
  on conflict (id) do nothing;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row
  execute function public.handle_new_auth_user();

-- 6. RPC: Verificar disponibilidade de Nick e Login
create or replace function public.check_identity_availability(
  p_nick text default null,
  p_login text default null
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_nick text := btrim(coalesce(p_nick, ''));
  v_login text := lower(btrim(coalesce(p_login, '')));
  v_nick_ok boolean := true;
  v_login_ok boolean := true;
begin
  if v_nick <> '' then
    if lower(v_nick) in ('duelista', 'visitante') then
      v_nick_ok := false;
    else
      v_nick_ok := not exists (
        select 1 from public.profiles
        where lower(username) = lower(v_nick)
          and (v_uid is null or id <> v_uid)
      );
    end if;
  end if;

  if v_login <> '' then
    v_login_ok := not exists (
      select 1 from public.profiles
      where lower(login) = v_login
        and (v_uid is null or id <> v_uid)
    );
  end if;

  return jsonb_build_object(
    'nick_available', v_nick_ok,
    'login_available', v_login_ok
  );
end;
$$;

grant execute on function public.check_identity_availability(text, text) to anon, authenticated;

-- 7. RPC: Resolver Login ou Nick para E-mail (usado no login)
create or replace function public.resolve_login_email(p_login text)
returns text
language sql
security definer
set search_path = public
as $$
  select p.email
  from public.profiles p
  where lower(coalesce(p.login, '')) = lower(btrim(p_login))
     or lower(coalesce(p.username, '')) = lower(btrim(p_login))
  limit 1;
$$;

grant execute on function public.resolve_login_email(text) to anon, authenticated;

-- 8. RPC: Concluir Perfil (1º acesso Google ou cadastro incompleto)
create or replace function public.complete_duelist_profile(
  p_nick text,
  p_login text,
  p_birth_date date,
  p_avatar text,
  p_terms_accepted boolean
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_nick text := btrim(coalesce(p_nick, ''));
  v_login text := lower(regexp_replace(coalesce(p_login, ''), '[^a-zA-Z0-9._]', '', 'g'));
  v_avatar text := coalesce(nullif(btrim(coalesce(p_avatar, '')), ''), 'assets/avatars/default.jpg');
  v_allowed_starters text[] := array[
    'assets/avatars/default.jpg',
    'assets/avatars/toon_mermaid.png',
    'assets/avatars/toon_skull.png',
    'assets/avatars/toon_dmg.png',
    'assets/avatars/toon_dragon.jpg'
  ];
  v_row public.profiles%rowtype;
begin
  if v_uid is null then
    return jsonb_build_object('ok', false, 'error', 'Não autenticado.');
  end if;
  if not coalesce(p_terms_accepted, false) then
    return jsonb_build_object('ok', false, 'error', 'Aceite os Termos de Uso e Privacidade.');
  end if;
  if length(v_nick) < 3 or length(v_nick) > 18 or lower(v_nick) in ('duelista', 'visitante') then
    return jsonb_build_object('ok', false, 'error', 'Nick inválido (3 a 18 caracteres).');
  end if;
  if length(v_login) < 3 or length(v_login) > 20 then
    return jsonb_build_object('ok', false, 'error', 'Login inválido (3 a 20 caracteres).');
  end if;
  if exists (select 1 from public.profiles where lower(username) = lower(v_nick) and id <> v_uid) then
    return jsonb_build_object('ok', false, 'error', 'Este nick já está em uso.');
  end if;
  if exists (select 1 from public.profiles where lower(login) = v_login and id <> v_uid) then
    return jsonb_build_object('ok', false, 'error', 'Este login já está em uso.');
  end if;
  if not (v_avatar = any(v_allowed_starters)) then
    v_avatar := 'assets/avatars/default.jpg';
  end if;

  insert into public.profiles (id, username, login, email, birth_date, avatar, terms_accepted_at, profile_completed, updated_at)
  values (
    v_uid,
    v_nick,
    v_login,
    lower((select email from auth.users where id = v_uid)),
    p_birth_date,
    v_avatar,
    now(),
    true,
    now()
  )
  on conflict (id) do update set
    username = excluded.username,
    login = excluded.login,
    email = coalesce(public.profiles.email, excluded.email),
    birth_date = excluded.birth_date,
    avatar = excluded.avatar,
    terms_accepted_at = coalesce(public.profiles.terms_accepted_at, now()),
    profile_completed = true,
    updated_at = now()
  returning * into v_row;

  return jsonb_build_object(
    'ok', true,
    'profile', jsonb_build_object(
      'username', v_row.username,
      'login', v_row.login,
      'avatar', v_row.avatar,
      'friend_code', v_row.friend_code,
      'profile_completed', v_row.profile_completed
    )
  );
end;
$$;

grant execute on function public.complete_duelist_profile(text, text, date, text, boolean) to authenticated;

-- 9. RPC: Atualizar Nick único
create or replace function public.update_duelist_nick(p_nick text)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_nick text := btrim(coalesce(p_nick, ''));
begin
  if v_uid is null then
    return jsonb_build_object('ok', false, 'error', 'Não autenticado.');
  end if;
  if length(v_nick) < 3 or length(v_nick) > 18 or lower(v_nick) in ('duelista', 'visitante') then
    return jsonb_build_object('ok', false, 'error', 'Nick inválido (3 a 18 caracteres).');
  end if;
  if exists (select 1 from public.profiles where lower(username) = lower(v_nick) and id <> v_uid) then
    return jsonb_build_object('ok', false, 'error', 'Este nick já está em uso.');
  end if;

  update public.profiles
  set username = v_nick, updated_at = now()
  where id = v_uid;

  return jsonb_build_object('ok', true, 'username', v_nick);
end;
$$;

grant execute on function public.update_duelist_nick(text) to authenticated;

-- 10. Atualiza busca de amigos (agora busca por login, nick OU código de 8 dígitos)
drop function if exists public.search_duelist_by_login(text);
create or replace function public.search_duelist_by_login(p_query text)
returns table (
  user_id uuid,
  login text,
  display_name text,
  avatar text,
  friend_code text
)
language sql
security definer
set search_path = public
as $$
  select
    p.id as user_id,
    coalesce(p.login, '') as login,
    coalesce(p.username, 'Duelista') as display_name,
    coalesce(p.avatar, 'assets/avatars/default.jpg') as avatar,
    coalesce(p.friend_code::text, '') as friend_code
  from public.profiles p
  where p.id <> auth.uid()
    and (
      lower(coalesce(p.login, '')) like '%' || lower(trim(p_query)) || '%'
      or lower(coalesce(p.username, '')) like '%' || lower(trim(p_query)) || '%'
      or (
        regexp_replace(trim(p_query), '[^0-9]', '', 'g') <> ''
        and coalesce(p.friend_code::text, '') like '%' || regexp_replace(trim(p_query), '[^0-9]', '', 'g') || '%'
      )
    )
  limit 12;
$$;

grant execute on function public.search_duelist_by_login(text) to authenticated;

-- 11. Atualiza bundle de amigos para incluir friend_code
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
    'avatar', coalesce(p.avatar, 'assets/avatars/default.jpg'),
    'friend_code', coalesce(p.friend_code::text, '')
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
    'avatar', coalesce(p.avatar, 'assets/avatars/default.jpg'),
    'friend_code', coalesce(p.friend_code::text, '')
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
    'avatar', coalesce(p.avatar, 'assets/avatars/default.jpg'),
    'friend_code', coalesce(p.friend_code::text, '')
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
