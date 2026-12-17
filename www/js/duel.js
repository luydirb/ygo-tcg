'use strict';

/* ==================== DUEL ENGINE (REGRAS OFICIAIS YU-GI-OH!: TRIBUTOS • 1 INVOC./TURNO • MÃO 6) ==================== */
let duel = null;
const MAX_HAND_SIZE = 6;
const MAX_END_HAND_SIZE = 6;

function isSpecialOnlyMonster(card) {
  if (!card || !String(card.type || '').includes('Monster')) return false;
  const t = String(card.type || '');
  return t.includes('Fusion') || t.includes('Ritual') || Number(card.id) === 25833572;
}

function getRequiredTributes(card) {
  if (!card || !String(card.type || '').includes('Monster')) return 0;
  const lv = typeof getCardStarCost === 'function' ? getCardStarCost(card) : (Number(card.level) || 4);
  // Opção 2 (Tributo Compacto para 3 zonas): ★1–4 = 0 tributos; ★5+ = 1 tributo no campo!
  if (lv >= 5) return 1;
  return 0;
}

const EXODIA_IDS = [33396948, 7902349, 70903634, 44519536, 8124921];

function hasCardName(card, term) {
  if (!card) return false;
  return String(card.name || '').includes(term) || String(card.nameEn || '').includes(term);
}

/* ==================== BATTLE FX HELPERS ==================== */
function duelFxShake() {
  const grid = document.getElementById('duel-board-grid');
  if (!grid) return;
  grid.classList.remove('duel-anim-shake');
  void grid.offsetWidth;
  grid.classList.add('duel-anim-shake');
  if (typeof AudioEngine !== 'undefined') {
    AudioEngine.vibrate(25);
  } else if (navigator.vibrate) {
    try { navigator.vibrate(25); } catch (e) {}
  }
}

function duelFxSlotPos(rowId, slotIdx) {
  const grid = document.getElementById('duel-board-grid');
  const row = document.getElementById(rowId);
  if (!grid || !row) return { x: 50, y: 50 };
  const gRect = grid.getBoundingClientRect();
  const slotEl = row.children[slotIdx];
  const sRect = slotEl ? slotEl.getBoundingClientRect() : row.getBoundingClientRect();
  if (!gRect.width || !gRect.height) return { x: 50, y: 50 };
  const x = ((sRect.left + sRect.width / 2 - gRect.left) / gRect.width) * 100;
  const y = ((sRect.top + sRect.height / 2 - gRect.top) / gRect.height) * 100;
  return { x, y };
}

function duelFxFlash() {
  const layer = document.getElementById('duel-fx-layer');
  if (!layer) return;
  const fl = document.createElement('div');
  fl.className = 'duel-fx-flash';
  layer.appendChild(fl);
  setTimeout(() => fl.remove(), 400);
}

function duelFxSummon(side, slotIdx, card) {
  const rowId = side === 'plr' ? 'row-plr-mon' : 'row-opp-mon';
  const row = document.getElementById(rowId);
  const layer = document.getElementById('duel-fx-layer');
  if (row && row.children[slotIdx]) {
    const box = row.children[slotIdx].querySelector('.ygo-anime-card, .field-card-box');
    if (box) {
      box.classList.remove('duel-anim-summon');
      void box.offsetWidth;
      box.classList.add('duel-anim-summon');
    }
  }
  if (layer) {
    const pos = duelFxSlotPos(rowId, slotIdx);
    const ring = document.createElement('div');
    ring.className = 'duel-fx-ring';
    ring.style.left = `${pos.x}%`;
    ring.style.top = `${pos.y}%`;
    layer.appendChild(ring);
    setTimeout(() => ring.remove(), 520);

    const isBossMon = card && (getCardStarCost(card) >= 7 || (Number(card.atk) || 0) >= 2400);
    if (isBossMon) {
      const cut = document.createElement('div');
      cut.className = 'duel-fx-cutin';
      cut.innerHTML = `
        <img src="${getCardArtUrl(card.id)}" alt="" style="width:42px; height:42px; object-fit:cover; border:2px solid #fff; box-shadow:0 2px 10px rgba(0,0,0,0.8);" />
        <div style="text-align:left;">
          <div style="font-size:8.5px; font-weight:900; letter-spacing:0.12em; color:#082f49;">★ INVOCAÇÃO SUPREMA ★</div>
          <div class="font-cinzel" style="font-size:13px; font-weight:900; color:#fff; text-shadow:0 2px 6px #000;">${escapeHtml(card.name)}</div>
        </div>
      `;
      layer.appendChild(cut);
      duelFxShake();
      setTimeout(() => cut.remove(), 920);
    }
  }
}

function duelFxImpact(targetRowId, targetIdx, dmgText, destroyed, isDirect = false) {
  const layer = document.getElementById('duel-fx-layer');
  if (!layer) return;
  const pos = isDirect
    ? { x: 50, y: targetRowId === 'row-opp-mon' ? 22 : 78 }
    : duelFxSlotPos(targetRowId, targetIdx);

  const slash = document.createElement('div');
  slash.className = 'duel-fx-slash';
  slash.style.left = `${pos.x}%`;
  slash.style.top = `${pos.y}%`;
  layer.appendChild(slash);
  setTimeout(() => slash.remove(), 380);

  if (destroyed) {
    for (let i = 0; i < 10; i++) {
      const sh = document.createElement('div');
      sh.className = 'duel-fx-shard';
      const ang = (Math.PI * 2 * i) / 10 + Math.random() * 0.4;
      const dist = 28 + Math.random() * 34;
      sh.style.left = `${pos.x}%`;
      sh.style.top = `${pos.y}%`;
      sh.style.setProperty('--tx', `${Math.cos(ang) * dist}px`);
      sh.style.setProperty('--ty', `${Math.sin(ang) * dist}px`);
      sh.style.setProperty('--rot', `${Math.round(Math.random() * 360)}deg`);
      layer.appendChild(sh);
      setTimeout(() => sh.remove(), 540);
    }
  }

  if (dmgText) {
    const dmg = document.createElement('div');
    dmg.className = `duel-fx-dmg tabular${dmgText.startsWith('+') ? ' heal' : ''}`;
    dmg.textContent = dmgText;
    dmg.style.left = `${pos.x}%`;
    dmg.style.top = `${pos.y}%`;
    layer.appendChild(dmg);
    setTimeout(() => dmg.remove(), 840);
  }

  if (isDirect) duelFxFlash();
  duelFxShake();
}

function duelFxSpellOrTrap(card, isTrap) {
  const layer = document.getElementById('duel-fx-layer');
  if (!layer || !card) return;
  const pop = document.createElement('div');
  pop.className = `duel-fx-spell${isTrap ? ' is-trap' : ''}`;
  pop.innerHTML = `
    <div style="font-size:9px; font-weight:900; letter-spacing:0.08em; color:${isTrap ? '#f5d0fe' : '#6ee7b7'}; margin-bottom:4px;">${isTrap ? 'ARMADILHA' : 'MAGIA'}</div>
    <img src="${getCardArtUrl(card.id)}" alt="" style="width:100%; aspect-ratio:1/1; object-fit:cover; display:block; border:1px solid rgba(255,255,255,0.75); margin-bottom:4px; border-radius:2px;" />
    <div style="font-size:9.5px; font-weight:900; color:#fff; line-height:1.15;">${escapeHtml(card.name)}</div>
  `;
  layer.appendChild(pop);
  if (hasCardName(card, 'Raigeki') || hasCardName(card, 'Dark Hole') || hasCardName(card, 'Mirror Force') || hasCardName(card, 'Torrential')) {
    setTimeout(() => { duelFxFlash(); duelFxShake(); }, 260);
  }
  setTimeout(() => pop.remove(), 1400);
}

function duelFxTurnBanner(isPlayerTurn, turnNum) {
  const layer = document.getElementById('duel-fx-layer');
  if (!layer) return;
  const b = document.createElement('div');
  b.className = 'duel-fx-turn';
  b.innerHTML = isPlayerTurn
    ? `<div class="font-cinzel" style="font-size:13px; font-weight:900; letter-spacing:0.1em; color:#fde047;">★ TURNO ${turnNum} • SEU TURNO ★</div>`
    : `<div class="font-cinzel" style="font-size:13px; font-weight:900; letter-spacing:0.1em; color:#f87171;">⚔ TURNO DO OPONENTE ⚔</div>`;
  layer.appendChild(b);
  setTimeout(() => b.remove(), 800);
}

