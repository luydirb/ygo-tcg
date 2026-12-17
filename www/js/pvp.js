'use strict';

/* ==================== PVP 1v1 REALTIME (SUPABASE BROADCAST) ==================== */
let pvp = {
  active: false,
  role: null, // 'host' | 'guest'
  roomCode: '',
  channel: null,
  oppName: 'Rival',
  oppAvatar: 'assets/bosses/boss_4.png',
  connected: false
};

function setPvpStatus(msg, color = '#fde047') {
  const el = document.getElementById('pvp-lobby-status');
  if (!el) return;
  el.textContent = msg;
  el.style.color = color;
}

function updatePvpLobbyUI() {
  const idleBox = document.getElementById('pvp-idle-box');
  const waitBox = document.getElementById('pvp-waiting-box');
  const codeDisplay = document.getElementById('pvp-room-code-display');
  if (!idleBox || !waitBox) return;

  if (pvp.channel && !pvp.connected) {
    idleBox.style.display = 'none';
    waitBox.style.display = 'flex';
    if (codeDisplay) codeDisplay.textContent = pvp.roomCode;
  } else {
    idleBox.style.display = 'flex';
    waitBox.style.display = 'none';
  }
}

function leavePvpRoom(silent = false) {
  if (pvp.channel) {
    try {
      if (pvp.connected) {
        pvp.channel.send({ type: 'broadcast', event: 'pvp_msg', payload: { kind: 'LEAVE' } });
      }
      const client = getSupabaseClient();
      if (client) client.removeChannel(pvp.channel);
    } catch (e) {}
  }
  pvp = {
    active: false,
    role: null,
    roomCode: '',
    channel: null,
    oppName: 'Rival',
    oppAvatar: 'assets/bosses/boss_4.png',
    connected: false
  };
  if (!silent) {
    setPvpStatus('Crie uma sala e mande o código pro seu amigo, ou entre em uma sala.', 'var(--text-muted)');
    updatePvpLobbyUI();
  }
}

function generateRoomCode() {
  const num = Math.floor(1000 + Math.random() * 9000);
  return `YGO-${num}`;
}

function sendPvpMsg(payload) {
  if (!pvp.channel) return;
  pvp.channel.send({
    type: 'broadcast',
    event: 'pvp_msg',
    payload
  });
}

function buildGuestSnapshot(hostDuel, logMsg, fxEvent = null) {
  // Mirror host duel state for guest (plr <-> opp), hiding host's hand and host's face-down ST cards
  return {
    turn: hostDuel.turn,
    isYourTurn: !hostDuel.isPlayerTurn,
    yourLP: hostDuel.oppLP,
    foeLP: hostDuel.plrLP,
    yourStars: hostDuel.oppStars,
    yourMaxStars: hostDuel.oppMaxStars,
    foeStars: hostDuel.plrStars,
    foeMaxStars: hostDuel.plrMaxStars,
    yourHand: hostDuel.oppHand,
    foeHandCount: hostDuel.plrHand.length,
    yourMon: hostDuel.oppMon,
    foeMon: hostDuel.plrMon,
    yourST: hostDuel.oppST,
    foeST: hostDuel.plrST.map(s => (s ? { card: { id: 0, name: 'SET', type: 'Trap Card' }, setTurn: s.setTurn } : null)),
    yourGY: hostDuel.oppGY,
    foeGY: hostDuel.plrGY,
    yourDeckCount: hostDuel.oppDeck.length,
    foeDeckCount: hostDuel.plrDeck.length,
    endReason: hostDuel.endReason || '',
    log: logMsg || '',
    fx: fxEvent
  };
}

function broadcastPvpState(fxEvent = null) {
  if (!duel || duel.mode !== 'pvp' || pvp.role !== 'host') return;
  const logEl = document.getElementById('duel-log-line');
  const logMsg = logEl ? logEl.textContent : '';
  sendPvpMsg({
    kind: 'STATE_SYNC',
    hostName: state.username || 'Anfitrião',
    hostAvatar: state.avatar || 'assets/bosses/boss_4.png',
    snapshot: buildGuestSnapshot(duel, logMsg, fxEvent)
  });
}

