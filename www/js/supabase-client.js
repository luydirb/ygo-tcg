'use strict';

/* ==================== SUPABASE AUTH, PROFILE & CLOUD SAVE ==================== */
const SUPABASE_URL = 'https://fzyvagmdyuqfdsmtkyzx.supabase.co';
const SUPABASE_ANON_KEY = 'sb_publishable_JD5tbVy9ycXMxwO08PSNGQ_30TzfiX_';
const GOOGLE_CLIENT_ID = '639929206787-e2cd2dbatq295lo85b187drkl2shp6ga.apps.googleusercontent.com';

let _gisRawNonce = null;
let _gisPollTimer = null;
let _gisPollAttempts = 0;

function generateRandomNonce() {
  if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
    const arr = new Uint8Array(16);
    crypto.getRandomValues(arr);
    return Array.from(arr).map(b => b.toString(16).padStart(2, '0')).join('');
  }
  return `${Date.now().toString(16)}${Math.random().toString(16).slice(2)}`.slice(0, 32);
}

async function handleGisCredentialResponse(response) {
  const client = getSupabaseClient();
  if (!client || !response || !response.credential) {
    if (typeof setAuthGateFeedback === 'function') {
      setAuthGateFeedback('Falha ao validar credencial do Google.');
    }
    return;
  }
  if (typeof setAuthGateFeedback === 'function') {
    setAuthGateFeedback('Entrando com Google...', true);
  }
  try {
    const { data, error } = await client.auth.signInWithIdToken({
      provider: 'google',
      token: response.credential,
      nonce: _gisRawNonce || undefined
    });
    if (error) {
      if (typeof setAuthGateFeedback === 'function') {
        setAuthGateFeedback(error.message || 'Erro no login com Google.');
      }
      initGoogleIdentityButtons(true);
      return;
    }
    if (data && data.user) {
      if (data.session && data.session.access_token) sbAccessToken = data.session.access_token;
      await hydrateUserFromCloud(data.user);
      if (typeof setAuthGateFeedback === 'function') setAuthGateFeedback('');
      initGoogleIdentityButtons(true);
      if (state.profileCompleted === false && typeof openAuthGate === 'function') {
        openAuthGate('google-onboard');
      } else if (typeof enterCityAfterAuth === 'function') {
        enterCityAfterAuth();
      }
    }
  } catch (e) {
    if (typeof setAuthGateFeedback === 'function') {
      setAuthGateFeedback('Falha ao conectar com o Supabase.');
    }
    initGoogleIdentityButtons(true);
  }
}

async function initGoogleIdentityButtons(forceRefresh = false) {
  if (!GOOGLE_CLIENT_ID) return;
  const loginSlot = document.getElementById('ag-gis-login-slot');
  const signupSlot = document.getElementById('ag-gis-signup-slot');
  if (!loginSlot && !signupSlot) return;

  if (!window.google || !window.google.accounts || !window.google.accounts.id) {
    if (_gisPollAttempts < 24) {
      _gisPollAttempts++;
      clearTimeout(_gisPollTimer);
      _gisPollTimer = setTimeout(() => initGoogleIdentityButtons(forceRefresh), 250);
    }
    return;
  }
  _gisPollAttempts = 0;

  if (!forceRefresh && loginSlot && loginSlot.classList.contains('ready') && signupSlot && signupSlot.classList.contains('ready')) {
    return;
  }

  try {
    _gisRawNonce = generateRandomNonce();
    const hashedNonce = await sha256Hex(_gisRawNonce);

    window.google.accounts.id.initialize({
      client_id: GOOGLE_CLIENT_ID,
      nonce: hashedNonce,
      ux_mode: 'popup',
      callback: handleGisCredentialResponse,
      auto_select: false,
      context: 'signin'
    });

    if (loginSlot) {
      loginSlot.innerHTML = '';
      const w = Math.max(220, Math.min(340, Math.floor((loginSlot.parentElement ? loginSlot.parentElement.clientWidth : 340) - 32) || 318));
      window.google.accounts.id.renderButton(loginSlot, {
        type: 'standard',
        theme: 'outline',
        size: 'large',
        text: 'continue_with',
        shape: 'rectangular',
        logo_alignment: 'left',
        locale: 'pt-BR',
        width: w
      });
      loginSlot.classList.add('ready');
    }
    if (signupSlot) {
      signupSlot.innerHTML = '';
      const w = Math.max(220, Math.min(340, Math.floor((signupSlot.parentElement ? signupSlot.parentElement.clientWidth : 340) - 32) || 318));
      window.google.accounts.id.renderButton(signupSlot, {
        type: 'standard',
        theme: 'outline',
        size: 'large',
        text: 'signup_with',
        shape: 'rectangular',
        logo_alignment: 'left',
        locale: 'pt-BR',
        width: w
      });
      signupSlot.classList.add('ready');
    }
  } catch (e) {}
}

const STARTER_AVATARS = [
  { path: 'assets/avatars/default.jpg',      name: 'Padrão' },
  { path: 'assets/avatars/toon_mermaid.png', name: 'Sereia' },
  { path: 'assets/avatars/toon_skull.png',   name: 'Caveira' },
  { path: 'assets/avatars/toon_dmg.png',     name: 'Maga' },
  { path: 'assets/avatars/toon_dragon.jpg',  name: 'Dragão' }
];

const PROFILE_AVATARS = STARTER_AVATARS.map(a => a.path);

function getAllAvatarOptions() {
  const seen = new Set();
  const list = [];
  STARTER_AVATARS.forEach(a => {
    seen.add(a.path);
    list.push({ path: a.path, name: a.name, starter: true });
  });
  if (typeof CAMPAIGN_BOSSES !== 'undefined' && Array.isArray(CAMPAIGN_BOSSES)) {
    CAMPAIGN_BOSSES.forEach(b => {
      if (b && b.portrait && !seen.has(b.portrait)) {
        seen.add(b.portrait);
        list.push({ path: b.portrait, name: b.name || 'Duelista', starter: false });
      }
    });
  }
  return list;
}

