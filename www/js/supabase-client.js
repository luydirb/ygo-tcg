'use strict';

/* ==================== SUPABASE AUTH, PROFILE & CLOUD SAVE ==================== */
const SUPABASE_URL = 'https://fzyvagmdyuqfdsmtkyzx.supabase.co';
const SUPABASE_ANON_KEY = 'sb_publishable_JD5tbVy9ycXMxwO08PSNGQ_30TzfiX_';

const PROFILE_AVATARS = [
  'assets/bosses/boss_4.png',
  'assets/bosses/boss_0.png',
  'assets/bosses/boss_1.png',
  'assets/bosses/boss_2.png',
  'assets/bosses/boss_3.png',
  'assets/bosses/boss_bakura.png',
  'assets/bosses/boss_isis.png',
  'assets/bosses/boss_keith.png',
  'assets/bosses/boss_8.png',
  'assets/bosses/boss_9.png'
];

let sbClient = null;
let sbUser = null;
let sbCloudTimer = null;
let sbLastSyncText = 'Aguardando login';

function getSupabaseClient() {
  if (sbClient) return sbClient;
  if (window.supabase && typeof window.supabase.createClient === 'function') {
    sbClient = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
  }
  return sbClient;
}

function setAuthFeedback(msg, isError = false) {
  const el = document.getElementById('auth-feedback');
  if (!el) return;
  el.textContent = msg || '';
  el.style.color = isError ? '#f87171' : '#4ade80';
}

function renderAuthModal() {
  const loggedOutBox = document.getElementById('auth-logged-out-box');
  const loggedInBox = document.getElementById('auth-logged-in-box');
  const titleEl = document.getElementById('auth-modal-title');
  if (!loggedOutBox || !loggedInBox) return;

  const client = getSupabaseClient();
  if (!client) {
    loggedOutBox.style.display = 'flex';
    loggedInBox.style.display = 'none';
    if (titleEl) titleEl.textContent = 'ACESSO DO DUELISTA';
    setAuthFeedback('Modo offline: conecte-se à internet para login.', true);
    return;
  }

  if (sbUser) {
    loggedOutBox.style.display = 'none';
    loggedInBox.style.display = 'flex';
    if (titleEl) titleEl.textContent = 'CONTA DO DUELISTA';
    const nameInput = document.getElementById('profile-username-input');
    if (nameInput) nameInput.value = state.username || 'Duelista';
    const syncEl = document.getElementById('profile-sync-status');
    if (syncEl) syncEl.textContent = sbLastSyncText || '☁️ Sincronização automática ativa';
    const pvpStatEl = document.getElementById('profile-pvp-wins');
    if (pvpStatEl) pvpStatEl.textContent = `${state.stats.pvpWon || 0} vitórias PvP`;

    const curAvatar = state.avatar || PROFILE_AVATARS[0];
    const grid = document.getElementById('profile-avatar-grid');
    if (grid) {
      grid.innerHTML = PROFILE_AVATARS.map(av => {
        const active = av === curAvatar;
        return `
          <button type="button" class="profile-avatar-pick" data-avatar-url="${av}" style="padding:2px; cursor:pointer; background:#090f20; border:2px solid ${active ? '#f3c85c' : 'rgba(104,162,255,0.35)'}; box-shadow:${active ? '0 0 8px rgba(243,200,92,0.75)' : 'none'};">
            <img src="${av}" alt="" style="width:100%; aspect-ratio:1/1; object-fit:cover; object-position:top center; display:block;" draggable="false" />
          </button>
        `;
      }).join('');
    }
  } else {
    loggedOutBox.style.display = 'flex';
    loggedInBox.style.display = 'none';
    if (titleEl) titleEl.textContent = 'ACESSO DO DUELISTA';
  }
}

async function syncProfileToCloud(extraFields = null) {
  const client = getSupabaseClient();
  if (!client || !sbUser) return;
  const basePayload = {
    id: sbUser.id,
    username: state.username || 'Duelista',
    avatar: state.avatar || PROFILE_AVATARS[0],
    ranked_tier: RANKED_TIERS[state.rankedTierIdx] || 'BRONZE',
    duels_won: Number(state.stats.duelsWon) || 0,
    pvp_won: Number(state.stats.pvpWon) || 0,
    updated_at: new Date().toISOString()
  };
  try {
    if (extraFields && typeof extraFields === 'object') {
      const { error } = await client.from('profiles').upsert({ ...basePayload, ...extraFields });
      if (!error) return;
    }
    await client.from('profiles').upsert(basePayload);
  } catch (e) {}
}