function applyGuestSnapshot(msg) {
  const snap = msg.snapshot;
  if (!snap) return;
  const firstOpen = !duel || duel.mode !== 'pvp';
  const prevOppLP = duel ? duel._dispOppLP : snap.foeLP;
  const prevPlrLP = duel ? duel._dispPlrLP : snap.yourLP;

  duel = {
    mode: 'pvp',
    boss: null,
    challenge: null,
    turn: snap.turn,
    isPlayerTurn: snap.isYourTurn,
    plrMaxStars: snap.yourMaxStars,
    plrStars: snap.yourStars,
    oppMaxStars: snap.foeMaxStars,
    oppStars: snap.foeStars,
    selectedHandIdx: null,
    attackerSlotIdx: null,
    pendingTribute: null,
    endReason: snap.endReason || '',
    plrLP: snap.yourLP,
    oppLP: snap.foeLP,
    _dispOppLP: prevOppLP,
    _dispPlrLP: prevPlrLP,
    plrDeck: Array.from({ length: snap.yourDeckCount }),
    oppDeck: Array.from({ length: snap.foeDeckCount }),
    plrHand: snap.yourHand || [],
    oppHand: Array.from({ length: snap.foeHandCount }),
    plrMon: snap.yourMon || [null, null, null],
    oppMon: snap.foeMon || [null, null, null],
    plrST: snap.yourST || [null, null, null],
    oppST: snap.foeST || [null, null, null],
    plrGY: snap.yourGY || [],
    oppGY: snap.foeGY || []
  };

  if (firstOpen) {
    openPvpBoardUI(msg.hostName || pvp.oppName, msg.hostAvatar || pvp.oppAvatar);
  }
  if (snap.log) setDuelLog(snap.log);
  renderDuelBoard();

  if (snap.fx) {
    replayPvpFxOnGuest(snap.fx);
  }

  if (duel.oppLP <= 0 || duel.plrLP <= 0) {
    finishPvpDuel(duel.oppLP <= 0, duel.endReason);
  }
}

function replayPvpFxOnGuest(fx) {
  if (!fx) return;
  if (fx.type === 'TURN') {
    duelFxTurnBanner(fx.forGuest, fx.turn);
  } else if (fx.type === 'SUMMON') {
    const side = fx.byGuest ? 'plr' : 'opp';
    duelFxSummon(side, fx.slotIdx, fx.card);
  } else if (fx.type === 'SPELL') {
    duelFxSpellOrTrap(fx.card, Boolean(fx.isTrap));
  } else if (fx.type === 'IMPACT') {
    const targetRow = fx.targetIsGuest ? 'row-plr-mon' : 'row-opp-mon';
    duelFxImpact(targetRow, fx.targetIdx, fx.dmgText, fx.destroyed, fx.isDirect);
  }
}

function openPvpBoardUI(oppName, oppAvatar) {
  pvp.oppName = oppName || 'Rival';
  pvp.oppAvatar = oppAvatar || 'assets/bosses/boss_4.png';
  document.getElementById('arena-energy-bar').style.display = 'none';
  document.getElementById('arena-panel-campaign').style.display = 'none';
  document.getElementById('arena-panel-challenges').style.display = 'none';
  document.getElementById('arena-panel-ranked').style.display = 'none';
  document.getElementById('arena-panel-pvp').style.display = 'none';
  document.getElementById('arena-panel-quiz').style.display = 'none';
  document.getElementById('arena-duel-screen').style.display = 'flex';
  document.body.classList.add('in-duel');
  const boardGridEl = document.getElementById('duel-board-grid');
  if (boardGridEl) {
    boardGridEl.classList.add('board-theme-cafe');
    boardGridEl.classList.remove('board-theme-arena');
  }
  if (typeof AudioEngine !== 'undefined') AudioEngine.playTrack('duel');

  document.getElementById('duel-opp-name').textContent = pvp.oppName.toUpperCase();
  const oppPortraitEl = document.getElementById('duel-opp-portrait');
  if (oppPortraitEl) {
    oppPortraitEl.src = pvp.oppAvatar;
    oppPortraitEl.style.display = 'block';
  }
}

