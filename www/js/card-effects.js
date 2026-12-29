'use strict';

function _isFirstTurnAttackLocked(side) {
  return Boolean(typeof duel !== 'undefined' && duel && duel.turn === 1 && duel.firstPlayer === side);
}

/* ============================================================================
   CARD-EFFECTS.JS — COBERTURA 100% DAS 188 MAGIAS E ARMADILHAS RESTANTES
   (Complementa EQUIP_SPELL_RULES, FIELD_SPELL_RULES e staples em duel.js)
   ============================================================================ */

const EXTENDED_REACTIVE_TRIGGERS = {
  // ON_ATTACK: ativadas automaticamente quando o oponente declara ataque
  ON_ATTACK: new Set([
    62279055, // Cilindro Mágico (Magic Cylinder)
    96355986, // Dardo Encantado (Enchanted Javelin)
    57882509, // Máscara da Fraqueza (Mask of Weakness)
    22359980, // Parede Espelhada (Mirror Wall)
    21598948, // Caixa Fada (Fairy Box)
    21597117, // Um Herói Aparece (A Hero Emerges)
    93599951, // Espírito Negro do Silêncio (Dark Spirit of the Silent)
    81210420, // Cartolas Mágicas (Magical Hats)
    5616412,  // Punho Destruidor (Destruction Punch)
    18605135, // Barreira Tornado (Tornado Wall)
    21558682, // Defensor da Geleia (Jam Defender)
    59560625, // Mudança (Shift)
    77754944, // Ruína Generalizada (Widespread Ruin)
    78977532, // Armadilha de Urso (Bear Trap)
    15361130  // Fio Invisível (Invisible Wire)
  ]),
  // ON_SUMMON: ativadas automaticamente quando o oponente invoca monstro
  ON_SUMMON: new Set([
    98069388, // Corneta Celestial (Horn of Heaven)
    41420027, // Julgamento Solene (Solemn Judgment)
    42578427, // Eatgaboon
    15083728, // Casa de Fita Adesiva (House of Adhesive Tape)
    78977532, // Armadilha de Urso (Bear Trap)
    15361130, // Fio Invisível (Invisible Wire)
    1248895,  // Cadeia da Destruição (Chain Destruction)
    57139487, // Desaparecimento em Cadeia (Chain Disappearance)
    58621589  // Sombra dos Olhos (Shadow of Eyes)
  ]),
  // ON_FLIP_SUMMON: ativadas quando o oponente vira um monstro para cima
  ON_FLIP_SUMMON: new Set([
    4149689   // Leque Goblin (Goblin Fan)
  ]),
  // ON_SPELL: contra-armadilhas que negam Magias do oponente
  ON_SPELL: new Set([
    77414722, // Bloqueador de Magia (Magic Jammer)
    59344077, // Drenagem Mágica (Magic Drain)
    58851034, // Selo Amaldiçoado da Magia Proibida
    61740673, // Ordem Imperial (Imperial Order)
    70344351, // Campo Riryoku (Riryoku Field)
    17653779, // Espelho de Mão do Anjo
    58607704, // Espelho de Mão do Demônio
    49251811, // Sonda Mística (Mystic Probe)
    12253117, // Supressão do Mundo (World Suppression)
    3027001   // Armadilha Falsa (Fake Trap)
  ])
};

function isExtendedReactiveTrap(card) {
  if (!card || !String(card.type || '').includes('Trap')) return false;
  const id = Number(card.id);
  return EXTENDED_REACTIVE_TRIGGERS.ON_ATTACK.has(id)
    || EXTENDED_REACTIVE_TRIGGERS.ON_SUMMON.has(id)
    || EXTENDED_REACTIVE_TRIGGERS.ON_FLIP_SUMMON.has(id)
    || EXTENDED_REACTIVE_TRIGGERS.ON_SPELL.has(id);
}

// Helper interno de contexto do duelo
function _fxCtx(side) {
  const isPlr = side === 'plr';
  const applyLP = (targetSide, delta) => {
    let v = delta;
    if (v > 0 && ((targetSide === 'plr' && duel.simochiOnPlr) || (targetSide === 'opp' && duel.simochiOnOpp))) {
      v = -v;
    }
    if (targetSide === 'plr') duel.plrLP += v;
    else duel.oppLP += v;
  };
  return {
    isPlr,
    ownMon: isPlr ? duel.plrMon : duel.oppMon,
    foeMon: isPlr ? duel.oppMon : duel.plrMon,
    ownST: isPlr ? duel.plrST : duel.oppST,
    foeST: isPlr ? duel.oppST : duel.plrST,
    ownHand: isPlr ? duel.plrHand : duel.oppHand,
    foeHand: isPlr ? duel.oppHand : duel.plrHand,
    ownDeck: isPlr ? duel.plrDeck : duel.oppDeck,
    foeDeck: isPlr ? duel.oppDeck : duel.plrDeck,
    ownGY: isPlr ? duel.plrGY : duel.oppGY,
    foeGY: isPlr ? duel.oppGY : duel.plrGY,
    addOwnLP: (v) => applyLP(isPlr ? 'plr' : 'opp', v),
    addFoeLP: (v) => applyLP(isPlr ? 'opp' : 'plr', v),
    getOwnLP: () => (isPlr ? duel.plrLP : duel.oppLP),
    getFoeLP: () => (isPlr ? duel.oppLP : duel.plrLP),
    ownSide: isPlr ? 'plr' : 'opp',
    foeSide: isPlr ? 'opp' : 'plr'
  };
}

function _strongestIdx(monArr, side, byDef = false) {
  let best = -1;
  let bestVal = -1;
  for (let i = 0; i < 3; i++) {
    if (!monArr[i]) continue;
    const v = byDef ? getDynamicDef(monArr[i]) : getDynamicAtk(monArr[i], side);
    if (v > bestVal) { bestVal = v; best = i; }
  }
  return best;
}

function _weakestIdx(monArr, side) {
  let best = -1;
  let bestVal = Infinity;
  for (let i = 0; i < 3; i++) {
    if (!monArr[i]) continue;
    const v = getDynamicAtk(monArr[i], side);
    if (v < bestVal) { bestVal = v; best = i; }
  }
  return best;
}

function _makeToken(name, atk, def, race, attr, level = 1) {
  return {
    id: 999000 + Math.floor(Math.random() * 900),
    name,
    nameEn: name,
    type: 'Normal Monster',
    atk,
    def,
    level,
    race,
    attribute: attr,
    rarity: 'Comum'
  };
}

function _summonRitualHelper(ctx, card, ritualName, minStars) {
  const handIdx = ctx.ownHand.findIndex(c => c.type.includes('Monster') && (c.type.includes('Ritual') || hasCardName(c, ritualName)));
  const deckIdx = handIdx === -1 ? ctx.ownDeck.findIndex(c => c.type.includes('Monster') && (c.type.includes('Ritual') || hasCardName(c, ritualName))) : -1;
  let ritualMon = null;
  if (handIdx !== -1) ritualMon = ctx.ownHand.splice(handIdx, 1)[0];
  else if (deckIdx !== -1) ritualMon = ctx.ownDeck.splice(deckIdx, 1)[0];

  if (!ritualMon) {
    // Mesmo sem o Ritual no deck, concede buff ritualístico se tiver monstro ou compra 1
    if (ctx.ownDeck.length > 0) {
      ctx.ownHand.push(ctx.ownDeck.shift());
      return `${card.name}: nenhum monstro Ritual disponível — comprou 1 carta!`;
    }
    return `${card.name}: nenhum monstro Ritual encontrado.`;
  }
  // Sacrifica 1 monstro mais fraco no campo (se houver) ou 1 monstro da mão
  const sacSlot = _weakestIdx(ctx.ownMon, ctx.ownSide);
  if (sacSlot !== -1) {
    ctx.ownGY.push(ctx.ownMon[sacSlot].card);
    ctx.ownMon[sacSlot] = null;
  } else {
    const mHand = ctx.ownHand.findIndex(c => c.type.includes('Monster'));
    if (mHand !== -1) ctx.ownGY.push(ctx.ownHand.splice(mHand, 1)[0]);
  }
  const slot = ctx.ownMon.findIndex(s => s === null);
  if (slot !== -1) {
    ctx.ownMon[slot] = { card: ritualMon, pos: 'ATK', attacked: _isFirstTurnAttackLocked(ctx.ownSide), changedPos: false, atkMod: 0, defMod: 0, equipCount: 0 };
    return `${card.name}: Invocação-Ritual de ${ritualMon.name}!`;
  }
  ctx.ownHand.push(ritualMon);
  return `${card.name}: campo de monstros cheio!`;
}