function getAuthRedirectUrl() {
  try {
    return `${window.location.origin}${window.location.pathname}`;
  } catch (e) {
    return 'https://ygo-tcg.com/';
  }
}

let sbClient = null;
let sbUser = null;
let sbCloudTimer = null;
let sbLastSyncText = 'Aguardando login';
let sbAccessToken = null;
let sbSyncInFlight = false;
let sbSyncQueued = false;
let sbRetryTimer = null;
let sbRetryDelayMs = 3000;
let sbAuthListenerBound = false;
let sbAuthReadyResolve = null;
window._authInitReady = new Promise(res => { sbAuthReadyResolve = res; });
const SAVE_BACKUP_KEY = 'ygo_tcg_fm_save_v25_backup_prev';

function updateSyncStatusUI(text) {
  sbLastSyncText = text;
  const syncEl = document.getElementById('profile-sync-status');
  if (syncEl) syncEl.textContent = sbLastSyncText;
}

function hasPendingCloudSync() {
  return Boolean(sbUser && state && (Number(state.saveRev) || 0) > (Number(state.cloudSyncedRev) || 0));
}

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

function buildAvatarGridHtml(curAvatar) {
  return getAllAvatarOptions().map(item => {
    const unlocked = typeof isAvatarUnlocked === 'function' ? isAvatarUnlocked(item.path) : item.starter;
    const active = item.path === curAvatar;
    const safeTitle = String(item.name || '').replace(/"/g, '&quot;');
    const lockHtml = unlocked ? '' : '<span class="prof-av-lock">🔒</span>';
    return `
      <button type="button" class="prof-av-tile profile-avatar-pick ${active ? 'active' : ''} ${unlocked ? '' : 'locked'}" data-avatar-url="${item.path}" data-avatar-name="${safeTitle}" data-avatar-unlocked="${unlocked ? '1' : '0'}" title="${unlocked ? safeTitle : `Duele contra ${safeTitle} no Torneio`}">
        <img src="${item.path}" alt="${safeTitle}" draggable="false" />
        ${lockHtml}
      </button>
    `;
  }).join('');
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
    if (titleEl) titleEl.textContent = 'CONTA DO DUELISTA';
    setAuthFeedback('Modo offline: conecte-se à internet.', true);
    return;
  }

  if (sbUser) {
    loggedOutBox.style.display = 'none';
    loggedInBox.style.display = 'flex';
    if (titleEl) titleEl.textContent = 'CONTA DO DUELISTA';
    const nameInput = document.getElementById('profile-username-input');
    if (nameInput) nameInput.value = state.username || 'Duelista';
    const loginEl = document.getElementById('profile-login-display');
    if (loginEl) loginEl.textContent = state.login ? `@${state.login}` : '—';
    const codeEl = document.getElementById('profile-friend-code-val');
    if (codeEl) codeEl.textContent = typeof formatFriendCode === 'function' ? formatFriendCode(state.friendCode) : (state.friendCode || '--------');
    const syncEl = document.getElementById('profile-sync-status');
    if (syncEl) syncEl.textContent = sbLastSyncText || '☁️ Sincronização automática ativa';
    const pvpStatEl = document.getElementById('profile-pvp-wins');
    if (pvpStatEl) pvpStatEl.textContent = `${state.stats.pvpWon || 0} vitórias PvP`;

    const curAvatar = state.avatar || PROFILE_AVATARS[0];
    const grid = document.getElementById('profile-avatar-grid');
    if (grid) {
      grid.innerHTML = buildAvatarGridHtml(curAvatar);
    }
    const countEl = document.getElementById('profile-avatar-count');
    if (countEl && typeof getAllAvatarOptions === 'function') {
      const allAv = getAllAvatarOptions();
      const unlockedAv = allAv.filter(a => (typeof isAvatarUnlocked === 'function' ? isAvatarUnlocked(a.path) : a.starter)).length;
      countEl.textContent = `${unlockedAv} / ${allAv.length}`;
    }
  } else {
    loggedOutBox.style.display = 'flex';
    loggedInBox.style.display = 'none';
    if (titleEl) titleEl.textContent = 'CONTA DO DUELISTA';
  }
}

