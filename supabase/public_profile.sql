-- =====================================================================
-- YGO TCG Pocket — Public Duelist Profile Viewer (Idempotente)
-- Execute no SQL Editor do Supabase (Database -> SQL Editor -> Run)
--
-- Recursos:
--   1. Coluna public_card (jsonb) em public.profiles para vitrine pública
--      (nível, vitórias/derrotas, boosters, cartas únicas, 3 favoritas,
--       3 troféus exibidos, relíquias e estatísticas por modo)
--   2. RPC segura get_public_duelist_profile(p_user_id uuid):
--      - Retorna SOMENTE dados públicos (NUNCA expõe email ou birth_date)
--      - Faz fallback seguro para campos de vitrine em player_saves caso
--        public_card ainda esteja vazio
--      - Inclui status de amizade com auth.uid() ('self', 'friends',
--        'incoming', 'outgoing', 'none') e friendship_id
-- =====================================================================

alter table public.profiles
  add column if not exists public_card jsonb not null default '{}'::jsonb;

create or replace function public.get_public_duelist_profile(p_user_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_me uuid := auth.uid();
  v_prof public.profiles%rowtype;
  v_save jsonb;
  v_card jsonb;
  v_owned_count integer := 0;
  v_rel_status text := 'none';
  v_friendship_id bigint := null;
  v_f public.friendships%rowtype;
begin
  if v_me is null then
    return jsonb_build_object('ok', false, 'error', 'Faça login para ver perfis.');
  end if;
  if p_user_id is null then
    return jsonb_build_object('ok', false, 'error', 'Duelista inválido.');
  end if;

  select * into v_prof
  from public.profiles
  where id = p_user_id;

  if not found then
    return jsonb_build_object('ok', false, 'error', 'Duelista não encontrado.');
  end if;

  v_card := coalesce(v_prof.public_card, '{}'::jsonb);

  -- Fallback seguro para contas antigas que ainda não gravaram public_card
  if v_card = '{}'::jsonb then
    select save_data into v_save
    from public.player_saves
    where user_id = p_user_id;

    if v_save is not null then
      select count(*)::integer into v_owned_count
      from jsonb_each_text(coalesce(v_save->'owned', '{}'::jsonb)) as e(k, v)
      where (case when v ~ '^\d+$' then v::integer else 0 end) > 0;

      v_card := jsonb_build_object(
        'duelistXp', coalesce((v_save->>'duelistXp')::integer, 0),
        'rankedTierIdx', coalesce((v_save->>'rankedTierIdx')::integer, 0),
        'duelsWon', coalesce((v_save->'stats'->>'duelsWon')::integer, v_prof.duels_won, 0),
        'duelsLost', coalesce((v_save->'stats'->>'duelsLost')::integer, 0),
        'packsOpened', coalesce((v_save->'stats'->>'packsOpened')::integer, 0),
        'uniqueOwned', v_owned_count,
        'duelsByMode', coalesce(v_save->'stats'->'duelsByMode', '{}'::jsonb),
        'favoriteCards', coalesce(v_save->'favoriteCards', '[]'::jsonb),
        'pinnedTrophyIds', coalesce(v_save->'pinnedTrophies', '[]'::jsonb),
        'claimedTrophies', coalesce(v_save->'claimedTrophies', '{}'::jsonb),
        'campaignFirstClear', coalesce(v_save->'campaignFirstClear', '{}'::jsonb)
      );
    end if;
  end if;

  if v_me = p_user_id then
    v_rel_status := 'self';
  else
    select * into v_f
    from public.friendships
    where (requester_id = v_me and addressee_id = p_user_id)
       or (requester_id = p_user_id and addressee_id = v_me)
    limit 1;

    if found then
      v_friendship_id := v_f.id;
      if v_f.status = 'accepted' then
        v_rel_status := 'friends';
      elsif v_f.requester_id = v_me then
        v_rel_status := 'outgoing';
      else
        v_rel_status := 'incoming';
      end if;
    end if;
  end if;

  return jsonb_build_object(
    'ok', true,
    'profile', jsonb_build_object(
      'user_id', v_prof.id,
      'username', coalesce(v_prof.username, 'Duelista'),
      'login', coalesce(v_prof.login, ''),
      'avatar', coalesce(v_prof.avatar, 'assets/avatars/default.jpg'),
      'friend_code', coalesce(v_prof.friend_code::text, ''),
      'ranked_tier', coalesce(v_prof.ranked_tier, 'BRONZE'),
      'duels_won', coalesce(v_prof.duels_won, 0),
      'pvp_won', coalesce(v_prof.pvp_won, 0),
      'updated_at', v_prof.updated_at,
      'public_card', v_card,
      'friendship_status', v_rel_status,
      'friendship_id', v_friendship_id
    )
  );
end;
$$;

grant execute on function public.get_public_duelist_profile(uuid) to authenticated;