function finishPvpDuel(didWin, reasonText) {
  const wasActive = duel && duel.mode === 'pvp';
  duel = null;
  leavePvpRoom(true);
  if (!wasActive) return;

  if (didWin) {
    state.stats.duelsWon = (state.stats.duelsWon || 0) + 1;
    state.stats.pvpWon = (state.stats.pvpWon || 0) + 1;
    if (typeof recordDuelModeStat === 'function') recordDuelModeStat('pvp', true);
    if (typeof addDuelistXp === 'function') addDuelistXp(35);
    const pvpGold = typeof applyGoldLevelBonus === 'function' ? applyGoldLevelBonus(250) : 250;
    const pvpDust = typeof applyDustLevelBonus === 'function' ? applyDustLevelBonus(50) : 50;
    state.coins += pvpGold;
    state.stats.goldEarned += pvpGold;
    state.fusionDust = (Number(state.fusionDust) || 0) + pvpDust;
    saveState();
    updateHUD();
    renderArenaHub();
    showFmDialog('🏆 VITÓRIA NO PvP!', `${reasonText ? reasonText + '\n' : ''}Você derrotou ${pvp.oppName}!\n\nRecompensa: +${pvpGold} G • ✨ +${pvpDust} Fragmentos do Milênio`, { titleColor: '#4ade80' });
  } else {
    state.stats.duelsLost = (state.stats.duelsLost || 0) + 1;
    if (typeof recordDuelModeStat === 'function') recordDuelModeStat('pvp', false);
    if (typeof addDuelistXp === 'function') addDuelistXp(12);
    saveState();
    updateHUD();
    renderArenaHub();
    showFmDialog('💀 DERROTA NO PvP', reasonText || 'Seus Pontos de Vida chegaram a 0.', { titleColor: '#f87171' });
  }
}

/* ---------- HOST-SIDE PVP ENGINE FOR GUEST ACTIONS ---------- */
function hostStartPvpMatch(guestName, guestAvatar, guestDeck) {
  const hostDeck = buildPlayerDuelDeck();
  const safeGuestDeck = Array.isArray(guestDeck) && guestDeck.length >= 15
    ? guestDeck.map(c => ({ ...c }))
    : buildPlayerDuelDeck();

  const hostStarts = Math.random() < 0.5;
  const initStars = getTurnMaxStars(1);

  duel = {
    mode: 'pvp',
    boss: null,
    challenge: null,
    turn: 1,
    isPlayerTurn: hostStarts,
    plrMaxStars: initStars,
    plrStars: initStars,
    oppMaxStars: initStars,
    oppStars: initStars,
    selectedHandIdx: null,
    attackerSlotIdx: null,
    pendingTribute: null,
    endReason: '',
    plrLP: 8000,
    oppLP: 8000,
    _dispOppLP: 8000,
    _dispPlrLP: 8000,
    plrDeck: hostDeck,
    oppDeck: safeGuestDeck,
    plrHand: hostDeck.splice(0, 5),
    oppHand: safeGuestDeck.splice(0, 5),
    plrMon: [null, null, null],
    plrST: [null, null, null],
    oppMon: [null, null, null],
    oppST: [null, null, null],
    plrGY: [],
    oppGY: []
  };

  pvp.connected = true;
  openPvpBoardUI(guestName, guestAvatar);
  setDuelLog(hostStarts ? `Duelo PvP iniciado! Turno 1: SUA VEZ (${initStars}★)!` : `Duelo PvP iniciado! Turno 1: Vez de ${guestName}...`);
  renderDuelBoard();
  duelFxTurnBanner(hostStarts, 1);
  broadcastPvpState({ type: 'TURN', forGuest: !hostStarts, turn: 1 });
}