function buildPublicProfileCardSnapshot() {
  try {
    const s = (state && state.stats) ? state.stats : {};
    const lvlInfo = (typeof getDuelistLevelInfo === 'function')
      ? getDuelistLevelInfo(state.duelistXp)
      : { level: 1, currentXp: 0, nextXp: 200, pct: 0 };
    const uniqueOwned = Object.keys((state && state.owned) || {}).filter(k => state.owned[k] > 0).length;
    const dm = s.duelsByMode || {};
    const favCards = Array.isArray(state.favoriteCards) ? state.favoriteCards.map(Number).filter(Boolean).slice(0, 3) : [];
    const evalT = (typeof evaluateTrophies === 'function') ? evaluateTrophies() : [];
    const pinnedArr = Array.isArray(state.pinnedTrophies) ? state.pinnedTrophies : [];
    const pinnedTrophies = pinnedArr
      .map(id => evalT.find(t => t.id === id && t.claimedTier > 0))
      .filter(Boolean)
      .slice(0, 3)
      .map(t => ({
        id: t.id,
        name: t.name,
        icon: t.icon,
        tierKey: t.displayTierKey,
        tierLabel: t.displayTierLabel
      }));
    const relicIds = (typeof MILLENNIUM_RELICS !== 'undefined' && Array.isArray(MILLENNIUM_RELICS))
      ? MILLENNIUM_RELICS.filter(r => state.campaignFirstClear && state.campaignFirstClear[r.bossId]).map(r => r.bossId)
      : [];
    return {
      level: lvlInfo.level || 1,
      duelistXp: Number(state.duelistXp) || 0,
      rankedTierIdx: Number(state.rankedTierIdx) || 0,
      duelsWon: Number(s.duelsWon) || 0,
      duelsLost: Number(s.duelsLost) || 0,
      packsOpened: Number(s.packsOpened) || 0,
      uniqueOwned,
      duelsByMode: {
        tournament: { played: Number((dm.tournament && dm.tournament.played) || 0), won: Number((dm.tournament && dm.tournament.won) || 0) },
        pvp:        { played: Number((dm.pvp && dm.pvp.played) || 0), won: Number((dm.pvp && dm.pvp.won) || 0) },
        training:   { played: Number((dm.training && dm.training.played) || 0), won: Number((dm.training && dm.training.won) || 0) }
      },
      favoriteCards: favCards,
      pinnedTrophies,
      relicIds
    };
  } catch (e) {
    return {};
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
  const publicCard = buildPublicProfileCardSnapshot();
  try {
    const merged = extraFields && typeof extraFields === 'object'
      ? { ...basePayload, public_card: publicCard, ...extraFields }
      : { ...basePayload, public_card: publicCard };
    const { error } = await client.from('profiles').upsert(merged);
    if (!error) return;
    // Fallback if public_profile.sql hasn't been executed yet
    if (extraFields && typeof extraFields === 'object') {
      const { error: err2 } = await client.from('profiles').upsert({ ...basePayload, ...extraFields });
      if (!err2) return;
    }
    await client.from('profiles').upsert(basePayload);
  } catch (e) {}
}

async function fetchPublicDuelistProfile(targetUserId) {
  const sb = getSupabaseClient();
  if (!sb) return { ok: false, error: 'Servidor indisponível.' };
  const uid = String(targetUserId || '').trim();
  if (!uid) return { ok: false, error: 'Duelista inválido.' };

  try {
    const { data, error } = await sb.rpc('get_public_duelist_profile', { p_user_id: uid });
    if (!error && data && data.ok && data.profile) {
      return { ok: true, profile: data.profile };
    }
    if (!error && data && !data.ok) {
      return { ok: false, error: data.error || 'Duelista não encontrado.' };
    }
  } catch (e) {}

  // Fallback safe select if public_profile.sql hasn't been applied yet
  try {
    const { data: prof, error: pErr } = await sb
      .from('profiles')
      .select('id, username, login, avatar, friend_code, ranked_tier, duels_won, pvp_won, updated_at')
      .eq('id', uid)
      .maybeSingle();
    if (pErr || !prof) return { ok: false, error: 'Duelista não encontrado.' };
    let relStatus = (sbUser && sbUser.id === uid) ? 'self' : 'none';
    let friendshipId = null;
    if (sbUser && sbUser.id !== uid) {
      const { data: fRow } = await sb
        .from('friendships')
        .select('id, requester_id, status')
        .or(`and(requester_id.eq.${sbUser.id},addressee_id.eq.${uid}),and(requester_id.eq.${uid},addressee_id.eq.${sbUser.id})`)
        .maybeSingle();
      if (fRow) {
        friendshipId = fRow.id;
        relStatus = fRow.status === 'accepted' ? 'friends' : (fRow.requester_id === sbUser.id ? 'outgoing' : 'incoming');
      }
    }
    return {
      ok: true,
      profile: {
        user_id: prof.id,
        username: prof.username || 'Duelista',
        login: prof.login || '',
        avatar: prof.avatar || 'assets/avatars/default.jpg',
        friend_code: prof.friend_code || '',
        ranked_tier: prof.ranked_tier || 'BRONZE',
        duels_won: Number(prof.duels_won) || 0,
        pvp_won: Number(prof.pvp_won) || 0,
        public_card: {},
        friendship_status: relStatus,
        friendship_id: friendshipId
      }
    };
  } catch (e) {
    return { ok: false, error: 'Não foi possível carregar o perfil.' };
  }
}

function flushCloudSaveKeepalive(force = false) {
  if (!sbUser || !state) return false;
  const dirty = (Number(state.saveRev) || 0) > (Number(state.cloudSyncedRev) || 0);
  if (!force && !dirty) return false;
  if (!sbAccessToken) {
    syncSaveToCloudNow();
    return false;
  }
  try {
    const payloadObj = {
      user_id: sbUser.id,
      save_data: {
        ...state,
        lastUserId: sbUser.id,
        loggedIn: true
      },
      updated_at: new Date().toISOString()
    };
    const body = JSON.stringify(payloadObj);
    if (typeof fetch === 'function' && body.length <= 60000) {
      fetch(`${SUPABASE_URL}/rest/v1/player_saves?on_conflict=user_id`, {
        method: 'POST',
        keepalive: true,
        headers: {
          apikey: SUPABASE_ANON_KEY,
          Authorization: `Bearer ${sbAccessToken}`,
          'Content-Type': 'application/json',
          Prefer: 'resolution=merge-duplicates,return=minimal'
        },
        body
      }).catch(() => {});
      return true;
    }
  } catch (e) {}
  syncSaveToCloudNow();
  return false;
}

async function syncSaveToCloudNow() {
  const client = getSupabaseClient();
  if (!client || !sbUser) return false;
  if (sbSyncInFlight) {
    sbSyncQueued = true;
    return false;
  }
  sbSyncInFlight = true;
  let succeededThisPass = false;
  try {
    if (!sbAccessToken) {
      try {
        const { data: sData } = await client.auth.getSession();
        if (sData && sData.session && sData.session.access_token) {
          sbAccessToken = sData.session.access_token;
        }
      } catch (e) {}
    }

    const revSnapshot = Number(state.saveRev) || 0;
    const payloadState = JSON.parse(JSON.stringify(state));
    payloadState.lastUserId = sbUser.id;
    payloadState.loggedIn = true;

    let { error } = await client.from('player_saves').upsert({
      user_id: sbUser.id,
      save_data: payloadState,
      updated_at: new Date().toISOString()
    }, { onConflict: 'user_id' });

    if (error && /jwt|expired|token|401/i.test(String(error.message || ''))) {
      try {
        const { data: refData } = await client.auth.refreshSession();
        if (refData && refData.session && refData.session.access_token) {
          sbAccessToken = refData.session.access_token;
          const retry = await client.from('player_saves').upsert({
            user_id: sbUser.id,
            save_data: payloadState,
            updated_at: new Date().toISOString()
          }, { onConflict: 'user_id' });
          error = retry.error;
        }
      } catch (e) {}
    }

    if (error) {
      updateSyncStatusUI('⚠️ Nuvem pendente — tentando novamente...');
      clearTimeout(sbRetryTimer);
      const delay = sbRetryDelayMs;
      sbRetryDelayMs = Math.min(20000, sbRetryDelayMs * 2);
      sbRetryTimer = setTimeout(() => {
        if (sbUser && hasPendingCloudSync()) syncSaveToCloudNow();
      }, delay);
      return false;
    }

    succeededThisPass = true;
    sbRetryDelayMs = 3000;
    clearTimeout(sbRetryTimer);
    state.cloudSyncedRev = Math.max(Number(state.cloudSyncedRev) || 0, revSnapshot);
    state.lastUserId = sbUser.id;
    saveState(true);
    await syncProfileToCloud();
    const nowStr = new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
    updateSyncStatusUI(`☁️ Sincronizado às ${nowStr}`);
    return true;
  } catch (e) {
    updateSyncStatusUI('⚠️ Nuvem pendente — tentando novamente...');
    clearTimeout(sbRetryTimer);
    const delay = sbRetryDelayMs;
    sbRetryDelayMs = Math.min(20000, sbRetryDelayMs * 2);
    sbRetryTimer = setTimeout(() => {
      if (sbUser && hasPendingCloudSync()) syncSaveToCloudNow();
    }, delay);
    return false;
  } finally {
    sbSyncInFlight = false;
    if (succeededThisPass && (sbSyncQueued || hasPendingCloudSync()) && sbUser) {
      sbSyncQueued = false;
      syncSaveToCloudNow();
    } else if (!succeededThisPass) {
      sbSyncQueued = false;
    }
  }
}

function scheduleCloudSave() {
  if (!sbUser) return;
  if (hasPendingCloudSync()) {
    updateSyncStatusUI('☁️ Salvando na nuvem...');
  }
  clearTimeout(sbCloudTimer);
  sbCloudTimer = setTimeout(() => {
    syncSaveToCloudNow();
  }, 600);
}

// Auto-flush para a nuvem ao minimizar, atualizar ou fechar a aba/app
if (typeof window !== 'undefined' && !window._ygoAutoSyncBound) {
  window._ygoAutoSyncBound = true;
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden' && sbUser) {
      clearTimeout(sbCloudTimer);
      flushCloudSaveKeepalive();
    } else if (document.visibilityState === 'visible' && sbUser && hasPendingCloudSync()) {
      syncSaveToCloudNow();
    }
  });
  window.addEventListener('pagehide', () => {
    if (sbUser) {
      clearTimeout(sbCloudTimer);
      flushCloudSaveKeepalive();
    }
  });
  window.addEventListener('beforeunload', () => {
    if (sbUser) {
      clearTimeout(sbCloudTimer);
      flushCloudSaveKeepalive();
    }
  });
  window.addEventListener('online', () => {
    if (sbUser && hasPendingCloudSync()) {
      sbRetryDelayMs = 3000;
      clearTimeout(sbRetryTimer);
      syncSaveToCloudNow();
    }
  });
}

