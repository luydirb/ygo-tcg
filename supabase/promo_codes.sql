-- ============================================================
-- SUPABASE: CÓDIGOS PROMOCIONAIS COM HASH SHA-256 + DATA DO SERVIDOR
-- Zero códigos expostos no client-side!
-- ============================================================
create extension if not exists pgcrypto;

create table if not exists public.promo_codes (
  code_hash text primary key,
  label text not null default '',
  usage_tag text not null default 'multi' check (usage_tag in ('single', 'multi', 'repeatable')),
  rewards jsonb not null default '{}'::jsonb,
  active boolean not null default true,
  max_uses integer,
  used_count integer not null default 0,
  allowed_user_id uuid references auth.users(id) on delete set null, -- opcional: restringe a 1 conta específica (ex: seu admin!)
  expires_at timestamptz,
  created_at timestamptz not null default now()
);

-- Se a tabela antiga já existia sem code_hash, adiciona colunas com segurança
alter table public.promo_codes
  add column if not exists code_hash text,
  add column if not exists label text not null default '',
  add column if not exists allowed_user_id uuid references auth.users(id) on delete set null;

create unique index if not exists promo_codes_code_hash_uidx on public.promo_codes(code_hash);

create table if not exists public.promo_code_redemptions (
  id bigint generated always as identity primary key,
  code_hash text not null,
  user_id uuid not null references auth.users(id) on delete cascade,
  redeemed_at timestamptz not null default now(),
  unique (code_hash, user_id)
);

alter table public.promo_code_redemptions
  add column if not exists code_hash text;

create unique index if not exists promo_redemptions_hash_user_uidx
  on public.promo_code_redemptions(code_hash, user_id);

alter table public.promo_codes enable row level security;
alter table public.promo_code_redemptions enable row level security;

-- Helper para cadastrar códigos no banco já convertendo para SHA-256
-- Exemplo de uso no SQL Editor:
--   select public.upsert_promo_code('MEUCODIGO', 'repeatable', '{"coins":10000}'::jsonb, 'Debug Ouro');
create or replace function public.upsert_promo_code(
  p_plain_code text,
  p_usage_tag text default 'multi',
  p_rewards jsonb default '{}'::jsonb,
  p_label text default '',
  p_allowed_user_id uuid default null
)
returns text
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_hash text := encode(extensions.digest(convert_to(upper(trim(p_plain_code)), 'UTF8'), 'sha256'), 'hex');
begin
  insert into public.promo_codes (code_hash, label, usage_tag, rewards, active, allowed_user_id)
  values (v_hash, p_label, p_usage_tag, p_rewards, true, p_allowed_user_id)
  on conflict (code_hash) do update
    set usage_tag = excluded.usage_tag,
        rewards = excluded.rewards,
        label = excluded.label,
        active = true,
        allowed_user_id = excluded.allowed_user_id;
  return v_hash;
end;
$$;

-- RPC chamada pelo cliente enviando APENAS o hash SHA-256 do código digitado
create or replace function public.redeem_promo_code_hash(p_code_hash text)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_hash text := lower(trim(coalesce(p_code_hash, '')));
  v_row public.promo_codes%rowtype;
begin
  if v_uid is null then
    return jsonb_build_object('ok', false, 'error', 'Faça login na sua conta para resgatar códigos.');
  end if;

  if length(v_hash) <> 64 then
    return jsonb_build_object('ok', false, 'error', 'Código inválido.');
  end if;

  select * into v_row
  from public.promo_codes
  where code_hash = v_hash
  for update;

  if not found or not v_row.active then
    return jsonb_build_object('ok', false, 'error', 'Código promocional inválido ou inativo.');
  end if;

  if v_row.allowed_user_id is not null and v_row.allowed_user_id <> v_uid then
    return jsonb_build_object('ok', false, 'error', 'Este código não está autorizado para esta conta.');
  end if;

  if v_row.expires_at is not null and v_row.expires_at < now() then
    return jsonb_build_object('ok', false, 'error', 'Este código promocional já expirou.');
  end if;

  if v_row.usage_tag = 'single' and v_row.used_count >= 1 then
    return jsonb_build_object('ok', false, 'error', 'Este código de uso único já foi resgatado.');
  end if;

  if v_row.max_uses is not null and v_row.used_count >= v_row.max_uses then
    return jsonb_build_object('ok', false, 'error', 'Este código atingiu o limite máximo de resgates.');
  end if;

  if v_row.usage_tag <> 'repeatable' and exists (
    select 1 from public.promo_code_redemptions
    where code_hash = v_hash and user_id = v_uid
  ) then
    return jsonb_build_object('ok', false, 'error', 'Sua conta já resgatou este código.');
  end if;

  if v_row.usage_tag <> 'repeatable' then
    insert into public.promo_code_redemptions (code_hash, user_id)
    values (v_hash, v_uid);
  end if;

  update public.promo_codes
  set used_count = used_count + 1,
      active = case when usage_tag = 'single' then false else active end
  where code_hash = v_hash;

  return jsonb_build_object(
    'ok', true,
    'usage_tag', v_row.usage_tag,
    'rewards', v_row.rewards
  );
end;
$$;

grant execute on function public.redeem_promo_code_hash(text) to authenticated;

-- RPC de data oficial do servidor (evita trapaça de adiantar relógio no Quiz e na Season)
create or replace function public.get_server_date()
returns jsonb
language sql
security definer
set search_path = public
as $$
  select jsonb_build_object(
    'today', to_char(now() at time zone 'America/Sao_Paulo', 'YYYY-MM-DD'),
    'season', to_char(now() at time zone 'America/Sao_Paulo', 'YYYY-MM')
  );
$$;

grant execute on function public.get_server_date() to anon, authenticated;

-- Exemplos prontos (já salvos em SHA-256, nunca aparecem no código do cliente!):
select public.upsert_promo_code('BEMVINDO',    'multi',      '{"coins": 500, "dust": 100, "packs": 1}'::jsonb, 'Boas-vindas');
select public.upsert_promo_code('RBG-DEBUG',   'repeatable', '{"unlock_debug": true}'::jsonb, 'Ativa Modo Debug');
select public.upsert_promo_code('RBG-GOLD10K', 'repeatable', '{"coins": 10000}'::jsonb, 'Debug +10k Ouro');
select public.upsert_promo_code('RBG-ENERGY',  'repeatable', '{"energy": 10}'::jsonb, 'Debug Energia');
select public.upsert_promo_code('RBG-CHAMPION','repeatable', '{"set_rank_idx": 5}'::jsonb, 'Debug Rank Campeao');
