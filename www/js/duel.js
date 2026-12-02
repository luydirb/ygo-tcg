'use strict';

/* ==================== DUEL ENGINE (4-ROW • 3 SLOTS • SISTEMA DE ESTRELAS) ==================== */
let duel = null;
const MAX_HAND_SIZE = 5;

const EXODIA_IDS = [33396948, 7902349, 70903634, 44519536, 8124921];

function isJinzoOnField() {
  if (!duel) return false;
  const allMons = [...duel.plrMon, ...duel.oppMon].filter(Boolean);
  return allMons.some(m => m.card.id === 77585513 || m.card.name === 'Jinzo');
}

function getDynamicAtk(slotObj, side) {
  if (!slotObj || !slotObj.card) return 0;
  let atk = (Number(slotObj.card.atk) || 0) + (slotObj.atkMod || 0);
  if (!duel) return atk;

  // Dark Magician Girl: +300 ATK per Dark Magician / DMoC in both GYs
  if (slotObj.card.id === 38033121 || slotObj.card.name === 'Dark Magician Girl') {
    const dmCount = [...duel.plrGY, ...duel.oppGY].filter(c =>
      c && (c.id === 46986414 || c.id === 40737112 || String(c.name || '').includes('Dark Magician'))
    ).length;
    atk += dmCount * 300;
  }

  // Buster Blader: +500 ATK per Dragon on opponent's field or GY
  if (slotObj.card.id === 78193831 || slotObj.card.name === 'Buster Blader') {
    const oppField = (side === 'plr' ? duel.oppMon : duel.plrMon).filter(Boolean).map(m => m.card);
    const oppGy = side === 'plr' ? duel.oppGY : duel.plrGY;
    const dragons = [...oppField, ...oppGy].filter(c => c && String(c.name || '').toLowerCase().includes('dragon')).length;
    atk += dragons * 500;
  }
  return atk;
}

function getDynamicDef(slotObj) {
  if (!slotObj || !slotObj.card) return 0;
  return (Number(slotObj.card.def) || 0) + (slotObj.defMod || 0);
}

function checkExodiaWin() {
  if (!duel) return false;
  const plrIds = new Set(duel.plrHand.map(c => c.id));
  if (EXODIA_IDS.every(id => plrIds.has(id))) {
    duel.oppLP = 0;
    duel.endReason = 'EXODIA! Você reuniu as 5 partes proibidas e venceu instantaneamente!';
    return checkDuelEnd();
  }
  return false;
}

function applyOnSummonEffect(slotIdx, side) {
  if (!duel) return;
  const ownMon = side === 'plr' ? duel.plrMon : duel.oppMon;
  const foeMon = side === 'plr' ? duel.oppMon : duel.plrMon;
  const ownGY = side === 'plr' ? duel.plrGY : duel.oppGY;
  const foeGY = side === 'plr' ? duel.oppGY : duel.plrGY;
  const mon = ownMon[slotIdx];
  if (!mon) return;

  // Relinquished / Thousand-Eyes Restrict: absorb strongest enemy monster
  if (mon.card.id === 64631466 || mon.card.id === 63519819) {
    let bestIdx = -1;
    let bestAtk = -1;
    foeMon.forEach((m, i) => {
      if (m) {
        const a = getDynamicAtk(m, side === 'plr' ? 'opp' : 'plr');
        if (a > bestAtk) { bestAtk = a; bestIdx = i; }
      }
    });
    if (bestIdx !== -1) {
      const absorbed = foeMon[bestIdx];
      foeGY.push(absorbed.card);
      foeMon[bestIdx] = null;
      mon.atkMod = (mon.atkMod || 0) + Math.max(1000, bestAtk);
      mon.defMod = (mon.defMod || 0) + Math.max(1000, getDynamicDef(absorbed));
      setDuelLog(`${mon.card.name} absorveu ${absorbed.card.name} (${mon.atkMod} ATK)!`);
    }
  }

  // Time Wizard: 50% coin flip destroys all enemy monsters; 50% destroys self (-500 LP)
  if (mon.card.id === 71625222) {
    if (Math.random() < 0.5) {
      let destroyedCount = 0;
      for (let i = 0; i < 3; i++) {
        if (foeMon[i]) { foeGY.push(foeMon[i].card); foeMon[i] = null; destroyedCount++; }
      }
      setDuelLog(`Time Wizard acertou a moeda! ${destroyedCount} monstro(s) rival(is) destruído(s)!`);
    } else {
      ownGY.push(mon.card);
      ownMon[slotIdx] = null;
      if (side === 'plr') duel.plrLP -= 500; else duel.oppLP -= 500;
      setDuelLog('Time Wizard errou a moeda! Auto-destruído (-500 LP).');
    }
  }
}

function applyFlipOrDefDestroyEffect(destroyedSlot, destroyedSide) {
  if (!duel || !destroyedSlot || destroyedSlot.pos !== 'DEF') return;
  const c = destroyedSlot.card;
  const attackerSide = destroyedSide === 'plr' ? 'opp' : 'plr';
  const atkMon = attackerSide === 'plr' ? duel.plrMon : duel.oppMon;
  const atkGY = attackerSide === 'plr' ? duel.plrGY : duel.oppGY;

  // Man-Eater Bug: destroy strongest attacker monster
  if (c.id === 54652250) {
    let bestIdx = -1;
    let bestAtk = -1;
    atkMon.forEach((m, i) => {
      if (m) {
        const a = getDynamicAtk(m, attackerSide);
        if (a > bestAtk) { bestAtk = a; bestIdx = i; }
      }
    });
    if (bestIdx !== -1) {
      const targetName = atkMon[bestIdx].card.name;
      atkGY.push(atkMon[bestIdx].card);
      atkMon[bestIdx] = null;
      setDuelLog(`VIRE (Man-Eater Bug): Destruiu ${targetName}!`);
    }
  }

  // Cyber Jar: destroy all monsters on field
  if (c.id === 34124316) {
    for (let i = 0; i < 3; i++) {
      if (duel.plrMon[i]) { duel.plrGY.push(duel.plrMon[i].card); duel.plrMon[i] = null; }
      if (duel.oppMon[i]) { duel.oppGY.push(duel.oppMon[i].card); duel.oppMon[i] = null; }
    }
    setDuelLog('VIRE (Cyber Jar): Todos os monstros no campo foram destruídos!');
  }
}