async function syncSaveToCloudNow() {
  const client = getSupabaseClient();
  if (!client || !sbUser) return false;
  try {
    const { error } = await client.from('player_saves').upsert({
      user_id: sbUser.id,
      save_data: state,
      updated_at: new Date().toISOString()
    });
    if (error) {
      sbLastSyncText = `Erro na nuvem: ${error.message}`;
      renderAuthModal();
      return false;
    }
    await syncProfileToCloud();
    const nowStr = new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
    sbLastSyncText = `☁️ Sincronizado às ${nowStr}`;
    const syncEl = document.getElementById('profile-sync-status');
    if (syncEl) syncEl.textContent = sbLastSyncText;
    return true;
  } catch (e) {
    sbLastSyncText = 'Sem conexão com a nuvem';
    return false;
  }
}

function scheduleCloudSave() {
  if (!sbUser) return;
  clearTimeout(sbCloudTimer);
  sbCloudTimer = setTimeout(() => {
    syncSaveToCloudNow();
  }, 1500);
}

// Auto-flush para a nuvem ao minimizar ou fechar a aba/app
if (typeof window !== 'undefined' && !window._ygoAutoSyncBound) {
  window._ygoAutoSyncBound = true;
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden' && sbUser) {
      clearTimeout(sbCloudTimer);
      syncSaveToCloudNow();
    }
  });
  window.addEventListener('pagehide', () => {
    if (sbUser) {
      clearTimeout(sbCloudTimer);
      syncSaveToCloudNow();
    }
  });
}

async function hydrateUserFromCloud(user, fallbackUsername = '') {
  const client = getSupabaseClient();
  if (!client || !user) return;
  sbUser = user;
  state.loggedIn = true;

  try {
    const [{ data: prof }, { data: saveRow }] = await Promise.all([
      client.from('profiles').select('*').eq('id', user.id).maybeSingle(),
      client.from('player_saves').select('save_data, updated_at').eq('user_id', user.id).maybeSingle()
    ]);

    if (saveRow && saveRow.save_data) {
      state = normalizeStateObject(saveRow.save_data);
      state.loggedIn = true;
      state.lastUserId = user.id;
      sbLastSyncText = '☁️ Save carregado da nuvem';
    } else {
      // Never inherit another authenticated account's local progress
      if (state.lastUserId && state.lastUserId !== user.id) {
        state = createDefaultState();
      }
      state.loggedIn = true;
      state.lastUserId = user.id;
      if (fallbackUsername) state.username = fallbackUsername;
      sbLastSyncText = '☁️ Save local enviado para a nuvem';
    }

    if (prof) {
      if (prof.username) state.username = prof.username;
      if (prof.avatar) state.avatar = prof.avatar;
    } else if (fallbackUsername) {
      state.username = fallbackUsername;
    } else if (!state.username || state.username === 'Visitante') {
      state.username = (user.email || 'Duelista').split('@')[0].slice(0, 18);
    }

    saveState(true); // save locally without loop, then push cloud once
    await syncSaveToCloudNow();
    renderAllViews();
    renderAuthModal();
  } catch (e) {
    sbLastSyncText = 'Aviso: rode o supabase_schema.sql no Supabase';
    renderAuthModal();
  }
}

async function supabaseSignIn(loginOrEmail, password) {
  const client = getSupabaseClient();
  if (!client) {
    setAuthFeedback('Sem conexão com Supabase.', true);
    return;
  }
  const rawInput = String(loginOrEmail || '').trim();
  if (!rawInput || !password) {
    setAuthFeedback('Preencha login e senha para entrar.', true);
    return;
  }
  setAuthFeedback('Entrando...', false);

  let emailToUse = rawInput;
  if (!rawInput.includes('@')) {
    const cleanLogin = rawInput.toLowerCase();
    try {
      const { data: byLogin } = await client.from('profiles').select('email').eq('login', cleanLogin).maybeSingle();
      if (byLogin && byLogin.email) {
        emailToUse = byLogin.email;
      } else {
        const { data: byUser } = await client.from('profiles').select('email').ilike('username', rawInput).maybeSingle();
        if (byUser && byUser.email) emailToUse = byUser.email;
      }
    } catch (e) {}
    if (!emailToUse.includes('@')) {
      setAuthFeedback('Login não encontrado. Verifique o usuário ou entre com seu e-mail.', true);
      return;
    }
  }

  const { data, error } = await client.auth.signInWithPassword({ email: emailToUse, password });
  if (error) {
    setAuthFeedback(`Erro: ${error.message}`, true);
    return;
  }
  if (data && data.user) {
    await hydrateUserFromCloud(data.user);
    setAuthFeedback('', false);
    const authModal = document.getElementById('modal-auth');
    if (authModal) authModal.classList.remove('open');
  }
}

