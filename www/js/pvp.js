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
    normalSummonUsed: Boolean(hostDuel.oppNormalSummonUsed),
    oppNormalSummonUsed: Boolean(hostDuel.normalSummonUsed),
    auxSummonUsed: Boolean(hostDuel.oppAuxSummonUsed),
    oppAuxSummonUsed: Boolean(hostDuel.auxSummonUsed),
    spellTrapUsed: Boolean(hostDuel.oppSpellTrapUsed),
    attackedThisTurn: Boolean(hostDuel.oppAttackedThisTurn),
    battleLockedThisTurn: Boolean(hostDuel.battleLockedThisTurn),
    activeFieldCard: hostDuel.activeFieldCard || null,
    yourHand: hostDuel.oppHand,
    foeHandCount: hostDuel.plrHand.length,
    yourMon: hostDuel.oppMon,
    foeMon: hostDuel.plrMon,
    yourST: hostDuel.oppST,
    foeST: hostDuel.plrST.map(s => (s ? (s.faceup ? s : { card: { id: 0, name: 'SET', type: 'Trap Card' }, setTurn: s.setTurn }) : null)),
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
    normalSummonUsed: Boolean(snap.normalSummonUsed),
    oppNormalSummonUsed: Boolean(snap.oppNormalSummonUsed),
    auxSummonUsed: Boolean(snap.auxSummonUsed),
    oppAuxSummonUsed: Boolean(snap.oppAuxSummonUsed),
    spellTrapUsed: Boolean(snap.spellTrapUsed),
    attackedThisTurn: Boolean(snap.attackedThisTurn),
    battleLockedThisTurn: Boolean(snap.battleLockedThisTurn),
    activeFieldCard: snap.activeFieldCard || null,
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
  const duelSnap = wasActive ? {
    turn: Math.max(1, Number(duel.turn) || 1),
    plrLP: Math.max(0, Number(duel.plrLP) || 0),
    deckLeft: Array.isArray(duel.plrDeck) ? duel.plrDeck.length : 0,
    mvp: typeof pickDuelMvpCard === 'function' ? pickDuelMvpCard(duel) : null,
    metrics: duel.metrics ? { ...duel.metrics } : {
      cardsUsed: Array.isArray(duel.plrGY) ? duel.plrGY.length : 0,
      monstersDestroyedOpp: Array.isArray(duel.oppGY) ? duel.oppGY.filter(c => c && String(c.type || '').includes('Monster')).length : 0,
      monstersDestroyedPlr: Array.isArray(duel.plrGY) ? duel.plrGY.filter(c => c && String(c.type || '').includes('Monster')).length : 0,
      spellsUsed: Array.isArray(duel.plrGY) ? duel.plrGY.filter(c => c && String(c.type || '').includes('Spell')).length : 0,
      trapsUsed: Array.isArray(duel.plrGY) ? duel.plrGY.filter(c => c && String(c.type || '').includes('Trap')).length : 0,
      fusionsRituals: 0,
      directHits: 0
    }
  } : {
    turn: 1,
    plrLP: 0,
    deckLeft: 0,
    mvp: null,
    metrics: { cardsUsed: 0, monstersDestroyedOpp: 0, monstersDestroyedPlr: 0, spellsUsed: 0, trapsUsed: 0, fusionsRituals: 0, directHits: 0 }
  };
  duel = null;
  leavePvpRoom(true);
  if (!wasActive) return;

  if (didWin) {
    state.stats.duelsWon = (state.stats.duelsWon || 0) + 1;
    state.stats.pvpWon = (state.stats.pvpWon || 0) + 1;
    if (typeof recordDuelModeStat === 'function') recordDuelModeStat('pvp', true);
    if (typeof recordMissionProgress === 'function') recordMissionProgress('duelsWon', 1);
    if (typeof addDuelistXp === 'function') addDuelistXp(35);
    const pvpGold = typeof applyGoldLevelBonus === 'function' ? applyGoldLevelBonus(250) : 250;
    const pvpDust = typeof applyDustLevelBonus === 'function' ? applyDustLevelBonus(50) : 50;
    state.coins += pvpGold;
    state.stats.goldEarned += pvpGold;
    state.fusionDust = (Number(state.fusionDust) || 0) + pvpDust;
    saveState();
    updateHUD();
    renderArenaHub();
    if (typeof showDuelResultScreen === 'function') {
      showDuelResultScreen({
        didWin: true,
        mode: 'pvp',
        oppName: pvp.oppName || 'ADVERSÁRIO',
        oppMeta: 'DUELO ONLINE PvP',
        oppPortrait: pvp.oppAvatar || 'assets/bosses/boss_0.png',
        endReason: reasonText || `Você derrotou ${pvp.oppName}!`,
        metrics: duelSnap.metrics,
        mvp: duelSnap.mvp,
        turn: duelSnap.turn,
        plrLP: duelSnap.plrLP,
        deckLeft: duelSnap.deckLeft,
        gold: pvpGold,
        dust: pvpDust,
        xp: 35,
        packs: 0,
        notes: [],
        dropCard: null
      });
    } else {
      if (typeof DuelVFX !== 'undefined' && DuelVFX.sfx && typeof DuelVFX.sfx.victory === 'function') DuelVFX.sfx.victory();
      if (typeof AudioEngine !== 'undefined' && typeof AudioEngine.resumeContextTrack === 'function') AudioEngine.resumeContextTrack();
      showFmDialog('🏆 VITÓRIA NO PvP!', `${reasonText ? reasonText + '\n' : ''}Você derrotou ${pvp.oppName}!\n\nRecompensa: +${pvpGold} G • ✨ +${pvpDust} Fragmentos do Milênio`, { titleColor: '#4ade80' });
    }
  } else {
    state.stats.duelsLost = (state.stats.duelsLost || 0) + 1;
    if (typeof recordDuelModeStat === 'function') recordDuelModeStat('pvp', false);
    if (typeof addDuelistXp === 'function') addDuelistXp(12);
    saveState();
    updateHUD();
    renderArenaHub();
    if (typeof showDuelResultScreen === 'function') {
      showDuelResultScreen({
        didWin: false,
        mode: 'pvp',
        oppName: pvp.oppName || 'ADVERSÁRIO',
        oppMeta: 'DUELO ONLINE PvP',
        oppPortrait: pvp.oppAvatar || 'assets/bosses/boss_0.png',
        endReason: reasonText || 'Seus Pontos de Vida chegaram a 0.',
        metrics: duelSnap.metrics,
        mvp: duelSnap.mvp,
        turn: duelSnap.turn,
        plrLP: duelSnap.plrLP,
        deckLeft: duelSnap.deckLeft,
        gold: 0,
        dust: 0,
        xp: 12,
        packs: 0,
        notes: [],
        dropCard: null
      });
    } else {
      if (typeof DuelVFX !== 'undefined' && DuelVFX.sfx && typeof DuelVFX.sfx.defeat === 'function') DuelVFX.sfx.defeat();
      if (typeof AudioEngine !== 'undefined' && typeof AudioEngine.resumeContextTrack === 'function') AudioEngine.resumeContextTrack();
      showFmDialog('💀 DERROTA NO PvP', reasonText || 'Seus Pontos de Vida chegaram a 0.', { titleColor: '#f87171' });
    }
  }
}