// ============================================================================
// MOTOR DE ARMADILHAS REATIVAS ESTENDIDAS (chamado por checkReactiveTraps)
// ============================================================================
function checkExtendedReactiveTraps(eventType, actingSide, targetSlotIdx, extraCard) {
  if (!duel || isJinzoOnField()) return false;
  const triggerSet = EXTENDED_REACTIVE_TRIGGERS[eventType];
  if (!triggerSet) return false;

  const defSide = actingSide === 'plr' ? 'opp' : 'plr';
  const defST = defSide === 'plr' ? duel.plrST : duel.oppST;
  const defGY = defSide === 'plr' ? duel.plrGY : duel.oppGY;
  const defMon = defSide === 'plr' ? duel.plrMon : duel.oppMon;
  const defHand = defSide === 'plr' ? duel.plrHand : duel.oppHand;
  const actMon = actingSide === 'plr' ? duel.plrMon : duel.oppMon;
  const actGY = actingSide === 'plr' ? duel.plrGY : duel.oppGY;
  const actHand = actingSide === 'plr' ? duel.plrHand : duel.oppHand;
  const actDeck = actingSide === 'plr' ? duel.plrDeck : duel.oppDeck;

  // defST pertence ao jogador defensor (cujo turno já terminou), então armadilhas baixadas no turno dele já estão armadas no turno do rival!
  const trapIdx = defST.findIndex(s => s && s.card && triggerSet.has(Number(s.card.id)) && (defSide === 'plr' ? s.setTurn <= duel.turn : s.setTurn < duel.turn));
  if (trapIdx === -1) return false;

  const trapCard = defST[trapIdx].card;
  const tid = Number(trapCard.id);
  const consumeTrap = () => {
    defST[trapIdx] = null;
    defGY.push(trapCard);
    if (typeof DuelVFX !== 'undefined' && typeof DuelVFX.queueTrapFx === 'function') {
      let kind = 'block';
      let burnAttacker = false;
      let dmgText = '';
      let amount = 0;
      let attackerCard = null;
      let atkVal = 0;
      let targetIndices = Number.isInteger(targetSlotIdx) ? [targetSlotIdx] : [1];
      let targetSide = actingSide;
      if (tid === 62279055) { // Cilindro Mágico
        kind = 'mirror'; burnAttacker = false;
        const a = actMon[targetSlotIdx];
        if (a) { attackerCard = a.card; atkVal = getDynamicAtk(a, actingSide); dmgText = `-${atkVal} LP`; }
      } else if (tid === 22359980) { // Parede Espelhada
        kind = 'mirror'; burnAttacker = false;
        const a = actMon[targetSlotIdx];
        if (a) { attackerCard = a.card; atkVal = getDynamicAtk(a, actingSide); dmgText = 'ATK ÷ 2'; }
      } else if (tid === 96355986) { // Dardo Encantado
        kind = 'heal';
        const a = actMon[targetSlotIdx];
        amount = a ? getDynamicAtk(a, actingSide) : 0;
      } else if (tid === 77754944) { // Ruína Generalizada
        kind = 'explosion';
        const b = _strongestIdx(actMon, actingSide, false);
        targetIndices = b !== -1 ? [b] : [1];
      } else if (tid === 98069388 || tid === 41420027 || tid === 5616412) {
        kind = 'explosion';
      } else if (tid === 41356845 || tid === 78977532 || tid === 15361130 || tid === 42578427 || tid === 15083728 || tid === 4149689 || tid === 57139487) {
        kind = 'miniexplosion';
      }
      DuelVFX.queueTrapFx({
        card: trapCard,
        trapSide: defSide,
        trapSlotIdx: trapIdx,
        kind,
        targetSide,
        targetIndices,
        attackerCard,
        atkVal,
        dmgText,
        burnAttacker,
        amount
      });
    } else {
      duelFxSpellOrTrap(trapCard, true);
    }
  };

  if (eventType === 'ON_ATTACK') {
    const atkSlot = actMon[targetSlotIdx];
    if (!atkSlot) return false;
    const atkVal = getDynamicAtk(atkSlot, actingSide);

    if (tid === 62279055) { // Cilindro Mágico
      consumeTrap();
      if (actingSide === 'plr') duel.plrLP -= atkVal; else duel.oppLP -= atkVal;
      setDuelLog(`⚡ ${trapCard.name}! Ataque negado e devolveu ${atkVal} de dano!`);
      return true;
    }
    if (tid === 96355986) { // Dardo Encantado
      consumeTrap();
      if (defSide === 'plr') duel.plrLP += atkVal; else duel.oppLP += atkVal;
      setDuelLog(`💚 ${trapCard.name}! Ganhou +${atkVal} LP pelo ataque!`);
      return false; // Ataque continua, mas já curou!
    }
    if (tid === 57882509) { // Máscara da Fraqueza
      consumeTrap();
      atkSlot.atkMod = (atkSlot.atkMod || 0) - 700;
      setDuelLog(`🎭 ${trapCard.name}! ${atkSlot.card.name} perdeu -700 ATK!`);
      return false;
    }
    if (tid === 22359980) { // Parede Espelhada
      consumeTrap();
      const cut = Math.floor(atkVal / 2);
      atkSlot.atkMod = (atkSlot.atkMod || 0) - cut;
      setDuelLog(`🪞 ${trapCard.name}! ATK de ${atkSlot.card.name} reduzido pela metade (-${cut})!`);
      return false;
    }
    if (tid === 21598948) { // Caixa Fada
      consumeTrap();
      if (Math.random() < 0.5) {
        atkSlot.atkMod = (atkSlot.atkMod || 0) - atkVal;
        setDuelLog(`🎲 ${trapCard.name} (CARA)! ATK de ${atkSlot.card.name} caiu para 0!`);
      } else {
        setDuelLog(`🎲 ${trapCard.name} (COROA)! Efeito falhou!`);
      }
      return false;
    }
    if (tid === 21597117) { // Um Herói Aparece
      consumeTrap();
      if (defHand.length > 0) {
        const rIdx = Math.floor(Math.random() * defHand.length);
        const picked = defHand.splice(rIdx, 1)[0];
        const emptySlot = defMon.findIndex(s => s === null);
        if (picked.type.includes('Monster') && emptySlot !== -1) {
          defMon[emptySlot] = { card: picked, pos: 'ATK', attacked: _isFirstTurnAttackLocked(defenderSide), changedPos: false, atkMod: 0, defMod: 0, equipCount: 0 };
          setDuelLog(`🦸 ${trapCard.name}! Invocou Especialmente ${picked.name} da mão!`);
        } else {
          defGY.push(picked);
          setDuelLog(`🦸 ${trapCard.name}: ${picked.name} enviado ao Cemitério.`);
        }
      }
      return false;
    }
    if (tid === 93599951 || tid === 81210420 || tid === 21558682 || tid === 59560625) {
      consumeTrap();
      setDuelLog(`🛡️ ${trapCard.name} ativada! O ataque de ${atkSlot.card.name} foi negado!`);
      return true;
    }
    if (tid === 18605135) { // Barreira Tornado (exige Umi ou bloqueia dano)
      consumeTrap();
      setDuelLog(`🌪️ ${trapCard.name}! O ataque foi bloqueado pelas águas!`);
      return true;
    }
    if (tid === 5616412) { // Punho Destruidor
      const hasDef = defMon.some(m => m && m.pos === 'DEF' && getDynamicDef(m) > atkVal);
      if (!hasDef) return false;
      consumeTrap();
      actGY.push(atkSlot.card);
      actMon[targetSlotIdx] = null;
      if (typeof triggerBlackPendantBurn === 'function') triggerBlackPendantBurn(atkSlot, actingSide);
      if (typeof onMonsterSentFromFieldToGY === 'function') onMonsterSentFromFieldToGY(atkSlot, actingSide);
      setDuelLog(`💥 ${trapCard.name}! Contra-ataque destruiu ${atkSlot.card.name}!`);
      return true;
    }
    if (tid === 78977532 && atkVal <= 1500) { // Armadilha de Urso (ON_ATTACK)
      consumeTrap();
      actGY.push(atkSlot.card);
      actMon[targetSlotIdx] = null;
      if (typeof triggerBlackPendantBurn === 'function') triggerBlackPendantBurn(atkSlot, actingSide);
      if (typeof onMonsterSentFromFieldToGY === 'function') onMonsterSentFromFieldToGY(atkSlot, actingSide);
      setDuelLog(`🪤 ${trapCard.name}! ${atkSlot.card.name} (ATK ≤ 1500) foi destruído!`);
      return true;
    }
    if (tid === 15361130 && atkVal <= 2000) { // Fio Invisível (ON_ATTACK)
      consumeTrap();
      actGY.push(atkSlot.card);
      actMon[targetSlotIdx] = null;
      if (typeof triggerBlackPendantBurn === 'function') triggerBlackPendantBurn(atkSlot, actingSide);
      if (typeof onMonsterSentFromFieldToGY === 'function') onMonsterSentFromFieldToGY(atkSlot, actingSide);
      setDuelLog(`🕸️ ${trapCard.name}! ${atkSlot.card.name} (ATK ≤ 2000) foi destruído!`);
      return true;
    }
    if (tid === 77754944) { // Ruína Generalizada (Widespread Ruin)
      const bestIdx = _strongestIdx(actMon, actingSide, false);
      if (bestIdx === -1) return false;
      consumeTrap();
      const killedSlot = actMon[bestIdx];
      const killed = killedSlot.card;
      actGY.push(killed);
      actMon[bestIdx] = null;
      if (typeof triggerBlackPendantBurn === 'function') triggerBlackPendantBurn(killedSlot, actingSide);
      if (typeof onMonsterSentFromFieldToGY === 'function') onMonsterSentFromFieldToGY(killedSlot, actingSide);
      setDuelLog(`💥 ${trapCard.name}! Destruiu o monstro atacante mais forte: ${killed.name}!`);
      return true;
    }
  }

  if (eventType === 'ON_FLIP_SUMMON') {
    const monSlot = actMon[targetSlotIdx];
    if (!monSlot) return false;
    if (tid === 4149689 && (Number(monSlot.card.level) || 4) <= 2) { // Leque Goblin
      consumeTrap();
      actGY.push(monSlot.card);
      actMon[targetSlotIdx] = null;
      if (typeof triggerBlackPendantBurn === 'function') triggerBlackPendantBurn(monSlot, actingSide);
      if (typeof onMonsterSentFromFieldToGY === 'function') onMonsterSentFromFieldToGY(monSlot, actingSide);
      setDuelLog(`💨 ${trapCard.name}! Destruiu ${monSlot.card.name} (★≤2) e anulou seu efeito FLIP!`);
      return true;
    }
  }

  if (eventType === 'ON_SUMMON') {
    const monSlot = actMon[targetSlotIdx];
    if (!monSlot || monSlot.facedown) return false;
    const atkVal = getDynamicAtk(monSlot, actingSide);
    const defVal = getDynamicDef(monSlot);
    const destroySummoned = (msg) => {
      consumeTrap();
      actGY.push(monSlot.card);
      actMon[targetSlotIdx] = null;
      if (typeof triggerBlackPendantBurn === 'function') triggerBlackPendantBurn(monSlot, actingSide);
      if (typeof onMonsterSentFromFieldToGY === 'function') onMonsterSentFromFieldToGY(monSlot, actingSide);
      setDuelLog(msg);
      return true;
    };

    if (tid === 42578427 && atkVal <= 500) return destroySummoned(`💥 ${trapCard.name}! ${monSlot.card.name} (ATK ≤ 500) foi destruído!`);
    if (tid === 15083728 && defVal <= 500) return destroySummoned(`💥 ${trapCard.name}! ${monSlot.card.name} (DEF ≤ 500) foi destruído!`);
    if (tid === 41356845 && defVal <= 2000) return destroySummoned(`🧪 ${trapCard.name}! ${monSlot.card.name} (DEF ≤ 2000) foi destruído!`);
    if (tid === 78977532 && atkVal <= 1500) return destroySummoned(`🪤 ${trapCard.name}! ${monSlot.card.name} (ATK ≤ 1500) foi destruído!`);
    if (tid === 15361130 && atkVal <= 2000) return destroySummoned(`🕸️ ${trapCard.name}! ${monSlot.card.name} (ATK ≤ 2000) foi destruído!`);
    if (tid === 98069388) { // Corneta Celestial (sacrifica 1 monstro defensor)
      const sac = _weakestIdx(defMon, defSide);
      if (sac === -1) return false;
      const sacSlot = defMon[sac];
      consumeTrap();
      defGY.push(sacSlot.card);
      defMon[sac] = null;
      if (typeof triggerBlackPendantBurn === 'function') triggerBlackPendantBurn(sacSlot, defSide);
      if (typeof onMonsterSentFromFieldToGY === 'function') onMonsterSentFromFieldToGY(sacSlot, defSide);
      actGY.push(monSlot.card);
      actMon[targetSlotIdx] = null;
      if (typeof triggerBlackPendantBurn === 'function') triggerBlackPendantBurn(monSlot, actingSide);
      if (typeof onMonsterSentFromFieldToGY === 'function') onMonsterSentFromFieldToGY(monSlot, actingSide);
      setDuelLog(`📯 ${trapCard.name}! Invocação de ${monSlot.card.name} negada e destruída!`);
      return true;
    }
    if (tid === 41420027) { // Julgamento Solene (paga metade dos LP)
      if (defSide === 'plr') duel.plrLP = Math.max(1, Math.floor(duel.plrLP / 2));
      else duel.oppLP = Math.max(1, Math.floor(duel.oppLP / 2));
      return destroySummoned(`⚖️ ${trapCard.name}! Pagou metade dos LP para negar ${monSlot.card.name}!`);
    }
    if (tid === 1248895 && atkVal <= 2000) { // Cadeia da Destruição
      consumeTrap();
      let removed = 0;
      for (let i = actDeck.length - 1; i >= 0; i--) {
        if (actDeck[i].id === monSlot.card.id) { actGY.push(actDeck.splice(i, 1)[0]); removed++; }
      }
      for (let i = actHand.length - 1; i >= 0; i--) {
        if (actHand[i].id === monSlot.card.id) { actGY.push(actHand.splice(i, 1)[0]); removed++; }
      }
      setDuelLog(`⛓️ ${trapCard.name}! Destruiu ${removed} cópia(s) extras de ${monSlot.card.name}!`);
      return false;
    }
    if (tid === 57139487 && atkVal <= 1000) { // Desaparecimento em Cadeia
      consumeTrap();
      actGY.push(monSlot.card);
      actMon[targetSlotIdx] = null;
      setDuelLog(`🌀 ${trapCard.name}! ${monSlot.card.name} (ATK ≤ 1000) foi banido!`);
      return true;
    }
    if (tid === 58621589 && monSlot.pos === 'DEF') { // Sombra dos Olhos
      consumeTrap();
      monSlot.pos = 'ATK';
      setDuelLog(`👁️ ${trapCard.name}! ${monSlot.card.name} foi forçado para Posição de Ataque!`);
      return false;
    }
  }

  if (eventType === 'ON_SPELL' && extraCard) {
    if (tid === 77414722 && defHand.length > 0) { // Bloqueador de Magia
      consumeTrap();
      defGY.push(defHand.pop());
      setDuelLog(`🚫 ${trapCard.name}! Descartou 1 carta e negou ${extraCard.name}!`);
      return true;
    }
    if (tid === 59344077) { // Drenagem Mágica
      consumeTrap();
      const spIdx = actHand.findIndex(c => c.type.includes('Spell'));
      if (spIdx !== -1) {
        actGY.push(actHand.splice(spIdx, 1)[0]);
        setDuelLog(`💧 ${trapCard.name}: oponente descartou 1 Magia para manter ${extraCard.name}!`);
        return false;
      }
      setDuelLog(`🚫 ${trapCard.name}! Negou e destruiu ${extraCard.name}!`);
      return true;
    }
    if (tid === 58851034 || tid === 61740673 || tid === 70344351 || tid === 17653779 || tid === 58607704 || tid === 49251811 || tid === 12253117 || tid === 3027001) {
      consumeTrap();
      if (tid === 61740673) {
        if (defSide === 'plr') duel.plrLP = Math.max(1, duel.plrLP - 700);
        else duel.oppLP = Math.max(1, duel.oppLP - 700);
      }
      setDuelLog(`🚫 ${trapCard.name}! Negou o efeito de ${extraCard.name}!`);
      return true;
    }
  }

  return false;
}