function hostEndTurn(bySide) {
  if (!duel || duel.mode !== 'pvp') return;
  if (bySide === 'plr' && !duel.isPlayerTurn) return;
  if (bySide === 'opp' && duel.isPlayerTurn) return;

  duel.turn++;
  const nextIsHost = bySide === 'opp';
  duel.isPlayerTurn = nextIsHost;
  duel.selectedHandIdx = null;
  duel.attackerSlotIdx = null;
  const stars = getTurnMaxStars(duel.turn);

  if (nextIsHost) {
    duel.normalSummonUsed = false;
    duel.plrMon.forEach(m => { if (m) { m.attacked = false; m.changedPos = false; } });
    while (duel.oppHand.length > MAX_END_HAND_SIZE) duel.oppGY.push(duel.oppHand.pop());
    if (duel.plrDeck.length === 0) {
      duel.plrLP = 0;
      duel.endReason = 'DECK OUT! Seu baralho acabou!';
      broadcastPvpState();
      finishPvpDuel(false, duel.endReason);
      return;
    }
    duel.plrHand.push(duel.plrDeck.shift());
    setDuelLog(`Turno ${duel.turn}: SUA VEZ (+1 carta, 1 Invocação-Normal disponível)!`);
  } else {
    duel.oppNormalSummonUsed = false;
    duel.oppMon.forEach(m => { if (m) { m.attacked = false; m.changedPos = false; } });
    while (duel.plrHand.length > MAX_END_HAND_SIZE) duel.plrGY.push(duel.plrHand.pop());
    if (duel.oppDeck.length === 0) {
      duel.oppLP = 0;
      duel.endReason = `DECK OUT! Baralho de ${pvp.oppName} acabou!`;
      broadcastPvpState();
      finishPvpDuel(true, duel.endReason);
      return;
    }
    duel.oppHand.push(duel.oppDeck.shift());
    setDuelLog(`Turno ${duel.turn}: Vez de ${pvp.oppName}...`);
  }

  renderDuelBoard();
  duelFxTurnBanner(nextIsHost, duel.turn);
  broadcastPvpState({ type: 'TURN', forGuest: !nextIsHost, turn: duel.turn });
}

