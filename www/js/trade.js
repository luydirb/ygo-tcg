'use strict';

/* ==================== MULTIPLAYER CARD TRADE (SUPABASE REALTIME) ==================== */
const TRADE_TIERS = [
  { key: 'Comum',        label: 'Comum',        variant: 'normal', dustCost: 50  },
  { key: 'Rara',         label: 'Rara',         variant: 'normal', dustCost: 75  },
  { key: 'Super Rara',   label: 'Super Rara',   variant: 'normal', dustCost: 100 },
  { key: 'Ultra Rara',   label: 'Ultra Rara',   variant: 'normal', dustCost: 150 },
  { key: 'Secreta Rara', label: 'Secreta Rara', variant: 'normal', dustCost: 200 },
  { key: 'Holo',         label: '✧ Holo',       variant: 'holo',   dustCost: 250 },
  { key: 'Foil',         label: '✦ Foil',       variant: 'foil',   dustCost: 300 }
];

let trade = {
  channel: null,
  roomCode: '',
  role: null, // 'host' | 'guest'
  connected: false,
  peerName: 'Amigo',
  peerAvatar: 'assets/bosses/boss_1.png',
  myTier: 'Comum',
  myOffer: [],   // [{ id, variant, tierKey, name }]
  peerOffer: [], // [{ id, variant, tierKey, name }]
  myReady: false,
  peerReady: false,
  executed: false
};

function getTradeTierIndex(tierKey) {
  return TRADE_TIERS.findIndex(t => t.key === tierKey);
}

function getTradeTierMeta(tierKey) {
  return TRADE_TIERS.find(t => t.key === tierKey) || TRADE_TIERS[0];
}

function getOwnedCountForTrade(cardId, variant) {
  if (variant === 'holo') return Number(state.holos[cardId]) || 0;
  if (variant === 'foil') return Number(state.foils[cardId]) || 0;
  if (typeof getOwnedCountForVariant === 'function') return getOwnedCountForVariant(cardId, 'normal');
  const total = Number(state.owned[cardId]) || 0;
  const specials = (Number(state.golds && state.golds[cardId]) || 0) + (Number(state.foils && state.foils[cardId]) || 0) + (Number(state.holos && state.holos[cardId]) || 0);
  return Math.max(0, total - specials);
}

function evaluateTradeOffer(offerA, offerB) {
  if (!offerA.length && !offerB.length) {
    return { valid: false, reason: 'Aguardando o outro jogador...' };
  }
  if (!offerB.length) {
    return { valid: false, reason: 'Aguardando o outro jogador...' };
  }
  if (!offerA.length) {
    return { valid: false, reason: 'Selecione ao menos 1 carta.' };
  }
  if (offerA.length > 5 || offerB.length > 5) {
    return { valid: false, reason: 'Máximo de 5 cartas por oferta.' };
  }
  const hasGold = [...offerA, ...offerB].some(x => x.variant === 'gold' || x.tierKey === 'Gold');
  if (hasGold) {
    return { valid: false, reason: 'Cartas Gold 24K estão bloqueadas para troca.' };
  }
  return {
    valid: true,
    label: `Troca Livre (${offerA.length}x ⇄ ${offerB.length}x)`
  };
}

function getOfferDustCost(offerArr) {
  if (!Array.isArray(offerArr) || !offerArr.length) return 0;
  return offerArr.reduce((sum, item) => sum + (getTradeTierMeta(item.tierKey).dustCost || 0), 0);
}

function getMyTradeDustCost() {
  // Cada duelista paga a taxa de Pó pelas cartas que VAI RECEBER (oferta do amigo)
  return getOfferDustCost(trade.peerOffer);
}

function getPeerTradeDustCost() {
  // O amigo paga a taxa de Pó pelas cartas que ELE vai receber (sua oferta)
  return getOfferDustCost(trade.myOffer);
}