async function hydrateUserFromCloud(user, fallbackUsername = '') {
  const client = getSupabaseClient();
  if (!client || !user) return;
  const revAtStart = Number(state.saveRev) || 0;
  sbUser = user;
  state.loggedIn = true;

  try {
    if (!sbAccessToken) {
      try {
        const { data: sData } = await client.auth.getSession();
        if (sData && sData.session && sData.session.access_token) {
          sbAccessToken = sData.session.access_token;
        }
      } catch (e) {}
    }

    const [{ data: prof }, { data: saveRow }] = await Promise.all([
      client.from('profiles').select('*').eq('id', user.id).maybeSingle(),
      client.from('player_saves').select('save_data, updated_at').eq('user_id', user.id).maybeSingle()
    ]);

    let needsCloudPush = false;
    if (saveRow && saveRow.save_data) {
      const cloudState = normalizeStateObject(saveRow.save_data);
      const cloudRowMs = Date.parse(saveRow.updated_at || '') || 0;
      const cloudUpdatedMs = Math.max(Number(cloudState.localUpdatedAt) || 0, cloudRowMs);
      const curLocal = state;
      const localRev = Number(curLocal.saveRev) || 0;
      const localSyncedRev = Number(curLocal.cloudSyncedRev) || 0;
      const cloudRev = Number(cloudState.saveRev) || 0;
      const localUpdatedMs = Number(curLocal.localUpdatedAt) || 0;
      const localScore = typeof computeSaveProgressScore === 'function' ? computeSaveProgressScore(curLocal) : 0;
      const cloudScore = typeof computeSaveProgressScore === 'function' ? computeSaveProgressScore(cloudState) : 0;
      const isSameAccount = (curLocal.lastUserId === user.id) || (!curLocal.lastUserId && curLocal.loggedIn && localScore > 0);

      let keepLocal = false;
      if (isSameAccount && (Number(curLocal.resetAt) || 0) > (Number(cloudState.resetAt) || 0)) {
        keepLocal = true;
      } else if (isSameAccount && localRev > revAtStart) {
        keepLocal = true;
      } else if (isSameAccount && localRev > localSyncedRev && (localRev > cloudRev || localUpdatedMs >= cloudUpdatedMs || (cloudRev === 0 && localScore >= cloudScore))) {
        keepLocal = true;
      } else if (isSameAccount && localRev > cloudRev && localUpdatedMs >= cloudUpdatedMs - 5000) {
        keepLocal = true;
      } else if (isSameAccount && cloudRev === 0 && localRev === 0 && localScore > cloudScore && localUpdatedMs >= cloudUpdatedMs) {
        keepLocal = true;
      }

      if (keepLocal) {
        state.loggedIn = true;
        state.lastUserId = user.id;
        state.saveRev = Math.max(localRev, cloudRev) + 1;
        state.localUpdatedAt = Math.max(localUpdatedMs, Date.now());
        needsCloudPush = true;
        updateSyncStatusUI('☁️ Progresso local preservado — enviando à nuvem...');
      } else {
        if (isSameAccount && localScore > 0) {
          try { localStorage.setItem(SAVE_BACKUP_KEY, JSON.stringify(curLocal)); } catch (e) {}
        }
        state = cloudState;
        state.loggedIn = true;
        state.lastUserId = user.id;
        const syncedRev = Math.max(Number(state.saveRev) || 0, Number(state.cloudSyncedRev) || 0);
        state.saveRev = syncedRev;
        state.cloudSyncedRev = syncedRev;
        if (!state.localUpdatedAt && cloudUpdatedMs) state.localUpdatedAt = cloudUpdatedMs;
        updateSyncStatusUI('☁️ Save carregado da nuvem');
      }
    } else {
      // Never inherit another authenticated account's local progress
      if (state.lastUserId && state.lastUserId !== user.id) {
        state = createDefaultState();
      }
      state.loggedIn = true;
      state.lastUserId = user.id;
      if (!state.saveRev) state.saveRev = 1;
      if (!state.localUpdatedAt) state.localUpdatedAt = Date.now();
      if (fallbackUsername) state.username = fallbackUsername;
      needsCloudPush = true;
      updateSyncStatusUI('☁️ Save local enviado para a nuvem');
    }

    if (prof) {
      if (prof.username) state.username = prof.username;
      if (prof.login) state.login = prof.login;
      if (prof.avatar) state.avatar = prof.avatar;
      if (prof.friend_code) state.friendCode = String(prof.friend_code).replace(/[^0-9]/g, '').slice(0, 8);
      if (typeof prof.profile_completed === 'boolean') {
        state.profileCompleted = prof.profile_completed;
      } else if (prof.login) {
        state.profileCompleted = true;
      } else {
        state.profileCompleted = false;
      }
    } else if (fallbackUsername) {
      state.username = fallbackUsername;
      state.profileCompleted = Boolean(state.login);
    } else {
      state.profileCompleted = Boolean(state.login);
    }
    if (!state.avatar) state.avatar = PROFILE_AVATARS[0];

    saveState(true);
    if (needsCloudPush) {
      await syncSaveToCloudNow();
    }
    renderAllViews();
    if (typeof syncDebugMenuVisibility === 'function') syncDebugMenuVisibility();
    renderAuthModal();
  } catch (e) {
    updateSyncStatusUI('Aviso: rode o supabase/auth_v2.sql no Supabase');
    renderAuthModal();
  }
}