async function supabaseSignUp(name, login, email, birthDate, password) {
  const client = getSupabaseClient();
  if (!client) {
    setAuthFeedback('Sem conexão com Supabase.', true);
    return;
  }
  const cleanName = String(name || '').trim().slice(0, 18);
  const cleanLogin = String(login || '').trim().toLowerCase().replace(/\s+/g, '');
  const cleanEmail = String(email || '').trim().toLowerCase();
  const cleanBirth = String(birthDate || '').trim();

  if (!cleanName || !cleanLogin || !cleanEmail || !cleanBirth || !password) {
    setAuthFeedback('Preencha nome, login, nascimento, e-mail e senha.', true);
    return;
  }
  if (password.length < 6) {
    setAuthFeedback('A senha precisa ter pelo menos 6 caracteres.', true);
    return;
  }
  setAuthFeedback('Criando conta...', false);
  const { data, error } = await client.auth.signUp({
    email: cleanEmail,
    password,
    options: {
      data: {
        username: cleanName,
        login: cleanLogin,
        birth_date: cleanBirth
      }
    }
  });
  if (error) {
    setAuthFeedback(`Erro: ${error.message}`, true);
    return;
  }
  if (data && data.user && data.session) {
    await hydrateUserFromCloud(data.user, cleanName);
    await syncProfileToCloud({ login: cleanLogin, email: cleanEmail, birth_date: cleanBirth });
    setAuthFeedback('', false);
    const authModal = document.getElementById('modal-auth');
    if (authModal) authModal.classList.remove('open');
  } else {
    setAuthFeedback('Conta criada! Confirme seu e-mail e faça login.', false);
  }
}

async function supabaseSignOut() {
  const client = getSupabaseClient();
  clearTimeout(sbCloudTimer);
  if (sbUser) {
    // Final flush of current account before clearing local session
    try { await syncSaveToCloudNow(); } catch (e) {}
  }
  if (client) {
    try { await client.auth.signOut(); } catch (e) {}
  }
  sbUser = null;
  // Reset local game state cleanly to fresh Visitante (keep telemetry logs intact)
  state = createDefaultState();
  state.loggedIn = false;
  state.username = 'Visitante';
  sbLastSyncText = 'Desconectado';
  try { localStorage.removeItem(SAVE_KEY); } catch (e) {}
  saveState(true);
  if (typeof renderAllViews === 'function') renderAllViews();
  else updateHUD();
  if (typeof switchMainScreen === 'function') switchMainScreen('hub');
  renderAuthModal();
  setAuthFeedback('Sessão encerrada. Progresso local zerado para Visitante.', false);
}

async function initSupabaseAuth() {
  const client = getSupabaseClient();
  if (!client) return;
  try {
    const { data } = await client.auth.getSession();
    if (data && data.session && data.session.user) {
      await hydrateUserFromCloud(data.session.user);
    }
  } catch (e) {}
}


/* ==================== SERVER DATE & PROMO CODES (SHA-256 ANTI-EXPLOIT RPC) ==================== */
async function syncServerDateFromSupabase() {
  try {
    if (typeof sb === 'undefined' || !sb) return;
    const { data, error } = await sb.rpc('get_server_date');
    if (!error && data && data.today) {
      window._serverTodayStr = String(data.today);
      if (data.season) window._serverSeasonKey = String(data.season);
      if (typeof updateQuizBadges === 'function') updateQuizBadges();
    }
  } catch (e) {}
}

async function sha256Hex(input) {
  const bytes = new TextEncoder().encode(String(input || ''));
  const hashBuf = await crypto.subtle.digest('SHA-256', bytes);
  return Array.from(new Uint8Array(hashBuf)).map(b => b.toString(16).padStart(2, '0')).join('');
}

