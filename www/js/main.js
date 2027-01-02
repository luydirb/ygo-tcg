'use strict';

const SCREEN_HELP_CONTENT = {
  temple: {
    title: '📦 AJUDA — BOOSTERS DA LOJA',
    body: '• Você recebe 4 Boosters Grátis por dia em saldo único (use em qualquer coleção!).\n• FM1 — Memórias Perdidas - Vol 1 - Soberania das Sombras (235 cartas) e FM2 — Memórias Perdidas - Vol 2 - Fúria do Proibido (240 cartas).\n• Cada pacote contém 5 cartas: 4 Comuns e 1 Hit garantido (Rara, Super, Ultra ou Secreta).\n• A 5ª carta pode vir em edição especial: ✧ Holo (Ultra), ✦ Foil (Secreta) ou ★ Gold 24K, além da chance rara de Lucky Pack!'
  },
  collection: {
    title: '📖 AJUDA — COLEÇÃO',
    body: '• Acompanhe todas as 475 cartas descobertas das coleções FM1 e FM2 (#0001 a #0475).\n• No final de cada coleção ficam as Variações Especiais: ✧ Holo, ✦ Foil e ★ Gold 24K.\n• Toque em qualquer carta descoberta para abrir a inspeção 3D interativa.'
  },
  shop: {
    title: '🪙 AJUDA — COMPRA & VENDA',
    body: '• COMPRAR: adquira cartas Comuns (★1–★3 e ★4 básicos até 1.450 ATK) por 100 G.\n• REPETIDAS: venda cópias excedentes (sempre mantém 1 cópia na coleção) para gerar Moedas.\n• FUSÃO: combine 5 cartas da mesma raridade + Fragmentos do Milênio para forjar 1 carta garantida da raridade seguinte!'
  },
  arena: {
    title: '⚔️ AJUDA — REGRAS DE DUELO',
    body: '• 8.000 LP · Deck de 30 cartas · 3 zonas de Monstro + 3 zonas M/A + 1 Terreno.\n• 1 Invocação-Normal por turno (★1–4: 0 Tributos · ★5–6: 1 Tributo · ★7+: 2 Tributos).\n• +1 Invocação Auxiliar extra por turno para Monstros Normais (sem efeito) com < 1.000 ATK!\n• RANQUEADA: cada elo tem um limite de DP; alcance CAMPEÃO para desbloquear o Torneio Mundial!'
  },
  trophies: {
    title: '🏆 AJUDA — SALÃO DOS TROFÉUS',
    body: '• TROFÉUS: evoluem de Bronze até Platina conforme você duela, abre boosters e usa diferentes tipos de monstros. Resgate cada nível para ganhar XP e Moedas!\n• BARALHOS: reúna as 15 cartas temáticas de um personagem e clique em SELAR para ganhar Boosters Grátis (suas cartas permanecem na coleção).'
  },
  deck: {
    title: '🃏 AJUDA — CONSTRUTOR DE DECKS',
    body: '• Crie, renomeie e salve até 3 Decks de exatamente 30 cartas (máx. 3 cópias por carta, ou 1 se for Limitada).\n• Monstros Normais de < 1.000 ATK custam pouquíssimo DP (20–42 DP) e ganham 1 Invocação Auxiliar grátis por turno — ideais para acelerar Tributos e respeitar o DP da Ranqueada!'
  }
};

let lastHandTapIdx = null;
let lastHandTapAt = 0;
let suppressNextDuelClick = false;
let duelLongPressTimer = null;
let duelLongPressStart = null;

function resolveDuelCardFromTarget(target) {
  if (!target) return null;
  if (target.closest('.pos-toggle-btn')) return null;

  // Deck Builder cards (pool & active deck strip) — preserve exact variant!
  const deckAddEl = target.closest('.deck-add-btn[data-deck-add-id]');
  if (deckAddEl) {
    const cid = Number(deckAddEl.dataset.deckAddId);
    const card = cardPool.find(c => c.id === cid);
    return card ? { card, variant: deckAddEl.dataset.deckAddVariant || 'normal' } : null;
  }
  const deckRemEl = target.closest('.deck-remove-btn[data-card-id]');
  if (deckRemEl) {
    const cid = Number(deckRemEl.dataset.cardId);
    const card = cardPool.find(c => c.id === cid);
    return card ? { card, variant: deckRemEl.dataset.cardVariant || 'normal' } : null;
  }

  if (!duel) return null;
  const handEl = target.closest('[data-hand-idx]');
  if (handEl) {
    const idx = Number(handEl.dataset.handIdx);
    const c = duel.plrHand[idx];
    return c ? { card: c, variant: c._variant || 'normal' } : null;
  }
  const slotEl = target.closest('[data-slot-zone]');
  if (slotEl) {
    const zone = slotEl.dataset.slotZone;
    const idx = Number(slotEl.dataset.slotIdx);
    if (zone === 'plr-mon' && duel.plrMon[idx]) return { card: duel.plrMon[idx].card, variant: duel.plrMon[idx].card._variant || 'normal' };
    if (zone === 'opp-mon' && duel.oppMon[idx] && !duel.oppMon[idx].facedown) return { card: duel.oppMon[idx].card, variant: duel.oppMon[idx].card._variant || 'normal' };
    if (zone === 'plr-st' && duel.plrST[idx]) return { card: duel.plrST[idx].card, variant: duel.plrST[idx].card._variant || 'normal' };
  }
  return null;
}

document.addEventListener('pointerdown', (e) => {
  const hit = resolveDuelCardFromTarget(e.target);
  if (!hit || !hit.card) return;
  clearTimeout(duelLongPressTimer);
  duelLongPressStart = { x: e.clientX, y: e.clientY };
  duelLongPressTimer = setTimeout(() => {
    duelLongPressTimer = null;
    suppressNextDuelClick = true;
    openCardInspection(hit.card.id, hit.variant || 'normal', { style: 'anime' });
  }, 420);
});

document.addEventListener('pointermove', (e) => {
  if (!duelLongPressTimer || !duelLongPressStart) return;
  if (Math.hypot(e.clientX - duelLongPressStart.x, e.clientY - duelLongPressStart.y) > 10) {
    clearTimeout(duelLongPressTimer);
    duelLongPressTimer = null;
  }
});

['pointerup', 'pointercancel', 'pointerleave'].forEach(evName => {
  document.addEventListener(evName, () => {
    if (duelLongPressTimer) {
      clearTimeout(duelLongPressTimer);
      duelLongPressTimer = null;
    }
  });
});

document.addEventListener('contextmenu', (e) => {
  if (resolveDuelCardFromTarget(e.target)) {
    e.preventDefault();
  }
});