async function checkIdentityAvailability(nick, login) {
  const client = getSupabaseClient();
  const cleanNick = String(nick || '').trim();
  const cleanLogin = String(login || '').trim().toLowerCase();
  if (!client) return { nick_available: true, login_available: true };
  try {
    const { data, error } = await client.rpc('check_identity_availability', {
      p_nick: cleanNick || null,
      p_login: cleanLogin || null
    });
    if (!error && data && typeof data === 'object') {
      return {
        nick_available: Boolean(data.nick_available),
        login_available: Boolean(data.login_available)
      };
    }
  } catch (e) {}
  // Fallback if auth_v2.sql isn't applied yet
  let nickOk = true;
  let loginOk = true;
  try {
    if (cleanNick) {
      if (['duelista', 'visitante'].includes(cleanNick.toLowerCase())) {
        nickOk = false;
      } else {
        const { data } = await client.from('profiles').select('id').ilike('username', cleanNick).maybeSingle();
        if (data && (!sbUser || data.id !== sbUser.id)) nickOk = false;
      }
    }
    if (cleanLogin) {
      const { data } = await client.from('profiles').select('id').eq('login', cleanLogin).maybeSingle();
      if (data && (!sbUser || data.id !== sbUser.id)) loginOk = false;
    }
  } catch (e) {}
  return { nick_available: nickOk, login_available: loginOk };
}

async function supabaseSignInWithGoogle() {
  const client = getSupabaseClient();
  if (!client) {
    return { ok: false, error: 'Sem conexão com Supabase.' };
  }
  try {
    const { error } = await client.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo: getAuthRedirectUrl(),
        queryParams: { prompt: 'select_account' }
      }
    });
    if (error) return { ok: false, error: error.message || 'Falha ao abrir login Google.' };
    return { ok: true };
  } catch (e) {
    return { ok: false, error: (e && e.message) || 'Falha ao conectar com Google.' };
  }
}

async function supabaseResetPassword(loginOrEmail) {
  const client = getSupabaseClient();
  if (!client) return { ok: false, error: 'Sem conexão com Supabase.' };
  let email = String(loginOrEmail || '').trim().toLowerCase();
  if (!email) return { ok: false, error: 'Digite seu login ou e-mail acima.' };
  if (!email.includes('@')) {
    try {
      const { data: resolved } = await client.rpc('resolve_login_email', { p_login: email });
      if (resolved) email = String(resolved).trim().toLowerCase();
    } catch (e) {}
  }
  if (!email.includes('@')) return { ok: false, error: 'E-mail não encontrado.' };
  try {
    const { error } = await client.auth.resetPasswordForEmail(email, { redirectTo: getAuthRedirectUrl() });
    if (error) return { ok: false, error: error.message || 'Não foi possível enviar o link.' };
    return { ok: true, email };
  } catch (e) {
    return { ok: false, error: 'Erro ao enviar e-mail de recuperação.' };
  }
}

async function supabaseResendConfirmation(email) {
  const client = getSupabaseClient();
  const cleanEmail = String(email || '').trim().toLowerCase();
  if (!client || !cleanEmail) return { ok: false, error: 'E-mail inválido.' };
  try {
    const { error } = await client.auth.resend({
      type: 'signup',
      email: cleanEmail,
      options: { emailRedirectTo: getAuthRedirectUrl() }
    });
    if (error) return { ok: false, error: error.message || 'Erro ao reenviar confirmação.' };
    return { ok: true };
  } catch (e) {
    return { ok: false, error: 'Falha ao reenviar confirmação.' };
  }
}

