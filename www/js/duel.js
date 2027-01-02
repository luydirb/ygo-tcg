'use strict';

/* ==================== DUEL ENGINE (REGRAS OFICIAIS YU-GI-OH!: TRIBUTOS • 1 INVOC./TURNO • MÃO 6) ==================== */
let duel = null;
const MAX_HAND_SIZE = 6;
const MAX_END_HAND_SIZE = 6;

function isSpecialOnlyMonster(card) {
  if (!card || !String(card.type || '').includes('Monster')) return false;
  const t = String(card.type || '');
  const cid = Number(card.id);
  return t.includes('Fusion') || t.includes('Ritual') || cid === 48579379;
}

const EXODIA_IDS = [33396948, 7902349, 70903634, 44519536, 8124921];

// Monstros Normais (sem efeito) com < 1.000 ATK e < 1.400 DEF ganham 1 Invocação Auxiliar extra por turno!
function isAuxiliarySummonMonster(card) {
  if (!card) return false;
  const t = String(card.type || '');
  if (!t.includes('Monster')) return false;
  if (t.includes('Effect') || t.includes('Flip') || t.includes('Fusion') || t.includes('Ritual') || t.includes('Toon')) return false;
  if (EXODIA_IDS.includes(Number(card.id))) return false;
  const atk = Number(card.atk) || 0;
  const def = Number(card.def) || 0;
  return atk < 1000 && def < 1400;
}

function getRequiredTributes(card) {
  if (!card || !String(card.type || '').includes('Monster')) return 0;
  const lv = typeof getCardStarCost === 'function' ? getCardStarCost(card) : (Number(card.level) || 4);
  // Escala Oficial de Tributos: ★1–4 = 0 tributos · ★5–6 = 1 tributo · ★7+ = 2 tributos!
  if (lv >= 7) return 2;
  if (lv >= 5) return 1;
  return 0;
}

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
  if (typeof DuelVFX !== 'undefined' && typeof DuelVFX.hasPendingTrapFx === 'function' && DuelVFX.hasPendingTrapFx()) {
    return;
  }
  if (typeof DuelVFX !== 'undefined' && typeof DuelVFX.revealCardFromFieldToCenterAndReturn === 'function' && document.getElementById('duel-board-grid')) {
    if (isTrap) DuelVFX.sfx.trap();
    DuelVFX.revealCardFromFieldToCenterAndReturn({ card, fromSet: false, holdMs: 420 });
    return;
  }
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
  if (typeof DuelVFX !== 'undefined' && DuelVFX.sfx) {
    if (isTrap) DuelVFX.sfx.trap();
    else DuelVFX.sfx.fire();
  }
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
  if (typeof DuelVFX !== 'undefined' && DuelVFX.sfx && typeof DuelVFX.sfx.turn === 'function') {
    DuelVFX.sfx.turn();
  }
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
  if (typeof DuelVFX !== 'undefined' && DuelVFX.sfx && typeof DuelVFX.sfx.lpTick === 'function') {
    DuelVFX.sfx.lpTick();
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
  const handArr = endingSide === 'plr' ? duel.plrHand : duel.oppHand;
  for (let i = 0; i < 3; i++) {
    const m = monArr[i];
    if (!m) continue;
    if (m.destroyAtEndOfTurn) {
      gyArr.push(m.card);
      monArr[i] = null;
      triggerBlackPendantBurn(m, endingSide);
      if (typeof onMonsterSentFromFieldToGY === 'function') onMonsterSentFromFieldToGY(m, endingSide);
    } else if (m.doomTurns && m.doomTurns > 0) {
      m.doomTurns--;
      if (m.doomTurns <= 0) {
        gyArr.push(m.card);
        monArr[i] = null;
        triggerBlackPendantBurn(m, endingSide);
        if (typeof onMonsterSentFromFieldToGY === 'function') onMonsterSentFromFieldToGY(m, endingSide);
        setDuelLog(`💀 ${m.doomSource || 'Maldição'} destruiu ${m.card.name}!`);
      }
    } else if (m.card && Number(m.card.id) === 6285791) { // Besta de Vermes Maléfica volta à mão na Fase Final
      handArr.push(m.card);
      monArr[i] = null;
      setDuelLog(`🪱 ${m.card.name} retornou para a mão na Fase Final!`);
    } else if ((m.bindTurns || 0) > 0) {
      m.bindTurns--;
    }
  }
  if (endingSide === 'plr') {
    if ((duel.plrSpellLockTurns || 0) > 0) duel.plrSpellLockTurns--;
    if ((duel.plrTributeLockTurns || 0) > 0) duel.plrTributeLockTurns--;
  } else {
    if ((duel.oppSpellLockTurns || 0) > 0) duel.oppSpellLockTurns--;
    if ((duel.oppTributeLockTurns || 0) > 0) duel.oppTributeLockTurns--;
  }
  [...duel.plrMon, ...duel.oppMon].forEach(m => {
    if (m) {
      m.tempAtkMod = 0;
      m.tempDefMod = 0;
      m._insectWindBoosted = false;
    }
  });
}