function canCommitMyTradeOffer() {
  const check = evaluateTradeOffer(trade.myOffer, trade.peerOffer);
  if (!check.valid) return { ok: false, reason: check.reason };
  const dustCost = getMyTradeDustCost();
  const curDust = Math.max(0, Number(state.fusionDust) || 0);
  if (curDust < dustCost) {
    return { ok: false, reason: `Você precisa de ${dustCost} Fragmentos do Milênio para receber estas cartas.` };
  }
  const reqMap = {};
  trade.myOffer.forEach(item => {
    const k = `${item.variant}_${item.id}`;
    reqMap[k] = (reqMap[k] || 0) + 1;
  });
  for (const [k, qty] of Object.entries(reqMap)) {
    const [variant, idStr] = k.split('_');
    if (getOwnedCountForTrade(Number(idStr), variant) < qty) {
      return { ok: false, reason: 'Você não possui mais cópias suficientes para concluir a troca.' };
    }
  }
  return { ok: true, dustCost };
}

function setTradeStatus(msg, color = 'var(--text-muted)') {
  const el = document.getElementById('trade-status-text');
  if (!el) return;
  el.textContent = msg;
  el.style.color = color;
}

function sendTradeMsg(payload) {
  if (!trade.channel) return;
  trade.channel.send({ type: 'broadcast', event: 'trade_msg', payload });
}

function leaveTradeRoom(silent = false) {
  if (trade.channel) {
    try {
      sendTradeMsg({ kind: 'LEAVE' });
      const client = getSupabaseClient();
      if (client) client.removeChannel(trade.channel);
    } catch (e) {}
  }
  trade = {
    channel: null,
    roomCode: '',
    role: null,
    connected: false,
    peerName: 'Amigo',
    peerAvatar: 'assets/bosses/boss_1.png',
    myTier: 'Comum',
    myOffer: [],
    peerOffer: [],
    myReady: false,
    peerReady: false,
    executed: false
  };
  if (!silent) {
    renderTradePanel();
    setTradeStatus('Crie uma sala de troca e mande o código pro seu amigo, ou entre em uma sala.', 'var(--text-muted)');
  }
}

function syncMyOfferToPeer() {
  trade.myReady = false;
  trade.peerReady = false;
  sendTradeMsg({
    kind: 'OFFER_UPDATE',
    offer: trade.myOffer
  });
  renderTradePanel();
}

function executeLocalTradeSwap() {
  if (trade.executed) return;
  const check = canCommitMyTradeOffer();
  if (!check.ok) {
    showFmDialog('⚠️ TROCA CANCELADA', check.reason, { titleColor: '#f87171' });
    trade.myReady = false;
    sendTradeMsg({ kind: 'READY', ready: false });
    renderTradePanel();
    return;
  }

  const dustCost = check.dustCost;
  const curDust = Math.max(0, Number(state.fusionDust) || 0);

  trade.executed = true;
  if (dustCost > 0) {
    state.fusionDust = curDust - dustCost;
  }

  // Remove sent cards (state.owned é o total geral normal+holo+foil+gold, sempre decrementa junto!)
  trade.myOffer.forEach(item => {
    const cid = Number(item.id);
    if (item.variant === 'holo') {
      state.holos[cid] = Math.max(0, (state.holos[cid] || 0) - 1);
      state.owned[cid] = Math.max(0, (state.owned[cid] || 0) - 1);
    } else if (item.variant === 'foil') {
      state.foils[cid] = Math.max(0, (state.foils[cid] || 0) - 1);
      state.owned[cid] = Math.max(0, (state.owned[cid] || 0) - 1);
    } else {
      state.owned[cid] = Math.max(0, (state.owned[cid] || 0) - 1);
    }
  });

  // Add received cards (valida ID contra cardPool e soma +1 em state.owned sem apagar cópia Normal prévia!)
  const receivedNames = [];
  trade.peerOffer.forEach(item => {
    const cid = Number(item.id);
    const card = cardPool.find(c => c.id === cid);
    if (!card || item.variant === 'gold') return;
    if (item.variant === 'holo') {
      state.holos[cid] = (state.holos[cid] || 0) + 1;
      state.owned[cid] = (state.owned[cid] || 0) + 1;
    } else if (item.variant === 'foil') {
      state.foils[cid] = (state.foils[cid] || 0) + 1;
      state.owned[cid] = (state.owned[cid] || 0) + 1;
    } else {
      state.owned[cid] = (state.owned[cid] || 0) + 1;
    }
    recordCardAcquisition(card);
    receivedNames.push(card.name);
  });

  if (typeof sanitizeCustomDeck === 'function') sanitizeCustomDeck();
  saveState();
  updateHUD();

  // Reset offers for another trade in the same room!
  trade.myOffer = [];
  trade.peerOffer = [];
  trade.myReady = false;
  trade.peerReady = false;
  trade.executed = false;
  renderTradePanel();

  const dustNote = dustCost > 0 ? `\nCusto pago: ✨ ${dustCost} Fragmentos do Milênio.` : '';
  showFmDialog(
    '🤝 TROCA CONCLUÍDA!',
    `Você recebeu de ${trade.peerName}:\n• ${receivedNames.join('\n• ')}${dustNote}`,
    { titleColor: '#4ade80' }
  );
}