async function supabaseSignIn(loginOrEmail, password) {
  const client = getSupabaseClient();
  if (!client) {
    return { ok: false, error: 'Sem conexão com Supabase.' };
  }
  const rawInput = String(loginOrEmail || '').trim();
  if (!rawInput || !password) {
    return { ok: false, error: 'Preencha login e senha.' };
  }

  let emailToUse = rawInput;
  if (!rawInput.includes('@')) {
    const cleanLogin = rawInput.toLowerCase();
    try {
      const { data: rpcEmail, error: rpcErr } = await client.rpc('resolve_login_email', { p_login: cleanLogin });
      if (!rpcErr && rpcEmail) {
        emailToUse = String(rpcEmail).trim();
      } else {
        const { data: byLogin } = await client.from('profiles').select('email').eq('login', cleanLogin).maybeSingle();
        if (byLogin && byLogin.email) {
          emailToUse = byLogin.email;
        } else {
          const { data: byUser } = await client.from('profiles').select('email').ilike('username', rawInput).maybeSingle();
          if (byUser && byUser.email) emailToUse = byUser.email;
        }
      }
    } catch (e) {}
    if (!emailToUse.includes('@')) {
      return { ok: false, error: 'Login não encontrado.' };
    }
  }

  const { data, error } = await client.auth.signInWithPassword({ email: emailToUse, password });
  if (error) {
    if (/email.*not.*confirm|not confirmed/i.test(String(error.message || ''))) {
      return { ok: false, needsEmailVerify: true, email: emailToUse, error: 'Confirme seu e-mail para entrar.' };
    }
    return { ok: false, error: 'Login ou senha inválidos.' };
  }
  if (data && data.user) {
    if (data.session && data.session.access_token) sbAccessToken = data.session.access_token;
    await hydrateUserFromCloud(data.user);
    return { ok: true, needsProfileCompletion: state.profileCompleted === false };
  }
  return { ok: false, error: 'Não foi possível entrar.' };
}

async function supabaseSignUp(payloadOrName, legacyLogin, legacyEmail, legacyBirth, legacyPass) {
  const client = getSupabaseClient();
  if (!client) {
    return { ok: false, error: 'Sem conexão com Supabase.' };
  }
  const opts = (payloadOrName && typeof payloadOrName === 'object')
    ? payloadOrName
    : { nick: payloadOrName, login: legacyLogin, email: legacyEmail, birthDate: legacyBirth, password: legacyPass, avatar: PROFILE_AVATARS[0], termsAccepted: true };

  const cleanNick = String(opts.nick || '').trim().slice(0, 18);
  const cleanLogin = String(opts.login || '').trim().toLowerCase().replace(/[^a-z0-9._]/g, '');
  const cleanEmail = String(opts.email || '').trim().toLowerCase();
  const cleanBirth = String(opts.birthDate || '').trim();
  const cleanPass = String(opts.password || '');
  const cleanAvatar = STARTER_AVATARS.some(a => a.path === opts.avatar) ? opts.avatar : PROFILE_AVATARS[0];

  if (!cleanNick || !cleanLogin || !cleanEmail || !cleanBirth || !cleanPass) {
    return { ok: false, error: 'Preencha todos os campos.' };
  }
  if (cleanNick.length < 3 || cleanLogin.length < 3) {
    return { ok: false, error: 'Nick e login precisam ter ao menos 3 caracteres.' };
  }
  if (cleanPass.length < 6) {
    return { ok: false, error: 'A senha precisa ter ao menos 6 caracteres.' };
  }
  if (!opts.termsAccepted) {
    return { ok: false, error: 'Aceite os Termos de Uso e Privacidade.' };
  }

  const avail = await checkIdentityAvailability(cleanNick, cleanLogin);
  if (!avail.nick_available) return { ok: false, error: 'Este nick já está em uso.' };
  if (!avail.login_available) return { ok: false, error: 'Este login já está em uso.' };

  const termsIso = new Date().toISOString();
  const { data, error } = await client.auth.signUp({
    email: cleanEmail,
    password: cleanPass,
    options: {
      emailRedirectTo: getAuthRedirectUrl(),
      data: {
        username: cleanNick,
        login: cleanLogin,
        birth_date: cleanBirth,
        avatar: cleanAvatar,
        terms_accepted_at: termsIso
      }
    }
  });
  if (error) {
    return { ok: false, error: error.message || 'Erro ao criar conta.' };
  }
  if (data && data.user && data.session) {
    sbAccessToken = data.session.access_token || null;
    state.username = cleanNick;
    state.login = cleanLogin;
    state.avatar = cleanAvatar;
    state.profileCompleted = true;
    await hydrateUserFromCloud(data.user, cleanNick);
    try {
      await client.rpc('complete_duelist_profile', {
        p_nick: cleanNick,
        p_login: cleanLogin,
        p_birth_date: cleanBirth,
        p_avatar: cleanAvatar,
        p_terms_accepted: true
      });
    } catch (e) {}
    return { ok: true, needsEmailVerify: false };
  }
  window._pendingVerifyCreds = { email: cleanEmail, password: cleanPass };
  return { ok: true, needsEmailVerify: true, email: cleanEmail };
}