function tryTriggerPlayerKuriboh(incomingDamage) {
  if (!duel || incomingDamage <= 0) return false;
  const kIdx = duel.plrHand.findIndex(c => c.id === 40640057 || c.name === 'Kuriboh');
  if (kIdx !== -1 && (incomingDamage >= duel.plrLP || incomingDamage >= 1200)) {
    const kuriboh = duel.plrHand.splice(kIdx, 1)[0];
    duel.plrGY.push(kuriboh);
    setDuelLog(`KURIBOH descartado da mão! Dano de ${incomingDamage} LP reduzido a 0!`);
    return true;
  }
  return false;
}

function buildPlayerDuelDeck(maxDeckPower = null) {
  sanitizeCustomDeck();
  if (state.useCustomDeck && state.customDeck.length >= 15 && state.customDeck.length <= 20) {
    const customCards = state.customDeck.map(cid => {
      const found = cardPool.find(c => c.id === cid) || FALLBACK_CARDS[0];
      return { ...found };
    });
    return customCards.sort(() => Math.random() - 0.5);
  }

  const ownedCards = cardPool.filter(c => (state.owned[c.id] || 0) > 0);
  const useOwned = ownedCards.length >= 12;
  const source = useOwned ? ownedCards : cardPool.slice(0, 30);

  if (typeof buildBalancedDeckIds === 'function') {
    const ids = buildBalancedDeckIds(source, {
      maxDP: maxDeckPower || 0,
      focus: 'ALL',
      respectOwned: useOwned
    });
    if (ids.length >= 15) {
      return ids
        .map(cid => ({ ...(cardPool.find(c => c.id === cid) || FALLBACK_CARDS[0]) }))
        .sort(() => Math.random() - 0.5);
    }
  }

  const sorted = [...source].sort((a, b) => {
    const sA = a.type.includes('Monster') ? (a.level <= 4 ? a.atk + 500 : a.atk) : 1850;
    const sB = b.type.includes('Monster') ? (b.level <= 4 ? b.atk + 500 : b.atk) : 1850;
    return sB - sA;
  });
  const deck = [];
  for (let i = 0; i < 20; i++) {
    deck.push({ ...sorted[i % sorted.length] });
  }
  return deck.sort(() => Math.random() - 0.5);
}

function getCardStarCost(card) {
  if (!card || !String(card.type || '').includes('Monster')) return 0;
  if (card.id === 64631466) return 6; // Relinquished (absorve monstro rival)
  if (card.id === 63519819) return 7; // Thousand-Eyes Restrict (absorve monstro rival)
  const lvl = Number(card.level) || 0;
  return Math.max(1, Math.min(12, lvl > 0 ? lvl : 4));
}

function getTurnMaxStars(turnNum) {
  return Math.min(12, 3 + Math.max(1, turnNum));
}

function buildAIDuelDeck(bossObj, challengeObj = null) {
  const bossAtkCaps = [1300, 1550, 1800, 2000, 2200, 2400, 2600, 2800, 3000, 9999];
  const rankedAtkCaps = [1450, 1750, 2050, 2350, 2650, 2950, 9999];
  const maxAtk = challengeObj
    ? (challengeObj.aiAtkCap || 1800)
    : bossObj
      ? (bossAtkCaps[bossObj.id] ?? 2200)
      : (rankedAtkCaps[state.rankedTierIdx] ?? 2000);
  const allowPowerSpells = challengeObj
    ? (challengeObj.aiAtkCap >= 2100)
    : bossObj ? bossObj.id >= 4 : state.rankedTierIdx >= 3;

  const reqAttr = (challengeObj && challengeObj.requiredAttr) ? String(challengeObj.requiredAttr).toUpperCase() : null;
  const maxStarCap = (challengeObj && challengeObj.maxStars) ? Number(challengeObj.maxStars) : null;

  const baseLow = cardPool.filter(c =>
    String(c.type || '').includes('Monster') &&
    (Number(c.level) || 4) <= 4 &&
    (Number(c.atk) || 0) <= maxAtk &&
    (!maxStarCap || (Number(c.level) || 4) <= maxStarCap)
  );
  const baseHigh = maxStarCap && maxStarCap <= 4
    ? []
    : cardPool.filter(c =>
        String(c.type || '').includes('Monster') &&
        (Number(c.level) || 4) >= 5 &&
        (Number(c.atk) || 0) <= maxAtk &&
        (!maxStarCap || (Number(c.level) || 4) <= maxStarCap)
      );

  const attrLow = reqAttr ? baseLow.filter(c => String(c.attribute || '').toUpperCase() === reqAttr) : [];
  const attrHigh = reqAttr ? baseHigh.filter(c => String(c.attribute || '').toUpperCase() === reqAttr) : [];

  const lowMons = attrLow.length >= 6 ? attrLow : baseLow;
  const highMons = attrHigh.length >= 2 ? attrHigh : baseHigh;
  const spellsTraps = cardPool.filter(c => {
    const t = String(c.type || '');
    if (!t.includes('Spell') && !t.includes('Trap')) return false;
    if (!allowPowerSpells && (c.name.includes('Raigeki') || c.name.includes('Dark Hole') || c.name.includes('Mirror Force'))) {
      return false;
    }
    return true;
  });

  const pickMany = (arr, n) => {
    const copy = [...arr].sort(() => Math.random() - 0.5);
    const out = [];
    for (let i = 0; i < n && copy.length; i++) out.push({ ...copy[i % copy.length] });
    return out;
  };

  const aces = (bossObj ? bossObj.aceIds : [])
    .map(id => cardPool.find(c => c.id === id))
    .filter(Boolean)
    .map(c => ({ ...c }));

  const deck = [
    ...pickMany(lowMons.length ? lowMons : cardPool, 11),
    ...pickMany(highMons.length ? highMons : (lowMons.length ? lowMons : cardPool), 4),
    ...pickMany(spellsTraps, 3),
    ...aces.slice(0, 2)
  ];
  while (deck.length < 20) {
    const fb = lowMons.length ? lowMons : cardPool;
    deck.push({ ...fb[Math.floor(Math.random() * fb.length)] });
  }
  return deck.slice(0, 20).sort(() => Math.random() - 0.5);
}