function handleTradeMessage(payload) {
  if (!payload) return;
  if (payload.kind === 'HELLO') {
    trade.connected = true;
    trade.peerName = payload.name || 'Amigo';
    trade.peerAvatar = payload.avatar || 'assets/bosses/boss_1.png';
    if (trade.role === 'host') {
      sendTradeMsg({
        kind: 'WELCOME',
        name: state.username || 'Duelista',
        avatar: state.avatar || 'assets/bosses/boss_4.png'
      });
    }
    setTradeStatus(`Conectado com ${trade.peerName}! Monte sua oferta abaixo.`, '#4ade80');
    renderTradePanel();
  } else if (payload.kind === 'WELCOME') {
    trade.connected = true;
    trade.peerName = payload.name || 'Anfitrião';
    trade.peerAvatar = payload.avatar || 'assets/bosses/boss_4.png';
    setTradeStatus(`Conectado com ${trade.peerName}! Monte sua oferta abaixo.`, '#4ade80');
    renderTradePanel();
  } else if (payload.kind === 'OFFER_UPDATE') {
    trade.peerOffer = Array.isArray(payload.offer) ? payload.offer : [];
    trade.myReady = false;
    trade.peerReady = false;
    renderTradePanel();
  } else if (payload.kind === 'READY') {
    trade.peerReady = Boolean(payload.ready);
    renderTradePanel();
    if (trade.myReady && trade.peerReady) {
      executeLocalTradeSwap();
    }
  } else if (payload.kind === 'LEAVE') {
    showFmDialog('TROCA ENCERRADA', `${trade.peerName} saiu da sala de troca.`, { titleColor: '#fde047' });
    leaveTradeRoom(false);
  }
}

function tradeCreateRoom() {
  const client = getSupabaseClient();
  if (!client) {
    setTradeStatus('Sem conexão com o servidor Supabase.', '#f87171');
    return;
  }
  leaveTradeRoom(true);
  const code = `TRC-${Math.floor(1000 + Math.random() * 9000)}`;
  trade.role = 'host';
  trade.roomCode = code;
  const ch = client.channel(`ygo-trade-${code}`, { config: { broadcast: { self: false } } });
  ch.on('broadcast', { event: 'trade_msg' }, ({ payload }) => handleTradeMessage(payload));
  ch.subscribe((status) => {
    if (status === 'SUBSCRIBED') {
      setTradeStatus(`Sala ${code} aberta! Envie o código pro seu amigo.`, '#4ade80');
      renderTradePanel();
    }
  });
  trade.channel = ch;
  renderTradePanel();
}