function hostHandleGuestAction(act) {
  if (!duel || duel.mode !== 'pvp' || pvp.role !== 'host') return;
  if (act.type === 'SURRENDER') {
    duel.oppLP = 0;
    duel.endReason = `${pvp.oppName} desistiu do duelo!`;
    broadcastPvpState();
    finishPvpDuel(true, duel.endReason);
    return;
  }
  if (duel.isPlayerTurn) return; // Not guest's turn!

  if (act.type === 'END_TURN') {
    hostEndTurn('opp');
    return;
  }

  if (act.type === 'DISCARD') {
    const idx = Number(act.handIdx);
    const [disc] = duel.oppHand.splice(idx, 1);
    if (disc) {
      duel.oppGY.push(disc);
      setDuelLog(`${pvp.oppName} descartou uma carta.`);
    }
    renderDuelBoard();
    broadcastPvpState();
    return;
  }

  if (act.type === 'CHANGE_POS') {
    const idx = Number(act.slotIdx);
    const mon = duel.oppMon[idx];
    if (mon && !mon.changedPos && (duel.turn === 1 || !mon.attacked)) {
      mon.pos = mon.pos === 'ATK' ? 'DEF' : 'ATK';
      mon.changedPos = true;
      setDuelLog(`${pvp.oppName} mudou ${mon.card.name} para ${mon.pos}!`);
      renderDuelBoard();
      broadcastPvpState();
    }
    return;
  }

  if (act.type === 'PLAY_HAND') {
    const idx = Number(act.handIdx);
    const mode = act.actionMode || 'ATK';
    const card = duel.oppHand[idx];
    if (!card) return;

    if (!card.type.includes('Monster')) {
      if (mode === 'DEF' || card.type.includes('Trap')) {
        const stSlot = duel.oppST.findIndex(s => s === null);
        if (stSlot === -1) return;
        duel.oppST[stSlot] = { card, setTurn: duel.turn };
        duel.oppHand.splice(idx, 1);
        setDuelLog(`${pvp.oppName} baixou uma carta M/A.`);
        renderDuelBoard();
        broadcastPvpState();
      } else {
        duel.oppHand.splice(idx, 1);
        duel.oppGY.push(card);
        const msg = applyCardEffect(card, 'opp');
        setDuelLog(`${pvp.oppName}: ${msg}`);
        duelFxSpellOrTrap(card, false);
        renderDuelBoard();
        broadcastPvpState({ type: 'SPELL', card, isTrap: false });
        if (duel.plrLP <= 0 || duel.oppLP <= 0) finishPvpDuel(duel.oppLP <= 0, duel.endReason);
      }
      return;
    }

    const cost = getCardStarCost(card);
    const emptyIdx = duel.oppMon.findIndex(s => s === null);
    if (duel.oppStars < cost || emptyIdx === -1) return;
    duel.oppStars -= cost;
    duel.oppMon[emptyIdx] = { card, pos: mode, attacked: duel.turn === 1, changedPos: false, atkMod: 0, defMod: 0 };
    duel.oppHand.splice(idx, 1);
    setDuelLog(`${pvp.oppName} invocou ${card.name} (${cost}★) em ${mode}!`);
    if (!checkReactiveTraps('ON_SUMMON', 'opp', emptyIdx)) {
      applyOnSummonEffect(emptyIdx, 'opp');
    }
    renderDuelBoard();
    if (duel.oppMon[emptyIdx]) duelFxSummon('opp', emptyIdx, card);
    broadcastPvpState({ type: 'SUMMON', byGuest: true, slotIdx: emptyIdx, card });
    if (duel.plrLP <= 0 || duel.oppLP <= 0) finishPvpDuel(duel.oppLP <= 0, duel.endReason);
    return;
  }

  if (act.type === 'ACTIVATE_ST') {
    const idx = Number(act.slotIdx);
    const stObj = duel.oppST[idx];
    if (!stObj) return;
    const card = stObj.card;
    duel.oppST[idx] = null;
    duel.oppGY.push(card);
    const msg = applyCardEffect(card, 'opp');
    setDuelLog(`${pvp.oppName}: ${msg}`);
    duelFxSpellOrTrap(card, card.type.includes('Trap'));
    renderDuelBoard();
    broadcastPvpState({ type: 'SPELL', card, isTrap: card.type.includes('Trap') });
    if (duel.plrLP <= 0 || duel.oppLP <= 0) finishPvpDuel(duel.oppLP <= 0, duel.endReason);
    return;
  }

  if (act.type === 'ATTACK') {
    const atkIdx = Number(act.attackerIdx);
    const targetIdx = act.targetIdx === null || act.targetIdx === undefined ? null : Number(act.targetIdx);
    const atkSlot = duel.oppMon[atkIdx];
    if (!atkSlot || atkSlot.pos !== 'ATK' || atkSlot.attacked) return;
    atkSlot.attacked = true;

    if (checkReactiveTraps('ON_ATTACK', 'opp', atkIdx)) {
      renderDuelBoard();
      broadcastPvpState();
      if (duel.plrLP <= 0 || duel.oppLP <= 0) finishPvpDuel(duel.oppLP <= 0, duel.endReason);
      return;
    }

    const baseAtk = getDynamicAtk(atkSlot, 'opp');
    let fxTargetIsGuest = false;
    let fxTargetIdx = targetIdx === null ? 1 : targetIdx;
    let fxDmg = '';
    let fxDestroyed = false;
    let fxDirect = false;

    if (targetIdx === null) {
      if (!tryTriggerPlayerKuriboh(baseAtk)) {
        duel.plrLP -= baseAtk;
        fxDmg = `-${baseAtk}`;
        setDuelLog(`${pvp.oppName}: ${atkSlot.card.name} atacou direto (-${baseAtk} LP)!`);
      }
      fxDirect = true;
    } else {
      const defSlot = duel.plrMon[targetIdx];
      if (!defSlot) return;
      const defVal = defSlot.pos === 'ATK' ? getDynamicAtk(defSlot, 'plr') : getDynamicDef(defSlot);
      if (baseAtk > defVal) {
        duel.plrGY.push(defSlot.card);
        duel.plrMon[targetIdx] = null;
        fxDestroyed = true;
        if (defSlot.pos === 'ATK') {
          const diff = baseAtk - defVal;
          if (!tryTriggerPlayerKuriboh(diff)) {
            duel.plrLP -= diff;
            fxDmg = `-${diff}`;
          }
          setDuelLog(`${pvp.oppName} destruiu ${defSlot.card.name} (-${diff} LP)!`);
        } else {
          setDuelLog(`${pvp.oppName} destruiu ${defSlot.card.name} em Defesa!`);
          applyFlipOrDefDestroyEffect(defSlot, 'plr');
        }
      } else if (baseAtk < defVal) {
        const diff = defVal - baseAtk;
        duel.oppLP -= diff;
        fxTargetIsGuest = true;
        fxTargetIdx = atkIdx;
        fxDmg = `-${diff}`;
        if (defSlot.pos === 'ATK') {
          duel.oppGY.push(atkSlot.card);
          duel.oppMon[atkIdx] = null;
          fxDestroyed = true;
        }
        setDuelLog(`Contra-ataque! ${pvp.oppName} perdeu ${diff} LP!`);
      } else {
        if (defSlot.pos === 'ATK') {
          duel.plrGY.push(defSlot.card);
          duel.oppGY.push(atkSlot.card);
          duel.plrMon[targetIdx] = null;
          duel.oppMon[atkIdx] = null;
          fxDestroyed = true;
        }
        setDuelLog('Empate na batalha!');
      }
    }

    duelFxImpact(fxTargetIsGuest ? 'row-opp-mon' : 'row-plr-mon', fxTargetIdx, fxDmg, fxDestroyed, fxDirect);
    renderDuelBoard();
    broadcastPvpState({ type: 'IMPACT', targetIsGuest: fxTargetIsGuest, targetIdx: fxTargetIdx, dmgText: fxDmg, destroyed: fxDestroyed, isDirect: fxDirect });
    if (duel.plrLP <= 0 || duel.oppLP <= 0) finishPvpDuel(duel.oppLP <= 0, duel.endReason);
  }
}