function startDuel(mode, targetObj = null) {
  const bossObj = mode === 'campaign' ? targetObj : null;
  const challengeObj = mode === 'challenge' ? targetObj : null;

  sanitizeCustomDeck();

  // Check Campaign 1st-clear Deck Power limit
  let activeMaxPower = null;
  if (mode === 'campaign' && bossObj && bossObj.maxDeckPower) {
    const alreadyCleared = Boolean(state.campaignFirstClear && state.campaignFirstClear[bossObj.id]);
    if (!alreadyCleared) {
      activeMaxPower = bossObj.maxDeckPower;
      if (state.useCustomDeck && state.customDeck.length >= 15) {
        const curPower = getDeckPower(state.customDeck);
        if (curPower > activeMaxPower) {
          const slotName = (ensureDeckSlots().name || `Deck ${state.activeDeckSlot + 1}`);
          showFmDialog(
            '⚡ PODER DO DECK ACIMA DO LIMITE',
            `Na 1ª vitória contra ${bossObj.name}, o limite é ${activeMaxPower.toLocaleString('pt-BR')} DP.\n\nSeu "${slotName}" tem ${curPower.toLocaleString('pt-BR')} DP.\n\nTroque para outro slot de Deck (🃏 no topo), ajuste suas cartas ou desative o Deck Custom (Auto-Deck se adapta ao limite).`,
            { titleColor: '#fde047' }
          );
          return;
        }
      }
    }
  }

  // Check Challenge deck requirements
  if (mode === 'challenge' && challengeObj) {
    if (!state.useCustomDeck) {
      showFmDialog(
        '🃏 DECK PERSONALIZADO NECESSÁRIO',
        `Desafios exigem um Deck Custom ativo (15–20 cartas) que cumpra as regras:\n${challengeObj.desc}\n\nAbra o Construtor de Deck (🃏 no topo) para montar e ativar um dos seus 3 decks!`,
        { titleColor: '#fde047' }
      );
      return;
    }
    const check = evaluateDeckForChallenge(challengeObj, state.customDeck);
    if (!check.ok) {
      showFmDialog(
        '🚫 DECK NÃO QUALIFICADO',
        `Seu deck atual não atende às regras de "${challengeObj.name}":\n• ${check.reasons.join('\n• ')}\n\nAjuste ou troque de slot no Construtor de Deck (🃏 no topo).`,
        { titleColor: '#f87171' }
      );
      return;
    }
  }

  if (!consumeEnergy(1)) {
    const waitStr = getEnergyCountdownText() || '05:00';
    showFmDialog('⚡ SEM ENERGIA', `Você precisa de 1 ⚡ para duelar.\nPróxima recarga (+1 ⚡) em ${waitStr}.`, { titleColor: '#f87171' });
    return;
  }
  document.getElementById('arena-energy-bar').style.display = 'none';
  document.getElementById('arena-panel-campaign').style.display = 'none';
  document.getElementById('arena-panel-challenges').style.display = 'none';
  document.getElementById('arena-panel-ranked').style.display = 'none';
  document.getElementById('arena-panel-quiz').style.display = 'none';
  document.getElementById('arena-duel-screen').style.display = 'flex';

  const plrDeck = buildPlayerDuelDeck(activeMaxPower);
  const aiDeck = buildAIDuelDeck(bossObj, challengeObj);
  const oppStartLP = challengeObj
    ? (challengeObj.lp || 4000)
    : (bossObj && bossObj.lp) ? bossObj.lp : 5000;
  const initStars = getTurnMaxStars(1);

  duel = {
    mode,
    boss: bossObj,
    challenge: challengeObj,
    turn: 1,
    isPlayerTurn: true,
    plrMaxStars: initStars,
    plrStars: initStars,
    oppMaxStars: initStars,
    oppStars: initStars,
    selectedHandIdx: null,
    attackerSlotIdx: null,
    pendingTribute: null,
    endReason: '',
    plrLP: 5000,
    oppLP: oppStartLP,
    plrDeck,
    oppDeck: aiDeck,
    plrHand: plrDeck.splice(0, 5),
    oppHand: aiDeck.splice(0, 5),
    plrMon: [null, null, null],
    plrST: [null, null, null],
    oppMon: [null, null, null],
    oppST: [null, null, null],
    plrGY: [],
    oppGY: []
  };

  document.getElementById('duel-opp-name').textContent = challengeObj
    ? challengeObj.name.toUpperCase()
    : bossObj ? bossObj.name.toUpperCase() : `RIVAL ${RANKED_TIERS[state.rankedTierIdx]}`;
  const oppPortraitEl = document.getElementById('duel-opp-portrait');
  if (oppPortraitEl) {
    if (bossObj && bossObj.portrait) {
      oppPortraitEl.src = bossObj.portrait;
      oppPortraitEl.style.display = 'block';
    } else {
      oppPortraitEl.style.display = 'none';
    }
  }
  setDuelLog(`Turno 1: Você tem ${initStars} ★ para invocar monstros!`);
  if (checkExodiaWin()) return;
  renderDuelBoard();
}

function setDuelLog(msg) {
  document.getElementById('duel-log-line').textContent = msg;
}