async function redeemPromoCodeViaSupabase(rawCode) {
  const code = String(rawCode || '').trim().toUpperCase();
  if (!code) return { ok: false, error: 'Digite um código promocional.' };

  if (typeof sb === 'undefined' || !sb) {
    return { ok: false, error: 'Conexão com o servidor indisponível.' };
  }
  const { data: sessData } = await sb.auth.getSession();
  const user = sessData && sessData.session ? sessData.session.user : null;
  if (!user) {
    return { ok: false, error: 'Faça login na sua conta para resgatar códigos promocionais.' };
  }

  const codeHash = await sha256Hex(code);
  const { data, error } = await sb.rpc('redeem_promo_code_hash', { p_code_hash: codeHash });
  if (error) {
    return { ok: false, error: error.message || 'Erro ao validar o código.' };
  }
  if (!data || !data.ok) {
    return { ok: false, error: (data && data.error) ? data.error : 'Código inválido ou já utilizado.' };
  }
  return { ok: true, codeHash, usageTag: data.usage_tag || 'multi', rewards: data.rewards || {} };
}


/* ==================== FRIENDS LIST SYSTEM (SUPABASE) ==================== */
async function searchDuelistsByLogin(query) {
  const q = String(query || '').trim();
  if (q.length < 2) return { ok: false, error: 'Digite pelo menos 2 caracteres do login.', results: [] };
  if (typeof sb === 'undefined' || !sb) return { ok: false, error: 'Servidor indisponível.', results: [] };
  const { data: sData } = await sb.auth.getSession();
  if (!sData || !sData.session) return { ok: false, error: 'Faça login para buscar e adicionar amigos.', results: [] };

  const { data, error } = await sb.rpc('search_duelist_by_login', { p_query: q });
  if (error) return { ok: false, error: error.message || 'Erro ao buscar duelistas.', results: [] };
  return { ok: true, results: Array.isArray(data) ? data : [] };
}

async function fetchFriendsBundle() {
  if (typeof sb === 'undefined' || !sb) return { ok: false, error: 'Servidor indisponível.' };
  const { data: sData } = await sb.auth.getSession();
  if (!sData || !sData.session) return { ok: false, error: 'Faça login para usar a Lista de Amigos.' };

  const { data, error } = await sb.rpc('get_my_friends_bundle');
  if (error) return { ok: false, error: error.message || 'Erro ao carregar amigos.' };
  return data || { ok: true, friends: [], incoming: [], outgoing: [] };
}

async function sendFriendRequestByUserId(targetUserId) {
  if (typeof sb === 'undefined' || !sb) return { ok: false, error: 'Servidor indisponível.' };
  const { data: sData } = await sb.auth.getSession();
  const me = sData && sData.session ? sData.session.user : null;
  if (!me) return { ok: false, error: 'Faça login primeiro.' };
  if (!targetUserId || targetUserId === me.id) return { ok: false, error: 'Usuário inválido.' };

  const { error } = await sb.from('friendships').insert({
    requester_id: me.id,
    addressee_id: targetUserId,
    status: 'pending'
  });
  if (error) {
    if (error.code === '23505') return { ok: false, error: 'Pedido já enviado ou vocês já são amigos.' };
    return { ok: false, error: error.message || 'Não foi possível enviar o pedido.' };
  }
  return { ok: true };
}

async function respondFriendRequest(friendshipId, accept) {
  if (typeof sb === 'undefined' || !sb) return { ok: false, error: 'Servidor indisponível.' };
  if (accept) {
    const { error } = await sb.from('friendships').update({ status: 'accepted' }).eq('id', friendshipId);
    if (error) return { ok: false, error: error.message || 'Erro ao aceitar pedido.' };
    return { ok: true };
  } else {
    const { error } = await sb.from('friendships').delete().eq('id', friendshipId);
    if (error) return { ok: false, error: error.message || 'Erro ao recusar pedido.' };
    return { ok: true };
  }
}

async function removeFriendship(friendshipId) {
  if (typeof sb === 'undefined' || !sb) return { ok: false, error: 'Servidor indisponível.' };
  const { error } = await sb.from('friendships').delete().eq('id', friendshipId);
  if (error) return { ok: false, error: error.message || 'Erro ao remover amigo.' };
  return { ok: true };
}
