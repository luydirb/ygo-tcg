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
  const statusEl = document.getElementById('auth-status-desc');
  if (!loggedOutBox || !loggedInBox) return;

  const client = getSupabaseClient();
  if (!client) {
    statusEl.textContent = 'Modo offline: conecte-se à internet para login e nuvem.';
    loggedOutBox.style.display = 'flex';
    loggedInBox.style.display = 'none';
    return;
  }

  if (sbUser) {
    loggedOutBox.style.display = 'none';
    loggedInBox.style.display = 'flex';
    statusEl.textContent = `Conectado: ${sbUser.email || state.username}`;
    const nameInput = document.getElementById('profile-username-input');
    if (nameInput) nameInput.value = state.username || 'Duelista';
    const syncEl = document.getElementById('profile-sync-status');
    if (syncEl) syncEl.textContent = sbLastSyncText;
    const pvpStatEl = document.getElementById('profile-pvp-wins');
    if (pvpStatEl) pvpStatEl.textContent = `${state.stats.pvpWon || 0} vitórias PvP`;

    const curAvatar = state.avatar || PROFILE_AVATARS[0];
    const grid = document.getElementById('profile-avatar-grid');
    if (grid) {
      grid.innerHTML = PROFILE_AVATARS.map(av => {
        const active = av === curAvatar;
        return `
          <button type="button" class="profile-avatar-pick" data-avatar-url="${av}" style="padding:2px; cursor:pointer; background:#090f20; border:2px solid ${active ? '#fde047' : 'rgba(186,152,72,0.38)'}; box-shadow:${active ? '0 0 8px rgba(253,224,71,0.75)' : 'none'};">
            <img src="${av}" alt="" style="width:100%; aspect-ratio:1/1; object-fit:cover; object-position:top center; display:block;" draggable="false" />
          </button>
        `;
      }).join('');
    }
  } else {
    loggedOutBox.style.display = 'flex';
    loggedInBox.style.display = 'none';
    statusEl.textContent = 'Entre ou crie uma conta para salvar na nuvem e personalizar seu perfil.';
  }
}

async function syncProfileToCloud() {
  const client = getSupabaseClient();
  if (!client || !sbUser) return;
  try {
    await client.from('profiles').upsert({
      id: sbUser.id,
      username: state.username || 'Duelista',
      avatar: state.avatar || PROFILE_AVATARS[0],
      ranked_tier: RANKED_TIERS[state.rankedTierIdx] || 'MADEIRA',
      duels_won: Number(state.stats.duelsWon) || 0,
      pvp_won: Number(state.stats.pvpWon) || 0,
      updated_at: new Date().toISOString()
    });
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
  }, 1800);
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

async function supabaseSignIn(email, password) {
  const client = getSupabaseClient();
  if (!client) {
    setAuthFeedback('Sem conexão com Supabase.', true);
    return;
  }
  setAuthFeedback('Entrando...', false);
  const { data, error } = await client.auth.signInWithPassword({ email, password });
  if (error) {
    setAuthFeedback(`Erro: ${error.message}`, true);
    return;
  }
  if (data && data.user) {
    await hydrateUserFromCloud(data.user);
    setAuthFeedback('Login realizado com sucesso!', false);
  }
}

async function supabaseSignUp(email, password, username) {
  const client = getSupabaseClient();
  if (!client) {
    setAuthFeedback('Sem conexão com Supabase.', true);
    return;
  }
  if (password.length < 6) {
    setAuthFeedback('A senha precisa ter pelo menos 6 caracteres.', true);
    return;
  }
  setAuthFeedback('Criando conta...', false);
  const cleanName = (username || email.split('@')[0] || 'Duelista').trim().slice(0, 18);
  const { data, error } = await client.auth.signUp({
    email,
    password,
    options: { data: { username: cleanName } }
  });
  if (error) {
    setAuthFeedback(`Erro: ${error.message}`, true);
    return;
  }
  if (data && data.user && data.session) {
    await hydrateUserFromCloud(data.user, cleanName);
    setAuthFeedback('Conta criada e progresso salvo na nuvem!', false);
  } else {
    setAuthFeedback('Conta criada! Verifique seu e-mail (ou desative Confirm Email no Supabase) e faça login.', false);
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
