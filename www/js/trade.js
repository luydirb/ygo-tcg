'use strict';

/* ==================== MULTIPLAYER CARD TRADE (SUPABASE REALTIME) ==================== */
const TRADE_TIERS = [
  { key: 'Comum',        label: 'Comum',        variant: 'normal', dustCost: 0 },
  { key: 'Rara',         label: 'Rara',         variant: 'normal', dustCost: 0 },
  { key: 'Super Rara',   label: 'Super Rara',   variant: 'normal', dustCost: 0 },
  { key: 'Ultra Rara',   label: 'Ultra Rara',   variant: 'normal', dustCost: 0 },
  { key: 'Secreta Rara', label: 'Secreta Rara', variant: 'normal', dustCost: 0 },
  { key: 'Holo',         label: '✧ Holo',       variant: 'holo',   dustCost: 300 },
  { key: 'Foil',         label: '✦ Foil',       variant: 'foil',   dustCost: 600 }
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
  return Number(state.owned[cardId]) || 0;
}

function evaluateTradeOffer(offerA, offerB) {
  if (!offerA.length || !offerB.length) {
    return { valid: false, reason: 'Os dois duelistas precisam oferecer cartas.' };
  }
  const tierA = offerA[0].tierKey;
  const tierB = offerB[0].tierKey;
  if (offerA.some(x => x.tierKey !== tierA) || offerB.some(x => x.tierKey !== tierB)) {
    return { valid: false, reason: 'Cada lado deve oferecer cartas da mesma categoria.' };
  }
  const idxA = getTradeTierIndex(tierA);
  const idxB = getTradeTierIndex(tierB);
  const cntA = offerA.length;
  const cntB = offerB.length;

  // 1:1 same tier
  if (idxA === idxB && cntA === 1 && cntB === 1) {
    return { valid: true, label: `Troca 1:1 (${tierA})` };
  }
  // 5:1 one tier up (A gives 5, B gives 1)
  if (idxA === idxB - 1 && cntA === 5 && cntB === 1) {
    return { valid: true, label: `5x ${tierA} ➔ 1x ${tierB}` };
  }
  // 1:5 one tier up (A gives 1, B gives 5)
  if (idxB === idxA - 1 && cntB === 5 && cntA === 1) {
    return { valid: true, label: `1x ${tierA} ➔ 5x ${tierB}` };
  }

  return {
    valid: false,
    reason: 'Regra: 1:1 mesma categoria ou 5:1 para o nível acima (Comum→Rara→Super→Ultra→Secreta→Holo→Foil).'
  };
}

function getMyTradeDustCost() {
  if (!trade.peerOffer.length) return 0;
  // Cobra Pó somente quando VOCÊ recebe cartas Especiais (Holo = 300, Foil = 600)
  return trade.peerOffer.reduce((sum, item) => sum + (getTradeTierMeta(item.tierKey).dustCost || 0), 0);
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
  const check = evaluateTradeOffer(trade.myOffer, trade.peerOffer);
  if (!check.valid) return;

  const dustCost = getMyTradeDustCost();
  const curDust = Math.max(0, Number(state.fusionDust) || 0);
  if (curDust < dustCost) {
    showFmDialog('✨ PÓ INSUFICIENTE', `Você precisa de ${dustCost} Pó de Fusão para receber esta carta Especial.`, { titleColor: '#f87171' });
    trade.myReady = false;
    sendTradeMsg({ kind: 'READY', ready: false });
    renderTradePanel();
    return;
  }

  // Verify local ownership before committing
  const reqMap = {};
  trade.myOffer.forEach(item => {
    const k = `${item.variant}_${item.id}`;
    reqMap[k] = (reqMap[k] || 0) + 1;
  });
  for (const [k, qty] of Object.entries(reqMap)) {
    const [variant, idStr] = k.split('_');
    if (getOwnedCountForTrade(Number(idStr), variant) < qty) {
      showFmDialog('ERRO NA TROCA', 'Você não possui mais cópias suficientes para concluir a troca.', { titleColor: '#f87171' });
      return;
    }
  }

  trade.executed = true;
  if (dustCost > 0) {
    state.fusionDust = curDust - dustCost;
  }

  // Remove sent cards
  trade.myOffer.forEach(item => {
    if (item.variant === 'holo') state.holos[item.id] = Math.max(0, (state.holos[item.id] || 0) - 1);
    else if (item.variant === 'foil') state.foils[item.id] = Math.max(0, (state.foils[item.id] || 0) - 1);
    else state.owned[item.id] = Math.max(0, (state.owned[item.id] || 0) - 1);
  });

  // Add received cards
  const receivedNames = [];
  trade.peerOffer.forEach(item => {
    const card = cardPool.find(c => c.id === item.id);
    if (item.variant === 'holo') {
      state.holos[item.id] = (state.holos[item.id] || 0) + 1;
      state.owned[item.id] = Math.max(1, state.owned[item.id] || 0);
    } else if (item.variant === 'foil') {
      state.foils[item.id] = (state.foils[item.id] || 0) + 1;
      state.owned[item.id] = Math.max(1, state.owned[item.id] || 0);
    } else {
      state.owned[item.id] = (state.owned[item.id] || 0) + 1;
    }
    if (card) recordCardAcquisition(card);
    receivedNames.push(item.name || (card ? card.name : `#${item.id}`));
  });

  saveState();
  updateHUD();

  // Reset offers for another trade in the same room!
  trade.myOffer = [];
  trade.peerOffer = [];
  trade.myReady = false;
  trade.peerReady = false;
  trade.executed = false;
  renderTradePanel();

  const dustNote = dustCost > 0 ? `\nCusto pago: ✨ ${dustCost} Pó de Fusão.` : '';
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
  const hasDust = (Number(state.fusionDust) || 0) >= dustCost;

  const ruleEl = document.getElementById('trade-rule-banner');
  if (ruleEl) {
    if (check.valid) {
      const dustTxt = dustCost > 0 ? ` • Custo: ✨ ${dustCost} Pó` : ' • Grátis (0 Pó)';
      ruleEl.textContent = `✓ ${check.label}${dustTxt}`;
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
      confirmBtn.textContent = `✨ FALTAM ${dustCost - (Number(state.fusionDust) || 0)} PÓ`;
      confirmBtn.className = 'fm-btn';
    } else if (trade.myReady) {
      confirmBtn.textContent = trade.peerReady ? 'CONCLUINDO...' : '✓ AGUARDANDO AMIGO...';
      confirmBtn.className = 'fm-btn';
    } else {
      confirmBtn.textContent = trade.peerReady ? '🤝 ACEITAR TROCA!' : 'CONFIRMAR TROCA';
      confirmBtn.className = 'fm-btn-gold';
    }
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