function applyCardEffect(card, side) {
  const isPlr = side === 'plr';
  const ownMon = isPlr ? duel.plrMon : duel.oppMon;
  const foeMon = isPlr ? duel.oppMon : duel.plrMon;
  const foeST = isPlr ? duel.oppST : duel.plrST;
  const ownGY = isPlr ? duel.plrGY : duel.oppGY;
  const foeGY = isPlr ? duel.oppGY : duel.plrGY;
  const ownDeck = isPlr ? duel.plrDeck : duel.oppDeck;
  const ownHand = isPlr ? duel.plrHand : duel.oppHand;

  if (card.name.includes('Cure') || card.name.includes('Dian Keto')) {
    if (isPlr) duel.plrLP += 1000; else duel.oppLP += 1000;
    return `${card.name}: +1000 LP!`;
  }
  if (card.name.includes('Pot of Greed') || card.name.includes('Jar of Greed')) {
    const maxDraws = card.name.includes('Pot') ? 2 : 1;
    let drawn = 0;
    for (let d = 0; d < maxDraws; d++) {
      if (ownDeck.length > 0 && ownHand.length < MAX_HAND_SIZE) {
        ownHand.push(ownDeck.shift());
        drawn++;
      }
    }
    return drawn > 0 ? `${card.name}: Comprou ${drawn} carta(s)!` : `${card.name}: Mão já está cheia (5/5).`;
  }
  if (card.name.includes('Dark Hole') || card.name.includes('Torrential')) {
    for (let i = 0; i < 3; i++) {
      if (duel.plrMon[i]) { duel.plrGY.push(duel.plrMon[i].card); duel.plrMon[i] = null; }
      if (duel.oppMon[i]) { duel.oppGY.push(duel.oppMon[i].card); duel.oppMon[i] = null; }
    }
    return `${card.name}: Todos os monstros destruídos!`;
  }
  if (card.name.includes('Raigeki')) {
    for (let i = 0; i < 3; i++) {
      if (foeMon[i]) { foeGY.push(foeMon[i].card); foeMon[i] = null; }
    }
    return `${card.name}: Campo rival destruído!`;
  }
  if (card.name.includes('Fissure')) {
    let lowIdx = -1;
    let lowAtk = Infinity;
    const foeSide = isPlr ? 'opp' : 'plr';
    foeMon.forEach((m, idx) => {
      if (m) {
        const dynAtk = getDynamicAtk(m, foeSide);
        if (dynAtk < lowAtk) { lowAtk = dynAtk; lowIdx = idx; }
      }
    });
    if (lowIdx !== -1) {
      const name = foeMon[lowIdx].card.name;
      foeGY.push(foeMon[lowIdx].card);
      foeMon[lowIdx] = null;
      return `${card.name}: Destruiu ${name}!`;
    }
    return `${card.name}: Nenhum alvo no campo.`;
  }
  if (card.name.includes("Harpie's Feather Duster") || card.name.includes('Heavy Storm')) {
    let destroyed = 0;
    for (let i = 0; i < 3; i++) {
      if (foeST[i]) { foeGY.push(foeST[i].card); foeST[i] = null; destroyed++; }
    }
    return destroyed > 0
      ? `${card.name}: Destruiu ${destroyed} M/A rival(is)!`
      : `${card.name}: Nenhuma M/A rival para destruir.`;
  }
  if (card.name.includes('Mystical Space Typhoon')) {
    const stIdx = foeST.findIndex(s => s !== null);
    if (stIdx !== -1) {
      const stName = foeST[stIdx].card.name;
      foeGY.push(foeST[stIdx].card);
      foeST[stIdx] = null;
      return `${card.name}: Destruiu ${stName} na zona M/A!`;
    }
    return `${card.name}: Nenhuma M/A rival para destruir.`;
  }
  if (card.name.includes('Monster Reborn') || card.name.includes('Call of the Haunted')) {
    const emptySlot = ownMon.findIndex(s => s === null);
    const monInGY = ownGY.filter(c => c.type.includes('Monster')).sort((a, b) => b.atk - a.atk);
    if (emptySlot !== -1 && monInGY.length > 0) {
      const revived = monInGY[0];
      const gyIdx = ownGY.indexOf(revived);
      if (gyIdx !== -1) ownGY.splice(gyIdx, 1);
      ownMon[emptySlot] = { card: { ...revived }, pos: 'ATK', attacked: duel.turn === 1 && isPlr, changedPos: true, atkMod: 0, defMod: 0 };
      return `${card.name}: Reviveu ${revived.name}!`;
    }
    return `${card.name}: Sem monstros no Cemitério ou espaço livre.`;
  }
  if (card.name.includes('Change of Heart') || card.name.includes('Snatch Steal')) {
    const emptySlot = ownMon.findIndex(s => s === null);
    const foeSide = isPlr ? 'opp' : 'plr';
    let bestIdx = -1;
    let bestAtk = -1;
    foeMon.forEach((m, idx) => {
      if (m) {
        const dynAtk = getDynamicAtk(m, foeSide);
        if (dynAtk > bestAtk) { bestAtk = dynAtk; bestIdx = idx; }
      }
    });
    if (bestIdx !== -1 && emptySlot !== -1) {
      const stolen = foeMon[bestIdx];
      foeMon[bestIdx] = null;
      ownMon[emptySlot] = { ...stolen, pos: 'ATK', attacked: duel.turn === 1 && isPlr, changedPos: true };
      return `${card.name}: Tomou controle de ${stolen.card.name}!`;
    }
    return `${card.name}: Sem alvo ou espaço livre no campo.`;
  }
  if (card.name.includes('United We Stand') || card.name.includes('Toon World')) {
    const boost = card.name.includes('United') ? 800 : 500;
    let boostedAny = false;
    ownMon.forEach(m => {
      if (m) { m.atkMod = (m.atkMod || 0) + boost; boostedAny = true; }
    });
    return boostedAny
      ? `${card.name}: +${boost} ATK aos monstros!`
      : `${card.name}: Nenhum monstro seu no campo para fortalecer.`;
  }
  if (card.name.includes('Stop Defense')) {
    let flipped = 0;
    foeMon.forEach(m => {
      if (m && m.pos === 'DEF') { m.pos = 'ATK'; flipped++; }
    });
    return flipped > 0
      ? `${card.name}: ${flipped} monstro(s) rival(is) forçado(s) para ATK!`
      : `${card.name}: Nenhum monstro rival em Defesa.`;
  }

  // Balanced fallback for generic/unmapped spells: +300 ATK to strongest own monster, or 300 direct burn
  let ownBestIdx = -1;
  let ownBestAtk = -1;
  ownMon.forEach((m, idx) => {
    if (m) {
      const dynAtk = getDynamicAtk(m, side);
      if (dynAtk > ownBestAtk) { ownBestAtk = dynAtk; ownBestIdx = idx; }
    }
  });
  if (ownBestIdx !== -1) {
    ownMon[ownBestIdx].atkMod = (ownMon[ownBestIdx].atkMod || 0) + 300;
    return `${card.name}: +300 ATK para ${ownMon[ownBestIdx].card.name}!`;
  }
  if (isPlr) duel.oppLP -= 300; else duel.plrLP -= 300;
  return `${card.name}: causou 300 de dano direto!`;
}

function checkReactiveTraps(eventType, actingSide, targetSlotIdx) {
  if (!duel || isJinzoOnField()) return false;
  const defenderSide = actingSide === 'plr' ? 'opp' : 'plr';
  const defST = defenderSide === 'plr' ? duel.plrST : duel.oppST;
  const defGY = defenderSide === 'plr' ? duel.plrGY : duel.oppGY;
  const actMon = actingSide === 'plr' ? duel.plrMon : duel.oppMon;
  const actGY = actingSide === 'plr' ? duel.plrGY : duel.oppGY;

  if (eventType === 'ON_ATTACK') {
    const mfIdx = defST.findIndex(s => s && s.card.name.includes('Mirror Force'));
    if (mfIdx !== -1) {
      const trapCard = defST[mfIdx].card;
      defGY.push(trapCard);
      defST[mfIdx] = null;
      for (let i = 0; i < 3; i++) {
        if (actMon[i] && actMon[i].pos === 'ATK') {
          actGY.push(actMon[i].card);
          actMon[i] = null;
        }
      }
      setDuelLog(`ARMADILHA ATIVADA: ${trapCard.name}! Atacantes destruídos!`);
      return true;
    }
    const wabIdx = defST.findIndex(s => s && s.card.name.includes('Waboku'));
    if (wabIdx !== -1) {
      const trapCard = defST[wabIdx].card;
      defGY.push(trapCard);
      defST[wabIdx] = null;
      for (let i = 0; i < 3; i++) {
        if (actMon[i]) actMon[i].attacked = true;
      }
      setDuelLog(`ARMADILHA ATIVADA: ${trapCard.name}! Fase de Batalha bloqueada!`);
      return true;
    }
  }

  if (eventType === 'ON_SUMMON') {
    const summoned = actMon[targetSlotIdx];
    if (!summoned) return false;
    const thIdx = defST.findIndex(s => s && s.card.name.includes('Trap Hole'));
    if (thIdx !== -1 && getDynamicAtk(summoned, actingSide) >= 1000) {
      const trapCard = defST[thIdx].card;
      defGY.push(trapCard);
      defST[thIdx] = null;
      actGY.push(summoned.card);
      actMon[targetSlotIdx] = null;
      setDuelLog(`ARMADILHA ATIVADA: ${trapCard.name} destruiu ${summoned.card.name}!`);
      return true;
    }
    const ttIdx = defST.findIndex(s => s && s.card.name.includes('Torrential Tribute'));
    if (ttIdx !== -1) {
      const trapCard = defST[ttIdx].card;
      defGY.push(trapCard);
      defST[ttIdx] = null;
      for (let i = 0; i < 3; i++) {
        if (duel.plrMon[i]) { duel.plrGY.push(duel.plrMon[i].card); duel.plrMon[i] = null; }
        if (duel.oppMon[i]) { duel.oppGY.push(duel.oppMon[i].card); duel.oppMon[i] = null; }
      }
      setDuelLog(`ARMADILHA ATIVADA: ${trapCard.name}! Campo limpo!`);
      return true;
    }
  }
  return false;
}