function animateDuelLP(elId, fromVal, toVal) {
  const el = document.getElementById(elId);
  if (!el) return;
  const start = Math.max(0, Number(fromVal) || 0);
  const end = Math.max(0, Number(toVal) || 0);
  if (start === end) {
    el.textContent = end;
    return;
  }
  const t0 = performance.now();
  const dur = 400;
  const step = (now) => {
    const p = Math.min(1, (now - t0) / dur);
    el.textContent = Math.round(start + (end - start) * p);
    if (p < 1) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}

function isJinzoOnField() {
  if (!duel) return false;
  const allMons = [...duel.plrMon, ...duel.oppMon].filter(Boolean);
  return allMons.some(m => m.card.id === 77585513 || m.card.name === 'Jinzo');
}

function getDynamicAtk(slotObj, side) {
  if (!slotObj || !slotObj.card) return 0;
  let atk = (Number(slotObj.card.atk) || 0) + (slotObj.atkMod || 0) + (slotObj.tempAtkMod || 0);
  if (!duel) return atk;

  // Dark Magician Girl: +300 ATK per Dark Magician / DMoC in both GYs
  if (slotObj.card.id === 38033121 || hasCardName(slotObj.card, 'Dark Magician Girl')) {
    const dmCount = [...duel.plrGY, ...duel.oppGY].filter(c =>
      c && (c.id === 46986414 || c.id === 40737112 || hasCardName(c, 'Dark Magician') || hasCardName(c, 'Mago Negro'))
    ).length;
    atk += dmCount * 300;
  }

  // Buster Blader: +500 ATK per Dragon on opponent's field or GY (PT-BR & EN)
  if (slotObj.card.id === 78193831 || hasCardName(slotObj.card, 'Buster Blader')) {
    const oppField = (side === 'plr' ? duel.oppMon : duel.plrMon).filter(Boolean).map(m => m.card);
    const oppGy = side === 'plr' ? duel.oppGY : duel.plrGY;
    const dragons = [...oppField, ...oppGy].filter(c => {
      if (!c) return false;
      const n = `${c.name || ''} ${c.nameEn || ''}`.toLowerCase();
      return n.includes('dragon') || n.includes('dragão') || n.includes('dragao');
    }).length;
    atk += dragons * 500;
  }
  if (typeof getExtendedDynamicAtkMod === 'function') {
    atk += getExtendedDynamicAtkMod(slotObj, side);
  }
  // Dynamic Field Spell bonus/debuff (applies to all current & newly summoned monsters!)
  if (duel && duel.activeFieldCard) {
    const fld = FIELD_SPELL_RULES[duel.activeFieldCard.id];
    if (fld && !fld.defPosOnly) {
      const r = String(slotObj.card.race || '');
      const a = String(slotObj.card.attribute || '').toUpperCase();
      if ((fld.races && fld.races.includes(r)) || (fld.attrs && fld.attrs.includes(a))) {
        atk += (fld.atk || 0);
      } else if (fld.debuffRaces && fld.debuffRaces.includes(r)) {
        atk += (fld.debuffAtk || 0);
      }
    }
    if (hasCardName(duel.activeFieldCard, 'Toon World') && String(slotObj.card.type || '').includes('Toon')) {
      atk += 500;
    }
  }
  return Math.max(0, atk);
}

function getDynamicDef(slotObj, side = 'plr') {
  if (!slotObj || !slotObj.card) return 0;
  let def = (Number(slotObj.card.def) || 0) + (slotObj.defMod || 0) + (slotObj.tempDefMod || 0);
  if (typeof getExtendedDynamicDefMod === 'function') {
    def += getExtendedDynamicDefMod(slotObj, side);
  }
  if (duel && duel.activeFieldCard) {
    const fld = FIELD_SPELL_RULES[duel.activeFieldCard.id];
    if (fld) {
      if (fld.defPosOnly) {
        if (slotObj.pos === 'DEF') def += (fld.def || 0);
      } else {
        const r = String(slotObj.card.race || '');
        const a = String(slotObj.card.attribute || '').toUpperCase();
        if ((fld.races && fld.races.includes(r)) || (fld.attrs && fld.attrs.includes(a))) {
          def += (fld.def || 0);
        } else if (fld.debuffRaces && fld.debuffRaces.includes(r)) {
          def += (fld.debuffDef || 0);
        }
      }
    }
  }
  return Math.max(0, def);
}

function resolveEndOfTurnCleanup(endingSide) {
  if (!duel) return;
  const monArr = endingSide === 'plr' ? duel.plrMon : duel.oppMon;
  const gyArr = endingSide === 'plr' ? duel.plrGY : duel.oppGY;
  for (let i = 0; i < 3; i++) {
    const m = monArr[i];
    if (m && m.destroyAtEndOfTurn) {
      gyArr.push(m.card);
      monArr[i] = null;
    } else if (m && (m.bindTurns || 0) > 0) {
      m.bindTurns--;
    }
  }
  [...duel.plrMon, ...duel.oppMon].forEach(m => {
    if (m) {
      m.tempAtkMod = 0;
      m.tempDefMod = 0;
    }
  });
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

function applyOnSummonEffect(slotIdx, side, forcedCoinWon = null) {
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
    const won = forcedCoinWon !== null ? Boolean(forcedCoinWon) : (Math.random() < 0.5);
    if (won) {
      let destroyedCount = 0;
      for (let i = 0; i < 3; i++) {
        if (foeMon[i]) { foeGY.push(foeMon[i].card); foeMon[i] = null; destroyedCount++; }
      }
      setDuelLog(`🪙 Mago do Tempo acertou a moeda! ${destroyedCount} monstro(s) rival(is) destruído(s)!`);
    } else {
      ownGY.push(mon.card);
      ownMon[slotIdx] = null;
      if (side === 'plr') duel.plrLP -= 500; else duel.oppLP -= 500;
      setDuelLog('🪙 Mago do Tempo errou a moeda! Auto-destruído (-500 LP).');
    }
    return;
  }

  if (mon.card.id !== 64631466 && mon.card.id !== 63519819 && typeof applyExtendedOnSummonEffect === 'function') {
    applyExtendedOnSummonEffect(slotIdx, side, forcedCoinWon);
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
    return;
  }

  if (typeof applyExtendedFlipEffect === 'function') {
    applyExtendedFlipEffect(destroyedSlot, destroyedSide);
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
  if (state.useCustomDeck && state.customDeck.length >= 15 && state.customDeck.length <= 30) {
    const customCards = state.customDeck.map(entry => {
      const { id: cid, variant } = parseDeckEntry(entry);
      const found = cardPool.find(c => c.id === cid) || FALLBACK_CARDS[0];
      return { ...found, _variant: variant };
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
  for (let i = 0; i < 30; i++) {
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
  // Torneio Mundial: monta deck temático exclusivo da raça do personagem usando FM1-FM6 (SEM Ritual e SEM Fusão!), escalado pela dificuldade selecionada
  if (bossObj && !challengeObj && Array.isArray(bossObj.races) && bossObj.races.length) {
    const diffKey = (typeof activeTournamentDifficulty === 'string' && typeof TOURNAMENT_DIFFICULTIES !== 'undefined' && TOURNAMENT_DIFFICULTIES[activeTournamentDifficulty])
      ? activeTournamentDifficulty
      : 'normal';
    const diff = (typeof TOURNAMENT_DIFFICULTIES !== 'undefined' && TOURNAMENT_DIFFICULTIES[diffKey])
      ? TOURNAMENT_DIFFICULTIES[diffKey]
      : { maxAtk: 1750, highCount: 4, spellCount: 4, allowPowerSpells: false };

    const raceSet = new Set(bossObj.races.map(r => String(r).toLowerCase()));
    const isAllowedCard = (c) => {
      const tp = String(c.type || '').toLowerCase();
      if (tp.includes('ritual') || tp.includes('fusion')) return false;
      return true;
    };

    const allValidMons = cardPool.filter(c => isAllowedCard(c) && String(c.type || '').includes('Monster'));
    const themeMons = allValidMons.filter(c => raceSet.has(String(c.race || '').toLowerCase()));
    const poolMons = themeMons.length >= 6 ? themeMons : allValidMons;

    const stageAtkBoost = Math.min(400, (Number(bossObj.id) || 0) * 35);
    const atkLimit = diff.maxAtk >= 9000 ? 9999 : (diff.maxAtk + stageAtkBoost);

    let lowMons = poolMons.filter(c => (Number(c.level) || 4) <= 4 && (Number(c.atk) || 0) <= atkLimit);
    let highMons = poolMons.filter(c => (Number(c.level) || 4) >= 5 && (Number(c.atk) || 0) <= atkLimit);

    if (lowMons.length < 4) lowMons = poolMons.filter(c => (Number(c.level) || 4) <= 4);
    if (lowMons.length < 4) lowMons = allValidMons.filter(c => (Number(c.level) || 4) <= 4 && (Number(c.atk) || 0) <= atkLimit);
    if (highMons.length < 2) highMons = poolMons.filter(c => (Number(c.level) || 4) >= 5);

    if (diffKey !== 'normal') {
      lowMons = [...lowMons].sort((a, b) => (Number(b.atk) || 0) - (Number(a.atk) || 0)).slice(0, Math.max(10, Math.ceil(lowMons.length * 0.65)));
      highMons = [...highMons].sort((a, b) => (Number(b.atk) || 0) - (Number(a.atk) || 0)).slice(0, Math.max(6, Math.ceil(highMons.length * 0.6)));
    }

    const spellsTraps = cardPool.filter(c => {
      if (!isAllowedCard(c)) return false;
      const t = String(c.type || '');
      if (!t.includes('Spell') && !t.includes('Trap')) return false;
      if (!diff.allowPowerSpells && (hasCardName(c, 'Raigeki') || hasCardName(c, 'Dark Hole') || hasCardName(c, 'Mirror Force'))) {
        return false;
      }
      return true;
    });

    const pickMany = (arr, n) => {
      if (!arr || !arr.length) return [];
      const copy = [...arr].sort(() => Math.random() - 0.5);
      const out = [];
      for (let i = 0; i < n; i++) out.push({ ...copy[i % copy.length] });
      return out;
    };

    const aces = (bossObj.aceIds || [])
      .map(id => cardPool.find(c => c.id === id && isAllowedCard(c)))
      .filter(Boolean)
      .slice(0, diffKey === 'legend' ? 3 : diffKey === 'hard' ? 2 : 1)
      .map(c => ({ ...c }));

    const highCount = Math.min(10, diff.highCount || 4);
    const spellCount = Math.min(8, diff.spellCount || 4);
    const lowCount = Math.max(10, 30 - highCount - spellCount - aces.length);

    const deck = [
      ...pickMany(lowMons, lowCount),
      ...pickMany(highMons.length ? highMons : lowMons, highCount),
      ...pickMany(spellsTraps, spellCount),
      ...aces
    ];
    while (deck.length < 30) {
      const fb = lowMons.length ? lowMons : allValidMons;
      deck.push({ ...fb[Math.floor(Math.random() * fb.length)] });
    }
    return deck.slice(0, 30).sort(() => Math.random() - 0.5);
  }

  const bossAtkCaps = [1250, 1450, 1600, 1750, 1900, 2050, 2200, 2350, 2500, 2600, 2700, 2800, 2900, 3000, 3200, 9999];
  const rankedAtkCaps = [1450, 1750, 2050, 2350, 2650, 2950, 9999];
  const maxAtk = challengeObj
    ? (challengeObj.aiAtkCap || 1800)
    : bossObj
      ? (bossAtkCaps[bossObj.id] ?? 2600)
      : (rankedAtkCaps[state.rankedTierIdx] ?? 2000);
  const allowPowerSpells = challengeObj
    ? (challengeObj.aiAtkCap >= 2100)
    : bossObj ? bossObj.id >= 7 : state.rankedTierIdx >= 3;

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
    if (!allowPowerSpells && (hasCardName(c, 'Raigeki') || hasCardName(c, 'Dark Hole') || hasCardName(c, 'Mirror Force'))) {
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
    ...pickMany(lowMons.length ? lowMons : cardPool, 16),
    ...pickMany(highMons.length ? highMons : (lowMons.length ? lowMons : cardPool), 6),
    ...pickMany(spellsTraps, 5),
    ...aces.slice(0, 3)
  ];
  while (deck.length < 30) {
    const fb = lowMons.length ? lowMons : cardPool;
    deck.push({ ...fb[Math.floor(Math.random() * fb.length)] });
  }
  return deck.slice(0, 30).sort(() => Math.random() - 0.5);
}

function startDuel(mode, targetObj = null) {
  const bossObj = (mode === 'campaign' || mode === 'cafe_boss') ? targetObj : null;
  const challengeObj = mode === 'challenge' ? targetObj : null;

  sanitizeCustomDeck();

  // Torneio Mundial: sem limite de DP, sem gasto de energia, exige ranque CAMPEÃO e 1x por Season
  let activeMaxPower = null;
  if (mode === 'campaign' && bossObj) {
    const reqIdx = typeof TOURNAMENT_REQUIRED_RANK_IDX !== 'undefined' ? TOURNAMENT_REQUIRED_RANK_IDX : 5;
    if ((Number(state.rankedTierIdx) || 0) < reqIdx) {
      const reqName = (typeof RANKED_TIERS !== 'undefined' && RANKED_TIERS[reqIdx]) ? RANKED_TIERS[reqIdx] : 'CAMPEÃO';
      showFmDialog('🔒 TORNEIO BLOQUEADO', `Alcance o ranque ${reqName} na Arena PvP / Ranqueada para receber o convite oficial do Torneio Mundial!`, { titleColor: '#fde047' });
      return;
    }
    if (typeof isCurrentSeasonTournamentCleared === 'function' && isCurrentSeasonTournamentCleared()) {
      showFmDialog('🏆 SEASON CONCLUÍDA', 'Você já concluiu o Torneio Mundial nesta Season!\n\nVocê pode enfrentar qualquer duelista do torneio livremente no Café dos Duelistas.', { titleColor: '#4ade80' });
      return;
    }
  }

  // Ranqueada: aplica limitação de DP por rank para incentivar cartas comuns nos elos menores
  if (mode === 'ranked' && typeof RANKED_DP_CAPS !== 'undefined') {
    const cap = RANKED_DP_CAPS[Number(state.rankedTierIdx) || 0];
    if (cap) {
      activeMaxPower = cap;
      if (state.useCustomDeck && state.customDeck.length >= 15) {
        const curPower = getDeckPower(state.customDeck);
        if (curPower > cap) {
          const tierName = (typeof RANKED_TIERS !== 'undefined' && RANKED_TIERS[state.rankedTierIdx]) ? RANKED_TIERS[state.rankedTierIdx] : 'atual';
          showFmDialog(
            '⚡ DECK ACIMA DO LIMITE DO RANK',
            `O ranque ${tierName} permite no máximo ${cap.toLocaleString('pt-BR')} DP (seu deck atual tem ${curPower.toLocaleString('pt-BR')} DP).\n\nUse cartas mais comuns/equilibradas no seu Deck ou desative o Deck Custom (o Auto-Deck se adapta automaticamente ao limite).`,
            { titleColor: '#fde047' }
          );
          return;
        }
      }
    }
  }

  // Check Challenge deck requirements (only if challenge actually defines a DP/attribute rule)
  if (mode === 'challenge' && challengeObj && (challengeObj.maxDeckPower || challengeObj.requiredAttr || challengeObj.maxStars)) {
    if (!state.useCustomDeck) {
      showFmDialog(
        '🃏 DECK PERSONALIZADO NECESSÁRIO',
        `Desafios exigem um Deck Custom ativo (15–30 cartas) que cumpra as regras:\n${challengeObj.desc}\n\nAbra o Construtor de Deck (🃏 no topo) para montar e ativar um dos seus 3 decks!`,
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

  if (mode !== 'tutorial' && mode !== 'campaign' && !consumeEnergy(1)) {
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
  document.body.classList.add('in-duel');
  const boardGridEl = document.getElementById('duel-board-grid');
  if (boardGridEl) {
    const isCafeMode = (mode === 'challenge' || mode === 'cafe_boss' || mode === 'tutorial' || mode === 'pvp');
    boardGridEl.classList.toggle('board-theme-cafe', isCafeMode);
    boardGridEl.classList.toggle('board-theme-arena', !isCafeMode);
  }
  if (typeof AudioEngine !== 'undefined') {
    AudioEngine.playTrack(mode === 'campaign' ? 'duelBoss' : 'duel');
  }

  const plrDeck = buildPlayerDuelDeck(activeMaxPower);
  const aiDeck = buildAIDuelDeck(bossObj, challengeObj);
  const oppStartLP = challengeObj
    ? (challengeObj.lp || 7000)
    : 8000;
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
    normalSummonUsed: false,
    oppNormalSummonUsed: false,
    attackedThisTurn: false,
    battleLockedThisTurn: false,
    spellTrapUsed: false,
    oppSpellTrapUsed: false,
    selectedHandIdx: null,
    attackerSlotIdx: null,
    pendingTribute: null,
    pendingEquip: null,
    activeFieldCard: null,
    phase: 'M1',
    busy: false,
    endReason: '',
    plrStartLP: 8000,
    oppStartLP,
    plrLP: 8000,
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

  if (typeof startDuelTelemetry === 'function') {
    duel.duelId = startDuelTelemetry({
      mode,
      opp: bossObj ? bossObj.name : (challengeObj ? challengeObj.name : `Ranked ${RANKED_TIERS[state.rankedTierIdx]}`),
      bossId: bossObj ? bossObj.id : null,
      deckPower: typeof getDeckPower === 'function' ? getDeckPower([...plrDeck, ...duel.plrHand]) : 0,
      plrStartLP: 8000,
      oppStartLP
    });
  }

  document.getElementById('duel-opp-name').textContent = mode === 'tutorial'
    ? 'YUGI MUTO (TREINO)'
    : challengeObj
      ? challengeObj.name.toUpperCase()
      : bossObj ? bossObj.name.toUpperCase() : `RIVAL ${RANKED_TIERS[state.rankedTierIdx]}`;
  const oppPortraitEl = document.getElementById('duel-opp-portrait');
  if (oppPortraitEl) {
    if (mode === 'tutorial') {
      oppPortraitEl.src = 'assets/icons/yugi_muto_guide.png';
      oppPortraitEl.style.display = 'block';
    } else if (challengeObj && challengeObj.portrait) {
      oppPortraitEl.src = challengeObj.portrait;
      oppPortraitEl.style.display = 'block';
    } else if (bossObj && bossObj.portrait) {
      oppPortraitEl.src = bossObj.portrait;
      oppPortraitEl.style.display = 'block';
    } else {
      oppPortraitEl.style.display = 'none';
    }
  }
  setDuelLog('🪙 Escolha CARA ou COROA para definir quem joga primeiro!');
  if (checkExodiaWin()) return;
  duel._dispOppLP = duel.oppLP;
  duel._dispPlrLP = duel.plrLP;
  duel.firstPlayer = 'plr';
  duel.isPlayerTurn = false;
  renderDuelBoard();

  // Cara ou Coroa 3D no início do duelo para definir quem começa!
  playDuelCoinFlip({
    title: '🪙 QUEM JOGA PRIMEIRO?',
    sub: 'Escolha CARA (Yugi) ou COROA (It\'s Time to Duel):',
    allowChoice: true,
    coinSet: 'duel'
  }).then((res) => {
    if (!duel) return;
    if (res && res.won) {
      duel.firstPlayer = 'plr';
      duel.isPlayerTurn = true;
      setDuelLog('🪙 Você venceu a moeda! Turno 1 é seu (sem ataque no 1º turno).');
      renderDuelBoard();
      startDuelTurnTimer();
      duelFxTurnBanner(true, 1);
    } else {
      duel.firstPlayer = 'opp';
      duel.isPlayerTurn = false;
      setDuelLog('🪙 O rival venceu a moeda e joga primeiro (sem ataque no 1º turno)!');
      renderDuelBoard();
      runTacticalAITurn();
    }
  });
}

function setDuelLog(msg) {
  document.getElementById('duel-log-line').textContent = msg;
  if (typeof recordDuelAction === 'function' && duel && msg) {
    const s = String(msg);
    // Ignora dicas passivas de UI; registra todas as ações e efeitos reais do duelo!
    if (!s.startsWith('Selecione ') && !s.startsWith('Toque em ')) {
      recordDuelAction(duel.isPlayerTurn ? 'plr' : 'opp', 'log', { msg: s.slice(0, 140) });
    }
  }
}

const RACE_PT_LABELS = {
  'Dragon': 'Dragão',
  'Spellcaster': 'Mago',
  'Warrior': 'Guerreiro',
  'Beast': 'Besta',
  'Beast-Warrior': 'Besta-Guerreira',
  'Winged Beast': 'Besta Alada',
  'Fiend': 'Demônio',
  'Fairy': 'Anjo/Fada',
  'Zombie': 'Zumbi',
  'Machine': 'Máquina',
  'Insect': 'Inseto',
  'Dinosaur': 'Dinossauro',
  'Aqua': 'Aqua',
  'Fish': 'Peixe',
  'Sea Serpent': 'Serpente Marinha',
  'Thunder': 'Trovão',
  'Plant': 'Planta',
  'Rock': 'Rocha',
  'Pyro': 'Piro',
  'Reptile': 'Réptil'
};

const MAX_EQUIPS_PER_MONSTER = 2;

// Regras oficiais de Equipamento (Tipo/Raça + bônus exato)
const EQUIP_SPELL_RULES = {
  61854111: { races: ['Warrior'],        atk: 300,  def: 300  }, // Espada Lendária
  46009906: { races: ['Beast'],          atk: 300,  def: 300  }, // Presas de Besta
  15052462: { races: ['Zombie'],         atk: 300,  def: 300  }, // Cristal Violeta
  91595718: { races: ['Spellcaster'],    atk: 300,  def: 300  }, // Livro das Artes Secretas
  77027445: { races: ['Aqua'],           atk: 300,  def: 300  }, // Poder de Kaishin
  4614116:  { races: ['Fiend'],          atk: 300,  def: 300  }, // Energia das Trevas
  77007920: { races: ['Insect'],         atk: 300,  def: 300  }, // Armadura Canhão Laser
  39774685: { races: ['Plant'],          atk: 300,  def: 300  }, // Germes Vis
  1557499:  { races: ['Fairy'],          atk: 300,  def: 300  }, // Arco e Flecha de Prata
  1435851:  { races: ['Dragon'],         atk: 300,  def: 300  }, // Tesouro do Dragão
  37820550: { races: ['Thunder'],        atk: 300,  def: 300  }, // Chicote Elétrico
  36607978: { races: ['Beast-Warrior'],  atk: 300,  def: 300  }, // Lua Mística
  25769732: { races: ['Machine'],        atk: 300,  def: 300  }, // Fábrica de Conversão de Máquina
  51267887: { races: ['Dinosaur'],       atk: 300,  def: 300  }, // Aumentar a Temperatura Corporal
  98252586: { races: ['Winged Beast'],   atk: 300,  def: 300  }, // Vento Seguidor
  86198326: { races: ['Machine'],        atk: 700,  def: 0    }, // 7 Completados
  55226821: { races: ['Warrior'],        atk: 800,  def: 0, debuffAttr: 'WATER', debuffAtk: -400 }, // Lâmina Relâmpago
  32437102: { races: ['Warrior'],        atk: 500,  def: 500  }, // Ataque Dracônico
  9373534:  { races: ['Warrior'],        atk: 700,  def: 0    }, // Fuhma Shuriken
  5494820:  { races: ['Machine'],        atk: 300,  def: 0    }, // Laser Cyclon
  39897277: { attrs: ['LIGHT'],          atk: 400,  def: -200 }, // Luz do Duende (Elf's Light)
  2370081:  { attrs: ['WATER'],          atk: 400,  def: -200 }, // Concha de Aço (Steel Shell)
  98374133: { attrs: ['EARTH'],          atk: 400,  def: -200 }, // Fortalecimento (Invigoration)
  63224564: { races: ['Winged Beast'],   atk: 500,  def: 0    }, // Ciberescudo (Cyber Shield)
  94939166: { races: ['Fairy'],          atk: 500,  def: 500  }, // Trompetista Alado (Winged Trumpeter)
  // Equipamentos universais (qualquer tipo, exigem monstro próprio em campo, máx. 2 equips/monstro)
  98495314: { races: null, atk: 500,  def: 500  }, // Espada dos Enraizados
  83225447: { races: null, atk: 700,  def: 0    }, // Poção de Estimulação
  40619825: { races: null, atk: 1000, def: 0    }, // Machado do Desespero
  65169794: { races: null, atk: 500,  def: 0    }, // Pendente Negro
  38552107: { races: null, atk: 0,    def: 800  }, // Chifre de Luz
  99597615: { races: null, atk: 700,  def: 0    }, // Nuzzler Maléfica
  64047146: { races: null, atk: 700,  def: 700  }, // Chifre do Unicórnio
  82432018: { races: null, atk: 1000, def: -1000 }, // Máscara da Brutalidade
  97687912: { races: null, atk: 300,  def: 0    }, // Queda do Meteoro Angelical
  22046459: { races: null, special: 'megamorph' }, // Megamorfo
  56747793: { races: null, special: 'united'    }, // Juntos Resistiremos
  83746708: { races: null, special: 'mage'      }, // Poder de Mago
  // Equipamentos de debuff no inimigo
  24668830: { target: 'foe', excludeRaces: ['Machine'], atk: -300, def: 0 }, // Infecção de Germes
  50152549: { target: 'foe', excludeRaces: ['Machine'], atk: -500, def: 0 }, // Poção Paralisante
  56948373: { target: 'foe', atk: -500, def: 0 }, // Máscara dos Amaldiçoados
  69954399: { target: 'foe', atk: -500, def: 0 }, // Ekibyo Drakmord
  20436034: { target: 'foe', atk: -500, def: -500 } // Anel do Magnetismo
};

// Magias de Campo oficiais (afetam monstros compatíveis em ambos os lados do campo)
const FIELD_SPELL_RULES = {
  87430998: { races: ['Insect', 'Beast', 'Plant', 'Beast-Warrior'], atk: 200, def: 200 }, // Floresta
  23424603: { races: ['Dinosaur', 'Zombie', 'Rock'],                atk: 200, def: 200 }, // Terra Árida
  50913601: { races: ['Dragon', 'Winged Beast', 'Thunder'],         atk: 200, def: 200 }, // Montanha
  86318356: { races: ['Warrior', 'Beast-Warrior'],                  atk: 200, def: 200 }, // Sogen
  22702055: { races: ['Fish', 'Sea Serpent', 'Thunder', 'Aqua'],    atk: 200, def: 200, debuffRaces: ['Machine', 'Pyro'], debuffAtk: -200, debuffDef: -200 }, // Umi
  59197169: { races: ['Fiend', 'Spellcaster'],                      atk: 200, def: 200, debuffRaces: ['Fairy'], debuffAtk: -200, debuffDef: -200 }, // Yami
  81380218: { defPosOnly: true,                                     atk: 0,   def: 500 }, // Coro do Santuário
  56594520: { attrs: ['EARTH'],                                     atk: 500, def: -400 }, // Poder de Gaia
  82999629: { attrs: ['WATER'],                                     atk: 500, def: -400 }, // Umiiruka
  19384334: { attrs: ['FIRE'],                                      atk: 500, def: -400 }, // Destruição por Derretimento
  45778932: { attrs: ['WIND'],                                      atk: 500, def: -400 }, // Corrente de Ar Ascendente
  81777047: { attrs: ['LIGHT'],                                     atk: 500, def: -400 }, // Faísca Luminosa
  18161786: { attrs: ['DARK'],                                      atk: 500, def: -400 }  // Zona de Plasma Mística
};

function triggerBlackPendantBurn(monSlot, ownerSide) {
  if (!duel || !monSlot || !monSlot.blackPendantCount) return;
  const dmg = 500 * monSlot.blackPendantCount;
  monSlot.blackPendantCount = 0;
  if (ownerSide === 'plr') duel.oppLP -= dmg;
  else duel.plrLP -= dmg;
  setDuelLog(`🖤 Pendente Negro! ${monSlot.card.name} foi destruído e causou ${dmg} de dano!`);
}

function getEligibleEquipIndices(monArr, rule) {
  const out = [];
  monArr.forEach((m, idx) => {
    if (!m || !m.card || m.facedown) return;
    if (rule.target !== 'foe' && (m.equipCount || 0) >= MAX_EQUIPS_PER_MONSTER) return;
    const race = String(m.card.race || '');
    const attr = String(m.card.attribute || '').toUpperCase();
    if (rule.races && !rule.races.includes(race)) return;
    if (rule.attrs && !rule.attrs.includes(attr)) return;
    if (rule.excludeRaces && rule.excludeRaces.includes(race)) return;
    out.push(idx);
  });
  return out;
}

function findEligibleEquipTarget(monArr, side, rule) {
  const indices = getEligibleEquipIndices(monArr, rule);
  let bestIdx = -1;
  let bestAtk = -1;
  indices.forEach(idx => {
    const dynAtk = getDynamicAtk(monArr[idx], side);
    if (dynAtk > bestAtk) { bestAtk = dynAtk; bestIdx = idx; }
  });
  return bestIdx;
}

function completeEquipActivation(card, source, sourceIdx, targetIdx) {
  if (!duel || duel.busy) return;
  const eqRule = EQUIP_SPELL_RULES[card.id];
  const targetSide = (eqRule && eqRule.target === 'foe') ? 'opp' : 'plr';
  const targetArr = targetSide === 'opp' ? duel.oppMon : duel.plrMon;
  const targetMon = targetArr[targetIdx];
  const prevAtk = targetMon ? getDynamicAtk(targetMon, targetSide) : 0;
  const prevDef = targetMon ? getDynamicDef(targetMon) : 0;

  if (source === 'hand') {
    duel.plrHand.splice(sourceIdx, 1);
    duel.spellTrapUsed = true;
  } else if (source === 'st') {
    duel.plrST[sourceIdx] = null;
  }
  duel.pendingEquip = null;
  duel.selectedHandIdx = null;
  duel.plrGY.push(card);
  const msg = applyCardEffect(card, 'plr', targetIdx);
  setDuelLog(msg);
  duelFxSpellOrTrap(card, false);
  if (typeof DuelVFX !== 'undefined') DuelVFX.sfx.equip();
  if (duel.mode === 'pvp' && pvp.role === 'host') {
    broadcastPvpState({ type: 'SPELL', card, isTrap: false });
  }
  if (checkExodiaWin()) return;
  checkDuelEnd();
  renderDuelBoard();

  if (duel && targetMon && typeof DuelVFX !== 'undefined') {
    const newAtk = getDynamicAtk(targetMon, targetSide);
    const newDef = getDynamicDef(targetMon);
    if (newAtk !== prevAtk || newDef !== prevDef) {
      DuelVFX.animateStatCount(targetSide === 'opp' ? 'row-opp-mon' : 'row-plr-mon', targetIdx, prevAtk, newAtk, prevDef, newDef);
    }
  }
}

function cancelPendingEquip() {
  if (!duel || !duel.pendingEquip) return;
  duel.pendingEquip = null;
  setDuelLog('Seleção de equipamento cancelada.');
  renderDuelBoard();
}

function tryStartEquipSelection(card, source, sourceIdx) {
  const spellCheck = canActivateSpell(card, 'plr');
  if (!spellCheck.ok) {
    setDuelLog(spellCheck.reason);
    return true;
  }
  const eqRule = EQUIP_SPELL_RULES[card.id];
  if (!eqRule || hasCardName(card, 'Snatch Steal')) return false;

  const targetSide = eqRule.target === 'foe' ? 'opp' : 'plr';
  const targetArr = targetSide === 'opp' ? duel.oppMon : duel.plrMon;
  const validIndices = getEligibleEquipIndices(targetArr, eqRule);
  if (!validIndices.length) {
    setDuelLog(`${card.name}: nenhum monstro compatível em campo.`);
    return true;
  }
  // Sempre deixa o jogador escolher/confirmar qual monstro receberá o Equipamento!
  duel.pendingEquip = { card, source, sourceIdx, targetSide, validIndices };
  duel.selectedHandIdx = null;
  duel.attackerSlotIdx = null;
  setDuelLog(`✨ Toque no monstro destacado em verde para equipar ${card.name}!`);
  renderDuelBoard();
  return true;
}

function canActivateSpell(card, side) {
  if (!duel || !card) return { ok: false, reason: 'Carta inválida.' };
  const isPlr = side === 'plr';
  const ownMon = isPlr ? duel.plrMon : duel.oppMon;
  const foeMon = isPlr ? duel.oppMon : duel.plrMon;
  const foeSide = isPlr ? 'opp' : 'plr';

  // Snatch Steal / Premature Burial handled specifically
  if (card.id === 70828912 || hasCardName(card, 'Premature Burial')) {
    const ownGY = isPlr ? duel.plrGY : duel.oppGY;
    const ownLP = isPlr ? duel.plrLP : duel.oppLP;
    if (ownLP <= 800) return { ok: false, reason: `${card.name}: LP insuficiente (custa 800 LP).` };
    if (!ownMon.some(s => s === null) || !ownGY.some(c => c.type.includes('Monster'))) {
      return { ok: false, reason: `${card.name}: precisa de espaço livre e monstro no Cemitério.` };
    }
    return { ok: true };
  }

  const eqRule = EQUIP_SPELL_RULES[card.id];
  if (eqRule && !hasCardName(card, 'Snatch Steal')) {
    const targetArr = eqRule.target === 'foe' ? foeMon : ownMon;
    const targetSide = eqRule.target === 'foe' ? foeSide : side;
    const idx = findEligibleEquipTarget(targetArr, targetSide, eqRule);
    if (idx === -1) {
      if (eqRule.races && eqRule.races.length) {
        const ptNames = eqRule.races.map(r => RACE_PT_LABELS[r] || r).join('/');
        return { ok: false, reason: `${card.name} só pode equipar monstros do tipo ${ptNames} (máx. ${MAX_EQUIPS_PER_MONSTER} equips/monstro)!` };
      }
      if (eqRule.target === 'foe') {
        return { ok: false, reason: `${card.name}: nenhum monstro rival compatível no campo!` };
      }
      return { ok: false, reason: `${card.name}: precisa de um monstro seu no campo (máx. ${MAX_EQUIPS_PER_MONSTER} equips/monstro)!` };
    }
    return { ok: true };
  }

  // Field Spells podem ser ativadas a qualquer momento (inclusive com o campo vazio!)
  const fldRule = FIELD_SPELL_RULES[card.id];
  if (fldRule) {
    return { ok: true };
  }

  // Pré-validação de alvos para Magias não-Equip (evita desperdiçar a carta sem alvo!)
  const ownGY = isPlr ? duel.plrGY : duel.oppGY;
  const foeST = isPlr ? duel.oppST : duel.plrST;
  const ownHand = isPlr ? duel.plrHand : duel.oppHand;
  const foeHand = isPlr ? duel.oppHand : duel.plrHand;
  const ownLP = isPlr ? duel.plrLP : duel.oppLP;
  const cid = Number(card.id);

  if (hasCardName(card, 'Monster Reborn')) {
    const anyMonInGY = ownGY.some(c => c.type.includes('Monster')) || (isPlr ? duel.oppGY : duel.plrGY).some(c => c.type.includes('Monster'));
    if (!ownMon.some(s => s === null) || !anyMonInGY) {
      return { ok: false, reason: `${card.name}: precisa de espaço livre e algum monstro nos Cemitérios!` };
    }
  }
  if (hasCardName(card, 'Call of the Haunted')) {
    if (!ownMon.some(s => s === null) || !ownGY.some(c => c.type.includes('Monster'))) {
      return { ok: false, reason: `${card.name}: precisa de espaço livre e monstro no seu Cemitério!` };
    }
  }
  if (hasCardName(card, 'Change of Heart') || hasCardName(card, 'Snatch Steal')) {
    if (!foeMon.some(Boolean) || !ownMon.some(s => s === null)) {
      return { ok: false, reason: `${card.name}: precisa de monstro rival e espaço livre no campo!` };
    }
  }
  if (hasCardName(card, 'Raigeki') || hasCardName(card, 'Fissure') || cid === 97169186 || cid === 19230407 || cid === 79759861 || cid === 25880422) {
    if (!foeMon.some(Boolean)) return { ok: false, reason: `${card.name}: nenhum monstro rival no campo!` };
  }
  if (hasCardName(card, 'Stop Defense') || cid === 71044499) {
    if (!foeMon.some(m => m && m.pos === 'DEF')) return { ok: false, reason: `${card.name}: nenhum monstro rival em Defesa!` };
  }
  if (hasCardName(card, 'Mystical Space Typhoon') || hasCardName(card, "Harpie's Feather Duster") || cid === 17449108 || cid === 15866454) {
    if (!foeST.some(Boolean)) return { ok: false, reason: `${card.name}: nenhuma Magia/Armadilha rival no campo!` };
  }
  if (cid === 56830749 && (!ownMon.some(Boolean) || !foeMon.some(Boolean))) {
    return { ok: false, reason: `${card.name}: ambos os lados precisam ter monstros no campo!` };
  }
  if ((cid === 70046172 || cid === 16430187) && !ownMon.some(Boolean)) {
    return { ok: false, reason: `${card.name}: você precisa controlar pelo menos 1 monstro!` };
  }
  if (cid === 23171610 && !ownMon.some(m => m && m.card.race === 'Machine')) {
    return { ok: false, reason: `${card.name}: você precisa controlar pelo menos 1 monstro Máquina!` };
  }
  if (cid === 61166988 && !ownMon.some(m => m && (m.card.race === 'Beast' || m.card.race === 'Beast-Warrior'))) {
    return { ok: false, reason: `${card.name}: requer 1 monstro Besta ou Besta-Guerreira no campo!` };
  }
  if ((cid === 17375316 || cid === 44763025) && (ownLP <= 1000 || foeHand.length === 0)) {
    return { ok: false, reason: `${card.name}: precisa de > 1.000 LP e rival com cartas na mão!` };
  }
  if (cid === 97439308 && ownGY.length < 4) {
    return { ok: false, reason: `${card.name}: precisa de pelo menos 4 cartas no seu Cemitério!` };
  }
  if (cid === 23557835 && ownLP <= 2000) {
    return { ok: false, reason: `${card.name}: precisa de mais de 2.000 LP!` };
  }
  if (cid === 79759861 && ownHand.length < 2) {
    return { ok: false, reason: `${card.name}: precisa de outra carta na mão para descartar!` };
  }
  if (cid === 43973174) {
    const hasDragonInHand = ownHand.some(hc =>
      hc && String(hc.type || '').includes('Monster') &&
      (hc.race === 'Dragon' || /drag[aã]o|dragon/i.test(`${hc.name || ''} ${hc.nameEn || ''}`))
    );
    if (!hasDragonInHand || !ownMon.some(s => s === null)) {
      return { ok: false, reason: `${card.name}: precisa de pelo menos 1 Dragão na mão e espaço livre no campo!` };
    }
  }

  return { ok: true };
}

function applyCardEffect(card, side, forcedTargetIdx = null) {
  const isPlr = side === 'plr';
  const ownMon = isPlr ? duel.plrMon : duel.oppMon;
  const foeMon = isPlr ? duel.oppMon : duel.plrMon;
  const ownST = isPlr ? duel.plrST : duel.oppST;
  const foeST = isPlr ? duel.oppST : duel.plrST;
  const ownGY = isPlr ? duel.plrGY : duel.oppGY;
  const foeGY = isPlr ? duel.oppGY : duel.plrGY;
  const ownDeck = isPlr ? duel.plrDeck : duel.oppDeck;
  const ownHand = isPlr ? duel.plrHand : duel.oppHand;

  if (hasCardName(card, 'Cure') || hasCardName(card, 'Dian Keto')) {
    if (isPlr) duel.plrLP += 1000; else duel.oppLP += 1000;
    return `${card.name}: +1000 LP!`;
  }
  if (hasCardName(card, 'Pot of Greed') || hasCardName(card, 'Jar of Greed')) {
    const maxDraws = hasCardName(card, 'Pot of Greed') ? 2 : 1;
    let drawn = 0;
    for (let d = 0; d < maxDraws; d++) {
      if (ownDeck.length > 0) {
        ownHand.push(ownDeck.shift());
        drawn++;
      }
    }
    return drawn > 0 ? `${card.name}: Comprou ${drawn} carta(s)!` : `${card.name}: Baralho sem cartas.`;
  }
  if (hasCardName(card, 'Dark Hole') || hasCardName(card, 'Torrential')) {
    const isDarkHole = hasCardName(card, 'Dark Hole');
    for (let i = 0; i < 3; i++) {
      if (duel.plrMon[i]) { const dead = duel.plrMon[i]; duel.plrGY.push(dead.card); duel.plrMon[i] = null; triggerBlackPendantBurn(dead, 'plr'); }
      if (duel.oppMon[i]) { const dead = duel.oppMon[i]; duel.oppGY.push(dead.card); duel.oppMon[i] = null; triggerBlackPendantBurn(dead, 'opp'); }
      if (isDarkHole) {
        if (duel.plrST[i]) { duel.plrGY.push(duel.plrST[i].card); duel.plrST[i] = null; }
        if (duel.oppST[i]) { duel.oppGY.push(duel.oppST[i].card); duel.oppST[i] = null; }
      }
    }
    if (isDarkHole && duel.activeFieldCard) {
      duel.activeFieldCard = null;
    }
    if (isDarkHole) {
      duel.battleLockedThisTurn = true;
    }
    return isDarkHole
      ? `${card.name}: Todo o campo foi destruído! (Fase de Batalha bloqueada neste turno)`
      : `${card.name}: Todos os monstros destruídos!`;
  }
  if (hasCardName(card, 'Raigeki')) {
    const foeSide = isPlr ? 'opp' : 'plr';
    for (let i = 0; i < 3; i++) {
      if (foeMon[i]) { const dead = foeMon[i]; foeGY.push(dead.card); foeMon[i] = null; triggerBlackPendantBurn(dead, foeSide); }
    }
    duel.battleLockedThisTurn = true;
    return `${card.name}: Campo rival destruído! (Fase de Batalha bloqueada neste turno)`;
  }
  if (hasCardName(card, 'Fissure')) {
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
      const dead = foeMon[lowIdx];
      const name = dead.card.name;
      foeGY.push(dead.card);
      foeMon[lowIdx] = null;
      triggerBlackPendantBurn(dead, foeSide);
      return `${card.name}: Destruiu ${name}!`;
    }
    return `${card.name}: Nenhum alvo no campo.`;
  }
  if (hasCardName(card, "Harpie's Feather Duster") || hasCardName(card, 'Heavy Storm')) {
    const isHeavy = hasCardName(card, 'Heavy Storm');
    let destroyed = 0;
    for (let i = 0; i < 3; i++) {
      if (foeST[i]) { foeGY.push(foeST[i].card); foeST[i] = null; destroyed++; }
      if (isHeavy && ownST[i]) { ownGY.push(ownST[i].card); ownST[i] = null; destroyed++; }
    }
    if (isHeavy && duel.activeFieldCard) { duel.activeFieldCard = null; destroyed++; }
    return destroyed > 0
      ? `${card.name}: Destruiu ${destroyed} Magia(s)/Armadilha(s)!`
      : `${card.name}: Nenhuma M/A para destruir.`;
  }
  if (hasCardName(card, 'Mystical Space Typhoon')) {
    const stIdx = foeST.findIndex(s => s !== null);
    if (stIdx !== -1) {
      const stName = foeST[stIdx].card.name;
      foeGY.push(foeST[stIdx].card);
      foeST[stIdx] = null;
      return `${card.name}: Destruiu ${stName} na zona M/A!`;
    }
    return `${card.name}: Nenhuma M/A rival para destruir.`;
  }
  if (card.id === 70828912 || hasCardName(card, 'Premature Burial')) {
    const emptySlot = ownMon.findIndex(s => s === null);
    const monInGY = ownGY.filter(c => c.type.includes('Monster')).sort((a, b) => b.atk - a.atk);
    if (emptySlot !== -1 && monInGY.length > 0) {
      if (isPlr) duel.plrLP = Math.max(0, duel.plrLP - 800); else duel.oppLP = Math.max(0, duel.oppLP - 800);
      const revived = monInGY[0];
      const gyIdx = ownGY.indexOf(revived);
      if (gyIdx !== -1) ownGY.splice(gyIdx, 1);
      ownMon[emptySlot] = { card: { ...revived }, pos: 'ATK', attacked: duel.turn === 1 && isPlr, changedPos: false, atkMod: 0, defMod: 0, equipCount: 0 };
      return `${card.name}: Pagou 800 LP e reviveu ${revived.name}!`;
    }
    return `${card.name}: Sem monstros no Cemitério ou espaço livre.`;
  }
  if (hasCardName(card, 'Monster Reborn') || hasCardName(card, 'Call of the Haunted')) {
    const emptySlot = ownMon.findIndex(s => s === null);
    const monInGY = ownGY.filter(c => c.type.includes('Monster')).sort((a, b) => b.atk - a.atk);
    if (emptySlot !== -1 && monInGY.length > 0) {
      const revived = monInGY[0];
      const gyIdx = ownGY.indexOf(revived);
      if (gyIdx !== -1) ownGY.splice(gyIdx, 1);
      ownMon[emptySlot] = { card: { ...revived }, pos: 'ATK', attacked: duel.turn === 1 && isPlr, changedPos: false, atkMod: 0, defMod: 0, equipCount: 0 };
      return `${card.name}: Reviveu ${revived.name}!`;
    }
    return `${card.name}: Sem monstros no Cemitério ou espaço livre.`;
  }
  if (hasCardName(card, 'Change of Heart') || hasCardName(card, 'Snatch Steal')) {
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
      ownMon[emptySlot] = { ...stolen, pos: 'ATK', attacked: duel.turn === 1 && isPlr, changedPos: false };
      return `${card.name}: Tomou controle de ${stolen.card.name}!`;
    }
    return `${card.name}: Sem alvo ou espaço livre no campo.`;
  }
  if (hasCardName(card, 'Toon World')) {
    duel.activeFieldCard = card;
    return `${card.name}: Mundo Toon ativo! Monstros Toon ganham +500 ATK e podem atacar diretamente!`;
  }
  if (hasCardName(card, 'Stop Defense')) {
    let flipped = 0;
    foeMon.forEach(m => {
      if (m && m.pos === 'DEF') { m.pos = 'ATK'; flipped++; }
    });
    return flipped > 0
      ? `${card.name}: ${flipped} monstro(s) rival(is) forçado(s) para ATK!`
      : `${card.name}: Nenhum monstro rival em Defesa.`;
  }

  // Equip Spells com validação oficial de Tipo/Raça (máx. 2 equips por monstro)
  const eqRule = EQUIP_SPELL_RULES[card.id];
  if (eqRule) {
    const foeSide = isPlr ? 'opp' : 'plr';
    const targetArr = eqRule.target === 'foe' ? foeMon : ownMon;
    const targetSide = eqRule.target === 'foe' ? foeSide : side;
    const validIds = getEligibleEquipIndices(targetArr, eqRule);
    const idx = (forcedTargetIdx !== null && validIds.includes(forcedTargetIdx))
      ? forcedTargetIdx
      : findEligibleEquipTarget(targetArr, targetSide, eqRule);
    if (idx === -1) {
      return `${card.name}: nenhum monstro compatível em campo.`;
    }
    const target = targetArr[idx];
    if (eqRule.target !== 'foe') {
      target.equipCount = (target.equipCount || 0) + 1;
      if (Number(card.id) === 65169794) {
        target.blackPendantCount = (target.blackPendantCount || 0) + 1;
      }
    }

    if (eqRule.special === 'megamorph') {
      const ownLP = isPlr ? duel.plrLP : duel.oppLP;
      const foeLP = isPlr ? duel.oppLP : duel.plrLP;
      const baseAtk = Number(target.card.atk) || 0;
      const delta = ownLP < foeLP ? baseAtk : -Math.floor(baseAtk / 2);
      target.atkMod = (target.atkMod || 0) + delta;
      return `${card.name}: ${target.card.name} ${delta >= 0 ? `+${delta}` : delta} ATK!`;
    }
    if (eqRule.special === 'united') {
      const monCount = ownMon.filter(Boolean).length;
      const bonus = monCount * 800;
      target.atkMod = (target.atkMod || 0) + bonus;
      target.defMod = (target.defMod || 0) + bonus;
      return `${card.name}: +${bonus} ATK/DEF para ${target.card.name}!`;
    }
    if (eqRule.special === 'mage') {
      const stCount = Math.max(1, ownST.filter(Boolean).length + 1);
      const bonus = stCount * 500;
      target.atkMod = (target.atkMod || 0) + bonus;
      target.defMod = (target.defMod || 0) + bonus;
      return `${card.name}: +${bonus} ATK/DEF para ${target.card.name}!`;
    }

    const dAtk = eqRule.atk || 0;
    const dDef = eqRule.def || 0;
    target.atkMod = (target.atkMod || 0) + dAtk;
    target.defMod = (target.defMod || 0) + dDef;
    if (eqRule.debuffAttr) {
      [...duel.plrMon, ...duel.oppMon].forEach(m => {
        if (m && String(m.card.attribute || '').toUpperCase() === eqRule.debuffAttr) {
          m.atkMod = (m.atkMod || 0) + (eqRule.debuffAtk || 0);
        }
      });
    }
    const atkTxt = dAtk ? `${dAtk > 0 ? '+' : ''}${dAtk} ATK` : '';
    const defTxt = dDef ? `${dDef > 0 ? '+' : ''}${dDef} DEF` : '';
    const statTxt = [atkTxt, defTxt].filter(Boolean).join(' / ');
    return `${card.name}: ${statTxt} em ${target.card.name}!`;
  }

  // Field Spells: ativa o terreno (muda background e aplica bônus dinâmico em getDynamicAtk/Def!)
  const fldRule = FIELD_SPELL_RULES[card.id];
  if (fldRule) {
    duel.activeFieldCard = card;
    const lbl = fldRule.races
      ? fldRule.races.map(r => RACE_PT_LABELS[r] || r).join(', ')
      : fldRule.attrs ? fldRule.attrs.join(', ') : 'Monstros em Defesa';
    return `${card.name}: terreno ativado (${lbl})!`;
  }

  // Todos os 188 efeitos estendidos de Magias e Armadilhas (card-effects.js)
  if (typeof applyExtendedCardEffect === 'function') {
    const extMsg = applyExtendedCardEffect(card, side);
    if (extMsg) return extMsg;
  }

  // Fallback para magias genéricas (sem empilhar ATK grátis em monstros!)
  if (isPlr) duel.oppLP -= 300; else duel.plrLP -= 300;
  return `${card.name}: causou 300 de dano direto!`;
}

function checkReactiveTraps(eventType, actingSide, targetSlotIdx, extraCard = null) {
  if (!duel || isJinzoOnField()) return false;
  const defenderSide = actingSide === 'plr' ? 'opp' : 'plr';
  const defST = defenderSide === 'plr' ? duel.plrST : duel.oppST;
  const defGY = defenderSide === 'plr' ? duel.plrGY : duel.oppGY;
  const actMon = actingSide === 'plr' ? duel.plrMon : duel.oppMon;
  const actGY = actingSide === 'plr' ? duel.plrGY : duel.oppGY;

  if (eventType === 'ON_ATTACK') {
    const mfIdx = defST.findIndex(s => s && hasCardName(s.card, 'Mirror Force'));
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
      duelFxSpellOrTrap(trapCard, true);
      setDuelLog(`ARMADILHA ATIVADA: ${trapCard.name}! Atacantes destruídos!`);
      return true;
    }
    const wabIdx = defST.findIndex(s => s && hasCardName(s.card, 'Waboku'));
    if (wabIdx !== -1) {
      const trapCard = defST[wabIdx].card;
      defGY.push(trapCard);
      defST[wabIdx] = null;
      for (let i = 0; i < 3; i++) {
        if (actMon[i]) actMon[i].attacked = true;
      }
      duelFxSpellOrTrap(trapCard, true);
      setDuelLog(`ARMADILHA ATIVADA: ${trapCard.name}! Fase de Batalha bloqueada!`);
      return true;
    }
  }

  if (eventType === 'ON_SUMMON') {
    const summoned = actMon[targetSlotIdx];
    if (!summoned) return false;
    const thIdx = defST.findIndex(s => s && (Number(s.card.id) === 4206964 || /^trap hole$/i.test(String(s.card.nameEn || ''))));
    // Para o jogador, armadilhas de invocação (Trap Hole, Buraco Armadilha Ácido, Armadilha de Urso, Fita Adesiva) perguntam no modal interativo!
    if (thIdx !== -1 && defenderSide !== 'plr' && getDynamicAtk(summoned, actingSide) >= 1000) {
      const trapCard = defST[thIdx].card;
      defGY.push(trapCard);
      defST[thIdx] = null;
      actGY.push(summoned.card);
      actMon[targetSlotIdx] = null;
      duelFxSpellOrTrap(trapCard, true);
      setDuelLog(`ARMADILHA ATIVADA: ${trapCard.name} destruiu ${summoned.card.name}!`);
      return true;
    }
    const ttIdx = defST.findIndex(s => s && hasCardName(s.card, 'Torrential Tribute'));
    if (ttIdx !== -1) {
      const trapCard = defST[ttIdx].card;
      defGY.push(trapCard);
      defST[ttIdx] = null;
      for (let i = 0; i < 3; i++) {
        if (duel.plrMon[i]) { duel.plrGY.push(duel.plrMon[i].card); duel.plrMon[i] = null; }
        if (duel.oppMon[i]) { duel.oppGY.push(duel.oppMon[i].card); duel.oppMon[i] = null; }
      }
      duelFxSpellOrTrap(trapCard, true);
      setDuelLog(`ARMADILHA ATIVADA: ${trapCard.name}! Campo limpo!`);
      return true;
    }
  }
  if (typeof checkExtendedReactiveTraps === 'function') {
    return checkExtendedReactiveTraps(eventType, actingSide, targetSlotIdx, extraCard);
  }
  return false;
}

function renderDuelBoard() {
  if (!duel) return;
  const nextOppLP = Math.max(0, duel.oppLP);
  const nextPlrLP = Math.max(0, duel.plrLP);
  const maxOppLP = Math.max(nextOppLP, duel.oppStartLP || 8000);
  const maxPlrLP = Math.max(nextPlrLP, duel.plrStartLP || 8000);
  if (typeof duel._dispOppLP === 'number' && duel._dispOppLP !== nextOppLP) {
    animateDuelLP('duel-opp-lp', duel._dispOppLP, nextOppLP);
  } else {
    document.getElementById('duel-opp-lp').textContent = nextOppLP;
  }
  if (typeof duel._dispPlrLP === 'number' && duel._dispPlrLP !== nextPlrLP) {
    animateDuelLP('duel-player-lp', duel._dispPlrLP, nextPlrLP);
  } else {
    document.getElementById('duel-player-lp').textContent = nextPlrLP;
  }
  duel._dispOppLP = nextOppLP;
  duel._dispPlrLP = nextPlrLP;

  // Update fighting-game LP bars + trailing ghost
  const oppPct = `${Math.max(0, Math.min(100, (nextOppLP / maxOppLP) * 100)).toFixed(1)}%`;
  const plrPct = `${Math.max(0, Math.min(100, (nextPlrLP / maxPlrLP) * 100)).toFixed(1)}%`;
  const oppFill = document.getElementById('duel-opp-lp-fill');
  const oppGhost = document.getElementById('duel-opp-lp-ghost');
  const plrFill = document.getElementById('duel-plr-lp-fill');
  const plrGhost = document.getElementById('duel-plr-lp-ghost');
  if (oppFill) oppFill.style.width = oppPct;
  if (oppGhost) oppGhost.style.width = oppPct;
  if (plrFill) plrFill.style.width = plrPct;
  if (plrGhost) plrGhost.style.width = plrPct;

  document.getElementById('duel-opp-stars').textContent = duel.oppNormalSummonUsed ? '0/1' : '1/1';
  document.getElementById('duel-plr-stars').textContent = duel.normalSummonUsed ? '0/1' : '1/1';
  document.getElementById('duel-turn-badge').textContent = `T${duel.turn}`;

  // Update Rival Face-Down Hand, Deck/GY Counters, Shared Field Zone & Phase Strip
  const oppHandStrip = document.getElementById('duel-opp-hand-strip');
  if (oppHandStrip) {
    const cnt = Math.min(5, (duel.oppHand && duel.oppHand.length) || 0);
    oppHandStrip.innerHTML = Array.from({ length: cnt }, () => `<div class="duel-opp-card-back"></div>`).join('');
  }
  const setTxt = (id, v) => { const el = document.getElementById(id); if (el) el.textContent = v; };
  setTxt('duel-opp-deck-cnt', duel.oppDeck ? duel.oppDeck.length : 0);
  setTxt('duel-opp-gy-cnt', duel.oppGY ? duel.oppGY.length : 0);
  setTxt('duel-plr-deck-cnt', duel.plrDeck ? duel.plrDeck.length : 0);
  setTxt('duel-plr-gy-cnt', duel.plrGY ? duel.plrGY.length : 0);

  const sharedFieldEl = document.getElementById('duel-shared-field');
  if (sharedFieldEl) {
    if (duel.activeFieldCard) {
      sharedFieldEl.innerHTML = `
        <img src="${getCardArtUrl(duel.activeFieldCard.id)}" alt="${escapeHtml(duel.activeFieldCard.name)}" style="width:86%; height:86%; object-fit:cover; border:1px solid #34d399; border-radius:2px; box-shadow:0 2px 6px #000;" />
        <span class="pile-tag" style="color:#86efac;">TERR.</span>
      `;
    } else {
      sharedFieldEl.innerHTML = `<span class="pile-tag" style="color:#86efac;">TERR.</span>`;
    }
  }
  const fieldBgEl = document.getElementById('duel-field-backdrop');
  if (fieldBgEl) {
    if (duel.activeFieldCard) {
      const bgUrl = `url('${getCardArtUrl(duel.activeFieldCard.id)}')`;
      if (fieldBgEl.style.backgroundImage !== bgUrl) {
        fieldBgEl.style.backgroundImage = bgUrl;
      }
      fieldBgEl.classList.add('active');
    } else {
      fieldBgEl.classList.remove('active');
      fieldBgEl.style.backgroundImage = '';
    }
  }
  if (typeof requestAnimationFrame === 'function') {
    requestAnimationFrame(sizeDuelBoardZones);
  }
  updateDuelTurnTimerUI();

  const phaseStrip = document.getElementById('duel-phase-strip');
  if (phaseStrip) {
    const curPh = duel.phase || (duel.attackerSlotIdx !== null ? 'BP' : 'M1');
    phaseStrip.querySelectorAll('.duel-phase-pill').forEach(p => {
      p.classList.toggle('active', p.dataset.ph === curPh);
    });
  }

  const renderSlot = (slotObj, zoneName, idx) => {
    if (!slotObj) return `<div class="board-slot"></div>`;
    const c = slotObj.card;
    const isMon = c.type.includes('Monster');
    const isOppMon = zoneName === 'opp-mon';
    const isPlrMon = zoneName === 'plr-mon';
    const isPlrST = zoneName === 'plr-st';
    const isOppST = zoneName === 'opp-st';

    const pe = duel.pendingEquip;
    const isEquipValidTarget = Boolean(
      pe && isMon && (
        (isPlrMon && pe.targetSide === 'plr' && pe.validIndices.includes(idx)) ||
        (isOppMon && pe.targetSide === 'opp' && pe.validIndices.includes(idx))
      )
    );

    let extraClass = '';
    if (isOppMon && duel.attackerSlotIdx !== null) extraClass = 'targetable';
    if (isPlrMon && duel.pendingTribute) extraClass = 'tribute-target';
    if (isEquipValidTarget) extraClass = 'targetable';
    if (isPlrST && duel.isPlayerTurn && !duel.pendingTribute && !pe) extraClass = 'st-playable';

    let extraStyle = '';
    if (isEquipValidTarget) {
      extraStyle = 'border-color:#4ade80; box-shadow:0 0 12px rgba(74,222,128,0.95); cursor:pointer;';
    } else if (pe && isMon) {
      extraStyle = 'opacity:0.42;';
    } else if (isPlrMon && duel.attackerSlotIdx === idx) {
      extraStyle = 'border-color:#fde047; box-shadow:0 0 10px rgba(253,224,71,0.75);';
    } else if (isPlrMon && duel.pendingTribute && duel.pendingTribute.chosen.includes(idx)) {
      extraStyle = 'border-color:#f97316; box-shadow:0 0 12px rgba(249,115,22,0.9); opacity:0.75;';
    }
    const inlineHighlight = extraStyle ? `style="${extraStyle}"` : '';

    const slotSide = isPlrMon ? 'plr' : 'opp';
    const totalAtk = isMon ? getDynamicAtk(slotObj, slotSide) : 0;
    const totalDef = isMon ? getDynamicDef(slotObj) : 0;
    const canChangePos = isPlrMon && isMon && duel.isPlayerTurn && !slotObj.changedPos && !(slotObj.bindTurns > 0) && (duel.turn === 1 || !slotObj.attacked) && !duel.pendingTribute && !pe;

    if (isOppST) {
      return `
        <div class="board-slot">
          <div class="ygo-st-back" title="Carta Mágica/Armadilha baixada"></div>
        </div>
      `;
    }

    if (isMon) {
      if (isOppMon && slotObj.facedown) {
        return `
          <div class="board-slot ${extraClass}" data-slot-zone="${zoneName}" data-slot-idx="${idx}" style="overflow:visible; ${extraStyle}">
            ${(slotObj.bindTurns || 0) > 0 ? `<span title="Aprisionado (${slotObj.bindTurns} turno(s))" style="position:absolute; top:2px; left:2px; z-index:20; background:rgba(88,28,135,0.92); border:1px solid #e879f9; color:#fde047; font-size:9px; font-weight:900; padding:0 3px; border-radius:3px; pointer-events:none;">⛓️${slotObj.bindTurns}</span>` : ''}
            <div class="ygo-facedown-back" title="Monstro virado para baixo em Defesa"></div>
          </div>
        `;
      }
      const isPlrFacedown = isPlrMon && Boolean(slotObj.facedown);
      if (isPlrFacedown) {
        return `
          <div class="board-slot ${extraClass}" data-slot-zone="${zoneName}" data-slot-idx="${idx}" style="overflow:visible; ${extraStyle}">
            ${canChangePos ? `<button type="button" class="pos-toggle-btn" data-toggle-pos-idx="${idx}" title="Virar p/ Cima em ATK (Flip)">↻</button>` : ''}
            ${(slotObj.bindTurns || 0) > 0 ? `<span title="Aprisionado (${slotObj.bindTurns} turno(s))" style="position:absolute; top:2px; left:2px; z-index:20; background:rgba(88,28,135,0.92); border:1px solid #e879f9; color:#fde047; font-size:9px; font-weight:900; padding:0 3px; border-radius:3px; pointer-events:none;">⛓️${slotObj.bindTurns}</span>` : ''}
            <div class="ygo-facedown-back is-plr-set" title="Baixado virado para baixo: ${escapeHtml(c.name)} (segure para ver)"></div>
            <span title="${escapeHtml(c.name)} (segure para inspecionar)" style="position:absolute; bottom:2px; left:50%; transform:translateX(-50%); z-index:12; background:rgba(15,23,42,0.9); border:1px solid #60a5fa; color:#bfdbfe; font-size:6.5px; font-weight:900; padding:0 4px; border-radius:3px; white-space:nowrap; max-width:92%; overflow:hidden; text-overflow:ellipsis; pointer-events:none;">👁️ ${escapeHtml(c.name)}</span>
          </div>
        `;
      }
      return `
        <div class="board-slot ${extraClass}" data-slot-zone="${zoneName}" data-slot-idx="${idx}" style="overflow:visible; ${extraStyle}">
          ${canChangePos ? `<button type="button" class="pos-toggle-btn" data-toggle-pos-idx="${idx}" title="Mudar posição ATK/DEF">⇄</button>` : ''}
          ${(slotObj.bindTurns || 0) > 0 ? `<span title="Aprisionado: não pode atacar nem mudar posição (${slotObj.bindTurns} turno(s))" style="position:absolute; top:2px; left:2px; z-index:20; background:rgba(88,28,135,0.92); border:1px solid #e879f9; color:#fde047; font-size:9px; font-weight:900; padding:0 3px; border-radius:3px; pointer-events:none;">⛓️${slotObj.bindTurns}</span>` : ''}
          ${buildAnimeCardHtml(c, {
            mode: 'battle',
            atkOverride: totalAtk,
            defOverride: totalDef,
            isDef: slotObj.pos === 'DEF'
          })}
        </div>
      `;
    }

    return `
      <div class="board-slot ${extraClass}" data-slot-zone="${zoneName}" data-slot-idx="${idx}" ${inlineHighlight}>
        ${buildAnimeCardHtml(c, { mode: 'battle' })}
      </div>
    `;
  };

  document.getElementById('row-opp-st').innerHTML = duel.oppST.map((s, i) => renderSlot(s, 'opp-st', i)).join('');
  const oppMonRow = document.getElementById('row-opp-mon');
  const plrMonRow = document.getElementById('row-plr-mon');
  const swordsOverlayHtml = (turns) => `
    <div class="swords-light-barrier" aria-hidden="true">
      <div class="swords-beam b1"></div>
      <div class="swords-beam b2"></div>
      <div class="swords-beam b3"></div>
      <span class="swords-badge font-cinzel">⚔️✨ ESPADAS DA LUZ • ${turns}T</span>
    </div>
  `;
  oppMonRow.innerHTML = duel.oppMon.map((m, i) => renderSlot(m, 'opp-mon', i)).join('')
    + ((duel.oppAttackLockTurns || 0) > 0 ? swordsOverlayHtml(duel.oppAttackLockTurns) : '');
  plrMonRow.innerHTML = duel.plrMon.map((m, i) => renderSlot(m, 'plr-mon', i)).join('')
    + ((duel.plrAttackLockTurns || 0) > 0 ? swordsOverlayHtml(duel.plrAttackLockTurns) : '');
  document.getElementById('row-plr-st').innerHTML = duel.plrST.map((s, i) => renderSlot(s, 'plr-st', i)).join('');

  const plrMonOnBoard = duel.plrMon.filter(Boolean).length;
  const plrHasMonSlot = duel.plrMon.some(s => s === null);
  document.getElementById('duel-hand-bar').innerHTML = duel.plrHand.map((c, idx) => {
    const isMon = c.type.includes('Monster');
    const isSpecOnly = isMon && isSpecialOnlyMonster(c);
    const tribNeed = isMon ? getRequiredTributes(c) : 0;
    const playable = isMon
      ? (!isSpecOnly && !duel.normalSummonUsed && !duel.attackedThisTurn && plrMonOnBoard >= tribNeed && (tribNeed > 0 || plrHasMonSlot))
      : !duel.spellTrapUsed;
    return `
      <div class="hand-card-item ${duel.selectedHandIdx === idx ? 'selected' : ''}" data-hand-idx="${idx}" style="opacity:${playable ? '1' : '0.52'};">
        ${buildAnimeCardHtml(c, { mode: 'hand' })}
      </div>
    `;
  }).join('');

  const selCard = duel.selectedHandIdx !== null ? duel.plrHand[duel.selectedHandIdx] : null;
  const selIsMon = selCard && selCard.type.includes('Monster');
  const selSpecOnly = selIsMon && isSpecialOnlyMonster(selCard);
  const selTrib = selIsMon ? getRequiredTributes(selCard) : 0;
  const canSummonSel = selIsMon
    ? (!selSpecOnly && !duel.normalSummonUsed && !duel.attackedThisTurn && plrMonOnBoard >= selTrib && (selTrib > 0 || plrHasMonSlot))
    : !duel.spellTrapUsed;
  const canAct = duel.isPlayerTurn && selCard !== null && canSummonSel;
  const btnPrimary = document.getElementById('btn-duel-summon-atk');
  const btnSecondary = document.getElementById('btn-duel-summon-def');
  const btnDiscard = document.getElementById('btn-duel-discard');

  const barDefault = document.getElementById('duel-bar-default');
  const barCard = document.getElementById('duel-bar-card');
  const showCardBar = duel.isPlayerTurn && selCard !== null;
  if (barDefault) barDefault.style.display = 'flex';
  if (barCard) {
    barCard.style.display = showCardBar ? 'flex' : 'none';
  }

  btnPrimary.disabled = !canAct;
  btnSecondary.disabled = !canAct;
  btnSecondary.style.display = (selCard && selCard.type.includes('Trap')) ? 'none' : '';
  const needsDiscard = !duel.infiniteHand && duel.plrHand.length > MAX_END_HAND_SIZE;
  btnDiscard.disabled = !(duel.isPlayerTurn && selCard !== null && needsDiscard);
  btnDiscard.style.display = needsDiscard ? '' : 'none';

  if (!selCard) {
    btnPrimary.textContent = 'INVOCAR ATK';
    btnSecondary.textContent = 'DEF';
  } else if (selIsMon) {
    if (duel.attackedThisTurn) {
      btnPrimary.textContent = 'PÓS-ATAQUE';
      btnSecondary.textContent = 'TRAVADO';
    } else if (duel.normalSummonUsed) {
      btnPrimary.textContent = 'JÁ INVOCOU';
      btnSecondary.textContent = '1/TURNO';
    } else if (selTrib === 0) {
      btnPrimary.textContent = 'INVOCAR ATK';
      btnSecondary.textContent = 'SET DEF';
    } else {
      btnPrimary.textContent = `ATK (${selTrib} TRIB)`;
      btnSecondary.textContent = `SET DEF (${selTrib})`;
    }
  } else if (duel.spellTrapUsed) {
    btnPrimary.textContent = '1 M/A/TURNO';
    btnSecondary.textContent = 'LIMITE';
  } else if (selCard.type.includes('Trap')) {
    btnPrimary.textContent = 'BAIXAR';
    btnSecondary.disabled = true;
    btnSecondary.textContent = 'SET';
  } else {
    btnPrimary.textContent = 'ATIVAR';
    btnSecondary.textContent = 'BAIXAR';
  }

  const battleBtn = document.getElementById('btn-duel-battle');
  if (battleBtn) {
    if (duel.pendingTribute) {
      battleBtn.innerHTML = 'CANCEL.<br/>TRIB.';
    } else if (duel.attackerSlotIdx !== null) {
      battleBtn.innerHTML = 'CANCEL.<br/>ATK';
    } else {
      battleBtn.innerHTML = 'PASSAR<br/>TURNO';
    }
  }
}

function completePlayerSummon(card, pos, handIdx, tributeIndices = []) {
  if (duel.attackedThisTurn) {
    setDuelLog('Você já atacou neste turno — não é mais possível invocar ou tributar monstros!');
    return;
  }
  if (duel.normalSummonUsed) {
    setDuelLog('Você já fez sua Invocação-Normal neste turno (máx. 1 por turno)!');
    return;
  }
  const needed = getRequiredTributes(card);
  if (tributeIndices.length < needed) {
    setDuelLog(`Precisa sacrificar ${needed} monstro(s) no campo para invocar ${card.name}!`);
    return;
  }
  const sacrificedNames = [];
  tributeIndices.forEach(tIdx => {
    const mon = duel.plrMon[tIdx];
    if (mon) {
      sacrificedNames.push(mon.card.name);
      duel.plrGY.push(mon.card);
      duel.plrMon[tIdx] = null;
    }
  });
  const emptyIdx = duel.plrMon.findIndex(s => s === null);
  if (emptyIdx === -1) {
    setDuelLog('Campo de monstros cheio (máx. 3)!');
    return;
  }

  const isSetDef = pos === 'DEF';
  duel.normalSummonUsed = true;
  duel.pendingTribute = null;
  duel.plrMon[emptyIdx] = { card, pos, facedown: isSetDef, attacked: duel.turn === 1, changedPos: true, atkMod: 0, defMod: 0, equipCount: 0 };
  if (typeof recordCardUsedInDuel === 'function') recordCardUsedInDuel(card);
  duel.plrHand.splice(handIdx, 1);
  duel.selectedHandIdx = null;
  if (typeof DuelVFX !== 'undefined') DuelVFX.sfx.summon();
  const tribMsg = sacrificedNames.length ? ` (sacrificou ${sacrificedNames.join(' + ')})` : '';
  if (typeof recordDuelAction === 'function') {
    recordDuelAction('plr', isSetDef ? 'set_def' : 'summon', {
      card: card.name,
      id: card.id,
      atk: Number(card.atk) || 0,
      def: Number(card.def) || 0,
      tributes: sacrificedNames
    });
  }
  setDuelLog(isSetDef
    ? `Baixou ${card.name} virado para baixo em DEF${tribMsg}!`
    : `Invocou ${card.name} em ATK${tribMsg}!`);

  if (!checkReactiveTraps('ON_SUMMON', 'plr', emptyIdx)) {
    if (!isSetDef) {
      const cid = Number(card.id);
      if (cid === 71625222 || cid === 67959180) {
        duel.busy = true;
        renderDuelBoard();
        if (duel && duel.plrMon[emptyIdx]) duelFxSummon('plr', emptyIdx, card);
        playDuelCoinFlip({
          title: `🪙 ${String(card.name || 'MOEDA').toUpperCase()}`,
          sub: cid === 71625222
            ? 'Acerte para destruir todos os monstros rivais!'
            : 'Acerte para dobrar o ATK (1900) ou erre e caia pela metade!',
          allowChoice: true
        }).then((res) => {
          if (!duel) return;
          applyOnSummonEffect(emptyIdx, 'plr', Boolean(res && res.won));
          duel.busy = false;
          if (duel.mode === 'pvp' && pvp.role === 'host') {
            broadcastPvpState({ type: 'SUMMON', byGuest: false, slotIdx: emptyIdx, card });
          }
          checkDuelEnd();
          renderDuelBoard();
        });
        return;
      }
      applyOnSummonEffect(emptyIdx, 'plr');
    }
  }
  if (duel.mode === 'pvp' && pvp.role === 'host') {
    broadcastPvpState({ type: 'SUMMON', byGuest: false, slotIdx: emptyIdx, card });
  }
  checkDuelEnd();
  renderDuelBoard();
  if (duel && duel.plrMon[emptyIdx]) {
    duelFxSummon('plr', emptyIdx, card);
  }
}

async function playerPlaySelectedCard(actionMode) {
  if (!duel || duel.busy || !duel.isPlayerTurn || duel.selectedHandIdx === null) return;
  const handIdx = duel.selectedHandIdx;
  if (duel.mode === 'pvp' && pvp.role === 'guest') {
    duel.selectedHandIdx = null;
    renderDuelBoard();
    sendPvpMsg({ kind: 'ACTION', action: { type: 'PLAY_HAND', handIdx, actionMode } });
    return;
  }
  const card = duel.plrHand[handIdx];

  if (!card.type.includes('Monster')) {
    if (duel.spellTrapUsed) {
      setDuelLog('Você já jogou 1 Magia/Armadilha neste turno (máx. 1 por turno)!');
      return;
    }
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
      duel.spellTrapUsed = true;
      setDuelLog(`${card.name} baixada na zona M/A!`);
      if (duel.mode === 'pvp' && pvp.role === 'host') broadcastPvpState();
      renderDuelBoard();
      return;
    }

    // Activate Spell immediately from hand (Equip, Graveyard Revive, Polymerization & Specific Rituals!)
    if (tryStartEquipSelection(card, 'hand', handIdx)) return;
    if (tryStartGraveyardReviveSelection(card, 'hand', handIdx)) return;
    if (tryStartFusionOrRitualSelection(card, 'hand', handIdx)) return;

    duel.busy = true;
    duel.spellTrapUsed = true;
    duel.plrHand.splice(handIdx, 1);
    duel.selectedHandIdx = null;
    duel.plrGY.push(card);

    // Special cinematic WebGL/Art FX for Dark Hole & Raigeki!
    if (typeof DuelVFX !== 'undefined' && hasCardName(card, 'Dark Hole')) {
      setDuelLog(`🕳️ Ativando ${card.name}!`);
      await DuelVFX.playDarkHole(card);
    } else if (typeof DuelVFX !== 'undefined' && hasCardName(card, 'Raigeki')) {
      setDuelLog(`⚡ Ativando ${card.name}!`);
      duelFxSpellOrTrap(card, false);
      await DuelVFX.wait(520);
      const targets = duel.oppMon.map((m, idx) => m ? { idx, mon: m } : null).filter(Boolean);
      if (targets.length) await DuelVFX.destroyRowSlots('row-opp-mon', targets, 4, 1000);
    } else {
      duelFxSpellOrTrap(card, false);
      if (typeof DuelVFX !== 'undefined') DuelVFX.sfx.equip();
    }

    if (!duel) return;
    if (checkReactiveTraps('ON_SPELL', 'plr', 0, card)) {
      duel.busy = false;
      checkDuelEnd();
      renderDuelBoard();
      return;
    }
    const msg = applyCardEffect(card, 'plr');
    setDuelLog(msg);
    duel.busy = false;
    if (duel.mode === 'pvp' && pvp.role === 'host') {
      broadcastPvpState({ type: 'SPELL', card, isTrap: false });
    }
    if (checkExodiaWin()) return;
    checkDuelEnd();
    renderDuelBoard();
    return;
  }

  // Monstros de Fusão e Ritual exigem Polimerização ou sua Carta de Ritual específica!
  if (isSpecialOnlyMonster(card)) {
    const kindMsg = card.type.includes('Fusion')
      ? `${card.name} é um Monstro de Fusão! Ative Polimerização para invocá-lo (mesmo direto do Baralho).`
      : `${card.name} exige sua Carta de Ritual específica para ser invocado (mesmo direto do Baralho)!`;
    setDuelLog(kindMsg);
    return;
  }

  // Opção 2: Tributo Compacto (1 por turno; ★1-4 = 0 tributos; ★5+ = 1 tributo no campo)
  if (duel.attackedThisTurn) {
    setDuelLog('Você já entrou na Fase de Batalha neste turno — não pode mais invocar monstros!');
    return;
  }
  if (duel.normalSummonUsed) {
    setDuelLog('Você já fez sua Invocação-Normal neste turno (máx. 1 por turno)!');
    return;
  }
  const needed = getRequiredTributes(card);
  const onBoardCount = duel.plrMon.filter(Boolean).length;
  if (needed > 0) {
    if (onBoardCount < needed) {
      setDuelLog(`Precisa sacrificar ${needed} monstro(s) no campo para invocar ${card.name}!`);
      return;
    }
    duel.pendingTribute = { card, pos: actionMode, handIdx, needed, chosen: [] };
    duel.selectedHandIdx = null;
    setDuelLog(`Toque em ${needed} monstro(s) seu(s) para sacrificar por ${card.name}!`);
    renderDuelBoard();
    return;
  }
  completePlayerSummon(card, actionMode, handIdx, []);
}

function playerDiscardSelectedCard() {
  if (!duel || !duel.isPlayerTurn || duel.selectedHandIdx === null) return;
  if (!duel.infiniteHand && duel.plrHand.length <= MAX_END_HAND_SIZE) {
    setDuelLog(`Você só precisa descartar na Fase Final se tiver mais de ${MAX_END_HAND_SIZE} cartas na mão!`);
    return;
  }
  const handIdx = duel.selectedHandIdx;
  if (duel.mode === 'pvp' && pvp.role === 'guest') {
    duel.selectedHandIdx = null;
    renderDuelBoard();
    sendPvpMsg({ kind: 'ACTION', action: { type: 'DISCARD', handIdx } });
    return;
  }
  const [discarded] = duel.plrHand.splice(handIdx, 1);
  duel.selectedHandIdx = null;
  if (discarded) {
    duel.plrGY.push(discarded);
    const excess = Math.max(0, duel.plrHand.length - MAX_END_HAND_SIZE);
    setDuelLog(excess > 0
      ? `Descartou ${discarded.name}. Ainda precisa descartar ${excess} para ficar com 6.`
      : `Descartou ${discarded.name} para o Cemitério.`);
  }
  if (duel.mode === 'pvp' && pvp.role === 'host') broadcastPvpState();
  renderDuelBoard();
}

async function executePlayerAttack(attackerIdx, targetIdx) {
  if (!duel || duel.busy) return;
  if (duel.battleLockedThisTurn) {
    setDuelLog('⚠️ Fase de Batalha bloqueada neste turno (efeito de limpeza de campo)!');
    return;
  }
  if ((duel.plrAttackLockTurns || 0) > 0) {
    setDuelLog(`Seus ataques estão bloqueados por efeito (${duel.plrAttackLockTurns} turno(s))!`);
    return;
  }
  const atkSlot = duel.plrMon[attackerIdx];
  if (!atkSlot || atkSlot.pos !== 'ATK' || atkSlot.attacked) return;
  duel.attackedThisTurn = true;
  if ((atkSlot.bindTurns || 0) > 0) {
    setDuelLog(`⛓️ ${atkSlot.card.name} está aprisionado e não pode atacar (${atkSlot.bindTurns} turno(s))!`);
    return;
  }
  if (typeof checkBeforeMonsterAttack === 'function') {
    const pre = checkBeforeMonsterAttack(atkSlot, 'plr', targetIdx);
    if (pre.blocked) {
      setDuelLog(pre.reason);
      renderDuelBoard();
      return;
    }
    if (checkDuelEnd()) return;
  }
  if (duel.mode === 'pvp' && pvp.role === 'guest') {
    duel.attackerSlotIdx = null;
    renderDuelBoard();
    sendPvpMsg({ kind: 'ACTION', action: { type: 'ATTACK', attackerIdx, targetIdx } });
    return;
  }

  duel.busy = true;
  duel.phase = 'BP';
  atkSlot.attacked = true;
  duel.attackerSlotIdx = null;
  renderDuelBoard();

  // Check if AI has reactive battle traps (e.g. Mirror Force, Waboku)
  if (checkReactiveTraps('ON_ATTACK', 'plr', attackerIdx)) {
    duel.busy = false;
    if (checkDuelEnd()) return;
    const moreAfterTrap = duel.plrMon.some(m => m && m.pos === 'ATK' && !m.attacked);
    if (!moreAfterTrap) {
      duel.isPlayerTurn = false;
      duel.phase = 'EP';
      renderDuelBoard();
      if (typeof DuelVFX !== 'undefined') await DuelVFX.wait(520);
      if (duel) runTacticalAITurn();
    } else {
      renderDuelBoard();
    }
    return;
  }

  const baseAtk = getDynamicAtk(atkSlot, 'plr');
  let fxTargetRow = 'row-opp-mon';
  let fxTargetIdx = targetIdx === null ? 1 : targetIdx;
  let fxDmgText = '';
  let fxDestroyed = false;
  let fxDirect = false;
  let defSlotRef = null;
  let atkWasDestroyed = false;
  let defWasDestroyed = false;
  let battleDmgToOpp = 0;

  if (targetIdx === null) {
    if (typeof DuelVFX !== 'undefined') {
      await DuelVFX.playClash({
        attacker: atkSlot.card,
        atkVal: baseAtk,
        defender: null,
        defVal: 0,
        defPos: 'ATK',
        attackerSide: 'plr'
      });
    }
    if (!duel) return;
    duel.oppLP -= baseAtk;
    battleDmgToOpp = baseAtk;
    fxDmgText = `-${baseAtk}`;
    fxDirect = true;
    setDuelLog(`${atkSlot.card.name} atacou diretamente (-${baseAtk} LP)!`);
  } else {
    const defSlot = duel.oppMon[targetIdx];
    defSlotRef = defSlot;
    if (!defSlot) {
      duel.busy = false;
      return;
    }

    let atkVal = baseAtk;
    if (typeof checkDefenderZeroAttacker === 'function' && checkDefenderZeroAttacker(defSlot, atkSlot)) {
      atkVal = 0;
    }
    const defVal = defSlot.pos === 'ATK'
      ? getDynamicAtk(defSlot, 'opp')
      : getDynamicDef(defSlot, 'opp');

    const defWasFacedown = Boolean(defSlot.facedown);
    if (defWasFacedown) {
      defSlot.facedown = false;
      setDuelLog(`🔄 ${defSlot.card.name} foi revelado (DEF ${defVal})!`);
      renderDuelBoard();
    }

    if (typeof DuelVFX !== 'undefined') {
      await DuelVFX.playClash({
        attacker: atkSlot.card,
        atkVal,
        defender: defSlot.card,
        defVal,
        defPos: defSlot.pos,
        attackerSide: 'plr'
      });
    }
    if (!duel) return;

    if (atkVal > defVal) {
      duel.oppGY.push(defSlot.card);
      duel.oppMon[targetIdx] = null;
      fxDestroyed = true;
      defWasDestroyed = true;
      if (defSlot.pos === 'ATK') {
        const diff = atkVal - defVal;
        duel.oppLP -= diff;
        battleDmgToOpp = diff;
        fxDmgText = `-${diff}`;
        setDuelLog(`Destruiu ${defSlot.card.name} (-${diff} LP)!`);
      } else {
        if (typeof monsterHasPiercing === 'function' && monsterHasPiercing(atkSlot, 'plr')) {
          const pierce = atkVal - defVal;
          duel.oppLP -= pierce;
          battleDmgToOpp = pierce;
          fxDmgText = `-${pierce}`;
          setDuelLog(`Perfurante! Destruiu ${defSlot.card.name} em DEF (-${pierce} LP)!`);
        } else {
          setDuelLog(`Destruiu ${defSlot.card.name} em Defesa!`);
        }
        applyFlipOrDefDestroyEffect(defSlot, 'opp');
      }
    } else if (atkVal < defVal) {
      const diff = defVal - atkVal;
      fxTargetRow = 'row-plr-mon';
      fxTargetIdx = attackerIdx;
      if (!tryTriggerPlayerKuriboh(diff)) {
        duel.plrLP -= diff;
        fxDmgText = `-${diff}`;
        setDuelLog(`Contra-ataque! Você perdeu ${diff} LP.`);
      }
      if (defSlot.pos === 'ATK') {
        duel.plrGY.push(atkSlot.card);
        duel.plrMon[attackerIdx] = null;
        fxDestroyed = true;
        atkWasDestroyed = true;
      } else if (defWasFacedown) {
        applyFlipOrDefDestroyEffect(defSlot, 'opp');
      }
    } else {
      if (defSlot.pos === 'ATK') {
        duel.plrGY.push(atkSlot.card);
        duel.oppGY.push(defSlot.card);
        duel.plrMon[attackerIdx] = null;
        duel.oppMon[targetIdx] = null;
        fxDestroyed = true;
        atkWasDestroyed = true;
        defWasDestroyed = true;
      } else if (defWasFacedown) {
        applyFlipOrDefDestroyEffect(defSlot, 'opp');
      }
      setDuelLog('Empate na batalha!');
    }
  }

  if (atkWasDestroyed) triggerBlackPendantBurn(atkSlot, 'plr');
  if (defWasDestroyed) triggerBlackPendantBurn(defSlotRef, 'opp');

  if (typeof resolvePostBattleMonsterEffects === 'function') {
    resolvePostBattleMonsterEffects({
      atkSlot,
      atkIdx: attackerIdx,
      atkSide: 'plr',
      defSlot: defSlotRef,
      defIdx: targetIdx,
      defSide: 'opp',
      atkDestroyed: atkWasDestroyed,
      defDestroyed: defWasDestroyed,
      battleDmgToDef: battleDmgToOpp
    });
  }

  duel.busy = false;
  // Sem dano flutuante duplicado na zona vazia — o Clash Overlay já exibiu o dano da batalha!

  if (duel.mode === 'pvp' && pvp.role === 'host') {
    broadcastPvpState({
      type: 'IMPACT',
      targetIsGuest: fxTargetRow === 'row-opp-mon',
      targetIdx: fxTargetIdx,
      dmgText: fxDmgText,
      destroyed: fxDestroyed,
      isDirect: fxDirect
    });
    if (checkDuelEnd()) return;
    renderDuelBoard();
    return;
  }

  if (checkDuelEnd()) return;
  // Auto-end player turn only once all eligible ATK monsters on board have attacked
  // AND hand is within the 6-card End Phase limit
  const hasMoreAttackers = duel.plrMon.some(m => m && m.pos === 'ATK' && !m.attacked);
  if (!hasMoreAttackers && duel.plrHand.length <= MAX_END_HAND_SIZE) {
    duel.isPlayerTurn = false;
    duel.phase = 'EP';
    renderDuelBoard();
    if (typeof DuelVFX !== 'undefined') await DuelVFX.wait(420);
    if (duel) runTacticalAITurn();
  } else {
    if (!hasMoreAttackers && duel.plrHand.length > MAX_END_HAND_SIZE) {
      const excess = duel.plrHand.length - MAX_END_HAND_SIZE;
      setDuelLog(`Fase Final: descarte ${excess} carta(s) até ficar com ${MAX_END_HAND_SIZE} e passe o turno!`);
    }
    renderDuelBoard();
  }
}

async function runTacticalAITurn() {
  if (!duel || duel.busy) return;
  const wait = (ms) => (typeof DuelVFX !== 'undefined' ? DuelVFX.wait(ms) : new Promise(r => setTimeout(r, ms)));

  // Player End Phase cleanup (temporary buffs & Limiter Removal self-destruct)
  resolveEndOfTurnCleanup('plr');

  duel.busy = true;
  duel.isPlayerTurn = false;
  duel.phase = 'DP';
  duel.pendingTribute = null;
  duel.pendingEquip = null;
  duel.selectedHandIdx = null;
  duel.attackerSlotIdx = null;
  renderDuelBoard();
  duelFxTurnBanner(false, duel.turn);

  await wait(520);
  if (!duel) return;

  const aiLogs = [];
  // Official Draw Phase: draw 1 card per turn (1º jogador não compra no Turno 1; respeita Selo do Tempo)
  if (duel.turn === 1 && duel.firstPlayer === 'opp') {
    duel.oppNormalSummonUsed = false;
    duel.attackedThisTurn = false;
    duel.battleLockedThisTurn = false;
    setDuelLog('Turno 1 do Rival (sem compra extra nem ataque no 1º turno).');
    renderDuelBoard();
    await wait(380);
  } else if (duel.oppSkipDraw) {
    duel.oppSkipDraw = false;
    duel.oppNormalSummonUsed = false;
    duel.attackedThisTurn = false;
    duel.battleLockedThisTurn = false;
    setDuelLog('Selo do Tempo: Rival pulou a Fase de Compra!');
    renderDuelBoard();
    await wait(380);
  } else {
    if (duel.oppDeck.length === 0) {
      duel.oppLP = 0;
      duel.endReason = 'DECK OUT! O baralho do oponente acabou!';
      duel.busy = false;
      checkDuelEnd();
      return;
    }
    duel.oppHand.push(duel.oppDeck.shift());
    duel.oppNormalSummonUsed = false;
    duel.attackedThisTurn = false;
    duel.battleLockedThisTurn = false;
    setDuelLog('Rival comprou 1 carta...');
    renderDuelBoard();
    await wait(340);
  }
  if (!duel) return;

  duel.phase = 'M1';
  if (typeof applyStandbyMonsterEffects === 'function') applyStandbyMonsterEffects('opp');
  duel.oppMon.forEach(m => { if (m) m.extraAttackUsed = false; });
  renderDuelBoard();

  // Helper: decide se a IA deve ativar uma Magia agora (evita desperdiçar magias sem alvo!)
  const shouldAiPlaySpell = (sp, phase) => {
    const check = canActivateSpell(sp, 'opp');
    if (!check.ok) return false;
    const plrMons = duel.plrMon.filter(Boolean);
    const oppMons = duel.oppMon.filter(Boolean);
    const plrMax = Math.max(0, ...plrMons.map(m => getDynamicAtk(m, 'plr')));
    const oppMax = Math.max(0, ...oppMons.map(m => getDynamicAtk(m, 'opp')));

    const isBuffOrEquip = Boolean(EQUIP_SPELL_RULES[sp.id] || FIELD_SPELL_RULES[sp.id] || hasCardName(sp, 'Toon World'));
    if (phase === 'pre') {
      if (isBuffOrEquip) return false;
      if (hasCardName(sp, 'Pot of Greed') || hasCardName(sp, 'Jar of Greed')) return duel.oppDeck.length > 0;
      if (hasCardName(sp, 'Raigeki') || hasCardName(sp, 'Fissure')) return plrMons.length > 0;
      if (hasCardName(sp, 'Dark Hole')) return plrMons.length > 0 && (plrMax > oppMax || plrMons.length > oppMons.length);
      if (hasCardName(sp, "Harpie's Feather Duster") || hasCardName(sp, 'Heavy Storm') || hasCardName(sp, 'Mystical Space Typhoon')) {
        return duel.plrST.some(s => s !== null);
      }
      if (hasCardName(sp, 'Monster Reborn') || hasCardName(sp, 'Premature Burial')) {
        return duel.oppMon.some(s => s === null) && duel.oppGY.some(c => c.type.includes('Monster'));
      }
      if (hasCardName(sp, 'Change of Heart') || hasCardName(sp, 'Snatch Steal')) {
        return plrMons.length > 0 && duel.oppMon.some(s => s === null);
      }
      if (hasCardName(sp, 'Stop Defense')) return plrMons.some(m => m.pos === 'DEF');
      if (hasCardName(sp, 'Cure') || hasCardName(sp, 'Dian Keto') || Number(sp.id) === 47852924) return duel.oppLP < 7500;
      if (Number(sp.id) === 72302403) return plrMons.length > 0 && !(duel.plrAttackLockTurns > 0);
      if (Number(sp.id) === 90873992) {
        const plrW = plrMons.filter(m => !m.facedown && m.card.race === 'Warrior').length;
        const oppW = oppMons.filter(m => m.card.race === 'Warrior').length;
        return plrW > oppW;
      }
      if (Number(sp.id) === 20101223) {
        const plrR = plrMons.filter(m => !m.facedown && m.card.race === 'Rock').length;
        const oppR = oppMons.filter(m => m.card.race === 'Rock').length;
        return plrR > oppR;
      }
      if (Number(sp.id) === 24094653 || (typeof RITUAL_RECIPES !== 'undefined' && RITUAL_RECIPES[Number(sp.id)])) {
        return false;
      }
      return true;
    } else {
      // Post-summon phase: ativa Equipamentos e Magias de Campo nos monstros recém-invocados!
      if (!isBuffOrEquip) return false;
      // Não usar Megamorfo se a IA estiver com MAIS LP (senão corta o próprio ATK pela metade!)
      if (sp.id === 22046459 && duel.oppLP >= duel.plrLP) return false;
      // Para Field Spell, só ativa se beneficiar pelo menos 1 monstro da própria IA
      const fld = FIELD_SPELL_RULES[sp.id];
      if (fld) {
        return oppMons.some(m =>
          (fld.races && fld.races.includes(m.card.race)) ||
          (fld.attrs && fld.attrs.includes(String(m.card.attribute || '').toUpperCase()))
        );
      }
      return true;
    }
  };

  const runAiSpells = async (phase) => {
    if (!duel || duel.oppSpellTrapUsed) return false;
    const idx = duel.oppHand.findIndex(c => c.type.includes('Spell') && shouldAiPlaySpell(c, phase));
    if (idx === -1) return false;
    const sp = duel.oppHand[idx];
    duel.oppHand.splice(idx, 1);
    duel.oppGY.push(sp);
    duel.oppSpellTrapUsed = true;

    if (checkReactiveTraps('ON_SPELL', 'opp', 0, sp)) {
      aiLogs.push(document.getElementById('duel-log-line').textContent);
      renderDuelBoard();
      await wait(1150);
      if (!duel) return true;
      if (checkDuelEnd()) return true;
      return false;
    }

    if (hasCardName(sp, 'Dark Hole') && typeof DuelVFX !== 'undefined') {
      setDuelLog(`Rival ativou ${sp.name}!`);
      await DuelVFX.playDarkHole(sp);
      if (!duel) return true;
      const msg = applyCardEffect(sp, 'opp');
      aiLogs.push(`Rival: ${msg}`);
      setDuelLog(`Rival: ${msg}`);
      renderDuelBoard();
      await wait(350);
    } else if (hasCardName(sp, 'Raigeki') && typeof DuelVFX !== 'undefined') {
      const plrSlots = duel.plrMon.map((m, idx2) => m ? { idx: idx2, mon: m } : null).filter(Boolean);
      duelFxSpellOrTrap(sp, false);
      setDuelLog(`Rival ativou ${sp.name}!`);
      await wait(520);
      if (!duel) return true;
      if (plrSlots.length) await DuelVFX.destroyRowSlots('row-plr-mon', plrSlots, 4, 1000);
      if (!duel) return true;
      const msg = applyCardEffect(sp, 'opp');
      aiLogs.push(`Rival: ${msg}`);
      setDuelLog(`Rival: ${msg}`);
      renderDuelBoard();
      await wait(340);
    } else {
      duelFxSpellOrTrap(sp, false);
      const msg = applyCardEffect(sp, 'opp');
      aiLogs.push(`Rival: ${msg}`);
      setDuelLog(`Rival: ${msg}`);
      renderDuelBoard();
      await wait(1250);
    }
    if (!duel) return true;
    if (checkDuelEnd()) return true;
    return false;
  };

  // 1. Pre-Summon Tactical Spells (Draw, Raigeki, Dark Hole, Reborn, Steal, MST)
  if (await runAiSpells('pre')) {
    if (duel) duel.busy = false;
    return;
  }
  if (!duel) return;

  // 2. AI Official Normal Summon (MAX 1 per turn; respeita isSpecialOnlyMonster!)
  const aiMonsInHand = duel.oppHand
    .map((c, idx) => ({ c, idx, trib: getRequiredTributes(c), atk: Number(c.atk) || 0, def: Number(c.def) || 0 }))
    .filter(x => x.c.type.includes('Monster') && !isSpecialOnlyMonster(x.c));
  const aiBoardList = duel.oppMon
    .map((m, slotIdx) => m ? { m, slotIdx, val: Math.max(getDynamicAtk(m, 'opp'), getDynamicDef(m)) } : null)
    .filter(Boolean)
    .sort((a, b) => a.val - b.val);

  let aiSummonPick = null;
  let aiTributeSlots = [];

  // Option A: 2-Tribute Boss (7★+) if AI has >=2 monsters and boss beats strongest on board
  const boss2 = aiMonsInHand.filter(x => x.trib === 2).sort((a, b) => b.atk - a.atk)[0];
  if (boss2 && aiBoardList.length >= 2 && boss2.atk > aiBoardList[aiBoardList.length - 1].val + 200) {
    aiSummonPick = boss2;
    aiTributeSlots = [aiBoardList[0].slotIdx, aiBoardList[1].slotIdx];
  }
  // Option B: 1-Tribute Monster (5-6★) if AI has >=1 monster and it beats weakest on board
  if (!aiSummonPick) {
    const mid1 = aiMonsInHand.filter(x => x.trib === 1).sort((a, b) => b.atk - a.atk)[0];
    if (mid1 && aiBoardList.length >= 1 && mid1.atk > aiBoardList[0].val + 150) {
      aiSummonPick = mid1;
      aiTributeSlots = [aiBoardList[0].slotIdx];
    }
  }
  // Option C: 0-Tribute Monster (1-4★) if there is an empty slot
  if (!aiSummonPick && duel.oppMon.some(s => s === null)) {
    const low0 = aiMonsInHand.filter(x => x.trib === 0).sort((a, b) => Math.max(b.atk, b.def) - Math.max(a.atk, a.def))[0];
    if (low0) {
      aiSummonPick = low0;
      aiTributeSlots = [];
    }
  }

  if (aiSummonPick && duel) {
    const sacNames = [];
    aiTributeSlots.forEach(sIdx => {
      if (duel.oppMon[sIdx]) {
        sacNames.push(duel.oppMon[sIdx].card.name);
        duel.oppGY.push(duel.oppMon[sIdx].card);
        duel.oppMon[sIdx] = null;
      }
    });
    const slot = duel.oppMon.findIndex(s => s === null);
    if (slot !== -1) {
      const plrVisibleMons = duel.plrMon.filter(Boolean);
      const maxPlrAtk = Math.max(0, ...plrVisibleMons.map(m => m.facedown ? 1200 : getDynamicAtk(m, 'plr')));
      const canBeatAnyPlr = plrVisibleMons.length === 0 || plrVisibleMons.some(m => {
        const v = m.facedown ? 1200 : (m.pos === 'ATK' ? getDynamicAtk(m, 'plr') : getDynamicDef(m, 'plr'));
        return aiSummonPick.atk > v;
      });
      // IA não se suicida em ATK contra monstro mais forte do jogador: baixa em DEF virado para baixo!
      const pos = (maxPlrAtk > aiSummonPick.atk && !canBeatAnyPlr)
        || (maxPlrAtk > aiSummonPick.atk && aiSummonPick.def >= aiSummonPick.atk)
        ? 'DEF'
        : 'ATK';
      const isAiSetDef = pos === 'DEF';
      duel.oppNormalSummonUsed = true;
      duel.oppMon[slot] = { card: aiSummonPick.c, pos, facedown: isAiSetDef, attacked: false, changedPos: true, atkMod: 0, defMod: 0, equipCount: 0 };
      duel.oppHand.splice(aiSummonPick.idx, 1);
      const sacTxt = sacNames.length ? ` (sacrificou ${sacNames.join(' + ')})` : '';
      setDuelLog(isAiSetDef
        ? `Rival baixou um monstro virado para baixo em Defesa${sacTxt}!`
        : `Rival invocou ${aiSummonPick.c.name} em ATK${sacTxt}!`);
      renderDuelBoard();
      if (!isAiSetDef) duelFxSummon('opp', slot, aiSummonPick.c);
      if (typeof DuelVFX !== 'undefined') DuelVFX.sfx.summon();
      await wait(850);
      if (!duel) return;

      if (checkReactiveTraps('ON_SUMMON', 'opp', slot)) {
        aiLogs.push(document.getElementById('duel-log-line').textContent);
        renderDuelBoard();
        await wait(1150);
        if (!duel) return;
      } else {
        // Pergunta ao jogador se deseja ativar Buraco Armadilha (Trap Hole) neste monstro!
        const trapHoleTriggered = await maybePromptPlayerTrapHole(slot);
        if (!duel) return;
        if (trapHoleTriggered) {
          aiLogs.push(document.getElementById('duel-log-line').textContent);
          renderDuelBoard();
          await wait(520);
          if (!duel) return;
        } else if (!isAiSetDef) {
          const oppCid = Number(aiSummonPick.c.id);
          if (oppCid === 71625222 || oppCid === 67959180) {
            const cRes = await playDuelCoinFlip({
              title: `🪙 RIVAL: ${String(aiSummonPick.c.name || 'MOEDA').toUpperCase()}`,
              sub: 'O rival jogou a Moeda do Milênio...',
              allowChoice: false
            });
            if (!duel) return;
            applyOnSummonEffect(slot, 'opp', Boolean(cRes && cRes.won));
          } else {
            applyOnSummonEffect(slot, 'opp');
          }
        }
      }
      if (checkDuelEnd()) {
        if (duel) duel.busy = false;
        return;
      }
    }
  }

  if (!duel || checkDuelEnd()) {
    if (duel) duel.busy = false;
    return;
  }

  // 3. Post-Summon Equip & Field Spells (equipa e fortalece os monstros que acabou de invocar!)
  if (await runAiSpells('post')) {
    if (duel) duel.busy = false;
    return;
  }
  if (!duel) return;

  // 4. AI Sets at most 1 Trap Card (respeita limite de 1 Magia/Armadilha por turno!)
  let setAnyTrap = false;
  if (!duel.oppSpellTrapUsed) {
    for (let i = duel.oppHand.length - 1; i >= 0; i--) {
      const c = duel.oppHand[i];
      if (c.type.includes('Trap')) {
        const stSlot = duel.oppST.findIndex(s => s === null);
        if (stSlot !== -1) {
          duel.oppST[stSlot] = { card: c, setTurn: duel.turn };
          duel.oppHand.splice(i, 1);
          duel.oppSpellTrapUsed = true;
          setAnyTrap = true;
          break;
        }
      }
    }
  }
  if (setAnyTrap) {
    setDuelLog('Rival baixou uma carta virada para baixo.');
    renderDuelBoard();
    await wait(340);
    if (!duel) return;
  }

  // 5. AI Battle Phase & Reactive Traps (respeita Espadas da Luz Reveladora e Turno 1 sem ataque!)
  const isFirstTurnOppNoAtk = duel.turn === 1 && duel.firstPlayer === 'opp';
  const oppLocked = isFirstTurnOppNoAtk || duel.battleLockedThisTurn || (duel.oppAttackLockTurns || 0) > 0;
  if (!isFirstTurnOppNoAtk && (duel.oppAttackLockTurns || 0) > 0) {
    duel.oppAttackLockTurns--;
    setDuelLog(`🛡️ Ataques rivais bloqueados! (${duel.oppAttackLockTurns} turno(s) restante(s))`);
    renderDuelBoard();
    await wait(450);
  }
  const hasAiAttackers = !oppLocked && duel.oppMon.some(m => m && m.pos === 'ATK');
  if (hasAiAttackers) {
    duel.phase = 'BP';
    renderDuelBoard();
    await wait(320);
    if (!duel) return;
  }

  for (let aiIdx = 0; aiIdx < 3 && !oppLocked; aiIdx++) {
    if (!duel) return;
    const aiMon = duel.oppMon[aiIdx];
    if (!aiMon || aiMon.pos !== 'ATK' || (aiMon.bindTurns || 0) > 0) continue;

    const targets = duel.plrMon.map((m, i) => m ? { m, i } : null).filter(Boolean);
    const aiCanDirect = !targets.length || (typeof canMonsterDirectAttack === 'function' && canMonsterDirectAttack(aiMon, 'opp'));
    if (aiCanDirect) {
      if (typeof checkBeforeMonsterAttack === 'function') {
        const pre = checkBeforeMonsterAttack(aiMon, 'opp', null);
        if (pre.blocked) continue;
        if (checkDuelEnd()) { if (duel) duel.busy = false; return; }
      }
      if (checkReactiveTraps('ON_ATTACK', 'opp', aiIdx)) {
        aiLogs.push(document.getElementById('duel-log-line').textContent);
        renderDuelBoard();
        await wait(1150);
        break;
      }
      const dmg = getDynamicAtk(aiMon, 'opp');
      if (typeof DuelVFX !== 'undefined') {
        await DuelVFX.playClash({
          attacker: aiMon.card,
          atkVal: dmg,
          defender: null,
          defVal: 0,
          defPos: 'ATK',
          attackerSide: 'opp'
        });
      }
      if (!duel) return;
      let dealt = 0;
      if (!tryTriggerPlayerKuriboh(dmg)) {
        duel.plrLP -= dmg;
        dealt = dmg;
        aiLogs.push(`${aiMon.card.name} atacou direto (-${dmg} LP)`);
        setDuelLog(`${aiMon.card.name} atacou direto (-${dmg} LP)!`);
      } else {
        aiLogs.push(`Kuriboh bloqueou ${dmg} LP!`);
      }
      if (typeof resolvePostBattleMonsterEffects === 'function') {
        resolvePostBattleMonsterEffects({
          atkSlot: aiMon, atkIdx: aiIdx, atkSide: 'opp',
          defSlot: null, defIdx: null, defSide: 'plr',
          atkDestroyed: false, defDestroyed: false, battleDmgToDef: dealt
        });
      }
      renderDuelBoard();
      if (checkDuelEnd()) {
        if (duel) duel.busy = false;
        return;
      }
      await wait(320);
    } else {
      const beatable = targets
        .map(t => {
          const effAtk = getDynamicAtk(aiMon, 'opp');
          const defVal = t.m.pos === 'ATK' ? getDynamicAtk(t.m, 'plr') : getDynamicDef(t.m, 'plr');
          // IA não "trapaça" olhando a DEF de monstros virados para baixo do jogador (estima 1200)
          const aiPerceivedVal = t.m.facedown ? 1200 : defVal;
          return { ...t, effAtk, defVal, aiPerceivedVal };
        })
        .filter(t => t.effAtk > t.aiPerceivedVal)
        .sort((a, b) => b.aiPerceivedVal - a.aiPerceivedVal);

      if (beatable.length) {
        const chosen = beatable[0];
        if (typeof checkBeforeMonsterAttack === 'function') {
          const pre = checkBeforeMonsterAttack(aiMon, 'opp', chosen.i);
          if (pre.blocked) continue;
          if (checkDuelEnd()) { if (duel) duel.busy = false; return; }
        }
        if (checkReactiveTraps('ON_ATTACK', 'opp', aiIdx)) {
          aiLogs.push(document.getElementById('duel-log-line').textContent);
          renderDuelBoard();
          await wait(1150);
          break;
        }
        const plrWasFacedown = Boolean(chosen.m.facedown);
        if (plrWasFacedown) {
          chosen.m.facedown = false;
          setDuelLog(`🔄 ${chosen.m.card.name} foi revelado (DEF ${chosen.defVal})!`);
          renderDuelBoard();
        }
        let aiAtkVal = chosen.effAtk;
        if (typeof checkDefenderZeroAttacker === 'function' && checkDefenderZeroAttacker(chosen.m, aiMon)) {
          aiAtkVal = 0;
        }
        if (typeof DuelVFX !== 'undefined') {
          await DuelVFX.playClash({
            attacker: aiMon.card,
            atkVal: aiAtkVal,
            defender: chosen.m.card,
            defVal: chosen.defVal,
            defPos: chosen.m.pos,
            attackerSide: 'opp'
          });
        }
        if (!duel) return;
        let atkDead = false;
        let defDead = false;
        let dealt = 0;
        if (aiAtkVal > chosen.defVal) {
          duel.plrGY.push(chosen.m.card);
          duel.plrMon[chosen.i] = null;
          defDead = true;
          if (chosen.m.pos === 'ATK') {
            const dmg = aiAtkVal - chosen.defVal;
            if (!tryTriggerPlayerKuriboh(dmg)) {
              duel.plrLP -= dmg;
              dealt = dmg;
              aiLogs.push(`${aiMon.card.name} destruiu ${chosen.m.card.name} (-${dmg} LP)`);
              setDuelLog(`${aiMon.card.name} destruiu ${chosen.m.card.name} (-${dmg} LP)!`);
            } else {
              aiLogs.push(`${aiMon.card.name} destruiu ${chosen.m.card.name} (Kuriboh!)`);
            }
          } else {
            if (typeof monsterHasPiercing === 'function' && monsterHasPiercing(aiMon, 'opp')) {
              const pierce = aiAtkVal - chosen.defVal;
              if (!tryTriggerPlayerKuriboh(pierce)) {
                duel.plrLP -= pierce;
                dealt = pierce;
                aiLogs.push(`Perfurante! ${aiMon.card.name} destruiu ${chosen.m.card.name} (-${pierce} LP)`);
                setDuelLog(`Perfurante! ${aiMon.card.name} atravessou DEF (-${pierce} LP)!`);
              }
            } else {
              aiLogs.push(`${aiMon.card.name} destruiu ${chosen.m.card.name} (DEF)`);
              setDuelLog(`${aiMon.card.name} destruiu ${chosen.m.card.name} em Defesa!`);
            }
            applyFlipOrDefDestroyEffect(chosen.m, 'plr');
          }
        } else if (aiAtkVal < chosen.defVal) {
          const recoil = chosen.defVal - aiAtkVal;
          duel.oppLP -= recoil;
          if (chosen.m.pos === 'ATK') {
            duel.oppGY.push(aiMon.card);
            duel.oppMon[aiIdx] = null;
            atkDead = true;
          } else if (plrWasFacedown) {
            applyFlipOrDefDestroyEffect(chosen.m, 'plr');
          }
          setDuelLog(`Contra-ataque! Rival perdeu ${recoil} LP!`);
        } else if (plrWasFacedown && chosen.m.pos === 'DEF') {
          applyFlipOrDefDestroyEffect(chosen.m, 'plr');
        }
        if (atkDead) triggerBlackPendantBurn(aiMon, 'opp');
        if (defDead) triggerBlackPendantBurn(chosen.m, 'plr');
        if (typeof resolvePostBattleMonsterEffects === 'function') {
          resolvePostBattleMonsterEffects({
            atkSlot: aiMon, atkIdx: aiIdx, atkSide: 'opp',
            defSlot: chosen.m, defIdx: chosen.i, defSide: 'plr',
            atkDestroyed: atkDead, defDestroyed: defDead, battleDmgToDef: dealt
          });
        }
        renderDuelBoard();
        if (checkDuelEnd()) {
          if (duel) duel.busy = false;
          return;
        }
        await wait(320);
      }
    }
  }

  if (!duel || checkDuelEnd()) {
    if (duel) duel.busy = false;
    return;
  }

  // AI End Phase: cleanup temp buffs & discard excess cards down to 6 (unless Infinite Cards is active)
  resolveEndOfTurnCleanup('opp');
  if (!duel.infiniteHand) {
    while (duel.oppHand.length > MAX_END_HAND_SIZE) {
      duel.oppGY.push(duel.oppHand.pop());
    }
  }
  if ((duel.plrAttackLockTurns || 0) > 0) duel.plrAttackLockTurns--;

  duel.turn++;
  duel.isPlayerTurn = true;
  duel.phase = 'M1';
  duel.busy = false;
  duel.normalSummonUsed = false;
  duel.oppNormalSummonUsed = false;
  duel.attackedThisTurn = false;
  duel.battleLockedThisTurn = false;
  duel.spellTrapUsed = false;
  duel.oppSpellTrapUsed = false;
  duel.attackerSlotIdx = null;
  duel.pendingTribute = null;
  duel.pendingEquip = null;
  duel.plrMon.forEach(m => { if (m) { m.attacked = false; m.changedPos = false; m.extraAttackUsed = false; } });
  if (typeof applyStandbyMonsterEffects === 'function') applyStandbyMonsterEffects('plr');

  // Official Draw Phase: Player draws 1 card (respects skip draw)
  if (duel.plrSkipDraw) {
    duel.plrSkipDraw = false;
    setDuelLog(`Turno ${duel.turn}: Fase de Compra pulada por efeito!`);
  } else {
    if (duel.plrDeck.length === 0) {
      duel.plrLP = 0;
      duel.endReason = 'DECK OUT! Seu baralho ficou sem cartas!';
      checkDuelEnd();
      return;
    }
    duel.plrHand.push(duel.plrDeck.shift());
    if (checkExodiaWin()) return;
    if (aiLogs.length) {
      setDuelLog(`${aiLogs[aiLogs.length - 1]} • Turno ${duel.turn} (+1 carta)`);
    } else {
      setDuelLog(`Turno ${duel.turn}: +1 carta comprada! (1 Invocação-Normal disponível)`);
    }
  }
  renderDuelBoard();
  startDuelTurnTimer();
  duelFxTurnBanner(true, duel.turn);
}

function checkDuelEnd() {
  if (!duel) return true;
  if (duel.mode === 'pvp') {
    if (duel.oppLP <= 0 || duel.plrLP <= 0) {
      if (pvp.role === 'host') broadcastPvpState();
      finishPvpDuel(duel.oppLP <= 0, duel.endReason);
      return true;
    }
    return false;
  }
  if (duel.oppLP <= 0) {
    stopDuelTurnTimer();
    closeDuelPickerModal();
    const isTutorialDuel = duel.mode === 'tutorial';
    if (!isTutorialDuel) {
      state.stats.duelsWon++;
      if (typeof recordDuelModeStat === 'function') {
        const mk = (duel.mode === 'challenges' || duel.mode === 'challenge' || duel.mode === 'cafe_boss')
          ? 'training'
          : (duel.mode === 'ranked' || duel.mode === 'pvp' ? 'pvp' : 'tournament');
        recordDuelModeStat(mk, true);
      }
      if (typeof addDuelistXp === 'function') addDuelistXp(25);
      if (typeof recordMissionProgress === 'function') recordMissionProgress('duelsWon', 1);
    }
    let reward = isTutorialDuel ? 0 : 200;
    let dropCard = null;
    let extraLine = duel.endReason ? `${duel.endReason}\n` : '';

    if (isTutorialDuel) {
      if (!state.tutorialDuelCleared) {
        state.tutorialDuelCleared = true;
        reward = 150;
        if (typeof addDuelistXp === 'function') addDuelistXp(25);
        extraLine += '🎓 Duelo Tutorial concluído! Bônus único de boas-vindas!\n';
      } else {
        reward = 0;
        extraLine += '🎓 Treino do Tutorial concluído! (Sem recompensa repetida)\n';
      }
    } else if (duel.mode === 'campaign' && duel.boss) {
      if (!state.campaignFirstClear) state.campaignFirstClear = {};
      const isFirstClear = !state.campaignFirstClear[duel.boss.id];
      if (isFirstClear && typeof MILLENNIUM_RELICS !== 'undefined') {
        const earnedRelic = MILLENNIUM_RELICS.find(r => r.bossId === duel.boss.id);
        if (earnedRelic) extraLine += `✨ RELÍQUIA DO MILÊNIO: ${earnedRelic.name.toUpperCase()}!\n`;
      }
      const diffCfg = (typeof activeTournamentDifficulty === 'string' && typeof TOURNAMENT_DIFFICULTIES !== 'undefined' && TOURNAMENT_DIFFICULTIES[activeTournamentDifficulty])
        ? TOURNAMENT_DIFFICULTIES[activeTournamentDifficulty]
        : { rewardMult: 1 };
      const mult = diffCfg.rewardMult || 1;
      if (isFirstClear) {
        reward = Math.round(duel.boss.reward * mult);
        state.campaignFirstClear[duel.boss.id] = true;
        extraLine += '★ Vitória no Torneio Mundial!\n';
      } else {
        reward = Math.round(duel.boss.reward * mult);
        extraLine += '★ Vitória no Torneio da Season!\n';
      }
      const baseTourDust = Math.round((duel.boss.dustReward || 60) * mult);
      const tourDust = typeof applyDustLevelBonus === 'function' ? applyDustLevelBonus(baseTourDust) : baseTourDust;
      state.fusionDust = (Number(state.fusionDust) || 0) + tourDust;
      extraLine += `✨ +${tourDust} Fragmentos do Milênio!\n`;

      // Boss Card Drop: 100% on Tournament wins
      if (duel.boss.aceIds && duel.boss.aceIds.length) {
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
        if (!state.tournamentSeasonCleared) state.tournamentSeasonCleared = {};
        if (typeof getCurrentSeasonKey === 'function') {
          state.tournamentSeasonCleared[getCurrentSeasonKey()] = true;
        }
        // Grande Prêmio de Campeão da Season: +1 Booster de CADA coleção + 500 Frag. + 250 XP
        const allSets = (typeof PACK_SETS !== 'undefined' && Array.isArray(PACK_SETS))
          ? PACK_SETS.map(s => s.id)
          : ['FM1', 'FM2', 'FM3', 'FM4', 'FM5', 'FM6'];
        if (typeof addFreePacksForSet === 'function') {
          allSets.forEach(sid => addFreePacksForSet(sid, 1));
        } else {
          state.freePacksLeft = (state.freePacksLeft || 0) + allSets.length;
        }
        const champDust = typeof applyDustLevelBonus === 'function' ? applyDustLevelBonus(500) : 500;
        state.fusionDust = (Number(state.fusionDust) || 0) + champDust;
        if (typeof addDuelistXp === 'function') addDuelistXp(250);
        extraLine += `🏆 CAMPEÃO DA SEASON! +1 BOOSTER DE CADA COLEÇÃO · ✨ +${champDust} Frag. · +250 XP!\n☕ Os 11 duelistas agora estão liberados no Café!\n`;
      }
      if (duel.boss.id === state.campaignUnlocked && state.campaignUnlocked < CAMPAIGN_BOSSES.length - 1) {
        state.campaignUnlocked++;
      }
    } else if (duel.mode === 'cafe_boss' && duel.boss) {
      reward = Math.min(360, Math.round(duel.boss.reward * 0.45) + 100);
      extraLine += `☕ Revanche no Café contra ${duel.boss.name} vencida!\n`;
    } else if (duel.mode === 'challenge' && duel.challenge) {
      if (!state.challengeFirstClear) state.challengeFirstClear = {};
      const ch = duel.challenge;
      const isFirst = !state.challengeFirstClear[ch.id];
      if (isFirst) {
        reward = ch.rewardGold || 400;
        state.challengeFirstClear[ch.id] = true;
        if (ch.rewardPacks > 0) {
          if (typeof addFreePacksForSet === 'function') addFreePacksForSet(activeTempleSet, ch.rewardPacks);
          else state.freePacksLeft = (state.freePacksLeft || 0) + ch.rewardPacks;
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
      const baseRankedDust = 40 + (Number(state.rankedTierIdx) || 0) * 15;
      const rankedDust = typeof applyDustLevelBonus === 'function' ? applyDustLevelBonus(baseRankedDust) : baseRankedDust;
      state.fusionDust = (Number(state.fusionDust) || 0) + rankedDust;
      extraLine += `✨ +${rankedDust} Fragmentos do Milênio!\n`;
      state.rankedWinStreak++;
      state.rankedLossStreak = 0;
      if (state.rankedWinStreak >= 5) {
        state.rankedWinStreak = 0;
        if (state.rankedTierIdx < RANKED_TIERS.length - 1) {
          state.rankedTierIdx++;
          extraLine += `⬆ PROMOVIDO para ${RANKED_TIERS[state.rankedTierIdx]}!\n`;
          const reqIdx = typeof TOURNAMENT_REQUIRED_RANK_IDX !== 'undefined' ? TOURNAMENT_REQUIRED_RANK_IDX : 5;
          if (state.rankedTierIdx >= reqIdx && !state.championInvited) {
            state.championInvited = true;
            setTimeout(() => {
              if (typeof showChampionTournamentInviteModal === 'function') {
                showChampionTournamentInviteModal();
              }
            }, 900);
          }
        }
      }
    }

    if (typeof finishDuelTelemetry === 'function') {
      finishDuelTelemetry('win', { endReason: duel.endReason || '' });
    }
    if (typeof applyGoldLevelBonus === 'function') {
      reward = applyGoldLevelBonus(reward);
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
    if (typeof finishDuelTelemetry === 'function') {
      const resType = String(duel.endReason || '').includes('desistiu') ? 'surrender' : 'loss';
      finishDuelTelemetry(resType, { endReason: duel.endReason || '' });
    }
    stopDuelTurnTimer();
    closeDuelPickerModal();
    state.stats.duelsLost++;
    if (typeof recordDuelModeStat === 'function') {
      const mk = duel.mode === 'challenges' ? 'training' : (duel.mode === 'ranked' || duel.mode === 'pvp' ? 'pvp' : 'tournament');
      recordDuelModeStat(mk, false);
    }
    if (typeof addDuelistXp === 'function') addDuelistXp(10);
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

// Pocket-style responsive sizer (Hero Monster rows + sleek 0.78x S/T backrows)
let _duelStageObserver = null;
function sizeDuelBoardZones() {
  const stage = document.getElementById('duel-board-stage');
  if (!stage) return;
  if (!_duelStageObserver && typeof ResizeObserver !== 'undefined') {
    _duelStageObserver = new ResizeObserver(() => sizeDuelBoardZones());
    _duelStageObserver.observe(stage);
  }
  const rect = stage.getBoundingClientRect();
  if (!rect.width || !rect.height) return;
  // Square 1:1 Cross-Shaped (+) Monster Zones + sleek double-lined S/T Zones + Center Medallion Band
  const stRatio = 0.78;
  const stHeightRatio = 0.84;
  const overheadH = 46 + 26 + 20; // center medallion band (46) + half-box paddings/borders (26) + row gaps (20)
  const maxMonH = (rect.height - overheadH) / (2 + 2 * stHeightRatio);
  const maxMonW = (rect.width - 20) / 3;
  const monSize = Math.max(58, Math.floor(Math.min(maxMonW, maxMonH)));
  const monW = monSize;
  const monH = monSize;
  const stH = Math.floor(monH * stHeightRatio);
  const stW = Math.floor(stH * stRatio);

  stage.style.setProperty('--mon-w', monW + 'px');
  stage.style.setProperty('--mon-h', monH + 'px');
  stage.style.setProperty('--st-w', stW + 'px');
  stage.style.setProperty('--st-h', stH + 'px');
}
window.addEventListener('resize', sizeDuelBoardZones);

// ==================== 30-SECOND TURN TIMER (AUTO-PASS ON TIMEOUT) ====================
const DUEL_TURN_LIMIT_SEC = 30;
let _duelTurnSeconds = DUEL_TURN_LIMIT_SEC;
let _duelTurnInterval = null;

function updateDuelTurnTimerUI() {
  const el = document.getElementById('duel-turn-timer');
  if (!el) return;
  if (!duel) {
    el.textContent = `${DUEL_TURN_LIMIT_SEC}s`;
    el.classList.remove('urgent', 'opp-wait');
    return;
  }
  if (!duel.isPlayerTurn) {
    el.textContent = duel.mode === 'pvp' ? 'RIVAL' : 'IA';
    el.classList.remove('urgent');
    el.classList.add('opp-wait');
    return;
  }
  el.classList.remove('opp-wait');
  el.textContent = `${Math.max(0, _duelTurnSeconds)}s`;
  el.classList.toggle('urgent', _duelTurnSeconds <= 10);
}

function stopDuelTurnTimer() {
  if (_duelTurnInterval) {
    clearInterval(_duelTurnInterval);
    _duelTurnInterval = null;
  }
}

function startDuelTurnTimer() {
  stopDuelTurnTimer();
  _duelTurnSeconds = DUEL_TURN_LIMIT_SEC;
  updateDuelTurnTimerUI();
  if (typeof maybeStartYugiTutorial === 'function') {
    maybeStartYugiTutorial('duel', 520);
  }
  _duelTurnInterval = setInterval(() => {
    if (!duel) {
      stopDuelTurnTimer();
      return;
    }
    if (!duel.isPlayerTurn) {
      updateDuelTurnTimerUI();
      return;
    }
    // Pause timer during battle/spell animations, interactive picker modal, or Yugi tutorial
    if (duel.busy || duel.pickerOpen || (typeof isYugiTutorialOpen === 'function' && isYugiTutorialOpen())) return;

    _duelTurnSeconds--;
    updateDuelTurnTimerUI();

    if (_duelTurnSeconds <= 0) {
      stopDuelTurnTimer();
      duel.selectedHandIdx = null;
      duel.attackerSlotIdx = null;
      duel.pendingTribute = null;
      duel.pendingEquip = null;
      // Enforce official 6-card End Phase hand limit on timeout
      while (duel.plrHand.length > MAX_END_HAND_SIZE) {
        duel.plrGY.push(duel.plrHand.pop());
      }
      setDuelLog('⏱️ Tempo esgotado! Turno passado automaticamente.');
      if (duel.mode === 'pvp') {
        if (pvp.role === 'host') hostEndTurn('plr');
        else sendPvpMsg({ kind: 'ACTION', action: { type: 'END_TURN' } });
      } else {
        runTacticalAITurn();
      }
    }
  }, 1000);
}

// ==================== INTERACTIVE DUEL PICKER (GY REVIVE & TRAP HOLE) ====================
function closeDuelPickerModal() {
  const overlay = document.getElementById('duel-picker-overlay');
  const grid = document.getElementById('duel-picker-grid');
  const actions = document.getElementById('duel-picker-actions');
  if (overlay) overlay.classList.remove('open');
  if (grid) grid.innerHTML = '';
  if (actions) {
    actions.innerHTML = '<button type="button" id="btn-duel-picker-cancel" class="fm-btn-crimson" style="padding:7px 14px; font-size:10px;">CANCELAR</button>';
  }
  if (duel) duel.pickerOpen = false;
}

function tryStartGraveyardReviveSelection(card, source, sourceIdx) {
  if (!duel || !card) return false;
  const isReborn = card.id === 83764718 || hasCardName(card, 'Monster Reborn');
  const isPremature = card.id === 70828912 || hasCardName(card, 'Premature Burial');
  const isCall = card.id === 97077563 || hasCardName(card, 'Call of the Haunted');
  if (!isReborn && !isPremature && !isCall) return false;

  const emptySlot = duel.plrMon.findIndex(m => m === null);
  if (emptySlot === -1) {
    setDuelLog('Sua Zona de Monstros está cheia! Libere um espaço antes de reviver.');
    return true;
  }
  if (isPremature && duel.plrLP <= 800) {
    setDuelLog('LP insuficiente para pagar 800 LP de Enterro Prematuro!');
    return true;
  }

  const candidates = [];
  duel.plrGY.forEach((c, gyIdx) => {
    if (c && c.type && c.type.includes('Monster')) {
      candidates.push({ gySide: 'plr', gyIdx, card: c });
    }
  });
  if (isReborn) {
    duel.oppGY.forEach((c, gyIdx) => {
      if (c && c.type && c.type.includes('Monster')) {
        candidates.push({ gySide: 'opp', gyIdx, card: c });
      }
    });
  }

  if (!candidates.length) {
    setDuelLog(`Não há monstros no Cemitério para ${card.name}!`);
    return true;
  }

  const overlay = document.getElementById('duel-picker-overlay');
  const titleEl = document.getElementById('duel-picker-title');
  const subEl = document.getElementById('duel-picker-sub');
  const gridEl = document.getElementById('duel-picker-grid');
  const actionsEl = document.getElementById('duel-picker-actions');
  if (!overlay || !gridEl) return false;

  duel.pickerOpen = true;
  if (titleEl) {
    titleEl.textContent = isReborn
      ? '✨ REVIVER MONSTRO'
      : isPremature
        ? '⚰️ ENTERRO PREMATURO (-800 LP)'
        : '👻 CHAMADO DOS ASSOMBRADOS';
  }
  if (subEl) {
    subEl.textContent = isReborn
      ? 'Escolha qual monstro invocar (seu Cemitério ou do rival):'
      : 'Escolha qual monstro invocar do seu Cemitério:';
  }

  // Sort strongest ATK first for easy scanning, keeping original GY indices
  candidates.sort((a, b) => (b.card.atk || 0) - (a.card.atk || 0));

  gridEl.innerHTML = candidates.map((item, idx) => `
    <button type="button" class="duel-picker-item" data-pick-idx="${idx}">
      <span class="duel-picker-tag ${item.gySide === 'opp' ? 'opp' : ''}">${item.gySide === 'opp' ? 'GY RIVAL' : 'SEU GY'}</span>
      <img src="${getCardArtUrl(item.card.id)}" alt="${escapeHtml(item.card.name)}" />
      <div class="duel-picker-name">${escapeHtml(item.card.name)}</div>
      <div class="duel-picker-stats tabular">⚔️${item.card.atk || 0} / 🛡️${item.card.def || 0}</div>
    </button>
  `).join('');

  if (actionsEl) {
    actionsEl.innerHTML = '<button type="button" id="btn-duel-picker-cancel" class="fm-btn-crimson" style="padding:7px 14px; font-size:10px;">CANCELAR</button>';
    const cancelBtn = document.getElementById('btn-duel-picker-cancel');
    if (cancelBtn) {
      cancelBtn.onclick = () => {
        closeDuelPickerModal();
        setDuelLog(`Seleção de ${card.name} cancelada.`);
      };
    }
  }

  gridEl.querySelectorAll('.duel-picker-item').forEach(btn => {
    btn.onclick = () => {
      if (!duel) {
        closeDuelPickerModal();
        return;
      }
      const picked = candidates[Number(btn.dataset.pickIdx)];
      closeDuelPickerModal();
      if (!picked) return;

      const slot = duel.plrMon.findIndex(m => m === null);
      if (slot === -1) {
        setDuelLog('Sua Zona de Monstros está cheia!');
        return;
      }

      // Consume the Spell/Trap card
      if (source === 'hand') {
        duel.plrHand.splice(sourceIdx, 1);
        duel.selectedHandIdx = null;
      } else if (source === 'st') {
        duel.plrST[sourceIdx] = null;
      }
      duel.plrGY.push(card);

      // Check opponent's Spell negation (Magic Jammer)
      if (!isCall && checkReactiveTraps('ON_SPELL', 'plr', 0, card)) {
        checkDuelEnd();
        renderDuelBoard();
        return;
      }

      if (isPremature) {
        duel.plrLP = Math.max(0, duel.plrLP - 800);
      }

      // Remove chosen monster from its Graveyard
      const srcGY = picked.gySide === 'opp' ? duel.oppGY : duel.plrGY;
      const realIdx = srcGY.indexOf(picked.card);
      if (realIdx !== -1) srcGY.splice(realIdx, 1);

      duel.plrMon[slot] = {
        card: picked.card,
        pos: 'ATK',
        attacked: duel.turn === 1,
        changedPos: false,
        atkMod: 0,
        defMod: 0,
        tempAtkMod: 0,
        tempDefMod: 0,
        equipCount: 0,
        facedown: false
      };

      duelFxSpellOrTrap(card, isCall);
      duelFxSummon('plr', slot, picked.card);
      if (typeof DuelVFX !== 'undefined') DuelVFX.sfx.summon();
      const originLabel = picked.gySide === 'opp' ? 'do Cemitério rival' : 'do seu Cemitério';
      setDuelLog(`✨ ${card.name} reviveu ${picked.card.name} ${originLabel}!`);

      if (duel.mode === 'pvp' && pvp.role === 'host') {
        broadcastPvpState({ type: 'SPELL', card, isTrap: isCall });
      }
      if (checkExodiaWin()) return;
      checkDuelEnd();
      renderDuelBoard();
    };
  });

  overlay.classList.add('open');
  return true;
}

function maybePromptPlayerTrapHole(oppSlotIdx) {
  // Armadilhas condicionais (Urso, Fita Adesiva) agora ativam automaticamente em checkExtendedReactiveTraps
  // apenas para monstros invocados virados para cima (sem pop-up toda hora e sem revelar cartas viradas!).
  // Buraco Armadilha Ácido (41356845) é ativado manualmente pelo jogador clicando na carta na zona M/A.
  return Promise.resolve(false);
}

// ==================== MOEDA DO MILÊNIO 3D (CARA OU COROA) ====================
function playDuelCoinFlip({ title = '🪙 CARA OU COROA?', sub = 'Escolha o lado da Moeda:', allowChoice = true, coinSet = 'card' } = {}) {
  return new Promise((resolve) => {
    const overlay = document.getElementById('duel-picker-overlay');
    const titleEl = document.getElementById('duel-picker-title');
    const subEl = document.getElementById('duel-picker-sub');
    const gridEl = document.getElementById('duel-picker-grid');
    const actionsEl = document.getElementById('duel-picker-actions');
    if (!overlay || !gridEl || !actionsEl) {
      const landed = Math.random() < 0.5 ? 'HEADS' : 'TAILS';
      return resolve({ landed, choice: 'HEADS', won: landed === 'HEADS' });
    }

    const headsImg = coinSet === 'duel' ? 'assets/icons/coin_duel_heads.png?v=1' : 'assets/icons/coin_heads.png?v=1';
    const tailsImg = coinSet === 'duel' ? 'assets/icons/coin_duel_tails.png?v=1' : 'assets/icons/coin_tails.png?v=2';
    const headsLbl = coinSet === 'duel' ? 'CARA (YUGI)' : 'CARA (OLHO)';
    const tailsLbl = coinSet === 'duel' ? 'COROA (DUEL)' : 'COROA (DRAGÃO)';

    if (duel) duel.pickerOpen = true;
    if (titleEl) titleEl.textContent = title;
    if (subEl) subEl.textContent = sub;

    gridEl.innerHTML = `
      <div class="duel-coin-stage">
        <div id="duel-coin-3d" class="duel-coin-3d">
          <div class="duel-coin-face front">
            <img src="${headsImg}" alt="Cara" draggable="false" />
          </div>
          <div class="duel-coin-face back">
            <img src="${tailsImg}" alt="Coroa" draggable="false" />
          </div>
        </div>
        <div id="duel-coin-result" class="duel-coin-result" style="color:#fde047;"></div>
      </div>
    `;

    let spun = false;
    const runSpin = (choice) => {
      if (spun) return;
      spun = true;
      actionsEl.innerHTML = '';
      const landed = Math.random() < 0.5 ? 'HEADS' : 'TAILS';
      const won = landed === choice;
      const coinEl = document.getElementById('duel-coin-3d');
      const resEl = document.getElementById('duel-coin-result');
      if (typeof DuelVFX !== 'undefined' && DuelVFX.sfx && typeof DuelVFX.sfx.coin === 'function') {
        DuelVFX.sfx.coin();
      }
      if (coinEl) {
        coinEl.classList.remove('spin-heads', 'spin-tails');
        void coinEl.offsetWidth;
        coinEl.classList.add(landed === 'HEADS' ? 'spin-heads' : 'spin-tails');
      }
      setTimeout(() => {
        const landedPt = landed === 'HEADS' ? headsLbl : tailsLbl;
        if (resEl) {
          resEl.style.color = won ? '#4ade80' : '#f87171';
          resEl.textContent = allowChoice
            ? `${landedPt} — ${won ? 'VOCÊ ACERTOU!' : 'VOCÊ ERROU!'}`
            : `${landedPt} — ${won ? 'ACERTOU!' : 'ERROU!'}`;
        }
        setTimeout(() => {
          closeDuelPickerModal();
          resolve({ landed, choice, won });
        }, 720);
      }, 1160);
    };

    if (allowChoice) {
      actionsEl.innerHTML = `
        <button type="button" id="btn-coin-heads" class="fm-btn-gold" style="padding:7px 14px; font-size:10.5px; display:inline-flex; align-items:center; gap:6px;"><img src="${headsImg}" alt="" style="width:20px; height:20px;" /> CARA</button>
        <button type="button" id="btn-coin-tails" class="fm-btn" style="padding:7px 14px; font-size:10.5px; border-color:#d4a338; color:#fef08a; display:inline-flex; align-items:center; gap:6px;"><img src="${tailsImg}" alt="" style="width:20px; height:20px;" /> COROA</button>
      `;
      const bH = document.getElementById('btn-coin-heads');
      const bT = document.getElementById('btn-coin-tails');
      if (bH) bH.onclick = () => runSpin('HEADS');
      if (bT) bT.onclick = () => runSpin('TAILS');
    } else {
      actionsEl.innerHTML = '';
      setTimeout(() => runSpin('HEADS'), 220);
    }

    overlay.classList.add('open');
  });
}

// Seletor visual de alvo para Círculo da Profecia (18807109), Feitiço Sombra (29267084) e Buraco Armadilha Ácido (41356845)
function tryStartTargetTrapSelection(card, stIdx) {
  if (!duel || !card) return false;
  const cid = Number(card.id);
  const isBindTrap = cid === 18807109 || cid === 29267084;
  const isAcidTrap = cid === 41356845;
  if (!isBindTrap && !isAcidTrap) return false;

  const targets = [];
  duel.oppMon.forEach((m, idx) => {
    if (!m || !m.card) return;
    if (isBindTrap && m.facedown) return;
    targets.push({
      slotIdx: idx,
      card: m.card,
      facedown: Boolean(m.facedown),
      tag: m.facedown ? 'VIRADA (SET)' : 'RIVAL',
      tagOpp: true
    });
  });
  if (!targets.length) {
    setDuelLog(isAcidTrap
      ? `${card.name}: nenhum monstro rival em campo!`
      : `${card.name}: nenhum monstro rival virado para cima para aprisionar!`);
    return true;
  }

  openDuelPickerList({
    title: isAcidTrap
      ? `🧪 ${card.name.toUpperCase()} — ESCOLHA O ALVO`
      : `⛓️ ${card.name.toUpperCase()} — ESCOLHA O ALVO`,
    sub: isAcidTrap
      ? 'Escolha um monstro rival: vira para cima e destrói se tiver DEF ≤ 2000!'
      : 'Escolha qual monstro rival perderá -700 ATK e ficará impedido de atacar por 2 turnos:',
    items: targets,
    onCancel: () => setDuelLog(`${card.name} cancelado.`),
    onPick: (picked) => {
      if (!duel || !duel.plrST[stIdx] || !duel.oppMon[picked.slotIdx]) return;
      duel.plrST[stIdx] = null;
      duel.plrGY.push(card);
      const targetMon = duel.oppMon[picked.slotIdx];
      duelFxSpellOrTrap(card, true);
      if (typeof DuelVFX !== 'undefined' && DuelVFX.sfx && typeof DuelVFX.sfx.trap === 'function') {
        DuelVFX.sfx.trap();
      }
      if (isAcidTrap) {
        targetMon.facedown = false;
        const defVal = getDynamicDef(targetMon, 'opp');
        if (defVal <= 2000) {
          duel.oppGY.push(targetMon.card);
          duel.oppMon[picked.slotIdx] = null;
          triggerBlackPendantBurn(targetMon, 'opp');
          setDuelLog(`🧪 ${card.name} revelou e destruiu ${targetMon.card.name} (DEF ${defVal} ≤ 2000)!`);
        } else {
          setDuelLog(`🧪 ${card.name} revelou ${targetMon.card.name} (DEF ${defVal} > 2000 — sobreviveu)!`);
        }
      } else {
        targetMon.atkMod = (targetMon.atkMod || 0) - 700;
        targetMon.bindTurns = 2;
        setDuelLog(`⛓️ ${card.name} aprisionou ${targetMon.card.name} (-700 ATK, bloqueado por 2 turnos)!`);
      }
      if (duel.mode === 'pvp' && pvp.role === 'host') {
        broadcastPvpState({ type: 'SPELL', card, isTrap: true });
      }
      checkDuelEnd();
      renderDuelBoard();
    }
  });
  return true;
}

// ==================== FUSÃO (POLIMERIZAÇÃO) & RITUAIS ESPECÍFICOS (DECK OU MÃO) ====================
const FUSION_SUBSTITUTE_IDS = new Set([
  53493204, // Deusa com o Terceiro Olho
  99426834, // Beastking of the Swamps
  50259460  // Versago the Destroyer
]);

const FUSION_RECIPES = {
  45231177: [34460851, 44287299], // Flame Swordsman
  31339260: [32274490, 55550921], // Zombie Warrior
  54541900: [56342351, 92731455], // Karbonala Warrior
  6840573:  [98818516, 15303296], // Barox
  41544074: [15025844, 22026707], // Kamionwizard
  58528964: [32274490, 40826495], // Flame Ghost
  19066538: [98049915, 2118022],  // Roaring Ocean Snake
  80516007: [1641882, 75376965],  // Rare Fish
  70681994: [53153481, 33064647], // Dragoness the Wicked Knight
  25655502: [93889755, 13215230], // Bickuribox
  51828629: [89272878, 10071456], // Giltia the D. Knight
  28593363: [81386177, 69572024], // Deepsea Shark
  72869010: [99510761, 28450915], // Soul Hunter
  56907389: [78010363, 17358176], // Musician King
  32751480: [13039848, 93221206], // Mystical Sand
  32355828: [29491031, 87564352], // Skelgon
  54622031: [29491031, 66672569], // Great Mammoth of Goldfine
  80727036: [71746462, 65623423, 17968114], // Man-Eating Black Shark
  15237615: [5901497, 64501875],  // Empress Judge
  32485271: [41392891, 29802344], // Rose Spectre of Dunn
  29929832: [93343894, 94022093], // Marine Beast
  56413937: [38942059, 16899564], // Warrior of Tradition
  40173854: [58314394],           // Amphibious Bugroth
  2504891:  [28725004, 42431843]  // Skull Knight
};

const RITUAL_RECIPES = {
  56483330: { targetId: 25833572, requiredAny: [25955164, 98434877, 62340868] }, // Ritual do Guardião do Portão
  55761792: { targetId: 5405694,  requiredAny: [] }, // Ritual do Lustro Negro -> Soldado do Lustro Negro
  76792184: { targetId: 30208479, requiredAny: [] }, // Ritual de Magia Negra -> Mago do Caos das Trevas
  81756897: { targetId: 69123138, requiredAny: [] }, // Ritual de Zera -> Zera o Mante
  81933259: { targetId: 31890399, requiredAny: [] }, // Ritual do Espelho Bestial -> Espelho do Demônio
  43417563: { targetId: 4849037,  requiredAny: [] }, // Início da Dança -> Execução de Espada
  80811661: { targetId: 30243636, requiredAny: [] }, // Receita de Hambúrguer -> Hambúrguer Faminto
  43694075: { targetId: 3627449,  requiredAny: [] }, // Oração de Novox -> Guardião da Caveira
  39399168: { targetId: 65393205, requiredAny: [] }, // Ressurreição de Chakra -> Chakra
  76806714: { targetId: 91782219, requiredAny: [] }, // Juramento da Tartaruga -> Tartaruga Caranguejo
  78577570: { targetId: 90844184, requiredAny: [] }, // Juramento da Espada Garma -> Espada Garma
  77454922: { targetId: 62337487, requiredAny: [] }, // Juramento da Baleia Fortaleza -> Baleia Fortaleza
  31066283: { targetId: 99721536, requiredAny: [] }, // Renascimento de Dokurorider -> Dokurorider
  2304453:  { targetId: 99000720, requiredAny: [] }  // Contrato da Máscara -> Máscara de Luz e Trevas
};

function getPlayerAvailableMaterials(excludeCardObj = null) {
  const mats = [];
  duel.plrMon.forEach((m, idx) => {
    if (m && m.card) {
      mats.push({ loc: 'field', idx, card: m.card, uid: `field_${idx}` });
    }
  });
  duel.plrHand.forEach((c, idx) => {
    if (c && c.type && c.type.includes('Monster') && c !== excludeCardObj) {
      mats.push({ loc: 'hand', idx, card: c, uid: `hand_${idx}` });
    }
  });
  return mats;
}

function openDuelPickerList({ title, sub, items, onPick, onCancel }) {
  const overlay = document.getElementById('duel-picker-overlay');
  const titleEl = document.getElementById('duel-picker-title');
  const subEl = document.getElementById('duel-picker-sub');
  const gridEl = document.getElementById('duel-picker-grid');
  const actionsEl = document.getElementById('duel-picker-actions');
  if (!overlay || !gridEl) return false;

  duel.pickerOpen = true;
  if (titleEl) titleEl.textContent = title;
  if (subEl) subEl.textContent = sub;

  gridEl.innerHTML = items.map((item, idx) => `
    <button type="button" class="duel-picker-item" data-pick-idx="${idx}">
      <span class="duel-picker-tag ${item.tagOpp ? 'opp' : ''}">${escapeHtml(item.tag || '')}</span>
      <img src="${item.facedown ? 'assets/card-back.jpg' : getCardArtUrl(item.card.id)}" alt="${item.facedown ? 'Carta virada para baixo' : escapeHtml(item.card.name)}" />
      <div class="duel-picker-name">${item.facedown ? 'Carta Virada (SET)' : escapeHtml(item.card.name)}</div>
      <div class="duel-picker-stats tabular">${item.facedown ? '⚔️??? / 🛡️???' : `⚔️${item.card.atk || 0} / 🛡️${item.card.def || 0}`}</div>
    </button>
  `).join('');

  if (actionsEl) {
    actionsEl.innerHTML = '<button type="button" id="btn-duel-picker-cancel" class="fm-btn-crimson" style="padding:7px 14px; font-size:10px;">CANCELAR</button>';
    const cancelBtn = document.getElementById('btn-duel-picker-cancel');
    if (cancelBtn) {
      cancelBtn.onclick = () => {
        closeDuelPickerModal();
        if (typeof onCancel === 'function') onCancel();
      };
    }
  }

  gridEl.querySelectorAll('.duel-picker-item').forEach(btn => {
    btn.onclick = () => {
      const picked = items[Number(btn.dataset.pickIdx)];
      closeDuelPickerModal();
      if (picked && typeof onPick === 'function') onPick(picked);
    };
  });

  overlay.classList.add('open');
  return true;
}

function executeSpecialSummonFromPool({ spellCard, source, sourceIdx, targetItem, chosenMaterials, kindLabel }) {
  if (!duel) return;

  // 1. Consome a Magia (Polimerização / Carta de Ritual)
  if (source === 'hand') {
    const sIdx = duel.plrHand.indexOf(spellCard);
    if (sIdx !== -1) duel.plrHand.splice(sIdx, 1);
    duel.selectedHandIdx = null;
    duel.spellTrapUsed = true;
  } else if (source === 'st') {
    duel.plrST[sourceIdx] = null;
  }
  duel.plrGY.push(spellCard);

  // Checa contra-armadilhas de Magia do rival (ex: Magic Jammer)
  if (checkReactiveTraps('ON_SPELL', 'plr', 0, spellCard)) {
    checkDuelEnd();
    renderDuelBoard();
    return;
  }

  // 2. Consome os materiais escolhidos (campo e/ou mão) para o Cemitério
  chosenMaterials.forEach(mat => {
    if (mat.loc === 'field' && duel.plrMon[mat.idx] && duel.plrMon[mat.idx].card === mat.card) {
      duel.plrGY.push(duel.plrMon[mat.idx].card);
      duel.plrMon[mat.idx] = null;
    } else if (mat.loc === 'hand') {
      const hi = duel.plrHand.indexOf(mat.card);
      if (hi !== -1) duel.plrGY.push(duel.plrHand.splice(hi, 1)[0]);
    }
  });

  // 3. Retira o Monstro alvo da Mão ou do Baralho
  if (targetItem.origin === 'hand') {
    const ti = duel.plrHand.indexOf(targetItem.card);
    if (ti !== -1) duel.plrHand.splice(ti, 1);
  } else if (targetItem.origin === 'deck') {
    const di = duel.plrDeck.indexOf(targetItem.card);
    if (di !== -1) duel.plrDeck.splice(di, 1);
    // Embaralha o Deck após buscar carta dele
    for (let i = duel.plrDeck.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [duel.plrDeck[i], duel.plrDeck[j]] = [duel.plrDeck[j], duel.plrDeck[i]];
    }
  }

  // 4. Invoca por Invocação-Especial no primeiro slot livre
  const slot = duel.plrMon.findIndex(m => m === null);
  if (slot === -1) {
    duel.plrGY.push(targetItem.card);
    setDuelLog('Sua Zona de Monstros estava cheia!');
    renderDuelBoard();
    return;
  }

  duel.plrMon[slot] = {
    card: targetItem.card,
    pos: 'ATK',
    attacked: duel.turn === 1,
    changedPos: true,
    atkMod: 0,
    defMod: 0,
    tempAtkMod: 0,
    tempDefMod: 0,
    equipCount: 0,
    facedown: false
  };

  duelFxSpellOrTrap(spellCard, false);
  duelFxSummon('plr', slot, targetItem.card);
  if (typeof DuelVFX !== 'undefined' && DuelVFX.sfx) DuelVFX.sfx.summon();
  const originTxt = targetItem.origin === 'deck' ? 'direto do Baralho' : 'da Mão';
  const matsTxt = chosenMaterials.map(m => m.card.name).join(' + ');
  setDuelLog(`✨ ${kindLabel}! ${targetItem.card.name} invocado ${originTxt} usando ${matsTxt}!`);
  checkReactiveTraps('ON_SUMMON', 'plr', slot);

  if (duel.mode === 'pvp' && pvp.role === 'host') {
    broadcastPvpState({ type: 'SPELL', card: spellCard, isTrap: false });
  }
  if (checkExodiaWin()) return;
  checkDuelEnd();
  renderDuelBoard();
}

function tryStartFusionOrRitualSelection(card, source, sourceIdx) {
  if (!duel || !card) return false;
  const cid = Number(card.id);
  const isPoly = cid === 24094653 || hasCardName(card, 'Polymerization');
  const ritRecipe = RITUAL_RECIPES[cid] || null;
  if (!isPoly && !ritRecipe) return false;

  const hasFreeSlot = duel.plrMon.some(m => m === null);

  // ---- CASO 1: POLIMERIZAÇÃO (FUSÃO DO DECK OU MÃO) ----
  if (isPoly) {
    const targets = [];
    const seenTargetIds = new Set();
    duel.plrHand.forEach(c => {
      if (c && c.type && c.type.includes('Fusion') && !seenTargetIds.has(c.id)) {
        seenTargetIds.add(c.id);
        targets.push({ origin: 'hand', card: c, tag: 'DA MÃO' });
      }
    });
    duel.plrDeck.forEach(c => {
      if (c && c.type && c.type.includes('Fusion') && !seenTargetIds.has(c.id)) {
        seenTargetIds.add(c.id);
        targets.push({ origin: 'deck', card: c, tag: 'DO BARALHO' });
      }
    });

    const summonable = targets.filter(t => {
      const mats = getPlayerAvailableMaterials(t.origin === 'hand' ? t.card : null);
      if (mats.length < 2) return false;
      if (!hasFreeSlot && !mats.some(m => m.loc === 'field')) return false;
      const reqIds = FUSION_RECIPES[Number(t.card.id)] || [];
      return mats.some(m => reqIds.includes(Number(m.card.id)) || FUSION_SUBSTITUTE_IDS.has(Number(m.card.id)));
    });

    if (!summonable.length) {
      setDuelLog('Polimerização: você precisa de 1 Fusão no Deck/Mão + 1 matéria oficial dela (ou Substituto) + 1 monstro coringa!');
      return true;
    }

    openDuelPickerList({
      title: '🌀 POLIMERIZAÇÃO — ESCOLHA A FUSÃO',
      sub: 'Escolha qual Monstro de Fusão invocar (da Mão ou direto do Baralho):',
      items: summonable,
      onCancel: () => setDuelLog('Polimerização cancelada.'),
      onPick: (chosenFusion) => {
        const allMats = getPlayerAvailableMaterials(chosenFusion.origin === 'hand' ? chosenFusion.card : null);
        const reqIds = FUSION_RECIPES[Number(chosenFusion.card.id)] || [];
        const reqMats = allMats
          .filter(m => reqIds.includes(Number(m.card.id)) || FUSION_SUBSTITUTE_IDS.has(Number(m.card.id)))
          .map(m => ({ ...m, tag: m.loc === 'field' ? 'CAMPO (OFICIAL)' : 'MÃO (OFICIAL)' }));

        openDuelPickerList({
          title: `🌀 MATÉRIA OFICIAL PARA ${chosenFusion.card.name.toUpperCase()}`,
          sub: 'Escolha a 1ª matéria (monstro oficial da receita ou Substituto de Fusão):',
          items: reqMats,
          onCancel: () => setDuelLog('Polimerização cancelada.'),
          onPick: (mat1) => {
            const wildMats = allMats
              .filter(m => m.uid !== mat1.uid && (hasFreeSlot || mat1.loc === 'field' || m.loc === 'field'))
              .map(m => ({ ...m, tag: m.loc === 'field' ? 'CAMPO (CORINGA)' : 'MÃO (CORINGA)' }));

            openDuelPickerList({
              title: `🌀 MATÉRIA CORINGA (2/2)`,
              sub: `Escolha qualquer outro monstro seu (Campo ou Mão) para fundir com ${mat1.card.name}:`,
              items: wildMats,
              onCancel: () => setDuelLog('Polimerização cancelada.'),
              onPick: (mat2) => {
                executeSpecialSummonFromPool({
                  spellCard: card,
                  source,
                  sourceIdx,
                  targetItem: chosenFusion,
                  chosenMaterials: [mat1, mat2],
                  kindLabel: 'INVOCAÇÃO-FUSÃO'
                });
              }
            });
          }
        });
      }
    });
    return true;
  }

  // ---- CASO 2: CARTA DE RITUAL ESPECÍFICA (PUXA O MONSTRO RITUAL DO DECK OU MÃO) ----
  let targetItem = null;
  const handTarget = duel.plrHand.find(c => Number(c.id) === ritRecipe.targetId);
  if (handTarget) {
    targetItem = { origin: 'hand', card: handTarget, tag: 'DA MÃO' };
  } else {
    const deckTarget = duel.plrDeck.find(c => Number(c.id) === ritRecipe.targetId);
    if (deckTarget) targetItem = { origin: 'deck', card: deckTarget, tag: 'DO BARALHO' };
  }

  if (!targetItem) {
    const refCard = typeof cardPool !== 'undefined' ? cardPool.find(x => Number(x.id) === ritRecipe.targetId) : null;
    const tName = refCard ? refCard.name : 'o Monstro Ritual correspondente';
    setDuelLog(`${card.name}: ${tName} não está na sua Mão nem no seu Baralho!`);
    return true;
  }

  const allMats = getPlayerAvailableMaterials(targetItem.origin === 'hand' ? targetItem.card : null);
  const reqAny = ritRecipe.requiredAny || [];

  if (allMats.length < 2 || (!hasFreeSlot && !allMats.some(m => m.loc === 'field'))) {
    setDuelLog(`${card.name}: precisa de 2 monstros (Campo ou Mão) como tributo para invocar ${targetItem.card.name}!`);
    return true;
  }

  if (reqAny.length > 0 && !allMats.some(m => reqAny.includes(Number(m.card.id)))) {
    setDuelLog(`${card.name}: precisa ter pelo menos 1 guardião oficial (Sanga, Suijin ou Kazejin) no Campo ou na Mão!`);
    return true;
  }

  const step1Mats = (reqAny.length > 0
    ? allMats.filter(m => reqAny.includes(Number(m.card.id)))
    : allMats
  ).map(m => ({ ...m, tag: m.loc === 'field' ? 'CAMPO' : 'MÃO' }));

  openDuelPickerList({
    title: `🔮 ${card.name.toUpperCase()} (TRIBUTO 1/2)`,
    sub: `Invocando ${targetItem.card.name} (${targetItem.tag})! Escolha o 1º monstro para tributar:`,
    items: step1Mats,
    onCancel: () => setDuelLog(`${card.name} cancelado.`),
    onPick: (mat1) => {
      const step2Mats = allMats
        .filter(m => m.uid !== mat1.uid && (hasFreeSlot || mat1.loc === 'field' || m.loc === 'field'))
        .map(m => ({ ...m, tag: m.loc === 'field' ? 'CAMPO (CORINGA)' : 'MÃO (CORINGA)' }));

      openDuelPickerList({
        title: `🔮 ${card.name.toUpperCase()} (TRIBUTO 2/2)`,
        sub: `Escolha o 2º monstro (coringa) para concluir o Ritual de ${targetItem.card.name}:`,
        items: step2Mats,
        onCancel: () => setDuelLog(`${card.name} cancelado.`),
        onPick: (mat2) => {
          executeSpecialSummonFromPool({
            spellCard: card,
            source,
            sourceIdx,
            targetItem,
            chosenMaterials: [mat1, mat2],
            kindLabel: 'INVOCAÇÃO-RITUAL'
          });
        }
      });
    }
  });
  return true;
}