function tradeJoinRoom(rawCode) {
  const client = getSupabaseClient();
  if (!client) {
    setTradeStatus('Sem conexão com o servidor Supabase.', '#f87171');
    return;
  }
  const clean = String(rawCode || '').trim().toUpperCase();
  const code = clean.startsWith('TRC-') ? clean : (clean.length === 4 ? `TRC-${clean}` : clean);
  if (!code || code.length < 4) {
    setTradeStatus('Digite um código válido (ex: TRC-4821).', '#f87171');
    return;
  }
  leaveTradeRoom(true);
  trade.role = 'guest';
  trade.roomCode = code;
  setTradeStatus(`Conectando na sala ${code}...`, '#fde047');

  const ch = client.channel(`ygo-trade-${code}`, { config: { broadcast: { self: false } } });
  ch.on('broadcast', { event: 'trade_msg' }, ({ payload }) => handleTradeMessage(payload));
  ch.subscribe((status) => {
    if (status === 'SUBSCRIBED') {
      sendTradeMsg({
        kind: 'HELLO',
        name: state.username || 'Duelista',
        avatar: state.avatar || 'assets/bosses/boss_1.png'
      });
      setTradeStatus(`Conectado em ${code}! Aguardando anfitrião...`, '#7dd3fc');
    }
  });
  trade.channel = ch;
  renderTradePanel();
}