function renderDuelBoard() {
  if (!duel) return;
  document.getElementById('duel-opp-lp').textContent = Math.max(0, duel.oppLP);
  document.getElementById('duel-player-lp').textContent = Math.max(0, duel.plrLP);
  document.getElementById('duel-opp-stars').textContent = `${duel.oppStars}/${duel.oppMaxStars}`;
  document.getElementById('duel-plr-stars').textContent = `${duel.plrStars}/${duel.plrMaxStars}`;
  document.getElementById('duel-turn-badge').textContent = `TURNO ${duel.turn} • ${duel.isPlayerTurn ? 'SEU TURNO' : 'TURNO RIVAL'}`;

  const renderSlot = (slotObj, zoneName, idx) => {
    if (!slotObj) return `<div class="board-slot"></div>`;
    const c = slotObj.card;
    const isMon = c.type.includes('Monster');
    const isOppMon = zoneName === 'opp-mon';
    const isPlrMon = zoneName === 'plr-mon';
    const isPlrST = zoneName === 'plr-st';
    const isOppST = zoneName === 'opp-st';

    let extraClass = '';
    if (isOppMon && duel.attackerSlotIdx !== null) extraClass = 'targetable';
    if (isPlrMon && duel.pendingTribute) extraClass = 'tribute-target';
    if (isPlrST && duel.isPlayerTurn && !duel.pendingTribute) extraClass = 'st-playable';

    let inlineHighlight = '';
    if (isPlrMon && duel.attackerSlotIdx === idx) {
      inlineHighlight = 'style="border-color:#fde047; box-shadow:0 0 10px rgba(253,224,71,0.75);"';
    } else if (isPlrMon && duel.pendingTribute && duel.pendingTribute.chosen.includes(idx)) {
      inlineHighlight = 'style="border-color:#f97316; box-shadow:0 0 12px rgba(249,115,22,0.9); opacity:0.75;"';
    }

    const slotSide = isPlrMon ? 'plr' : 'opp';
    const totalAtk = isMon ? getDynamicAtk(slotObj, slotSide) : 0;
    const totalDef = isMon ? getDynamicDef(slotObj) : 0;
    const canChangePos = isPlrMon && isMon && duel.isPlayerTurn && !slotObj.changedPos && !slotObj.attacked && !duel.pendingTribute;

    if (isOppST) {
      return `
        <div class="board-slot">
          <div class="field-card-box">
            <div class="field-card-art">
              <div style="width:100%; height:100%; background:linear-gradient(135deg, #291806, #0e172a); border:1px solid var(--gold-antique); display:flex; align-items:center; justify-content:center; font-size:12px; color:var(--gold-mid);">👁️</div>
            </div>
            <div class="field-stat-plaque tabular">SET</div>
          </div>
        </div>
      `;
    }

    return `
      <div class="board-slot ${extraClass}" data-slot-zone="${zoneName}" data-slot-idx="${idx}" ${inlineHighlight}>
        ${canChangePos ? `<button type="button" class="pos-toggle-btn" data-toggle-pos-idx="${idx}" title="Mudar posição ATK/DEF">⇄</button>` : ''}
        <div class="field-card-box">
          <div class="field-card-art ${slotObj.pos === 'DEF' ? 'def-pos' : ''}">
            <img src="https://images.ygoprodeck.com/images/cards_cropped/${c.id}.jpg" alt="${escapeHtml(c.name)}" />
          </div>
          <div class="field-stat-plaque tabular" style="${isMon && slotObj.pos === 'DEF' ? 'color:#7dd3fc; border-top-color:#38bdf8;' : ''}">
            ${isMon ? `${slotObj.pos === 'DEF' ? '🛡' : '⚔'} ${totalAtk}/${totalDef}` : (c.type.includes('Trap') ? 'ARMAD. SET' : 'MAGIA SET')}
          </div>
        </div>
      </div>
    `;
  };

  document.getElementById('row-opp-st').innerHTML = duel.oppST.map((s, i) => renderSlot(s, 'opp-st', i)).join('');
  document.getElementById('row-opp-mon').innerHTML = duel.oppMon.map((m, i) => renderSlot(m, 'opp-mon', i)).join('');
  document.getElementById('row-plr-mon').innerHTML = duel.plrMon.map((m, i) => renderSlot(m, 'plr-mon', i)).join('');
  document.getElementById('row-plr-st').innerHTML = duel.plrST.map((s, i) => renderSlot(s, 'plr-st', i)).join('');

  document.getElementById('duel-hand-bar').innerHTML = duel.plrHand.map((c, idx) => {
    const isMon = c.type.includes('Monster');
    const cost = getCardStarCost(c);
    const affordable = !isMon || duel.plrStars >= cost;
    return `
      <div class="hand-card-item ${duel.selectedHandIdx === idx ? 'selected' : ''}" data-hand-idx="${idx}" style="opacity:${affordable ? '1' : '0.46'};">
        <img src="https://images.ygoprodeck.com/images/cards_cropped/${c.id}.jpg" alt="" style="width:100%; height:56px; object-fit:cover; display:block;" />
        <div class="tabular" style="height:18px; line-height:18px; font-size:8px; font-weight:800; text-align:center; background:#120d08; color:${isMon ? (affordable ? '#fde047' : '#f87171') : '#7dd3fc'};">
          ${isMon ? `${c.atk}/${c.def}` : (c.type.includes('Trap') ? 'ARMAD.' : 'MAGIA')}
        </div>
      </div>
    `;
  }).join('');

  const selCard = duel.selectedHandIdx !== null ? duel.plrHand[duel.selectedHandIdx] : null;
  const selIsMon = selCard && selCard.type.includes('Monster');
  const selCost = selCard ? getCardStarCost(selCard) : 0;
  const canAffordMon = !selIsMon || (duel.plrStars >= selCost && duel.plrMon.some(s => s === null));
  const canAct = duel.isPlayerTurn && selCard !== null && canAffordMon;
  const btnPrimary = document.getElementById('btn-duel-summon-atk');
  const btnSecondary = document.getElementById('btn-duel-summon-def');
  const btnDiscard = document.getElementById('btn-duel-discard');

  btnPrimary.disabled = !canAct;
  btnSecondary.disabled = !canAct;
  btnDiscard.disabled = !(duel.isPlayerTurn && selCard !== null);

  if (!selCard) {
    btnPrimary.textContent = 'INVOCAR ATK';
    btnSecondary.textContent = 'INVOCAR DEF';
  } else if (selIsMon) {
    btnPrimary.textContent = `ATK (${selCost}★)`;
    btnSecondary.textContent = `DEF (${selCost}★)`;
  } else if (selCard.type.includes('Trap')) {
    btnPrimary.textContent = 'BAIXAR ARMAD.';
    btnSecondary.disabled = true;
    btnSecondary.textContent = 'SET ST';
  } else {
    btnPrimary.textContent = 'ATIVAR MAGIA';
    btnSecondary.textContent = 'BAIXAR (SET)';
  }

  document.getElementById('btn-duel-battle').textContent = duel.attackerSlotIdx !== null ? 'CANCELAR ATK' : 'PASSAR TURNO';
}