document.addEventListener('click', (e) => {
  if (suppressNextDuelClick) {
    suppressNextDuelClick = false;
    return;
  }
  const helpBtn = e.target.closest('.screen-help-btn');
  if (helpBtn) {
    const screenKey = helpBtn.dataset.helpScreen;
    if ((screenKey === 'temple' || screenKey === 'deck') && typeof startYugiTutorial === 'function') {
      startYugiTutorial('help_' + screenKey, true);
      return;
    }
    const info = SCREEN_HELP_CONTENT[screenKey];
    if (info) showFmDialog(info.title, info.body, { titleColor: '#fde047' });
    return;
  }
  const dropdown = document.getElementById('top-dropdown-menu');
  if (!e.target.closest('#btn-top-menu') && !e.target.closest('#top-dropdown-menu')) {
    dropdown.classList.remove('open');
  }

  if (e.target.closest('#btn-top-menu')) {
    dropdown.classList.toggle('open');
    return;
  }

  if (e.target.closest('#btn-menu-replay-tutorial')) {
    dropdown.classList.remove('open');
    replayYugiTutorialFromCity();
    return;
  }

  const menuBtn = e.target.closest('[data-menu-modal]');
  if (menuBtn) {
    dropdown.classList.remove('open');
    const modalId = menuBtn.dataset.menuModal;
    if (modalId === 'modal-stats') renderStatsModal();
    if (modalId === 'modal-settings' && typeof syncSettingsModalUI === 'function') syncSettingsModalUI();
    if (modalId === 'modal-promo') {
      const inp = document.getElementById('promo-code-input');
      const fb = document.getElementById('promo-code-feedback');
      if (inp) inp.value = '';
      if (fb) fb.style.display = 'none';
    }
    if (modalId === 'modal-auth') {
      if (typeof renderAuthModal === 'function') renderAuthModal();
    }
    document.getElementById(modalId).classList.add('open');
    return;
  }

  if (e.target.closest('.close-modal-btn') || e.target.classList.contains('fm-modal-backdrop')) {
    document.querySelectorAll('.fm-modal-backdrop').forEach(m => m.classList.remove('open'));
    return;
  }

  const modernBldgBtn = e.target.closest('[data-modern-bldg]');
  if (modernBldgBtn) {
    openModernBuilding(modernBldgBtn.dataset.modernBldg);
    return;
  }

  if (e.target.closest('#btn-modern-interior-back')) {
    closeModernInterior();
    return;
  }

  if (e.target.closest('#btn-missions-tab')) {
    openMissionsDrawer();
    return;
  }

  if (e.target.closest('#btn-missions-close') || e.target.id === 'missions-drawer-backdrop') {
    closeMissionsDrawer();
    return;
  }

  const claimMissionBtn = e.target.closest('[data-claim-mission]');
  if (claimMissionBtn) {
    const [period, mid] = claimMissionBtn.dataset.claimMission.split(':');
    claimMissionReward(period, mid);
    return;
  }

  const claimMissionBonusBtn = e.target.closest('[data-claim-mission-bonus]');
  if (claimMissionBonusBtn && typeof claimMissionBonus === 'function') {
    claimMissionBonus(claimMissionBonusBtn.dataset.claimMissionBonus);
    return;
  }

  if (e.target.closest('#btn-missions-claim-all') && typeof claimAllMissions === 'function') {
    claimAllMissions();
    return;
  }

  if (e.target.closest('#btn-preduel-cancel')) {
    closePreDuelDialogue();
    return;
  }

  if (e.target.closest('#btn-preduel-start')) {
    if (typeof advancePreDuelDialogue === 'function') {
      advancePreDuelDialogue();
    } else {
      const b = pendingPreDuelBoss;
      closePreDuelDialogue();
      if (b) startDuel('campaign', b);
    }
    return;
  }

  const cityBldgBtn = e.target.closest('[data-city-bldg]');
  if (cityBldgBtn) {
    const key = cityBldgBtn.dataset.cityBldg;
    selectCityBuilding(key, true);
    return;
  }

  if (e.target.closest('#btn-city-enter')) {
    selectCityBuilding(selectedCityBuilding || 'arena', true);
    return;
  }

  if (e.target.closest('#btn-city-drawer-close')) {
    closeCityDrawer();
    return;
  }

  const cityActBtn = e.target.closest('[data-city-action]');
  if (cityActBtn) {
    const subKey = cityActBtn.dataset.cityAction;
    const roomKey = subKey.split(':')[0];
    openPalaceRoom(roomKey, subKey);
    return;
  }

  const roomBtn = e.target.closest('[data-open-room]');
  if (roomBtn) {
    openPalaceRoom(roomBtn.dataset.openRoom);
    return;
  }

  if (e.target.closest('#btn-palace-back')) {
    switchMainScreen('hub');
    return;
  }

  const roomSubBtn = e.target.closest('[data-room-sub]');
  if (roomSubBtn) {
    const subKey = roomSubBtn.dataset.roomSub;
    const roomKey = subKey.split(':')[0];
    openPalaceRoom(roomKey, subKey);
    return;
  }

  const navBtn = e.target.closest('[data-nav]');
  if (navBtn) {
    switchMainScreen(navBtn.dataset.nav);
    return;
  }

  const tSetBtn = e.target.closest('[data-temple-set]');
  if (tSetBtn) {
    activeTempleSet = tSetBtn.dataset.templeSet;
    renderTemple();
    return;
  }

  if (e.target.closest('#btn-temple-prev') || e.target.closest('#btn-temple-next')) {
    const boosterList = (typeof BOOSTER_SETS_META !== 'undefined' && BOOSTER_SETS_META.length) ? BOOSTER_SETS_META : SETS_META;
    const curIdx = Math.max(0, boosterList.findIndex(s => s.code === activeTempleSet));
    const step = e.target.closest('#btn-temple-next') ? 1 : -1;
    const nextIdx = (curIdx + step + boosterList.length) % boosterList.length;
    activeTempleSet = boosterList[nextIdx].code;
    renderTemple();
    return;
  }

  const colToggleBtn = e.target.closest('[data-col-toggle]');
  if (colToggleBtn) {
    const code = colToggleBtn.dataset.colToggle;
    openCollectionSets[code] = !openCollectionSets[code];
    renderCollection();
    return;
  }

  const colSubBtn = e.target.closest('[data-col-subfilter]');
  if (colSubBtn) {
    const [code, filterKey] = colSubBtn.dataset.colSubfilter.split(':');
    if (code && filterKey) {
      collectionSubFilters[code] = filterKey;
      renderCollection();
    }
    return;
  }

  const colBtn = e.target.closest('[data-col-filter]');
  if (colBtn) {
    activeCollectionFilter = colBtn.dataset.colFilter;
    renderCollection();
    return;
  }

  const buyCardBtn = e.target.closest('.shop-buy-card-btn');
  if (buyCardBtn) {
    const id = Number(buyCardBtn.dataset.buyId);
    const card = cardPool.find(c => c.id === id && c.rarity === 'Comum');
    if (!card) return;
    const price = RARITY_CONFIG['Comum'].price;
    if (state.coins < price) return;
    state.coins -= price;
    state.stats.goldSpent += price;
    state.owned[id] = (state.owned[id] || 0) + 1;
    recordCardAcquisition(card);
    saveState();
    updateHUD();
    renderShop();
    return;
  }

  const sellOneBtn = e.target.closest('.sell-one-dup-btn');
  if (sellOneBtn) {
    const id = Number(sellOneBtn.dataset.sellId);
    const card = cardPool.find(c => c.id === id);
    const normalCnt = typeof getOwnedCountForVariant === 'function' ? getOwnedCountForVariant(id, 'normal') : (state.owned[id] || 0);
    if (!card || normalCnt <= 1) return;
    const gain = (RARITY_CONFIG[card.rarity] || RARITY_CONFIG['Comum']).sell;
    state.owned[id]--;
    sanitizeCustomDeck();
    state.coins += gain;
    state.stats.dupsSold++;
    state.stats.goldEarned += gain;
    if (typeof recordMissionProgress === 'function') recordMissionProgress('shopAction', 1);
    saveState();
    updateHUD();
    renderShop();
    return;
  }

  const sellAllOneBtn = e.target.closest('.sell-all-one-btn');
  if (sellAllOneBtn) {
    const id = Number(sellAllOneBtn.dataset.sellId);
    const card = cardPool.find(c => c.id === id);
    const normalCnt = typeof getOwnedCountForVariant === 'function' ? getOwnedCountForVariant(id, 'normal') : (state.owned[id] || 0);
    if (!card || normalCnt <= 1) return;
    const extra = normalCnt - 1;
    const gain = extra * (RARITY_CONFIG[card.rarity] || RARITY_CONFIG['Comum']).sell;
    state.owned[id] = Math.max(1, (state.owned[id] || 0) - extra);
    sanitizeCustomDeck();
    state.coins += gain;
    state.stats.dupsSold += extra;
    state.stats.goldEarned += gain;
    if (typeof recordMissionProgress === 'function') recordMissionProgress('shopAction', 1);
    saveState();
    updateHUD();
    renderShop();
    return;
  }

  const tradeAddBtn = e.target.closest('.trade-add-card-btn');
  if (tradeAddBtn && typeof trade !== 'undefined' && trade.connected) {
    const tid = Number(tradeAddBtn.dataset.tid);
    const tierMeta = getTradeTierMeta(trade.myTier);
    const card = cardPool.find(c => c.id === tid);
    if (!card || trade.myOffer.length >= 5) return;
    const ownedCnt = getOwnedCountForTrade(tid, tierMeta.variant);
    const usedCnt = trade.myOffer.filter(it => it.id === tid && it.variant === tierMeta.variant).length;
    if (usedCnt >= ownedCnt) return;
    trade.myOffer.push({ id: tid, variant: tierMeta.variant, tierKey: tierMeta.key, name: card.name });
    syncMyOfferToPeer();
    return;
  }

  const tradeRemBtn = e.target.closest('[data-trade-rem]');
  if (tradeRemBtn && typeof trade !== 'undefined' && trade.connected) {
    const idx = Number(tradeRemBtn.dataset.tradeRem);
    if (idx >= 0 && idx < trade.myOffer.length) {
      trade.myOffer.splice(idx, 1);
      syncMyOfferToPeer();
    }
    return;
  }

  const bossBtn = e.target.closest('.start-boss-btn');
  if (bossBtn) {
    const boss = CAMPAIGN_BOSSES[Number(bossBtn.dataset.bossId)];
    if (boss) openPreDuelDialogue(boss);
    return;
  }

  const restartTourBtn = e.target.closest('#btn-tour-restart');
  if (restartTourBtn) {
    const diffKey = restartTourBtn.dataset.tourRestartDiff || activeTournamentDifficulty || 'normal';
    const reqIdx = typeof getTournamentDifficultyReqRank === 'function' ? getTournamentDifficultyReqRank(diffKey) : 5;
    if ((Number(state.rankedTierIdx) || 0) < reqIdx) return;
    if (typeof canRestartTournamentToday === 'function' && !canRestartTournamentToday()) {
      showFmDialog('↻ LIMITE DIÁRIO', 'Você já reiniciou o Torneio hoje. Tente novamente amanhã!', { titleColor: '#fde047' });
      return;
    }
    if (!state.tournamentStageByDiff || typeof state.tournamentStageByDiff !== 'object') {
      state.tournamentStageByDiff = { normal: 0, hard: 0, legend: 0 };
    }
    state.tournamentStageByDiff[diffKey] = 0;
    state.tournamentReplayDate = getTodayStr();
    saveState();
    renderArenaHub();
    return;
  }

  const challengeBtn = e.target.closest('.start-challenge-btn');
  if (challengeBtn) {
    const ch = ARENA_CHALLENGES.find(c => c.id === challengeBtn.dataset.challengeId);
    if (ch) startDuel('challenge', ch);
    return;
  }

  const deckSlotBtn = e.target.closest('.deck-slot-btn');
  if (deckSlotBtn) {
    const slotIdx = Number(deckSlotBtn.dataset.deckSlot);
    if (slotIdx >= 0 && slotIdx <= 2) {
      state.activeDeckSlot = slotIdx;
      const slot = ensureDeckSlots();
      const reqSize = typeof DECK_REQUIRED_SIZE !== 'undefined' ? DECK_REQUIRED_SIZE : 30;
      if (slot.cards && slot.cards.length === reqSize) state.useCustomDeck = true;
      else if (state.useCustomDeck && (!slot.cards || slot.cards.length !== reqSize)) state.useCustomDeck = false;
      saveState();
      renderDeckBuilder();
    }
    return;
  }

  const quizBtn = e.target.closest('.quiz-choice-btn');
  if (quizBtn && !quizLocked) {
    const fb = document.getElementById('quiz-feedback');
    if (state.quizLeftToday <= 0) {
      loadNextQuizQuestion();
      return;
    }
    quizLocked = true;
    state.quizLeftToday = Math.max(0, state.quizLeftToday - 1);
    const chosenId = Number(quizBtn.dataset.choiceId);
    if (chosenId === currentQuizAnswerId) {
      state.quizStreak = (state.quizStreak || 0) + 1;
      const comboGain = Math.min(100, 20 + state.quizStreak * 10);
      let dustGain = 20;
      state.coins += comboGain;
      state.stats.goldEarned += comboGain;
      state.stats.quizCorrect++;
      if (typeof recordMissionProgress === 'function') recordMissionProgress('quizCorrect', 1);
      let msg = `✓ CORRETO! +${comboGain} G • +${dustGain} Frag. (Combo x${state.quizStreak})`;
      if (state.quizStreak >= 10) {
        state.quizStreak = 0;
        if (typeof addFreePacks === 'function') {
          addFreePacks(2);
        } else {
          state.freePacksLeft = (state.freePacksLeft || 0) + 2;
        }
        dustGain += 100;
        msg = `★ PERFEITO 10/10! +${comboGain} G • +${dustGain} Frag. + 2 BOOSTERS GRÁTIS!`;
      }
      state.fusionDust = (Number(state.fusionDust) || 0) + dustGain;
      saveState();
      updateHUD();
      updateQuizBadges();
      fb.textContent = msg;
      fb.style.color = '#4ade80';
    } else {
      state.quizStreak = 0;
      saveState();
      updateQuizBadges();
      const correctCard = cardPool.find(c => c.id === currentQuizAnswerId);
      fb.textContent = `✗ Era: ${correctCard ? correctCard.name : 'Outra carta'} (Combo zerado)`;
      fb.style.color = '#f87171';
    }
    setTimeout(loadNextQuizQuestion, 1150);
    return;
  }

  if (suppressNextDuelClick) {
    suppressNextDuelClick = false;
    return;
  }

  const handEl = e.target.closest('[data-hand-idx]');
  if (handEl && duel && !duel.busy && duel.isPlayerTurn) {
    const idx = Number(handEl.dataset.handIdx);
    const now = Date.now();
    if (lastHandTapIdx === idx && (now - lastHandTapAt) < 420) {
      // Double-tap on a hand card: quick play to field (ATK / Activate Spell / Set Trap)
      // Tribute monsters open the action bar instead of silently forcing ATK!
      const tappedCard = duel.plrHand[idx];
      lastHandTapIdx = null;
      lastHandTapAt = 0;
      duel.selectedHandIdx = idx;
      duel.attackerSlotIdx = null;
      if (tappedCard && String(tappedCard.type || '').includes('Monster') && getRequiredTributes(tappedCard) > 0) {
        renderDuelBoard();
        return;
      }
      playerPlaySelectedCard('ATK');
      return;
    }
    lastHandTapIdx = idx;
    lastHandTapAt = now;
    duel.pendingEquip = null;
    duel.selectedHandIdx = duel.selectedHandIdx === idx ? null : idx;
    duel.attackerSlotIdx = null;
    renderDuelBoard();
    return;
  }

  if (e.target.closest('#btn-dialog-ok') || e.target.closest('#btn-dialog-cancel')) {
    document.getElementById('modal-dialog').classList.remove('open');
    dialogConfirmCallback = null;
    return;
  }
  if (e.target.closest('#btn-dialog-confirm')) {
    document.getElementById('modal-dialog').classList.remove('open');
    const cb = dialogConfirmCallback;
    dialogConfirmCallback = null;
    if (typeof cb === 'function') cb();
    return;
  }

  const posToggle = e.target.closest('.pos-toggle-btn');
  if (posToggle && duel && !duel.busy && duel.isPlayerTurn && !duel.pendingTribute) {
    const idx = Number(posToggle.dataset.togglePosIdx);
    const mon = duel.plrMon[idx];
    if (mon && (mon.bindTurns || 0) > 0) {
      setDuelLog(`⛓️ ${mon.card.name} está aprisionado e não pode mudar de posição (${mon.bindTurns} turno(s))!`);
      return;
    }
    if (mon && !mon.changedPos && (duel.turn === 1 || !mon.attacked)) {
      if (duel.mode === 'pvp' && pvp.role === 'guest') {
        sendPvpMsg({ kind: 'ACTION', action: { type: 'CHANGE_POS', slotIdx: idx } });
        return;
      }
      if (mon && !mon.facedown && mon.pos === 'DEF' && typeof isDragonCaptureJarActive === 'function' && isDragonCaptureJarActive() && mon.card.race === 'Dragon') {
        setDuelLog('🐉 Jarro de Captura de Dragões impede Dragões de ficarem em Ataque!');
        return;
      }
      const wasFacedown = Boolean(mon.facedown);
      mon.facedown = false;
      const jarLocksDragon = wasFacedown && typeof isDragonCaptureJarActive === 'function' && isDragonCaptureJarActive() && mon.card.race === 'Dragon';
      mon.pos = wasFacedown ? (jarLocksDragon ? 'DEF' : 'ATK') : (mon.pos === 'ATK' ? 'DEF' : 'ATK');
      mon.changedPos = true;
      if (duel.attackerSlotIdx === idx) duel.attackerSlotIdx = null;
      if (wasFacedown) {
        renderDuelBoard();
        if (typeof DuelVFX !== 'undefined' && DuelVFX.playTogglePos) DuelVFX.playTogglePos('row-plr-mon', idx);
        else if (typeof DuelVFX !== 'undefined' && DuelVFX.sfx) DuelVFX.sfx.flip();
        setDuelLog(`🔄 Invocação-Virar! ${mon.card.name} foi virado para cima em ${mon.pos}!`);
        if (checkReactiveTraps('ON_FLIP_SUMMON', 'plr', idx)) {
          if (typeof DuelVFX !== 'undefined' && DuelVFX.flushPendingTrapFx) {
            duel.busy = true;
            DuelVFX.flushPendingTrapFx().then(() => {
              if (!duel) return;
              duel.busy = false;
              if (duel.mode === 'pvp' && pvp.role === 'host') broadcastPvpState();
              checkDuelEnd();
              renderDuelBoard();
            });
            return;
          }
          if (duel.mode === 'pvp' && pvp.role === 'host') broadcastPvpState();
          checkDuelEnd();
          renderDuelBoard();
          return;
        }
        if (typeof triggerFlipEffect === 'function') {
          triggerFlipEffect(mon, 'plr');
        }
      } else {
        if (typeof DuelVFX !== 'undefined' && DuelVFX.playTogglePos) DuelVFX.playTogglePos('row-plr-mon', idx);
        setDuelLog(`${mon.card.name} mudou para posição de ${mon.pos}!`);
      }
      if (typeof applyPositionChangeMonsterEffect === 'function') {
        applyPositionChangeMonsterEffect(idx, 'plr');
      }
      if (duel.mode === 'pvp' && pvp.role === 'host') broadcastPvpState();
      checkDuelEnd();
      renderDuelBoard();
    }
    return;
  }

  const avatarPick = e.target.closest('.profile-avatar-pick');
  if (avatarPick) {
    const url = avatarPick.dataset.avatarUrl;
    const isUnlocked = avatarPick.dataset.avatarUnlocked !== '0' && (typeof isAvatarUnlocked !== 'function' || isAvatarUnlocked(url));
    if (!isUnlocked) {
      const bossName = avatarPick.dataset.avatarName || 'este duelista';
      showFmDialog('AVATAR BLOQUEADO', `Duele contra ${bossName} no Torneio para desbloquear este avatar.`);
      return;
    }
    state.avatar = url;
    saveState();
    updateHUD();
    if (typeof syncProfileToCloud === 'function') syncProfileToCloud();
    if (typeof renderAuthModal === 'function') renderAuthModal();
    if (typeof renderProfileScreen === 'function') renderProfileScreen();
    return;
  }

  const slotEl = e.target.closest('[data-slot-zone]');
  if (slotEl && duel && !duel.busy && duel.isPlayerTurn) {
    const zone = slotEl.dataset.slotZone;
    const idx = Number(slotEl.dataset.slotIdx);

    if (duel.pendingEquip) {
      const pe = duel.pendingEquip;
      const rightZone = (pe.targetSide === 'plr' && zone === 'plr-mon') || (pe.targetSide === 'opp' && zone === 'opp-mon');
      if (rightZone && pe.validIndices.includes(idx)) {
        completeEquipActivation(pe.card, pe.source, pe.sourceIdx, idx);
      } else {
        cancelPendingEquip();
      }
      return;
    }

    if (zone === 'plr-mon') {
      const mon = duel.plrMon[idx];
      if (!mon) return;

      if (duel.pendingTribute) {
        const chosen = duel.pendingTribute.chosen;
        const posInList = chosen.indexOf(idx);
        if (posInList !== -1) {
          chosen.splice(posInList, 1);
        } else {
          chosen.push(idx);
        }
        if (chosen.length >= duel.pendingTribute.needed) {
          const pt = duel.pendingTribute;
          completePlayerSummon(pt.card, pt.pos, pt.handIdx, [...pt.chosen]);
        } else {
          setDuelLog(`Tributos selecionados: ${chosen.length} / ${duel.pendingTribute.needed}`);
          renderDuelBoard();
        }
        return;
      }

      if (mon.pos !== 'ATK' || mon.attacked) {
        setDuelLog('Este monstro não pode atacar agora.');
        return;
      }
      const hasOppMons = duel.oppMon.some(Boolean);
      const canDirect = typeof canMonsterDirectAttack === 'function' && canMonsterDirectAttack(mon, 'plr');
      if (!hasOppMons) {
        executePlayerAttack(idx, null);
      } else if (canDirect && duel.attackerSlotIdx === idx) {
        executePlayerAttack(idx, null);
      } else {
        duel.attackerSlotIdx = idx;
        setDuelLog(canDirect
          ? `Toque num monstro rival OU toque novamente em ${mon.card.name} para atacar direto!`
          : `Toque no monstro rival para atacar com ${mon.card.name}!`);
        renderDuelBoard();
      }
    } else if (zone === 'opp-mon' && duel.attackerSlotIdx !== null && !duel.pendingTribute) {
      executePlayerAttack(duel.attackerSlotIdx, idx);
    } else if (zone === 'plr-st' && !duel.pendingTribute) {
      const stObj = duel.plrST[idx];
      if (!stObj) return;
      const c = stObj.card;
      if (stObj.faceup) {
        setDuelLog(`✨ ${c.name} (Armadilha Contínua) já está ativa no campo!`);
        return;
      }
      const isReactiveTrap = c.type.includes('Trap') && Number(c.id) !== 41356845 && (
        hasCardName(c, 'Mirror Force') ||
        hasCardName(c, 'Waboku') ||
        hasCardName(c, 'Trap Hole') ||
        hasCardName(c, 'Torrential') ||
        (typeof isExtendedReactiveTrap === 'function' && isExtendedReactiveTrap(c))
      );
      if (!isReactiveTrap) {
        if ((duel.plrSpellLockTurns || 0) > 0) {
          setDuelLog('❄️ Onda Fria impede ativar Magias/Armadilhas neste turno!');
          return;
        }
        if (c.type.includes('Trap') && stObj.setTurn >= duel.turn) {
          setDuelLog('Armadilhas só podem ser ativadas a partir do turno seguinte ao que foram baixadas!');
          return;
        }
        if (c.type.includes('Trap') && isJinzoOnField()) {
          setDuelLog('Jinzo em campo impede ativar Armadilhas!');
          return;
        }
        if (c.type.includes('Spell') && typeof tryStartEquipSelection === 'function') {
          if (tryStartEquipSelection(c, 'st', idx)) return;
        }
        if (typeof tryStartGraveyardReviveSelection === 'function') {
          if (tryStartGraveyardReviveSelection(c, 'st', idx)) return;
        }
        if (typeof tryStartFusionOrRitualSelection === 'function') {
          if (tryStartFusionOrRitualSelection(c, 'st', idx)) return;
        }
        if (typeof tryStartTargetTrapSelection === 'function') {
          if (tryStartTargetTrapSelection(c, idx)) return;
        }
        if (c.type.includes('Spell')) {
          const spCheck = canActivateSpell(c, 'plr');
          if (!spCheck.ok) {
            setDuelLog(spCheck.reason);
            return;
          }
        }
        if (typeof activatePlayerSetSpellOrTrap === 'function') {
          activatePlayerSetSpellOrTrap(idx);
          return;
        }
        duel.plrST[idx] = null;
        duel.plrGY.push(c);
        if (c.type.includes('Spell') && checkReactiveTraps('ON_SPELL', 'plr', 0, c)) {
          checkDuelEnd();
          renderDuelBoard();
          return;
        }
        const msg = applyCardEffect(c, 'plr');
        setDuelLog(msg);
        duelFxSpellOrTrap(c, c.type.includes('Trap'));
        if (duel.mode === 'pvp' && pvp.role === 'host') {
          broadcastPvpState({ type: 'SPELL', card: c, isTrap: c.type.includes('Trap') });
        }
        if (checkExodiaWin()) return;
        checkDuelEnd();
        renderDuelBoard();
      } else {
        setDuelLog(`${c.name} ativará automaticamente no turno rival!`);
      }
    }
    return;
  }

  // Fusion Lab controls
  const fBatch = e.target.closest('.fusion-batch-btn');
  if (fBatch) {
    const bVal = Math.max(1, Number(fBatch.dataset.fusionBatch) || 1);
    activeFusionBatch = bVal;
    fusionSelection = {};
    renderFusionLab();
    return;
  }

  const fInc = e.target.closest('.fusion-inc-btn');
  if (fInc) {
    if ((Number(activeFusionBatch) || 1) > 1) return;
    const cid = Number(fInc.dataset.fid);
    const ownedCnt = typeof getOwnedCountForVariant === 'function' ? getOwnedCountForVariant(cid, 'normal') : (state.owned[cid] || 0);
    const cur = fusionSelection[cid] || 0;
    if (cur < ownedCnt && getFusionSelectedTotal() < 5) {
      fusionSelection[cid] = cur + 1;
      renderFusionLab();
    }
    return;
  }

  const fDec = e.target.closest('.fusion-dec-btn');
  if (fDec) {
    if ((Number(activeFusionBatch) || 1) > 1) return;
    const cid = Number(fDec.dataset.fid);
    const cur = fusionSelection[cid] || 0;
    if (cur > 1) fusionSelection[cid] = cur - 1;
    else delete fusionSelection[cid];
    renderFusionLab();
    return;
  }

  const inspectFusionBtn = e.target.closest('[data-inspect-fusion-idx], [data-inspect-fusion]');
  if (inspectFusionBtn) {
    const idx = inspectFusionBtn.dataset.inspectFusionIdx != null ? Number(inspectFusionBtn.dataset.inspectFusionIdx) : 0;
    const res = (Array.isArray(lastFusionResults) && lastFusionResults[idx]) ? lastFusionResults[idx] : lastFusionResult;
    if (res && res.card) {
      openCardInspection(res.card.id, res.variant);
    }
    return;
  }

  // Deck Builder controls (supports Normal, Holo, Foil & Gold 24K variants!)
  const deckAdd = e.target.closest('.deck-add-btn');
  if (deckAdd) {
    const cid = Number(deckAdd.dataset.deckAddId);
    const variant = deckAdd.dataset.deckAddVariant || 'normal';
    sanitizeCustomDeck();
    const ownedVar = typeof getOwnedCountForVariant === 'function' ? getOwnedCountForVariant(cid, variant) : (state.owned[cid] || 0);
    const inDeckTotal = state.customDeck.filter(entry => parseDeckEntry(entry).id === cid).length;
    const inDeckVar = state.customDeck.filter(entry => {
      const p = parseDeckEntry(entry);
      return p.id === cid && p.variant === variant;
    }).length;
    const copyLimit = typeof getCardDeckCopyLimit === 'function' ? getCardDeckCopyLimit(cid) : 3;
    if (inDeckTotal >= copyLimit && copyLimit === 1) {
      showFmDialog('⚠️ CARTA LIMITADA (①)', 'Esta carta lendária é Limitada pela Banlist Clássica: máximo de 1 cópia por deck!', { titleColor: '#fde047' });
      return;
    }
    if (inDeckTotal < copyLimit && inDeckVar < ownedVar && state.customDeck.length < 30) {
      state.customDeck.push(encodeDeckEntry(cid, variant));
      state.useCustomDeck = true; // Editou manualmente -> ativa modo Deck Custom automaticamente!
      saveState();
      renderDeckBuilder();
    }
    return;
  }

  const deckRem = e.target.closest('.deck-remove-btn');
  if (deckRem) {
    const remIdx = Number(deckRem.dataset.deckRemoveIdx);
    if (remIdx >= 0 && remIdx < state.customDeck.length) {
      state.customDeck.splice(remIdx, 1);
      state.useCustomDeck = state.customDeck.length > 0;
      saveState();
      renderDeckBuilder();
    }
    return;
  }
});