/* ---------- PUBLIC ROOM CREATION / JOIN ---------- */
function pvpCreateRoom() {
  const client = getSupabaseClient();
  if (!client) {
    setPvpStatus('Sem conexão com o servidor Supabase.', '#f87171');
    return;
  }
  leavePvpRoom(true);
  const code = generateRoomCode();
  pvp.active = true;
  pvp.role = 'host';
  pvp.roomCode = code;
  pvp.connected = false;

  const ch = client.channel(`ygo-pvp-${code}`, { config: { broadcast: { self: false } } });
  ch.on('broadcast', { event: 'pvp_msg' }, ({ payload }) => {
    if (!payload) return;
    if (payload.kind === 'JOIN' && !pvp.connected) {
      hostStartPvpMatch(payload.name || 'Convidado', payload.avatar || 'assets/bosses/boss_1.png', payload.deck);
    } else if (payload.kind === 'ACTION') {
      hostHandleGuestAction(payload.action);
    } else if (payload.kind === 'LEAVE' && duel && duel.mode === 'pvp') {
      finishPvpDuel(true, `${pvp.oppName} saiu da sala.`);
    }
  });
  ch.subscribe((status) => {
    if (status === 'SUBSCRIBED') {
      setPvpStatus(`Sala ${code} aberta! Mande o código pro seu amigo.`, '#4ade80');
      updatePvpLobbyUI();
    }
  });
  pvp.channel = ch;
  updatePvpLobbyUI();
}

function pvpJoinRoom(rawCode) {
  const client = getSupabaseClient();
  if (!client) {
    setPvpStatus('Sem conexão com o servidor Supabase.', '#f87171');
    return;
  }
  const clean = String(rawCode || '').trim().toUpperCase();
  const code = clean.startsWith('YGO-') ? clean : (clean.length === 4 ? `YGO-${clean}` : clean);
  if (!code || code.length < 4) {
    setPvpStatus('Digite um código de sala válido (ex: YGO-4821).', '#f87171');
    return;
  }
  leavePvpRoom(true);
  pvp.active = true;
  pvp.role = 'guest';
  pvp.roomCode = code;
  pvp.connected = false;
  setPvpStatus(`Conectando na sala ${code}...`, '#fde047');

  const ch = client.channel(`ygo-pvp-${code}`, { config: { broadcast: { self: false } } });
  ch.on('broadcast', { event: 'pvp_msg' }, ({ payload }) => {
    if (!payload) return;
    if (payload.kind === 'STATE_SYNC') {
      pvp.connected = true;
      applyGuestSnapshot(payload);
    } else if (payload.kind === 'LEAVE' && duel && duel.mode === 'pvp') {
      finishPvpDuel(true, `${pvp.oppName} saiu da sala.`);
    }
  });
  ch.subscribe((status) => {
    if (status === 'SUBSCRIBED') {
      const myDeck = buildPlayerDuelDeck();
      sendPvpMsg({
        kind: 'JOIN',
        name: state.username || 'Duelista',
        avatar: state.avatar || 'assets/bosses/boss_1.png',
        deck: myDeck
      });
      setPvpStatus(`Pedido enviado para ${code}! Aguardando o anfitrião...`, '#7dd3fc');
    }
  });
  pvp.channel = ch;
}