async function completeGoogleOnboarding({ nick, login, birthDate, avatar, termsAccepted }) {
  const client = getSupabaseClient();
  if (!client || !sbUser) return { ok: false, error: 'Sessão inválida. Entre novamente.' };

  const cleanNick = String(nick || '').trim().slice(0, 18);
  const cleanLogin = String(login || '').trim().toLowerCase().replace(/[^a-z0-9._]/g, '');
  const cleanBirth = String(birthDate || '').trim();
  const cleanAvatar = STARTER_AVATARS.some(a => a.path === avatar) ? avatar : PROFILE_AVATARS[0];

  if (!cleanNick || !cleanLogin || !cleanBirth) {
    return { ok: false, error: 'Preencha nick, login e nascimento.' };
  }
  if (cleanNick.length < 3 || cleanLogin.length < 3) {
    return { ok: false, error: 'Nick e login precisam ter ao menos 3 caracteres.' };
  }
  if (!termsAccepted) {
    return { ok: false, error: 'Aceite os Termos de Uso e Privacidade.' };
  }

  try {
    const { data, error } = await client.rpc('complete_duelist_profile', {
      p_nick: cleanNick,
      p_login: cleanLogin,
      p_birth_date: cleanBirth,
      p_avatar: cleanAvatar,
      p_terms_accepted: true
    });
    if (!error && data && data.ok && data.profile) {
      state.username = data.profile.username || cleanNick;
      state.login = data.profile.login || cleanLogin;
      state.avatar = data.profile.avatar || cleanAvatar;
      if (data.profile.friend_code) {
        state.friendCode = String(data.profile.friend_code).replace(/[^0-9]/g, '').slice(0, 8);
      }
      state.profileCompleted = true;
      saveState();
      await syncSaveToCloudNow();
      renderAllViews();
      return { ok: true };
    }
    if (!error && data && !data.ok) {
      return { ok: false, error: data.error || 'Não foi possível concluir o perfil.' };
    }
  } catch (e) {}

  // Fallback if auth_v2.sql isn't deployed yet
  const avail = await checkIdentityAvailability(cleanNick, cleanLogin);
  if (!avail.nick_available) return { ok: false, error: 'Este nick já está em uso.' };
  if (!avail.login_available) return { ok: false, error: 'Este login já está em uso.' };

  state.username = cleanNick;
  state.login = cleanLogin;
  state.avatar = cleanAvatar;
  state.profileCompleted = true;
  await syncProfileToCloud({
    login: cleanLogin,
    email: (sbUser.email || '').toLowerCase(),
    birth_date: cleanBirth,
    terms_accepted_at: new Date().toISOString(),
    profile_completed: true
  });
  saveState();
  await syncSaveToCloudNow();
  renderAllViews();
  return { ok: true };
}

async function updateDuelistNick(newNick) {
  const client = getSupabaseClient();
  const cleanNick = String(newNick || '').trim().slice(0, 18);
  if (cleanNick.length < 3) return { ok: false, error: 'O nick precisa ter ao menos 3 caracteres.' };
  if (!client || !sbUser) return { ok: false, error: 'Faça login primeiro.' };

  try {
    const { data, error } = await client.rpc('update_duelist_nick', { p_nick: cleanNick });
    if (!error && data) {
      if (!data.ok) return { ok: false, error: data.error || 'Nick indisponível.' };
      state.username = data.username || cleanNick;
      saveState();
      updateHUD();
      if (typeof renderProfileScreen === 'function') renderProfileScreen();
      return { ok: true };
    }
  } catch (e) {}

  const avail = await checkIdentityAvailability(cleanNick, null);
  if (!avail.nick_available) return { ok: false, error: 'Este nick já está em uso.' };
  state.username = cleanNick;
  saveState();
  updateHUD();
  await syncProfileToCloud();
  if (typeof renderProfileScreen === 'function') renderProfileScreen();
  return { ok: true };
}

async function supabaseSignOut(skipCloudFlush = false) {
  const client = getSupabaseClient();
  clearTimeout(sbCloudTimer);
  if (sbUser && !skipCloudFlush) {
    try { await syncSaveToCloudNow(); } catch (e) {}
  }
  if (client) {
    try { await client.auth.signOut(); } catch (e) {}
  }
  sbUser = null;
  sbAccessToken = null;
  clearTimeout(sbRetryTimer);
  state = createDefaultState();
  state.loggedIn = false;
  state.username = 'Visitante';
  updateSyncStatusUI('Desconectado');
  try { localStorage.removeItem(SAVE_KEY); } catch (e) {}
  try { localStorage.removeItem(SAVE_BACKUP_KEY); } catch (e) {}
  saveState(true);
  if (typeof renderAllViews === 'function') renderAllViews();
  else updateHUD();
  if (typeof switchMainScreen === 'function') switchMainScreen('hub');
  const authModal = document.getElementById('modal-auth');
  if (authModal) authModal.classList.remove('open');
  renderAuthModal();
  if (typeof syncDebugMenuVisibility === 'function') syncDebugMenuVisibility();
  if (typeof openAuthGate === 'function') openAuthGate('login');
}