// Trophies & Character Decks delegated actions
document.addEventListener('click', (e) => {
  const sealBtn = e.target.closest('.seal-deck-btn');
  if (sealBtn) {
    const deck = CHARACTER_DECKS.find(d => d.id === sealBtn.dataset.deckId);
    if (!deck || !isCharacterDeckReady(deck)) return;
    const packsWon = deck.rewardPacks || 3;
    const dustWon = typeof applyDustLevelBonus === 'function' ? applyDustLevelBonus(100) : 100;
    const xpWon = typeof addDuelistXp === 'function' ? (Number(addDuelistXp(100)) || 100) : 100;
    state.deckCompletions[deck.id] = true;
    state.fusionDust = (Number(state.fusionDust) || 0) + dustWon;
    if (typeof addFreePacksForSet === 'function') addFreePacksForSet(activeTempleSet, packsWon);
    else state.freePacksLeft = (state.freePacksLeft || 0) + packsWon;
    saveState();
    updateHUD();
    renderTrophies();
    showFmDialog('🃏 BARALHO SELADO!', `${deck.character} selado com sucesso!\n+${packsWon} Boosters · +${dustWon} Frag. · +${xpWon} XP`, { titleColor: '#fde047' });
    return;
  }

  const deckThumb = e.target.closest('[data-inspect-deck-card]');
  if (deckThumb) {
    const cid = Number(deckThumb.dataset.inspectDeckCard);
    const variant = (state.golds[cid] || 0) > 0 ? 'gold' : (state.foils[cid] || 0) > 0 ? 'foil' : (state.holos[cid] || 0) > 0 ? 'holo' : 'normal';
    openCardInspection(cid, variant, { style: 'anime' });
  }
});

const tabTrophiesBtn = document.getElementById('trophies-tab-trophies');
if (tabTrophiesBtn) tabTrophiesBtn.addEventListener('click', () => { activeTrophiesSubtab = 'trophies'; renderTrophies(); });
const tabDecksBtn = document.getElementById('trophies-tab-decks');
if (tabDecksBtn) tabDecksBtn.addEventListener('click', () => { activeTrophiesSubtab = 'decks'; renderTrophies(); });

// Filtros, Resgate e Fixar no Perfil (Troféus)
const trophiesViewEl = document.getElementById('view-trophies');
if (trophiesViewEl) {
  trophiesViewEl.addEventListener('click', (e) => {
    const fBtn = e.target.closest('[data-trophy-filter]');
    if (fBtn) {
      activeTrophyFilter = fBtn.dataset.trophyFilter || 'all';
      renderTrophies();
      return;
    }
    const claimBtn = e.target.closest('[data-claim-trophy]');
    if (claimBtn && typeof claimTrophyTier === 'function') {
      claimTrophyTier(claimBtn.dataset.claimTrophy);
      return;
    }
    if (e.target.closest('#btn-trophies-claim-all') && typeof claimAllTrophies === 'function') {
      claimAllTrophies();
      return;
    }
    const pinBtn = e.target.closest('[data-pin-trophy]');
    if (pinBtn && typeof togglePinTrophy === 'function') {
      togglePinTrophy(pinBtn.dataset.pinTrophy);
      return;
    }
  });
}

// Ações na Tela de Perfil (Cartas Favoritas, Troféus, Conta)
const profileViewEl = document.getElementById('view-profile');
if (profileViewEl) {
  profileViewEl.addEventListener('click', (e) => {
    const favSlot = e.target.closest('[data-edit-fav-slot]');
    if (favSlot && typeof openFavoriteCardPicker === 'function') {
      openFavoriteCardPicker(Number(favSlot.dataset.editFavSlot));
      return;
    }
    if (e.target.closest('[data-open-trophies]')) {
      openPalaceRoom('trophies', 'trophies:main');
      return;
    }
    if (e.target.closest('#btn-prof-lvl-bonuses')) {
      if (typeof showDuelistLevelBonusesModal === 'function') showDuelistLevelBonusesModal();
      return;
    }
    if (e.target.closest('#btn-prof-copy-code')) {
      const raw = String(state.friendCode || '');
      const formatted = typeof formatFriendCode === 'function' ? formatFriendCode(raw) : raw;
      if (raw && navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(raw).catch(() => {});
      }
      showFmDialog('CÓDIGO COPIADO', raw ? `Seu código de amizade:\n${formatted}` : 'Código disponível após concluir o cadastro na nuvem.');
      return;
    }
    if (e.target.closest('#btn-prof-open-friends')) {
      if (typeof openFriendsModal === 'function') openFriendsModal();
      return;
    }
    if (e.target.closest('#btn-prof-preview-public')) {
      if (typeof openPublicProfileModal === 'function') {
        openPublicProfileModal((typeof sbUser !== 'undefined' && sbUser) ? sbUser.id : 'self', true);
      }
      return;
    }
    if (e.target.closest('#btn-prof-open-auth')) {
      if (typeof renderAuthModal === 'function') renderAuthModal();
      const authModal = document.getElementById('modal-auth');
      if (authModal) authModal.classList.add('open');
      return;
    }
    if (e.target.closest('#btn-prof-replay-tutorial')) {
      replayYugiTutorialFromCity();
      return;
    }
  });
}

// Modal Seletor de Cartas Favoritas
const favModalEl = document.getElementById('modal-fav-picker');
if (favModalEl) {
  const closeFav = document.getElementById('btn-close-fav-picker');
  if (closeFav) closeFav.addEventListener('click', () => favModalEl.classList.remove('open'));
  favModalEl.addEventListener('click', (e) => {
    if (e.target === favModalEl) favModalEl.classList.remove('open');
    const pick = e.target.closest('[data-pick-fav-id]');
    if (pick && typeof selectFavoriteCard === 'function') {
      selectFavoriteCard(pick.dataset.pickFavId);
    }
  });
  const favSearch = document.getElementById('fav-picker-search');
  if (favSearch) {
    favSearch.addEventListener('input', () => {
      if (typeof renderFavoriteCardPickerGrid === 'function') {
        renderFavoriteCardPickerGrid(favSearch.value);
      }
    });
  }
}

// Phase 1 Slidable Tear Strip (pointerdown / pointermove / pointerup -> auto tear at 75%)
function initTearStripGesture() {
  const strip = document.getElementById('tear-top-strip');
  const beam = document.getElementById('tear-progress-beam');
  const knob = document.getElementById('tear-scissor-knob');
  let dragging = false;
  let activePointerId = null;

  const updateFromClientX = (clientX) => {
    if (!dragging || isSealTorn) return;
    const rect = strip.getBoundingClientRect();
    if (!rect.width) return;
    const ratio = (clientX - rect.left) / rect.width;
    setTearProgress(ratio);
    if (ratio >= 0.75) {
      dragging = false;
      activePointerId = null;
      triggerSealTearOff();
    }
  };

  strip.addEventListener('pointerdown', (e) => {
    if (isSealTorn) return;
    dragging = true;
    activePointerId = e.pointerId;
    beam.style.transition = 'none';
    knob.style.transition = 'none';
    if (strip.setPointerCapture) {
      try { strip.setPointerCapture(e.pointerId); } catch (err) {}
    }
    updateFromClientX(e.clientX);
  });

  strip.addEventListener('pointermove', (e) => {
    if (!dragging || e.pointerId !== activePointerId) return;
    updateFromClientX(e.clientX);
  });

  const cancelOrRelease = (e) => {
    if (!dragging || (e.pointerId !== undefined && e.pointerId !== activePointerId)) return;
    dragging = false;
    activePointerId = null;
    if (!isSealTorn) {
      beam.style.transition = 'width 0.22s ease-out';
      knob.style.transition = 'left 0.22s ease-out';
      setTearProgress(0);
    }
  };

  strip.addEventListener('pointerup', cancelOrRelease);
  strip.addEventListener('pointercancel', cancelOrRelease);
}
initTearStripGesture();

// Interactive 3D tilt on the Templo real booster pack showcase
function initTemplePackTilt() {
  const packEl = document.getElementById('booster-visual-box');
  if (!packEl) return;
  let active = false;
  const tilt = (clientX, clientY) => {
    const rect = packEl.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const nx = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
    const ny = Math.max(0, Math.min(1, (clientY - rect.top) / rect.height));
    const ry = ((nx - 0.5) * 26).toFixed(2);
    const rx = ((0.5 - ny) * 20).toFixed(2);
    packEl.style.setProperty('--rx', `${rx}deg`);
    packEl.style.setProperty('--ry', `${ry}deg`);
  };
  const reset = () => {
    active = false;
    packEl.classList.remove('is-tilting');
    packEl.style.setProperty('--rx', '0deg');
    packEl.style.setProperty('--ry', '0deg');
  };
  packEl.addEventListener('pointerdown', (e) => {
    active = true;
    packEl.classList.add('is-tilting');
    tilt(e.clientX, e.clientY);
  });
  packEl.addEventListener('pointermove', (e) => {
    if (active || e.pointerType === 'mouse') {
      packEl.classList.add('is-tilting');
      tilt(e.clientX, e.clientY);
    }
  });
  packEl.addEventListener('pointerup', reset);
  packEl.addEventListener('pointerleave', reset);
  packEl.addEventListener('pointercancel', reset);
}
initTemplePackTilt();

const openFreeBtn = document.getElementById('btn-open-free');
if (openFreeBtn) openFreeBtn.addEventListener('click', () => startBoosterOpening(true, 1));
document.getElementById('btn-buy-pack').addEventListener('click', () => startBoosterOpening(false, 1));
document.getElementById('btn-buy-pack-5').addEventListener('click', () => startBoosterOpening(false, 5));
document.getElementById('btn-buy-pack-10').addEventListener('click', () => startBoosterOpening(false, 10));
const buyDust1Btn = document.getElementById('btn-buy-pack-dust-1');
if (buyDust1Btn) buyDust1Btn.addEventListener('click', () => startBoosterOpeningWithDust(1));
const buyDust5Btn = document.getElementById('btn-buy-pack-dust-5');
if (buyDust5Btn) buyDust5Btn.addEventListener('click', () => startBoosterOpeningWithDust(5));
document.getElementById('btn-cut-pack').addEventListener('click', triggerSealTearOff);
document.getElementById('btn-next-reveal').addEventListener('click', advanceRevealWithSwipe);
document.getElementById('btn-skip-reveal').addEventListener('click', showPackSummary);
document.getElementById('btn-finish-pack').addEventListener('click', closePackOpening);

document.getElementById('shop-subtab-buy').addEventListener('click', () => { activeShopSubtab = 'buy'; renderShop(); });
document.getElementById('shop-subtab-sell').addEventListener('click', () => { activeShopSubtab = 'sell'; renderShop(); });
document.getElementById('shop-subtab-fusion').addEventListener('click', () => { activeShopSubtab = 'fusion'; renderShop(); });
document.getElementById('shop-subtab-trade').addEventListener('click', () => { activeShopSubtab = 'trade'; renderShop(); });
document.getElementById('shop-set-filter').addEventListener('change', renderShop);
document.getElementById('shop-search-input').addEventListener('input', renderShop);
document.getElementById('fusion-rarity-select').addEventListener('change', () => { fusionSelection = {}; renderFusionLab(); });
document.getElementById('btn-fusion-auto').addEventListener('click', autoSelectFusionCards);
document.getElementById('btn-fusion-clear').addEventListener('click', () => { fusionSelection = {}; renderFusionLab(); });
document.getElementById('btn-fusion-execute').addEventListener('click', executeFusion);