/* ---------- HOST-SIDE PVP ENGINE FOR GUEST ACTIONS ---------- */
function hostStartPvpMatch(guestName, guestAvatar, guestDeck) {
  const reqSize = typeof DECK_REQUIRED_SIZE !== 'undefined' ? DECK_REQUIRED_SIZE : 30;
  const hostDeck = buildPlayerDuelDeck();
  // Sanitiza o deck do convidado pelo catálogo oficial do Host (impede injeção de cartas adulteradas via broadcast!)
  let safeGuestDeck = null;
  if (Array.isArray(guestDeck) && guestDeck.length === reqSize) {
    const counts = {};
    const verified = [];
    for (const raw of guestDeck) {
      const cid = Number(raw && typeof raw === 'object' ? raw.id : raw);
      const official = cardPool.find(c => Number(c.id) === cid);
      if (!official) break;
      const lim = typeof getCardDeckCopyLimit === 'function' ? getCardDeckCopyLimit(cid) : 3;
      if ((counts[cid] || 0) >= lim) break;
      counts[cid] = (counts[cid] || 0) + 1;
      verified.push({ ...official });
    }
    if (verified.length === reqSize) {
      safeGuestDeck = verified.sort(() => Math.random() - 0.5);
    }
  }
  if (!safeGuestDeck) safeGuestDeck = buildPlayerDuelDeck();

  const hostStarts = Math.random() < 0.5;
  const initStars = getTurnMaxStars(1);

  duel = {
    mode: 'pvp',
    boss: null,
    challenge: null,
    turn: 1,
    firstPlayer: hostStarts ? 'plr' : 'opp',
    isPlayerTurn: hostStarts,
    plrMaxStars: initStars,
    plrStars: initStars,
    oppMaxStars: initStars,
    oppStars: initStars,
    normalSummonUsed: false,
    oppNormalSummonUsed: false,
    auxSummonUsed: false,
    oppAuxSummonUsed: false,
    spellTrapUsed: false,
    oppSpellTrapUsed: false,
    attackedThisTurn: false,
    oppAttackedThisTurn: false,
    battleLockedThisTurn: false,
    activeFieldCard: null,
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
    resolveEndOfTurnCleanup('opp');
    duel.normalSummonUsed = false;
    duel.auxSummonUsed = false;
    duel.spellTrapUsed = false;
    duel.attackedThisTurn = false;
    duel.battleLockedThisTurn = false;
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
    setDuelLog(`Turno ${duel.turn}: SUA VEZ (+1 carta, 1 Invocação-Normal + Auxiliar disponíveis)!`);
  } else {
    resolveEndOfTurnCleanup('plr');
    duel.oppNormalSummonUsed = false;
    duel.oppAuxSummonUsed = false;
    duel.oppSpellTrapUsed = false;
    duel.oppAttackedThisTurn = false;
    duel.battleLockedThisTurn = false;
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
      const wasFd = Boolean(mon.facedown);
      mon.facedown = false;
      mon.pos = wasFd ? 'ATK' : (mon.pos === 'ATK' ? 'DEF' : 'ATK');
      mon.changedPos = true;
      setDuelLog(wasFd
        ? `🔄 ${pvp.oppName} virou ${mon.card.name} para cima em ATK!`
        : `${pvp.oppName} mudou ${mon.card.name} para ${mon.pos}!`);
      if (wasFd) {
        renderDuelBoard();
        if (checkReactiveTraps('ON_FLIP_SUMMON', 'opp', idx)) {
          renderDuelBoard();
          broadcastPvpState();
          if (duel.plrLP <= 0 || duel.oppLP <= 0) finishPvpDuel(duel.oppLP <= 0, duel.endReason);
          return;
        }
        if (typeof triggerFlipEffect === 'function') triggerFlipEffect(mon, 'opp');
      }
      if (typeof applyPositionChangeMonsterEffect === 'function') applyPositionChangeMonsterEffect(idx, 'opp');
      renderDuelBoard();
      broadcastPvpState();
      if (duel.plrLP <= 0 || duel.oppLP <= 0) finishPvpDuel(duel.oppLP <= 0, duel.endReason);
    }
    return;
  }

  if (act.type === 'PLAY_HAND') {
    const idx = Number(act.handIdx);
    const mode = act.actionMode || 'ATK';
    const card = duel.oppHand[idx];
    if (!card) return;

    if (!card.type.includes('Monster')) {
      if (duel.oppSpellTrapUsed) return;
      if (mode === 'DEF' || card.type.includes('Trap')) {
        const stSlot = duel.oppST.findIndex(s => s === null);
        if (stSlot === -1) return;
        duel.oppST[stSlot] = { card, setTurn: duel.turn };
        duel.oppHand.splice(idx, 1);
        duel.oppSpellTrapUsed = true;
        setDuelLog(`${pvp.oppName} baixou uma carta M/A.`);
        renderDuelBoard();
        broadcastPvpState();
      } else {
        const check = typeof canActivateSpell === 'function' ? canActivateSpell(card, 'opp') : { ok: true };
        if (!check.ok) return;
        duel.oppHand.splice(idx, 1);
        duel.oppGY.push(card);
        duel.oppSpellTrapUsed = true;
        const msg = applyCardEffect(card, 'opp');
        setDuelLog(`${pvp.oppName}: ${msg}`);
        duelFxSpellOrTrap(card, false);
        renderDuelBoard();
        broadcastPvpState({ type: 'SPELL', card, isTrap: false });
        if (duel.plrLP <= 0 || duel.oppLP <= 0) finishPvpDuel(duel.oppLP <= 0, duel.endReason);
      }
      return;
    }

    if (duel.oppAttackedThisTurn || isSpecialOnlyMonster(card)) return;
    const needed = getRequiredTributes(card);
    const canUseAux = needed === 0 && typeof isAuxiliarySummonMonster === 'function' && isAuxiliarySummonMonster(card) && !duel.oppAuxSummonUsed && duel.oppMon.some(s => s === null);
    if (!canUseAux && duel.oppNormalSummonUsed) return;

    const tribList = Array.isArray(act.tributeIndices) ? [...new Set(act.tributeIndices.map(Number))].filter(i => i >= 0 && i < 3 && duel.oppMon[i]) : [];
    if (tribList.length < needed) return;
    tribList.slice(0, needed).forEach(tIdx => {
      if (duel.oppMon[tIdx]) {
        const sac = duel.oppMon[tIdx];
        duel.oppGY.push(sac.card);
        duel.oppMon[tIdx] = null;
        if (typeof triggerBlackPendantBurn === 'function') triggerBlackPendantBurn(sac, 'opp');
        if (typeof onMonsterSentFromFieldToGY === 'function') onMonsterSentFromFieldToGY(sac, 'opp');
      }
    });

    const emptyIdx = duel.oppMon.findIndex(s => s === null);
    if (emptyIdx === -1) return;
    if (canUseAux) duel.oppAuxSummonUsed = true;
    else duel.oppNormalSummonUsed = true;
    const isSetDef = mode === 'DEF';
    duel.oppMon[emptyIdx] = { card, pos: mode, facedown: isSetDef, attacked: duel.turn === 1 && duel.firstPlayer === 'opp', changedPos: true, atkMod: 0, defMod: 0, equipCount: 0 };
    duel.oppHand.splice(idx, 1);
    setDuelLog(isSetDef
      ? `${pvp.oppName} baixou um monstro em Defesa${canUseAux ? ' [Auxiliar]' : ''}!`
      : `${pvp.oppName} invocou ${card.name} em ATK${canUseAux ? ' [Auxiliar]' : ''}!`);
    if (!checkReactiveTraps('ON_SUMMON', 'opp', emptyIdx)) {
      if (!isSetDef) applyOnSummonEffect(emptyIdx, 'opp');
    }
    renderDuelBoard();
    if (!isSetDef && duel.oppMon[emptyIdx]) duelFxSummon('opp', emptyIdx, card);
    broadcastPvpState(isSetDef ? null : { type: 'SUMMON', byGuest: true, slotIdx: emptyIdx, card });
    if (duel.plrLP <= 0 || duel.oppLP <= 0) finishPvpDuel(duel.oppLP <= 0, duel.endReason);
    return;
  }

  if (act.type === 'ACTIVATE_ST') {
    const idx = Number(act.slotIdx);
    const stObj = duel.oppST[idx];
    if (!stObj || stObj.faceup) return;
    const card = stObj.card;
    const isContinuous = card.type.includes('Trap') && typeof CONTINUOUS_TRAP_IDS !== 'undefined' && CONTINUOUS_TRAP_IDS.has(Number(card.id));
    if (isContinuous) {
      stObj.faceup = true;
    } else {
      duel.oppST[idx] = null;
      duel.oppGY.push(card);
    }
    const msg = applyCardEffect(card, 'opp');
    setDuelLog(`${pvp.oppName}: ${msg}`);
    duelFxSpellOrTrap(card, card.type.includes('Trap'));
    renderDuelBoard();
    broadcastPvpState({ type: 'SPELL', card, isTrap: card.type.includes('Trap') });
    if (duel.plrLP <= 0 || duel.oppLP <= 0) finishPvpDuel(duel.oppLP <= 0, duel.endReason);
    return;
  }

  if (act.type === 'ATTACK') {
    if (duel.turn === 1 && duel.firstPlayer === 'opp') return;
    if (duel.battleLockedThisTurn) return;
    const atkIdx = Number(act.attackerIdx);
    const targetIdx = act.targetIdx === null || act.targetIdx === undefined ? null : Number(act.targetIdx);
    const atkSlot = duel.oppMon[atkIdx];
    if (!atkSlot || atkSlot.pos !== 'ATK' || atkSlot.attacked || (atkSlot.bindTurns || 0) > 0) return;
    duel.oppAttackedThisTurn = true;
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
      const defWasFacedown = Boolean(defSlot.facedown);
      defSlot.facedown = false;
      if (typeof applyPreDamageStepMonsterEffects === 'function') {
        applyPreDamageStepMonsterEffects(atkSlot, 'opp', defSlot, 'plr');
      }
      const atkVal = getDynamicAtk(atkSlot, 'opp');
      const defVal = defSlot.pos === 'ATK' ? getDynamicAtk(defSlot, 'plr') : getDynamicDef(defSlot, 'plr');
      let atkDead = false;
      let defDead = false;
      let dealt = 0;
      if (atkVal > defVal) {
        duel.plrGY.push(defSlot.card);
        duel.plrMon[targetIdx] = null;
        fxDestroyed = true;
        defDead = true;
        if (defSlot.pos === 'ATK') {
          const diff = atkVal - defVal;
          if (!tryTriggerPlayerKuriboh(diff)) {
            duel.plrLP -= diff;
            dealt = diff;
            fxDmg = `-${diff}`;
          }
          setDuelLog(`${pvp.oppName} destruiu ${defSlot.card.name} (-${diff} LP)!`);
        } else {
          setDuelLog(`${pvp.oppName} destruiu ${defSlot.card.name} em Defesa!`);
          applyFlipOrDefDestroyEffect(defSlot, 'plr', defWasFacedown);
        }
      } else if (atkVal < defVal) {
        const diff = defVal - atkVal;
        duel.oppLP -= diff;
        fxTargetIsGuest = true;
        fxTargetIdx = atkIdx;
        fxDmg = `-${diff}`;
        if (defSlot.pos === 'ATK') {
          duel.oppGY.push(atkSlot.card);
          duel.oppMon[atkIdx] = null;
          fxDestroyed = true;
          atkDead = true;
        } else if (defWasFacedown) {
          applyFlipOrDefDestroyEffect(defSlot, 'plr', defWasFacedown);
        }
        setDuelLog(`Contra-ataque! ${pvp.oppName} perdeu ${diff} LP!`);
      } else {
        if (defSlot.pos === 'ATK') {
          duel.plrGY.push(defSlot.card);
          duel.oppGY.push(atkSlot.card);
          duel.plrMon[targetIdx] = null;
          duel.oppMon[atkIdx] = null;
          fxDestroyed = true;
          atkDead = true;
          defDead = true;
        } else if (defWasFacedown) {
          applyFlipOrDefDestroyEffect(defSlot, 'plr', defWasFacedown);
        }
        setDuelLog('Empate na batalha!');
      }
      if (atkDead) {
        if (typeof triggerBlackPendantBurn === 'function') triggerBlackPendantBurn(atkSlot, 'opp');
        if (typeof onMonsterSentFromFieldToGY === 'function') onMonsterSentFromFieldToGY(atkSlot, 'opp');
      }
      if (defDead) {
        if (typeof triggerBlackPendantBurn === 'function') triggerBlackPendantBurn(defSlot, 'plr');
        if (typeof onMonsterSentFromFieldToGY === 'function') onMonsterSentFromFieldToGY(defSlot, 'plr');
      }
      if (typeof resolvePostBattleMonsterEffects === 'function') {
        resolvePostBattleMonsterEffects({
          atkSlot, atkIdx, atkSide: 'opp',
          defSlot, defIdx: targetIdx, defSide: 'plr',
          atkDestroyed: atkDead, defDestroyed: defDead, battleDmgToDef: dealt
        });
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
