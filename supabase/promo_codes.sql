-- ============================================================
-- SUPABASE: SISTEMA DE CÓDIGOS PROMOCIONAIS (ANTI-EXPLOIT)
-- usage_tag:
--   'single'     = 1 uso global (primeiro jogador que resgatar desativa)
--   'multi'      = 1 uso por conta/login (vários jogadores, mas 1x cada)
--   'repeatable' = multiuso ilimitado (mesma conta pode usar várias vezes)
-- ============================================================

create table if not exists public.promo_codes (
  code text primary key,
  usage_tag text not null default 'multi' check (usage_tag in ('single', 'multi', 'repeatable')),
  rewards jsonb not null default '{}'::jsonb,
  active boolean not null default true,
  max_uses integer, -- opcional (null = ilimitado)
  used_count integer not null default 0,
  expires_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists public.promo_code_redemptions (
  id bigint generated always as identity primary key,
  code text not null references public.promo_codes(code) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  redeemed_at timestamptz not null default now(),
  unique (code, user_id)
);

alter table public.promo_codes enable row level security;
alter table public.promo_code_redemptions enable row level security;

-- Nenhum usuário lê/altera direto as tabelas — tudo passa pela RPC segura abaixo!
create or replace function public.redeem_promo_code(p_code text)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_code text := upper(trim(coalesce(p_code, '')));
  v_row public.promo_codes%rowtype;
begin
  if v_uid is null then
    return jsonb_build_object('ok', false, 'error', 'Faça login para resgatar códigos promocionais.');
  end if;

  if v_code = '' then
    return jsonb_build_object('ok', false, 'error', 'Código vazio.');
  end if;

  -- Lock na linha para impedir race condition / double-redeem simultâneo
  select * into v_row
  from public.promo_codes
  where code = v_code
  for update;

  if not found or not v_row.active then
    return jsonb_build_object('ok', false, 'error', 'Código promocional inválido ou inativo.');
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
    where code = v_code and user_id = v_uid
  ) then
    return jsonb_build_object('ok', false, 'error', 'Sua conta já resgatou este código.');
  end if;

  if v_row.usage_tag <> 'repeatable' then
    insert into public.promo_code_redemptions (code, user_id)
    values (v_code, v_uid);
  end if;

  update public.promo_codes
  set used_count = used_count + 1,
      active = case when usage_tag = 'single' then false else active end
  where code = v_code;

  return jsonb_build_object(
    'ok', true,
    'code', v_row.code,
    'usage_tag', v_row.usage_tag,
    'rewards', v_row.rewards
  );
end;
$$;

grant execute on function public.redeem_promo_code(text) to authenticated;

-- Exemplos de códigos iniciais (opcional):
insert into public.promo_codes (code, usage_tag, rewards)
values
  ('BEMVINDO', 'multi', '{"coins": 500, "dust": 100, "packs": 1}'::jsonb),
  ('RBGAMING', 'multi', '{"coins": 1000, "dust": 200}'::jsonb)
on conflict (code) do nothing;