function renderTradePanel() {
  const lobbyBox = document.getElementById('trade-lobby-box');
  const waitBox = document.getElementById('trade-wait-box');
  const roomBox = document.getElementById('trade-active-room');
  if (!lobbyBox || !waitBox || !roomBox) return;

  if (!trade.channel) {
    lobbyBox.style.display = 'flex';
    waitBox.style.display = 'none';
    roomBox.style.display = 'none';
    return;
  }

  if (!trade.connected) {
    lobbyBox.style.display = 'none';
    waitBox.style.display = 'flex';
    roomBox.style.display = 'none';
    const codeEl = document.getElementById('trade-room-code-display');
    if (codeEl) codeEl.textContent = trade.roomCode;
    return;
  }

  lobbyBox.style.display = 'none';
  waitBox.style.display = 'none';
  roomBox.style.display = 'flex';

  const peerNameEl = document.getElementById('trade-peer-name');
  if (peerNameEl) peerNameEl.textContent = trade.peerName;
  const dustEl = document.getElementById('trade-dust-balance');
  if (dustEl) dustEl.textContent = (Number(state.fusionDust) || 0).toLocaleString('pt-BR');

  // Render my offer & peer offer slots
  const renderOfferChips = (arr, removable) => {
    if (!arr.length) return `<span style="font-size:10px; color:var(--text-muted);">Nenhuma carta selecionada</span>`;
    return arr.map((it, idx) => `
      <div ${removable ? `data-trade-rem="${idx}"` : ''} style="flex:0 0 46px; position:relative; border:1.5px solid ${it.variant === 'foil' ? '#7dd3fc' : it.variant === 'holo' ? '#f0abfc' : 'var(--gold-bright)'}; background:#090d1a; cursor:${removable ? 'pointer' : 'default'};">
        <img src="${getCardArtUrl(it.id)}" alt="" style="width:44px; height:44px; object-fit:cover; display:block;" />
        <div style="font-size:7px; font-weight:900; text-align:center; background:#120d08; color:#fde047; line-height:11px; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">${removable ? '✕ REM' : it.tierKey.slice(0, 6)}</div>
      </div>
    `).join('');
  };

  document.getElementById('trade-my-offer-row').innerHTML = renderOfferChips(trade.myOffer, true);
  document.getElementById('trade-peer-offer-row').innerHTML = renderOfferChips(trade.peerOffer, false);

  const check = evaluateTradeOffer(trade.myOffer, trade.peerOffer);
  const dustCost = getMyTradeDustCost();
  const peerDustCost = getPeerTradeDustCost();
  const hasDust = (Number(state.fusionDust) || 0) >= dustCost;

  const ruleEl = document.getElementById('trade-rule-banner');
  if (ruleEl) {
    if (check.valid) {
      ruleEl.textContent = `✓ ${check.label} • Você paga: ✨ ${dustCost} Frag. | Amigo paga: ✨ ${peerDustCost} Frag.`;
      ruleEl.style.color = hasDust ? '#4ade80' : '#f87171';
    } else {
      ruleEl.textContent = check.reason;
      ruleEl.style.color = '#fde047';
    }
  }

  const confirmBtn = document.getElementById('btn-trade-confirm');
  if (confirmBtn) {
    confirmBtn.disabled = !check.valid || !hasDust;
    if (!hasDust && check.valid) {
      confirmBtn.textContent = `✨ FALTAM ${dustCost - (Number(state.fusionDust) || 0)} FRAG.`;
      confirmBtn.className = 'fm-btn';
    } else if (trade.myReady) {
      confirmBtn.textContent = trade.peerReady ? 'CONCLUINDO...' : '✓ AGUARDANDO AMIGO...';
      confirmBtn.className = 'fm-btn';
    } else {
      confirmBtn.textContent = trade.peerReady ? '🤝 ACEITAR TROCA!' : 'CONFIRMAR TROCA';
      confirmBtn.className = 'fm-btn-gold';
    }
  }

  // Sync category dropdown UI with trade.myTier
  const tierSel = document.getElementById('trade-tier-select');
  if (tierSel && tierSel.value !== trade.myTier) {
    tierSel.value = trade.myTier;
  }

  // Render owned cards for selected trade tier
  const tierMeta = getTradeTierMeta(trade.myTier);
  const poolEl = document.getElementById('trade-cards-pool');
  const seen = new Set();
  const eligible = cardPool.filter(c => {
    if (!c || seen.has(c.id)) return false;
    const cnt = getOwnedCountForTrade(c.id, tierMeta.variant);
    if (cnt <= 0) return false;
    if (tierMeta.variant === 'normal' && c.rarity !== tierMeta.key) return false;
    seen.add(c.id);
    return true;
  });

  if (!eligible.length) {
    poolEl.innerHTML = `<div class="fm-window" style="grid-column:1 / -1; padding:12px; text-align:center; font-size:11px; color:var(--text-muted);">Você não tem cartas na categoria <strong>${escapeHtml(tierMeta.label)}</strong>.</div>`;
    return;
  }

  const inOfferByKey = {};
  trade.myOffer.forEach(it => {
    const k = `${it.variant}_${it.id}`;
    inOfferByKey[k] = (inOfferByKey[k] || 0) + 1;
  });

  poolEl.innerHTML = eligible.map(c => {
    const ownedCnt = getOwnedCountForTrade(c.id, tierMeta.variant);
    const used = inOfferByKey[`${tierMeta.variant}_${c.id}`] || 0;
    const canAdd = used < ownedCnt && trade.myOffer.length < 5;
    return `
      <button type="button" class="fm-window trade-add-card-btn" data-tid="${c.id}" style="min-width:0; width:100%; overflow:hidden; padding:4px; display:flex; flex-direction:column; align-items:center; gap:3px; cursor:${canAdd ? 'pointer' : 'not-allowed'}; opacity:${canAdd ? '1' : '0.45'};">
        <div style="position:relative; width:100%; aspect-ratio:1/1; overflow:hidden; border:1px solid var(--gold-mid);">
          <img src="${getCardArtUrl(c.id)}" alt="" loading="lazy" style="width:100%; height:100%; object-fit:cover; display:block;" />
          <span class="tabular" style="position:absolute; top:2px; right:2px; background:rgba(10,7,4,0.9); border:1px solid var(--gold-mid); color:#fde047; font-size:8.5px; font-weight:800; padding:0 3px;">${used}/${ownedCnt}</span>
        </div>
        <div style="width:100%; font-size:8.5px; font-weight:700; color:#fff; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">${escapeHtml(c.name)}</div>
      </button>
    `;
  }).join('');
}