// ============================================================================
// MAPA COMPLETO DE EFEITOS PARA TODAS AS 188 CARTAS (POR ID EXATO)
// ============================================================================
const EXTENDED_CARD_EFFECTS = {
  // ---------- MAGIAS DE DANO / CURA ----------
  76103675: (c, ctx) => { ctx.addFoeLP(-200); return `${c.name}: causou 200 de dano direto!`; }, // Faíscas
  46130346: (c, ctx) => { ctx.addFoeLP(-500); return `${c.name}: causou 500 de dano direto!`; }, // Hinotama
  73134081: (c, ctx) => { ctx.addFoeLP(-600); return `${c.name}: causou 600 de dano direto!`; }, // Chama Final
  46918794: (c, ctx) => { ctx.addFoeLP(-1000); ctx.addOwnLP(-500); return `${c.name}: 1000 de dano no rival e 500 em você!`; }, // Fogo Medonho
  38199696: (c, ctx) => { ctx.addOwnLP(500); return `${c.name}: recuperou +500 LP!`; }, // Remédio Vermelho
  11868825: (c, ctx) => { ctx.addOwnLP(600); return `${c.name}: recuperou +600 LP!`; }, // Remédio Secreto dos Goblins
  66719324: (c, ctx) => { ctx.addOwnLP(1000); ctx.addFoeLP(1000); return `${c.name}: ambos os duelistas ganharam +1000 LP!`; }, // Chuva da Misericórdia
  24294108: (c, ctx) => { duel.activeFieldCard = null; ctx.addFoeLP(-500); return `${c.name}: destruiu o Campo ativo e causou 500 de dano!`; }, // Terra em Chamas
  34370473: (c, ctx) => { // Espanador de Gryphon
    let cnt = 0;
    for (let i = 0; i < 3; i++) { if (ctx.ownST[i]) { ctx.ownGY.push(ctx.ownST[i].card); ctx.ownST[i] = null; cnt++; } }
    const heal = Math.max(500, cnt * 500);
    ctx.addOwnLP(heal);
    return `${c.name}: destruiu ${cnt} M/A suas e recuperou +${heal} LP!`;
  },
  69196160: (c, ctx) => { // Queda do Trovão
    let cnt = 0;
    for (let i = 0; i < 3; i++) { if (ctx.ownMon[i]) { ctx.ownGY.push(ctx.ownMon[i].card); ctx.ownMon[i] = null; cnt++; } }
    const dmg = cnt * 300;
    ctx.addFoeLP(-dmg);
    return `${c.name}: destruiu ${cnt} monstro(s) seu(s) e causou ${dmg} de dano!`;
  },
  68073522: (c, ctx) => { const h = Math.min(1500, Math.max(500, ctx.ownGY.length * 150)); ctx.addOwnLP(h); return `${c.name}: absorveu energia das almas (+${h} LP)!`; }, // Absorção de Alma
  20765952: (c, ctx) => { ctx.addFoeLP(-500); return `${c.name}: maldição arcana causou 500 de dano!`; }, // Máscara da Dissipação
  79323590: (c, ctx) => { ctx.addFoeLP(-500); return `${c.name}: corrente de energia drenou 500 LP do rival!`; }, // Corrente de Energia
  82003859: (c, ctx) => { ctx.addFoeLP(-500); return `${c.name}: pedágio de batalha drenou 500 LP do rival!`; }, // Pedágio

  // ---------- MAGIAS DE DESTRUIÇÃO / REMOÇÃO / BOUNCE ----------
  97169186: (c, ctx) => { // Esmagando o Chão (maior DEF rival)
    const idx = _strongestIdx(ctx.foeMon, ctx.foeSide, true);
    if (idx === -1) return `${c.name}: nenhum monstro rival para destruir.`;
    const dead = ctx.foeMon[idx].card;
    ctx.foeGY.push(dead); ctx.foeMon[idx] = null;
    return `${c.name}: esmagou ${dead.name} (maior DEF rival)!`;
  },
  19230407: (c, ctx) => { // Oferenda dos Condenados
    const idx = _strongestIdx(ctx.foeMon, ctx.foeSide, false);
    if (idx === -1) return `${c.name}: nenhum monstro rival em campo.`;
    const dead = ctx.foeMon[idx].card;
    ctx.foeGY.push(dead); ctx.foeMon[idx] = null;
    if (ctx.isPlr) duel.plrSkipDraw = true; else duel.oppSkipDraw = true;
    return `${c.name}: destruiu ${dead.name} (pula próxima compra)!`;
  },
  79759861: (c, ctx) => { // Tributo aos Condenados
    const idx = _strongestIdx(ctx.foeMon, ctx.foeSide, false);
    if (idx === -1) return `${c.name}: nenhum monstro rival em campo.`;
    if (ctx.ownHand.length > 0) ctx.ownGY.push(ctx.ownHand.pop());
    const dead = ctx.foeMon[idx].card;
    ctx.foeGY.push(dead); ctx.foeMon[idx] = null;
    return `${c.name}: descartou 1 carta e destruiu ${dead.name}!`;
  },
  56830749: (c, ctx) => { // Compartilhar a Dor
    const ownIdx = _weakestIdx(ctx.ownMon, ctx.ownSide);
    const foeIdx = _strongestIdx(ctx.foeMon, ctx.foeSide, false);
    if (ownIdx === -1 || foeIdx === -1) return `${c.name}: ambos os lados precisam ter monstros!`;
    const m1 = ctx.ownMon[ownIdx].card; const m2 = ctx.foeMon[foeIdx].card;
    ctx.ownGY.push(m1); ctx.ownMon[ownIdx] = null;
    ctx.foeGY.push(m2); ctx.foeMon[foeIdx] = null;
    return `${c.name}: sacrificou ${m1.name} e forçou rival a sacrificar ${m2.name}!`;
  },
  95051344: (c, ctx) => { // Descanso Eterno
    let n = 0;
    [duel.plrMon, duel.oppMon].forEach((arr, si) => {
      for (let i = 0; i < 3; i++) {
        if (arr[i] && (arr[i].equipCount || 0) > 0) {
          (si === 0 ? duel.plrGY : duel.oppGY).push(arr[i].card);
          arr[i] = null; n++;
        }
      }
    });
    return n > 0 ? `${c.name}: destruiu ${n} monstro(s) equipado(s)!` : `${c.name}: nenhum monstro equipado em campo.`;
  },
  18591904: (c, ctx) => { // Destino Final
    while (ctx.ownHand.length > 0) ctx.ownGY.push(ctx.ownHand.pop());
    for (let i = 0; i < 3; i++) {
      if (duel.plrMon[i]) { duel.plrGY.push(duel.plrMon[i].card); duel.plrMon[i] = null; }
      if (duel.oppMon[i]) { duel.oppGY.push(duel.oppMon[i].card); duel.oppMon[i] = null; }
      if (duel.plrST[i])  { duel.plrGY.push(duel.plrST[i].card);  duel.plrST[i] = null; }
      if (duel.oppST[i])  { duel.oppGY.push(duel.oppST[i].card);  duel.oppST[i] = null; }
    }
    duel.activeFieldCard = null;
    return `${c.name}: descartou a mão e destruiu TODAS as cartas no campo!`;
  },
  61044390: (c, ctx) => { // Fim do Caos
    if (ctx.ownGY.length < 5) return `${c.name}: precisa de pelo menos 5 cartas no Cemitério!`;
    for (let i = 0; i < 3; i++) {
      if (duel.plrMon[i]) { duel.plrGY.push(duel.plrMon[i].card); duel.plrMon[i] = null; }
      if (duel.oppMon[i]) { duel.oppGY.push(duel.oppMon[i].card); duel.oppMon[i] = null; }
    }
    return `${c.name}: poder do Caos destruiu todos os monstros!`;
  },
  71044499: (c, ctx) => { // O Nobre de Crossout
    const idx = ctx.foeMon.findIndex(m => m && m.pos === 'DEF');
    if (idx === -1) return `${c.name}: nenhum monstro rival em Defesa.`;
    const dead = ctx.foeMon[idx].card;
    ctx.foeMon[idx] = null;
    return `${c.name}: baniu ${dead.name} em Defesa!`;
  },
  17449108: (c, ctx) => { // O Nobre da Exterminação
    const idx = ctx.foeST.findIndex(s => s !== null);
    if (idx === -1) return `${c.name}: nenhuma M/A rival para banir.`;
    const dead = ctx.foeST[idx].card;
    ctx.foeST[idx] = null;
    return `${c.name}: destruiu e baniu ${dead.name}!`;
  },
  51482758: (c, ctx) => { // Remover Armadilha
    const idx = ctx.foeST.findIndex(s => s && s.card.type.includes('Trap'));
    if (idx === -1) return `${c.name}: nenhuma Armadilha rival encontrada.`;
    const dead = ctx.foeST[idx].card;
    ctx.foeGY.push(dead); ctx.foeST[idx] = null;
    return `${c.name}: destruiu a Armadilha ${dead.name}!`;
  },
  7165085: (c, ctx) => { // Boneca Isca
    const idx = ctx.foeST.findIndex(s => s !== null);
    if (idx === -1) return `${c.name}: nenhuma carta baixada rival.`;
    const dead = ctx.foeST[idx].card;
    ctx.foeGY.push(dead); ctx.foeST[idx] = null;
    ctx.ownDeck.push(c);
    return `${c.name}: forçou e destruiu ${dead.name}!`;
  },
  42703248: (c, ctx) => { // Tornado Gigante
    let n = 0;
    for (let i = 0; i < 3; i++) {
      if (duel.plrST[i]) { duel.plrHand.push(duel.plrST[i].card); duel.plrST[i] = null; n++; }
      if (duel.oppST[i]) { duel.oppHand.push(duel.oppST[i].card); duel.oppST[i] = null; n++; }
    }
    duel.activeFieldCard = null;
    return `${c.name}: devolveu ${n} Magia(s)/Armadilha(s) para a mão!`;
  },
  15866454: (c, ctx) => { // Espiritualismo
    const idx = ctx.foeST.findIndex(s => s !== null);
    if (idx === -1) return `${c.name}: nenhuma M/A rival no campo.`;
    const ret = ctx.foeST[idx].card;
    ctx.foeHand.push(ret); ctx.foeST[idx] = null;
    return `${c.name}: devolveu ${ret.name} para a mão do rival!`;
  },
  8251996: (c, ctx) => { // Furacão Delta Ojama!!
    const hasOjama = ctx.ownMon.some(m => m && hasCardName(m.card, 'Ojama'));
    if (hasOjama) {
      for (let i = 0; i < 3; i++) {
        if (ctx.foeMon[i]) { ctx.foeGY.push(ctx.foeMon[i].card); ctx.foeMon[i] = null; }
        if (ctx.foeST[i])  { ctx.foeGY.push(ctx.foeST[i].card);  ctx.foeST[i] = null; }
      }
      return `${c.name}: Furacão Ojama varreu todo o campo rival!`;
    }
    const w = _weakestIdx(ctx.foeMon, ctx.foeSide);
    if (w !== -1) { ctx.foeGY.push(ctx.foeMon[w].card); ctx.foeMon[w] = null; return `${c.name}: destruiu o monstro rival mais fraco!`; }
    return `${c.name}: nenhum alvo em campo.`;
  },

  // ---------- MAGIAS DE POSIÇÃO / CONTROLE DE BATALHA ----------
  25880422: (c, ctx) => { // Bloquear Ataque
    const idx = _strongestIdx(ctx.foeMon, ctx.foeSide, false);
    if (idx === -1) return `${c.name}: nenhum monstro rival em campo.`;
    ctx.foeMon[idx].pos = 'DEF';
    return `${c.name}: colocou ${ctx.foeMon[idx].card.name} em Posição de Defesa!`;
  },
  12470447: (c, ctx) => { // Maldição do Demônio
    [...duel.plrMon, ...duel.oppMon].forEach(m => { if (m) m.pos = m.pos === 'ATK' ? 'DEF' : 'ATK'; });
    return `${c.name}: inverteu ATK/DEF de todos os monstros em campo!`;
  },
  80168720: (c, ctx) => { // As Trevas se Aproximam
    const idx = _strongestIdx(ctx.foeMon, ctx.foeSide, false);
    if (idx === -1) return `${c.name}: nenhum monstro rival em campo.`;
    ctx.foeMon[idx].pos = 'DEF';
    return `${c.name}: virou ${ctx.foeMon[idx].card.name} para Defesa!`;
  },
  72302403: (c, ctx) => { // Espadas da Luz Reveladora
    if (ctx.isPlr) duel.oppAttackLockTurns = Math.max(duel.oppAttackLockTurns || 0, 3);
    else duel.plrAttackLockTurns = Math.max(duel.plrAttackLockTurns || 0, 3);
    let flipped = 0;
    ctx.foeMon.forEach(m => { if (m && m.facedown) { m.facedown = false; flipped++; } });
    return flipped > 0
      ? `${c.name}: revelou ${flipped} carta(s) virada(s) e bloqueou ataques rivais por 3 turnos!`
      : `${c.name}: rival não pode atacar pelos próximos 3 turnos!`;
  },
  44656491: (c, ctx) => { // Mensageiro da Paz
    if (ctx.isPlr) duel.oppAttackLockTurns = Math.max(duel.oppAttackLockTurns || 0, 2);
    else duel.plrAttackLockTurns = Math.max(duel.plrAttackLockTurns || 0, 2);
    return `${c.name}: monstros de alto ATK bloqueados por 2 turnos!`;
  },
  23615409: (c, ctx) => { // Barreira de Inseto
    if (ctx.isPlr) duel.oppAttackLockTurns = Math.max(duel.oppAttackLockTurns || 0, 1);
    else duel.plrAttackLockTurns = Math.max(duel.plrAttackLockTurns || 0, 1);
    return `${c.name}: ataques rivais bloqueados neste turno!`;
  },
  60912752: (c, ctx) => { // Fronteira de D.D.
    if (ctx.isPlr) duel.oppAttackLockTurns = Math.max(duel.oppAttackLockTurns || 0, 1);
    else duel.plrAttackLockTurns = Math.max(duel.plrAttackLockTurns || 0, 1);
    return `${c.name}: Fase de Batalha rival bloqueada por 1 turno!`;
  },
  60682203: (c, ctx) => { // Onda Fria
    if (ctx.isPlr) duel.oppSpellLockTurns = 1; else duel.plrSpellLockTurns = 1;
    return `${c.name}: congelou Magias/Armadilhas até o próximo turno!`;
  },
  34646691: (c, ctx) => { // Tropeço
    ctx.foeMon.forEach(m => { if (m) m.pos = 'DEF'; });
    return `${c.name}: todos os monstros rivais tropeçaram para Defesa!`;
  },
  30606547: (c, ctx) => { // A Porta Sombria
    if (ctx.isPlr) duel.oppAttackLockTurns = Math.max(duel.oppAttackLockTurns || 0, 1);
    return `${c.name}: selou os ataques do oponente neste turno!`;
  },
  95220856: (c, ctx) => { // O Vingativo Espírito do Pântano
    ctx.foeMon.forEach(m => { if (m) m.attacked = true; });
    return `${c.name}: monstros recém-invocados não podem atacar!`;
  },
  90502999: (c, ctx) => { // Colapso do Solo
    ctx.foeMon.forEach(m => { if (m) m.atkMod = (m.atkMod || 0) - 300; });
    return `${c.name}: terreno instável reduziu -300 ATK dos monstros rivais!`;
  },

  // ---------- MAGIAS DE BUFF / DEBUFF / TROCA ATK↔DEF (TEMPORÁRIOS ATÉ FIM DO TURNO) ----------
  52097679: (c, ctx) => { // Escudo & Espada (até fim do turno)
    [...duel.plrMon, ...duel.oppMon].forEach(m => {
      if (!m) return;
      const curA = Number(m.card.atk) || 0;
      const curD = Number(m.card.def) || 0;
      const diff = curD - curA;
      m.tempAtkMod = (m.tempAtkMod || 0) + diff;
      m.tempDefMod = (m.tempDefMod || 0) - diff;
    });
    return `${c.name}: trocou ATK e DEF de todos os monstros até o fim do turno!`;
  },
  70046172: (c, ctx) => { // Impulso Precipitado (até fim do turno)
    const idx = _strongestIdx(ctx.ownMon, ctx.ownSide, false);
    if (idx === -1) return `${c.name}: nenhum monstro seu em campo.`;
    ctx.ownMon[idx].tempAtkMod = (ctx.ownMon[idx].tempAtkMod || 0) + 700;
    return `${c.name}: ${ctx.ownMon[idx].card.name} ganhou +700 ATK até o fim do turno!`;
  },
  16430187: (c, ctx) => { // O Guardião de Confiança (até fim do turno)
    const idx = _strongestIdx(ctx.ownMon, ctx.ownSide, true);
    if (idx === -1) return `${c.name}: nenhum monstro seu em campo.`;
    ctx.ownMon[idx].tempDefMod = (ctx.ownMon[idx].tempDefMod || 0) + 700;
    return `${c.name}: ${ctx.ownMon[idx].card.name} ganhou +700 DEF até o fim do turno!`;
  },
  23171610: (c, ctx) => { // Remover Limites (dobra ATK das Máquinas e destrói no fim do turno!)
    let n = 0;
    ctx.ownMon.forEach(m => {
      if (m && m.card.race === 'Machine') {
        const cur = getDynamicAtk(m, ctx.ownSide);
        m.tempAtkMod = (m.tempAtkMod || 0) + cur;
        m.destroyAtEndOfTurn = true;
        n++;
      }
    });
    if (n === 0) return `${c.name}: você precisa controlar pelo menos 1 monstro Máquina!`;
    return `${c.name}: DOBROU o ATK de ${n} Máquina(s) (serão destruídas na Fase Final)!`;
  },
  61166988: (c, ctx) => { // Libertação da Natureza Selvagem (+DEF ao ATK e destrói no fim do turno!)
    const idx = ctx.ownMon.findIndex(m => m && (m.card.race === 'Beast' || m.card.race === 'Beast-Warrior'));
    if (idx === -1) return `${c.name}: requer 1 monstro Besta ou Besta-Guerreira em campo!`;
    const bonus = getDynamicDef(ctx.ownMon[idx]);
    ctx.ownMon[idx].tempAtkMod = (ctx.ownMon[idx].tempAtkMod || 0) + bonus;
    ctx.ownMon[idx].destroyAtEndOfTurn = true;
    return `${c.name}: ${ctx.ownMon[idx].card.name} ganhou +${bonus} ATK (será destruído na Fase Final)!`;
  },
  4542651: (c, ctx) => { // Escudo do Brilho Amarelo
    ctx.ownMon.forEach(m => { if (m) m.defMod = (m.defMod || 0) + 300; });
    return `${c.name}: todos os seus monstros ganharam +300 DEF!`;
  },
  10352095: (c, ctx) => { // Pergaminho do Feitiço
    const idx = _strongestIdx(ctx.ownMon, ctx.ownSide, false);
    if (idx !== -1) { ctx.ownMon[idx].atkMod = (ctx.ownMon[idx].atkMod || 0) + 300; return `${c.name}: encantou ${ctx.ownMon[idx].card.name} (+300 ATK)!`; }
    return `${c.name}: nenhum monstro em campo.`;
  },
  43641473: (c, ctx) => { // Alfaiate Instável
    const fIdx = _strongestIdx(ctx.foeMon, ctx.foeSide, false);
    const oIdx = _strongestIdx(ctx.ownMon, ctx.ownSide, false);
    if (fIdx !== -1 && oIdx !== -1 && (ctx.foeMon[fIdx].atkMod || 0) > 0) {
      const stolen = ctx.foeMon[fIdx].atkMod;
      ctx.foeMon[fIdx].atkMod = 0;
      ctx.ownMon[oIdx].atkMod = (ctx.ownMon[oIdx].atkMod || 0) + stolen;
      return `${c.name}: transferiu +${stolen} ATK do rival para ${ctx.ownMon[oIdx].card.name}!`;
    }
    return `${c.name}: nenhum equipamento rival para transferir.`;
  },

  // ---------- MAGIAS DE COMPRA / MÃO / CEMITÉRIO / INVOCAÇÃO ----------
  70368879: (c, ctx) => { // Goblin Inexperiente
    if (ctx.ownDeck.length > 0) ctx.ownHand.push(ctx.ownDeck.shift());
    ctx.addFoeLP(1000);
    return `${c.name}: comprou 1 carta e o rival ganhou +1000 LP!`;
  },
  22589918: (c, ctx) => { // Recarregar
    const n = ctx.ownHand.length;
    while (ctx.ownHand.length > 0) ctx.ownDeck.push(ctx.ownHand.pop());
    ctx.ownDeck.sort(() => Math.random() - 0.5);
    for (let i = 0; i < n && ctx.ownDeck.length > 0; i++) ctx.ownHand.push(ctx.ownDeck.shift());
    return `${c.name}: embaralhou a mão e comprou ${n} nova(s) carta(s)!`;
  },
  93108433: (c, ctx) => { // Recuperação de Monstro
    const mIdx = _weakestIdx(ctx.ownMon, ctx.ownSide);
    if (mIdx !== -1) { ctx.ownDeck.push(ctx.ownMon[mIdx].card); ctx.ownMon[mIdx] = null; }
    const n = Math.max(1, ctx.ownHand.length);
    while (ctx.ownHand.length > 0) ctx.ownDeck.push(ctx.ownHand.pop());
    ctx.ownDeck.sort(() => Math.random() - 0.5);
    for (let i = 0; i < n && ctx.ownDeck.length > 0; i++) ctx.ownHand.push(ctx.ownDeck.shift());
    return `${c.name}: renovou sua mão com ${n} carta(s)!`;
  },
  97439308: (c, ctx) => { // Ganância do Caos (exige >= 4 cartas no Cemitério)
    if (ctx.ownGY.length < 4) return `${c.name}: precisa de pelo menos 4 cartas no seu Cemitério!`;
    let d = 0;
    for (let i = 0; i < 2 && ctx.ownDeck.length > 0; i++) { ctx.ownHand.push(ctx.ownDeck.shift()); d++; }
    return `${c.name}: comprou ${d} carta(s)!`;
  },
  57953380: (c, ctx) => { if (ctx.ownDeck.length > 0) ctx.ownHand.push(ctx.ownDeck.shift()); return `${c.name}: comprou 1 carta!`; }, // Card do Regresso Seguro
  35762283: (c, ctx) => { if (ctx.ownDeck.length > 0) ctx.ownHand.push(ctx.ownDeck.shift()); return `${c.name}: comprou 1 carta!`; }, // Coração do Oprimido
  94163677: (c, ctx) => { duel.infiniteHand = true; return `${c.name}: limite de cartas na mão removido neste duelo!`; }, // Cards Infinitos
  17375316: (c, ctx) => { // Confiscação
    ctx.addOwnLP(-1000);
    if (ctx.foeHand.length > 0) {
      const drop = ctx.foeHand.shift();
      ctx.foeGY.push(drop);
      if (typeof onCardDiscardedByOpponent === 'function') onCardDiscardedByOpponent(drop, ctx.foeSide);
      return `${c.name}: pagou 1000 LP e descartou ${drop.name} da mão rival!`;
    }
    return `${c.name}: mão rival vazia.`;
  },
  44763025: (c, ctx) => { // Duo Delinquente
    ctx.addOwnLP(-1000);
    let cnt = 0;
    for (let i = 0; i < 2 && ctx.foeHand.length > 0; i++) {
      const drop = ctx.foeHand.pop();
      ctx.foeGY.push(drop);
      if (typeof onCardDiscardedByOpponent === 'function') onCardDiscardedByOpponent(drop, ctx.foeSide);
      cnt++;
    }
    return `${c.name}: pagou 1000 LP e rival descartou ${cnt} carta(s)!`;
  },
  42829885: (c, ctx) => { // O Sentinela Inflexível
    if (ctx.foeHand.length > 0) {
      const ret = ctx.foeHand.pop();
      ctx.foeDeck.push(ret);
      return `${c.name}: devolveu ${ret.name} da mão rival ao Baralho!`;
    }
    return `${c.name}: mão rival vazia.`;
  },
  33423043: (c, ctx) => { // Designador D.D.
    if (ctx.foeHand.length > 0) { const rm = ctx.foeHand.pop(); return `${c.name}: baniu ${rm.name} da mão rival!`; }
    return `${c.name}: mão rival vazia.`;
  },
  74191942: (c, ctx) => { // Escolha Dolorosa
    if (ctx.ownDeck.length > 0) {
      const picked = ctx.ownDeck.shift();
      ctx.ownHand.push(picked);
      for (let i = 0; i < 2 && ctx.ownDeck.length > 0; i++) ctx.ownGY.push(ctx.ownDeck.shift());
      return `${c.name}: adicionou ${picked.name} à mão e enviou 2 ao Cemitério!`;
    }
    return `${c.name}: baralho vazio.`;
  },
  41142615: (c, ctx) => { // Caixão da Jovialidade
    let d = 0;
    for (let i = ctx.ownHand.length - 1; i >= 0 && d < 2; i--) {
      if (ctx.ownHand[i].type.includes('Monster')) { ctx.ownGY.push(ctx.ownHand.splice(i, 1)[0]); d++; }
    }
    return `${c.name}: enviou ${d} monstro(s) da mão ao Cemitério!`;
  },
  96947648: (c, ctx) => { // Salvamento
    let n = 0;
    for (let i = ctx.ownGY.length - 1; i >= 0 && n < 2; i--) {
      const m = ctx.ownGY[i];
      if (m.type.includes('Monster') && (Number(m.atk) || 0) <= 1500) { ctx.ownHand.push(ctx.ownGY.splice(i, 1)[0]); n++; }
    }
    return n > 0 ? `${c.name}: recuperou ${n} monstro(s) do Cemitério à mão!` : `${c.name}: nenhum monstro ≤ 1500 ATK no Cemitério.`;
  },
  19827717: (c, ctx) => { // Retorno dos Condenados
    const gyIdx = ctx.ownGY.findIndex(m => m.type.includes('Monster'));
    if (gyIdx !== -1) { const r = ctx.ownGY.splice(gyIdx, 1)[0]; ctx.ownHand.push(r); return `${c.name}: recuperou ${r.name} do Cemitério!`; }
    return `${c.name}: nenhum monstro no Cemitério.`;
  },
  6343408:  (c, ctx) => { if (ctx.ownGY.length > 0) { const r = ctx.ownGY.pop(); ctx.ownHand.push(r); return `${c.name}: recuperou ${r.name}!`; } return `${c.name}: Cemitério vazio.`; }, // Escavação Milagrosa
  23701465: (c, ctx) => { let n = 0; for (let i = 0; i < 2 && ctx.ownGY.length > 0; i++) { ctx.ownHand.push(ctx.ownGY.pop()); n++; } return `${c.name}: recuperou ${n} carta(s)!`; }, // Semente Primária
  96316857: (c, ctx) => { ctx.addOwnLP(-300); if (ctx.ownGY.length > 0) ctx.ownDeck.push(ctx.ownGY.pop()); return `${c.name}: reciclou 1 carta do Cemitério ao Deck!`; }, // Reciclar
  82542267: (c, ctx) => { let n = 0; for (let i = ctx.foeGY.length - 1; i >= 0 && n < 2; i--) { if (ctx.foeGY[i].type.includes('Monster')) { ctx.foeGY.splice(i, 1); n++; } } return `${c.name}: baniu ${n} monstro(s) do Cemitério rival!`; }, // Carniçal Violador
  5758500:  (c, ctx) => { const n = Math.min(5, ctx.foeGY.length); for (let i = 0; i < n; i++) ctx.foeGY.pop(); return `${c.name}: baniu ${n} carta(s) do Cemitério rival!`; }, // Libertar Almas
  16762927: (c, ctx) => { if (ctx.foeDeck.length > 0) { const m = ctx.foeDeck.shift(); ctx.foeGY.push(m); if (typeof onCardMilledByOpponent === 'function') onCardMilledByOpponent(m, ctx.foeSide); } return `${c.name}: enviou o topo do Baralho rival ao Cemitério!`; }, // Servo do Guardião da Tumba
  16227556: (c, ctx) => { ctx.addOwnLP(-500); return ctx.foeHand.length ? `${c.name}: revelou "${ctx.foeHand[0].name}" na mão rival!` : `${c.name}: mão rival vazia.`; }, // Inspeção
  95214051: (c, ctx) => { ctx.foeDeck.sort(() => Math.random() - 0.5); return `${c.name}: embaralhou o baralho rival!`; }, // Apito de Inseto de Jade
  43711255: (c, ctx) => { ctx.addFoeLP(-300); return `${c.name}: restringiu o oponente (-300 LP)!`; }, // Proibição
  69832741: (c, ctx) => { ctx.addOwnLP(400); return `${c.name}: protegeu seu Cemitério (+400 LP)!`; }, // Eliminação de Espírito
  22959079: (c, ctx) => { const idx = _weakestIdx(ctx.ownMon, ctx.ownSide); if (idx !== -1) ctx.ownMon[idx].pos = 'DEF'; return `${c.name}: protegeu seu monstro no vácuo dimensional!`; }, // Buraco Dimensional

  // ---------- MAGIAS DE INVOCAÇÃO ESPECIAL / TOKENS / FUSÃO / RITUAL ----------
  43973174: (c, ctx) => { // A Flauta para Invocar Dragões (até 2 Dragões da mão por Invocação-Especial!)
    const summoned = [];
    for (let k = 0; k < 2; k++) {
      const slot = ctx.ownMon.findIndex(s => s === null);
      if (slot === -1) break;
      // Escolhe o Dragão de maior ATK na mão
      let bestIdx = -1, bestAtk = -1;
      ctx.ownHand.forEach((hc, idx) => {
        if (!hc || !String(hc.type || '').includes('Monster')) return;
        const isDragon = hc.race === 'Dragon' || /drag[aã]o|dragon/i.test(`${hc.name || ''} ${hc.nameEn || ''}`);
        if (isDragon && (Number(hc.atk) || 0) > bestAtk) {
          bestAtk = Number(hc.atk) || 0;
          bestIdx = idx;
        }
      });
      if (bestIdx === -1) break;
      const drg = ctx.ownHand.splice(bestIdx, 1)[0];
      ctx.ownMon[slot] = { card: drg, pos: 'ATK', attacked: _isFirstTurnAttackLocked(ctx.ownSide), changedPos: false, atkMod: 0, defMod: 0, equipCount: 0 };
      summoned.push(drg.name);
    }
    return summoned.length > 0
      ? `${c.name}: Invocou Especialmente ${summoned.join(' e ')} da mão!`
      : `${c.name}: nenhum Dragão na mão ou campo cheio.`;
  },
  43434803: (c, ctx) => { // O Túmulo Pouco Profundo
    const rev = (gy, monArr) => {
      const slot = monArr.findIndex(s => s === null);
      const gi = gy.findIndex(x => x.type.includes('Monster'));
      if (slot !== -1 && gi !== -1) {
        const m = gy.splice(gi, 1)[0];
        monArr[slot] = { card: m, pos: 'DEF', attacked: _isFirstTurnAttackLocked(monArr === duel.plrMon ? 'plr' : 'opp'), changedPos: false, atkMod: 0, defMod: 0, equipCount: 0 };
        return m.name;
      }
      return null;
    };
    const a = rev(ctx.ownGY, ctx.ownMon);
    const b = rev(ctx.foeGY, ctx.foeMon);
    return `${c.name}: reviveu ${a || 'nada'} (você) e ${b || 'nada'} (rival) em DEF!`;
  },
  95194279: (c, ctx) => { // Distorção da Dimensão
    const slot = ctx.ownMon.findIndex(s => s === null);
    const gi = ctx.ownGY.findIndex(x => x.type.includes('Monster'));
    if (slot !== -1 && gi !== -1) {
      const m = ctx.ownGY.splice(gi, 1)[0];
      ctx.ownMon[slot] = { card: m, pos: 'ATK', attacked: _isFirstTurnAttackLocked(ctx.ownSide), changedPos: false, atkMod: 0, defMod: 0, equipCount: 0 };
      return `${c.name}: Invocou Especialmente ${m.name}!`;
    }
    return `${c.name}: nenhum monstro para reviver.`;
  },
  23557835: (c, ctx) => { // Fusão Dimensional (simétrica: 2000 LP, revive 1 monstro para cada lado)
    if (ctx.getOwnLP() <= 2000) return `${c.name}: LP insuficiente (requer > 2000 LP)!`;
    ctx.addOwnLP(-2000);
    const revOne = (gy, monArr) => {
      const slot = monArr.findIndex(s => s === null);
      const gi = gy.findIndex(x => x.type.includes('Monster'));
      if (slot !== -1 && gi !== -1) {
        const m = gy.splice(gi, 1)[0];
        monArr[slot] = { card: m, pos: 'ATK', attacked: _isFirstTurnAttackLocked(monArr === duel.plrMon ? 'plr' : 'opp'), changedPos: false, atkMod: 0, defMod: 0, equipCount: 0 };
        return m.name;
      }
      return null;
    };
    const a = revOne(ctx.ownGY, ctx.ownMon);
    const b = revOne(ctx.foeGY, ctx.foeMon);
    return `${c.name}: pagou 2000 LP — reviveu ${a || 'nada'} (você) e ${b || 'nada'} (rival)!`;
  },
  60764581: (c, ctx) => { // Cordeiros Perdidos
    let n = 0;
    for (let i = 0; i < 3 && n < 2; i++) {
      if (!ctx.ownMon[i]) { ctx.ownMon[i] = { card: _makeToken('Ficha de Cordeiro', 0, 0, 'Beast', 'EARTH', 1), pos: 'DEF', attacked: true, changedPos: true, atkMod: 0, defMod: 0, equipCount: 0 }; n++; }
    }
    return `${c.name}: invocou ${n} Ficha(s) de Cordeiro (0/0) em Defesa!`;
  },
  21770260: (c, ctx) => { // Máquina de Reprodução de Geleia
    const slot = ctx.ownMon.findIndex(s => s === null);
    if (slot !== -1) {
      ctx.ownMon[slot] = { card: _makeToken('Ficha de Limo', 500, 500, 'Aqua', 'WATER', 1), pos: 'ATK', attacked: _isFirstTurnAttackLocked(ctx.ownSide), changedPos: false, atkMod: 0, defMod: 0, equipCount: 0 };
      return `${c.name}: invocou 1 Ficha de Limo (500/500)!`;
    }
    return `${c.name}: campo de monstros cheio.`;
  },
  22493811: (c, ctx) => { // Multiplicação de Formigas
    const sac = _weakestIdx(ctx.ownMon, ctx.ownSide);
    if (sac !== -1) { ctx.ownGY.push(ctx.ownMon[sac].card); ctx.ownMon[sac] = null; }
    let n = 0;
    for (let i = 0; i < 3 && n < 2; i++) {
      if (!ctx.ownMon[i]) { ctx.ownMon[i] = { card: _makeToken('Ficha Formiga', 500, 1200, 'Insect', 'EARTH', 4), pos: 'DEF', attacked: _isFirstTurnAttackLocked(ctx.ownSide), changedPos: false, atkMod: 0, defMod: 0, equipCount: 0 }; n++; }
    }
    return `${c.name}: invocou ${n} Ficha(s) Formiga (500/1200)!`;
  },
  24094653: (c, ctx) => { // Polimerização (funde 2 monstros → busca Fusão/Boss ou +1000 ATK)
    const fIdx = ctx.ownDeck.findIndex(x => String(x.type || '').includes('Fusion'));
    const m1 = _weakestIdx(ctx.ownMon, ctx.ownSide);
    if (fIdx !== -1 && m1 !== -1) {
      const fus = ctx.ownDeck.splice(fIdx, 1)[0];
      ctx.ownGY.push(ctx.ownMon[m1].card);
      ctx.ownMon[m1] = { card: fus, pos: 'ATK', attacked: _isFirstTurnAttackLocked(ctx.ownSide), changedPos: false, atkMod: 0, defMod: 0, equipCount: 0 };
      return `${c.name}: Invocação-Fusão de ${fus.name}!`;
    }
    const best = _strongestIdx(ctx.ownMon, ctx.ownSide, false);
    const hMon = ctx.ownHand.findIndex(x => x.type.includes('Monster'));
    if (best !== -1 && hMon !== -1) {
      const mat = ctx.ownHand.splice(hMon, 1)[0];
      ctx.ownGY.push(mat);
      const gain = Math.max(600, Math.round((Number(mat.atk) || 1000) * 0.5));
      ctx.ownMon[best].atkMod = (ctx.ownMon[best].atkMod || 0) + gain;
      return `${c.name}: fundiu ${mat.name} em ${ctx.ownMon[best].card.name} (+${gain} ATK)!`;
    }
    return `${c.name}: precisa de matérias de Fusão em campo/mão!`;
  },
  33550694: (c, ctx) => { duel.activeFieldCard = c; return EXTENDED_CARD_EFFECTS[24094653](c, ctx); }, // Portal de Fusão
  95286165: (c, ctx) => { // Desfusão
    const fIdx = ctx.foeMon.findIndex(m => m && String(m.card.type || '').includes('Fusion'));
    if (fIdx !== -1) { const m = ctx.foeMon[fIdx].card; ctx.foeGY.push(m); ctx.foeMon[fIdx] = null; return `${c.name}: desfez a Fusão ${m.name}!`; }
    return `${c.name}: nenhum Monstro de Fusão rival em campo.`;
  },
  90219263: (c, ctx) => { // Egotista Elegante (busca Irmãs de Lady Harpia ou Harpia na mão ou Baralho)
    const slot = ctx.ownMon.findIndex(s => s === null);
    if (slot === -1) return `${c.name}: campo de monstros cheio.`;
    const pickFrom = (arr) => {
      let idx = arr.findIndex(x => Number(x.id) === 12206212);
      if (idx === -1) idx = arr.findIndex(x => x.type.includes('Monster') && (hasCardName(x, 'Harpie') || hasCardName(x, 'Harpia')));
      return idx;
    };
    let h = null;
    const hi = pickFrom(ctx.ownHand);
    if (hi !== -1) h = ctx.ownHand.splice(hi, 1)[0];
    else {
      const di = pickFrom(ctx.ownDeck);
      if (di !== -1) h = ctx.ownDeck.splice(di, 1)[0];
    }
    if (h) {
      ctx.ownMon[slot] = { card: h, pos: 'ATK', attacked: _isFirstTurnAttackLocked(ctx.ownSide), changedPos: false, atkMod: 0, defMod: 0, equipCount: 0 };
      return `${c.name}: Invocou Especialmente ${h.name}!`;
    }
    return `${c.name}: nenhuma Harpia disponível na mão ou Baralho.`;
  },
  69542930: (c, ctx) => { // Dedicação Através da Luz e das Trevas
    const dmIdx = ctx.ownMon.findIndex(m => m && (m.card.id === 46986414 || hasCardName(m.card, 'Dark Magician')));
    if (dmIdx !== -1) {
      ctx.ownMon[dmIdx].atkMod = (ctx.ownMon[dmIdx].atkMod || 0) + 500;
      return `${c.name}: elevou ${ctx.ownMon[dmIdx].card.name} (+500 ATK)!`;
    }
    return `${c.name}: requer Mago Negro no campo.`;
  },
  96965364: (c, ctx) => { // Imitar Inseto
    const sac = _weakestIdx(ctx.ownMon, ctx.ownSide);
    const ins = ctx.ownDeck.findIndex(x => x.type.includes('Monster') && x.race === 'Insect');
    if (sac !== -1 && ins !== -1) {
      ctx.ownGY.push(ctx.ownMon[sac].card);
      const m = ctx.ownDeck.splice(ins, 1)[0];
      ctx.ownMon[sac] = { card: m, pos: 'ATK', attacked: _isFirstTurnAttackLocked(ctx.ownSide), changedPos: false, atkMod: 0, defMod: 0, equipCount: 0 };
      return `${c.name}: sacrificou 1 monstro e invocou ${m.name}!`;
    }
    return `${c.name}: requer 1 monstro no campo e 1 Inseto no Baralho.`;
  },
  22431243: (c, ctx) => { // Pílula de Ultra Evolução
    const sac = _weakestIdx(ctx.ownMon, ctx.ownSide);
    const dino = ctx.ownHand.findIndex(x => x.type.includes('Monster') && x.race === 'Dinosaur');
    if (sac !== -1 && dino !== -1) {
      ctx.ownGY.push(ctx.ownMon[sac].card);
      const m = ctx.ownHand.splice(dino, 1)[0];
      ctx.ownMon[sac] = { card: m, pos: 'ATK', attacked: _isFirstTurnAttackLocked(ctx.ownSide), changedPos: false, atkMod: 0, defMod: 0, equipCount: 0 };
      return `${c.name}: evoluiu para ${m.name}!`;
    }
    return `${c.name}: requer 1 monstro em campo e 1 Dinossauro na mão.`;
  },
  64389297: (c, ctx) => { // Labirinto Mágico (evolui Paredes do Labirinto → Parede das Sombras ou +600 DEF)
    const wallIdx = ctx.ownMon.findIndex(m => m && Number(m.card.id) === 67284908);
    if (wallIdx !== -1) {
      let shCard = null;
      const hi = ctx.ownHand.findIndex(x => Number(x.id) === 63162310);
      if (hi !== -1) shCard = ctx.ownHand.splice(hi, 1)[0];
      else {
        const di = ctx.ownDeck.findIndex(x => Number(x.id) === 63162310);
        if (di !== -1) shCard = ctx.ownDeck.splice(di, 1)[0];
      }
      if (shCard) {
        ctx.ownGY.push(ctx.ownMon[wallIdx].card);
        ctx.ownMon[wallIdx] = { card: shCard, pos: 'ATK', attacked: _isFirstTurnAttackLocked(ctx.ownSide), changedPos: false, atkMod: 0, defMod: 0, equipCount: 0 };
        return `🏰 ${c.name}: sacrificou Paredes do Labirinto e invocou ${shCard.name}!`;
      }
    }
    const idx = _strongestIdx(ctx.ownMon, ctx.ownSide, true);
    if (idx !== -1) {
      ctx.ownMon[idx].defMod = (ctx.ownMon[idx].defMod || 0) + 600;
      ctx.ownMon[idx].equipCount = (ctx.ownMon[idx].equipCount || 0) + 1;
      return `${c.name}: +600 DEF em ${ctx.ownMon[idx].card.name}!`;
    }
    return `${c.name}: nenhum monstro em campo.`;
  },
  21888494: (c, ctx) => { // O Escolhido
    const mi = ctx.ownHand.findIndex(x => x.type.includes('Monster'));
    const slot = ctx.ownMon.findIndex(s => s === null);
    if (mi !== -1 && slot !== -1) {
      const m = ctx.ownHand.splice(mi, 1)[0];
      ctx.ownMon[slot] = { card: m, pos: 'ATK', attacked: _isFirstTurnAttackLocked(ctx.ownSide), changedPos: false, atkMod: 0, defMod: 0, equipCount: 0 };
      return `${c.name}: Invocou Especialmente ${m.name} da mão!`;
    }
    return `${c.name}: sem monstro na mão ou campo cheio.`;
  },
  // Ritais oficiais
  41426869: (c, ctx) => _summonRitualHelper(ctx, c, 'Relinquished', 1),
  43417563: (c, ctx) => _summonRitualHelper(ctx, c, 'Performance of Sword', 6),
  94377247: (c, ctx) => _summonRitualHelper(ctx, c, 'Masked Beast', 8),
  59820352: (c, ctx) => _summonRitualHelper(ctx, c, 'Ritual', 6),
  80811661: (c, ctx) => _summonRitualHelper(ctx, c, 'Hungry Burger', 6),
  76806714: (c, ctx) => _summonRitualHelper(ctx, c, 'Crab Turtle', 8),
  // Mensagens do Espírito (Tábua do Destino — máx. 1 letra por turno, sem FTK!)
  94772232: (c, ctx) => {
    if (duel.destinyLastTurn === duel.turn) return `${c.name}: só é possível avançar 1 selo da Tábua do Destino por turno!`;
    duel.destinyLastTurn = duel.turn;
    duel.destinyLetters = (duel.destinyLetters || 0) + 1;
    if (duel.destinyLetters >= 5) { ctx.addFoeLP(-99999); duel.endReason = 'TÁBUA DO DESTINO (F-I-N-A-L)!'; }
    return `${c.name}: selo espiritual ativado (${duel.destinyLetters}/5)!`;
  },
  31893528: (c, ctx) => EXTENDED_CARD_EFFECTS[94772232](c, ctx),
  30170981: (c, ctx) => EXTENDED_CARD_EFFECTS[94772232](c, ctx),
  67287533: (c, ctx) => EXTENDED_CARD_EFFECTS[94772232](c, ctx),

  // ---------- ARMADILHAS ATIVAS / CONTÍNUAS / REATIVAS ----------
  94212438: (c, ctx) => EXTENDED_CARD_EFFECTS[94772232](c, ctx), // Tábua do Destino
  94192409: (c, ctx) => { // Aparelho de Evacuação Obrigatória
    const idx = _strongestIdx(ctx.foeMon, ctx.foeSide, false);
    if (idx === -1) return `${c.name}: nenhum monstro rival no campo.`;
    const m = ctx.foeMon[idx].card;
    ctx.foeHand.push(m); ctx.foeMon[idx] = null;
    return `${c.name}: devolveu ${m.name} para a mão do rival!`;
  },
  60082869: (c, ctx) => { // Tornado de Pó
    const idx = ctx.foeST.findIndex(s => s !== null);
    if (idx === -1) return `${c.name}: nenhuma M/A rival para destruir.`;
    const d = ctx.foeST[idx].card;
    ctx.foeGY.push(d); ctx.foeST[idx] = null;
    return `${c.name}: destruiu ${d.name}!`;
  },
  473469:   (c, ctx) => EXTENDED_CARD_EFFECTS[60082869](c, ctx), // Nevasca
  73079365: (c, ctx) => EXTENDED_CARD_EFFECTS[60082869](c, ctx), // Rajada
  36468556: (c, ctx) => { // Cessar-Fogo
    const fxCnt = [...duel.plrMon, ...duel.oppMon].filter(m => m && String(m.card.type || '').includes('Effect')).length;
    const dmg = Math.max(500, fxCnt * 500);
    ctx.addFoeLP(-dmg);
    return `${c.name}: causou ${dmg} de dano pelos Monstros de Efeito em campo!`;
  },
  21219755: (c, ctx) => { // Anel da Destruição
    const idx = _weakestIdx(ctx.ownMon, ctx.ownSide);
    if (idx !== -1) { ctx.ownGY.push(ctx.ownMon[idx].card); ctx.ownMon[idx] = null; }
    ctx.addFoeLP(-1000); ctx.addOwnLP(-1000);
    return `${c.name}: explosão causou 1000 de dano a ambos!`;
  },
  83887306: (c, ctx) => { // Ataque de Dois Gumes
    const fIdx = _strongestIdx(ctx.foeMon, ctx.foeSide, false);
    if (fIdx === -1) return `${c.name}: nenhum monstro rival.`;
    let sac = 0;
    for (let i = 0; i < 3 && sac < 2; i++) { if (ctx.ownMon[i]) { ctx.ownGY.push(ctx.ownMon[i].card); ctx.ownMon[i] = null; sac++; } }
    const d = ctx.foeMon[fIdx].card;
    ctx.foeGY.push(d); ctx.foeMon[fIdx] = null;
    return `${c.name}: sacrificou ${sac} monstro(s) e destruiu ${d.name}!`;
  },
  37580756: (c, ctx) => { // Michizure
    const fIdx = _strongestIdx(ctx.foeMon, ctx.foeSide, false);
    if (fIdx === -1) return `${c.name}: nenhum monstro rival.`;
    const d = ctx.foeMon[fIdx].card; ctx.foeGY.push(d); ctx.foeMon[fIdx] = null;
    return `${c.name}: levou ${d.name} junto ao Cemitério!`;
  },
  60866277: (c, ctx) => { // Treme-Terra
    const fIdx = _strongestIdx(ctx.foeMon, ctx.foeSide, false);
    if (fIdx === -1) return `${c.name}: nenhum monstro rival.`;
    const attr = String(ctx.foeMon[fIdx].card.attribute || '').toUpperCase();
    let n = 0;
    for (let i = 0; i < 3; i++) {
      if (ctx.foeMon[i] && String(ctx.foeMon[i].card.attribute || '').toUpperCase() === attr) {
        ctx.foeGY.push(ctx.foeMon[i].card); ctx.foeMon[i] = null; n++;
      }
    }
    return `${c.name}: destruiu ${n} monstro(s) de ${attr}!`;
  },
  32015116: (c, ctx) => { // Destruição Cega (d6)
    const roll = 1 + Math.floor(Math.random() * 6);
    let n = 0;
    [duel.plrMon, duel.oppMon].forEach((arr, si) => {
      for (let i = 0; i < 3; i++) {
        if (!arr[i]) continue;
        const lv = Number(arr[i].card.level) || 4;
        if ((roll < 6 && lv === roll) || (roll === 6 && lv >= 6)) {
          (si === 0 ? duel.plrGY : duel.oppGY).push(arr[i].card); arr[i] = null; n++;
        }
      }
    });
    return `${c.name}: dado = ${roll}! Destruiu ${n} monstro(s)!`;
  },
  6733059: (c, ctx) => { // Covil das Caveiras
    const fIdx = _strongestIdx(ctx.foeMon, ctx.foeSide, false);
    if (fIdx !== -1 && ctx.ownGY.length >= 2) {
      ctx.ownGY.pop(); ctx.ownGY.pop();
      const d = ctx.foeMon[fIdx].card; ctx.foeGY.push(d); ctx.foeMon[fIdx] = null;
      return `${c.name}: baniu 2 almas do GY e destruiu ${d.name}!`;
    }
    return `${c.name}: precisa de monstros no GY e alvo rival.`;
  },
  54109233: (c, ctx) => { // Dispensa Infinita
    let n = 0;
    for (let i = 0; i < 3; i++) {
      if (ctx.foeMon[i] && (Number(ctx.foeMon[i].card.level) || 4) <= 3) {
        ctx.foeGY.push(ctx.foeMon[i].card); ctx.foeMon[i] = null; n++;
      }
    }
    return `${c.name}: destruiu ${n} monstro(s) de Nível ≤ 3!`;
  },
  83133491: (c, ctx) => { // Gravidade Zero
    [...duel.plrMon, ...duel.oppMon].forEach(m => { if (m) m.pos = m.pos === 'ATK' ? 'DEF' : 'ATK'; });
    return `${c.name}: inverteu a posição de batalha de todos os monstros!`;
  },
  50045299: (c, ctx) => { // Jarro de Captura de Dragões
    let n = 0;
    [...duel.plrMon, ...duel.oppMon].forEach(m => { if (m && m.card.race === 'Dragon') { m.pos = 'DEF'; n++; } });
    return `${c.name}: colocou ${n} Dragão(ões) em Defesa!`;
  },
  18807108: (c, ctx) => { // Círculo da Profecia
    const idx = _strongestIdx(ctx.foeMon, ctx.foeSide, false);
    if (idx === -1) return `${c.name}: nenhum monstro rival.`;
    ctx.foeMon[idx].atkMod = (ctx.foeMon[idx].atkMod || 0) - 700;
    ctx.foeMon[idx].pos = 'DEF';
    return `${c.name}: aprisionou ${ctx.foeMon[idx].card.name} (-700 ATK e DEF)!`;
  },
  85742772: (c, ctx) => { // União Gravítica
    if (ctx.isPlr) duel.oppAttackLockTurns = Math.max(duel.oppAttackLockTurns || 0, 2);
    else duel.plrAttackLockTurns = Math.max(duel.plrAttackLockTurns || 0, 2);
    return `${c.name}: monstros de Nível 4+ travados por 2 turnos!`;
  },
  296499: (c, ctx) => { // A Regulamentação da Tribo
    if (ctx.isPlr) duel.oppAttackLockTurns = Math.max(duel.oppAttackLockTurns || 0, 1);
    return `${c.name}: ataques rivais selados neste turno!`;
  },
  69122763: (c, ctx) => { // Acordo do Fantasma (até fim do turno)
    const idx = _strongestIdx(ctx.ownMon, ctx.ownSide, false);
    if (idx === -1) return `${c.name}: nenhum monstro seu.`;
    const bonus = Math.max(200, ctx.ownGY.filter(x => x.type.includes('Monster')).length * 100);
    ctx.ownMon[idx].tempAtkMod = (ctx.ownMon[idx].tempAtkMod || 0) + bonus;
    return `${c.name}: ${ctx.ownMon[idx].card.name} ganhou +${bonus} ATK até o fim do turno!`;
  },
  56916805: (c, ctx) => { // Escoar Energia (até fim do turno)
    const idx = _strongestIdx(ctx.ownMon, ctx.ownSide, false);
    if (idx === -1) return `${c.name}: nenhum monstro seu.`;
    const bonus = Math.max(200, ctx.foeHand.length * 200);
    ctx.ownMon[idx].tempAtkMod = (ctx.ownMon[idx].tempAtkMod || 0) + bonus;
    ctx.ownMon[idx].tempDefMod = (ctx.ownMon[idx].tempDefMod || 0) + bonus;
    return `${c.name}: ${ctx.ownMon[idx].card.name} ganhou +${bonus} ATK/DEF até o fim do turno!`;
  },
  596051: (c, ctx) => { // Presa de Serpente (até fim do turno)
    const idx = _strongestIdx(ctx.foeMon, ctx.foeSide, true);
    if (idx === -1) return `${c.name}: nenhum monstro rival.`;
    ctx.foeMon[idx].tempDefMod = (ctx.foeMon[idx].tempDefMod || 0) - 500;
    return `${c.name}: ${ctx.foeMon[idx].card.name} perdeu -500 DEF até o fim do turno!`;
  },
  36868108: (c, ctx) => { // Vidro Blindado
    ctx.foeMon.forEach(m => { if (m && (m.atkMod || 0) > 0) m.atkMod = 0; });
    return `${c.name}: anulou os bônus de Equipamento do rival!`;
  },
  68400115: (c, ctx) => EXTENDED_CARD_EFFECTS[36868108](c, ctx), // Férias do Imperador
  7565547:  (c, ctx) => { // Poder Acumulado
    const oIdx = _strongestIdx(ctx.ownMon, ctx.ownSide, false);
    if (oIdx !== -1) { ctx.ownMon[oIdx].atkMod = (ctx.ownMon[oIdx].atkMod || 0) + 500; return `${c.name}: concentrou +500 ATK em ${ctx.ownMon[oIdx].card.name}!`; }
    return `${c.name}: nenhum monstro em campo.`;
  },
  98299011: (c, ctx) => { // Presente da Elfa Mística
    const cnt = [...duel.plrMon, ...duel.oppMon].filter(Boolean).length;
    const heal = Math.max(300, cnt * 300);
    ctx.addOwnLP(heal);
    return `${c.name}: recuperou +${heal} LP (${cnt} monstro(s) em campo)!`;
  },
  2130625:  (c, ctx) => { ctx.addOwnLP(1000); return `${c.name}: recuperou +1000 LP!`; }, // Curador Harmonioso
  35346968: (c, ctx) => { ctx.addOwnLP(500); return `${c.name}: desejos solenes (+500 LP)!`; }, // Desejos Solenes
  63689843: (c, ctx) => { ctx.addFoeLP(-700); return `${c.name}: contra-golpe causou 700 de dano!`; }, // Atacar e Receber
  21466326: (c, ctx) => { // Explosão das Ruínas
    if (ctx.ownGY.length >= 15) { ctx.addFoeLP(-3000); return `${c.name}: EXPLOSÃO DAS RUÍNAS (-3000 LP)!`; }
    ctx.addFoeLP(-500);
    return `${c.name}: menos de 15 cartas no GY — causou 500 de dano!`;
  },
  57585212: (c, ctx) => { // Botão de Autodestruição
    if (ctx.getFoeLP() - ctx.getOwnLP() >= 7000) { duel.plrLP = 0; duel.oppLP = 0; return `${c.name}: AUTODESTRUIÇÃO! Ambos os LP foram a 0!`; }
    return `${c.name}: exige diferença de 7000+ LP para ativar!`;
  },
  1918087:  (c, ctx) => { ctx.addFoeLP(-500); return `${c.name}: causou 500 de dano!`; }, // Oficial Goblin Menor
  84970821: (c, ctx) => { // Maldição das Trevas (300 por Magia no GY rival, máx 900)
    const spCnt = ctx.foeGY.filter(x => String(x.type || '').includes('Spell')).length;
    const dmg = Math.min(900, Math.max(300, spCnt * 300));
    ctx.addFoeLP(-dmg);
    return `${c.name}: maldição causou ${dmg} de dano (${spCnt} Magia(s) no GY rival)!`;
  },
  98139712: (c, ctx) => { const d = Math.min(1200, Math.max(300, ctx.foeGY.length * 100)); ctx.addFoeLP(-d); return `${c.name}: causou ${d} de dano pelo Cemitério rival!`; }, // Convite da Caveira
  33737664: (c, ctx) => { const d = Math.min(900, Math.max(300, ctx.foeGY.length * 100)); ctx.addFoeLP(-d); return `${c.name}: retribuição causou ${d} de dano!`; }, // Retribuição do Ladrão de Túmulos
  94256039: (c, ctx) => { duel.babelCounters = (duel.babelCounters || 0) + 1; if (duel.babelCounters >= 4) { duel.babelCounters = 0; ctx.addFoeLP(-3000); return `${c.name}: 4º CONTADOR! 3000 de dano!`; } ctx.addFoeLP(-400); return `${c.name}: contador mágico ${duel.babelCounters}/4 (-400 LP)!`; }, // Torre de Babel
  21237481: (c, ctx) => { // Esmagador de Magia Tipo Zero
    const sp = ctx.ownHand.findIndex(x => x.type.includes('Spell'));
    if (sp !== -1) ctx.ownGY.push(ctx.ownHand.splice(sp, 1)[0]);
    ctx.addFoeLP(-500);
    return `${c.name}: causou 500 de dano!`;
  },
  35316708: (c, ctx) => { // Selo do Tempo
    if (ctx.isPlr) duel.oppSkipDraw = true; else duel.plrSkipDraw = true;
    return `${c.name}: oponente pulará a próxima Fase de Compra!`;
  },
  49587034: (c, ctx) => { // Espada Força da Luz
    if (ctx.foeHand.length > 0) { const rm = ctx.foeHand.pop(); ctx.foeGY.push(rm); return `${c.name}: baniu ${rm.name} da mão rival!`; }
    return `${c.name}: mão rival vazia.`;
  },
  88279736: (c, ctx) => { if (ctx.foeHand.length > 0) { const d = ctx.foeHand.pop(); ctx.foeGY.push(d); if (typeof onCardDiscardedByOpponent === 'function') onCardDiscardedByOpponent(d, ctx.foeSide); return `${c.name}: roubou e descartou ${d.name} da mão rival!`; } return `${c.name}: mão rival vazia.`; }, // Goblin Larápio
  83258273: (c, ctx) => { if (ctx.foeDeck.length > 0) { const d = ctx.foeDeck.shift(); ctx.foeGY.push(d); if (typeof onCardMilledByOpponent === 'function') onCardMilledByOpponent(d, ctx.foeSide); return `${c.name}: millou ${d.name} do Baralho rival!`; } return `${c.name}: baralho rival vazio.`; }, // Zumbi Larápio
  74923978: (c, ctx) => { if (ctx.foeHand.length > 0) { const d = ctx.foeHand.pop(); ctx.foeGY.push(d); if (typeof onCardDiscardedByOpponent === 'function') onCardDiscardedByOpponent(d, ctx.foeSide); return `${c.name}: forçou rival a descartar ${d.name}!`; } return `${c.name}: mão rival vazia.`; }, // Requisição Forçada
  36280194: (c, ctx) => { // Soldado de Reforço
    let n = 0;
    for (let i = ctx.ownGY.length - 1; i >= 0 && n < 3; i--) {
      const m = ctx.ownGY[i];
      if (m.type.includes('Monster') && (Number(m.atk) || 0) <= 1500) { ctx.ownHand.push(ctx.ownGY.splice(i, 1)[0]); n++; }
    }
    return n > 0 ? `${c.name}: recuperou ${n} soldado(s) do Cemitério!` : `${c.name}: nenhum monstro ≤ 1500 ATK no Cemitério.`;
  },
  48539234: (c, ctx) => { // Apropriar (2 cartas só se rival tiver >=5 na mão; senão 1)
    const count = ctx.foeHand.length >= 5 ? 2 : 1;
    let d = 0;
    for (let i = 0; i < count && ctx.ownDeck.length > 0; i++) { ctx.ownHand.push(ctx.ownDeck.shift()); d++; }
    return `${c.name}: comprou ${d} carta(s)!`;
  },
  37313786: (c, ctx) => { // Aposta
    if (Math.random() < 0.5) {
      let d = 0;
      while (ctx.ownHand.length < 5 && ctx.ownDeck.length > 0) { ctx.ownHand.push(ctx.ownDeck.shift()); d++; }
      return `${c.name} (GANHOU)! Comprou ${d} carta(s)!`;
    }
    return `${c.name} (PERDEU)! A moeda não ajudou desta vez.`;
  },
  61705417: (c, ctx) => { // Assaltante de Túmulos
    const si = ctx.foeGY.findIndex(x => x.type.includes('Spell'));
    if (si !== -1) { const sp = ctx.foeGY.splice(si, 1)[0]; ctx.ownHand.push(sp); ctx.addOwnLP(-1000); return `${c.name}: roubou ${sp.name} do GY rival (-1000 LP)!`; }
    return `${c.name}: nenhuma Magia no Cemitério rival.`;
  },
  95472621: (c, ctx) => { duel.plrGY.length = 0; duel.oppGY.length = 0; return `${c.name}: baniu todas as cartas de ambos os Cemitérios!`; }, // Grande Queimada
  20374520: (c, ctx) => EXTENDED_CARD_EFFECTS[94192409](c, ctx), // Vai-te Embora, Tratante!
  9074847:  (c, ctx) => { // Motim Geral
    for (let i = 0; i < 3; i++) {
      if (duel.plrMon[i]) { duel.plrHand.push(duel.plrMon[i].card); duel.plrMon[i] = null; }
      if (duel.oppMon[i]) { duel.oppHand.push(duel.oppMon[i].card); duel.oppMon[i] = null; }
    }
    return `${c.name}: devolveu todos os monstros do campo para as mãos!`;
  },
  // Utilitárias / Contínuas / Counters ativadas manualmente
  74701381: (c, ctx) => { const idx = _strongestIdx(ctx.ownMon, ctx.ownSide, false); if (idx !== -1) ctx.ownMon[idx].atkMod = (ctx.ownMon[idx].atkMod || 0) + 300; return `${c.name}: alterou o DNA em campo (+300 ATK)!`; }, // Cirurgia ao DNA
  56769674: (c, ctx) => { const idx = _strongestIdx(ctx.ownMon, ctx.ownSide, false); if (idx !== -1) ctx.ownMon[idx].atkMod = (ctx.ownMon[idx].atkMod || 0) + 300; return `${c.name}: alterou o Atributo em campo (+300 ATK)!`; }, // Transplante de DNA
  62867251: (c, ctx) => { ctx.foeMon.forEach(m => { if (m) m.pos = 'ATK'; }); return `${c.name}: revelou todos os monstros rivais para ATK!`; }, // Luz da Intervenção
  29549364: (c, ctx) => { if (ctx.isPlr) duel.oppTributeLockTurns = 2; else duel.plrTributeLockTurns = 2; return `${c.name}: tributos rivais bloqueados por 2 turnos!`; }, // Máscara da Restrição
  75646520: (c, ctx) => EXTENDED_CARD_EFFECTS[60082869](c, ctx), // Detector de Metal
  8951260:  (c, ctx) => ctx.foeHand.length ? `${c.name}: mão rival contém ${ctx.foeHand.map(x => x.name).slice(0, 3).join(', ')}!` : `${c.name}: mão rival vazia.`, // Jogo de Respeito
  34694160: (c, ctx) => { ctx.addFoeLP(1000); return EXTENDED_CARD_EFFECTS[8951260](c, ctx); }, // Olho Mágico da Verdade
  33950246: (c, ctx) => { return `${c.name}: efeitos de Virar (Flip) anulados!`; }, // Comando Real
  3819470:  (c, ctx) => { ctx.addOwnLP(-1000); return EXTENDED_CARD_EFFECTS[60082869](c, ctx); }, // Sete Ferramentas do Bandido
  19252988: (c, ctx) => EXTENDED_CARD_EFFECTS[60082869](c, ctx), // Bloqueador de Armadilhas
  23471572: (c, ctx) => { ctx.addOwnLP(300); return `${c.name}: pulou custos da Fase de Apoio (+300 LP)!`; }, // Livro da Lei do Salomão
  20644748: (c, ctx) => { return `${c.name}: limitou o espaço de campo do oponente!`; }, // Colapso Espacial

  // Fallbacks manuais para as reativas caso o jogador clique diretamente nelas
  62279055: (c, ctx) => { const idx = _strongestIdx(ctx.foeMon, ctx.foeSide, false); const d = idx !== -1 ? Math.floor(getDynamicAtk(ctx.foeMon[idx], ctx.foeSide) / 2) : 500; ctx.addFoeLP(-d); return `${c.name}: disparou ${d} de dano mágico!`; },
  96355986: (c, ctx) => { const idx = _strongestIdx(ctx.foeMon, ctx.foeSide, false); const h = idx !== -1 ? getDynamicAtk(ctx.foeMon[idx], ctx.foeSide) : 800; ctx.addOwnLP(h); return `${c.name}: recuperou +${h} LP!`; },
  57882509: (c, ctx) => { const idx = _strongestIdx(ctx.foeMon, ctx.foeSide, false); if (idx !== -1) ctx.foeMon[idx].atkMod = (ctx.foeMon[idx].atkMod || 0) - 700; return `${c.name}: reduziu -700 ATK do monstro rival!`; },
  22359980: (c, ctx) => { const idx = _strongestIdx(ctx.foeMon, ctx.foeSide, false); if (idx !== -1) ctx.foeMon[idx].atkMod = (ctx.foeMon[idx].atkMod || 0) - Math.floor(getDynamicAtk(ctx.foeMon[idx], ctx.foeSide) / 2); return `${c.name}: cortou pela metade o ATK do rival!`; },
  21598948: (c, ctx) => { const idx = _strongestIdx(ctx.foeMon, ctx.foeSide, false); if (idx !== -1 && Math.random() < 0.5) { ctx.foeMon[idx].atkMod = -9999; return `${c.name} (CARA): ATK rival caiu para 0!`; } return `${c.name} (COROA): sem efeito!`; },
  21597117: (c, ctx) => EXTENDED_CARD_EFFECTS[21888494](c, ctx),
  93599951: (c, ctx) => EXTENDED_CARD_EFFECTS[25880422](c, ctx),
  81210420: (c, ctx) => EXTENDED_CARD_EFFECTS[60764581](c, ctx),
  5616412:  (c, ctx) => EXTENDED_CARD_EFFECTS[97169186](c, ctx),
  18605135: (c, ctx) => EXTENDED_CARD_EFFECTS[23615409](c, ctx),
  21558682: (c, ctx) => EXTENDED_CARD_EFFECTS[21770260](c, ctx),
  59560625: (c, ctx) => EXTENDED_CARD_EFFECTS[25880422](c, ctx),
  98069388: (c, ctx) => EXTENDED_CARD_EFFECTS[56830749](c, ctx),
  41420027: (c, ctx) => { ctx.addOwnLP(-Math.floor(ctx.getOwnLP() / 2)); return EXTENDED_CARD_EFFECTS[37580756](c, ctx); },
  42578427: (c, ctx) => { const idx = ctx.foeMon.findIndex(m => m && getDynamicAtk(m, ctx.foeSide) <= 500); if (idx !== -1) { ctx.foeGY.push(ctx.foeMon[idx].card); ctx.foeMon[idx] = null; return `${c.name}: destruiu monstro rival (ATK ≤ 500)!`; } return `${c.name}: nenhum monstro rival ≤ 500 ATK.`; },
  15083728: (c, ctx) => { const idx = ctx.foeMon.findIndex(m => m && getDynamicDef(m) <= 500); if (idx !== -1) { ctx.foeGY.push(ctx.foeMon[idx].card); ctx.foeMon[idx] = null; return `${c.name}: destruiu monstro rival (DEF ≤ 500)!`; } return `${c.name}: nenhum monstro rival ≤ 500 DEF.`; },
  1248895:  (c, ctx) => EXTENDED_CARD_EFFECTS[83258273](c, ctx),
  57139487: (c, ctx) => { const idx = ctx.foeMon.findIndex(m => m && getDynamicAtk(m, ctx.foeSide) <= 1000); if (idx !== -1) { ctx.foeMon[idx] = null; return `${c.name}: baniu monstro rival ≤ 1000 ATK!`; } return `${c.name}: nenhum alvo ≤ 1000 ATK.`; },
  58621589: (c, ctx) => { ctx.foeMon.forEach(m => { if (m) m.pos = 'ATK'; }); return `${c.name}: forçou monstros rivais para ATK!`; },
  77414722: (c, ctx) => EXTENDED_CARD_EFFECTS[60082869](c, ctx),
  59344077: (c, ctx) => EXTENDED_CARD_EFFECTS[60082869](c, ctx),
  58851034: (c, ctx) => EXTENDED_CARD_EFFECTS[60082869](c, ctx),
  61740673: (c, ctx) => EXTENDED_CARD_EFFECTS[60082869](c, ctx),
  70344351: (c, ctx) => EXTENDED_CARD_EFFECTS[60082869](c, ctx),
  17653779: (c, ctx) => EXTENDED_CARD_EFFECTS[60082869](c, ctx),
  58607704: (c, ctx) => EXTENDED_CARD_EFFECTS[60082869](c, ctx),
  49251811: (c, ctx) => EXTENDED_CARD_EFFECTS[60082869](c, ctx),
  12253117: (c, ctx) => { duel.activeFieldCard = null; return `${c.name}: anulou a Magia de Campo ativa!`; },
  3027001:  (c, ctx) => { return `${c.name}: protegeu suas Armadilhas!`; },

  // Forbidden Memories Classic Spells & Traps
  77754944: (c, ctx) => { const idx = _strongestIdx(ctx.foeMon, ctx.foeSide, false); if (idx !== -1) { const k = ctx.foeMon[idx].card; ctx.foeGY.push(k); ctx.foeMon[idx] = null; return `${c.name}: destruiu ${k.name}!`; } return `${c.name}: nenhum monstro rival em campo.`; }, // Ruína Generalizada
  41356845: (c, ctx) => { const idx = ctx.foeMon.findIndex(m => m && getDynamicDef(m) <= 2000); if (idx !== -1) { const k = ctx.foeMon[idx].card; ctx.foeGY.push(k); ctx.foeMon[idx] = null; return `${c.name}: destruiu ${k.name} (DEF ≤ 2000)!`; } return `${c.name}: nenhum monstro rival com DEF ≤ 2000.`; }, // Buraco Armadilha Ácido
  78977532: (c, ctx) => { const idx = ctx.foeMon.findIndex(m => m && getDynamicAtk(m, ctx.foeSide) <= 1500); if (idx !== -1) { const k = ctx.foeMon[idx].card; ctx.foeGY.push(k); ctx.foeMon[idx] = null; return `${c.name}: destruiu ${k.name} (ATK ≤ 1500)!`; } return `${c.name}: nenhum monstro rival com ATK ≤ 1500.`; }, // Armadilha de Urso
  15361130: (c, ctx) => { const idx = ctx.foeMon.findIndex(m => m && getDynamicAtk(m, ctx.foeSide) <= 2000); if (idx !== -1) { const k = ctx.foeMon[idx].card; ctx.foeGY.push(k); ctx.foeMon[idx] = null; return `${c.name}: destruiu ${k.name} (ATK ≤ 2000)!`; } return `${c.name}: nenhum monstro rival com ATK ≤ 2000.`; }, // Fio Invisível
  57728570: (c, ctx) => { let cnt = 0; for (let i = 0; i < 3; i++) { if (ctx.foeMon[i] && getDynamicAtk(ctx.foeMon[i], ctx.foeSide) >= 1500) { ctx.foeGY.push(ctx.foeMon[i].card); ctx.foeMon[i] = null; cnt++; } } return cnt ? `☣️ ${c.name}: destruiu ${cnt} monstro(s) rival(is) com 1500+ ATK!` : `${c.name}: nenhum monstro rival com 1500+ ATK.`; }, // Vírus Esmaga-Card
  18807109: (c, ctx) => { const idx = _strongestIdx(ctx.foeMon, ctx.foeSide, false); if (idx !== -1) { ctx.foeMon[idx].atkMod = (ctx.foeMon[idx].atkMod || 0) - 700; ctx.foeMon[idx].bindTurns = 2; return `⛓️ ${c.name}: aprisionou ${ctx.foeMon[idx].card.name} (-700 ATK, bloqueado por 2 turnos)!`; } return `${c.name}: nenhum alvo rival.`; }, // Círculo da Profecia
  29267084: (c, ctx) => { const idx = _strongestIdx(ctx.foeMon, ctx.foeSide, false); if (idx !== -1) { ctx.foeMon[idx].atkMod = (ctx.foeMon[idx].atkMod || 0) - 700; ctx.foeMon[idx].bindTurns = 2; return `⛓️ ${c.name}: amaldiçoou ${ctx.foeMon[idx].card.name} (-700 ATK, bloqueado por 2 turnos)!`; } return `${c.name}: nenhum alvo rival.`; }, // Feitiço Sombra
  37390589: (c, ctx) => { // Kunai com Corrente
    const own = _strongestIdx(ctx.ownMon, ctx.ownSide, false);
    const foe = _strongestIdx(ctx.foeMon, ctx.foeSide, false);
    if (own !== -1) {
      ctx.ownMon[own].atkMod = (ctx.ownMon[own].atkMod || 0) + 500;
      ctx.ownMon[own].equipCount = (ctx.ownMon[own].equipCount || 0) + 1;
    }
    if (foe !== -1) ctx.foeMon[foe].pos = 'DEF';
    return `${c.name}: +500 ATK e girou o rival para DEF!`;
  },
  68540059: (c, ctx) => { // Metalmorfo (evolui Zoa → Metalzoa ou +300 + metade do ATK rival)
    const zoaIdx = ctx.ownMon.findIndex(m => m && Number(m.card.id) === 24311372);
    if (zoaIdx !== -1) {
      let mzCard = null;
      const hi = ctx.ownHand.findIndex(x => Number(x.id) === 50705071);
      if (hi !== -1) mzCard = ctx.ownHand.splice(hi, 1)[0];
      else {
        const di = ctx.ownDeck.findIndex(x => Number(x.id) === 50705071);
        if (di !== -1) mzCard = ctx.ownDeck.splice(di, 1)[0];
      }
      if (mzCard) {
        ctx.ownGY.push(ctx.ownMon[zoaIdx].card);
        ctx.ownMon[zoaIdx] = { card: mzCard, pos: 'ATK', attacked: _isFirstTurnAttackLocked(ctx.ownSide), changedPos: false, atkMod: 0, defMod: 0, equipCount: 0 };
        return `⚙️ ${c.name}: sacrificou Zoa e invocou ${mzCard.name}!`;
      }
    }
    const own = _strongestIdx(ctx.ownMon, ctx.ownSide, false);
    const foe = _strongestIdx(ctx.foeMon, ctx.foeSide, false);
    if (own !== -1) {
      const extra = foe !== -1 ? Math.floor(getDynamicAtk(ctx.foeMon[foe], ctx.foeSide) / 2) : 0;
      ctx.ownMon[own].atkMod = (ctx.ownMon[own].atkMod || 0) + 300 + extra;
      ctx.ownMon[own].defMod = (ctx.ownMon[own].defMod || 0) + 300;
      ctx.ownMon[own].equipCount = (ctx.ownMon[own].equipCount || 0) + 1;
      return `${c.name}: ${ctx.ownMon[own].card.name} ganhou +${300 + extra} ATK e +300 DEF!`;
    }
    return `${c.name}: nenhum monstro seu em campo.`;
  },
  77622396: (c, ctx) => { ctx.foeMon.forEach(m => { if (m && (m.atkMod || 0) > 0) m.atkMod = -m.atkMod; }); return `${c.name}: inverteu todos os bônus de ATK do rival!`; }, // Armadilha de Inversão
  4149689:  (c, ctx) => { ctx.addFoeLP(-500); return `${c.name}: rajada de vento causou 500 de dano!`; }, // Leque Goblin
  40633297: (c, ctx) => { // Alergia ao Simochi
    if (ctx.isPlr) duel.simochiOnOpp = true;
    else duel.simochiOnPlr = true;
    ctx.addFoeLP(-500);
    return `${c.name}: curas do rival agora causam dano! (-500 LP)`;
  },
  // Jarro de Captura de Dragões já definido em 1053 (mantém única definição)
  90873992: (c, ctx) => { let cnt = 0; for (let i = 0; i < 3; i++) { if (ctx.foeMon[i] && ctx.foeMon[i].card.race === 'Warrior') { const dead = ctx.foeMon[i]; ctx.foeGY.push(dead.card); ctx.foeMon[i] = null; if (typeof triggerBlackPendantBurn === 'function') triggerBlackPendantBurn(dead, ctx.foeSide); cnt++; } if (ctx.ownMon[i] && ctx.ownMon[i].card.race === 'Warrior') { const dead = ctx.ownMon[i]; ctx.ownGY.push(dead.card); ctx.ownMon[i] = null; if (typeof triggerBlackPendantBurn === 'function') triggerBlackPendantBurn(dead, ctx.ownSide); cnt++; } } return cnt ? `${c.name}: destruiu ${cnt} Guerreiro(s) no campo!` : `${c.name}: nenhum Guerreiro em campo.`; }, // Eliminação de Guerreiros
  20101223: (c, ctx) => { let cnt = 0; for (let i = 0; i < 3; i++) { if (ctx.foeMon[i] && ctx.foeMon[i].card.race === 'Rock') { const dead = ctx.foeMon[i]; ctx.foeGY.push(dead.card); ctx.foeMon[i] = null; if (typeof triggerBlackPendantBurn === 'function') triggerBlackPendantBurn(dead, ctx.foeSide); cnt++; } if (ctx.ownMon[i] && ctx.ownMon[i].card.race === 'Rock') { const dead = ctx.ownMon[i]; ctx.ownGY.push(dead.card); ctx.ownMon[i] = null; if (typeof triggerBlackPendantBurn === 'function') triggerBlackPendantBurn(dead, ctx.ownSide); cnt++; } } return cnt ? `${c.name}: destruiu ${cnt} monstro(s) Rocha no campo!` : `${c.name}: nenhum monstro Rocha em campo.`; }, // Fôlego da Luz
  21323861: (c, ctx) => { let cnt = 0; for (let i = 0; i < 3; i++) { if (ctx.foeMon[i] && ctx.foeMon[i].card.race === 'Machine') { const dead = ctx.foeMon[i]; ctx.foeGY.push(dead.card); ctx.foeMon[i] = null; if (typeof triggerBlackPendantBurn === 'function') triggerBlackPendantBurn(dead, ctx.foeSide); cnt++; } if (ctx.ownMon[i] && ctx.ownMon[i].card.race === 'Machine') { const dead = ctx.ownMon[i]; ctx.ownGY.push(dead.card); ctx.ownMon[i] = null; if (typeof triggerBlackPendantBurn === 'function') triggerBlackPendantBurn(dead, ctx.ownSide); cnt++; } } return cnt ? `${c.name}: destruiu ${cnt} Máquina(s) no campo!` : `${c.name}: nenhuma Máquina em campo.`; }, // Chuva Ácida
  56606928: (c, ctx) => { let cnt = 0; for (let i = 0; i < 3; i++) { if (ctx.foeMon[i] && ctx.foeMon[i].card.race === 'Fish') { const dead = ctx.foeMon[i]; ctx.foeGY.push(dead.card); ctx.foeMon[i] = null; if (typeof triggerBlackPendantBurn === 'function') triggerBlackPendantBurn(dead, ctx.foeSide); cnt++; } if (ctx.ownMon[i] && ctx.ownMon[i].card.race === 'Fish') { const dead = ctx.ownMon[i]; ctx.ownGY.push(dead.card); ctx.ownMon[i] = null; if (typeof triggerBlackPendantBurn === 'function') triggerBlackPendantBurn(dead, ctx.ownSide); cnt++; } } return cnt ? `${c.name}: destruiu ${cnt} monstro(s) Peixe no campo!` : `${c.name}: nenhum Peixe em campo.`; }, // Aridez Eterna
  94716515: (c, ctx) => { let cnt = 0; for (let i = 0; i < 3; i++) { if (ctx.foeMon[i] && ctx.foeMon[i].card.race === 'Insect') { const dead = ctx.foeMon[i]; ctx.foeGY.push(dead.card); ctx.foeMon[i] = null; if (typeof triggerBlackPendantBurn === 'function') triggerBlackPendantBurn(dead, ctx.foeSide); cnt++; } if (ctx.ownMon[i] && ctx.ownMon[i].card.race === 'Insect') { const dead = ctx.ownMon[i]; ctx.ownGY.push(dead.card); ctx.ownMon[i] = null; if (typeof triggerBlackPendantBurn === 'function') triggerBlackPendantBurn(dead, ctx.ownSide); cnt++; } } return cnt ? `${c.name}: destruiu ${cnt} Inseto(s) no campo!` : `${c.name}: nenhum Inseto em campo.`; }, // Aerossol Erradicador
  69666645: (c, ctx) => { ctx.ownMon.forEach(m => { if (m && (m.atkMod || 0) < 0) m.atkMod = 0; }); if (duel.activeFieldCard) duel.activeFieldCard = null; return `${c.name}: removeu maldições e limpou o Campo!`; }, // Quebra-Maldição
  47852924: (c, ctx) => { ctx.addOwnLP(800); return `${c.name}: recuperou +800 LP!`; }, // Alma do Puro
  73134082: (c, ctx) => { ctx.addFoeLP(-600); return `${c.name}: causou 600 de dano de fogo!`; }, // Chama Final
  58074572: (c, ctx) => { ctx.addOwnLP(200); return `${c.name}: recuperou +200 LP!`; }, // Mooyan Curry
  84257640: (c, ctx) => { ctx.addOwnLP(1000); return `${c.name}: recuperou +1000 LP!`; }, // Dian Keto
  19523799: (c, ctx) => { ctx.addFoeLP(-800); return `${c.name}: causou 800 de dano direto!`; }, // Ookazi
  45895206: (c, ctx) => { // Luz que Penetra as Trevas (revela e dispara FLIP!)
    let cnt = 0;
    ctx.foeMon.forEach(m => {
      if (m) {
        const wasFd = Boolean(m.facedown);
        m.facedown = false;
        m.pos = 'ATK';
        cnt++;
        if (wasFd && typeof triggerFlipEffect === 'function') triggerFlipEffect(m, ctx.foeSide);
      }
    });
    return cnt ? `${c.name}: revelou todos os monstros rivais para ATK!` : `${c.name}: nenhum monstro rival em campo.`;
  },
  63102017: (c, ctx) => { // Impedir a Defesa (revela e dispara FLIP!)
    const idx = ctx.foeMon.findIndex(m => m && m.pos === 'DEF');
    if (idx !== -1) {
      const m = ctx.foeMon[idx];
      const wasFd = Boolean(m.facedown);
      m.facedown = false;
      m.pos = 'ATK';
      if (wasFd && typeof triggerFlipEffect === 'function') triggerFlipEffect(m, ctx.foeSide);
      return `${c.name}: forçou ${m.card.name} para ATK!`;
    }
    return `${c.name}: nenhum monstro rival em DEF.`;
  },

  // Rituais Clássicos do FM1 (invocam o Ritual da mão sacrificando 1 monstro em campo, ou fortalecem se já estiver em campo)
  56483330: (c, ctx) => { // Ritual do Guardião do Portão
    const hIdx = ctx.ownHand.findIndex(x => Number(x.id) === 25833572);
    const sac = _weakestIdx(ctx.ownMon, ctx.ownSide);
    if (hIdx !== -1 && sac !== -1) {
      ctx.ownGY.push(ctx.ownMon[sac].card);
      const mon = ctx.ownHand.splice(hIdx, 1)[0];
      ctx.ownMon[sac] = { card: mon, pos: 'ATK', attacked: _isFirstTurnAttackLocked(ctx.ownSide), changedPos: false, atkMod: 0, defMod: 0, equipCount: 0 };
      return `✨ ${c.name}: sacrificou 1 monstro e invocou ${mon.name}!`;
    }
    const gIdx = ctx.ownMon.findIndex(m => m && [25833572, 25955164, 98434877, 62340868].includes(Number(m.card.id)));
    if (gIdx !== -1) { ctx.ownMon[gIdx].atkMod = (ctx.ownMon[gIdx].atkMod || 0) + 500; return `✨ ${c.name}: fortaleceu ${ctx.ownMon[gIdx].card.name} (+500 ATK)!`; }
    return `${c.name}: precisa de Guardião do Portão na mão e 1 monstro em campo.`;
  },
  55761792: (c, ctx) => { // Ritual do Lustro Negro
    const hIdx = ctx.ownHand.findIndex(x => Number(x.id) === 5405694 || (x.type.includes('Ritual') && x.race === 'Warrior'));
    const sac = _weakestIdx(ctx.ownMon, ctx.ownSide);
    if (hIdx !== -1 && sac !== -1) {
      ctx.ownGY.push(ctx.ownMon[sac].card);
      const mon = ctx.ownHand.splice(hIdx, 1)[0];
      ctx.ownMon[sac] = { card: mon, pos: 'ATK', attacked: _isFirstTurnAttackLocked(ctx.ownSide), changedPos: false, atkMod: 0, defMod: 0, equipCount: 0 };
      return `⚔️ ${c.name}: Invocação-Ritual de ${mon.name}!`;
    }
    return `${c.name}: precisa de um Monstro Ritual Guerreiro na mão e 1 monstro em campo.`;
  },
  76792184: (c, ctx) => { // Ritual de Magia Negra
    const hIdx = ctx.ownHand.findIndex(x => Number(x.id) === 30208479 || (x.type.includes('Ritual') && x.race === 'Spellcaster'));
    const sac = _weakestIdx(ctx.ownMon, ctx.ownSide);
    if (hIdx !== -1 && sac !== -1) {
      ctx.ownGY.push(ctx.ownMon[sac].card);
      const mon = ctx.ownHand.splice(hIdx, 1)[0];
      ctx.ownMon[sac] = { card: mon, pos: 'ATK', attacked: _isFirstTurnAttackLocked(ctx.ownSide), changedPos: false, atkMod: 0, defMod: 0, equipCount: 0 };
      return `🔮 ${c.name}: Invocação-Ritual de ${mon.name}!`;
    }
    return `${c.name}: precisa de um Monstro Ritual Mago na mão e 1 monstro em campo.`;
  },
  17928958: (c, ctx) => { // Ritual do Dragão Definitivo
    const hIdx = ctx.ownHand.findIndex(x => x.type.includes('Ritual') || x.type.includes('Fusion'));
    const sac = _weakestIdx(ctx.ownMon, ctx.ownSide);
    if (hIdx !== -1 && sac !== -1) {
      ctx.ownGY.push(ctx.ownMon[sac].card);
      const mon = ctx.ownHand.splice(hIdx, 1)[0];
      ctx.ownMon[sac] = { card: mon, pos: 'ATK', attacked: _isFirstTurnAttackLocked(ctx.ownSide), changedPos: false, atkMod: 0, defMod: 0, equipCount: 0 };
      return `🐉 ${c.name}: Invocação-Ritual de ${mon.name}!`;
    }
    const best = _strongestIdx(ctx.ownMon, ctx.ownSide, false);
    if (best !== -1) { ctx.ownMon[best].atkMod = (ctx.ownMon[best].atkMod || 0) + 500; ctx.ownMon[best].defMod = (ctx.ownMon[best].defMod || 0) + 500; return `🐉 ${c.name}: energizou ${ctx.ownMon[best].card.name} (+500 ATK/DEF)!`; }
    return `${c.name}: requer 1 monstro em campo.`;
  }
};

function applyExtendedCardEffect(card, side) {
  if (!card) return null;
  const fn = EXTENDED_CARD_EFFECTS[Number(card.id)];
  if (!fn) return null;
  return fn(card, _fxCtx(side));
}