async function initSupabaseAuth() {
  const client = getSupabaseClient();
  const isOAuthOrVerifyReturn = /(?:\?|#|&)(?:code=|access_token=|type=signup|type=recovery)/.test(window.location.href);
  if (isOAuthOrVerifyReturn && typeof window.skipIntroSequenceOnce === 'function') {
    window.skipIntroSequenceOnce();
  }

  if (!client) {
    if (sbAuthReadyResolve) sbAuthReadyResolve(false);
    return;
  }
  if (!sbAuthListenerBound && client.auth && typeof client.auth.onAuthStateChange === 'function') {
    sbAuthListenerBound = true;
    client.auth.onAuthStateChange((event, session) => {
      sbAccessToken = (session && session.access_token) ? session.access_token : null;
      if (event === 'TOKEN_REFRESHED' && session && session.user && hasPendingCloudSync()) {
        syncSaveToCloudNow();
      }
      if (event === 'SIGNED_IN' && session && session.user && !sbUser) {
        hydrateUserFromCloud(session.user);
      }
    });
  }
  try {
    const { data } = await client.auth.getSession();
    if (data && data.session && data.session.user) {
      sbAccessToken = data.session.access_token || null;
      await hydrateUserFromCloud(data.session.user);
      if (isOAuthOrVerifyReturn) {
        if (window.history && window.history.replaceState) {
          window.history.replaceState({}, document.title, getAuthRedirectUrl());
        }
        if (state.profileCompleted === false && typeof openAuthGate === 'function') {
          openAuthGate('google-onboard');
        } else if (typeof enterCityAfterAuth === 'function') {
          enterCityAfterAuth();
        }
      }
      if (sbAuthReadyResolve) sbAuthReadyResolve(true);
      return;
    }
  } catch (e) {}
  if (sbAuthReadyResolve) sbAuthReadyResolve(false);
}


/* ==================== SERVER DATE & PROMO CODES (SHA-256 ANTI-EXPLOIT RPC) ==================== */
async function syncServerDateFromSupabase() {
  try {
    const sb = getSupabaseClient();
    if (!sb) return;
    const { data, error } = await sb.rpc('get_server_date');
    if (!error && data && data.today) {
      window._serverTodayStr = String(data.today);
      if (data.season) window._serverSeasonKey = String(data.season);
      if (typeof updateQuizBadges === 'function') updateQuizBadges();
    }
  } catch (e) {}
}

function sha256PureJsHex(input) {
  const utf8 = unescape(encodeURIComponent(String(input || '')));
  const bytes = [];
  for (let i = 0; i < utf8.length; i++) bytes.push(utf8.charCodeAt(i));

  const K = [
    0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
    0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
    0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
    0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
    0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
    0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
    0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
    0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2
  ];
  let H0 = 0x6a09e667, H1 = 0xbb67ae85, H2 = 0x3c6ef372, H3 = 0xa54ff53a;
  let H4 = 0x510e527f, H5 = 0x9b05688c, H6 = 0x1f83d9ab, H7 = 0x5be0cd19;

  const bitLen = bytes.length * 8;
  bytes.push(0x80);
  while ((bytes.length % 64) !== 56) bytes.push(0);
  const hiLen = Math.floor(bitLen / 0x100000000);
  const loLen = bitLen >>> 0;
  bytes.push((hiLen >>> 24) & 0xff, (hiLen >>> 16) & 0xff, (hiLen >>> 8) & 0xff, hiLen & 0xff);
  bytes.push((loLen >>> 24) & 0xff, (loLen >>> 16) & 0xff, (loLen >>> 8) & 0xff, loLen & 0xff);

  const rotr = (x, n) => (x >>> n) | (x << (32 - n));
  const w = new Array(64);
  for (let i = 0; i < bytes.length; i += 64) {
    for (let t = 0; t < 16; t++) {
      w[t] = ((bytes[i + t * 4] << 24) | (bytes[i + t * 4 + 1] << 16) | (bytes[i + t * 4 + 2] << 8) | bytes[i + t * 4 + 3]) >>> 0;
    }
    for (let t = 16; t < 64; t++) {
      const s0 = (rotr(w[t - 15], 7) ^ rotr(w[t - 15], 18) ^ (w[t - 15] >>> 3)) >>> 0;
      const s1 = (rotr(w[t - 2], 17) ^ rotr(w[t - 2], 19) ^ (w[t - 2] >>> 10)) >>> 0;
      w[t] = (w[t - 16] + s0 + w[t - 7] + s1) >>> 0;
    }
    let a = H0, b = H1, c = H2, d = H3, e = H4, f = H5, g = H6, h = H7;
    for (let t = 0; t < 64; t++) {
      const S1 = (rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25)) >>> 0;
      const ch = ((e & f) ^ ((~e) & g)) >>> 0;
      const temp1 = (h + S1 + ch + K[t] + w[t]) >>> 0;
      const S0 = (rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22)) >>> 0;
      const maj = ((a & b) ^ (a & c) ^ (b & c)) >>> 0;
      const temp2 = (S0 + maj) >>> 0;
      h = g; g = f; f = e; e = (d + temp1) >>> 0;
      d = c; c = b; b = a; a = (temp1 + temp2) >>> 0;
    }
    H0 = (H0 + a) >>> 0; H1 = (H1 + b) >>> 0; H2 = (H2 + c) >>> 0; H3 = (H3 + d) >>> 0;
    H4 = (H4 + e) >>> 0; H5 = (H5 + f) >>> 0; H6 = (H6 + g) >>> 0; H7 = (H7 + h) >>> 0;
  }
  return [H0, H1, H2, H3, H4, H5, H6, H7].map(v => v.toString(16).padStart(8, '0')).join('');
}

async function sha256Hex(input) {
  if (typeof crypto !== 'undefined' && crypto.subtle && typeof crypto.subtle.digest === 'function') {
    const bytes = new TextEncoder().encode(String(input || ''));
    const hashBuf = await crypto.subtle.digest('SHA-256', bytes);
    return Array.from(new Uint8Array(hashBuf)).map(b => b.toString(16).padStart(2, '0')).join('');
  }
  return sha256PureJsHex(input);
}

async function redeemPromoCodeViaSupabase(rawCode) {
  const code = String(rawCode || '').trim().toUpperCase();
  if (!code) return { ok: false, error: 'Digite um código promocional.' };

  const sb = getSupabaseClient();
  if (!sb) {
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
    if (error.code === 'PGRST202' || error.code === '42883' || /redeem_promo_code_hash/i.test(error.message || '')) {
      return { ok: false, error: 'Sistema de códigos ainda não instalado no Supabase (execute supabase/promo_codes.sql no SQL Editor).' };
    }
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
  const sb = getSupabaseClient();
  if (!sb) return { ok: false, error: 'Servidor indisponível.', results: [] };
  const { data: sData } = await sb.auth.getSession();
  if (!sData || !sData.session) return { ok: false, error: 'Faça login para buscar e adicionar amigos.', results: [] };

  const { data, error } = await sb.rpc('search_duelist_by_login', { p_query: q });
  if (error) return { ok: false, error: error.message || 'Erro ao buscar duelistas.', results: [] };
  return { ok: true, results: Array.isArray(data) ? data : [] };
}

async function fetchFriendsBundle() {
  const sb = getSupabaseClient();
  if (!sb) return { ok: false, error: 'Servidor indisponível.' };
  const { data: sData } = await sb.auth.getSession();
  if (!sData || !sData.session) return { ok: false, error: 'Faça login para usar a Lista de Amigos.' };

  const { data, error } = await sb.rpc('get_my_friends_bundle');
  if (error) return { ok: false, error: error.message || 'Erro ao carregar amigos.' };
  return data || { ok: true, friends: [], incoming: [], outgoing: [] };
}

async function sendFriendRequestByUserId(targetUserId) {
  const sb = getSupabaseClient();
  if (!sb) return { ok: false, error: 'Servidor indisponível.' };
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
  const sb = getSupabaseClient();
  if (!sb) return { ok: false, error: 'Servidor indisponível.' };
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
  const sb = getSupabaseClient();
  if (!sb) return { ok: false, error: 'Servidor indisponível.' };
  const { error } = await sb.from('friendships').delete().eq('id', friendshipId);
  if (error) return { ok: false, error: error.message || 'Erro ao remover amigo.' };
  return { ok: true };
}