function completePlayerSummon(card, pos, handIdx) {
  const cost = getCardStarCost(card);
  if (duel.plrStars < cost) {
    setDuelLog(`Precisa de ${cost} ★ (você tem ${duel.plrStars} ★)!`);
    return;
  }
  const emptyIdx = duel.plrMon.findIndex(s => s === null);
  if (emptyIdx === -1) {
    setDuelLog('Campo de monstros cheio (máx. 3)!');
    return;
  }

  duel.plrStars -= cost;
  duel.plrMon[emptyIdx] = { card, pos, attacked: duel.turn === 1, changedPos: true, atkMod: 0, defMod: 0 };
  duel.plrHand.splice(handIdx, 1);
  duel.selectedHandIdx = null;
  setDuelLog(`Invocou ${card.name} (${cost}★) em ${pos}! Restam ${duel.plrStars}★.`);

  if (!checkReactiveTraps('ON_SUMMON', 'plr', emptyIdx)) {
    applyOnSummonEffect(emptyIdx, 'plr');
  }
  checkDuelEnd();
  renderDuelBoard();
}

function playerPlaySelectedCard(actionMode) {
  if (!duel || !duel.isPlayerTurn || duel.selectedHandIdx === null) return;
  const handIdx = duel.selectedHandIdx;
  const card = duel.plrHand[handIdx];

  if (!card.type.includes('Monster')) {
    // Set face-down in ST zone
    if (actionMode === 'DEF' || card.type.includes('Trap')) {
      const stSlot = duel.plrST.findIndex(s => s === null);
      if (stSlot === -1) {
        setDuelLog('Zona de Magias e Armadilhas cheia (máx. 3)!');
        return;
      }
      duel.plrST[stSlot] = { card, setTurn: duel.turn };
      duel.plrHand.splice(handIdx, 1);
      duel.selectedHandIdx = null;
      setDuelLog(`${card.name} baixada na zona M/A!`);
      renderDuelBoard();
      return;
    }

    // Activate Spell immediately from hand
    duel.plrHand.splice(handIdx, 1);
    duel.selectedHandIdx = null;
    duel.plrGY.push(card);
    const msg = applyCardEffect(card, 'plr');
    setDuelLog(msg);
    if (checkExodiaWin()) return;
    checkDuelEnd();
    renderDuelBoard();
    return;
  }

  completePlayerSummon(card, actionMode, handIdx);
}

function playerDiscardSelectedCard() {
  if (!duel || !duel.isPlayerTurn || duel.selectedHandIdx === null) return;
  const handIdx = duel.selectedHandIdx;
  const [discarded] = duel.plrHand.splice(handIdx, 1);
  duel.selectedHandIdx = null;
  if (discarded) {
    duel.plrGY.push(discarded);
    setDuelLog(`Descartou ${discarded.name} (compra até 2 cartas no próximo turno).`);
  }
  renderDuelBoard();
}

function executePlayerAttack(attackerIdx, targetIdx) {
  const atkSlot = duel.plrMon[attackerIdx];
  if (!atkSlot || atkSlot.pos !== 'ATK' || atkSlot.attacked) return;

  atkSlot.attacked = true;
  duel.attackerSlotIdx = null;

  // Check if AI has reactive battle traps (e.g. Mirror Force, Waboku)
  if (checkReactiveTraps('ON_ATTACK', 'plr', attackerIdx)) {
    if (checkDuelEnd()) return;
    const moreAfterTrap = duel.plrMon.some(m => m && m.pos === 'ATK' && !m.attacked);
    if (!moreAfterTrap) {
      duel.isPlayerTurn = false;
      renderDuelBoard();
      setTimeout(() => { if (duel) runTacticalAITurn(); }, 550);
    } else {
      renderDuelBoard();
    }
    return;
  }

  const baseAtk = getDynamicAtk(atkSlot, 'plr');

  if (targetIdx === null) {
    duel.oppLP -= baseAtk;
    setDuelLog(`${atkSlot.card.name} atacou diretamente (-${baseAtk} LP)!`);
  } else {
    const defSlot = duel.oppMon[targetIdx];
    if (!defSlot) return;

    const atkVal = baseAtk;
    const defVal = defSlot.pos === 'ATK'
      ? getDynamicAtk(defSlot, 'opp')
      : getDynamicDef(defSlot);

    if (atkVal > defVal) {
      duel.oppGY.push(defSlot.card);
      duel.oppMon[targetIdx] = null;
      if (defSlot.pos === 'ATK') {
        const diff = atkVal - defVal;
        duel.oppLP -= diff;
        setDuelLog(`Destruiu ${defSlot.card.name} (-${diff} LP)!`);
      } else {
        setDuelLog(`Destruiu ${defSlot.card.name} em Defesa!`);
        applyFlipOrDefDestroyEffect(defSlot, 'opp');
      }
    } else if (atkVal < defVal) {
      const diff = defVal - atkVal;
      if (!tryTriggerPlayerKuriboh(diff)) {
        duel.plrLP -= diff;
        setDuelLog(`Contra-ataque! Você perdeu ${diff} LP.`);
      }
      if (defSlot.pos === 'ATK') {
        duel.plrGY.push(atkSlot.card);
        duel.plrMon[attackerIdx] = null;
      }
    } else {
      if (defSlot.pos === 'ATK') {
        duel.plrGY.push(atkSlot.card);
        duel.oppGY.push(defSlot.card);
        duel.plrMon[attackerIdx] = null;
        duel.oppMon[targetIdx] = null;
      }
      setDuelLog('Empate na batalha!');
    }
  }

  if (checkDuelEnd()) return;
  // Auto-end player turn only once all eligible ATK monsters on board have attacked
  const hasMoreAttackers = duel.plrMon.some(m => m && m.pos === 'ATK' && !m.attacked);
  if (!hasMoreAttackers) {
    duel.isPlayerTurn = false;
    renderDuelBoard();
    setTimeout(() => {
      if (duel) runTacticalAITurn();
    }, 500);
  } else {
    renderDuelBoard();
  }
}