document.getElementById('btn-trade-create').addEventListener('click', () => {
  if (typeof tradeCreateRoom === 'function') tradeCreateRoom();
});
document.getElementById('btn-trade-join').addEventListener('click', () => {
  const code = document.getElementById('trade-room-input').value || '';
  if (typeof tradeJoinRoom === 'function') tradeJoinRoom(code);
});
document.getElementById('btn-trade-copy').addEventListener('click', () => {
  if (typeof trade === 'undefined' || !trade.roomCode) return;
  if (navigator.clipboard) navigator.clipboard.writeText(trade.roomCode).catch(() => {});
  setTradeStatus(`Código ${trade.roomCode} copiado! Mande pro seu amigo.`, '#4ade80');
});
document.getElementById('btn-trade-cancel').addEventListener('click', () => {
  if (typeof leaveTradeRoom === 'function') leaveTradeRoom(false);
});
document.getElementById('btn-trade-leave').addEventListener('click', () => {
  if (typeof leaveTradeRoom === 'function') leaveTradeRoom(false);
});
document.getElementById('trade-tier-select').addEventListener('change', (e) => {
  if (typeof trade === 'undefined') return;
  trade.myTier = e.target.value || 'Comum';
  renderTradePanel();
});
document.getElementById('btn-trade-confirm').addEventListener('click', () => {
  if (typeof trade === 'undefined' || !trade.connected) return;
  if (!trade.myReady) {
    const check = canCommitMyTradeOffer();
    if (!check.ok) {
      showFmDialog('⚠️ TROCA INDISPONÍVEL', check.reason, { titleColor: '#f87171' });
      return;
    }
  }
  trade.myReady = !trade.myReady;
  sendTradeMsg({ kind: 'READY', ready: trade.myReady });
  renderTradePanel();
  if (trade.myReady && trade.peerReady) {
    executeLocalTradeSwap();
  }
});

document.getElementById('btn-sell-all-dups').addEventListener('click', () => {
  let sold = 0;
  let gain = 0;
  const seenSellAll = new Set();
  cardPool.forEach(card => {
    if (seenSellAll.has(card.id)) return;
    seenSellAll.add(card.id);
    const normalCnt = typeof getOwnedCountForVariant === 'function' ? getOwnedCountForVariant(card.id, 'normal') : (state.owned[card.id] || 0);
    if (normalCnt > 1) {
      const extra = normalCnt - 1;
      const unit = (RARITY_CONFIG[card.rarity] || RARITY_CONFIG['Comum']).sell;
      state.owned[card.id] = Math.max(1, (state.owned[card.id] || 0) - extra);
      sold += extra;
      gain += extra * unit;
    }
  });
  if (sold > 0) {
    sanitizeCustomDeck();
    state.coins += gain;
    state.stats.dupsSold += sold;
    state.stats.goldEarned += gain;
    if (typeof recordMissionProgress === 'function') recordMissionProgress('shopAction', 1);
    saveState();
    updateHUD();
    renderShop();
  }
});

document.getElementById('arena-tab-campaign').addEventListener('click', () => { activeArenaTab = 'campaign'; renderArenaHub(); });
document.getElementById('arena-tab-challenges').addEventListener('click', () => { activeArenaTab = 'challenges'; renderArenaHub(); });
document.getElementById('arena-tab-ranked').addEventListener('click', () => { activeArenaTab = 'ranked'; renderArenaHub(); });
document.getElementById('arena-tab-pvp').addEventListener('click', () => { activeArenaTab = 'pvp'; renderArenaHub(); if (typeof updatePvpLobbyUI === 'function') updatePvpLobbyUI(); });
document.getElementById('arena-tab-quiz').addEventListener('click', () => { activeArenaTab = 'quiz'; renderArenaHub(); });
document.getElementById('btn-start-ranked').addEventListener('click', () => startDuel('ranked', null));

document.getElementById('btn-pvp-create').addEventListener('click', () => {
  if (typeof pvpCreateRoom === 'function') pvpCreateRoom();
});
document.getElementById('btn-pvp-join').addEventListener('click', () => {
  const code = document.getElementById('pvp-room-input').value;
  if (typeof pvpJoinRoom === 'function') pvpJoinRoom(code);
});
document.getElementById('btn-pvp-copy').addEventListener('click', () => {
  if (pvp && pvp.roomCode && navigator.clipboard) {
    navigator.clipboard.writeText(pvp.roomCode);
    setPvpStatus(`Código ${pvp.roomCode} copiado! Mande no WhatsApp pro seu amigo.`, '#4ade80');
  }
});
document.getElementById('btn-pvp-cancel').addEventListener('click', () => {
  if (typeof leavePvpRoom === 'function') leavePvpRoom(false);
});

document.getElementById('deck-name-input').addEventListener('input', (e) => {
  const activeSlot = ensureDeckSlots();
  activeSlot.name = (e.target.value || '').slice(0, 20) || `Deck ${state.activeDeckSlot + 1}`;
  saveState();
  const activeBtn = document.querySelector(`.deck-slot-btn[data-deck-slot="${state.activeDeckSlot}"] span`);
  if (activeBtn) activeBtn.textContent = activeSlot.name;
});

document.getElementById('btn-deck-toggle-mode').addEventListener('click', () => {
  sanitizeCustomDeck();
  const reqSize = typeof DECK_REQUIRED_SIZE !== 'undefined' ? DECK_REQUIRED_SIZE : 30;
  if (!state.useCustomDeck && state.customDeck.length !== reqSize) {
    showFmDialog('DECK INCOMPLETO', `Seu deck personalizado precisa ter exatamente ${reqSize} cartas (ou clique em ⚡ MONTAR AUTO) antes de ativá-lo.`);
    return;
  }
  state.useCustomDeck = !state.useCustomDeck;
  saveState();
  renderDeckBuilder();
});
document.getElementById('btn-deck-autofill').addEventListener('click', autoFillCustomDeck);
document.getElementById('btn-deck-clear').addEventListener('click', () => {
  const activeSlot = ensureDeckSlots();
  activeSlot.cards = [];
  state.customDeck = activeSlot.cards;
  state.useCustomDeck = false;
  saveState();
  renderDeckBuilder();
});
document.getElementById('deck-builder-search').addEventListener('input', renderDeckBuilder);
document.getElementById('deck-builder-filter').addEventListener('change', renderDeckBuilder);
document.getElementById('deck-builder-attr').addEventListener('change', renderDeckBuilder);
document.getElementById('deck-builder-sort').addEventListener('change', renderDeckBuilder);
document.getElementById('deck-builder-stars').addEventListener('change', renderDeckBuilder);
document.getElementById('deck-builder-atk').addEventListener('change', renderDeckBuilder);
document.getElementById('deck-builder-def').addEventListener('change', renderDeckBuilder);

const btnDeckToggleAuto = document.getElementById('btn-deck-toggle-auto');
const deckAutoDrawer = document.getElementById('deck-auto-drawer');
const btnDeckToggleFilters = document.getElementById('btn-deck-toggle-filters');
const deckFiltersDrawer = document.getElementById('deck-filters-drawer');
const btnDeckResetFilters = document.getElementById('btn-deck-reset-filters');
const btnDeckToggleStrip = document.getElementById('btn-deck-toggle-strip');
const deckStripPanel = document.getElementById('deck-strip-panel');

if (btnDeckToggleAuto && deckAutoDrawer) {
  btnDeckToggleAuto.addEventListener('click', () => {
    const willOpen = !deckAutoDrawer.classList.contains('is-open');
    deckAutoDrawer.classList.toggle('is-open', willOpen);
    btnDeckToggleAuto.classList.toggle('is-active', willOpen);
    if (willOpen && deckFiltersDrawer && btnDeckToggleFilters) {
      deckFiltersDrawer.classList.remove('is-open');
      btnDeckToggleFilters.classList.remove('is-active');
    }
  });
}
if (btnDeckToggleFilters && deckFiltersDrawer) {
  btnDeckToggleFilters.addEventListener('click', () => {
    const willOpen = !deckFiltersDrawer.classList.contains('is-open');
    deckFiltersDrawer.classList.toggle('is-open', willOpen);
    btnDeckToggleFilters.classList.toggle('is-active', willOpen);
    if (willOpen && deckAutoDrawer && btnDeckToggleAuto) {
      deckAutoDrawer.classList.remove('is-open');
      btnDeckToggleAuto.classList.remove('is-active');
    }
  });
}
if (btnDeckResetFilters) {
  btnDeckResetFilters.addEventListener('click', () => {
    const s = document.getElementById('deck-builder-search');
    const fType = document.getElementById('deck-builder-filter');
    const fAttr = document.getElementById('deck-builder-attr');
    const fSort = document.getElementById('deck-builder-sort');
    const fStars = document.getElementById('deck-builder-stars');
    const fAtk = document.getElementById('deck-builder-atk');
    const fDef = document.getElementById('deck-builder-def');
    if (s) s.value = '';
    if (fType) fType.value = 'ALL';
    if (fAttr) fAttr.value = 'ALL';
    if (fSort) fSort.value = 'DEFAULT';
    if (fStars) fStars.value = 'ALL';
    if (fAtk) fAtk.value = 'ALL';
    if (fDef) fDef.value = 'ALL';
    renderDeckBuilder();
  });
}
if (btnDeckToggleStrip && deckStripPanel) {
  btnDeckToggleStrip.addEventListener('click', () => {
    const collapsed = deckStripPanel.classList.toggle('is-collapsed');
    btnDeckToggleStrip.textContent = collapsed ? '▸' : '▾';
  });
}

document.getElementById('btn-duel-summon-atk').addEventListener('click', () => {
  if (!duel || duel.busy) return;
  if (duel.pendingTribute) {
    duel.pendingTribute.pos = 'ATK';
    const rem = Math.max(0, duel.pendingTribute.needed - duel.pendingTribute.chosen.length);
    setDuelLog(`Toque em ${rem} monstro(s) seu(s) para sacrificar e invocar ${duel.pendingTribute.card.name} em ATK!`);
    renderDuelBoard();
    return;
  }
  playerPlaySelectedCard('ATK');
});
document.getElementById('btn-duel-summon-def').addEventListener('click', () => {
  if (!duel || duel.busy) return;
  if (duel.pendingTribute) {
    duel.pendingTribute.pos = 'DEF';
    const rem = Math.max(0, duel.pendingTribute.needed - duel.pendingTribute.chosen.length);
    setDuelLog(`Toque em ${rem} monstro(s) seu(s) para sacrificar e baixar ${duel.pendingTribute.card.name} em DEF!`);
    renderDuelBoard();
    return;
  }
  playerPlaySelectedCard('DEF');
});
document.getElementById('btn-duel-discard').addEventListener('click', () => { if (!duel || duel.busy) return; playerDiscardSelectedCard(); });
const cancelSelBtn = document.getElementById('btn-duel-cancel-sel');
if (cancelSelBtn) {
  cancelSelBtn.addEventListener('click', () => {
    if (!duel || duel.busy) return;
    duel.selectedHandIdx = null;
    renderDuelBoard();
  });
}
document.getElementById('btn-duel-battle').addEventListener('click', () => {
  if (!duel || !duel.isPlayerTurn || duel.busy) return;
  if (duel.pendingEquip) {
    duel.pendingEquip = null;
    setDuelLog('Seleção de equipamento cancelada.');
    renderDuelBoard();
  } else if (duel.pendingTribute) {
    duel.pendingTribute = null;
    setDuelLog('Invocação com tributo cancelada.');
    renderDuelBoard();
  } else if (duel.attackerSlotIdx !== null) {
    duel.attackerSlotIdx = null;
    setDuelLog('Ataque cancelado.');
    renderDuelBoard();
  } else if (!duel.infiniteHand && duel.plrHand.length > MAX_END_HAND_SIZE) {
    const excess = duel.plrHand.length - MAX_END_HAND_SIZE;
    setDuelLog(`Fase Final: descarte ${excess} carta(s) da mão (máx. ${MAX_END_HAND_SIZE}) antes de passar o turno!`);
    return;
  } else if (duel.mode === 'pvp') {
    if (pvp.role === 'host') hostEndTurn('plr');
    else sendPvpMsg({ kind: 'ACTION', action: { type: 'END_TURN' } });
  } else {
    runTacticalAITurn();
  }
});
document.getElementById('btn-duel-surrender').addEventListener('click', () => {
  const menuPop = document.getElementById('duel-menu-popover');
  if (menuPop) menuPop.classList.remove('open');
  if (!duel) {
    renderArenaHub();
    return;
  }
  showFmDialog('🏳️ RENDER-SE', 'Deseja desistir deste duelo? Contará como derrota.', {
    titleColor: '#f87171',
    confirm: true,
    onConfirm: () => {
      if (!duel) return;
      if (duel.mode === 'pvp' && pvp.role === 'guest') {
        sendPvpMsg({ kind: 'ACTION', action: { type: 'SURRENDER' } });
        finishPvpDuel(false, 'Você desistiu do duelo PvP.');
        return;
      }
      duel.plrLP = 0;
      duel.endReason = 'Você desistiu do duelo.';
      checkDuelEnd();
    }
  });
});

document.getElementById('btn-export-json').addEventListener('click', () => {
  const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `ygo-tcg-save-${getTodayStr()}.json`;
  a.click();
  URL.revokeObjectURL(url);
});

document.getElementById('btn-copy-save').addEventListener('click', () => {
  const str = JSON.stringify(state);
  document.getElementById('save-code-box').value = str;
  if (navigator.clipboard) navigator.clipboard.writeText(str);
  showFmDialog('💾 SAVE COPIADO', 'O código JSON do seu progresso foi copiado para a área de transferência.');
});

document.getElementById('btn-import-text').addEventListener('click', () => {
  try {
    const parsed = JSON.parse(document.getElementById('save-code-box').value);
    state = normalizeStateObject(parsed);
    saveState();
    renderAllViews();
    showFmDialog('💾 SAVE IMPORTADO', 'Seu progresso foi restaurado com sucesso!', { titleColor: '#4ade80' });
  } catch (e) {
    showFmDialog('ERRO NO SAVE', 'O código JSON informado é inválido.', { titleColor: '#f87171' });
  }
});

document.getElementById('input-import-file').addEventListener('change', (e) => {
  const file = e.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = () => {
    try {
      const parsed = JSON.parse(reader.result);
      state = normalizeStateObject(parsed);
      saveState();
      renderAllViews();
      showFmDialog('💾 SAVE CARREGADO', 'Arquivo de save importado com sucesso!', { titleColor: '#4ade80' });
    } catch (err) {
      showFmDialog('ERRO NO ARQUIVO', 'O arquivo selecionado não é um save válido.', { titleColor: '#f87171' });
    }
  };
  reader.readAsText(file);
});

document.getElementById('btn-reset-save').addEventListener('click', () => {
  showFmDialog('⚠️ APAGAR PROGRESSO', 'Tem certeza que deseja apagar todo o seu progresso?', {
    titleColor: '#f87171',
    confirm: true,
    onConfirm: () => {
      try { localStorage.removeItem(SAVE_KEY); } catch (e) {}
      if (typeof logUserEvent === 'function') logUserEvent('progress_reset', { preservedLogs: true });
      const wasLoggedIn = Boolean(state.loggedIn || (typeof sbUser !== 'undefined' && sbUser));
      const prevUserId = (typeof sbUser !== 'undefined' && sbUser && sbUser.id) ? sbUser.id : (state.lastUserId || null);
      const prevName = state.username || 'Duelista';
      const prevAv = state.avatar || '';
      state = createDefaultState();
      if (wasLoggedIn && prevUserId) {
        state.loggedIn = true;
        state.lastUserId = prevUserId;
        if (prevName) state.username = prevName;
        if (prevAv) state.avatar = prevAv;
      }
      state.resetAt = Date.now();
      duel = null;
      fusionSelection = {};
      lastFusionResult = null;
      saveState();
      if (typeof syncSaveToCloudNow === 'function' && wasLoggedIn) syncSaveToCloudNow();
      renderAllViews();
      document.getElementById('modal-save').classList.remove('open');
      showFmDialog('PROGRESSO REINICIADO', 'Todo o progresso foi apagado com sucesso.');
    }
  });
});

document.querySelectorAll('.debug-gold-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    state.coins += Number(btn.dataset.add);
    saveState();
    updateHUD();
  });
});

document.getElementById('btn-debug-refill-packs').addEventListener('click', () => {
  if (typeof setFreePacksLeft === 'function') setFreePacksLeft(FREE_PACK_MAX);
  else state.freePacksLeft = FREE_PACK_MAX;
  saveState();
  updateHUD();
});

document.getElementById('btn-debug-refill-energy').addEventListener('click', () => {
  state.energy = Math.max(Number(state.energy) || 0, ENERGY_MAX);
  state.energyUpdatedAt = Date.now();
  saveState();
  updateHUD();
});