function checkExodiaWin() {
  if (!duel) return false;
  const plrIds = new Set(duel.plrHand.map(c => c.id));
  if (EXODIA_IDS.every(id => plrIds.has(id))) {
    const headCard = duel.plrHand.find(c => Number(c.id) === 33396948) || duel.plrHand[0];
    if (headCard) trackDuelCardPerf(headCard, { plays: 1, bonus: 500, tag: '5 partes proibidas reunidas!' });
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
      mon.defMod = (mon.defMod || 0) + Math.max(1000, getDynamicDef(absorbed, side === 'plr' ? 'opp' : 'plr'));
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

function triggerFlipEffect(monSlot, ownerSide) {
  if (typeof DuelVFX !== 'undefined' && DuelVFX.sfx && typeof DuelVFX.sfx.flip === 'function') {
    DuelVFX.sfx.flip();
  }
  if (!duel || !monSlot || !monSlot.card) return false;
  const c = monSlot.card;
  const attackerSide = ownerSide === 'plr' ? 'opp' : 'plr';
  const atkMon = attackerSide === 'plr' ? duel.plrMon : duel.oppMon;
  const atkGY = attackerSide === 'plr' ? duel.plrGY : duel.oppGY;

  // Man-Eater Bug: destroy strongest attacker monster
  if (Number(c.id) === 54652250) {
    let bestIdx = -1;
    let bestAtk = -1;
    atkMon.forEach((m, i) => {
      if (m) {
        const a = getDynamicAtk(m, attackerSide);
        if (a > bestAtk) { bestAtk = a; bestIdx = i; }
      }
    });
    if (bestIdx !== -1) {
      const targetSlot = atkMon[bestIdx];
      const targetName = targetSlot.card.name;
      atkGY.push(targetSlot.card);
      atkMon[bestIdx] = null;
      triggerBlackPendantBurn(targetSlot, attackerSide);
      if (typeof onMonsterSentFromFieldToGY === 'function') onMonsterSentFromFieldToGY(targetSlot, attackerSide);
      setDuelLog(`VIRE (Man-Eater Bug): Destruiu ${targetName}!`);
    }
    return true;
  }

  if (typeof applyExtendedFlipEffect === 'function') {
    return Boolean(applyExtendedFlipEffect(monSlot, ownerSide));
  }
  return false;
}

function applyFlipOrDefDestroyEffect(destroyedSlot, destroyedSide, wasFacedown = true) {
  if (!duel || !destroyedSlot || !wasFacedown) return;
  triggerFlipEffect(destroyedSlot, destroyedSide);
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
  const reqSize = typeof DECK_REQUIRED_SIZE !== 'undefined' ? DECK_REQUIRED_SIZE : 30;
  sanitizeCustomDeck();
  if (state.useCustomDeck && state.customDeck.length === reqSize) {
    const customCards = state.customDeck.map(entry => {
      const { id: cid, variant } = parseDeckEntry(entry);
      const found = cardPool.find(c => c.id === cid) || FALLBACK_CARDS[0];
      return { ...found, _variant: variant };
    });
    return customCards.sort(() => Math.random() - 0.5);
  }

  const ownedCards = cardPool.filter(c => (state.owned[c.id] || 0) > 0);
  const totalOwnedCopies = ownedCards.reduce((acc, c) => acc + Math.min(3, state.owned[c.id] || 0), 0);
  const useOwned = totalOwnedCopies >= reqSize;
  const starterCommons = cardPool.filter(c => c.rarity === 'Comum' && !isSpecialOnlyMonster(c));
  const source = useOwned ? ownedCards : (starterCommons.length >= 15 ? starterCommons : cardPool.slice(0, 40));

  if (typeof buildBalancedDeckIds === 'function') {
    const ids = buildBalancedDeckIds(source, {
      maxDP: maxDeckPower || 0,
      focus: 'ALL',
      respectOwned: useOwned
    });
    if (ids.length === reqSize) {
      return ids
        .map(cid => ({ ...(cardPool.find(c => c.id === cid) || FALLBACK_CARDS[0]) }))
        .sort(() => Math.random() - 0.5);
    }
  }

  const sorted = [...source].sort((a, b) => getCardPower(a) - getCardPower(b));
  const deck = [];
  for (let i = 0; i < reqSize; i++) {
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

function isFirstTurnAttackLocked(side) {
  return Boolean(duel && duel.turn === 1 && duel.firstPlayer === side);
}

const RANKED_AI_PROFILES = [
  // 0: BRONZE (teto 2.400 DP)
  { targetDP: 2250, minLowAtk: 650,  maxLowAtk: 1400, maxHighAtk: 1750, auxQuota: 6, midQuota: 2, highQuota: 0, stQuota: 8, stapleQuota: 0, topSlice: 0.68, themed: false },
  // 1: PRATA (teto 3.000 DP)
  { targetDP: 2860, minLowAtk: 950,  maxLowAtk: 1550, maxHighAtk: 2000, auxQuota: 5, midQuota: 3, highQuota: 0, stQuota: 8, stapleQuota: 1, topSlice: 0.54, themed: false },
  // 2: OURO (teto 3.700 DP) — transição competitiva
  { targetDP: 3550, minLowAtk: 1350, maxLowAtk: 1800, maxHighAtk: 2250, auxQuota: 4, midQuota: 3, highQuota: 1, stQuota: 8, stapleQuota: 2, topSlice: 0.36, themed: false },
  // 3: DIAMANTE (teto 4.500 DP) — inicia sinergia de arquétipo
  { targetDP: 4400, minLowAtk: 1500, maxLowAtk: 1950, maxHighAtk: 2600, auxQuota: 4, midQuota: 4, highQuota: 2, stQuota: 9, stapleQuota: 3, topSlice: 0.24, themed: true },
  // 4: ESMERALDA (teto 5.300 DP)
  { targetDP: 5200, minLowAtk: 1600, maxLowAtk: 2050, maxHighAtk: 2850, auxQuota: 3, midQuota: 4, highQuota: 2, stQuota: 9, stapleQuota: 4, topSlice: 0.18, themed: true },
  // 5: CAMPEÃO (teto 6.100 DP — portão do Torneio Mundial!)
  { targetDP: 6000, minLowAtk: 1680, maxLowAtk: 2150, maxHighAtk: 3000, auxQuota: 3, midQuota: 4, highQuota: 3, stQuota: 9, stapleQuota: 5, topSlice: 0.14, themed: true },
  // 6: LENDA (teto 7.000 DP)
  { targetDP: 6750, minLowAtk: 1750, maxLowAtk: 2300, maxHighAtk: 9999, auxQuota: 3, midQuota: 4, highQuota: 4, stQuota: 9, stapleQuota: 5, topSlice: 0.10, themed: true },
  // 7: MESTRE DOS DUELISTAS (Sem limite de DP)
  { targetDP: 7250, minLowAtk: 1800, maxLowAtk: 9999, maxHighAtk: 9999, auxQuota: 3, midQuota: 4, highQuota: 4, stQuota: 9, stapleQuota: 6, topSlice: 0.08, themed: true }
];

const AI_SYNERGY_THEMES = [
  { races: ['Spellcaster', 'Fiend'], fieldId: 59197169 },        // Yami
  { races: ['Warrior', 'Beast-Warrior'], fieldId: 86318356 },    // Sogen
  { races: ['Dragon', 'Winged Beast', 'Thunder'], fieldId: 50913601 }, // Montanha
  { races: ['Machine'], fieldId: null },                         // Máquinas Pesadas
  { races: ['Aqua', 'Fish', 'Sea Serpent', 'Thunder'], fieldId: 22702055 }, // Umi
  { races: ['Dinosaur', 'Zombie', 'Rock'], fieldId: 23424603 }   // Terra Árida
];

function isAiPlayableCard(card) {
  if (!card) return false;
  const cid = Number(card.id);
  const tp = String(card.type || '');
  if (tp.includes('Monster')) {
    if (isSpecialOnlyMonster(card)) return false;
    if (EXODIA_IDS.includes(cid)) return false;
    return true;
  }
  // Exclui Polimerização e Cartas de Ritual (a IA não invoca Fusão/Ritual)
  if (cid === 24094653 || hasCardName(card, 'Polymerization')) return false;
  if (typeof RITUAL_RECIPES !== 'undefined' && RITUAL_RECIPES[cid]) return false;
  if (String(card.race || '') === 'Ritual' || /ritual|juramento/i.test(String(card.name || ''))) return false;
  return tp.includes('Spell') || tp.includes('Trap');
}

function buildAIDuelDeck(bossObj, challengeObj = null, duelMode = 'ranked') {
  const DECK_SIZE = typeof DECK_REQUIRED_SIZE !== 'undefined' ? DECK_REQUIRED_SIZE : 30;
  const fullCatalog = (typeof window !== 'undefined' && Array.isArray(window.allFmCardPool) && window.allFmCardPool.length >= 480)
    ? window.allFmCardPool
    : cardPool;
  const useFullFm = false;
  const rawPool = useFullFm ? fullCatalog : cardPool;

  // Deduplica por ID para não furar limite de cópias entre sets
  const seenIds = new Set();
  const basePool = [];
  for (const c of rawPool) {
    if (!c || seenIds.has(c.id) || !isAiPlayableCard(c)) continue;
    seenIds.add(c.id);
    basePool.push(c);
  }

  const usedCounts = {};
  const deck = [];
  const copyLimitOf = (c, maxPerCard = 2) => {
    const banLim = typeof getCardDeckCopyLimit === 'function' ? getCardDeckCopyLimit(c.id) : 3;
    return Math.min(banLim, maxPerCard);
  };
  const tryPush = (c, maxPerCard = 2) => {
    if (!c || deck.length >= DECK_SIZE) return false;
    if ((usedCounts[c.id] || 0) >= copyLimitOf(c, maxPerCard)) return false;
    usedCounts[c.id] = (usedCounts[c.id] || 0) + 1;
    deck.push({ ...c });
    return true;
  };
  const fillRandomFrom = (candidates, quota, maxPerCard = 2) => {
    if (!candidates || !candidates.length || quota <= 0) return 0;
    const shuffled = [...candidates].sort(() => Math.random() - 0.5);
    let added = 0;
    for (let pass = 0; pass < maxPerCard && added < quota && deck.length < DECK_SIZE; pass++) {
      for (const c of shuffled) {
        if (added >= quota || deck.length >= DECK_SIZE) break;
        if (tryPush(c, maxPerCard)) added++;
      }
    }
    return added;
  };

  const monCombatRank = (c) => {
    const atk = Number(c.atk) || 0;
    const def = Number(c.def) || 0;
    const isEff = String(c.type || '').includes('Effect') || String(c.type || '').includes('Flip');
    return Math.max(atk + def * 0.22, def * 0.85 + atk * 0.15) + (isEff ? 240 : 0);
  };

  const allMons = basePool.filter(c => String(c.type || '').includes('Monster'));
  const allST = basePool.filter(c => !String(c.type || '').includes('Monster'));
  const isPowerStaple = (c) => {
    const nm = `${c.name || ''} ${c.nameEn || ''}`;
    return (typeof POWER_STAPLE_KEYWORDS !== 'undefined' && POWER_STAPLE_KEYWORDS.some(kw => nm.includes(kw)))
      || c.rarity === 'Ultra Rara' || c.rarity === 'Secreta Rara';
  };

  // ==================== CASO 0: DUELO TUTORIAL DO YUGI (INICIANTE LEVE ~2.050 DP) ====================
  if (duelMode === 'tutorial') {
    const tutAux = allMons.filter(c => isAuxiliarySummonMonster(c) && (Number(c.atk) || 0) >= 500);
    const tutLow = allMons.filter(c => (Number(c.level) || 4) <= 4 && (Number(c.atk) || 0) >= 950 && (Number(c.atk) || 0) <= 1350 && !isAuxiliarySummonMonster(c));
    const tutMid = allMons.filter(c => (Number(c.level) || 4) === 5 && (Number(c.atk) || 0) <= 1650);
    fillRandomFrom(tutAux, 8, 2);
    fillRandomFrom(tutLow, 12, 2);
    fillRandomFrom(tutMid, 2, 1);
    const tutMons = deck.filter(c => String(c.type || '').includes('Monster'));
    const tutST = allST.filter(c => !isPowerStaple(c) && c.rarity === 'Comum' && (typeof scoreSpellTrapForDeck !== 'function' || scoreSpellTrapForDeck(c, tutMons) > 0));
    fillRandomFrom(tutST, 8, 2);
    fillRandomFrom(tutLow, DECK_SIZE - deck.length, 3);
    return deck.slice(0, DECK_SIZE).sort(() => Math.random() - 0.5);
  }

  // ==================== CASO 1: TORNEIO MUNDIAL & REVANCHES DO CAFÉ (TEMÁTICO CALIBRADO PARA CAMPEÃO+) ====================
  if (bossObj && !challengeObj && Array.isArray(bossObj.races) && bossObj.races.length) {
    const diffKey = (duelMode === 'cafe_boss')
      ? 'normal'
      : ((typeof activeTournamentDifficulty === 'string' && typeof TOURNAMENT_DIFFICULTIES !== 'undefined' && TOURNAMENT_DIFFICULTIES[activeTournamentDifficulty])
        ? activeTournamentDifficulty
        : 'normal');
    const diff = (typeof TOURNAMENT_DIFFICULTIES !== 'undefined' && TOURNAMENT_DIFFICULTIES[diffKey])
      ? TOURNAMENT_DIFFICULTIES[diffKey]
      : { topPoolRatio: 0.24, aceCopies: 2, highCount: 5, spellCount: 9, stapleQuota: 4, allowPowerSpells: true };

    const stageRatio = Math.max(0.14, (diff.topPoolRatio || 0.24) - (Number(bossObj.id) || 0) * 0.01);
    const raceSet = new Set(bossObj.races.map(r => String(r).toLowerCase()));
    const themeMons = allMons.filter(c => raceSet.has(String(c.race || '').toLowerCase()));
    const poolMons = themeMons.length >= 10 ? themeMons : allMons;
    const maxHigh = Math.min(6, Math.max(4, Number(diff.highCount) || 5));

    // 1. Garante os Ases icônicos do personagem sem estourar o teto de tributos (maxHigh ★5+)!
    const aceCopies = Math.min(2, Math.max(1, Number(diff.aceCopies) || 2));
    let curHighCount = 0;
    const aceCards = (bossObj.aceIds || [])
      .map(aid => basePool.find(c => Number(c.id) === Number(aid)))
      .filter(found => found && String(found.type || '').includes('Monster'));
    aceCards.forEach(found => {
      const isHighAce = (Number(found.level) || 4) >= 5;
      if (isHighAce) {
        if (curHighCount >= maxHigh) return;
        if (tryPush(found, aceCopies)) curHighCount++;
      } else {
        tryPush(found, aceCopies);
      }
    });
    aceCards.forEach((found, i) => {
      if (i > 1 && diffKey === 'normal') return;
      const isHighAce = (Number(found.level) || 4) >= 5;
      if (isHighAce) {
        if (curHighCount >= maxHigh) return;
        if (tryPush(found, aceCopies)) curHighCount++;
      } else {
        tryPush(found, aceCopies);
      }
    });

    // 2. Motores de Invocação Auxiliar (<1000 ATK Normais da temática) para acelerar os Tributos dos Ases ★6–8!
    const themeAux = [...poolMons.filter(isAuxiliarySummonMonster)].sort((a, b) => ((Number(b.atk) || 0) + (Number(b.def) || 0)) - ((Number(a.atk) || 0) + (Number(a.def) || 0)));
    const fallbackAux = [...allMons.filter(isAuxiliarySummonMonster)].sort((a, b) => ((Number(b.atk) || 0) + (Number(b.def) || 0)) - ((Number(a.atk) || 0) + (Number(a.def) || 0)));
    const auxSlice = (themeAux.length >= 3 ? themeAux : fallbackAux).slice(0, 6);
    fillRandomFrom(auxSlice, 3, 2);

    // 3. Monstros de Tributo (★5+) — preenche até maxHigh sem brickar a mão!
    const sortedHigh = [...poolMons.filter(c => (Number(c.level) || 4) >= 5)].sort((a, b) => monCombatRank(b) - monCombatRank(a));
    const topHigh = sortedHigh.slice(0, Math.max(5, Math.ceil(sortedHigh.length * Math.min(0.5, stageRatio + 0.08))));
    const curHigh = deck.filter(c => (Number(c.level) || 4) >= 5).length;
    if (maxHigh > curHigh) {
      fillRandomFrom(topHigh, maxHigh - curHigh, 2);
    }

    // 4. Linha de frente ★1–4 e curva estritamente crescente por chefe e dificuldade!
    const stageFrac = Math.max(0, Math.min(1, (Number(bossObj.id) || 0) / 10));
    const minFront = diffKey === 'legend' ? 1750 : (diffKey === 'hard' ? 1650 : 1550);
    const tourTargetDP = diffKey === 'legend'
      ? Math.round(6750 + stageFrac * 600)
      : (diffKey === 'hard'
        ? Math.round(6150 + stageFrac * 600)
        : Math.round(5600 + stageFrac * 550));
    const sortedLow = [...poolMons.filter(c => (Number(c.level) || 4) <= 4 && !isAuxiliarySummonMonster(c))].sort((a, b) => monCombatRank(b) - monCombatRank(a));
    const strongThemeLow = sortedLow.filter(c => (Number(c.atk) || 0) >= minFront || (Number(c.def) || 0) >= 1800);
    let topLow = (strongThemeLow.length >= 5 ? strongThemeLow : sortedLow).slice(0, Math.max(6, Math.ceil(sortedLow.length * stageRatio)));
    if (topLow.filter(c => (Number(c.atk) || 0) >= minFront).length < 5) {
      const tacticalSupport = [...allMons.filter(c => (Number(c.level) || 4) <= 4 && !isAuxiliarySummonMonster(c) && (Number(c.atk) || 0) >= minFront)]
        .sort((a, b) => monCombatRank(b) - monCombatRank(a))
        .slice(0, 12);
      topLow = [...topLow, ...tacticalSupport];
    }
    const targetMons = DECK_SIZE - (Number(diff.spellCount) || 9);
    fillRandomFrom(topLow, Math.max(0, targetMons - deck.length), 3);

    // 5. Magias & Armadilhas 100% compatíveis com os monstros do chefe
    const chosenMons = deck.filter(c => String(c.type || '').includes('Monster'));
    const compatST = allST
      .map(c => ({ card: c, score: typeof scoreSpellTrapForDeck === 'function' ? scoreSpellTrapForDeck(c, chosenMons) : 1500 }))
      .filter(x => x.score > 0)
      .sort((a, b) => b.score - a.score);

    const staples = compatST.filter(x => isPowerStaple(x.card)).map(x => x.card);
    const synergyST = compatST.filter(x => !isPowerStaple(x.card)).map(x => x.card);
    const stapleQuota = Math.min(Number(diff.stapleQuota) || 4, Math.max(2, Math.floor(((Number(bossObj.id) || 0) + 3) / 2)) + (diffKey === 'legend' ? 4 : diffKey === 'hard' ? 2 : 0));

    const bestField = compatST.find(x => typeof FIELD_SPELL_RULES !== 'undefined' && FIELD_SPELL_RULES[x.card.id] && x.score >= 1850);
    if (bestField) tryPush(bestField.card, 1);

    fillRandomFrom(staples.slice(0, diffKey === 'legend' ? 16 : 12), stapleQuota, 1);
    fillRandomFrom(synergyST.slice(0, 8), DECK_SIZE - deck.length, 2);
    fillRandomFrom(topLow, DECK_SIZE - deck.length, 3);
    fillRandomFrom(allMons.filter(c => (Number(c.level) || 4) <= 4 && (Number(c.atk) || 0) >= minFront), DECK_SIZE - deck.length, 3);

    // 6. Calibração de DP para garantir Normal < Avançado < Difícil e Joey < ... < Yami Yugi
    if (typeof getDeckPower === 'function') {
      const aceIdSet = new Set((bossObj.aceIds || []).map(Number));
      const protectedIdx = new Set();
      const keptAceIds = new Set();
      let auxKept = 0;
      for (let i = 0; i < deck.length; i++) {
        const cid = Number(deck[i].id);
        if (aceIdSet.has(cid) && !keptAceIds.has(cid)) {
          protectedIdx.add(i);
          keptAceIds.add(cid);
        } else if (isAuxiliarySummonMonster(deck[i]) && auxKept < (diffKey === 'legend' ? 1 : 2)) {
          protectedIdx.add(i);
          auxKept++;
        }
      }

      const upLowMons = [...allMons.filter(c => (Number(c.level) || 4) <= 4 && !isAuxiliarySummonMonster(c))]
        .sort((a, b) => getCardPower(b) - getCardPower(a));
      const upHighMons = [...allMons.filter(c => (Number(c.level) || 4) >= 5)]
        .sort((a, b) => getCardPower(b) - getCardPower(a));
      const upST = compatST.map(x => x.card).sort((a, b) => getCardPower(b) - getCardPower(a));

      let tGuard = 0;
      while (getDeckPower(deck) < tourTargetDP - 90 && tGuard < 70) {
        tGuard++;
        const curDP = getDeckPower(deck);
        const sortedIdx = deck.map((c, idx) => ({ idx, p: getCardPower(c), c }))
          .filter(x => !protectedIdx.has(x.idx))
          .sort((a, b) => a.p - b.p);
        let upgraded = false;
        for (const item of sortedIdx) {
          const oc = item.c;
          const isMon = String(oc.type || '').includes('Monster');
          const isHigh = isMon && (Number(oc.level) || 4) >= 5;
          const pool = isMon ? (isHigh ? upHighMons : upLowMons) : upST;
          const alt = pool.find(c =>
            c.id !== oc.id &&
            getCardPower(c) > item.p &&
            (curDP - item.p + getCardPower(c)) <= tourTargetDP + 140 &&
            (usedCounts[c.id] || 0) < copyLimitOf(c, 3)
          );
          if (alt) {
            usedCounts[oc.id] = Math.max(0, (usedCounts[oc.id] || 1) - 1);
            usedCounts[alt.id] = (usedCounts[alt.id] || 0) + 1;
            deck[item.idx] = { ...alt };
            upgraded = true;
            break;
          }
        }
        if (!upgraded) break;
      }

      const downLowMons = [...upLowMons].reverse();
      const downHighMons = [...upHighMons].reverse();
      const downST = [...upST].reverse();
      let dGuard = 0;
      while (getDeckPower(deck) > tourTargetDP + 160 && dGuard < 40) {
        dGuard++;
        const curDP = getDeckPower(deck);
        const sortedIdx = deck.map((c, idx) => ({ idx, p: getCardPower(c), c }))
          .filter(x => !protectedIdx.has(x.idx))
          .sort((a, b) => b.p - a.p);
        let downgraded = false;
        for (const item of sortedIdx) {
          const oc = item.c;
          const isMon = String(oc.type || '').includes('Monster');
          const isHigh = isMon && (Number(oc.level) || 4) >= 5;
          const pool = isMon ? (isHigh ? downHighMons : downLowMons) : downST;
          const alt = pool.find(c =>
            c.id !== oc.id &&
            getCardPower(c) < item.p &&
            (curDP - item.p + getCardPower(c)) >= tourTargetDP - 140 &&
            (usedCounts[c.id] || 0) < copyLimitOf(c, 3)
          );
          if (alt) {
            usedCounts[oc.id] = Math.max(0, (usedCounts[oc.id] || 1) - 1);
            usedCounts[alt.id] = (usedCounts[alt.id] || 0) + 1;
            deck[item.idx] = { ...alt };
            downgraded = true;
            break;
          }
        }
        if (!downgraded) break;
      }
    }
    return deck.slice(0, DECK_SIZE).sort(() => Math.random() - 0.5);
  }

  // ==================== CASO 2: DUELISTAS DO CAFÉ (TREINO ESCALADO COM PROGRESSÃO REAL) ====================
  if (challengeObj) {
    const cap = Number(challengeObj.aiAtkCap) || 1750;
    const defCap = Number(challengeObj.aiDefCap) || (cap + 350);
    const commonOnly = Boolean(challengeObj.aiCommonOnly);
    const allowFx = challengeObj.aiAllowEffects !== false;
    const targetDP = Number(challengeObj.aiTargetDP) || 0;
    const minAtk = Math.min(1650, Math.max(550, cap - 550));
    const reqAttr = challengeObj.requiredAttr ? String(challengeObj.requiredAttr).toUpperCase() : null;
    const maxStar = challengeObj.maxStars ? Number(challengeObj.maxStars) : 12;
    const highQuota = challengeObj.aiHighQuota !== undefined
      ? Number(challengeObj.aiHighQuota)
      : (maxStar <= 4 ? 0 : (cap >= 2000 ? 5 : 3));
    const raceSet = Array.isArray(challengeObj.aiRaces) && challengeObj.aiRaces.length
      ? new Set(challengeObj.aiRaces)
      : null;

    const filterMon = (arr) => {
      let f = arr.filter(c => (Number(c.def) || 0) <= defCap);
      if (commonOnly) {
        const com = f.filter(c => c.rarity === 'Comum');
        if (com.length >= 6) f = com;
      }
      if (!allowFx) {
        const noFx = f.filter(c => !String(c.type || '').includes('Effect') && !String(c.type || '').includes('Flip'));
        if (noFx.length >= 6) f = noFx;
      }
      if (reqAttr) {
        const byAttr = f.filter(c => String(c.attribute || '').toUpperCase() === reqAttr);
        if (byAttr.length >= 6) f = byAttr;
      }
      return f;
    };
    const preferCafeRaces = (arr, minNeeded = 5) => {
      if (!raceSet) return arr;
      const themed = arr.filter(c => raceSet.has(String(c.race || '')));
      return themed.length >= minNeeded ? themed : [...themed, ...arr.filter(c => !raceSet.has(String(c.race || '')))];
    };

    const auxList = preferCafeRaces(filterMon(allMons.filter(c => isAuxiliarySummonMonster(c) && (Number(c.atk) || 0) >= 450)), 4);
    let lowList = preferCafeRaces(
      [...filterMon(allMons.filter(c => (Number(c.level) || 4) <= Math.min(4, maxStar) && !isAuxiliarySummonMonster(c) && (Number(c.atk) || 0) >= minAtk && (Number(c.atk) || 0) <= cap))]
        .sort((a, b) => monCombatRank(b) - monCombatRank(a)),
      8
    );
    if (lowList.length < 8) {
      const wideLow = [...filterMon(allMons.filter(c => (Number(c.level) || 4) <= Math.min(4, maxStar) && !isAuxiliarySummonMonster(c) && (Number(c.atk) || 0) >= Math.min(minAtk, 1300) && (Number(c.atk) || 0) <= cap))]
        .sort((a, b) => monCombatRank(b) - monCombatRank(a));
      const seenLow = new Set(lowList.map(x => x.id));
      wideLow.forEach(x => { if (!seenLow.has(x.id)) { lowList.push(x); seenLow.add(x.id); } });
    }
    const highList = (maxStar <= 4 || highQuota <= 0) ? [] : preferCafeRaces(
      [...filterMon(allMons.filter(c => (Number(c.level) || 4) >= 5 && (Number(c.level) || 4) <= maxStar && (Number(c.atk) || 0) <= cap + 250))]
        .sort((a, b) => monCombatRank(b) - monCombatRank(a)),
      2
    );

    fillRandomFrom(auxList.slice(0, 12), cap <= 1550 ? 7 : 5, 2);
    if (highQuota > 0 && highList.length) {
      fillRandomFrom(highList.slice(0, 12), highQuota, 2);
    }
    fillRandomFrom(lowList.slice(0, 18), Math.max(0, 22 - deck.length), 3);
    if (deck.length < 22) {
      fillRandomFrom(lowList, 22 - deck.length, 3);
    }

    const chosenMons = deck.filter(c => String(c.type || '').includes('Monster'));
    let stPool = allST.filter(c => {
      if (commonOnly && c.rarity !== 'Comum') return false;
      if (cap < 2100 && isPowerStaple(c)) return false;
      return true;
    });
    const compatST = stPool
      .map(c => ({ card: c, score: typeof scoreSpellTrapForDeck === 'function' ? scoreSpellTrapForDeck(c, chosenMons) : 1500 }))
      .filter(x => x.score > 0)
      .sort((a, b) => b.score - a.score)
      .map(x => x.card);
    fillRandomFrom(compatST.slice(0, 14), Math.min(8, DECK_SIZE - deck.length), 2);
    fillRandomFrom(lowList, DECK_SIZE - deck.length, 3);
    fillRandomFrom(auxList, DECK_SIZE - deck.length, 3);

    // Ajuste fino de DP para manter progressão suave: Villager 1 (~1950) -> Simon Muran (~5500)
    if (targetDP > 0 && typeof getDeckPower === 'function') {
      const cheapCands = [...auxList.slice(0, 12), ...compatST.filter(c => c.rarity === 'Comum')]
        .sort((a, b) => getCardPower(a) - getCardPower(b));
      let guard = 0;
      while (getDeckPower(deck) > targetDP + 150 && guard < 60) {
        guard++;
        let maxI = -1, maxP = -1;
        for (let i = 0; i < deck.length; i++) {
          const p = getCardPower(deck[i]);
          if (p > maxP) { maxP = p; maxI = i; }
        }
        if (maxI === -1) break;
        const oldCard = deck[maxI];
        const rep = cheapCands.find(c => c.id !== oldCard.id && getCardPower(c) < maxP && (usedCounts[c.id] || 0) < copyLimitOf(c, 3));
        if (!rep) break;
        usedCounts[oldCard.id] = Math.max(0, (usedCounts[oldCard.id] || 1) - 1);
        usedCounts[rep.id] = (usedCounts[rep.id] || 0) + 1;
        deck[maxI] = { ...rep };
      }

      if (getDeckPower(deck) < targetDP - 350) {
        const upMons = [...highList, ...lowList]
          .sort((a, b) => getCardPower(b) - getCardPower(a));
        const upST = [...compatST].sort((a, b) => getCardPower(b) - getCardPower(a));
        let uGuard = 0;
        while (getDeckPower(deck) < targetDP - 200 && uGuard < 40) {
          uGuard++;
          const curDP = getDeckPower(deck);
          let bestIdx = -1, bestRep = null, bestGain = 0;
          for (let i = 0; i < deck.length; i++) {
            const oldC = deck[i];
            if (isAuxiliarySummonMonster(oldC)) continue;
            const oldP = getCardPower(oldC);
            const pool = String(oldC.type || '').includes('Monster') ? upMons : upST;
            const cand = pool.find(c =>
              c.id !== oldC.id &&
              getCardPower(c) > oldP &&
              (curDP - oldP + getCardPower(c)) <= targetDP + 150 &&
              (usedCounts[c.id] || 0) < copyLimitOf(c, 2)
            );
            if (cand && (getCardPower(cand) - oldP) > bestGain) {
              bestGain = getCardPower(cand) - oldP;
              bestIdx = i;
              bestRep = cand;
            }
          }
          if (bestIdx === -1 || !bestRep) break;
          const oldCard = deck[bestIdx];
          usedCounts[oldCard.id] = Math.max(0, (usedCounts[oldCard.id] || 1) - 1);
          usedCounts[bestRep.id] = (usedCounts[bestRep.id] || 0) + 1;
          deck[bestIdx] = { ...bestRep };
        }
      }
    }
    return deck.slice(0, DECK_SIZE).sort(() => Math.random() - 0.5);
  }

  // ==================== CASO 3: ARENA RANQUEADA (8 ELOS CALIBRADOS AO DP + SINERGIA DE ARQUÉTIPO) ====================
  const tierIdx = Math.max(0, Math.min(RANKED_AI_PROFILES.length - 1, Number(state.rankedTierIdx) || 0));
  const prof = RANKED_AI_PROFILES[tierIdx];
  const theme = prof.themed ? AI_SYNERGY_THEMES[Math.floor(Math.random() * AI_SYNERGY_THEMES.length)] : null;
  const themeRaces = theme ? new Set(theme.races) : null;

  const preferTheme = (arr, minNeeded) => {
    if (!themeRaces) return arr;
    const themed = arr.filter(c => themeRaces.has(String(c.race || '')));
    return themed.length >= minNeeded ? themed : [...themed, ...arr.filter(c => !themeRaces.has(String(c.race || '')))];
  };

  // 1. Motores Normais < 1.000 ATK (Invocação Auxiliar + economia de DP igual ao jogador!)
  const auxCands = preferTheme(
    [...allMons.filter(c => isAuxiliarySummonMonster(c) && (Number(c.atk) || 0) >= 500)]
      .sort((a, b) => ((Number(b.atk) || 0) + (Number(b.def) || 0)) - ((Number(a.atk) || 0) + (Number(a.def) || 0))),
    4
  );
  fillRandomFrom(auxCands.slice(0, 10), prof.auxQuota, 2);

  // 2. Chefes ★7+ (2 Tributos) e Intermediários ★5–6 (1 Tributo)
  if (prof.highQuota > 0) {
    const highCands = preferTheme(
      [...allMons.filter(c => (Number(c.level) || 4) >= 7 && (Number(c.atk) || 0) <= prof.maxHighAtk)]
        .sort((a, b) => monCombatRank(b) - monCombatRank(a)),
      2
    );
    const sliceN = Math.max(4, Math.ceil(highCands.length * prof.topSlice));
    fillRandomFrom(highCands.slice(0, sliceN), prof.highQuota, 2);
  }
  if (prof.midQuota > 0) {
    const midCands = preferTheme(
      [...allMons.filter(c => {
        const lv = Number(c.level) || 4;
        const atk = Number(c.atk) || 0;
        return (lv === 5 || lv === 6) && atk >= Math.min(1650, prof.minLowAtk + 200) && atk <= prof.maxHighAtk;
      })].sort((a, b) => monCombatRank(b) - monCombatRank(a)),
      3
    );
    const sliceN = Math.max(5, Math.ceil(midCands.length * Math.min(0.6, prof.topSlice + 0.1)));
    fillRandomFrom(midCands.slice(0, sliceN), prof.midQuota, 2);
  }

  // 3. Linha de frente ★1–4 com piso real (minLowAtk) — adeus monstros de 400 ATK puxados sem querer!
  const lowCands = preferTheme(
    [...allMons.filter(c => {
      const lv = Number(c.level) || 4;
      const atk = Number(c.atk) || 0;
      const def = Number(c.def) || 0;
      if (lv > 4 || isAuxiliarySummonMonster(c)) return false;
      const isTacticalFx = (String(c.type || '').includes('Effect') || String(c.type || '').includes('Flip'))
        && tierIdx >= 2
        && (atk >= Math.max(1150, prof.minLowAtk - 250) || def >= 1800 || [54652250, 78010363, 40640057, 34124316, 13039848].includes(Number(c.id)));
      return (atk >= prof.minLowAtk && atk <= prof.maxLowAtk) || (def >= prof.minLowAtk + 350 && tierIdx >= 1) || isTacticalFx;
    })].sort((a, b) => monCombatRank(b) - monCombatRank(a)),
    7
  );
  const lowSlice = Math.max(8, Math.ceil(lowCands.length * Math.min(0.65, prof.topSlice + 0.12)));
  const targetMonCount = DECK_SIZE - prof.stQuota;
  fillRandomFrom(lowCands.slice(0, lowSlice), Math.max(0, targetMonCount - deck.length), 3);

  // 4. Magias & Armadilhas sinérgicas + Staples do elo
  const chosenMons = deck.filter(c => String(c.type || '').includes('Monster'));
  if (theme && theme.fieldId) {
    const fldCard = allST.find(c => Number(c.id) === theme.fieldId);
    if (fldCard && (typeof scoreSpellTrapForDeck !== 'function' || scoreSpellTrapForDeck(fldCard, chosenMons) > 0)) {
      tryPush(fldCard, 1);
    }
  }
  const compatST = allST
    .map(c => ({ card: c, score: typeof scoreSpellTrapForDeck === 'function' ? scoreSpellTrapForDeck(c, chosenMons) : 1500 }))
    .filter(x => x.score > 0)
    .sort((a, b) => b.score - a.score);

  const staples = compatST.filter(x => isPowerStaple(x.card)).map(x => x.card);
  const regularST = compatST.filter(x => !isPowerStaple(x.card)).map(x => x.card);

  if (prof.stapleQuota > 0) {
    fillRandomFrom(staples.slice(0, 10), prof.stapleQuota, 1);
  }
  fillRandomFrom(regularST.slice(0, 14), DECK_SIZE - deck.length, 2);
  fillRandomFrom(lowCands, DECK_SIZE - deck.length, 3);
  fillRandomFrom(auxCands, DECK_SIZE - deck.length, 3);

  // 5. Ajuste fino de DP: respeita o teto e também eleva o poder de Diamante até Mestre!
  const rankCap = (typeof RANKED_DP_CAPS !== 'undefined') ? RANKED_DP_CAPS[tierIdx] : null;
  if (rankCap && typeof getDeckPower === 'function' && getDeckPower(deck) > rankCap) {
    const cheapPool = [...auxCands.slice(0, 12), ...regularST.filter(c => c.rarity === 'Comum')].sort((a, b) => getCardPower(a) - getCardPower(b));
    let guard = 0;
    while (getDeckPower(deck) > rankCap && guard < 80) {
      guard++;
      let maxI = -1;
      let maxP = -1;
      for (let i = 0; i < deck.length; i++) {
        const p = getCardPower(deck[i]);
        if (p > maxP) { maxP = p; maxI = i; }
      }
      if (maxI === -1) break;
      const oldCard = deck[maxI];
      const rep = cheapPool.find(c => c.id !== oldCard.id && getCardPower(c) < maxP && (usedCounts[c.id] || 0) < copyLimitOf(c, 3));
      if (!rep) break;
      usedCounts[oldCard.id] = Math.max(0, (usedCounts[oldCard.id] || 1) - 1);
      usedCounts[rep.id] = (usedCounts[rep.id] || 0) + 1;
      deck[maxI] = { ...rep };
    }
  } else if (tierIdx >= 2 && typeof getDeckPower === 'function' && getDeckPower(deck) < prof.targetDP - 200) {
    const ceiling = Math.min(rankCap || Infinity, prof.targetDP + 150);
    const upLowMons = [...allMons]
      .filter(c => !isAuxiliarySummonMonster(c) && (Number(c.level) || 4) <= 4 && (Number(c.atk) || 0) <= prof.maxHighAtk)
      .sort((a, b) => getCardPower(b) - getCardPower(a));
    const upHighMons = [...allMons]
      .filter(c => !isAuxiliarySummonMonster(c) && (Number(c.level) || 4) >= 5 && (Number(c.atk) || 0) <= prof.maxHighAtk)
      .sort((a, b) => getCardPower(b) - getCardPower(a));
    const upST = compatST.map(x => x.card).sort((a, b) => getCardPower(b) - getCardPower(a));
    let uGuard = 0;
    while (getDeckPower(deck) < prof.targetDP - 150 && uGuard < 45) {
      uGuard++;
      const curDP = getDeckPower(deck);
      const tribCount = deck.filter(c => String(c.type || '').includes('Monster') && (Number(c.level) || 4) >= 5).length;
      let auxSeen = 0;
      const auxProtected = new Set();
      for (let i = 0; i < deck.length && auxSeen < prof.auxQuota; i++) {
        if (isAuxiliarySummonMonster(deck[i])) { auxProtected.add(i); auxSeen++; }
      }
      const sortedIdx = deck.map((c, idx) => ({ idx, p: getCardPower(c), isM: String(c.type || '').includes('Monster'), isHigh: (Number(c.level) || 4) >= 5 }))
        .filter(x => !auxProtected.has(x.idx))
        .sort((a, b) => a.p - b.p);
      let replaced = false;
      for (const item of sortedIdx) {
        const oc = deck[item.idx];
        const pl = item.isM ? (item.isHigh ? upHighMons : (tribCount < prof.midQuota + prof.highQuota ? [...upLowMons, ...upHighMons] : upLowMons)) : upST;
        const alt = pl.find(c =>
          c.id !== oc.id &&
          getCardPower(c) > item.p &&
          (curDP - item.p + getCardPower(c)) <= ceiling &&
          (!item.isM || (Number(c.level) || 4) <= 4 || item.isHigh || tribCount < Math.min(8, prof.midQuota + prof.highQuota)) &&
          (usedCounts[c.id] || 0) < copyLimitOf(c, 2)
        );
        if (alt) {
          usedCounts[oc.id] = Math.max(0, (usedCounts[oc.id] || 1) - 1);
          usedCounts[alt.id] = (usedCounts[alt.id] || 0) + 1;
          deck[item.idx] = { ...alt };
          replaced = true;
          break;
        }
      }
      if (!replaced) break;
    }
  }

  return deck.slice(0, DECK_SIZE).sort(() => Math.random() - 0.5);
}

function startDuel(mode, targetObj = null) {
  if (duel) return;
  const bossObj = (mode === 'campaign' || mode === 'cafe_boss') ? targetObj : null;
  const challengeObj = mode === 'challenge' ? targetObj : null;

  sanitizeCustomDeck();

  // Torneio Mundial: sem limite de DP, 1⚡ por duelo, ranque mínimo por dificuldade e chave sequencial
  const tourDiffKey = (typeof activeTournamentDifficulty === 'string' && typeof TOURNAMENT_DIFFICULTIES !== 'undefined' && TOURNAMENT_DIFFICULTIES[activeTournamentDifficulty])
    ? activeTournamentDifficulty
    : 'normal';
  let activeMaxPower = null;
  if (mode === 'campaign' && bossObj) {
    const reqIdx = typeof getTournamentDifficultyReqRank === 'function'
      ? getTournamentDifficultyReqRank(tourDiffKey)
      : (typeof TOURNAMENT_REQUIRED_RANK_IDX !== 'undefined' ? TOURNAMENT_REQUIRED_RANK_IDX : 5);
    if ((Number(state.rankedTierIdx) || 0) < reqIdx) {
      const reqName = (typeof RANKED_TIERS !== 'undefined' && RANKED_TIERS[reqIdx]) ? RANKED_TIERS[reqIdx] : 'CAMPEÃO';
      const diffTitle = (typeof TOURNAMENT_DIFFICULTIES !== 'undefined' && TOURNAMENT_DIFFICULTIES[tourDiffKey]) ? TOURNAMENT_DIFFICULTIES[tourDiffKey].title : tourDiffKey;
      showFmDialog('🔒 DIFICULDADE BLOQUEADA', `Alcance o ranque ${reqName} na Ranqueada para desbloquear o Torneio no nível ${diffTitle}!`, { titleColor: '#fde047' });
      return;
    }
    if (!state.tournamentStageByDiff || typeof state.tournamentStageByDiff !== 'object') {
      state.tournamentStageByDiff = { normal: Number(state.campaignUnlocked) || 0, hard: 0, legend: 0 };
    }
    const curStage = Number(state.tournamentStageByDiff[tourDiffKey]) || 0;
    if (curStage >= CAMPAIGN_BOSSES.length) {
      showFmDialog('🏆 TORNEIO CONCLUÍDO', 'Você já concluiu esta chave do Torneio.\n\nUse "Refazer Torneio" (1x por dia) para começar novamente do início!', { titleColor: '#4ade80' });
      return;
    }
    if (Number(bossObj.id) !== curStage) {
      const nextBoss = CAMPAIGN_BOSSES[curStage];
      showFmDialog('🔒 ORDEM DO TORNEIO', `Enfrente o próximo duelista da chave: ${nextBoss ? nextBoss.name : 'Rodada ' + (curStage + 1)}.`, { titleColor: '#fde047' });
      return;
    }
  }

  const reqDeckSize = typeof DECK_REQUIRED_SIZE !== 'undefined' ? DECK_REQUIRED_SIZE : 30;
  if (mode !== 'tutorial' && state.useCustomDeck && state.customDeck.length !== reqDeckSize) {
    showFmDialog(
      '🃏 DECK INCOMPLETO (30 CARTAS)',
      `Seu Deck Custom ativo tem ${state.customDeck.length}/${reqDeckSize} cartas.\n\nTodo baralho precisa ter exatamente ${reqDeckSize} cartas (abra Meus Decks e clique em ⚡ MONTAR AUTO, ou alterne para o modo Auto-Deck).`,
      { titleColor: '#fde047' }
    );
    return;
  }

  // Ranqueada: aplica limitação de DP por rank para incentivar cartas comuns nos elos menores
  if (mode === 'ranked' && typeof RANKED_DP_CAPS !== 'undefined') {
    const cap = RANKED_DP_CAPS[Number(state.rankedTierIdx) || 0];
    if (cap) {
      activeMaxPower = cap;
      if (state.useCustomDeck && state.customDeck.length === reqDeckSize) {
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
        `Desafios exigem um Deck Custom ativo (${reqDeckSize} cartas) que cumpra as regras:\n${challengeObj.desc}\n\nAbra o Construtor de Deck (🃏 no topo) para montar e ativar um dos seus 3 decks!`,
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

  if (mode !== 'tutorial' && !consumeEnergy(1)) {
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
  const aiDeck = buildAIDuelDeck(bossObj, challengeObj, mode);
  const oppStartLP = challengeObj
    ? (challengeObj.lp || 7000)
    : 8000;
  const initStars = getTurnMaxStars(1);

  if (typeof DuelVFX !== 'undefined' && typeof DuelVFX.resetVisuals === 'function') {
    DuelVFX.resetVisuals();
  }
  duel = {
    mode,
    boss: bossObj,
    challenge: challengeObj,
    difficulty: mode === 'campaign' ? tourDiffKey : null,
    turn: 1,
    isPlayerTurn: true,
    plrMaxStars: initStars,
    plrStars: initStars,
    oppMaxStars: initStars,
    oppStars: initStars,
    normalSummonUsed: false,
    oppNormalSummonUsed: false,
    auxSummonUsed: false,
    oppAuxSummonUsed: false,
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
    oppGY: [],
    metrics: {
      cardsUsed: 0,
      monstersDestroyedOpp: 0,
      monstersDestroyedPlr: 0,
      spellsUsed: 0,
      trapsUsed: 0,
      fusionsRituals: 0,
      directHits: 0,
      cardPerf: {}
    }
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
  if (typeof DuelVFX !== 'undefined' && typeof DuelVFX.preload === 'function') DuelVFX.preload();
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
  3492538:  { races: ['Insect'],         atk: 700,  def: 0    }, // Armadura Inseto com Canhão Laser
  32268901: { attrs: ['FIRE'],           atk: 700,  def: 0    }, // Salamandra
  82878489: { attrs: ['LIGHT'],          atk: 700,  def: 0    }, // Palácio Brilhante (Shine Palace)
  37120512: { attrs: ['DARK'],           atk: 400,  def: -200 }, // Espada Sombria da Destruição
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

async function completeEquipActivation(card, source, sourceIdx, targetIdx) {
  if (!duel || duel.busy) return;
  const eqRule = EQUIP_SPELL_RULES[card.id];
  const targetSide = (eqRule && eqRule.target === 'foe') ? 'opp' : 'plr';
  const targetArr = targetSide === 'opp' ? duel.oppMon : duel.plrMon;
  const targetMon = targetArr[targetIdx];
  const prevAtk = targetMon ? getDynamicAtk(targetMon, targetSide) : 0;
  const prevDef = targetMon ? getDynamicDef(targetMon, targetSide) : 0;

  let startRect = null;
  if (typeof DuelVFX !== 'undefined') {
    if (source === 'hand') {
      startRect = DuelVFX.getHandCardRect('plr', sourceIdx);
    } else if (source === 'st') {
      const stRow = document.getElementById('row-plr-st');
      const board = document.getElementById('duel-board-grid');
      const stEl = stRow && stRow.children[sourceIdx];
      if (stEl && board) {
        const b = board.getBoundingClientRect(), r = stEl.getBoundingClientRect();
        startRect = { x: r.left - b.left, y: r.top - b.top, w: r.width, h: r.height, cx: r.left - b.left + r.width / 2, cy: r.top - b.top + r.height / 2 };
      }
    }
  }

  duel.busy = true;
  if (source === 'hand') {
    duel.plrHand.splice(sourceIdx, 1);
    duel.spellTrapUsed = true;
  } else if (source === 'st') {
    duel.plrST[sourceIdx] = null;
  }
  if (duel.metrics) {
    duel.metrics.cardsUsed = (duel.metrics.cardsUsed || 0) + 1;
    duel.metrics.spellsUsed = (duel.metrics.spellsUsed || 0) + 1;
    trackDuelCardPerf(card, { plays: 1, bonus: 15, tag: 'Equipamento decisivo' });
  }
  duel.pendingEquip = null;
  duel.selectedHandIdx = null;
  duel.plrGY.push(card);
  renderDuelBoard();
  const msg = applyCardEffect(card, 'plr', targetIdx);
  setDuelLog(msg);

  const newAtk = targetMon ? getDynamicAtk(targetMon, targetSide) : prevAtk;
  const newDef = targetMon ? getDynamicDef(targetMon, targetSide) : prevDef;
  const targetRowId = targetSide === 'opp' ? 'row-opp-mon' : 'row-plr-mon';

  if (typeof DuelVFX !== 'undefined' && typeof DuelVFX.playEquipCard === 'function') {
    await DuelVFX.playEquipCard({ card, targetRowId, targetIdx, startRect, side: 'plr', prevAtk, newAtk, prevDef, newDef });
  } else {
    duelFxSpellOrTrap(card, false);
    if (typeof DuelVFX !== 'undefined') DuelVFX.sfx.equip();
  }
  if (!duel) return;
  duel.busy = false;
  if (duel.mode === 'pvp' && pvp.role === 'host') {
    broadcastPvpState({ type: 'SPELL', card, isTrap: false });
  }
  if (checkExodiaWin()) return;
  checkDuelEnd();
  renderDuelBoard();

  if (duel && targetMon && typeof DuelVFX !== 'undefined' && (newAtk !== prevAtk || newDef !== prevDef)) {
    DuelVFX.animateStatCount(targetRowId, targetIdx, prevAtk, newAtk, prevDef, newDef);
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
  if ((isPlr && (duel.plrSpellLockTurns || 0) > 0) || (!isPlr && (duel.oppSpellLockTurns || 0) > 0)) {
    return { ok: false, reason: '❄️ Onda Fria impede ativar Magias/Armadilhas neste turno!' };
  }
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
      if (eqRule.attrs && eqRule.attrs.length) {
        const attrNames = eqRule.attrs.map(a => (typeof ANIME_ATTR_META !== 'undefined' && ANIME_ATTR_META[a] ? ANIME_ATTR_META[a].pt : a)).join('/');
        return { ok: false, reason: `${card.name} só pode equipar monstros do atributo ${attrNames} (máx. ${MAX_EQUIPS_PER_MONSTER} equips/monstro)!` };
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
    const simochi = typeof isSimochiActiveAgainst === 'function'
      ? isSimochiActiveAgainst(isPlr ? 'plr' : 'opp')
      : ((isPlr && duel.simochiOnPlr) || (!isPlr && duel.simochiOnOpp));
    const delta = simochi ? -1000 : 1000;
    if (isPlr) duel.plrLP += delta; else duel.oppLP += delta;
    return simochi ? `${card.name} (Alergia ao Simochi): -1000 LP!` : `${card.name}: +1000 LP!`;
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
      if (duel.plrMon[i]) { const dead = duel.plrMon[i]; duel.plrGY.push(dead.card); duel.plrMon[i] = null; if (duel.metrics) duel.metrics.monstersDestroyedPlr = (duel.metrics.monstersDestroyedPlr || 0) + 1; triggerBlackPendantBurn(dead, 'plr'); if (typeof onMonsterSentFromFieldToGY === 'function') onMonsterSentFromFieldToGY(dead, 'plr'); }
      if (duel.oppMon[i]) { const dead = duel.oppMon[i]; duel.oppGY.push(dead.card); duel.oppMon[i] = null; if (side === 'plr' && duel.metrics) duel.metrics.monstersDestroyedOpp = (duel.metrics.monstersDestroyedOpp || 0) + 1; triggerBlackPendantBurn(dead, 'opp'); if (typeof onMonsterSentFromFieldToGY === 'function') onMonsterSentFromFieldToGY(dead, 'opp'); }
    }
    if (isDarkHole) {
      duel.battleLockedThisTurn = true;
    }
    return isDarkHole
      ? `${card.name}: Todos os monstros foram destruídos! (Fase de Batalha bloqueada neste turno)`
      : `${card.name}: Todos os monstros destruídos!`;
  }
  if (hasCardName(card, 'Raigeki')) {
    const foeSide = isPlr ? 'opp' : 'plr';
    for (let i = 0; i < 3; i++) {
      if (foeMon[i]) { const dead = foeMon[i]; foeGY.push(dead.card); foeMon[i] = null; triggerBlackPendantBurn(dead, foeSide); if (typeof onMonsterSentFromFieldToGY === 'function') onMonsterSentFromFieldToGY(dead, foeSide); }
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
      if (typeof onMonsterSentFromFieldToGY === 'function') onMonsterSentFromFieldToGY(dead, foeSide);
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
      ownMon[emptySlot] = { card: { ...revived }, pos: 'ATK', attacked: isFirstTurnAttackLocked(isPlr ? 'plr' : 'opp'), changedPos: false, atkMod: 0, defMod: 0, equipCount: 0 };
      return `${card.name}: Pagou 800 LP e reviveu ${revived.name}!`;
    }
    return `${card.name}: Sem monstros no Cemitério ou espaço livre.`;
  }
  if (hasCardName(card, 'Monster Reborn') || hasCardName(card, 'Call of the Haunted')) {
    const isReborn = hasCardName(card, 'Monster Reborn');
    const emptySlot = ownMon.findIndex(s => s === null);
    const ownMons = ownGY.filter(c => c && c.type && c.type.includes('Monster') && !isSpecialOnlyMonster(c)).map(c => ({ c, src: ownGY, fromFoe: false }));
    const foeMons = isReborn
      ? foeGY.filter(c => c && c.type && c.type.includes('Monster') && !isSpecialOnlyMonster(c)).map(c => ({ c, src: foeGY, fromFoe: true }))
      : [];
    const candidates = [...ownMons, ...foeMons].sort((a, b) => (Number(b.c.atk) || 0) - (Number(a.c.atk) || 0));
    if (emptySlot !== -1 && candidates.length > 0) {
      const best = candidates[0];
      const gyIdx = best.src.indexOf(best.c);
      if (gyIdx !== -1) best.src.splice(gyIdx, 1);
      ownMon[emptySlot] = { card: { ...best.c }, pos: 'ATK', attacked: isFirstTurnAttackLocked(isPlr ? 'plr' : 'opp'), changedPos: false, atkMod: 0, defMod: 0, equipCount: 0 };
      return `${card.name}: Reviveu ${best.c.name}${best.fromFoe ? ' do Cemitério rival' : ''}!`;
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
      ownMon[emptySlot] = { ...stolen, pos: 'ATK', attacked: isFirstTurnAttackLocked(isPlr ? 'plr' : 'opp'), changedPos: false };
      if (typeof onMonsterControlSwapped === 'function') onMonsterControlSwapped(ownMon[emptySlot], foeSide, side);
      return `${card.name}: Tomou controle de ${stolen.card.name}!`;
    }
    return `${card.name}: Sem alvo ou espaço livre no campo.`;
  }
  if (hasCardName(card, 'Toon World')) {
    duel.activeFieldCard = card;
    return `${card.name}: Mundo Toon ativo! Monstros Toon ganham +500 ATK e podem atacar diretamente!`;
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
  if ((defenderSide === 'plr' && (duel.plrSpellLockTurns || 0) > 0) || (defenderSide === 'opp' && (duel.oppSpellLockTurns || 0) > 0)) return false;
  const defST = defenderSide === 'plr' ? duel.plrST : duel.oppST;
  const defGY = defenderSide === 'plr' ? duel.plrGY : duel.oppGY;
  const actMon = actingSide === 'plr' ? duel.plrMon : duel.oppMon;
  const actGY = actingSide === 'plr' ? duel.plrGY : duel.oppGY;
  const isTrapArmed = (s) => Boolean(s && !s.faceup && (defenderSide === 'plr' ? (s.setTurn || 0) <= duel.turn : (s.setTurn || 0) < duel.turn));

  if (eventType === 'ON_ATTACK') {
    const mfIdx = defST.findIndex(s => isTrapArmed(s) && hasCardName(s.card, 'Mirror Force'));
    if (mfIdx !== -1) {
      const trapCard = defST[mfIdx].card;
      const origAtkObj = actMon[targetSlotIdx];
      const origAtkCard = origAtkObj ? origAtkObj.card : null;
      const origAtkVal = origAtkObj ? getDynamicAtk(origAtkObj, actingSide) : 0;
      defGY.push(trapCard);
      defST[mfIdx] = null;
      let mfKills = 0;
      for (let i = 0; i < 3; i++) {
        if (actMon[i] && actMon[i].pos === 'ATK') {
          const dead = actMon[i];
          actGY.push(dead.card);
          actMon[i] = null;
          if (actingSide === 'opp') mfKills++;
          else if (duel.metrics) duel.metrics.monstersDestroyedPlr = (duel.metrics.monstersDestroyedPlr || 0) + 1;
          triggerBlackPendantBurn(dead, actingSide);
          if (typeof onMonsterSentFromFieldToGY === 'function') onMonsterSentFromFieldToGY(dead, actingSide);
        }
      }
      if (defenderSide === 'plr' && duel.metrics) {
        duel.metrics.cardsUsed = (duel.metrics.cardsUsed || 0) + 1;
        duel.metrics.trapsUsed = (duel.metrics.trapsUsed || 0) + 1;
        duel.metrics.monstersDestroyedOpp = (duel.metrics.monstersDestroyedOpp || 0) + mfKills;
        trackDuelCardPerf(trapCard, { plays: 1, kills: mfKills, bonus: 30, tag: mfKills > 0 ? `Destruiu ${mfKills} atacante(s)` : 'Armadilha decisiva' });
      }
      if (typeof DuelVFX !== 'undefined' && typeof DuelVFX.queueTrapFx === 'function') {
        DuelVFX.queueTrapFx({
          card: trapCard, trapSide: defenderSide, trapSlotIdx: mfIdx,
          kind: 'mirror', attackerCard: origAtkCard, atkVal: origAtkVal,
          dmgText: mfKills > 0 ? `${mfKills} DESTRUÍDO(S)!` : 'REFLEXO!',
          burnAttacker: true, badgeText: '⚠️ ESPELHO!'
        });
      } else {
        duelFxSpellOrTrap(trapCard, true);
      }
      setDuelLog(`ARMADILHA ATIVADA: ${trapCard.name}! Atacantes destruídos!`);
      return true;
    }
    const wabIdx = defST.findIndex(s => isTrapArmed(s) && hasCardName(s.card, 'Waboku'));
    if (wabIdx !== -1) {
      const trapCard = defST[wabIdx].card;
      defGY.push(trapCard);
      defST[wabIdx] = null;
      if (defenderSide === 'plr' && duel.metrics) {
        duel.metrics.cardsUsed = (duel.metrics.cardsUsed || 0) + 1;
        duel.metrics.trapsUsed = (duel.metrics.trapsUsed || 0) + 1;
        trackDuelCardPerf(trapCard, { plays: 1, bonus: 22, tag: 'Defesa decisiva' });
      }
      for (let i = 0; i < 3; i++) {
        if (actMon[i]) actMon[i].attacked = true;
      }
      if (typeof DuelVFX !== 'undefined' && typeof DuelVFX.queueTrapFx === 'function') {
        DuelVFX.queueTrapFx({ card: trapCard, trapSide: defenderSide, trapSlotIdx: wabIdx, kind: 'block', badgeText: '⚠️ ARMADILHA!' });
      } else {
        duelFxSpellOrTrap(trapCard, true);
      }
      setDuelLog(`ARMADILHA ATIVADA: ${trapCard.name}! Fase de Batalha bloqueada!`);
      return true;
    }
    // Feitiço Sombra (29267084), Círculo da Profecia (18807109) e Kunai com Corrente (37390589) contra atacantes!
    if (actMon[targetSlotIdx]) {
      const attacker = actMon[targetSlotIdx];
      const atkVal = getDynamicAtk(attacker, actingSide);
      const bindIdx = defST.findIndex(s => isTrapArmed(s) && (Number(s.card.id) === 29267084 || Number(s.card.id) === 18807109));
      if (bindIdx !== -1 && (defenderSide === 'plr' || atkVal >= 1300)) {
        const trapCard = defST[bindIdx].card;
        defGY.push(trapCard);
        defST[bindIdx] = null;
        if (defenderSide === 'plr' && duel.metrics) {
          duel.metrics.cardsUsed = (duel.metrics.cardsUsed || 0) + 1;
          duel.metrics.trapsUsed = (duel.metrics.trapsUsed || 0) + 1;
          trackDuelCardPerf(trapCard, { plays: 1, bonus: 22, tag: 'Armadilha decisiva' });
        }
        if (Number(trapCard.id) === 29267084) {
          attacker.atkMod = (attacker.atkMod || 0) - 700;
        }
        attacker.bindTurns = 2;
        attacker.attacked = true;
        if (typeof DuelVFX !== 'undefined' && typeof DuelVFX.queueTrapFx === 'function') {
          DuelVFX.queueTrapFx({ card: trapCard, trapSide: defenderSide, trapSlotIdx: bindIdx, kind: 'block', badgeText: '⚠️ ARMADILHA!' });
        } else {
          duelFxSpellOrTrap(trapCard, true);
        }
        setDuelLog(`⛓️ ARMADILHA: ${trapCard.name} aprisionou ${attacker.card.name}!`);
        return true;
      }
      const kunaiIdx = defST.findIndex(s => isTrapArmed(s) && Number(s.card.id) === 37390589);
      if (kunaiIdx !== -1 && (defenderSide === 'plr' || atkVal >= 1350)) {
        const trapCard = defST[kunaiIdx].card;
        defGY.push(trapCard);
        defST[kunaiIdx] = null;
        if (defenderSide === 'plr' && duel.metrics) {
          duel.metrics.cardsUsed = (duel.metrics.cardsUsed || 0) + 1;
          duel.metrics.trapsUsed = (duel.metrics.trapsUsed || 0) + 1;
          trackDuelCardPerf(trapCard, { plays: 1, bonus: 20, tag: 'Armadilha decisiva' });
        }
        attacker.pos = 'DEF';
        attacker.changedPos = true;
        attacker.attacked = true;
        if (typeof DuelVFX !== 'undefined' && typeof DuelVFX.queueTrapFx === 'function') {
          DuelVFX.queueTrapFx({ card: trapCard, trapSide: defenderSide, trapSlotIdx: kunaiIdx, kind: 'block', badgeText: '⚠️ ARMADILHA!' });
        } else {
          duelFxSpellOrTrap(trapCard, true);
        }
        setDuelLog(`⛓️ ARMADILHA: ${trapCard.name} forçou ${attacker.card.name} para Defesa!`);
        return true;
      }
    }
  }

  if (eventType === 'ON_SUMMON') {
    const summoned = actMon[targetSlotIdx];
    if (!summoned) return false;
    const thIdx = defST.findIndex(s => isTrapArmed(s) && (Number(s.card.id) === 4206964 || /^trap hole$/i.test(String(s.card.nameEn || ''))));
    if (thIdx !== -1 && !summoned.facedown && getDynamicAtk(summoned, actingSide) >= 1000) {
      const trapCard = defST[thIdx].card;
      defGY.push(trapCard);
      defST[thIdx] = null;
      actGY.push(summoned.card);
      actMon[targetSlotIdx] = null;
      if (defenderSide === 'plr' && duel.metrics) {
        duel.metrics.cardsUsed = (duel.metrics.cardsUsed || 0) + 1;
        duel.metrics.trapsUsed = (duel.metrics.trapsUsed || 0) + 1;
        duel.metrics.monstersDestroyedOpp = (duel.metrics.monstersDestroyedOpp || 0) + 1;
        trackDuelCardPerf(trapCard, { plays: 1, kills: 1, bonus: 25, tag: 'Armadilha decisiva' });
      } else if (actingSide === 'plr' && duel.metrics) {
        duel.metrics.monstersDestroyedPlr = (duel.metrics.monstersDestroyedPlr || 0) + 1;
      }
      triggerBlackPendantBurn(summoned, actingSide);
      if (typeof onMonsterSentFromFieldToGY === 'function') onMonsterSentFromFieldToGY(summoned, actingSide);
      if (typeof DuelVFX !== 'undefined' && typeof DuelVFX.queueTrapFx === 'function') {
        DuelVFX.queueTrapFx({ card: trapCard, trapSide: defenderSide, trapSlotIdx: thIdx, kind: 'explosion', targetSide: actingSide, targetIndices: [targetSlotIdx], badgeText: '⚠️ ARMADILHA!' });
      } else {
        duelFxSpellOrTrap(trapCard, true);
      }
      setDuelLog(`ARMADILHA ATIVADA: ${trapCard.name} destruiu ${summoned.card.name}!`);
      return true;
    }
    // IA ativa Buraco Armadilha Ácido (41356845) SOMENTE em monstros baixados virados para baixo!
    if (defenderSide === 'opp') {
      const acidIdx = defST.findIndex(s => isTrapArmed(s) && Number(s.card.id) === 41356845);
      const shouldAcid = Boolean(summoned.facedown);
      if (acidIdx !== -1 && shouldAcid) {
        const trapCard = defST[acidIdx].card;
        defGY.push(trapCard);
        defST[acidIdx] = null;
        summoned.facedown = false;
        const defVal = getDynamicDef(summoned, actingSide);
        if (typeof DuelVFX !== 'undefined' && typeof DuelVFX.queueTrapFx === 'function') {
          DuelVFX.queueTrapFx({ card: trapCard, trapSide: defenderSide, trapSlotIdx: acidIdx, kind: defVal <= 2000 ? 'miniexplosion' : 'block', targetSide: actingSide, targetIndices: [targetSlotIdx], badgeText: '⚠️ ARMADILHA!' });
        } else {
          duelFxSpellOrTrap(trapCard, true);
        }
        if (defVal <= 2000) {
          actGY.push(summoned.card);
          actMon[targetSlotIdx] = null;
          triggerBlackPendantBurn(summoned, actingSide);
          if (typeof onMonsterSentFromFieldToGY === 'function') onMonsterSentFromFieldToGY(summoned, actingSide);
          setDuelLog(`🧪 ARMADILHA RIVAL: ${trapCard.name} destruiu ${summoned.card.name} (DEF ${defVal})!`);
        } else {
          setDuelLog(`🧪 ARMADILHA RIVAL: ${trapCard.name} revelou ${summoned.card.name} (DEF ${defVal} > 2000 — resistiu)!`);
        }
        return true;
      }
    }
    const ttIdx = defST.findIndex(s => isTrapArmed(s) && hasCardName(s.card, 'Torrential Tribute'));
    if (ttIdx !== -1) {
      const trapCard = defST[ttIdx].card;
      defGY.push(trapCard);
      defST[ttIdx] = null;
      let ttOppKills = 0;
      for (let i = 0; i < 3; i++) {
        if (duel.plrMon[i]) { const d = duel.plrMon[i]; duel.plrGY.push(d.card); duel.plrMon[i] = null; if (duel.metrics) duel.metrics.monstersDestroyedPlr = (duel.metrics.monstersDestroyedPlr || 0) + 1; triggerBlackPendantBurn(d, 'plr'); if (typeof onMonsterSentFromFieldToGY === 'function') onMonsterSentFromFieldToGY(d, 'plr'); }
        if (duel.oppMon[i]) { const d = duel.oppMon[i]; duel.oppGY.push(d.card); duel.oppMon[i] = null; ttOppKills++; triggerBlackPendantBurn(d, 'opp'); if (typeof onMonsterSentFromFieldToGY === 'function') onMonsterSentFromFieldToGY(d, 'opp'); }
      }
      if (defenderSide === 'plr' && duel.metrics) {
        duel.metrics.cardsUsed = (duel.metrics.cardsUsed || 0) + 1;
        duel.metrics.trapsUsed = (duel.metrics.trapsUsed || 0) + 1;
        duel.metrics.monstersDestroyedOpp = (duel.metrics.monstersDestroyedOpp || 0) + ttOppKills;
        trackDuelCardPerf(trapCard, { plays: 1, kills: ttOppKills, bonus: 32, tag: 'Limpou o campo!' });
      }
      if (typeof DuelVFX !== 'undefined' && typeof DuelVFX.queueTrapFx === 'function') {
        DuelVFX.queueTrapFx({ card: trapCard, trapSide: defenderSide, trapSlotIdx: ttIdx, kind: 'explosion', targetSide: actingSide, targetIndices: [0, 1, 2], badgeText: '⚠️ ARMADILHA!' });
      } else {
        duelFxSpellOrTrap(trapCard, true);
      }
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

  document.getElementById('duel-opp-stars').textContent = `${duel.oppNormalSummonUsed ? '0/1' : '1/1'}${duel.oppAuxSummonUsed ? '' : '+A'}`;
  document.getElementById('duel-plr-stars').textContent = `${duel.normalSummonUsed ? '0/1' : '1/1'}${duel.auxSummonUsed ? '' : '+A'}`;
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
      const fSrc = (typeof DuelVFX !== 'undefined' && typeof DuelVFX.getFieldArtUrl === 'function')
        ? DuelVFX.getFieldArtUrl(duel.activeFieldCard)
        : getCardArtUrl(duel.activeFieldCard.id);
      const bgUrl = `url('${fSrc}')`;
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
    if (isPlrST && !slotObj.faceup && duel.isPlayerTurn && !duel.pendingTribute && !pe) extraClass = 'st-playable';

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
    const totalDef = isMon ? getDynamicDef(slotObj, slotSide) : 0;
    const jarLockedDragon = isMon && !slotObj.facedown && slotObj.pos === 'DEF' && c.race === 'Dragon' && typeof isDragonCaptureJarActive === 'function' && isDragonCaptureJarActive();
    const canChangePos = isPlrMon && isMon && duel.isPlayerTurn && !slotObj.changedPos && !(slotObj.bindTurns > 0) && !jarLockedDragon && (duel.turn === 1 || !slotObj.attacked) && !duel.pendingTribute && !pe;

    if (isOppST && !slotObj.faceup) {
      return `
        <div class="board-slot">
          <div class="ygo-st-back" title="Carta Mágica/Armadilha baixada"></div>
        </div>
      `;
    }

    if ((isOppST || isPlrST) && slotObj.faceup) {
      return `
        <div class="board-slot ${extraClass}" data-slot-zone="${zoneName}" data-slot-idx="${idx}" style="overflow:visible; border-color:#c084fc; box-shadow:0 0 8px rgba(192,132,252,0.55); ${extraStyle}">
          <span title="Armadilha Contínua ativa" style="position:absolute; top:-5px; left:50%; transform:translateX(-50%); z-index:20; background:rgba(88,28,135,0.95); border:1px solid #e879f9; color:#fde047; font-size:6.5px; font-weight:900; padding:0 4px; border-radius:3px; white-space:nowrap; pointer-events:none;">CONTÍNUA</span>
          ${buildAnimeCardHtml(c, { mode: 'battle' })}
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
      <span class="swords-badge font-cinzel">⚔️✨ ESPADAS DA LUZ • ${turns}T</span>
    </div>
  `;
  oppMonRow.innerHTML = duel.oppMon.map((m, i) => renderSlot(m, 'opp-mon', i)).join('')
    + ((duel.oppAttackLockTurns || 0) > 0 ? swordsOverlayHtml(duel.oppAttackLockTurns) : '');
  plrMonRow.innerHTML = duel.plrMon.map((m, i) => renderSlot(m, 'plr-mon', i)).join('')
    + ((duel.plrAttackLockTurns || 0) > 0 ? swordsOverlayHtml(duel.plrAttackLockTurns) : '');
  if (typeof DuelVFX !== 'undefined' && typeof DuelVFX.mountHeldSwordsOnRow === 'function') {
    if ((duel.oppAttackLockTurns || 0) > 0) DuelVFX.mountHeldSwordsOnRow('row-opp-mon', duel.oppAttackLockTurns);
    if ((duel.plrAttackLockTurns || 0) > 0) DuelVFX.mountHeldSwordsOnRow('row-plr-mon', duel.plrAttackLockTurns);
  }
  document.getElementById('row-plr-st').innerHTML = duel.plrST.map((s, i) => renderSlot(s, 'plr-st', i)).join('');

  const plrMonOnBoard = duel.plrMon.filter(Boolean).length;
  const plrHasMonSlot = duel.plrMon.some(s => s === null);
  document.getElementById('duel-hand-bar').innerHTML = duel.plrHand.map((c, idx) => {
    const isMon = c.type.includes('Monster');
    const isSpecOnly = isMon && isSpecialOnlyMonster(c);
    const isAux = isMon && isAuxiliarySummonMonster(c);
    const tribNeed = isMon ? getRequiredTributes(c) : 0;
    const canUseAux = isAux && !duel.auxSummonUsed && plrHasMonSlot;
    const tribLocked = tribNeed > 0 && (duel.plrTributeLockTurns || 0) > 0;
    const canUseNormal = !duel.normalSummonUsed && !tribLocked && plrMonOnBoard >= tribNeed && (tribNeed > 0 || plrHasMonSlot);
    const playable = isMon
      ? (!isSpecOnly && !duel.attackedThisTurn && (canUseAux || canUseNormal))
      : (!duel.spellTrapUsed && !(duel.plrSpellLockTurns > 0));
    return `
      <div class="hand-card-item ${duel.selectedHandIdx === idx ? 'selected' : ''}" data-hand-idx="${idx}" style="opacity:${playable ? '1' : '0.52'};">
        ${buildAnimeCardHtml(c, { mode: 'hand' })}
      </div>
    `;
  }).join('');

  const selCard = duel.selectedHandIdx !== null ? duel.plrHand[duel.selectedHandIdx] : null;
  const selIsMon = selCard && selCard.type.includes('Monster');
  const selSpecOnly = selIsMon && isSpecialOnlyMonster(selCard);
  const selIsAux = selIsMon && isAuxiliarySummonMonster(selCard);
  const selTrib = selIsMon ? getRequiredTributes(selCard) : 0;
  const selWillUseAux = selIsAux && !duel.auxSummonUsed && plrHasMonSlot;
  const selTribLocked = selTrib > 0 && (duel.plrTributeLockTurns || 0) > 0;
  const canSummonSel = selIsMon
    ? (!selSpecOnly && !duel.attackedThisTurn && (selWillUseAux || (!duel.normalSummonUsed && !selTribLocked && plrMonOnBoard >= selTrib && (selTrib > 0 || plrHasMonSlot))))
    : (!duel.spellTrapUsed && !(duel.plrSpellLockTurns > 0));
  const canAct = duel.isPlayerTurn && selCard !== null && canSummonSel;
  const btnPrimary = document.getElementById('btn-duel-summon-atk');
  const btnSecondary = document.getElementById('btn-duel-summon-def');
  const btnDiscard = document.getElementById('btn-duel-discard');

  const pt = duel.pendingTribute;
  const barDefault = document.getElementById('duel-bar-default');
  const barCard = document.getElementById('duel-bar-card');
  const showCardBar = duel.isPlayerTurn && (selCard !== null || Boolean(pt));
  if (barDefault) barDefault.style.display = 'flex';
  if (barCard) {
    barCard.style.display = showCardBar ? 'flex' : 'none';
  }

  if (pt) {
    btnPrimary.disabled = false;
    btnSecondary.disabled = false;
    btnSecondary.style.display = '';
    btnPrimary.style.outline = pt.pos === 'ATK' ? '2px solid #fef08a' : '';
    btnSecondary.style.outline = pt.pos === 'DEF' ? '2px solid #7dd3fc' : '';
    btnDiscard.disabled = true;
    btnDiscard.style.display = 'none';
    btnPrimary.textContent = `ATK (${pt.needed} TRIB)`;
    btnSecondary.textContent = `SET DEF (${pt.needed})`;
  } else {
    btnPrimary.style.outline = '';
    btnSecondary.style.outline = '';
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
      } else if (selWillUseAux) {
        btnPrimary.textContent = 'AUX ATK (+A)';
        btnSecondary.textContent = 'AUX DEF (+A)';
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

function _classifySpellVisual(card) {
  if (!card) return 'generic';
  const cid = Number(card.id);
  if (hasCardName(card, 'Dark Hole') || cid === 18591904 || cid === 61044390) return 'darkhole';
  if (hasCardName(card, 'Raigeki')) return 'raigeki';
  if (cid === 72302403 || hasCardName(card, 'Swords of Revealing Light')) return 'swords';
  if (hasCardName(card, "Harpie's Feather Duster") || hasCardName(card, 'Heavy Storm') || cid === 42703248) return 'wind';
  if (typeof FIELD_SPELL_RULES !== 'undefined' && FIELD_SPELL_RULES[cid]) return 'field';
  if (hasCardName(card, 'Cure') || hasCardName(card, 'Dian Keto') || [38199696, 11868825, 66719324, 34370473, 68073522, 47852924, 58074572].includes(cid)) return 'heal';
  if ([19523799, 76103675, 46130346, 73134081, 73134082, 46918794, 69196160, 20765952, 79323590, 82003859, 24294108].includes(cid)) return 'burn';
  if (hasCardName(card, 'Fissure') || hasCardName(card, 'Mystical Space Typhoon') || [97169186, 19230407, 79759861, 56830749, 95051344, 71044499, 17449108, 51482758, 7165085, 15866454, 8251996, 21323861].includes(cid)) return 'miniexplosion';
  return 'generic';
}

async function executeSpellWithVisual(card, side, opts = {}) {
  const foeSide = side === 'plr' ? 'opp' : 'plr';
  const foeMonArr = foeSide === 'opp' ? duel.oppMon : duel.plrMon;
  const foeStArr = foeSide === 'opp' ? duel.oppST : duel.plrST;
  const prevPlrLP = duel.plrLP;
  const prevOppLP = duel.oppLP;
  const prevFoeMon = foeMonArr.map(Boolean);
  const prevFoeST = foeStArr.map(Boolean);
  const prevFoeMonIdxs = [0, 1, 2].filter(i => prevFoeMon[i]);
  const prevFoeStIdxs = [0, 1, 2].filter(i => prevFoeST[i]);

  const msg = applyCardEffect(card, side);

  const dPlr = duel.plrLP - prevPlrLP;
  const dOpp = duel.oppLP - prevOppLP;
  const healAmt = side === 'plr' ? Math.max(0, dPlr) : Math.max(0, dOpp);
  const burnAmt = side === 'plr' ? Math.max(0, -dOpp) : Math.max(0, -dPlr);
  const lpDelta = healAmt > 0 ? healAmt : (burnAmt > 0 ? -burnAmt : 0);
  const exactMonTargets = [0, 1, 2].filter(i => prevFoeMon[i] && !foeMonArr[i]);
  const exactStTargets = [0, 1, 2].filter(i => prevFoeST[i] && !foeStArr[i]);

  await playSpellVisual(card, side, {
    ...opts,
    lpDelta,
    exactMonTargets,
    exactStTargets,
    prevFoeMonIdxs,
    prevFoeStIdxs
  });
  return msg;
}

async function playSpellVisual(card, side, opts = {}) {
  const kind = _classifySpellVisual(card);
  const foeSide = side === 'plr' ? 'opp' : 'plr';
  const foeMonRow = foeSide === 'opp' ? 'row-opp-mon' : 'row-plr-mon';
  const foeStRow = foeSide === 'opp' ? 'row-opp-st' : 'row-plr-st';
  const foeMonArr = foeSide === 'opp' ? duel.oppMon : duel.plrMon;
  const foeStArr = foeSide === 'opp' ? duel.oppST : duel.plrST;
  const startRect = opts.startRect || null;
  const fromSet = Boolean(opts.fromSet);
  const trapZoneEl = opts.trapZoneEl || null;

  if (typeof DuelVFX === 'undefined') return;

  if (kind === 'darkhole') {
    await DuelVFX.playDarkHole(card, startRect);
  } else if (kind === 'raigeki') {
    const idxs = (opts.exactMonTargets && opts.exactMonTargets.length)
      ? opts.exactMonTargets
      : (opts.prevFoeMonIdxs && opts.prevFoeMonIdxs.length
        ? opts.prevFoeMonIdxs
        : foeMonArr.map((m, i) => (m ? i : -1)).filter(i => i !== -1));
    await DuelVFX.playRaigeki(card, foeMonRow, idxs, startRect);
  } else if (kind === 'swords') {
    await DuelVFX.playSwordsActivate(card, foeMonRow, startRect);
  } else if (kind === 'wind') {
    const isFeather = hasCardName(card, "Harpie's Feather Duster") || hasCardName(card, 'Heavy Storm') || Number(card.id) === 42703248;
    const idxs = (opts.exactStTargets && opts.exactStTargets.length)
      ? opts.exactStTargets
      : (opts.prevFoeStIdxs && opts.prevFoeStIdxs.length
        ? opts.prevFoeStIdxs
        : foeStArr.map((s, i) => (s ? i : -1)).filter(i => i !== -1));
    await DuelVFX.playWind(card, isFeather ? foeStRow : foeMonRow, idxs, startRect);
  } else if (kind === 'heal') {
    const amt = opts.lpDelta > 0 ? opts.lpDelta : 1000;
    await DuelVFX.playHeal({ card, side, amount: amt, startRect, fromSet, trapZoneEl });
  } else if (kind === 'burn') {
    const amt = opts.lpDelta < 0 ? Math.abs(opts.lpDelta) : 500;
    await DuelVFX.playDirectBurn({ card, targetSide: foeSide, amount: amt, startRect, fromSet, trapZoneEl });
  } else if (kind === 'miniexplosion') {
    const isST = hasCardName(card, 'Mystical Space Typhoon') || [17449108, 51482758, 7165085, 15866454].includes(Number(card.id));
    const exactArr = isST ? opts.exactStTargets : opts.exactMonTargets;
    const prevArr = isST ? opts.prevFoeStIdxs : opts.prevFoeMonIdxs;
    const arr = isST ? foeStArr : foeMonArr;
    const fallbackIdxs = arr.map((x, i) => (x ? i : -1)).filter(i => i !== -1);
    const idxs = (exactArr && exactArr.length)
      ? exactArr
      : ((prevArr && prevArr.length)
        ? (hasCardName(card, 'Fissure') || isST ? [prevArr[0]] : prevArr)
        : (fallbackIdxs.length ? (hasCardName(card, 'Fissure') || isST ? [fallbackIdxs[0]] : fallbackIdxs) : [0]));
    await DuelVFX.playMiniExplosion({
      card, trapZoneEl, fromSet, targetRowId: isST ? foeStRow : foeMonRow,
      targetIndices: idxs,
      startRect, badgeText: fromSet ? '⚠️ ARMADILHA!' : 'MAGIA'
    });
  } else if (kind === 'field') {
    await DuelVFX.revealCardFromFieldToCenterAndReturn({
      card, zoneEl: trapZoneEl, fromSet, startRect, holdMs: 420,
      onReturned: async () => { DuelVFX.sfx.field(); }
    });
  } else {
    await DuelVFX.revealCardFromFieldToCenterAndReturn({ card, zoneEl: trapZoneEl, fromSet, startRect, holdMs: 400 });
  }
}

const CONTINUOUS_TRAP_IDS = new Set([40633297, 50045299]); // Alergia ao Simochi, Jarro de Captura de Dragões

function enforceDragonCaptureJarOnSlot(slotObj) {
  if (!slotObj || !slotObj.card || slotObj.facedown) return;
  if (typeof isDragonCaptureJarActive === 'function' && isDragonCaptureJarActive() && slotObj.card.race === 'Dragon') {
    slotObj.pos = 'DEF';
  }
}

async function activatePlayerSetSpellOrTrap(idx) {
  if (!duel || duel.busy || !duel.isPlayerTurn) return;
  if ((duel.plrSpellLockTurns || 0) > 0) {
    setDuelLog('❄️ Onda Fria impede ativar Magias/Armadilhas neste turno!');
    return;
  }
  const stObj = duel.plrST[idx];
  if (!stObj || stObj.faceup) return;
  const c = stObj.card;
  const isTrap = c.type.includes('Trap');
  const isContinuous = isTrap && CONTINUOUS_TRAP_IDS.has(Number(c.id));
  const stRow = document.getElementById('row-plr-st');
  const trapZoneEl = stRow && stRow.children[idx] ? stRow.children[idx] : null;

  duel.busy = true;
  if (isContinuous) {
    stObj.faceup = true;
  } else {
    duel.plrST[idx] = null;
    duel.plrGY.push(c);
  }
  renderDuelBoard();

  if (c.type.includes('Spell') && checkReactiveTraps('ON_SPELL', 'plr', 0, c)) {
    if (typeof DuelVFX !== 'undefined' && DuelVFX.flushPendingTrapFx) await DuelVFX.flushPendingTrapFx();
    if (!duel) return;
    duel.busy = false;
    checkDuelEnd();
    renderDuelBoard();
    return;
  }

  const msg = await executeSpellWithVisual(c, 'plr', { fromSet: true, trapZoneEl });
  if (!duel) return;
  setDuelLog(msg);
  duel.busy = false;
  if (duel.mode === 'pvp' && pvp.role === 'host') {
    broadcastPvpState({ type: 'SPELL', card: c, isTrap });
  }
  if (checkExodiaWin()) return;
  checkDuelEnd();
  renderDuelBoard();
}

async function completePlayerSummon(card, pos, handIdx, tributeIndices = []) {
  if (duel.attackedThisTurn) {
    setDuelLog('Você já atacou neste turno — não é mais possível invocar ou tributar monstros!');
    return;
  }
  const needed = getRequiredTributes(card);
  if (needed > 0 && (duel.plrTributeLockTurns || 0) > 0) {
    setDuelLog('🎭 Máscara da Restrição impede Invocações por Tributo!');
    return;
  }
  const canUseAuxNow = needed === 0 && isAuxiliarySummonMonster(card) && !duel.auxSummonUsed && duel.plrMon.some(s => s === null);
  if (!canUseAuxNow && duel.normalSummonUsed) {
    setDuelLog('Você já fez sua Invocação-Normal neste turno (máx. 1 por turno)!');
    return;
  }
  const cleanTributes = [...new Set((tributeIndices || []).map(Number))].filter(i => i >= 0 && i < 3 && duel.plrMon[i]);
  if (cleanTributes.length < needed) {
    setDuelLog(`Precisa sacrificar ${needed} monstro(s) no campo para invocar ${card.name}!`);
    return;
  }
  const chosenTributes = cleanTributes.slice(0, needed);
  if (duel.mode === 'pvp' && pvp.role === 'guest') {
    duel.pendingTribute = null;
    duel.selectedHandIdx = null;
    renderDuelBoard();
    sendPvpMsg({ kind: 'ACTION', action: { type: 'PLAY_HAND', handIdx, actionMode: pos, tributeIndices: chosenTributes } });
    return;
  }

  const startRect = (typeof DuelVFX !== 'undefined' && DuelVFX.getHandCardRect)
    ? DuelVFX.getHandCardRect('plr', handIdx)
    : null;
  const sacrificedNames = [];
  chosenTributes.forEach(tIdx => {
    const mon = duel.plrMon[tIdx];
    if (mon) {
      sacrificedNames.push(mon.card.name);
      duel.plrGY.push(mon.card);
      duel.plrMon[tIdx] = null;
      triggerBlackPendantBurn(mon, 'plr');
      if (typeof onMonsterSentFromFieldToGY === 'function') onMonsterSentFromFieldToGY(mon, 'plr');
    }
  });
  const emptyIdx = duel.plrMon.findIndex(s => s === null);
  if (emptyIdx === -1) {
    setDuelLog('Campo de monstros cheio (máx. 3)!');
    return;
  }

  const isSetDef = pos === 'DEF';
  if (canUseAuxNow) {
    duel.auxSummonUsed = true;
  } else {
    duel.normalSummonUsed = true;
  }
  duel.busy = true;
  duel.pendingTribute = null;
  if (duel.metrics) {
    duel.metrics.cardsUsed = (duel.metrics.cardsUsed || 0) + 1;
    trackDuelCardPerf(card, { plays: 1, bonus: isSetDef ? 4 : 8 });
  }
  if (typeof recordCardUsedInDuel === 'function') recordCardUsedInDuel(card);
  duel.plrHand.splice(handIdx, 1);
  duel.selectedHandIdx = null;
  const tribMsg = sacrificedNames.length ? ` (sacrificou ${sacrificedNames.join(' + ')})` : '';
  const auxTag = canUseAuxNow ? ' [Invocação Auxiliar]' : '';
  if (typeof recordDuelAction === 'function') {
    recordDuelAction('plr', isSetDef ? 'set_def' : 'summon', {
      card: card.name, id: card.id, atk: Number(card.atk) || 0, def: Number(card.def) || 0,
      aux: canUseAuxNow, tributes: sacrificedNames
    });
  }
  setDuelLog(isSetDef
    ? `Baixou ${card.name} virado para baixo em DEF${tribMsg}${auxTag}!`
    : `Invocou ${card.name} em ATK${tribMsg}${auxTag}!`);

  // Atualiza mão e tributos imediatamente antes do voo da carta para o campo!
  renderDuelBoard();

  if (typeof DuelVFX !== 'undefined' && typeof DuelVFX.playSummonCard === 'function') {
    await DuelVFX.playSummonCard({ card, side: 'plr', slotIdx: emptyIdx, isSetDef, startRect });
  } else if (typeof DuelVFX !== 'undefined' && DuelVFX.sfx) {
    if (isSetDef) DuelVFX.sfx.set();
    else DuelVFX.sfx.summon();
  }
  if (!duel) return;

  // Monstros invocados em ATK virados para cima podem mudar para DEF 1x antes de atacar (changedPos: isSetDef)
  duel.plrMon[emptyIdx] = { card, pos, facedown: isSetDef, attacked: isFirstTurnAttackLocked('plr'), changedPos: isSetDef, atkMod: 0, defMod: 0, equipCount: 0 };
  enforceDragonCaptureJarOnSlot(duel.plrMon[emptyIdx]);
  renderDuelBoard();
  if (typeof DuelVFX !== 'undefined' && typeof DuelVFX.wait === 'function') {
    await DuelVFX.wait(130);
    if (!duel) return;
  }

  if (checkReactiveTraps('ON_SUMMON', 'plr', emptyIdx)) {
    if (typeof DuelVFX !== 'undefined' && DuelVFX.flushPendingTrapFx) await DuelVFX.flushPendingTrapFx();
    if (!duel) return;
    duel.busy = false;
    checkDuelEnd();
    renderDuelBoard();
    return;
  } else if (typeof DuelVFX !== 'undefined' && typeof DuelVFX.hasPendingTrapFx === 'function' && DuelVFX.hasPendingTrapFx()) {
    await DuelVFX.flushPendingTrapFx();
    if (!duel) return;
    renderDuelBoard();
  }

  if (!isSetDef) {
    const cid = Number(card.id);
    if (cid === 71625222 || cid === 67959180) {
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
  duel.busy = false;
  if (duel.mode === 'pvp' && pvp.role === 'host') {
    broadcastPvpState({ type: 'SUMMON', byGuest: false, slotIdx: emptyIdx, card });
  }
  checkDuelEnd();
  renderDuelBoard();
  if (duel && duel.plrMon[emptyIdx] && !isSetDef && (getCardStarCost(card) >= 7 || (Number(card.atk) || 0) >= 2400)) {
    duelFxSummon('plr', emptyIdx, card);
  }
}

async function playerPlaySelectedCard(actionMode) {
  if (!duel || duel.busy || !duel.isPlayerTurn || duel.selectedHandIdx === null) return;
  const handIdx = duel.selectedHandIdx;
  const card = duel.plrHand[handIdx];
  if (!card) return;

  if (!card.type.includes('Monster') && duel.mode === 'pvp' && pvp.role === 'guest') {
    duel.selectedHandIdx = null;
    renderDuelBoard();
    sendPvpMsg({ kind: 'ACTION', action: { type: 'PLAY_HAND', handIdx, actionMode } });
    return;
  }

  if (!card.type.includes('Monster')) {
    if ((duel.plrSpellLockTurns || 0) > 0) {
      setDuelLog('❄️ Onda Fria impede ativar ou baixar Magias/Armadilhas neste turno!');
      return;
    }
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
      const startRect = (typeof DuelVFX !== 'undefined' && DuelVFX.getHandCardRect)
        ? DuelVFX.getHandCardRect('plr', handIdx)
        : null;
      duel.busy = true;
      duel.plrHand.splice(handIdx, 1);
      duel.selectedHandIdx = null;
      duel.spellTrapUsed = true;
      setDuelLog(`${card.name} baixada na zona M/A!`);
      renderDuelBoard();
      if (typeof DuelVFX !== 'undefined' && typeof DuelVFX.playSetSpellTrap === 'function') {
        await DuelVFX.playSetSpellTrap({ card, side: 'plr', slotIdx: stSlot, startRect });
      } else if (typeof DuelVFX !== 'undefined' && DuelVFX.sfx && typeof DuelVFX.sfx.set === 'function') {
        DuelVFX.sfx.set();
      }
      if (!duel) return;
      duel.plrST[stSlot] = { card, setTurn: duel.turn };
      duel.busy = false;
      if (duel.mode === 'pvp' && pvp.role === 'host') broadcastPvpState();
      renderDuelBoard();
      return;
    }

    // Activate Spell immediately from hand (Equip, Graveyard Revive, Polymerization & Specific Rituals!)
    if (tryStartEquipSelection(card, 'hand', handIdx)) return;
    if (tryStartGraveyardReviveSelection(card, 'hand', handIdx)) return;
    if (tryStartFusionOrRitualSelection(card, 'hand', handIdx)) return;

    const startRect = (typeof DuelVFX !== 'undefined' && DuelVFX.getHandCardRect)
      ? DuelVFX.getHandCardRect('plr', handIdx)
      : null;
    duel.busy = true;
    duel.spellTrapUsed = true;
    if (duel.metrics) {
      duel.metrics.cardsUsed = (duel.metrics.cardsUsed || 0) + 1;
      duel.metrics.spellsUsed = (duel.metrics.spellsUsed || 0) + 1;
      const isBoardClear = hasCardName(card, 'Dark Hole') || hasCardName(card, 'Raigeki') || hasCardName(card, 'Harpie');
      trackDuelCardPerf(card, { plays: 1, bonus: isBoardClear ? 38 : 12, tag: isBoardClear ? 'Magia decisiva' : 'Magia utilizada' });
    }
    duel.plrHand.splice(handIdx, 1);
    duel.selectedHandIdx = null;
    duel.plrGY.push(card);
    renderDuelBoard();

    if (checkReactiveTraps('ON_SPELL', 'plr', 0, card)) {
      if (typeof DuelVFX !== 'undefined' && DuelVFX.flushPendingTrapFx) await DuelVFX.flushPendingTrapFx();
      if (!duel) return;
      duel.busy = false;
      checkDuelEnd();
      renderDuelBoard();
      return;
    }

    setDuelLog(`Ativando ${card.name}...`);
    const msg = await executeSpellWithVisual(card, 'plr', { startRect });
    if (!duel) return;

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

  // Escala Oficial de Tributos (★1-4 = 0 · ★5-6 = 1 · ★7+ = 2) + 1 Invocação Auxiliar/turno para Normais < 1.000 ATK!
  if (duel.attackedThisTurn) {
    setDuelLog('Você já entrou na Fase de Batalha neste turno — não pode mais invocar monstros!');
    return;
  }
  const needed = getRequiredTributes(card);
  const canUseAux = needed === 0 && isAuxiliarySummonMonster(card) && !duel.auxSummonUsed && duel.plrMon.some(s => s === null);
  if (!canUseAux && duel.normalSummonUsed) {
    setDuelLog('Você já fez sua Invocação-Normal neste turno (máx. 1 por turno)!');
    return;
  }
  const onBoardCount = duel.plrMon.filter(Boolean).length;
  if (needed > 0) {
    if ((duel.plrTributeLockTurns || 0) > 0) {
      setDuelLog('🎭 Máscara da Restrição impede Invocações por Tributo!');
      return;
    }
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
  if (duel.turn === 1 && duel.firstPlayer === 'plr') {
    setDuelLog('Não é permitido atacar no Turno 1!');
    return;
  }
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
  duel.attackedThisTurn = true;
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
    if (typeof DuelVFX !== 'undefined' && DuelVFX.flushPendingTrapFx) {
      await DuelVFX.flushPendingTrapFx();
    }
    if (!duel) return;
    duel.busy = false;
    if (checkDuelEnd()) return;
    const moreAfterTrap = duel.plrMon.some(m => m && m.pos === 'ATK' && !m.attacked);
    if (!moreAfterTrap && duel.plrHand.length <= MAX_END_HAND_SIZE) {
      duel.isPlayerTurn = false;
      duel.phase = 'EP';
      renderDuelBoard();
      if (typeof DuelVFX !== 'undefined') await DuelVFX.wait(420);
      if (duel) runTacticalAITurn();
    } else {
      if (!moreAfterTrap && duel.plrHand.length > MAX_END_HAND_SIZE) {
        const excess = duel.plrHand.length - MAX_END_HAND_SIZE;
        setDuelLog(`Fase Final: descarte ${excess} carta(s) até ficar com ${MAX_END_HAND_SIZE} e passe o turno!`);
      }
      renderDuelBoard();
    }
    return;
  } else if (typeof DuelVFX !== 'undefined' && typeof DuelVFX.hasPendingTrapFx === 'function' && DuelVFX.hasPendingTrapFx()) {
    await DuelVFX.flushPendingTrapFx();
    if (!duel) return;
    renderDuelBoard();
    if (checkDuelEnd()) { duel.busy = false; return; }
    if (!duel.plrMon[attackerIdx]) {
      duel.busy = false;
      renderDuelBoard();
      return;
    }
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
    if (duel.metrics) {
      duel.metrics.directHits = (duel.metrics.directHits || 0) + 1;
      trackDuelCardPerf(atkSlot.card, { damage: baseAtk, bonus: duel.oppLP <= 0 ? 55 : 10, tag: duel.oppLP <= 0 ? 'Golpe final' : '' });
    }
    setDuelLog(`${atkSlot.card.name} atacou diretamente (-${baseAtk} LP)!`);
  } else {
    const defSlot = duel.oppMon[targetIdx];
    defSlotRef = defSlot;
    if (!defSlot) {
      duel.busy = false;
      return;
    }

    let atkVal = baseAtk;
    const zeroedByDef = typeof checkDefenderZeroAttacker === 'function' && checkDefenderZeroAttacker(defSlot, atkSlot);
    if (zeroedByDef) {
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
    if (typeof applyPreDamageStepMonsterEffects === 'function') {
      applyPreDamageStepMonsterEffects(atkSlot, 'plr', defSlot, 'opp');
      atkVal = zeroedByDef ? 0 : Math.max(0, getDynamicAtk(atkSlot, 'plr'));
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
        if (duel.metrics) {
          duel.metrics.monstersDestroyedOpp = (duel.metrics.monstersDestroyedOpp || 0) + 1;
          trackDuelCardPerf(atkSlot.card, { kills: 1, damage: diff, bonus: duel.oppLP <= 0 ? 55 : 0, tag: duel.oppLP <= 0 ? 'Golpe final' : '' });
        }
        setDuelLog(`Destruiu ${defSlot.card.name} (-${diff} LP)!`);
      } else {
        if (typeof monsterHasPiercing === 'function' && monsterHasPiercing(atkSlot, 'plr')) {
          const pierce = atkVal - defVal;
          duel.oppLP -= pierce;
          battleDmgToOpp = pierce;
          fxDmgText = `-${pierce}`;
          if (duel.metrics) {
            duel.metrics.monstersDestroyedOpp = (duel.metrics.monstersDestroyedOpp || 0) + 1;
            trackDuelCardPerf(atkSlot.card, { kills: 1, damage: pierce, bonus: duel.oppLP <= 0 ? 55 : 0, tag: duel.oppLP <= 0 ? 'Golpe final' : '' });
          }
          setDuelLog(`Perfurante! Destruiu ${defSlot.card.name} em DEF (-${pierce} LP)!`);
        } else {
          if (duel.metrics) {
            duel.metrics.monstersDestroyedOpp = (duel.metrics.monstersDestroyedOpp || 0) + 1;
            trackDuelCardPerf(atkSlot.card, { kills: 1 });
          }
          setDuelLog(`Destruiu ${defSlot.card.name} em Defesa!`);
        }
        applyFlipOrDefDestroyEffect(defSlot, 'opp', defWasFacedown);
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
        if (duel.metrics) duel.metrics.monstersDestroyedPlr = (duel.metrics.monstersDestroyedPlr || 0) + 1;
        fxDestroyed = true;
        atkWasDestroyed = true;
      } else if (defWasFacedown) {
        applyFlipOrDefDestroyEffect(defSlot, 'opp', defWasFacedown);
      }
    } else {
      if (defSlot.pos === 'ATK') {
        duel.plrGY.push(atkSlot.card);
        duel.oppGY.push(defSlot.card);
        duel.plrMon[attackerIdx] = null;
        duel.oppMon[targetIdx] = null;
        if (duel.metrics) {
          duel.metrics.monstersDestroyedOpp = (duel.metrics.monstersDestroyedOpp || 0) + 1;
          duel.metrics.monstersDestroyedPlr = (duel.metrics.monstersDestroyedPlr || 0) + 1;
          trackDuelCardPerf(atkSlot.card, { kills: 1 });
        }
        fxDestroyed = true;
        atkWasDestroyed = true;
        defWasDestroyed = true;
      } else if (defWasFacedown) {
        applyFlipOrDefDestroyEffect(defSlot, 'opp', defWasFacedown);
      }
      setDuelLog('Empate na batalha!');
    }
  }

  if (atkWasDestroyed) {
    triggerBlackPendantBurn(atkSlot, 'plr');
    if (typeof onMonsterSentFromFieldToGY === 'function') onMonsterSentFromFieldToGY(atkSlot, 'plr');
  }
  if (defWasDestroyed) {
    triggerBlackPendantBurn(defSlotRef, 'opp');
    if (typeof onMonsterSentFromFieldToGY === 'function') onMonsterSentFromFieldToGY(defSlotRef, 'opp');
  }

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
    if (typeof DuelVFX !== 'undefined' && typeof DuelVFX.playDrawCard === 'function') DuelVFX.playDrawCard('opp');
    setDuelLog('Rival comprou 1 carta...');
    renderDuelBoard();
    await wait(340);
  }
  if (!duel) return;

  duel.phase = 'M1';
  duel.oppAuxSummonUsed = false;
  duel.oppMon.forEach(m => { if (m) { m.attacked = false; m.changedPos = false; m.extraAttackUsed = false; } });
  if (typeof applyStandbyMonsterEffects === 'function') applyStandbyMonsterEffects('opp');
  renderDuelBoard();

  // 0. Ativa Armadilhas proativas da IA baixadas em turnos anteriores (Chamado dos Assombrados / Buraco Armadilha Ácido)
  if (!isJinzoOnField() && !(duel.oppSpellLockTurns > 0)) {
    for (let stIdx = 0; stIdx < 3; stIdx++) {
      if (!duel) return;
      const st = duel.oppST[stIdx];
      if (!st || !st.card || (st.setTurn || 0) >= duel.turn) continue;
      const cid = Number(st.card.id);
      if (cid === 97077563 || hasCardName(st.card, 'Call of the Haunted')) {
        const hasFree = duel.oppMon.some(s => s === null);
        const bestGy = duel.oppGY.filter(c => c && c.type && c.type.includes('Monster') && !isSpecialOnlyMonster(c) && (Number(c.atk) || 0) >= 1650);
        if (hasFree && bestGy.length > 0) {
          const trapCard = st.card;
          const oppStRow = document.getElementById('row-opp-st');
          const trapZoneEl = oppStRow && oppStRow.children[stIdx] ? oppStRow.children[stIdx] : null;
          duel.oppST[stIdx] = null;
          duel.oppGY.push(trapCard);
          const msg = applyCardEffect(trapCard, 'opp');
          if (typeof DuelVFX !== 'undefined' && typeof DuelVFX.revealCardFromFieldToCenterAndReturn === 'function') {
            await DuelVFX.revealCardFromFieldToCenterAndReturn({ card: trapCard, zoneEl: trapZoneEl, fromSet: true, holdMs: 460, badgeText: '⚠️ ARMADILHA!' });
          } else {
            duelFxSpellOrTrap(trapCard, true);
          }
          if (!duel) return;
          aiLogs.push(`Rival: ${msg}`);
          setDuelLog(`Rival: ${msg}`);
          renderDuelBoard();
          await wait(380);
          if (!duel || checkDuelEnd()) { if (duel) duel.busy = false; return; }
        }
      } else if (cid === 41356845) {
        // Buraco Armadilha Ácido proativo contra monstro virado para baixo do jogador!
        const fdIdx = duel.plrMon.findIndex(m => m && m.facedown);
        if (fdIdx !== -1) {
          const trapCard = st.card;
          const oppStRow = document.getElementById('row-opp-st');
          const trapZoneEl = oppStRow && oppStRow.children[stIdx] ? oppStRow.children[stIdx] : null;
          duel.oppST[stIdx] = null;
          duel.oppGY.push(trapCard);
          const targetMon = duel.plrMon[fdIdx];
          targetMon.facedown = false;
          const defVal = getDynamicDef(targetMon, 'plr');
          if (defVal <= 2000) {
            duel.plrGY.push(targetMon.card);
            duel.plrMon[fdIdx] = null;
            triggerBlackPendantBurn(targetMon, 'plr');
            if (typeof onMonsterSentFromFieldToGY === 'function') onMonsterSentFromFieldToGY(targetMon, 'plr');
            if (typeof DuelVFX !== 'undefined' && typeof DuelVFX.playMiniExplosion === 'function') {
              await DuelVFX.playMiniExplosion({ card: trapCard, trapZoneEl, fromSet: true, targetRowId: 'row-plr-mon', targetIndices: [fdIdx], badgeText: '⚠️ ARMADILHA!' });
            } else {
              duelFxSpellOrTrap(trapCard, true);
            }
            if (!duel) return;
            setDuelLog(`🧪 Rival ativou ${trapCard.name} e destruiu ${targetMon.card.name} (DEF ${defVal})!`);
          } else {
            if (typeof DuelVFX !== 'undefined' && typeof DuelVFX.playTrapBlock === 'function') {
              await DuelVFX.playTrapBlock({ card: trapCard, trapZoneEl, fromSet: true, badgeText: '⚠️ ARMADILHA!' });
            } else {
              duelFxSpellOrTrap(trapCard, true);
            }
            if (!duel) return;
            setDuelLog(`🧪 Rival ativou ${trapCard.name}: ${targetMon.card.name} resistiu (DEF ${defVal})!`);
          }
          aiLogs.push(document.getElementById('duel-log-line').textContent);
          renderDuelBoard();
          await wait(360);
          if (!duel || checkDuelEnd()) { if (duel) duel.busy = false; return; }
        }
      }
    }
  }

  // Helper: decide se a IA deve ativar uma Magia agora e dá nota de prioridade tática!
  const scoreAiSpell = (sp, phase) => {
    const check = canActivateSpell(sp, 'opp');
    if (!check.ok) return -1;
    const cid = Number(sp.id);
    if (cid === 24094653 || (typeof RITUAL_RECIPES !== 'undefined' && RITUAL_RECIPES[cid])) return -1;

    const plrMons = duel.plrMon.filter(Boolean);
    const oppMons = duel.oppMon.filter(Boolean);
    const plrMax = Math.max(0, ...plrMons.map(m => m.facedown ? 1200 : getDynamicAtk(m, 'plr')));
    const oppMax = Math.max(0, ...oppMons.map(m => getDynamicAtk(m, 'opp')));

    const isBuffOrEquip = Boolean(EQUIP_SPELL_RULES[cid] || FIELD_SPELL_RULES[cid] || hasCardName(sp, 'Toon World'));
    if (phase === 'pre') {
      if (isBuffOrEquip) return -1;
      if (hasCardName(sp, 'Pot of Greed') || hasCardName(sp, 'Jar of Greed')) return duel.oppDeck.length > 1 ? 100 : -1;
      if (hasCardName(sp, 'Raigeki')) return plrMons.length > 0 ? (plrMax >= 1600 || plrMons.length >= 2 ? 96 : 82) : -1;
      if (hasCardName(sp, 'Dark Hole')) {
        return (plrMons.length > 0 && (plrMax > oppMax + 100 || plrMons.length > oppMons.length)) ? 94 : -1;
      }
      if (hasCardName(sp, 'Change of Heart') || hasCardName(sp, 'Snatch Steal')) {
        return (plrMons.length > 0 && duel.oppMon.some(s => s === null)) ? 92 : -1;
      }
      if (hasCardName(sp, 'Monster Reborn')) {
        const allGyMons = [...duel.oppGY, ...duel.plrGY].filter(c => c && c.type && c.type.includes('Monster') && !isSpecialOnlyMonster(c));
        const bestGyAtk = Math.max(0, ...allGyMons.map(c => Number(c.atk) || 0));
        return (duel.oppMon.some(s => s === null) && bestGyAtk >= 1500) ? (88 + Math.min(8, Math.floor(bestGyAtk / 400))) : -1;
      }
      if (hasCardName(sp, 'Premature Burial')) {
        const ownGyMons = duel.oppGY.filter(c => c && c.type && c.type.includes('Monster') && !isSpecialOnlyMonster(c));
        const bestGyAtk = Math.max(0, ...ownGyMons.map(c => Number(c.atk) || 0));
        return (duel.oppLP > 1600 && duel.oppMon.some(s => s === null) && bestGyAtk >= 1700) ? 86 : -1;
      }
      if (hasCardName(sp, 'Fissure')) return plrMons.length > 0 ? 80 : -1;
      if (hasCardName(sp, "Harpie's Feather Duster") || hasCardName(sp, 'Heavy Storm') || hasCardName(sp, 'Mystical Space Typhoon')) {
        if (hasCardName(sp, 'Heavy Storm') && duel.oppST.filter(Boolean).length > duel.plrST.filter(Boolean).length) return -1;
        return duel.plrST.some(s => s !== null) ? 75 : -1;
      }
      if (cid === 72302403) return (plrMons.length > 0 && !(duel.plrAttackLockTurns > 0) && plrMax >= oppMax) ? 72 : -1;
      if (hasCardName(sp, 'Stop Defense')) return plrMons.some(m => m.pos === 'DEF') ? 68 : -1;
      if (cid === 90873992) {
        const plrW = plrMons.filter(m => !m.facedown && m.card.race === 'Warrior').length;
        const oppW = oppMons.filter(m => m.card.race === 'Warrior').length;
        return plrW > oppW ? 78 : -1;
      }
      if (cid === 20101223) {
        const plrR = plrMons.filter(m => !m.facedown && m.card.race === 'Rock').length;
        const oppR = oppMons.filter(m => m.card.race === 'Rock').length;
        return plrR > oppR ? 78 : -1;
      }
      if (hasCardName(sp, 'Cure') || hasCardName(sp, 'Dian Keto') || cid === 47852924) {
        return duel.oppLP <= 6800 ? 42 : -1;
      }
      return 55;
    } else {
      if (!isBuffOrEquip) return -1;
      if (cid === 22046459 && duel.oppLP >= duel.plrLP) return -1;
      const fld = FIELD_SPELL_RULES[cid];
      if (fld) {
        if (duel.activeFieldCard && Number(duel.activeFieldCard.id) === cid) return -1;
        const ownBuffed = oppMons.filter(m =>
          (fld.races && fld.races.includes(m.card.race)) ||
          (fld.attrs && fld.attrs.includes(String(m.card.attribute || '').toUpperCase()))
        ).length;
        const plrBuffed = plrMons.filter(m => !m.facedown && (
          (fld.races && fld.races.includes(m.card.race)) ||
          (fld.attrs && fld.attrs.includes(String(m.card.attribute || '').toUpperCase()))
        )).length;
        return ownBuffed > 0 && ownBuffed >= plrBuffed ? 70 + ownBuffed * 5 : -1;
      }
      const eq = EQUIP_SPELL_RULES[cid];
      if (eq) {
        return 80 + Math.min(18, Math.floor(Math.abs(Number(eq.atk) || 500) / 50));
      }
      return 65;
    }
  };

  const runAiSpells = async (phase) => {
    if (!duel || duel.oppSpellTrapUsed || (duel.oppSpellLockTurns || 0) > 0) return false;
    let bestIdx = -1;
    let bestScore = -1;
    duel.oppHand.forEach((c, i) => {
      if (c && c.type && c.type.includes('Spell')) {
        const sc = scoreAiSpell(c, phase);
        if (sc > bestScore) { bestScore = sc; bestIdx = i; }
      }
    });
    if (bestIdx === -1) return false;
    const sp = duel.oppHand[bestIdx];
    duel.oppHand.splice(bestIdx, 1);
    duel.oppGY.push(sp);
    duel.oppSpellTrapUsed = true;

    if (checkReactiveTraps('ON_SPELL', 'opp', 0, sp)) {
      if (typeof DuelVFX !== 'undefined' && DuelVFX.flushPendingTrapFx) await DuelVFX.flushPendingTrapFx();
      if (!duel) return true;
      aiLogs.push(document.getElementById('duel-log-line').textContent);
      renderDuelBoard();
      await wait(450);
      if (!duel) return true;
      if (checkDuelEnd()) return true;
      return false;
    }

    const eqRuleAi = EQUIP_SPELL_RULES[Number(sp.id)];
    if (eqRuleAi && typeof DuelVFX !== 'undefined' && typeof DuelVFX.playEquipCard === 'function') {
      const targetSide = eqRuleAi.target === 'foe' ? 'plr' : 'opp';
      const targetArr = targetSide === 'plr' ? duel.plrMon : duel.oppMon;
      const tIdx = findEligibleEquipTarget(targetArr, targetSide, eqRuleAi);
      const tMon = tIdx !== -1 ? targetArr[tIdx] : null;
      const prevA = tMon ? getDynamicAtk(tMon, targetSide) : 0;
      const prevD = tMon ? getDynamicDef(tMon, targetSide) : 0;
      const msg = applyCardEffect(sp, 'opp', tIdx !== -1 ? tIdx : null);
      const newA = tMon ? getDynamicAtk(tMon, targetSide) : prevA;
      const newD = tMon ? getDynamicDef(tMon, targetSide) : prevD;
      setDuelLog(`Rival: ${msg}`);
      await DuelVFX.playEquipCard({
        card: sp,
        targetRowId: targetSide === 'plr' ? 'row-plr-mon' : 'row-opp-mon',
        targetIdx: tIdx !== -1 ? tIdx : 0,
        side: 'opp',
        prevAtk: prevA, newAtk: newA, prevDef: prevD, newDef: newD
      });
      aiLogs.push(`Rival: ${msg}`);
      renderDuelBoard();
      await wait(280);
    } else {
      setDuelLog(`Rival ativou ${sp.name}!`);
      const msg = await executeSpellWithVisual(sp, 'opp');
      if (!duel) return true;
      aiLogs.push(`Rival: ${msg}`);
      setDuelLog(`Rival: ${msg}`);
      renderDuelBoard();
      await wait(380);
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

  // Helper para a IA executar Invocação Auxiliar (1x/turno, Monstro Normal < 1.000 ATK)
  const runAiAuxSummon = async (forceForTribute = false) => {
    if (!duel || duel.oppAuxSummonUsed) return false;
    const freeSlot = duel.oppMon.findIndex(s => s === null);
    if (freeSlot === -1) return false;
    const auxIdx = duel.oppHand.findIndex(c => isAuxiliarySummonMonster(c));
    if (auxIdx === -1) return false;
    const auxCard = duel.oppHand[auxIdx];
    const plrHasMons = duel.plrMon.some(Boolean);
    const isFirstTurnNoAtk = duel.turn === 1 && duel.firstPlayer === 'opp';
    const pos = (!forceForTribute && !plrHasMons && !isFirstTurnNoAtk && !duel.battleLockedThisTurn && !(duel.oppAttackLockTurns > 0) && (Number(auxCard.atk) || 0) >= 600)
      ? 'ATK'
      : 'DEF';
    const isSet = pos === 'DEF';
    duel.oppAuxSummonUsed = true;
    duel.oppHand.splice(auxIdx, 1);
    setDuelLog(isSet
      ? 'Rival baixou um monstro em Defesa [Invocação Auxiliar]!'
      : `Rival invocou ${auxCard.name} em ATK [Invocação Auxiliar]!`);
    renderDuelBoard();
    if (typeof DuelVFX !== 'undefined' && typeof DuelVFX.playSummonCard === 'function') {
      await DuelVFX.playSummonCard({ card: auxCard, side: 'opp', slotIdx: freeSlot, isSetDef: isSet });
    } else if (typeof DuelVFX !== 'undefined') {
      DuelVFX.sfx.summon();
    }
    if (!duel) return true;
    duel.oppMon[freeSlot] = { card: auxCard, pos, facedown: isSet, attacked: false, changedPos: true, atkMod: 0, defMod: 0, equipCount: 0 };
    enforceDragonCaptureJarOnSlot(duel.oppMon[freeSlot]);
    renderDuelBoard();
    if (!isSet && (getCardStarCost(auxCard) >= 7 || (Number(auxCard.atk) || 0) >= 2400)) duelFxSummon('opp', freeSlot, auxCard);
    await wait(280);
    if (!duel) return true;
    if (checkReactiveTraps('ON_SUMMON', 'opp', freeSlot)) {
      if (typeof DuelVFX !== 'undefined' && DuelVFX.flushPendingTrapFx) await DuelVFX.flushPendingTrapFx();
      if (!duel) return true;
      aiLogs.push(document.getElementById('duel-log-line').textContent);
      renderDuelBoard();
      await wait(380);
      if (!duel) return true;
    } else if (typeof DuelVFX !== 'undefined' && typeof DuelVFX.hasPendingTrapFx === 'function' && DuelVFX.hasPendingTrapFx()) {
      await DuelVFX.flushPendingTrapFx();
      if (!duel) return true;
      renderDuelBoard();
    }
    return checkDuelEnd();
  };

  // 2A. Combo Tático: Invocação Auxiliar (<1000 ATK) para alimentar Tributo de ★5–6 ou ★7+ no mesmo turno!
  const hasAuxInHand = !duel.oppAuxSummonUsed && duel.oppHand.some(c => isAuxiliarySummonMonster(c));
  const curBoardCount = duel.oppMon.filter(Boolean).length;
  const hasBoss2InHand = duel.oppHand.some(c => c.type.includes('Monster') && !isSpecialOnlyMonster(c) && getRequiredTributes(c) === 2);
  const hasMid1InHand = duel.oppHand.some(c => c.type.includes('Monster') && !isSpecialOnlyMonster(c) && getRequiredTributes(c) === 1);
  if (!(duel.oppTributeLockTurns > 0) && hasAuxInHand && curBoardCount < 3 && ((curBoardCount === 1 && hasBoss2InHand) || (curBoardCount === 0 && hasMid1InHand))) {
    if (await runAiAuxSummon(true)) {
      if (duel) duel.busy = false;
      return;
    }
  }
  if (!duel) return;

  // 2B. AI Official Normal Summon (MAX 1 per turn; ★1-4 = 0 · ★5-6 = 1 · ★7+ = 2 Tributos!)
  const aiMonsInHand = duel.oppHand
    .map((c, idx) => ({ c, idx, trib: getRequiredTributes(c), atk: Number(c.atk) || 0, def: Number(c.def) || 0, isAux: isAuxiliarySummonMonster(c) }))
    .filter(x => x.c.type.includes('Monster') && !isSpecialOnlyMonster(x.c));
  // Ordena buchas de tributo pelo valor ofensivo real (prioriza sacrificar Normais <1000 ATK e monstros presos em DEF!)
  const aiBoardList = duel.oppMon
    .map((m, slotIdx) => {
      if (!m) return null;
      const dynAtk = getDynamicAtk(m, 'opp');
      const dynDef = getDynamicDef(m, 'opp');
      const fodderScore = isAuxiliarySummonMonster(m.card)
        ? dynAtk * 0.5
        : (m.pos === 'DEF' ? dynAtk + dynDef * 0.18 : dynAtk + dynDef * 0.08);
      return { m, slotIdx, atk: dynAtk, val: fodderScore };
    })
    .filter(Boolean)
    .sort((a, b) => a.val - b.val);

  let aiSummonPick = null;
  let aiTributeSlots = [];

  // Option A: 2-Tribute Boss (7★+) if AI has >=2 monsters and boss beats both sacrifices' ATK
  if (!(duel.oppTributeLockTurns > 0)) {
    const boss2 = aiMonsInHand.filter(x => x.trib === 2).sort((a, b) => b.atk - a.atk)[0];
    if (boss2 && aiBoardList.length >= 2 && boss2.atk > Math.max(aiBoardList[0].atk, aiBoardList[1].atk) + 150) {
      aiSummonPick = boss2;
      aiTributeSlots = [aiBoardList[0].slotIdx, aiBoardList[1].slotIdx];
    }
    // Option B: 1-Tribute Monster (5-6★) if AI has >=1 monster and it improves offensive pressure
    if (!aiSummonPick) {
      const mid1 = aiMonsInHand.filter(x => x.trib === 1).sort((a, b) => b.atk - a.atk)[0];
      if (mid1 && aiBoardList.length >= 1 && mid1.atk > aiBoardList[0].atk + 150) {
        aiSummonPick = mid1;
        aiTributeSlots = [aiBoardList[0].slotIdx];
      }
    }
  }
  // Option C: 0-Tribute Monster (1-4★, priorizando não-auxiliares fortes para a Invocação Normal)
  if (!aiSummonPick && duel.oppMon.some(s => s === null)) {
    const nonAuxLow = aiMonsInHand.filter(x => x.trib === 0 && !x.isAux).sort((a, b) => Math.max(b.atk, b.def * 0.9) - Math.max(a.atk, a.def * 0.9))[0];
    const anyLow = aiMonsInHand.filter(x => x.trib === 0).sort((a, b) => Math.max(b.atk, b.def * 0.9) - Math.max(a.atk, a.def * 0.9))[0];
    const low0 = nonAuxLow || (duel.oppAuxSummonUsed ? anyLow : null);
    if (low0) {
      aiSummonPick = low0;
      aiTributeSlots = [];
    }
  }

  if (aiSummonPick && duel) {
    const sacNames = [];
    aiTributeSlots.forEach(sIdx => {
      if (duel.oppMon[sIdx]) {
        const sac = duel.oppMon[sIdx];
        sacNames.push(sac.card.name);
        duel.oppGY.push(sac.card);
        duel.oppMon[sIdx] = null;
        triggerBlackPendantBurn(sac, 'opp');
        if (typeof onMonsterSentFromFieldToGY === 'function') onMonsterSentFromFieldToGY(sac, 'opp');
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
      duel.oppHand.splice(aiSummonPick.idx, 1);
      const sacTxt = sacNames.length ? ` (sacrificou ${sacNames.join(' + ')})` : '';
      setDuelLog(isAiSetDef
        ? `Rival baixou um monstro virado para baixo em Defesa${sacTxt}!`
        : `Rival invocou ${aiSummonPick.c.name} em ATK${sacTxt}!`);
      renderDuelBoard();
      if (typeof DuelVFX !== 'undefined' && typeof DuelVFX.playSummonCard === 'function') {
        await DuelVFX.playSummonCard({ card: aiSummonPick.c, side: 'opp', slotIdx: slot, isSetDef: isAiSetDef });
      } else if (typeof DuelVFX !== 'undefined') {
        DuelVFX.sfx.summon();
      }
      if (!duel) return;
      duel.oppMon[slot] = { card: aiSummonPick.c, pos, facedown: isAiSetDef, attacked: false, changedPos: isAiSetDef, atkMod: 0, defMod: 0, equipCount: 0 };
      enforceDragonCaptureJarOnSlot(duel.oppMon[slot]);
      renderDuelBoard();
      if (!isAiSetDef && (getCardStarCost(aiSummonPick.c) >= 7 || (Number(aiSummonPick.c.atk) || 0) >= 2400)) duelFxSummon('opp', slot, aiSummonPick.c);
      await wait(320);
      if (!duel) return;

      if (checkReactiveTraps('ON_SUMMON', 'opp', slot)) {
        if (typeof DuelVFX !== 'undefined' && DuelVFX.flushPendingTrapFx) await DuelVFX.flushPendingTrapFx();
        if (!duel) return;
        aiLogs.push(document.getElementById('duel-log-line').textContent);
        renderDuelBoard();
        await wait(380);
        if (!duel) return;
      } else {
        if (typeof DuelVFX !== 'undefined' && typeof DuelVFX.hasPendingTrapFx === 'function' && DuelVFX.hasPendingTrapFx()) {
          await DuelVFX.flushPendingTrapFx();
          if (!duel) return;
          renderDuelBoard();
        }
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

  // 2C. Se ainda não usou a Invocação Auxiliar neste turno e tem espaço, coloca um escudo/atacante <1000 ATK grátis!
  if (!duel.oppAuxSummonUsed && duel.oppMon.some(s => s === null)) {
    if (await runAiAuxSummon(false)) {
      if (duel) duel.busy = false;
      return;
    }
    if (!duel) return;
  }

  // 3. Post-Summon Equip & Field Spells (equipa e fortalece os monstros em campo!)
  if (await runAiSpells('post')) {
    if (duel) duel.busy = false;
    return;
  }
  if (!duel) return;

  // 3.5. Mudança Inteligente de Posição da IA (DEF → ATK para atacar/Flip; ATK → DEF para proteger LP quando dominada!)
  const isFirstTurnNoAtkNow = duel.turn === 1 && duel.firstPlayer === 'opp';
  const aiCannotAtkThisTurn = isFirstTurnNoAtkNow || duel.battleLockedThisTurn || (duel.oppAttackLockTurns || 0) > 0;
  const plrFieldMons = duel.plrMon.filter(Boolean);
  const plrStrongestAtk = Math.max(0, ...plrFieldMons.map(m => m.facedown ? 1200 : (m.pos === 'ATK' ? getDynamicAtk(m, 'plr') : 0)));

  for (let sIdx = 0; sIdx < 3; sIdx++) {
    if (!duel) return;
    const m = duel.oppMon[sIdx];
    if (!m || m.changedPos || (m.bindTurns || 0) > 0) continue;
    const myAtk = getDynamicAtk(m, 'opp');
    const canBeatSomeone = plrFieldMons.length === 0 || plrFieldMons.some(pm => {
      const pv = pm.facedown ? 1200 : (pm.pos === 'ATK' ? getDynamicAtk(pm, 'plr') : getDynamicDef(pm, 'plr'));
      return myAtk > pv;
    });

    if (m.pos === 'DEF' && !aiCannotAtkThisTurn && !(typeof isDragonCaptureJarActive === 'function' && isDragonCaptureJarActive() && m.card.race === 'Dragon') && myAtk >= 1100 && canBeatSomeone && myAtk >= plrStrongestAtk - 100) {
      const wasFd = Boolean(m.facedown);
      m.facedown = false;
      m.pos = 'ATK';
      m.changedPos = true;
      setDuelLog(wasFd ? `🔄 Rival virou ${m.card.name} para cima em ATK!` : `Rival mudou ${m.card.name} para ATK!`);
      if (wasFd) {
        renderDuelBoard();
        if (checkReactiveTraps('ON_FLIP_SUMMON', 'opp', sIdx)) {
          if (typeof DuelVFX !== 'undefined' && DuelVFX.flushPendingTrapFx) await DuelVFX.flushPendingTrapFx();
          if (!duel) return;
          aiLogs.push(document.getElementById('duel-log-line').textContent);
          renderDuelBoard();
          await wait(380);
          if (!duel || checkDuelEnd()) { if (duel) duel.busy = false; return; }
          continue;
        }
        if (typeof triggerFlipEffect === 'function') triggerFlipEffect(m, 'opp');
      }
      if (typeof applyPositionChangeMonsterEffect === 'function') {
        applyPositionChangeMonsterEffect(sIdx, 'opp');
      }
      renderDuelBoard();
      await wait(420);
      if (!duel || checkDuelEnd()) { if (duel) duel.busy = false; return; }
    } else if (m.pos === 'ATK' && plrFieldMons.length > 0 && !canBeatSomeone && plrStrongestAtk > myAtk + 200) {
      m.pos = 'DEF';
      m.changedPos = true;
      setDuelLog(`🛡️ Rival mudou ${m.card.name} para Defesa!`);
      if (typeof applyPositionChangeMonsterEffect === 'function') {
        applyPositionChangeMonsterEffect(sIdx, 'opp');
      }
      renderDuelBoard();
      await wait(360);
      if (!duel || checkDuelEnd()) { if (duel) duel.busy = false; return; }
    }
  }

  // 4. AI Sets at most 1 Trap Card (respeita limite de 1 Magia/Armadilha por turno!)
  let setAnyTrap = false;
  if (!duel.oppSpellTrapUsed && !(duel.oppSpellLockTurns > 0)) {
    for (let i = duel.oppHand.length - 1; i >= 0; i--) {
      const c = duel.oppHand[i];
      if (c.type.includes('Trap')) {
        const stSlot = duel.oppST.findIndex(s => s === null);
        if (stSlot !== -1) {
          duel.oppHand.splice(i, 1);
          duel.oppSpellTrapUsed = true;
          setDuelLog('Rival baixou uma carta virada para baixo.');
          renderDuelBoard();
          if (typeof DuelVFX !== 'undefined' && typeof DuelVFX.playSetSpellTrap === 'function') {
            await DuelVFX.playSetSpellTrap({ card: c, side: 'opp', slotIdx: stSlot });
          } else if (typeof DuelVFX !== 'undefined' && DuelVFX.sfx && typeof DuelVFX.sfx.set === 'function') {
            DuelVFX.sfx.set();
          }
          if (!duel) return;
          duel.oppST[stSlot] = { card: c, setTurn: duel.turn };
          setAnyTrap = true;
          break;
        }
      }
    }
  }
  if (setAnyTrap) {
    renderDuelBoard();
    await wait(240);
    if (!duel) return;
  }

  // 5. AI Battle Phase & Reactive Traps (respeita Espadas da Luz Reveladora e Turno 1 sem ataque!)
  const isFirstTurnOppNoAtk = duel.turn === 1 && duel.firstPlayer === 'opp';
  const oppLocked = isFirstTurnOppNoAtk || duel.battleLockedThisTurn || (duel.oppAttackLockTurns || 0) > 0;
  if (!isFirstTurnOppNoAtk && (duel.oppAttackLockTurns || 0) > 0) {
    setDuelLog(`🛡️ Ataques rivais bloqueados! (${duel.oppAttackLockTurns} turno(s) restante(s))`);
    renderDuelBoard();
    await wait(360);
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
      if (Number(aiMon.card.id) === 21417692 && duel.oppLP <= 2500 && getDynamicAtk(aiMon, 'opp') < duel.plrLP) {
        continue;
      }
      if (typeof checkBeforeMonsterAttack === 'function') {
        const pre = checkBeforeMonsterAttack(aiMon, 'opp', null);
        if (pre.blocked) continue;
        if (checkDuelEnd()) { if (duel) duel.busy = false; return; }
      }
      if (checkReactiveTraps('ON_ATTACK', 'opp', aiIdx)) {
        if (typeof DuelVFX !== 'undefined' && DuelVFX.flushPendingTrapFx) await DuelVFX.flushPendingTrapFx();
        if (!duel) return;
        aiLogs.push(document.getElementById('duel-log-line').textContent);
        renderDuelBoard();
        await wait(380);
        break;
      } else if (typeof DuelVFX !== 'undefined' && typeof DuelVFX.hasPendingTrapFx === 'function' && DuelVFX.hasPendingTrapFx()) {
        await DuelVFX.flushPendingTrapFx();
        if (!duel) return;
        renderDuelBoard();
        if (checkDuelEnd()) { if (duel) duel.busy = false; return; }
        if (!duel.oppMon[aiIdx]) continue;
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
        if (Number(aiMon.card.id) === 21417692 && duel.oppLP <= 2500 && (chosen.m.pos !== 'ATK' || (chosen.effAtk - chosen.defVal) < duel.plrLP)) {
          continue;
        }
        if (typeof checkBeforeMonsterAttack === 'function') {
          const pre = checkBeforeMonsterAttack(aiMon, 'opp', chosen.i);
          if (pre.blocked) continue;
          if (checkDuelEnd()) { if (duel) duel.busy = false; return; }
        }
        if (checkReactiveTraps('ON_ATTACK', 'opp', aiIdx)) {
          if (typeof DuelVFX !== 'undefined' && DuelVFX.flushPendingTrapFx) await DuelVFX.flushPendingTrapFx();
          if (!duel) return;
          aiLogs.push(document.getElementById('duel-log-line').textContent);
          renderDuelBoard();
          await wait(380);
          break;
        } else if (typeof DuelVFX !== 'undefined' && typeof DuelVFX.hasPendingTrapFx === 'function' && DuelVFX.hasPendingTrapFx()) {
          await DuelVFX.flushPendingTrapFx();
          if (!duel) return;
          renderDuelBoard();
          if (checkDuelEnd()) { if (duel) duel.busy = false; return; }
          if (!duel.oppMon[aiIdx]) continue;
        }
        const plrWasFacedown = Boolean(chosen.m.facedown);
        if (plrWasFacedown) {
          chosen.m.facedown = false;
          setDuelLog(`🔄 ${chosen.m.card.name} foi revelado (DEF ${chosen.defVal})!`);
          renderDuelBoard();
        }
        if (typeof applyPreDamageStepMonsterEffects === 'function') {
          applyPreDamageStepMonsterEffects(aiMon, 'opp', chosen.m, 'plr');
        }
        let aiAtkVal = getDynamicAtk(aiMon, 'opp');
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
          if (duel.metrics) duel.metrics.monstersDestroyedPlr = (duel.metrics.monstersDestroyedPlr || 0) + 1;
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
            applyFlipOrDefDestroyEffect(chosen.m, 'plr', plrWasFacedown);
          }
        } else if (aiAtkVal < chosen.defVal) {
          const recoil = chosen.defVal - aiAtkVal;
          duel.oppLP -= recoil;
          if (chosen.m.pos === 'ATK') {
            duel.oppGY.push(aiMon.card);
            duel.oppMon[aiIdx] = null;
            if (duel.metrics) {
              duel.metrics.monstersDestroyedOpp = (duel.metrics.monstersDestroyedOpp || 0) + 1;
              trackDuelCardPerf(chosen.m.card, { kills: 1, damage: recoil });
            }
            atkDead = true;
          } else if (plrWasFacedown) {
            applyFlipOrDefDestroyEffect(chosen.m, 'plr', plrWasFacedown);
          }
          setDuelLog(`Contra-ataque! Rival perdeu ${recoil} LP!`);
        } else if (plrWasFacedown && chosen.m.pos === 'DEF') {
          applyFlipOrDefDestroyEffect(chosen.m, 'plr', plrWasFacedown);
        }
        if (atkDead) {
          triggerBlackPendantBurn(aiMon, 'opp');
          if (typeof onMonsterSentFromFieldToGY === 'function') onMonsterSentFromFieldToGY(aiMon, 'opp');
        }
        if (defDead) {
          triggerBlackPendantBurn(chosen.m, 'plr');
          if (typeof onMonsterSentFromFieldToGY === 'function') onMonsterSentFromFieldToGY(chosen.m, 'plr');
        }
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
  if (!isFirstTurnOppNoAtk && (duel.oppAttackLockTurns || 0) > 0) {
    duel.oppAttackLockTurns--;
    if (duel.oppAttackLockTurns === 0 && typeof DuelVFX !== 'undefined' && typeof DuelVFX.playSwordsDissolve === 'function') {
      await DuelVFX.playSwordsDissolve('row-opp-mon');
      if (!duel) return;
    }
  }
  if ((duel.plrAttackLockTurns || 0) > 0) {
    duel.plrAttackLockTurns--;
    if (duel.plrAttackLockTurns === 0 && typeof DuelVFX !== 'undefined' && typeof DuelVFX.playSwordsDissolve === 'function') {
      await DuelVFX.playSwordsDissolve('row-plr-mon');
      if (!duel) return;
    }
  }

  duel.turn++;
  duel.isPlayerTurn = true;
  duel.phase = 'M1';
  duel.busy = false;
  duel.normalSummonUsed = false;
  duel.oppNormalSummonUsed = false;
  duel.auxSummonUsed = false;
  duel.oppAuxSummonUsed = false;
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
    const drawnCard = duel.plrDeck.shift();
    duel.plrHand.push(drawnCard);
    if (typeof DuelVFX !== 'undefined' && typeof DuelVFX.playDrawCard === 'function') {
      DuelVFX.playDrawCard('plr', drawnCard);
    } else if (typeof DuelVFX !== 'undefined' && DuelVFX.sfx && typeof DuelVFX.sfx.draw === 'function') {
      DuelVFX.sfx.draw();
    }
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

function trackDuelCardPerf(card, opts = {}) {
  if (!duel || !card || !card.id) return;
  if (!duel.metrics) duel.metrics = {};
  if (!duel.metrics.cardPerf || typeof duel.metrics.cardPerf !== 'object') duel.metrics.cardPerf = {};
  const id = String(card.id);
  const entry = duel.metrics.cardPerf[id] || {
    card,
    plays: 0,
    kills: 0,
    damage: 0,
    score: 0,
    tag: ''
  };
  entry.card = card;
  entry.plays += Number(opts.plays) || 0;
  entry.kills += Number(opts.kills) || 0;
  entry.damage += Math.max(0, Number(opts.damage) || 0);
  entry.score += (Number(opts.plays) || 0) * 8 + (Number(opts.kills) || 0) * 32 + Math.round((Math.max(0, Number(opts.damage) || 0)) / 100) + (Number(opts.bonus) || 0);
  if (opts.tag) entry.tag = opts.tag;
  duel.metrics.cardPerf[id] = entry;
}

function pickDuelMvpCard(curDuel) {
  if (!curDuel) return null;
  const perf = (curDuel.metrics && curDuel.metrics.cardPerf) ? Object.values(curDuel.metrics.cardPerf) : [];
  let best = null;
  if (perf.length) {
    perf.sort((a, b) => (b.score || 0) - (a.score || 0) || (b.damage || 0) - (a.damage || 0) || (b.kills || 0) - (a.kills || 0));
    best = perf[0];
  }
  if (!best || !best.card) {
    const candidates = [
      ...(Array.isArray(curDuel.plrMon) ? curDuel.plrMon.filter(Boolean).map(m => m.card) : []),
      ...(Array.isArray(curDuel.plrGY) ? curDuel.plrGY.filter(Boolean) : []),
      ...(Array.isArray(curDuel.plrHand) ? curDuel.plrHand.filter(Boolean) : [])
    ].filter(Boolean);
    if (!candidates.length) return null;
    candidates.sort((a, b) => (Number(b.atk) || 0) - (Number(a.atk) || 0));
    return {
      card: candidates[0],
      reason: 'Carta mais forte em campo'
    };
  }
  const parts = [];
  if (best.kills > 0) parts.push(`${best.kills} ${best.kills === 1 ? 'abate' : 'abates'}`);
  if (best.damage > 0) parts.push(`${best.damage.toLocaleString('pt-BR')} de dano`);
  if (best.tag && !parts.some(p => p.toLowerCase().includes(best.tag.toLowerCase()))) parts.push(best.tag);
  return {
    card: best.card,
    reason: parts.length ? parts.join(' • ') : 'Destaque do duelo'
  };
}

function computeFmDuelRank(didWin, snap = {}) {
  const turns = Math.max(1, Number(snap.turn) || 1);
  const lpLeft = Math.max(0, Number(snap.plrLP) || 0);
  const endReason = String(snap.endReason || '');
  const m = snap.metrics || {};
  const destroyed = Math.max(0, Number(m.monstersDestroyedOpp) || 0);
  const stUsed = Math.max(0, (Number(m.spellsUsed) || 0) + (Number(m.trapsUsed) || 0));
  const fusions = Math.max(0, Number(m.fusionsRituals) || 0);

  const isExodia = /exodia/i.test(endReason);
  const isSurrender = /desistiu/i.test(endReason);

  if (!didWin) {
    return { grade: 'C', code: 'C', label: isSurrender ? 'Desistência' : 'Derrota' };
  }

  if (isExodia) {
    return { grade: 'S', code: 'S', label: 'Exodia Proibido' };
  }

  let score = 50;
  if (turns <= 4) score += 28;
  else if (turns <= 7) score += 20;
  else if (turns <= 11) score += 12;
  else if (turns <= 16) score += 5;
  else score -= 8;

  if (lpLeft >= 8000) score += 24;
  else if (lpLeft >= 6000) score += 16;
  else if (lpLeft >= 4000) score += 8;
  else if (lpLeft < 1500) score -= 6;

  score += Math.min(18, destroyed * 4);
  score += Math.min(14, stUsed * 2 + fusions * 5);

  if (score >= 88) return { grade: 'S', code: 'S', label: 'Supremo' };
  if (score >= 70) return { grade: 'A', code: 'A', label: 'Excelente' };
  if (score >= 52) return { grade: 'B', code: 'B', label: 'Sólido' };
  return { grade: 'C', code: 'C', label: 'Vitória' };
}

function getDuelResultModeLabel(mode) {
  if (mode === 'campaign') return 'TORNEIO MUNDIAL';
  if (mode === 'ranked') return 'RANQUEADA';
  if (mode === 'pvp') return 'DUELO PvP';
  if (mode === 'cafe_boss' || mode === 'challenge' || mode === 'challenges') return 'CAFÉ DOS DUELISTAS';
  if (mode === 'tutorial') return 'DUELO TUTORIAL';
  return 'RESULTADO DO DUELO';
}

function showDuelResultScreen(opts = {}) {
  const overlay = document.getElementById('duel-result-overlay');
  if (!overlay) {
    if (typeof showFmDialog === 'function') {
      showFmDialog(opts.didWin ? '🏆 VITÓRIA NO DUELO!' : '💀 DERROTA', (opts.dropCard ? `Carta recebida: ${opts.dropCard.name}` : '') || (opts.notes || []).join('\n') || (opts.endReason || ''), {
        titleColor: opts.didWin ? '#4ade80' : '#f87171',
        dropCard: opts.dropCard || null
      });
    }
    return;
  }

  if (window._duelResultTimers && Array.isArray(window._duelResultTimers)) {
    window._duelResultTimers.forEach(t => clearTimeout(t));
  }
  window._duelResultTimers = [];
  window._duelResultOnClose = typeof opts.onClose === 'function' ? opts.onClose : null;

  const didWin = Boolean(opts.didWin);
  const cardEl = document.getElementById('duel-result-card');
  if (cardEl) {
    cardEl.classList.toggle('is-win', didWin);
    cardEl.classList.toggle('is-loss', !didWin);
    cardEl.scrollTop = 0;
  }

  const modeEl = document.getElementById('duel-result-mode');
  const titleEl = document.getElementById('duel-result-title');
  const oppImgEl = document.getElementById('duel-result-opp-img');
  const oppNameEl = document.getElementById('duel-result-opp-name');
  const oppMetaEl = document.getElementById('duel-result-opp-meta');
  const rankBox = document.getElementById('duel-result-rank-box');
  const rankEl = document.getElementById('duel-result-rank');
  const rankSubEl = document.getElementById('duel-result-rank-sub');
  const statsEl = document.getElementById('duel-result-stats');
  const rewardsEl = document.getElementById('duel-result-rewards');
  const recBox = document.getElementById('duel-result-received-box');
  const recKicker = document.getElementById('duel-result-received-kicker');
  const recName = document.getElementById('duel-result-received-name');
  const mvpSection = document.getElementById('duel-result-mvp-section');
  const mvpCardEl = document.getElementById('duel-result-mvp-card');
  const mvpNameEl = document.getElementById('duel-result-mvp-name');
  const mvpRarityEl = document.getElementById('duel-result-mvp-rarity');
  const mvpReasonEl = document.getElementById('duel-result-mvp-reason');

  if (modeEl) modeEl.textContent = getDuelResultModeLabel(opts.mode);
  if (titleEl) titleEl.textContent = didWin ? 'VITÓRIA NO DUELO' : 'DERROTA';
  if (oppImgEl) oppImgEl.src = opts.oppPortrait || 'assets/bosses/boss_0.png';
  if (oppNameEl) oppNameEl.textContent = String(opts.oppName || 'ADVERSÁRIO').toUpperCase();
  if (oppMetaEl) oppMetaEl.textContent = opts.oppMeta || getDuelResultModeLabel(opts.mode);

  const rank = computeFmDuelRank(didWin, opts);
  if (rankBox) {
    rankBox.className = `duel-result-rank-box rank-${rank.grade}`;
    void rankBox.offsetWidth;
    rankBox.classList.add('animate-slam');
  }
  if (rankEl) rankEl.textContent = rank.code;
  if (rankSubEl) rankSubEl.textContent = rank.label;

  const m = opts.metrics || {};
  const statRows = [
    { lbl: 'TURNOS', val: Math.max(1, Number(opts.turn) || 1) },
    { lbl: 'CARTAS USADAS', val: Math.max(0, Number(m.cardsUsed) || 0) },
    { lbl: 'DESTR. (RIVAL)', val: Math.max(0, Number(m.monstersDestroyedOpp) || 0) },
    { lbl: 'DESTR. (SEUS)', val: Math.max(0, Number(m.monstersDestroyedPlr) || 0), loss: true },
    { lbl: 'MAGIAS USADAS', val: Math.max(0, Number(m.spellsUsed) || 0) },
    { lbl: 'ARMADILHAS', val: Math.max(0, Number(m.trapsUsed) || 0) }
  ];
  if (statsEl) {
    statsEl.innerHTML = statRows.map(st => `
      <div class="duel-result-stat-row${st.loss ? ' is-loss-stat' : ''}">
        <span class="duel-result-stat-label">${st.lbl}</span>
        <span class="duel-result-stat-val">${st.val}</span>
      </div>
    `).join('');
  }

  const pills = [];
  if (Number(opts.gold) > 0) pills.push(`<span class="duel-result-reward-pill">🪙 +${Math.round(opts.gold).toLocaleString('pt-BR')} G</span>`);
  if (Number(opts.dust) > 0) pills.push(`<span class="duel-result-reward-pill" style="color:#d8b4fe; border-color:rgba(192,132,252,0.65);">✨ +${Math.round(opts.dust).toLocaleString('pt-BR')} Frag.</span>`);
  if (Number(opts.xp) > 0) pills.push(`<span class="duel-result-reward-pill" style="color:#7dd3fc; border-color:rgba(56,189,248,0.65);">★ +${Math.round(opts.xp)} XP</span>`);
  if (Number(opts.packs) > 0) pills.push(`<span class="duel-result-reward-pill" style="color:#86efac; border-color:rgba(74,222,128,0.65);">📦 +${Math.round(opts.packs)} Booster(s)</span>`);
  if (rewardsEl) {
    rewardsEl.innerHTML = pills.join('');
    rewardsEl.style.display = pills.length ? 'flex' : 'none';
  }

  // Caixa central: exibe SOMENTE o nome da carta recebida (ou aviso curto de promoção/marco se não houver carta)
  const dropCard = opts.dropCard || null;
  const notes = Array.isArray(opts.notes) ? opts.notes.filter(Boolean) : [];
  if (recBox && recKicker && recName) {
    if (dropCard && dropCard.name) {
      recBox.style.display = 'flex';
      recKicker.textContent = 'CARTA RECEBIDA';
      recName.textContent = dropCard.name;
    } else if (notes.length) {
      recBox.style.display = 'flex';
      recKicker.textContent = didWin ? 'DESTAQUE' : 'STATUS';
      recName.textContent = notes[0];
    } else {
      recBox.style.display = 'none';
      recName.textContent = '';
    }
  }

  // Carta em Destaque (MVP do duelo)
  const mvp = opts.mvp && opts.mvp.card ? opts.mvp : (dropCard ? { card: dropCard, reason: 'Carta conquistada neste duelo' } : null);
  if (mvpSection) {
    if (mvp && mvp.card) {
      mvpSection.style.display = 'flex';
      mvpSection.classList.remove('animate-reveal');
      void mvpSection.offsetWidth;
      mvpSection.classList.add('animate-reveal');
      if (mvpCardEl) {
        if (typeof buildAnimeCardHtml === 'function') {
          mvpCardEl.innerHTML = buildAnimeCardHtml(mvp.card, { mode: 'collection' });
        } else {
          mvpCardEl.innerHTML = `<img src="${getCardArtUrl(mvp.card.id)}" alt="" style="width:100%; border:1.5px solid #f3c85c; display:block;" />`;
        }
      }
      if (mvpNameEl) mvpNameEl.textContent = mvp.card.name || 'Carta';
      if (mvpRarityEl) {
        const rCfg = (typeof RARITY_CONFIG !== 'undefined' && RARITY_CONFIG[mvp.card.rarity]) ? RARITY_CONFIG[mvp.card.rarity] : null;
        mvpRarityEl.textContent = mvp.card.rarity || 'Rara';
        mvpRarityEl.style.color = (rCfg && rCfg.tagColor) ? rCfg.tagColor : '#93c5fd';
      }
      if (mvpReasonEl) mvpReasonEl.textContent = mvp.reason || 'Melhor desempenho no duelo';
    } else {
      mvpSection.style.display = 'none';
      if (mvpCardEl) mvpCardEl.innerHTML = '';
    }
  }

  overlay.classList.add('open');

  // Áudio sincronizado com a tela de resultado (jingle de vitória/derrota sem sobrepor BGM)
  if (typeof AudioEngine !== 'undefined' && typeof AudioEngine.playResultAudio === 'function') {
    AudioEngine.playResultAudio(didWin, () => {
      if (typeof DuelVFX !== 'undefined' && DuelVFX.sfx) {
        if (didWin && typeof DuelVFX.sfx.victory === 'function') DuelVFX.sfx.victory();
        else if (!didWin && typeof DuelVFX.sfx.defeat === 'function') DuelVFX.sfx.defeat();
      }
    });
  } else if (typeof AudioEngine !== 'undefined' && typeof AudioEngine.playTrack === 'function') {
    AudioEngine.playTrack(didWin ? 'resultWin' : 'resultLoss');
  }
}

function closeDuelResultScreen() {
  const overlay = document.getElementById('duel-result-overlay');
  if (overlay) overlay.classList.remove('open');
  if (window._duelResultTimers && Array.isArray(window._duelResultTimers)) {
    window._duelResultTimers.forEach(t => clearTimeout(t));
    window._duelResultTimers = [];
  }
  if (typeof AudioEngine !== 'undefined') {
    if (typeof AudioEngine.stopJingle === 'function') AudioEngine.stopJingle();
    if (typeof AudioEngine.resumeContextTrack === 'function') AudioEngine.resumeContextTrack();
  }
  const cb = window._duelResultOnClose;
  window._duelResultOnClose = null;
  if (typeof cb === 'function') cb();
}

function getDuelResultSnapshot(curDuel) {
  const oppNameEl = document.getElementById('duel-opp-name');
  const oppImgEl = document.getElementById('duel-opp-portrait');
  const totalStages = (typeof CAMPAIGN_BOSSES !== 'undefined' && Array.isArray(CAMPAIGN_BOSSES)) ? CAMPAIGN_BOSSES.length : 11;
  const tierName = (typeof RANKED_TIERS !== 'undefined' && RANKED_TIERS[state.rankedTierIdx]) ? RANKED_TIERS[state.rankedTierIdx] : 'BRONZE';

  let oppMeta = getDuelResultModeLabel(curDuel.mode);
  if (curDuel.mode === 'campaign' && curDuel.boss) {
    const stageNum = Math.min(totalStages, Math.max(1, (Number(curDuel.boss.id) || 0) + 1));
    const stageTag = stageNum === totalStages ? 'FINAL' : (stageNum === totalStages - 1 ? 'SEMIFINAL' : 'TORNEIO');
    oppMeta = `FASE ${stageNum}/${totalStages} • ${stageTag}`;
  } else if (curDuel.mode === 'ranked') {
    oppMeta = `ELO: ${tierName}`;
  } else if (curDuel.mode === 'cafe_boss') {
    oppMeta = 'REVANCHE NO CAFÉ';
  } else if (curDuel.mode === 'challenge' || curDuel.mode === 'challenges') {
    oppMeta = 'DESAFIO DO CAFÉ';
  } else if (curDuel.mode === 'tutorial') {
    oppMeta = 'TREINO COM YUGI';
  }

  const oppName = curDuel.mode === 'tutorial'
    ? 'YUGI MUTO (TREINO)'
    : curDuel.challenge
      ? curDuel.challenge.name
      : curDuel.boss ? curDuel.boss.name : (oppNameEl ? oppNameEl.textContent : `RIVAL ${tierName}`);
  const oppPortrait = curDuel.mode === 'tutorial'
    ? 'assets/icons/yugi_muto_guide.png'
    : (curDuel.challenge && curDuel.challenge.portrait)
      ? curDuel.challenge.portrait
      : (curDuel.boss && curDuel.boss.avatar)
        ? curDuel.boss.avatar
        : (oppImgEl && oppImgEl.getAttribute('src')) || 'assets/bosses/boss_0.png';

  return {
    mode: curDuel.mode,
    oppName,
    oppMeta,
    oppPortrait,
    endReason: curDuel.endReason || '',
    turn: Math.max(1, Number(curDuel.turn) || 1),
    plrLP: Math.max(0, Number(curDuel.plrLP) || 0),
    deckLeft: Array.isArray(curDuel.plrDeck) ? curDuel.plrDeck.length : 0,
    mvp: pickDuelMvpCard(curDuel),
    metrics: curDuel.metrics ? { ...curDuel.metrics } : {
      cardsUsed: 0,
      monstersDestroyedOpp: 0,
      monstersDestroyedPlr: 0,
      spellsUsed: 0,
      trapsUsed: 0,
      fusionsRituals: 0,
      directHits: 0
    }
  };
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
    if (typeof DuelVFX !== 'undefined' && typeof DuelVFX.resetVisuals === 'function') DuelVFX.resetVisuals();
    const isTutorialDuel = duel.mode === 'tutorial';
    let gainedXp = 0;
    let gainedDust = 0;
    let gainedPacks = 0;
    let promotedChampion = false;
    const notes = [];
    if (!isTutorialDuel) {
      state.stats.duelsWon++;
      if (typeof recordDuelModeStat === 'function') {
        const mk = (duel.mode === 'challenges' || duel.mode === 'challenge' || duel.mode === 'cafe_boss')
          ? 'training'
          : (duel.mode === 'ranked' || duel.mode === 'pvp' ? 'pvp' : 'tournament');
        recordDuelModeStat(mk, true);
      }
      let baseWinXp = 25;
      if (duel.mode === 'ranked') {
        baseWinXp = 25 + (Number(state.rankedTierIdx) || 0) * 4;
      } else if (duel.mode === 'campaign') {
        const winDiffKey = (duel.difficulty && typeof TOURNAMENT_DIFFICULTIES !== 'undefined' && TOURNAMENT_DIFFICULTIES[duel.difficulty])
          ? duel.difficulty
          : (typeof activeTournamentDifficulty === 'string' && typeof TOURNAMENT_DIFFICULTIES !== 'undefined' && TOURNAMENT_DIFFICULTIES[activeTournamentDifficulty]
            ? activeTournamentDifficulty
            : 'normal');
        baseWinXp = winDiffKey === 'legend' ? 55 : (winDiffKey === 'hard' ? 42 : 30);
      } else if (duel.mode === 'pvp') {
        baseWinXp = 30;
      }
      if (typeof addDuelistXp === 'function') gainedXp += Number(addDuelistXp(baseWinXp)) || baseWinXp;
      if (typeof recordMissionProgress === 'function') recordMissionProgress('duelsWon', 1);
    }
    let reward = isTutorialDuel ? 0 : 200;
    let dropCard = null;

    if (isTutorialDuel) {
      if (!state.tutorialDuelCleared) {
        state.tutorialDuelCleared = true;
        reward = 150;
        if (typeof addDuelistXp === 'function') gainedXp += Number(addDuelistXp(25)) || 25;
        notes.push('🎓 Duelo Tutorial concluído! Bônus único de boas-vindas!');
      } else {
        reward = 0;
        notes.push('🎓 Treino do Tutorial concluído! (Sem recompensa repetida)');
      }
    } else if (duel.mode === 'campaign' && duel.boss) {
      if (duel.boss.portrait && typeof unlockDuelistAvatar === 'function' && unlockDuelistAvatar(duel.boss.portrait)) {
        notes.push(`Avatar desbloqueado: ${duel.boss.name}`);
      }
      const diffKey = (duel.difficulty && typeof TOURNAMENT_DIFFICULTIES !== 'undefined' && TOURNAMENT_DIFFICULTIES[duel.difficulty])
        ? duel.difficulty
        : (typeof activeTournamentDifficulty === 'string' && typeof TOURNAMENT_DIFFICULTIES !== 'undefined' && TOURNAMENT_DIFFICULTIES[activeTournamentDifficulty]
          ? activeTournamentDifficulty
          : 'normal');
      const diffCfg = (typeof TOURNAMENT_DIFFICULTIES !== 'undefined' && TOURNAMENT_DIFFICULTIES[diffKey])
        ? TOURNAMENT_DIFFICULTIES[diffKey]
        : { title: 'Normal', rewardMult: 1, championBonus: { packs: 1, dust: 200, xp: 150 } };
      if (!state.campaignFirstClear) state.campaignFirstClear = {};
      if (!state.tournamentDiffClears || typeof state.tournamentDiffClears !== 'object') {
        state.tournamentDiffClears = { normal: {}, hard: {}, legend: {} };
      }
      if (!state.tournamentDiffClears[diffKey] || typeof state.tournamentDiffClears[diffKey] !== 'object') {
        state.tournamentDiffClears[diffKey] = {};
      }
      if (!state.tournamentChampionClaimed || typeof state.tournamentChampionClaimed !== 'object') {
        state.tournamentChampionClaimed = {};
      }
      const isFirstEverBoss = !state.campaignFirstClear[duel.boss.id];
      const isFirstForDiff = !state.tournamentDiffClears[diffKey][duel.boss.id];
      if (isFirstEverBoss && typeof MILLENNIUM_RELICS !== 'undefined') {
        const earnedRelic = MILLENNIUM_RELICS.find(r => r.bossId === duel.boss.id);
        if (earnedRelic) notes.push(`✨ RELÍQUIA DO MILÊNIO: ${earnedRelic.name.toUpperCase()}!`);
      }
      const rw = (typeof getTournamentBossReward === 'function')
        ? getTournamentBossReward(duel.boss, diffKey, isFirstForDiff)
        : { gold: Math.round((duel.boss.reward || 250) * (diffCfg.rewardMult || 1) * (isFirstForDiff ? 1 : 0.35)), dust: Math.round((duel.boss.dustReward || 25) * (diffCfg.rewardMult || 1) * (isFirstForDiff ? 1 : 0.35)) };
      reward = rw.gold;
      state.campaignFirstClear[duel.boss.id] = true;
      state.tournamentDiffClears[diffKey][duel.boss.id] = true;
      notes.push(isFirstForDiff ? `★ 1ª Vitória (${diffCfg.title})!` : `★ Revanche (${diffCfg.title})!`);

      const tourDust = typeof applyDustLevelBonus === 'function' ? applyDustLevelBonus(rw.dust) : rw.dust;
      state.fusionDust = (Number(state.fusionDust) || 0) + tourDust;
      gainedDust += tourDust;

      // Boss Card Drop: 100% na 1ª vitória da dificuldade, 25% nas revanches
      const dropChance = isFirstForDiff ? 1.0 : (typeof TOURNAMENT_REPLAY_DROP_CHANCE !== 'undefined' ? TOURNAMENT_REPLAY_DROP_CHANCE : 0.25);
      if (duel.boss.aceIds && duel.boss.aceIds.length && Math.random() < dropChance) {
        const dropId = duel.boss.aceIds[Math.floor(Math.random() * duel.boss.aceIds.length)];
        const found = cardPool.find(c => c.id === dropId);
        if (found) {
          dropCard = found;
          state.owned[found.id] = (state.owned[found.id] || 0) + 1;
          recordCardAcquisition(found);
        }
      }

      if (!state.tournamentStageByDiff || typeof state.tournamentStageByDiff !== 'object') {
        state.tournamentStageByDiff = { normal: Number(state.campaignUnlocked) || 0, hard: 0, legend: 0 };
      }
      state.tournamentStageByDiff[diffKey] = Math.min(CAMPAIGN_BOSSES.length, Number(duel.boss.id) + 1);
      if (duel.boss.id === CAMPAIGN_BOSSES.length - 1) {
        state.campaignClearedFinal = true;
        if (!state.tournamentSeasonCleared) state.tournamentSeasonCleared = {};
        if (typeof getCurrentSeasonKey === 'function') {
          state.tournamentSeasonCleared[getCurrentSeasonKey()] = true;
        }
        if (!state.tournamentChampionClaimed[diffKey]) {
          state.tournamentChampionClaimed[diffKey] = true;
          const bonus = diffCfg.championBonus || { packs: 1, dust: 200, xp: 150 };
          if (typeof addFreePacks === 'function') {
            addFreePacks(bonus.packs);
          } else {
            state.freePacksLeft = (state.freePacksLeft || 0) + bonus.packs;
          }
          gainedPacks += bonus.packs;
          const champDust = typeof applyDustLevelBonus === 'function' ? applyDustLevelBonus(bonus.dust) : bonus.dust;
          state.fusionDust = (Number(state.fusionDust) || 0) + champDust;
          gainedDust += champDust;
          if (typeof addDuelistXp === 'function') gainedXp += Number(addDuelistXp(bonus.xp)) || bonus.xp;
          notes.push(`🏆 CAMPEÃO (${diffCfg.title.toUpperCase()})! +${bonus.packs} Booster${bonus.packs > 1 ? 's' : ''} · +${champDust} Frag. · +${bonus.xp} XP!`);
        } else {
          const dBonus = diffCfg.dailyClearBonus || { packs: 1, xp: 80 };
          if (typeof addFreePacks === 'function') {
            addFreePacks(dBonus.packs);
          } else {
            state.freePacksLeft = (state.freePacksLeft || 0) + dBonus.packs;
          }
          gainedPacks += dBonus.packs;
          if (typeof addDuelistXp === 'function') gainedXp += Number(addDuelistXp(dBonus.xp)) || dBonus.xp;
          notes.push(`🏆 TORNEIO CONCLUÍDO (${diffCfg.title.toUpperCase()})! +${dBonus.packs} Booster · +${dBonus.xp} XP!`);
        }
      }
      state.campaignUnlocked = Math.max(Number(state.campaignUnlocked) || 0, Math.min(CAMPAIGN_BOSSES.length - 1, Number(duel.boss.id) + 1));
    } else if (duel.mode === 'cafe_boss' && duel.boss) {
      reward = Math.min(360, Math.round(duel.boss.reward * 0.45) + 100);
      notes.push(`☕ Revanche no Café contra ${duel.boss.name} vencida!`);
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
          gainedPacks += ch.rewardPacks;
          notes.push('★ 1ª Vitória no Desafio!');
        } else {
          notes.push('★ 1ª Vitória no Desafio!');
        }
      } else {
        reward = 220;
        notes.push('Desafio repetido concluído!');
      }
    } else if (duel.mode === 'ranked') {
      reward = 300;
      const baseRankedDust = 40 + (Number(state.rankedTierIdx) || 0) * 15;
      const rankedDust = typeof applyDustLevelBonus === 'function' ? applyDustLevelBonus(baseRankedDust) : baseRankedDust;
      state.fusionDust = (Number(state.fusionDust) || 0) + rankedDust;
      gainedDust += rankedDust;
      state.rankedWinStreak = Math.max(0, Number(state.rankedWinStreak) || 0) + 1;
      state.rankedLossStreak = 0;
      if (state.rankedWinStreak >= 5) {
        state.rankedWinStreak = 0;
        if (state.rankedTierIdx < RANKED_TIERS.length - 1) {
          state.rankedTierIdx++;
          notes.push(`⬆ PROMOVIDO para ${RANKED_TIERS[state.rankedTierIdx]}!`);
          const reqIdx = typeof TOURNAMENT_REQUIRED_RANK_IDX !== 'undefined' ? TOURNAMENT_REQUIRED_RANK_IDX : 5;
          if (state.rankedTierIdx >= reqIdx && !state.championInvited) {
            state.championInvited = true;
            promotedChampion = true;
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
    const snap = getDuelResultSnapshot(duel);
    state.coins += reward;
    state.stats.goldEarned += reward;
    saveState();
    updateHUD();
    duel = null;
    renderArenaHub();
    showDuelResultScreen({
      didWin: true,
      ...snap,
      gold: reward,
      dust: gainedDust,
      xp: gainedXp,
      packs: gainedPacks,
      notes,
      dropCard,
      onClose: promotedChampion
        ? () => { if (typeof showChampionTournamentInviteModal === 'function') showChampionTournamentInviteModal(); }
        : null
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
    if (typeof DuelVFX !== 'undefined' && typeof DuelVFX.resetVisuals === 'function') DuelVFX.resetVisuals();
    state.stats.duelsLost++;
    if (typeof recordDuelModeStat === 'function') {
      const mk = (duel.mode === 'challenges' || duel.mode === 'challenge' || duel.mode === 'cafe_boss')
        ? 'training'
        : (duel.mode === 'ranked' || duel.mode === 'pvp' ? 'pvp' : 'tournament');
      recordDuelModeStat(mk, false);
    }
    let gainedXp = 0;
    if (typeof addDuelistXp === 'function') gainedXp += Number(addDuelistXp(10)) || 10;
    const notes = [];
    if (duel.mode === 'campaign' && duel.boss && duel.boss.portrait && typeof unlockDuelistAvatar === 'function') {
      if (unlockDuelistAvatar(duel.boss.portrait)) {
        notes.push(`Avatar desbloqueado: ${duel.boss.name}`);
      }
    }
    if (duel.mode === 'ranked') {
      const curPts = Math.max(0, Number(state.rankedWinStreak) || 0);
      if (curPts > 0) {
        state.rankedWinStreak = curPts - 1;
        state.rankedLossStreak = 0;
        notes.push(`Pontos na liga: ${state.rankedWinStreak} / 5 (-1)`);
      } else {
        state.rankedWinStreak = 0;
        state.rankedLossStreak = Math.max(0, Number(state.rankedLossStreak) || 0) + 1;
        if (state.rankedLossStreak >= 3) {
          state.rankedLossStreak = 0;
          if (state.rankedTierIdx > 0) {
            state.rankedTierIdx--;
            notes.push(`⬇ Rebaixado para ${RANKED_TIERS[state.rankedTierIdx]}.`);
          }
        }
      }
    }
    const snap = getDuelResultSnapshot(duel);
    saveState();
    updateHUD();
    duel = null;
    renderArenaHub();
    showDuelResultScreen({
      didWin: false,
      ...snap,
      gold: 0,
      dust: 0,
      xp: gainedXp,
      packs: 0,
      notes,
      dropCard: null
    });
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
    btn.onclick = async () => {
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
        duel.spellTrapUsed = true;
      } else if (source === 'st') {
        duel.plrST[sourceIdx] = null;
      }
      duel.plrGY.push(card);
      if (duel.metrics) {
        duel.metrics.cardsUsed = (duel.metrics.cardsUsed || 0) + 1;
        if (isCall) duel.metrics.trapsUsed = (duel.metrics.trapsUsed || 0) + 1;
        else duel.metrics.spellsUsed = (duel.metrics.spellsUsed || 0) + 1;
        trackDuelCardPerf(card, { plays: 1, bonus: 14, tag: 'Reviveu monstro' });
      }

      // Check opponent's Spell negation (Magic Jammer)
      if (!isCall && checkReactiveTraps('ON_SPELL', 'plr', 0, card)) {
        duel.busy = true;
        renderDuelBoard();
        if (typeof DuelVFX !== 'undefined' && DuelVFX.flushPendingTrapFx) await DuelVFX.flushPendingTrapFx();
        if (!duel) return;
        duel.busy = false;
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
        attacked: isFirstTurnAttackLocked('plr'),
        changedPos: false,
        atkMod: 0,
        defMod: 0,
        tempAtkMod: 0,
        tempDefMod: 0,
        equipCount: 0,
        facedown: false
      };
      enforceDragonCaptureJarOnSlot(duel.plrMon[slot]);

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
    if (isAcidTrap && !m.facedown) return;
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
      ? `${card.name}: nenhum monstro rival virado para baixo em campo!`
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
      if (duel.metrics) {
        duel.metrics.cardsUsed = (duel.metrics.cardsUsed || 0) + 1;
        duel.metrics.trapsUsed = (duel.metrics.trapsUsed || 0) + 1;
        trackDuelCardPerf(card, { plays: 1, bonus: 22, tag: 'Armadilha decisiva' });
      }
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
          if (duel.metrics) {
            duel.metrics.monstersDestroyedOpp = (duel.metrics.monstersDestroyedOpp || 0) + 1;
            trackDuelCardPerf(card, { kills: 1 });
          }
          triggerBlackPendantBurn(targetMon, 'opp');
          if (typeof onMonsterSentFromFieldToGY === 'function') onMonsterSentFromFieldToGY(targetMon, 'opp');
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
  50259460, // Versago the Destroyer
  30451366  // Mystical Sheep #1
]);

const FUSION_RECIPES = {
  // Fusões Lendárias FM5
  23995346: [89631139],           // Dragão Definitivo de Olhos Azuis
  90660762: [74677422, 64271667], // Dragão Negro Meteoro
  11901678: [70781052, 74677422], // Dragão Caveira Negro
  54752875: [31786629],           // Dragão do Trovão de Duas Cabeças
  66889139: [6368038, 28279543],  // Gaia, o Matador de Dragões
  41462083: [71625222, 88819587], // Dragão Milenar
  99551425: [8471389, 11384280],  // Tanque do Labirinto
  94566432: [87796900, 20315854], // Kaiser Dragon
  46696593: [75582395, 10202894], // Pássaro-solar Carmesin
  86164529: [20315854, 17968114, 86100785], // Aqua Dragon
  16507828: [94119974, 38289717], // Braquio-raidus
  74703140: [41396436, 7805359],  // Águia Punida
  94905343: [5053103, 68516705],  // Centauro Furioso
  9653271:  [86088138, 21817254], // Ataque Kaminari
  95144193: [60802233, 52584282], // Kwagar Hércules
  35752363: [62403074, 71407486], // Pardal Vermillion
  33691040: [42348802, 2830619],  // Prágtico
  8327462:  [3170832, 732302],    // Pássaro Crânio
  9293977:  [29172562, 55444629], // Dragão de Metal
  89112729: [70138455, 94119974], // Ciber Saurus
  95952802: [90357090, 43500484], // Lobo Flor
  17881964: [53293545, 75356564], // Dragão do Fogo Negro
  59036972: [72842870, 92944626], // Mavelus
  37421579: [36121917, 96851799], // Charubin, O Cavaleiro do Fogo
  1641882:  [38142739, 83464209], // Fusionista
  // Fusões Clássicas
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
  41182875: { targetId: 26932788, requiredAny: [] }, // Pacto com o Besouro Javelin -> Besouro da Lança
  54539105: { targetId: 33951077, requiredAny: [] }  // Ritual do Leão-de-Guerra -> Super Leão-de-Guerra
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

async function executeSpecialSummonFromPool({ spellCard, source, sourceIdx, targetItem, chosenMaterials, kindLabel }) {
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
  if (duel.metrics) {
    duel.metrics.cardsUsed = (duel.metrics.cardsUsed || 0) + 1;
    duel.metrics.spellsUsed = (duel.metrics.spellsUsed || 0) + 1;
    duel.metrics.fusionsRituals = (duel.metrics.fusionsRituals || 0) + 1;
    trackDuelCardPerf(spellCard, { plays: 1, bonus: 15, tag: 'Fusão / Ritual' });
    if (targetItem && targetItem.card) {
      trackDuelCardPerf(targetItem.card, { plays: 1, bonus: 35, tag: 'Invocação Especial' });
    }
  }

  // Checa contra-armadilhas de Magia do rival (ex: Magic Jammer)
  if (checkReactiveTraps('ON_SPELL', 'plr', 0, spellCard)) {
    duel.busy = true;
    renderDuelBoard();
    if (typeof DuelVFX !== 'undefined' && DuelVFX.flushPendingTrapFx) await DuelVFX.flushPendingTrapFx();
    if (!duel) return;
    duel.busy = false;
    checkDuelEnd();
    renderDuelBoard();
    return;
  }

  // 2. Consome os materiais escolhidos (campo e/ou mão) para o Cemitério
  chosenMaterials.forEach(mat => {
    if (mat.loc === 'field' && duel.plrMon[mat.idx] && duel.plrMon[mat.idx].card === mat.card) {
      const mSlot = duel.plrMon[mat.idx];
      duel.plrGY.push(mSlot.card);
      duel.plrMon[mat.idx] = null;
      triggerBlackPendantBurn(mSlot, 'plr');
      if (typeof onMonsterSentFromFieldToGY === 'function') onMonsterSentFromFieldToGY(mSlot, 'plr');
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
    attacked: isFirstTurnAttackLocked('plr'),
    changedPos: false,
    atkMod: 0,
    defMod: 0,
    tempAtkMod: 0,
    tempDefMod: 0,
    equipCount: 0,
    facedown: false
  };
  enforceDragonCaptureJarOnSlot(duel.plrMon[slot]);

  duelFxSpellOrTrap(spellCard, false);
  duelFxSummon('plr', slot, targetItem.card);
  if (typeof DuelVFX !== 'undefined' && DuelVFX.sfx) DuelVFX.sfx.summon();
  const originTxt = targetItem.origin === 'deck' ? 'direto do Baralho' : 'da Mão';
  const matsTxt = chosenMaterials.map(m => m.card.name).join(' + ');
  setDuelLog(`✨ ${kindLabel}! ${targetItem.card.name} invocado ${originTxt} usando ${matsTxt}!`);
  renderDuelBoard();
  const summonTrapTriggered = checkReactiveTraps('ON_SUMMON', 'plr', slot);
  const summonTrapPending = typeof DuelVFX !== 'undefined' && typeof DuelVFX.hasPendingTrapFx === 'function' && DuelVFX.hasPendingTrapFx();
  if ((summonTrapTriggered || summonTrapPending) && typeof DuelVFX !== 'undefined' && DuelVFX.flushPendingTrapFx) {
    duel.busy = true;
    await DuelVFX.flushPendingTrapFx();
    if (!duel) return;
    duel.busy = false;
  }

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