function runTacticalAITurn() {
  if (!duel) return;
  duel.isPlayerTurn = false;
  duel.pendingTribute = null;
  renderDuelBoard();

  setTimeout(() => {
    if (!duel) return;
    const aiLogs = [];
    if (duel.oppHand.length < MAX_HAND_SIZE) {
      if (duel.oppDeck.length === 0) {
        duel.oppLP = 0;
        duel.endReason = 'DECK OUT! O baralho do oponente acabou!';
        checkDuelEnd();
        return;
      }
      let aiDrawn = 0;
      while (duel.oppHand.length < MAX_HAND_SIZE && duel.oppDeck.length > 0 && aiDrawn < 2) {
        duel.oppHand.push(duel.oppDeck.shift());
        aiDrawn++;
      }
    }

    // 1. AI Sets Trap Cards in oppST
    for (let i = duel.oppHand.length - 1; i >= 0; i--) {
      const c = duel.oppHand[i];
      if (c.type.includes('Trap')) {
        const stSlot = duel.oppST.findIndex(s => s === null);
        if (stSlot !== -1) {
          duel.oppST[stSlot] = { card: c, setTurn: duel.turn };
          duel.oppHand.splice(i, 1);
          break;
        }
      }
    }

    // 2. AI Evaluates & Activates Spell Cards Tactically
    const spellIdx = duel.oppHand.findIndex(c => c.type.includes('Spell'));
    if (spellIdx !== -1) {
      const sp = duel.oppHand[spellIdx];
      const plrCount = duel.plrMon.filter(Boolean).length;
      const oppCount = duel.oppMon.filter(Boolean).length;
      const shouldUse = !sp.name.includes('Dark Hole') || plrCount > oppCount;
      if (shouldUse) {
        duel.oppHand.splice(spellIdx, 1);
        duel.oppGY.push(sp);
        const msg = applyCardEffect(sp, 'opp');
        aiLogs.push(`Rival: ${msg}`);
        setDuelLog(`Rival: ${msg}`);
        if (checkDuelEnd()) return;
      }
    }

    // 3. AI Star-Mana Summoning (same rules as player)
    duel.oppMaxStars = getTurnMaxStars(duel.turn);
    duel.oppStars = duel.oppMaxStars;

    let summonedLoop = true;
    while (summonedLoop && duel) {
      summonedLoop = false;
      const slot = duel.oppMon.findIndex(s => s === null);
      if (slot === -1) break;

      const playableMons = duel.oppHand
        .map((c, idx) => ({ c, idx, cost: getCardStarCost(c) }))
        .filter(x => x.c.type.includes('Monster') && x.cost <= duel.oppStars)
        .sort((a, b) => (b.c.atk || 0) - (a.c.atk || 0));

      if (playableMons.length) {
        const pick = playableMons[0];
        const maxPlrAtk = Math.max(0, ...duel.plrMon.filter(Boolean).map(m => getDynamicAtk(m, 'plr')));
        const pos = (maxPlrAtk > pick.c.atk && pick.c.def > pick.c.atk) ? 'DEF' : 'ATK';
        duel.oppStars -= pick.cost;
        duel.oppMon[slot] = { card: pick.c, pos, attacked: false, changedPos: true, atkMod: 0, defMod: 0 };
        duel.oppHand.splice(pick.idx, 1);
        if (!checkReactiveTraps('ON_SUMMON', 'opp', slot)) {
          applyOnSummonEffect(slot, 'opp');
        } else {
          aiLogs.push(document.getElementById('duel-log-line').textContent);
        }
        if (checkDuelEnd()) return;
        summonedLoop = true;
      }
    }

    if (checkDuelEnd()) return;

    // 4. AI Battle Phase & Reactive Traps
    for (let aiIdx = 0; aiIdx < 3; aiIdx++) {
      const aiMon = duel.oppMon[aiIdx];
      if (!aiMon || aiMon.pos !== 'ATK' || !duel) continue;

      const targets = duel.plrMon.map((m, i) => m ? { m, i } : null).filter(Boolean);
      if (!targets.length) {
        if (checkReactiveTraps('ON_ATTACK', 'opp', aiIdx)) {
          aiLogs.push(document.getElementById('duel-log-line').textContent);
          break;
        }
        const dmg = getDynamicAtk(aiMon, 'opp');
        if (!tryTriggerPlayerKuriboh(dmg)) {
          duel.plrLP -= dmg;
          aiLogs.push(`${aiMon.card.name} atacou direto (-${dmg} LP)`);
        } else {
          aiLogs.push(`Kuriboh bloqueou ${dmg} LP!`);
        }
      } else {
        const beatable = targets
          .map(t => {
            const effAtk = getDynamicAtk(aiMon, 'opp');
            const defVal = t.m.pos === 'ATK' ? getDynamicAtk(t.m, 'plr') : getDynamicDef(t.m);
            return { ...t, effAtk, defVal };
          })
          .filter(t => t.effAtk > t.defVal)
          .sort((a, b) => b.defVal - a.defVal);

        if (beatable.length) {
          if (checkReactiveTraps('ON_ATTACK', 'opp', aiIdx)) {
            aiLogs.push(document.getElementById('duel-log-line').textContent);
            break;
          }
          const chosen = beatable[0];
          duel.plrGY.push(chosen.m.card);
          duel.plrMon[chosen.i] = null;
          if (chosen.m.pos === 'ATK') {
            const dmg = chosen.effAtk - chosen.defVal;
            if (!tryTriggerPlayerKuriboh(dmg)) {
              duel.plrLP -= dmg;
              aiLogs.push(`${aiMon.card.name} destruiu ${chosen.m.card.name} (-${dmg} LP)`);
            } else {
              aiLogs.push(`${aiMon.card.name} destruiu ${chosen.m.card.name} (Kuriboh!)`);
            }
          } else {
            applyFlipOrDefDestroyEffect(chosen.m, 'plr');
            aiLogs.push(`${aiMon.card.name} destruiu ${chosen.m.card.name} (DEF)`);
          }
        }
      }
    }

    if (checkDuelEnd()) return;

    duel.turn++;
    duel.isPlayerTurn = true;
    duel.plrMaxStars = getTurnMaxStars(duel.turn);
    duel.plrStars = duel.plrMaxStars;
    duel.attackerSlotIdx = null;
    duel.pendingTribute = null;
    duel.plrMon.forEach(m => { if (m) { m.attacked = false; m.changedPos = false; } });
    let drawnCount = 0;
    if (duel.plrHand.length < MAX_HAND_SIZE) {
      if (duel.plrDeck.length === 0) {
        duel.plrLP = 0;
        duel.endReason = 'DECK OUT! Seu baralho ficou sem cartas!';
        checkDuelEnd();
        return;
      }
      while (duel.plrHand.length < MAX_HAND_SIZE && duel.plrDeck.length > 0 && drawnCount < 2) {
        duel.plrHand.push(duel.plrDeck.shift());
        drawnCount++;
      }
    }
    if (checkExodiaWin()) return;
    if (aiLogs.length) {
      setDuelLog(`${aiLogs[aiLogs.length - 1]} • Turno ${duel.turn} (${duel.plrStars}★, +${drawnCount}c)`);
    } else {
      setDuelLog(`Turno ${duel.turn}: ${duel.plrStars} ★ • +${drawnCount} carta(s) comprada(s)!`);
    }
    renderDuelBoard();
  }, 650);
}