document.getElementById('btn-debug-complete-all').addEventListener('click', () => {
  let addedBase = 0;
  let addedSpecial = 0;
  const seenBase = new Set();

  cardPool.forEach(c => {
    if (!seenBase.has(c.id)) {
      seenBase.add(c.id);
      if ((state.owned[c.id] || 0) < 1) {
        state.owned[c.id] = 1;
        recordCardAcquisition(c);
        addedBase++;
      }
    }
    if (c.rarity === 'Ultra Rara' && (state.holos[c.id] || 0) < 1) {
      state.holos[c.id] = 1;
      addedSpecial++;
    }
    if (c.rarity === 'Secreta Rara' && (state.foils[c.id] || 0) < 1) {
      state.foils[c.id] = 1;
      addedSpecial++;
    }
  });

  SETS_META.forEach(s => {
    getGoldCardsForSet(s.code).forEach(c => {
      if ((state.golds[c.id] || 0) < 1) {
        state.golds[c.id] = 1;
        addedSpecial++;
      }
    });
  });

  saveState();
  renderAllViews();
  if (document.getElementById('view-arena').classList.contains('active')) {
    renderArenaHub();
  }
  document.getElementById('modal-debug').classList.remove('open');
  showFmDialog(
    '📚 COLEÇÕES COMPLETAS!',
    `Todas as coleções sincronizadas foram desbloqueadas!\n+${addedBase} cartas base e +${addedSpecial} edições especiais (Holo/Foil/Gold 24K).`,
    { titleColor: '#4ade80' }
  );
});

document.getElementById('debug-holo-slider').addEventListener('input', (e) => {
  state.rates.holo = Number(e.target.value);
  saveState();
  updateHUD();
});

document.getElementById('debug-foil-slider').addEventListener('input', (e) => {
  state.rates.foil = Number(e.target.value);
  saveState();
  updateHUD();
});

document.getElementById('debug-gold-slider').addEventListener('input', (e) => {
  state.rates.gold = Number(e.target.value);
  saveState();
  updateHUD();
});

document.getElementById('debug-lucky-slider').addEventListener('input', (e) => {
  state.rates.luckyPack = Number(e.target.value);
  saveState();
  updateHUD();
});

document.getElementById('btn-debug-reset-rates').addEventListener('click', () => {
  state.rates.holo = 3.5;
  state.rates.foil = 1.5;
  state.rates.gold = 0.3;
  state.rates.luckyPack = 0.2;
  saveState();
  updateHUD();
});

document.getElementById('btn-debug-reset-progress').addEventListener('click', () => {
  showFmDialog('🛠️ RESETAR PROGRESSO', 'Tem certeza que deseja resetar todo o progresso do jogo?', {
    titleColor: '#f87171',
    confirm: true,
    onConfirm: () => {
      try { localStorage.removeItem(SAVE_KEY); } catch (e) {}
      if (typeof logUserEvent === 'function') logUserEvent('progress_reset', { preservedLogs: true });
      const prevDebugUnlocked = Boolean(state.debugUnlocked);
      const prevLoggedIn = Boolean(state.loggedIn);
      const prevLastUserId = state.lastUserId || null;
      const prevUsername = state.username || 'Duelista';
      const prevAvatar = state.avatar || '';
      state = createDefaultState();
      state.debugUnlocked = prevDebugUnlocked;
      state.loggedIn = prevLoggedIn;
      if (prevLastUserId) state.lastUserId = prevLastUserId;
      if (prevLoggedIn && prevUsername) state.username = prevUsername;
      if (prevLoggedIn && prevAvatar) state.avatar = prevAvatar;
      state.resetAt = Date.now();
      duel = null;
      fusionSelection = {};
      lastFusionResult = null;
      saveState();
      if (typeof syncSaveToCloudNow === 'function' && prevLoggedIn) syncSaveToCloudNow();
      renderAllViews();
      if (typeof syncDebugMenuVisibility === 'function') syncDebugMenuVisibility();
      if (document.getElementById('view-arena').classList.contains('active')) {
        renderArenaHub();
      }
      document.getElementById('modal-debug').classList.remove('open');
      showFmDialog('PROGRESSO RESETADO', 'Todo o progresso foi restaurado ao estado inicial!', { titleColor: '#4ade80' });
    }
  });
});

// Painel de conta logada (#modal-auth) & termos
const btnOpenAuthGate = document.getElementById('btn-open-auth-gate');
if (btnOpenAuthGate) {
  btnOpenAuthGate.addEventListener('click', () => {
    const authModal = document.getElementById('modal-auth');
    if (authModal) authModal.classList.remove('open');
    if (typeof openAuthGate === 'function') openAuthGate('login');
  });
}

const btnModalCopyCode = document.getElementById('btn-modal-copy-code');
if (btnModalCopyCode) {
  btnModalCopyCode.addEventListener('click', () => {
    const raw = String(state.friendCode || '');
    const formatted = typeof formatFriendCode === 'function' ? formatFriendCode(raw) : raw;
    if (raw && navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(raw).catch(() => {});
    }
    setAuthFeedback(raw ? `Código copiado: ${formatted}` : 'Código indisponível.', !raw);
  });
}

const btnProfileSave = document.getElementById('btn-profile-save');
if (btnProfileSave) {
  btnProfileSave.addEventListener('click', async () => {
    const uname = (document.getElementById('profile-username-input').value || '').trim().slice(0, 18);
    if (!uname) return;
    btnProfileSave.disabled = true;
    if (typeof updateDuelistNick === 'function') {
      const res = await updateDuelistNick(uname);
      btnProfileSave.disabled = false;
      setAuthFeedback(res.ok ? 'Nick atualizado!' : (res.error || 'Erro ao salvar.'), !res.ok);
    } else {
      state.username = uname;
      saveState();
      updateHUD();
      await syncProfileToCloud();
      btnProfileSave.disabled = false;
      setAuthFeedback('Perfil atualizado!', false);
    }
  });
}

const btnAuthLogoff = document.getElementById('btn-auth-logoff');
if (btnAuthLogoff) {
  btnAuthLogoff.addEventListener('click', () => {
    supabaseSignOut();
  });
}

// Clique nos 5 slots visuais da Fusão para remover carta selecionada
const fusionVisualSlots = document.getElementById('fusion-visual-slots');
if (fusionVisualSlots) {
  fusionVisualSlots.addEventListener('click', (e) => {
    const slot = e.target.closest('[data-remove-fusion-id]');
    if (!slot) return;
    const cid = Number(slot.dataset.removeFusionId);
    if (cid && fusionSelection[cid] > 0) {
      fusionSelection[cid]--;
      if (fusionSelection[cid] <= 0) delete fusionSelection[cid];
      renderFusionLab();
    }
  });
}

// Botão ? de custos em Fragmentos na tela de Troca
const btnTradeCostsHelp = document.getElementById('btn-trade-costs-help');
if (btnTradeCostsHelp) {
  btnTradeCostsHelp.addEventListener('click', () => {
    if (typeof startYugiTutorial === 'function') {
      startYugiTutorial('help_trade', true);
      return;
    }
    const modal = document.getElementById('modal-trade-costs');
    if (modal) modal.classList.add('open');
  });
}

// Seletor das 3 dificuldades do Torneio Mundial
const tourDiffBar = document.getElementById('tour-diff-bar');
if (tourDiffBar) {
  tourDiffBar.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-tour-diff]');
    if (!btn) return;
    activeTournamentDifficulty = btn.dataset.tourDiff || 'normal';
    renderArenaHub();
  });
}

// Botões ? de ajuda da Arena (Torneio, Ranqueada e PvP Privado) + atalho Trocar Deck
const btnTourHelp = document.getElementById('btn-tour-help');
if (btnTourHelp) {
  btnTourHelp.addEventListener('click', () => {
    if (typeof showFmDialog === 'function') {
      showFmDialog(
        '🏆 TORNEIO DO MILÊNIO',
        'Enfrente os 11 duelistas oficiais em sequência, do início até o Yami Yugi (8.000 LP · Sem limite de DP · 1⚡ por duelo).\n\n• Ranque mínimo por nível:\n  Normal: Campeão (1x)\n  Avançado: Lenda (1.4x)\n  Difícil: Mestre dos Duelistas (1.8x)\n\n• Ao concluir um nível, você pode usar "Refazer Torneio" 1x por dia, recomeçando do Joey Wheeler.\n• 1ª vitória em cada nível: recompensa cheia + 100% drop + Prêmio de Campeão.\n• Replays diários: recompensas reduzidas + 25% drop + 1 Booster ao zerar.',
        { titleColor: '#f3c85c' }
      );
    }
  });
}

const HUD_RESOURCE_INFO = {
  energy: {
    title: '⚡ ENERGIA',
    color: '#7dd3fc',
    body: 'Usada para duelar na Ranqueada e no Torneio.\n\n• Recarrega +1 a cada 5 minutos (máx. 10)\n• Duelos Privados e Quiz não gastam Energia'
  },
  gold: {
    title: '🪙 OURO',
    color: '#f3c85c',
    body: 'Moeda principal para comprar Boosters e cartas comuns na Loja.\n\n• Como obter: vitórias em duelos, Quiz do Faraó, Missões, Troféus e venda de cartas repetidas'
  },
  fragments: {
    title: 'FRAGMENTOS DO MILÊNIO',
    color: '#f5d0fe',
    body: 'Recurso especial usado no Laboratório de Fusão, na Troca de Cartas e para trocar por Boosters (a partir do Nv. 20).\n\n• Como obter: Ranqueada, Torneio, Duelo Privado, Quiz do Faraó, Missões e Troféus'
  }
};

const topHudEl = document.getElementById('top-hud');
if (topHudEl) {
  topHudEl.addEventListener('click', (e) => {
    const pill = e.target.closest('[data-hud-info]');
    if (!pill) return;
    const info = HUD_RESOURCE_INFO[pill.dataset.hudInfo];
    if (!info || typeof showFmDialog !== 'function') return;
    e.stopPropagation();
    const dd = document.getElementById('top-dropdown-menu');
    if (dd) dd.classList.remove('open');
    showFmDialog(info.title, info.body, { titleColor: info.color });
  });
}

const btnRankedHelp = document.getElementById('btn-ranked-help');
if (btnRankedHelp) {
  btnRankedHelp.addEventListener('click', () => {
    if (typeof showFmDialog === 'function') {
      showFmDialog(
        '⚔️ REGRAS DA RANQUEADA',
        '• 8.000 LP · Deck de 30 cartas\n• 1 Invocação-Normal/turno (★1–4 livre · ★5–6: 1 Tributo · ★7+: 2 Tributos)\n• +1 Invocação Auxiliar/turno para Monstros Normais com < 1.000 ATK!\n• Limite de 6 cartas na Fase Final\n\nPontos: Vitória +1 · Derrota -1 (5 pontos sobe de liga).\nQueda: com 0 pontos, 3 derrotas descem 1 liga.',
        { titleColor: '#f3c85c' }
      );
    }
  });
}

const btnPvpHelp = document.getElementById('btn-pvp-help');
if (btnPvpHelp) {
  btnPvpHelp.addEventListener('click', () => {
    if (typeof showFmDialog === 'function') {
      showFmDialog(
        '⚔️ DUELO PRIVADO 1v1',
        '• 8.000 LP · Regras oficiais com seu Deck ativo\n• Sem custo de Energia ⚡\n• Vitória rende +250 G e ✨ +50 Fragmentos do Milênio!',
        { titleColor: '#f3c85c' }
      );
    }
  });
}

const btnRankedQuickDeck = document.getElementById('btn-ranked-quick-deck');
if (btnRankedQuickDeck) {
  btnRankedQuickDeck.addEventListener('click', () => {
    openPalaceRoom('arena', 'arena:deck');
  });
}

// Botão ? de ajuda na Fusão (como ganhar Pó de Fusão)
const btnFusionHelp = document.getElementById('btn-fusion-help');
if (btnFusionHelp) {
  btnFusionHelp.addEventListener('click', () => {
    if (typeof startYugiTutorial === 'function') {
      startYugiTutorial('help_fusion', true);
      return;
    }
    if (typeof showFmDialog === 'function') {
      showFmDialog(
        '⚗️ LABORATÓRIO DE FUSÃO',
        'Combine 5 cartas da mesma raridade + Fragmentos do Milênio para criar 1 carta de raridade superior.\n\nNo modo 2x / 3x / 5x / 10x, apenas cópias normais repetidas são usadas (mantendo ao menos 1 cópia e protegendo Holo/Foil/Gold).\n\n✨ Como ganhar Fragmentos do Milênio:\n• Vencendo duelos na Arena PvP / Ranqueada\n• Acertando perguntas no Quiz do Faraó (Café)',
        { titleColor: '#f3c85c' }
      );
    }
  });
}

function replayYugiTutorialFromCity() {
  document.querySelectorAll('.fm-modal-backdrop').forEach(m => m.classList.remove('open'));
  if (typeof resetYugiTutorialProgress === 'function') resetYugiTutorialProgress();
  if (typeof closeModernInterior === 'function') closeModernInterior();
  if (typeof switchTab === 'function') switchTab('hub');
  setTimeout(() => {
    if (typeof startYugiTutorial === 'function') startYugiTutorial('city', true);
  }, 420);
}

// Sequência de Intro (1. Estúdio RB Gaming -> 2. Aviso Legal & Créditos -> 3. Tela Inicial)
(function initIntroSequence() {
  const introEl = document.getElementById('intro-sequence-overlay');
  const stageStudio = document.getElementById('intro-stage-studio');
  const stageCredits = document.getElementById('intro-stage-credits');
  if (!introEl || !stageStudio || !stageCredits) return;

  let stage = 0; // 0 = studio, 1 = credits, 2 = done
  let timerId = null;

  const scheduleNext = (ms, fn) => {
    if (timerId) clearTimeout(timerId);
    timerId = setTimeout(fn, ms);
  };

  const finishIntro = () => {
    if (stage >= 2) return;
    stage = 2;
    if (timerId) clearTimeout(timerId);
    timerId = null;
    introEl.classList.add('leaving');
    setTimeout(() => {
      introEl.classList.add('gone');
    }, 600);
  };

  const goToCredits = () => {
    if (stage >= 1) return;
    stage = 1;
    stageStudio.classList.remove('active');
    stageCredits.classList.add('active');
    scheduleNext(3000, finishIntro);
  };

  // Automatic 3s transition for each intro screen (no tap-to-skip)
  scheduleNext(3000, goToCredits);

  window.skipIntroSequenceOnce = () => {
    if (timerId) clearTimeout(timerId);
    timerId = null;
    stage = 2;
    introEl.classList.add('gone');
  };

  introEl.addEventListener('click', (e) => {
    e.stopPropagation();
    if (typeof AudioEngine !== 'undefined') AudioEngine.playTrack('title');
  });
})();

// Auth Gate suspenso sobre a Tela Título + helpers globais
let _agCurrentScreen = 'login';
let _agRegAvatar = 'assets/avatars/default.jpg';
let _agGAvatar = 'assets/avatars/default.jpg';
let _agResendSec = 0;
let _agResendTimer = null;
let _splashDismissed = false;
let _splashFxRaf = null;

function setAuthGateFeedback(msg, isOk = false) {
  const el = document.getElementById('ag-feedback');
  if (!el) return;
  if (!msg) {
    el.style.display = 'none';
    el.textContent = '';
    el.classList.remove('is-ok');
    return;
  }
  el.style.display = 'block';
  el.textContent = msg;
  el.classList.toggle('is-ok', Boolean(isOk));
}

function setAuthGateScreen(screenKey) {
  _agCurrentScreen = screenKey || 'login';
  document.querySelectorAll('#auth-gate-overlay .ag-screen').forEach(s => {
    s.classList.toggle('active', s.dataset.agScreen === _agCurrentScreen);
  });
  const wrap = document.getElementById('ag-card-wrap');
  if (wrap) wrap.scrollTop = 0;
  setAuthGateFeedback('');

  if (_agCurrentScreen === 'google-onboard' && sbUser) {
    const mailEl = document.getElementById('ag-google-email');
    if (mailEl) mailEl.textContent = sbUser.email || 'conta@gmail.com';
  }
  if ((_agCurrentScreen === 'login' || _agCurrentScreen === 'register') && typeof initGoogleIdentityButtons === 'function') {
    setTimeout(() => initGoogleIdentityButtons(false), 0);
  }
}

function openAuthGate(screenKey = 'login') {
  const splash = document.getElementById('title-splash-overlay');
  const gate = document.getElementById('auth-gate-overlay');
  const intro = document.getElementById('intro-sequence-overlay');
  if (intro && !intro.classList.contains('gone')) {
    intro.classList.add('gone');
  }
  _splashDismissed = false;
  if (splash) {
    splash.classList.remove('gone', 'leaving');
    splash.classList.add('auth-suspended');
  }
  if (gate) {
    gate.classList.add('open');
    setAuthGateScreen(screenKey);
  }
  if (typeof initGoogleIdentityButtons === 'function') {
    initGoogleIdentityButtons(false);
  }
  if (typeof window._startTitleSplashFx === 'function') {
    window._startTitleSplashFx();
  }
}

function enterCityAfterAuth() {
  const splash = document.getElementById('title-splash-overlay');
  const gate = document.getElementById('auth-gate-overlay');
  const intro = document.getElementById('intro-sequence-overlay');
  if (intro) intro.classList.add('gone');
  if (gate) gate.classList.remove('open');
  _splashDismissed = true;
  if (_splashFxRaf) cancelAnimationFrame(_splashFxRaf);
  if (typeof AudioEngine !== 'undefined') AudioEngine.playTrack('city');
  if (splash) {
    splash.classList.remove('auth-suspended');
    splash.classList.add('leaving');
    setTimeout(() => {
      splash.classList.add('gone');
      if (typeof renderAllViews === 'function') renderAllViews();
      if (typeof maybeStartYugiTutorial === 'function') {
        maybeStartYugiTutorial('city', 420);
      }
    }, 260);
  }
}

(function initAuthGateAndTerms() {
  const gate = document.getElementById('auth-gate-overlay');
  const termsModal = document.getElementById('modal-terms');

  const setTermsTab = (tabKey) => {
    document.querySelectorAll('[data-terms-tab]').forEach(b => b.classList.toggle('active', b.dataset.termsTab === tabKey));
    document.querySelectorAll('[data-terms-pane]').forEach(p => p.classList.toggle('active', p.dataset.termsPane === tabKey));
    const sc = document.getElementById('terms-scroll');
    if (sc) sc.scrollTop = 0;
  };

  document.addEventListener('click', (e) => {
    const openT = e.target.closest('[data-open-terms]');
    if (openT && termsModal) {
      e.preventDefault();
      setTermsTab(openT.dataset.openTerms || 'terms');
      termsModal.classList.add('open');
      return;
    }
    const tabT = e.target.closest('[data-terms-tab]');
    if (tabT) {
      setTermsTab(tabT.dataset.termsTab);
    }
  });

  if (!gate) return;

  gate.querySelectorAll('[data-ag-goto]').forEach(btn => {
    btn.addEventListener('click', () => setAuthGateScreen(btn.dataset.agGoto));
  });

  gate.querySelectorAll('[data-ag-toggle]').forEach(btn => {
    btn.addEventListener('click', () => {
      const inp = document.getElementById(btn.dataset.agToggle);
      if (inp) inp.type = inp.type === 'password' ? 'text' : 'password';
    });
  });

  gate.querySelectorAll('[data-ag-av-group]').forEach(tile => {
    tile.addEventListener('click', () => {
      const grp = tile.dataset.agAvGroup;
      gate.querySelectorAll(`.ag-av-tile[data-ag-av-group="${grp}"]`).forEach(t => t.classList.remove('selected'));
      tile.classList.add('selected');
      if (grp === 'reg') _agRegAvatar = tile.dataset.agAv;
      else _agGAvatar = tile.dataset.agAv;
    });
  });

  const bindAvailCheck = (inputEl, badgeEl, isLogin, onValidChange) => {
    let deb = null;
    if (!inputEl || !badgeEl) return;
    inputEl.addEventListener('input', () => {
      let val = inputEl.value;
      if (isLogin) {
        val = val.toLowerCase().replace(/[^a-z0-9._]/g, '');
        if (inputEl.value !== val) inputEl.value = val;
      }
      const key = val.trim();
      if (key.length < 3) {
        badgeEl.style.display = 'none';
        inputEl.classList.remove('is-ok', 'is-bad');
        if (onValidChange) onValidChange(false);
        return;
      }
      clearTimeout(deb);
      deb = setTimeout(async () => {
        if (typeof checkIdentityAvailability !== 'function') return;
        const res = await checkIdentityAvailability(isLogin ? null : key, isLogin ? key : null);
        if (inputEl.value.trim() !== key) return;
        const ok = isLogin ? res.login_available : res.nick_available;
        badgeEl.style.display = 'inline-block';
        badgeEl.textContent = ok ? 'DISPONÍVEL' : 'EM USO';
        badgeEl.className = 'ag-avail ' + (ok ? 'ok' : 'bad');
        inputEl.classList.toggle('is-bad', !ok);
        inputEl.classList.toggle('is-ok', ok);
        if (onValidChange) onValidChange(ok);
      }, 320);
    });
  };

  // Register form state
  let regNickOk = false;
  let regLoginOk = false;
  const regNickEl = document.getElementById('ag-reg-nick');
  const regLoginEl = document.getElementById('ag-reg-login');
  const regEmailEl = document.getElementById('ag-reg-email');
  const regBirthEl = document.getElementById('ag-reg-birth');
  const regPassEl = document.getElementById('ag-reg-pass');
  const regTermsEl = document.getElementById('ag-reg-terms');
  const regBtnEl = document.getElementById('ag-btn-submit-reg');

  const syncRegBtn = () => {
    if (!regBtnEl) return;
    const ok = Boolean(regTermsEl && regTermsEl.checked && (!regNickEl.value || regNickOk) && (!regLoginEl.value || regLoginOk));
    regBtnEl.disabled = !ok;
  };
  bindAvailCheck(regNickEl, document.getElementById('ag-reg-nick-avail'), false, (ok) => { regNickOk = ok; syncRegBtn(); });
  bindAvailCheck(regLoginEl, document.getElementById('ag-reg-login-avail'), true, (ok) => { regLoginOk = ok; syncRegBtn(); });
  if (regTermsEl) regTermsEl.addEventListener('change', syncRegBtn);

  if (regPassEl) {
    regPassEl.addEventListener('input', () => {
      const v = regPassEl.value;
      let score = 0;
      if (v.length >= 6) score = 1;
      if (v.length >= 8 && /[0-9A-Z]/.test(v)) score = 2;
      if (v.length >= 10 && /[0-9]/.test(v) && /[A-Z]/.test(v)) score = 3;
      ['ag-str-1', 'ag-str-2', 'ag-str-3'].forEach((id, idx) => {
        const seg = document.getElementById(id);
        if (seg) seg.className = 'ag-strength-seg' + (idx < score ? ' lvl-' + score : '');
      });
    });
  }

  // Google Onboarding form state
  let gNickOk = false;
  let gLoginOk = false;
  const gNickEl = document.getElementById('ag-g-nick');
  const gLoginEl = document.getElementById('ag-g-login');
  const gBirthEl = document.getElementById('ag-g-birth');
  const gTermsEl = document.getElementById('ag-g-terms');
  const gBtnEl = document.getElementById('ag-btn-submit-google');

  const syncGBtn = () => {
    if (!gBtnEl) return;
    const ok = Boolean(gTermsEl && gTermsEl.checked && (!gNickEl.value || gNickOk) && (!gLoginEl.value || gLoginOk));
    gBtnEl.disabled = !ok;
  };
  bindAvailCheck(gNickEl, document.getElementById('ag-g-nick-avail'), false, (ok) => { gNickOk = ok; syncGBtn(); });
  bindAvailCheck(gLoginEl, document.getElementById('ag-g-login-avail'), true, (ok) => { gLoginOk = ok; syncGBtn(); });
  if (gTermsEl) gTermsEl.addEventListener('change', syncGBtn);

  // Accept Terms modal button
  const btnAcceptTerms = document.getElementById('btn-accept-terms');
  if (btnAcceptTerms && termsModal) {
    btnAcceptTerms.addEventListener('click', () => {
      if (_agCurrentScreen === 'google-onboard' && gTermsEl) {
        gTermsEl.checked = true;
        syncGBtn();
      } else if (regTermsEl) {
        regTermsEl.checked = true;
        syncRegBtn();
      }
      termsModal.classList.remove('open');
    });
  }

  // Google OAuth triggers
  const triggerGoogle = async () => {
    setAuthGateFeedback('Conectando ao Google...', true);
    const res = await supabaseSignInWithGoogle();
    if (!res.ok) setAuthGateFeedback(res.error || 'Falha no login Google.');
  };
  const gLoginBtn = document.getElementById('ag-btn-google-login');
  const gSignupBtn = document.getElementById('ag-btn-google-signup');
  if (gLoginBtn) gLoginBtn.addEventListener('click', triggerGoogle);
  if (gSignupBtn) gSignupBtn.addEventListener('click', triggerGoogle);

  // Login submit
  const loginSubmitBtn = document.getElementById('ag-btn-submit-login');
  if (loginSubmitBtn) {
    loginSubmitBtn.addEventListener('click', async () => {
      const userVal = (document.getElementById('ag-login-user').value || '').trim();
      const passVal = document.getElementById('ag-login-pass').value || '';
      loginSubmitBtn.disabled = true;
      setAuthGateFeedback('Entrando...', true);
      const res = await supabaseSignIn(userVal, passVal);
      loginSubmitBtn.disabled = false;
      if (!res.ok) {
        if (res.needsEmailVerify && res.email) {
          window._pendingVerifyCreds = { email: res.email, password: passVal };
          const mailEl = document.getElementById('ag-verify-email-text');
          if (mailEl) mailEl.textContent = res.email;
          setAuthGateScreen('verify-email');
        }
        setAuthGateFeedback(res.error || 'Não foi possível entrar.');
        return;
      }
      if (res.needsProfileCompletion) {
        setAuthGateScreen('google-onboard');
        return;
      }
      enterCityAfterAuth();
    });
  }

  // Forgot password
  const forgotBtn = document.getElementById('ag-btn-forgot');
  if (forgotBtn) {
    forgotBtn.addEventListener('click', async () => {
      const val = (document.getElementById('ag-login-user').value || '').trim();
      const res = await supabaseResetPassword(val);
      setAuthGateFeedback(res.ok ? `Link enviado para ${res.email}.` : (res.error || 'Erro ao recuperar senha.'), res.ok);
    });
  }

  // Register submit
  if (regBtnEl) {
    regBtnEl.addEventListener('click', async () => {
      regBtnEl.disabled = true;
      setAuthGateFeedback('Criando conta...', true);
      const res = await supabaseSignUp({
        nick: regNickEl ? regNickEl.value : '',
        login: regLoginEl ? regLoginEl.value : '',
        email: regEmailEl ? regEmailEl.value : '',
        birthDate: regBirthEl ? regBirthEl.value : '',
        password: regPassEl ? regPassEl.value : '',
        avatar: _agRegAvatar,
        termsAccepted: Boolean(regTermsEl && regTermsEl.checked)
      });
      syncRegBtn();
      if (!res.ok) {
        setAuthGateFeedback(res.error || 'Erro ao criar conta.');
        return;
      }
      if (res.needsEmailVerify) {
        const mailEl = document.getElementById('ag-verify-email-text');
        if (mailEl) mailEl.textContent = res.email;
        setAuthGateScreen('verify-email');
        return;
      }
      enterCityAfterAuth();
    });
  }

  // Google Onboarding submit
  if (gBtnEl) {
    gBtnEl.addEventListener('click', async () => {
      gBtnEl.disabled = true;
      setAuthGateFeedback('Salvando perfil...', true);
      const res = await completeGoogleOnboarding({
        nick: gNickEl ? gNickEl.value : '',
        login: gLoginEl ? gLoginEl.value : '',
        birthDate: gBirthEl ? gBirthEl.value : '',
        avatar: _agGAvatar,
        termsAccepted: Boolean(gTermsEl && gTermsEl.checked)
      });
      syncGBtn();
      if (!res.ok) {
        setAuthGateFeedback(res.error || 'Erro ao salvar perfil.');
        return;
      }
      enterCityAfterAuth();
    });
  }

  const gSignoutBtn = document.getElementById('ag-btn-google-signout');
  if (gSignoutBtn) {
    gSignoutBtn.addEventListener('click', () => supabaseSignOut(true));
  }

  // Email verification confirm / resend
  const verifiedBtn = document.getElementById('ag-btn-verified-go');
  if (verifiedBtn) {
    verifiedBtn.addEventListener('click', async () => {
      const creds = window._pendingVerifyCreds;
      if (!creds || !creds.email || !creds.password) {
        setAuthGateScreen('login');
        setAuthGateFeedback('Faça login com seu e-mail confirmado.', true);
        return;
      }
      verifiedBtn.disabled = true;
      const res = await supabaseSignIn(creds.email, creds.password);
      verifiedBtn.disabled = false;
      if (!res.ok) {
        setAuthGateFeedback(res.needsEmailVerify ? 'E-mail ainda não confirmado. Confira sua caixa de entrada.' : (res.error || 'Erro ao entrar.'));
        return;
      }
      if (res.needsProfileCompletion) {
        setAuthGateScreen('google-onboard');
        return;
      }
      window._pendingVerifyCreds = null;
      enterCityAfterAuth();
    });
  }

  const resendBtn = document.getElementById('ag-btn-resend');
  if (resendBtn) {
    resendBtn.addEventListener('click', async () => {
      if (_agResendSec > 0) return;
      const email = (window._pendingVerifyCreds && window._pendingVerifyCreds.email)
        || (document.getElementById('ag-verify-email-text').textContent || '').trim();
      const res = await supabaseResendConfirmation(email);
      setAuthGateFeedback(res.ok ? 'Confirmação reenviada!' : (res.error || 'Falha ao reenviar.'), res.ok);
      if (res.ok) {
        _agResendSec = 60;
        resendBtn.disabled = true;
        resendBtn.textContent = 'REENVIAR EM 60S';
        clearInterval(_agResendTimer);
        _agResendTimer = setInterval(() => {
          _agResendSec -= 1;
          if (_agResendSec <= 0) {
            clearInterval(_agResendTimer);
            resendBtn.disabled = false;
            resendBtn.textContent = 'REENVIAR E-MAIL';
          } else {
            resendBtn.textContent = `REENVIAR EM ${_agResendSec}S`;
          }
        }, 1000);
      }
    });
  }
})();