function checkDuelEnd() {
  if (!duel) return true;
  if (duel.oppLP <= 0) {
    state.stats.duelsWon++;
    let reward = 200;
    let dropCard = null;
    let extraLine = duel.endReason ? `${duel.endReason}\n` : '';

    if (duel.mode === 'campaign' && duel.boss) {
      if (!state.campaignFirstClear) state.campaignFirstClear = {};
      const isFirstClear = !state.campaignFirstClear[duel.boss.id];
      if (isFirstClear) {
        reward = duel.boss.reward;
        state.campaignFirstClear[duel.boss.id] = true;
        extraLine += '★ Bônus de 1ª Vitória no Chefe!\n';
      } else {
        reward = Math.min(400, Math.round(duel.boss.reward * 0.25) + 120);
        extraLine += 'Revanche concluída!\n';
      }

      // Boss Card Drop: 100% on 1st clear, 40% on rematches
      if (duel.boss.aceIds && duel.boss.aceIds.length && (isFirstClear || Math.random() < 0.40)) {
        const dropId = duel.boss.aceIds[Math.floor(Math.random() * duel.boss.aceIds.length)];
        const found = cardPool.find(c => c.id === dropId);
        if (found) {
          dropCard = found;
          state.owned[found.id] = (state.owned[found.id] || 0) + 1;
          recordCardAcquisition(found);
        }
      }

      if (duel.boss.id === CAMPAIGN_BOSSES.length - 1) {
        state.campaignClearedFinal = true;
      }
      if (duel.boss.id === state.campaignUnlocked && state.campaignUnlocked < CAMPAIGN_BOSSES.length - 1) {
        state.campaignUnlocked++;
      }
    } else if (duel.mode === 'challenge' && duel.challenge) {
      if (!state.challengeFirstClear) state.challengeFirstClear = {};
      const ch = duel.challenge;
      const isFirst = !state.challengeFirstClear[ch.id];
      if (isFirst) {
        reward = ch.rewardGold || 400;
        state.challengeFirstClear[ch.id] = true;
        if (ch.rewardPacks > 0) {
          state.freePacksLeft = (state.freePacksLeft || 0) + ch.rewardPacks;
          extraLine += `★ 1ª Vitória no Desafio! 🎁 +${ch.rewardPacks} Booster(s) Grátis!\n`;
        } else {
          extraLine += '★ 1ª Vitória no Desafio!\n';
        }
      } else {
        reward = 220;
        extraLine += 'Desafio repetido concluído!\n';
      }
    } else if (duel.mode === 'ranked') {
      reward = 300;
      const rankedDust = 40 + (Number(state.rankedTierIdx) || 0) * 15;
      state.fusionDust = (Number(state.fusionDust) || 0) + rankedDust;
      extraLine += `✨ +${rankedDust} Pó de Fusão!\n`;
      state.rankedWinStreak++;
      state.rankedLossStreak = 0;
      if (state.rankedWinStreak >= 5) {
        state.rankedWinStreak = 0;
        if (state.rankedTierIdx < RANKED_TIERS.length - 1) {
          state.rankedTierIdx++;
          extraLine += `⬆ PROMOVIDO para ${RANKED_TIERS[state.rankedTierIdx]}!\n`;
        }
      }
    }

    state.coins += reward;
    state.stats.goldEarned += reward;
    saveState();
    updateHUD();
    duel = null;
    renderArenaHub();
    showFmDialog('🏆 VITÓRIA NO DUELO!', `${extraLine}Recompensa: +${reward.toLocaleString('pt-BR')} G`, {
      titleColor: '#4ade80',
      dropCard
    });
    return true;
  }

  if (duel.plrLP <= 0) {
    state.stats.duelsLost++;
    let extraLine = duel.endReason ? `${duel.endReason}\n` : 'Seus Pontos de Vida chegaram a 0.\n';
    if (duel.mode === 'ranked') {
      state.rankedLossStreak++;
      state.rankedWinStreak = 0;
      if (state.rankedLossStreak >= 3) {
        state.rankedLossStreak = 0;
        if (state.rankedTierIdx > 0) {
          state.rankedTierIdx--;
          extraLine += `⬇ Rebaixado para ${RANKED_TIERS[state.rankedTierIdx]}.`;
        }
      }
    }
    saveState();
    updateHUD();
    duel = null;
    renderArenaHub();
    showFmDialog('💀 DERROTA', extraLine.trim(), { titleColor: '#f87171' });
    return true;
  }
  return false;
}