// Tela Inicial (Toque para Iniciar -> Cidade se sessão ativa, ou Auth Gate suspenso se deslogado)
const titleSplashEl = document.getElementById('title-splash-overlay');
if (titleSplashEl) {
  const fxCanvas = document.getElementById('title-splash-fx');
  if (fxCanvas && fxCanvas.getContext) {
    const ctx = fxCanvas.getContext('2d');
    let cw = 0, ch = 0;
    const resizeFx = () => {
      const r = titleSplashEl.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      cw = Math.max(1, r.width);
      ch = Math.max(1, r.height);
      fxCanvas.width = Math.round(cw * dpr);
      fxCanvas.height = Math.round(ch * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resizeFx();
    window.addEventListener('resize', resizeFx);

    const motes = Array.from({ length: 22 }, () => ({
      x: Math.random() * cw,
      y: Math.random() * ch,
      size: 1.0 + Math.random() * 1.4,
      vy: 0.16 + Math.random() * 0.34,
      phase: Math.random() * Math.PI * 2,
      sparkle: Math.random() > 0.65
    }));

    const tickFx = (t) => {
      if (_splashDismissed) return;
      ctx.clearRect(0, 0, cw, ch);

      for (let i = 0; i < motes.length; i++) {
        const m = motes[i];
        m.y -= m.vy;
        m.x += Math.sin(t * 0.0009 + m.phase) * 0.12;
        if (m.y < -8) {
          m.y = ch + 8;
          m.x = Math.random() * cw;
        }
        const a = 0.12 + 0.42 * (0.5 + 0.5 * Math.sin(t * 0.0026 + m.phase));
        ctx.fillStyle = `rgba(250, 224, 128, ${a})`;
        if (m.sparkle) {
          const s = m.size * 1.6;
          ctx.beginPath();
          ctx.moveTo(m.x, m.y - s);
          ctx.lineTo(m.x + s * 0.65, m.y);
          ctx.lineTo(m.x, m.y + s);
          ctx.lineTo(m.x - s * 0.65, m.y);
          ctx.closePath();
          ctx.fill();
        } else {
          ctx.beginPath();
          ctx.arc(m.x, m.y, m.size, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      _splashFxRaf = requestAnimationFrame(tickFx);
    };

    window._startTitleSplashFx = () => {
      if (_splashFxRaf) cancelAnimationFrame(_splashFxRaf);
      resizeFx();
      _splashFxRaf = requestAnimationFrame(tickFx);
    };
    _splashFxRaf = requestAnimationFrame(tickFx);
  }

  titleSplashEl.addEventListener('click', async () => {
    if (_splashDismissed || titleSplashEl.classList.contains('auth-suspended')) return;
    if (window._authInitReady) {
      await Promise.race([
        window._authInitReady,
        new Promise(res => setTimeout(res, 1500))
      ]);
    }
    if (typeof sbUser !== 'undefined' && sbUser && state.loggedIn) {
      if (state.profileCompleted === false) {
        openAuthGate('google-onboard');
      } else {
        enterCityAfterAuth();
      }
    } else {
      openAuthGate('login');
    }
  });
}

  const duelMenuBtn = document.getElementById('btn-duel-menu');
  const duelMenuPop = document.getElementById('duel-menu-popover');
  if (duelMenuBtn && duelMenuPop) {
    duelMenuBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      duelMenuPop.classList.toggle('open');
    });
    document.addEventListener('click', (e) => {
      if (duelMenuPop.classList.contains('open') && !duelMenuPop.contains(e.target) && e.target !== duelMenuBtn) {
        duelMenuPop.classList.remove('open');
      }
    });
  }

  const sfxBtn = document.getElementById('btn-duel-sfx');
  if (sfxBtn) {
    sfxBtn.addEventListener('click', () => {
      if (typeof DuelVFX === 'undefined') return;
      const on = DuelVFX.toggleSfx();
      sfxBtn.textContent = on ? '🔊' : '🔇';
      sfxBtn.classList.toggle('active', on);
    });
  }
  const speedBtn = document.getElementById('btn-duel-speed');
  if (speedBtn) {
    speedBtn.addEventListener('click', () => {
      if (typeof DuelVFX === 'undefined') return;
      const spd = DuelVFX.toggleSpeed();
      speedBtn.textContent = `${spd}x`;
      speedBtn.classList.toggle('active', spd === 2);
    });
  }

  const duelTutBtn = document.getElementById('btn-duel-tutorial');
  if (duelTutBtn) {
    duelTutBtn.addEventListener('click', () => {
      if (duelMenuPop) duelMenuPop.classList.remove('open');
      if (typeof startYugiTutorial === 'function') startYugiTutorial('duel', true);
    });
  }

  const duelResultBtn = document.getElementById('btn-duel-result-continue');
  if (duelResultBtn) {
    duelResultBtn.addEventListener('click', () => {
      if (typeof closeDuelResultScreen === 'function') closeDuelResultScreen();
      else {
        const ov = document.getElementById('duel-result-overlay');
        if (ov) ov.classList.remove('open');
      }
    });
  }

  window.addEventListener('DOMContentLoaded', () => {
  syncEnergy();
  renderAllViews();
  setInterval(updateEnergyDisplays, 1000);
  requestAnimationFrame(continuousCardShineLoop);
  enableGyroscope(true);
  syncClassicSetsFromAPI();
  if (typeof initSupabaseAuth === 'function') initSupabaseAuth();
  if (typeof syncServerDateFromSupabase === 'function') syncServerDateFromSupabase();
  if (typeof initYugiTutorialUI === 'function') initYugiTutorialUI();
  if (typeof initMenuExtensions === 'function') initMenuExtensions();
  if (typeof AudioEngine !== 'undefined') AudioEngine.playTrack('title');
});


/* ==================== MENU EXTENSIONS: SETTINGS, TUTORIAL PICKER, PROMO CODES & MISSIONS TABS ==================== */
function syncSettingsModalUI() {
  if (!state.settings) {
    state.settings = { masterVol: 100, musicVol: 65, sfxVol: 80, vibration: true, lang: 'pt-BR' };
  }
  const masterValNum = Number.isFinite(Number(state.settings.masterVol)) ? Math.max(0, Math.min(100, Number(state.settings.masterVol))) : 100;
  state.settings.masterVol = masterValNum;

  const gSlider = document.getElementById('set-master-slider');
  const gVal = document.getElementById('set-master-val');
  const mSlider = document.getElementById('set-music-slider');
  const mVal = document.getElementById('set-music-val');
  const sSlider = document.getElementById('set-sfx-slider');
  const sVal = document.getElementById('set-sfx-val');
  const vibBtn = document.getElementById('set-vibration-toggle');
  const langSel = document.getElementById('set-lang-select');

  if (gSlider) gSlider.value = masterValNum;
  if (gVal) gVal.textContent = `${masterValNum}%`;
  if (mSlider) mSlider.value = state.settings.musicVol;
  if (mVal) mVal.textContent = `${state.settings.musicVol}%`;
  if (sSlider) sSlider.value = state.settings.sfxVol;
  if (sVal) sVal.textContent = `${state.settings.sfxVol}%`;
  if (vibBtn) {
    const on = state.settings.vibration !== false;
    vibBtn.textContent = on ? 'ATIVADA' : 'DESLIGADA';
    vibBtn.className = on ? 'fm-btn-gold' : 'fm-btn';
  }
  if (langSel) langSel.value = state.settings.lang || 'pt-BR';
}

function applyPromoRewardsLocally(rewards) {
  const summary = [];
  if (rewards.coins && Number(rewards.coins) > 0) {
    const v = Math.round(Number(rewards.coins));
    state.coins = (state.coins || 0) + v;
    state.stats.goldEarned = (state.stats.goldEarned || 0) + v;
    summary.push(`🪙 +${v.toLocaleString('pt-BR')} G`);
  }
  if (rewards.dust && Number(rewards.dust) > 0) {
    const v = Math.round(Number(rewards.dust));
    state.fusionDust = (Number(state.fusionDust) || 0) + v;
    summary.push(`✨ +${v.toLocaleString('pt-BR')} Fragmentos`);
  }
  if (rewards.energy && Number(rewards.energy) > 0) {
    const v = Math.round(Number(rewards.energy));
    if (typeof addEnergy === 'function') addEnergy(v);
    else state.energy = Math.max(0, Number(state.energy) || 0) + v;
    summary.push(`⚡ +${v} Energia`);
  }
  if (rewards.xp && Number(rewards.xp) > 0 && typeof addDuelistXp === 'function') {
    const v = addDuelistXp(Math.round(Number(rewards.xp)));
    summary.push(`★ +${v} XP`);
  }
  if (rewards.packs && Number(rewards.packs) > 0) {
    const v = Math.round(Number(rewards.packs));
    if (typeof addFreePacksForSet === 'function') addFreePacksForSet(activeTempleSet || 'FM1', v);
    else state.freePacksLeft = (state.freePacksLeft || 0) + v;
    summary.push(`📦 +${v} Booster(s)`);
  }
  if (rewards.allSetsPacks && Number(rewards.allSetsPacks) > 0) {
    const v = Math.round(Number(rewards.allSetsPacks));
    const allSets = (typeof PACK_SETS !== 'undefined' && Array.isArray(PACK_SETS))
      ? PACK_SETS.map(s => s.id)
      : ['FM1', 'FM2'];
    const totalBonus = v * allSets.length;
    if (typeof addFreePacks === 'function') addFreePacks(totalBonus);
    else state.freePacksLeft = (state.freePacksLeft || 0) + totalBonus;
    summary.push(`📦 +${totalBonus} Booster(s) Grátis`);
  }
  if (rewards.unlock_debug) {
    state.debugUnlocked = true;
    syncDebugMenuVisibility();
    summary.push('🛠️ Modo Debug ativado');
    setTimeout(() => {
      document.querySelectorAll('.fm-modal-backdrop').forEach(m => m.classList.remove('open'));
      const dm = document.getElementById('modal-debug');
      if (dm) dm.classList.add('open');
    }, 350);
  }
  if (rewards.all_cards && Array.isArray(cardPool)) {
    if (!state.owned) state.owned = {};
    cardPool.forEach(c => { state.owned[c.id] = Math.max(3, state.owned[c.id] || 0); });
    summary.push('📚 Coleção completa (3x)');
  }
  if (Number.isFinite(Number(rewards.set_rank_idx))) {
    const targetIdx = Math.max(0, Math.min((RANKED_TIERS.length || 8) - 1, Number(rewards.set_rank_idx)));
    state.rankedTierIdx = Math.max(Number(state.rankedTierIdx) || 0, targetIdx);
    const reqIdx = typeof TOURNAMENT_REQUIRED_RANK_IDX !== 'undefined' ? TOURNAMENT_REQUIRED_RANK_IDX : 5;
    if (state.rankedTierIdx >= reqIdx && !state.championInvited) {
      state.championInvited = true;
      setTimeout(() => { if (typeof showChampionTournamentInviteModal === 'function') showChampionTournamentInviteModal(); }, 500);
    }
    summary.push(`👑 Ranque ${RANKED_TIERS[state.rankedTierIdx] || ''}`);
  }
  saveState();
  if (typeof renderAllViews === 'function') renderAllViews();
  else if (typeof updateHUD === 'function') updateHUD();
  if (typeof updateEnergyDisplays === 'function') updateEnergyDisplays();
  return summary.join(' · ') || 'Recompensa aplicada!';
}

function syncDebugMenuVisibility() {
  const dbgItem = document.getElementById('btn-menu-debug-item');
  if (dbgItem) {
    dbgItem.style.display = (state && state.debugUnlocked) ? 'flex' : 'none';
  }
}

function initMenuExtensions() {
  syncDebugMenuVisibility();
  const disableDbgBtn = document.getElementById('btn-debug-disable');
  if (disableDbgBtn) {
    disableDbgBtn.addEventListener('click', () => {
      state.debugUnlocked = false;
      saveState();
      syncDebugMenuVisibility();
      const dm = document.getElementById('modal-debug');
      if (dm) dm.classList.remove('open');
      if (typeof showFmDialog === 'function') {
        showFmDialog('🔒 DEBUG DESATIVADO', 'O Modo Debug foi desativado e removido do menu. Você pode reativá-lo a qualquer momento usando o seu código promocional de administrador.', { titleColor: '#93c5fd' });
      }
    });
  }

  // Revanche contra duelistas do Torneio no Café (liberada após concluir o Torneio)
  document.addEventListener('click', (e) => {
    const cafeBossBtn = e.target.closest('.start-cafe-boss-btn');
    if (!cafeBossBtn) return;
    const bossId = Number(cafeBossBtn.dataset.cafeBossId);
    const boss = (typeof CAMPAIGN_BOSSES !== 'undefined') ? CAMPAIGN_BOSSES.find(b => b.id === bossId) : null;
    if (boss && typeof startDuel === 'function') {
      startDuel('cafe_boss', boss);
    }
  });

  // 1) Abas Principais / Diárias / Semanais no modal compacto de Missões
  const mainTab = document.getElementById('btn-missions-tab-main');
  const dailyTab = document.getElementById('btn-missions-tab-daily');
  const weeklyTab = document.getElementById('btn-missions-tab-weekly');
  const mainList = document.getElementById('missions-main-list');
  const dailyList = document.getElementById('missions-daily-list');
  const weeklyList = document.getElementById('missions-weekly-list');
  if (dailyTab && weeklyTab && dailyList && weeklyList) {
    const setMissionsTab = (tab) => {
      if (mainTab) mainTab.className = tab === 'main' ? 'fm-btn-gold' : 'fm-btn';
      dailyTab.className = tab === 'daily' ? 'fm-btn-gold' : 'fm-btn';
      weeklyTab.className = tab === 'weekly' ? 'fm-btn-gold' : 'fm-btn';
      if (mainList) mainList.style.display = tab === 'main' ? 'flex' : 'none';
      dailyList.style.display = tab === 'daily' ? 'flex' : 'none';
      weeklyList.style.display = tab === 'weekly' ? 'flex' : 'none';
    };
    if (mainTab) mainTab.addEventListener('click', () => setMissionsTab('main'));
    dailyTab.addEventListener('click', () => setMissionsTab('daily'));
    weeklyTab.addEventListener('click', () => setMissionsTab('weekly'));
  }
  if (typeof ensureMissionsFresh === 'function') ensureMissionsFresh();
  if (typeof updateMissionsBadgeDot === 'function') updateMissionsBadgeDot();

  // 2) Configurações (Volume Geral, Música, Efeitos, Vibração, Idioma)
  const gSlider = document.getElementById('set-master-slider');
  const gVal = document.getElementById('set-master-val');
  if (gSlider) {
    gSlider.addEventListener('input', () => {
      if (!state.settings) state.settings = { masterVol: 100, musicVol: 65, sfxVol: 80, vibration: true, lang: 'pt-BR' };
      state.settings.masterVol = Number(gSlider.value) || 0;
      if (gVal) gVal.textContent = `${state.settings.masterVol}%`;
      if (typeof AudioEngine !== 'undefined') AudioEngine.applyMusicVolume();
      saveState();
    });
    gSlider.addEventListener('change', () => {
      if (typeof AudioEngine !== 'undefined' && AudioEngine.playSfx) AudioEngine.playSfx('lp', null, 0.7);
    });
  }
  const mSlider = document.getElementById('set-music-slider');
  const mVal = document.getElementById('set-music-val');
  if (mSlider) {
    mSlider.addEventListener('input', () => {
      if (!state.settings) state.settings = { masterVol: 100, musicVol: 65, sfxVol: 80, vibration: true, lang: 'pt-BR' };
      state.settings.musicVol = Number(mSlider.value) || 0;
      if (mVal) mVal.textContent = `${state.settings.musicVol}%`;
      if (typeof AudioEngine !== 'undefined') AudioEngine.applyMusicVolume();
      saveState();
    });
  }
  const sSlider = document.getElementById('set-sfx-slider');
  const sVal = document.getElementById('set-sfx-val');
  if (sSlider) {
    sSlider.addEventListener('input', () => {
      if (!state.settings) state.settings = { masterVol: 100, musicVol: 65, sfxVol: 80, vibration: true, lang: 'pt-BR' };
      state.settings.sfxVol = Number(sSlider.value) || 0;
      if (sVal) sVal.textContent = `${state.settings.sfxVol}%`;
      saveState();
    });
    sSlider.addEventListener('change', () => {
      if (typeof AudioEngine !== 'undefined' && AudioEngine.playSfx) AudioEngine.playSfx('lp', null, 0.7);
    });
  }
  const vibBtn = document.getElementById('set-vibration-toggle');
  if (vibBtn) {
    vibBtn.addEventListener('click', () => {
      if (!state.settings) state.settings = { masterVol: 100, musicVol: 65, sfxVol: 80, vibration: true, lang: 'pt-BR' };
      state.settings.vibration = !(state.settings.vibration !== false);
      syncSettingsModalUI();
      if (state.settings.vibration && typeof AudioEngine !== 'undefined') AudioEngine.vibrate(25);
      saveState();
    });
  }
  const langSel = document.getElementById('set-lang-select');
  if (langSel) {
    langSel.addEventListener('change', () => {
      if (!state.settings) state.settings = { masterVol: 100, musicVol: 65, sfxVol: 80, vibration: true, lang: 'pt-BR' };
      state.settings.lang = langSel.value || 'pt-BR';
      saveState();
    });
  }

  // 3) Seletor de Tutorial
  const tutPicker = document.getElementById('modal-tutorial-picker');
  if (tutPicker) {
    tutPicker.addEventListener('click', (e) => {
      const btn = e.target.closest('.tut-pick-btn');
      if (!btn) return;
      const pick = btn.dataset.tutPick;
      tutPicker.classList.remove('open');
      if (pick === 'city') {
        replayYugiTutorialFromCity();
      } else if (pick === 'duel') {
        if (typeof duel !== 'undefined' && duel) {
          if (typeof startYugiTutorial === 'function') startYugiTutorial('duel', true);
        } else {
          if (typeof closeModernInterior === 'function') closeModernInterior();
          if (typeof switchTab === 'function') switchTab('arena');
          if (state && state.tutorialSeen) state.tutorialSeen.duel = false;
          setTimeout(() => {
            if (typeof startDuel === 'function') startDuel('tutorial', null);
          }, 220);
        }
      } else if (typeof startYugiTutorial === 'function') {
        startYugiTutorial(pick, true);
      }
    });
  }

  // 4) Resgate de Código Promocional (Debug secreto + Supabase anti-exploit)
  const promoBtn = document.getElementById('btn-promo-redeem');
  const promoInp = document.getElementById('promo-code-input');
  const promoFb = document.getElementById('promo-code-feedback');
  if (promoBtn && promoInp && promoFb) {
    const showFb = (msg, ok) => {
      promoFb.style.display = 'block';
      promoFb.style.color = ok ? '#4ade80' : '#f87171';
      promoFb.textContent = msg;
    };
    promoBtn.addEventListener('click', async () => {
      const code = String(promoInp.value || '').trim().toUpperCase();
      if (!code) {
        showFb('Digite um código antes de resgatar.', false);
        return;
      }
      promoBtn.disabled = true;
      promoBtn.textContent = 'VALIDANDO...';
      try {
        if (typeof redeemPromoCodeViaSupabase !== 'function') {
          showFb('Serviço de códigos indisponível.', false);
          return;
        }
        const res = await redeemPromoCodeViaSupabase(code);
        if (!res.ok) {
          showFb(res.error || 'Código inválido.', false);
          return;
        }
        const rewardText = applyPromoRewardsLocally(res.rewards || {});
        if (!Array.isArray(state.redeemedPromoCodes)) state.redeemedPromoCodes = [];
        if (!state.redeemedPromoCodes.includes(code)) state.redeemedPromoCodes.push(code);
        saveState();
        showFb(`✓ Código resgatado! ${rewardText}`, true);
        promoInp.value = '';
      } catch (err) {
        showFb('Erro ao conectar com o servidor.', false);
      } finally {
        promoBtn.disabled = false;
        promoBtn.textContent = 'RESGATAR CÓDIGO';
      }
    });
  }
}


/* ==================== FRIENDS MODAL UI LOGIC ==================== */
let _friendsModalInit = false;

function openFriendsModal() {
  const modal = document.getElementById('modal-friends');
  if (!modal) return;
  modal.classList.add('open');
  initFriendsModalListeners();
  refreshFriendsModal();
}

function setFriendsFeedback(msg, ok = true) {
  const el = document.getElementById('friends-feedback');
  if (!el) return;
  if (!msg) {
    el.style.display = 'none';
    return;
  }
  el.style.display = 'block';
  el.style.color = ok ? '#4ade80' : '#f87171';
  el.textContent = msg;
}

async function refreshFriendsModal() {
  const listEl = document.getElementById('friends-list-container');
  const reqEl = document.getElementById('friends-req-container');
  const cntBadge = document.getElementById('friends-count-badge');
  const reqBadge = document.getElementById('friends-req-badge');
  if (!listEl || !reqEl) return;

  listEl.innerHTML = '<div style="font-size:11px; color:#94a3b8; text-align:center; padding:12px;">Carregando lista de amigos...</div>';
  if (typeof fetchFriendsBundle !== 'function') return;

  const res = await fetchFriendsBundle();
  if (!res || !res.ok) {
    const errMsg = (res && res.error) ? res.error : 'Faça login na sua conta para usar a Lista de Amigos.';
    listEl.innerHTML = `<div style="font-size:11.5px; color:#fca5a5; text-align:center; padding:14px;">${escapeHtml(errMsg)}</div>`;
    reqEl.innerHTML = '';
    if (cntBadge) cntBadge.textContent = '0';
    if (reqBadge) reqBadge.textContent = '0';
    return;
  }

  const friends = Array.isArray(res.friends) ? res.friends : [];
  const incoming = Array.isArray(res.incoming) ? res.incoming : [];
  const outgoing = Array.isArray(res.outgoing) ? res.outgoing : [];

  if (cntBadge) cntBadge.textContent = String(friends.length);
  if (reqBadge) reqBadge.textContent = String(incoming.length);

  if (!friends.length) {
    listEl.innerHTML = '<div style="font-size:11px; color:#94a3b8; text-align:center; padding:14px;">Nenhum amigo ainda.</div>';
  } else {
    listEl.innerHTML = friends.map(f => {
      const av = f.avatar || 'assets/avatars/default.jpg';
      const fc = (f.friend_code && typeof formatFriendCode === 'function') ? ` · ${formatFriendCode(f.friend_code)}` : '';
      return `
      <div class="friend-row">
        <button type="button" class="friend-row-info btn-open-public-profile" data-uid="${escapeHtml(f.user_id)}">
          <img src="${av}" alt="" class="friend-av" draggable="false" />
          <div style="min-width:0;">
            <div style="font-size:12px; font-weight:800; color:var(--pc-ink); white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">${escapeHtml(f.display_name || 'Duelista')}</div>
            <div style="font-size:10px; color:var(--pc-ink-faint); white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">@${escapeHtml(f.login || 'sem-login')}${escapeHtml(fc)}</div>
          </div>
        </button>
        <div class="friend-row-actions">
          <button type="button" class="fm-btn btn-open-public-profile" data-uid="${escapeHtml(f.user_id)}" style="padding:4px 8px; font-size:9.5px;">PERFIL</button>
          <button type="button" class="fm-btn-crimson btn-friend-remove" data-fid="${f.friendship_id}" style="padding:4px 7px; font-size:9.5px;" title="Remover amigo">✕</button>
        </div>
      </div>`;
    }).join('');
  }

  const inHtml = incoming.map(r => {
    const av = r.avatar || 'assets/avatars/default.jpg';
    return `
    <div class="friend-row" style="border-color:var(--pc-badge-border);">
      <button type="button" class="friend-row-info btn-open-public-profile" data-uid="${escapeHtml(r.user_id)}">
        <img src="${av}" alt="" class="friend-av" draggable="false" />
        <div style="min-width:0;">
          <div style="font-size:11.5px; font-weight:800; color:var(--pc-nav-active-ink); white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">${escapeHtml(r.display_name || 'Duelista')}</div>
          <div style="font-size:9.5px; color:var(--pc-ink-faint);">@${escapeHtml(r.login || '')} · pedido recebido</div>
        </div>
      </button>
      <div class="friend-row-actions">
        <button type="button" class="fm-btn-gold btn-friend-accept" data-fid="${r.friendship_id}" style="padding:4px 8px; font-size:9.5px;">✓</button>
        <button type="button" class="fm-btn-crimson btn-friend-reject" data-fid="${r.friendship_id}" style="padding:4px 8px; font-size:9.5px;">✕</button>
      </div>
    </div>`;
  }).join('');

  const outHtml = outgoing.map(r => {
    const av = r.avatar || 'assets/avatars/default.jpg';
    return `
    <div class="friend-row" style="opacity:0.86;">
      <button type="button" class="friend-row-info btn-open-public-profile" data-uid="${escapeHtml(r.user_id)}">
        <img src="${av}" alt="" class="friend-av" draggable="false" />
        <div style="min-width:0;">
          <div style="font-size:11.5px; font-weight:800; color:var(--pc-ink-soft); white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">${escapeHtml(r.display_name || 'Duelista')}</div>
          <div style="font-size:9.5px; color:var(--pc-ink-faint);">@${escapeHtml(r.login || '')} · pedido enviado</div>
        </div>
      </button>
      <div class="friend-row-actions">
        <button type="button" class="fm-btn btn-friend-reject" data-fid="${r.friendship_id}" style="padding:4px 8px; font-size:9.5px;">CANCELAR</button>
      </div>
    </div>`;
  }).join('');

  reqEl.innerHTML = (inHtml || outHtml)
    ? (inHtml + outHtml)
    : '<div style="font-size:11px; color:#94a3b8; text-align:center; padding:14px;">Nenhum pedido pendente.</div>';
}

function initFriendsModalListeners() {
  if (_friendsModalInit) return;
  _friendsModalInit = true;

  const modal = document.getElementById('modal-friends');
  const inp = document.getElementById('friends-search-input');
  const searchBtn = document.getElementById('btn-friends-search');
  const resultsEl = document.getElementById('friends-search-results');
  const tabList = document.getElementById('btn-friends-tab-list');
  const tabReq = document.getElementById('btn-friends-tab-req');
  const listEl = document.getElementById('friends-list-container');
  const reqEl = document.getElementById('friends-req-container');

  if (tabList && tabReq && listEl && reqEl) {
    const setTab = (t) => {
      const isList = t === 'list';
      tabList.className = isList ? 'fm-btn-gold' : 'fm-btn';
      tabReq.className = isList ? 'fm-btn' : 'fm-btn-gold';
      listEl.style.display = isList ? 'flex' : 'none';
      reqEl.style.display = isList ? 'none' : 'flex';
    };
    tabList.addEventListener('click', () => setTab('list'));
    tabReq.addEventListener('click', () => setTab('req'));
  }

  if (searchBtn && inp && resultsEl) {
    const doSearch = async () => {
      setFriendsFeedback('');
      const q = inp.value.trim();
      if (q.length < 2) {
        setFriendsFeedback('Digite pelo menos 2 caracteres do login.', false);
        return;
      }
      searchBtn.disabled = true;
      searchBtn.textContent = '...';
      const res = await searchDuelistsByLogin(q);
      searchBtn.disabled = false;
      searchBtn.textContent = 'BUSCAR';

      if (!res.ok) {
        setFriendsFeedback(res.error || 'Erro ao buscar.', false);
        resultsEl.style.display = 'none';
        return;
      }
      if (!res.results.length) {
        resultsEl.style.display = 'none';
        setFriendsFeedback('Nenhum duelista encontrado com esse login.', false);
        return;
      }
      resultsEl.style.display = 'flex';
      resultsEl.innerHTML = res.results.map(u => {
        const av = u.avatar || 'assets/avatars/default.jpg';
        const fc = (u.friend_code && typeof formatFriendCode === 'function') ? ` · ${formatFriendCode(u.friend_code)}` : '';
        return `
        <div class="friend-row" style="padding:5px 7px;">
          <button type="button" class="friend-row-info btn-open-public-profile" data-uid="${escapeHtml(u.user_id)}">
            <img src="${av}" alt="" class="friend-av" style="width:32px; height:32px;" draggable="false" />
            <div style="min-width:0;">
              <div style="font-size:11.5px; font-weight:800; color:var(--pc-ink); white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">${escapeHtml(u.display_name || 'Duelista')}</div>
              <div style="font-size:9.5px; color:var(--pc-ink-faint); white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">@${escapeHtml(u.login || '')}${escapeHtml(fc)}</div>
            </div>
          </button>
          <button type="button" class="fm-btn-gold btn-friend-add" data-uid="${escapeHtml(u.user_id)}" style="padding:4px 9px; font-size:9.5px; flex-shrink:0;">+ ADD</button>
        </div>
      `;
      }).join('');
    };
    searchBtn.addEventListener('click', doSearch);
    inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') doSearch(); });
  }

  if (modal) {
    modal.addEventListener('click', async (e) => {
      const openProfBtn = e.target.closest('.btn-open-public-profile');
      if (openProfBtn) {
        const uid = openProfBtn.dataset.uid;
        if (uid && typeof openPublicProfileModal === 'function') {
          openPublicProfileModal(uid);
        }
        return;
      }
      const addBtn = e.target.closest('.btn-friend-add');
      if (addBtn) {
        addBtn.disabled = true;
        const r = await sendFriendRequestByUserId(addBtn.dataset.uid);
        if (r.ok) {
          addBtn.textContent = 'ENVIADO ✓';
          setFriendsFeedback('Pedido de amizade enviado!', true);
          refreshFriendsModal();
        } else {
          addBtn.disabled = false;
          setFriendsFeedback(r.error || 'Erro ao adicionar.', false);
        }
        return;
      }
      const accBtn = e.target.closest('.btn-friend-accept');
      if (accBtn) {
        const r = await respondFriendRequest(Number(accBtn.dataset.fid), true);
        setFriendsFeedback(r.ok ? 'Amigo adicionado!' : (r.error || 'Erro'), r.ok);
        refreshFriendsModal();
        return;
      }
      const rejBtn = e.target.closest('.btn-friend-reject');
      if (rejBtn) {
        const r = await respondFriendRequest(Number(rejBtn.dataset.fid), false);
        setFriendsFeedback(r.ok ? 'Pedido removido.' : (r.error || 'Erro'), r.ok);
        refreshFriendsModal();
        return;
      }
      const remBtn = e.target.closest('.btn-friend-remove');
      if (remBtn) {
        const r = await removeFriendship(Number(remBtn.dataset.fid));
        setFriendsFeedback(r.ok ? 'Amigo removido.' : (r.error || 'Erro'), r.ok);
        refreshFriendsModal();
      }
    });
  }
}

// Public Profile Modal delegated listeners
const pubProfModalEl = document.getElementById('modal-public-profile');
if (pubProfModalEl) {
  pubProfModalEl.addEventListener('click', async (e) => {
    const cardTile = e.target.closest('[data-pub-inspect-card]');
    if (cardTile) {
      const cid = Number(cardTile.dataset.pubInspectCard);
      if (cid && typeof openCardInspection === 'function') {
        openCardInspection(cid, 'normal');
      }
      return;
    }
    const copyBtn = e.target.closest('#btn-pub-copy-code');
    if (copyBtn) {
      const raw = String(copyBtn.dataset.friendCode || '');
      if (raw && navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(raw).catch(() => {});
      }
      copyBtn.textContent = 'COPIADO ✓';
      setTimeout(() => { copyBtn.textContent = 'COPIAR'; }, 1400);
      return;
    }
    const addBtn = e.target.closest('.btn-pub-friend-add');
    if (addBtn) {
      const uid = addBtn.dataset.uid;
      addBtn.disabled = true;
      const r = await sendFriendRequestByUserId(uid);
      if (r.ok) {
        if (typeof refreshFriendsModal === 'function') refreshFriendsModal();
        openPublicProfileModal(uid);
      } else {
        addBtn.disabled = false;
        showFmDialog('AMIGOS', r.error || 'Não foi possível enviar o pedido.');
      }
      return;
    }
    const accBtn = e.target.closest('.btn-pub-friend-accept');
    if (accBtn) {
      const r = await respondFriendRequest(Number(accBtn.dataset.fid), true);
      if (r.ok) {
        if (typeof refreshFriendsModal === 'function') refreshFriendsModal();
        openPublicProfileModal(accBtn.dataset.uid);
      } else {
        showFmDialog('AMIGOS', r.error || 'Erro ao aceitar pedido.');
      }
      return;
    }
    const rejBtn = e.target.closest('.btn-pub-friend-reject');
    if (rejBtn) {
      const r = await respondFriendRequest(Number(rejBtn.dataset.fid), false);
      if (r.ok) {
        if (typeof refreshFriendsModal === 'function') refreshFriendsModal();
        openPublicProfileModal(rejBtn.dataset.uid);
      } else {
        showFmDialog('AMIGOS', r.error || 'Erro ao cancelar/recusar.');
      }
      return;
    }
    const remBtn = e.target.closest('.btn-pub-friend-remove');
    if (remBtn) {
      const r = await removeFriendship(Number(remBtn.dataset.fid));
      if (r.ok) {
        if (typeof refreshFriendsModal === 'function') refreshFriendsModal();
        openPublicProfileModal(remBtn.dataset.uid);
      } else {
        showFmDialog('AMIGOS', r.error || 'Erro ao remover amigo.');
      }
    }
  });
}
