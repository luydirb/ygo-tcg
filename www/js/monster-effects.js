'use strict';

/* ============================================================================
   MONSTER-EFFECTS.JS — MOTOR COMPLETO DE MONSTROS DE EFEITO (205 CARTAS)
   - Desvantagens oficiais de ★4 fortes (Goblin Attack Force, Jirai Gumo, etc.)
   - Auras dinâmicas de ATK/DEF (Atributos, GY, Mão, Equipamentos)
   - Combate (Perfurante, Ataque Duplo, Sanga/Suijin/Kazejin, Direto, Ao Destruir)
   - Buscadores / Recrutadores ao morrer em batalha (Tomate, Anjo, Rato, etc.)
   - Efeitos Ao Invocar, FLIP, Mudança de Posição e Standby Phase
   ============================================================================ */

const MONSTER_PIERCING_IDS = new Set([
  65287621, // Driceratops Negro
  79870141, // Besta Louca da Espada
  76909279  // Touro Guerreiro Enfurecido (também dá piercing a Besta/Besta Alada/Besta-Guerreira)
]);

const MONSTER_DIRECT_ATTACK_IDS = new Set([
  32809211, // Jinzo Nº 7
  98049915, // Lâmpada Mística
  21347810, // Flor Arco-íris
  5901497,  // Sósia da Rainha
  12472242, // Leghul
  58861941  // Ooguchi
]);

const MONSTER_TOON_IDS = new Set([53183600, 91842653, 38369349, 65458948]);

const MONSTER_DOUBLE_ATTACK_IDS = new Set([
  22609617, // Mataza, o Surpreendente
  21015833  // Cavaleiro Hayabusa
]);

const MONSTER_ZERO_ATTACKER_ONCE_IDS = new Set([
  25955164, // Sanga do Trovão
  98434877, // Suijin
  62340868  // Kazejin
]);

// Auras de Atributo em campo (+500 para um atributo, -400 para o oposto)
const MONSTER_ATTR_AURAS = {
  28470714: { up: 'WIND',  down: 'EARTH' }, // Mosca-Lâmina
  68658728: { up: 'FIRE',  down: 'WATER' }, // Quimera Pequena
  8201910:  { up: 'WATER', down: 'FIRE'  }, // Menino Estrela
  80741828: { up: 'DARK',  down: 'LIGHT' }, // Aprendiz de Bruxa
  67629977: { up: 'LIGHT', down: 'DARK'  }, // Hoshiningen
  7489323:  { up: 'EARTH', down: 'WIND'  }  // Milus Radiante
};

// Recrutadores de Atributo ao morrer em batalha (invoca 1 monstro <= 1500 ATK do Deck)
const MONSTER_BATTLE_RECRUITERS = {
  83011277: 'DARK',  // Tomate Místico
  95956346: 'LIGHT', // Anjo Resplandecente
  97017120: 'EARTH', // Rato Gigante
  57839750: 'WATER', // Mãe Ursa Parda
  60806437: 'FIRE',  // Tartaruga Disco Voador
  84834865: 'WIND'   // Kamakiri Voador #1
};

function _isUmiActive() {
  return Boolean(duel && duel.activeFieldCard && (duel.activeFieldCard.id === 22702055 || hasCardName(duel.activeFieldCard, 'Umi')));
}

function _isToonWorldActive() {
  return Boolean(duel && duel.activeFieldCard && hasCardName(duel.activeFieldCard, 'Toon World'));
}

// ============================================================================
// 1. MODIFICADORES DINÂMICOS DE ATK / DEF (chamados por getDynamicAtk/Def)
// ============================================================================
function getExtendedDynamicAtkMod(slotObj, side) {
  if (!duel || !slotObj || !slotObj.card) return 0;
  const c = slotObj.card;
  const id = Number(c.id);
  const ownHand = side === 'plr' ? duel.plrHand : duel.oppHand;
  const ownMon = side === 'plr' ? duel.plrMon : duel.oppMon;
  const foeMon = side === 'plr' ? duel.oppMon : duel.plrMon;
  const ownGY = side === 'plr' ? duel.plrGY : duel.oppGY;
  let delta = 0;

  // Desvantagens de ★4 fortes
  if (id === 96890582) delta -= ownHand.length * 400; // Assaltante Relâmpago (-400 por carta na mão)
  if (id === 21340051 && foeMon.some(Boolean)) delta -= 1000; // Soldado Javali (-1000 se rival tem monstro)
  if (id === 12953226) delta -= foeMon.filter(Boolean).length * 200; // Nuvia o Malvado (-200 por monstro rival)

  // Escalonadores clássicos
  if (id === 30778711) delta += ownGY.filter(x => String(x.type || '').includes('Monster')).length * 100; // Carniçal das Sombras
  if (id === 1434352)  delta += ownGY.filter(x => String(x.type || '').includes('Monster')).length * 300; // Necromante do Caos
  if (id === 46657337) delta += ownHand.length * 300; // Muka Muka
  if (id === 93013676) delta += (slotObj.equipCount || 0) * 500; // Maha Vailo
  if (id === 40453765) delta += ownMon.filter(m => m && m.card.id === 20394040).length * 500; // Guarda do Pântano + Lava
  if (id === 20394040) delta += ownMon.filter(m => m && m.card.id === 40453765).length * 500; // Guarda da Lava + Pântano
  if (id === 42883273) delta += [...duel.plrMon, ...duel.oppMon].filter(m => m && !m.facedown && m.card && m.card.race === 'Plant').length * 100; // Wodan (+100 por Planta em campo)
  if (id === 46700124) delta += [...duel.plrMon, ...duel.oppMon].filter(m => m && !m.facedown && m.card && m.card.race === 'Machine').length * 100; // Rei Máquina (+100 por Máquina virada para cima)
  if (id === 52040216) delta += [...duel.plrMon, ...duel.oppMon].filter(m => m && !m.facedown && m.card && Number(m.card.id) !== 52040216 && (hasCardName(m.card, 'Harpia') || hasCardName(m.card, 'Harpie'))).length * 300; // Dragão de Estimação da Harpia (+300 por Harpia)
  if (id === 36584821) delta += Math.min(4000, ownGY.length * 250 + 1); // Gren Maju Da Eiza (substitui -1)

  // Auras de Atributo globais em campo
  const attr = String(c.attribute || '').toUpperCase();
  if (attr) {
    [...duel.plrMon, ...duel.oppMon].forEach(m => {
      if (!m || m.facedown || !m.card) return;
      const aura = MONSTER_ATTR_AURAS[Number(m.card.id)];
      if (!aura) return;
      if (attr === aura.up) delta += 500;
      else if (attr === aura.down) delta -= 400;
    });
  }

  return delta;
}

function getExtendedDynamicDefMod(slotObj, side) {
  if (!duel || !slotObj || !slotObj.card) return 0;
  const id = Number(slotObj.card.id);
  const ownHand = side === 'plr' ? duel.plrHand : duel.oppHand;
  const ownGY = side === 'plr' ? duel.plrGY : duel.oppGY;
  let delta = 0;
  if (id === 46657337) delta += ownHand.length * 300; // Muka Muka
  if (id === 52040216) delta += [...duel.plrMon, ...duel.oppMon].filter(m => m && !m.facedown && m.card && Number(m.card.id) !== 52040216 && (hasCardName(m.card, 'Harpia') || hasCardName(m.card, 'Harpie'))).length * 300; // Dragão de Estimação da Harpia
  if (id === 36584821) delta += Math.min(4000, ownGY.length * 250 + 1); // Gren Maju Da Eiza
  return delta;
}

function _applyMonLP(side, delta) {
  if (!duel || !delta) return;
  let v = delta;
  if (v > 0 && ((side === 'plr' && duel.simochiOnPlr) || (side === 'opp' && duel.simochiOnOpp))) {
    v = -v;
  }
  if (side === 'plr') duel.plrLP += v;
  else duel.oppLP += v;
}

function _shuffleArr(arr) {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
}

// Aplica bônus de Damage Step após revelar o defensor (ex.: Soldados Insectos do Céu vs VENTO)
function applyPreDamageStepMonsterEffects(atkSlot, atkSide, defSlot, defSide) {
  if (!duel || !atkSlot || !atkSlot.card || !defSlot || !defSlot.card) return;
  const aid = Number(atkSlot.card.id);
  if (aid === 7019529 && !atkSlot._insectWindBoosted && String(defSlot.card.attribute || '').toUpperCase() === 'WIND') {
    atkSlot._insectWindBoosted = true;
    atkSlot.tempAtkMod = (atkSlot.tempAtkMod || 0) + 1000;
    setDuelLog(`🐞 Soldados Insectos do Céu ganhou +1.000 ATK contra ${defSlot.card.name} (VENTO)!`);
  }
}

// Disparado sempre que um monstro sai do campo para o Cemitério (batalha, tributo ou M/A)
function onMonsterSentFromFieldToGY(slotObj, ownerSide) {
  if (!duel || !slotObj || !slotObj.card) return;
  const id = Number(slotObj.card.id);
  const ownDeck = ownerSide === 'plr' ? duel.plrDeck : duel.oppDeck;
  const ownHand = ownerSide === 'plr' ? duel.plrHand : duel.oppHand;
  const ownGY   = ownerSide === 'plr' ? duel.plrGY   : duel.oppGY;

  // O Imortal do Trovão (84926738): perde 5000 LP ao ir do campo ao Cemitério após virar!
  if (id === 84926738 && slotObj.immortalFlipped) {
    slotObj.immortalFlipped = false;
    _applyMonLP(ownerSide, -5000);
    setDuelLog('⚡ O Imortal do Trovão caiu no Cemitério (-5.000 LP)!');
  }
  // Sangan (26202165): busca 1 monstro com ≤ 1500 ATK do Deck!
  if (id === 26202165) {
    const di = ownDeck.findIndex(x => x && String(x.type || '').includes('Monster') && (Number(x.atk) || 0) <= 1500);
    if (di !== -1) {
      const found = ownDeck.splice(di, 1)[0];
      ownHand.push(found);
      _shuffleArr(ownDeck);
      setDuelLog(`🔍 Sangan adicionou ${found.name} do Baralho à mão!`);
    }
  }
  // Bruxa da Floresta Negra (78010363): busca 1 monstro com ≤ 1500 DEF do Deck!
  if (id === 78010363) {
    const di = ownDeck.findIndex(x => x && String(x.type || '').includes('Monster') && (Number(x.def) || 0) <= 1500);
    if (di !== -1) {
      const found = ownDeck.splice(di, 1)[0];
      ownHand.push(found);
      _shuffleArr(ownDeck);
      setDuelLog(`🔮 Bruxa da Floresta Negra adicionou ${found.name} do Baralho à mão!`);
    }
  }
  // Cavaleiro Barata (33413638): ao ir para o Cemitério, retorna para o topo do Deck!
  if (id === 33413638) {
    const gi = ownGY.lastIndexOf(slotObj.card);
    if (gi !== -1) {
      ownGY.splice(gi, 1);
      ownDeck.unshift(slotObj.card);
      setDuelLog('🪳 Cavaleiro Barata voltou ao topo do Baralho!');
    }
  }
}

// Reação quando o oponente descarta uma carta da sua mão
function onCardDiscardedByOpponent(card, victimSide) {
  if (!duel || !card) return;
  const id = Number(card.id);
  const foeSide = victimSide === 'plr' ? 'opp' : 'plr';
  const ownDeck = victimSide === 'plr' ? duel.plrDeck : duel.oppDeck;
  const ownHand = victimSide === 'plr' ? duel.plrHand : duel.oppHand;

  if (id === 11324436) { // Serpente Eléctrica
    let d = 0;
    for (let i = 0; i < 2 && ownDeck.length > 0; i++) { ownHand.push(ownDeck.shift()); d++; }
    setDuelLog(`🐍 Serpente Eléctrica ativada! Comprou ${d} carta(s) pelo descarte rival!`);
  } else if (id === 32539892) { // Minar
    _applyMonLP(foeSide, -1000);
    setDuelLog('💥 Minar explodiu ao ser descartado (-1.000 LP no oponente)!');
  }
}

// Reação quando o oponente envia uma carta direto do seu Deck ao Cemitério
function onCardMilledByOpponent(card, victimSide) {
  if (!duel || !card) return;
  if (Number(card.id) === 36039163) { // Cavaleiro Pinguim
    const ownDeck = victimSide === 'plr' ? duel.plrDeck : duel.oppDeck;
    const ownGY   = victimSide === 'plr' ? duel.plrGY   : duel.oppGY;
    const cnt = ownGY.length;
    while (ownGY.length > 0) ownDeck.push(ownGY.pop());
    _shuffleArr(ownDeck);
    setDuelLog(`🐧 Cavaleiro Pinguim devolveu ${cnt} carta(s) do Cemitério ao Baralho!`);
  }
}

// Reação quando o controle de um monstro vira para o outro lado
function onMonsterControlSwapped(slotObj, oldOwnerSide, newOwnerSide) {
  if (!duel || !slotObj || !slotObj.card || slotObj.facedown || slotObj.controlEffectUsed) return;
  const id = Number(slotObj.card.id);
  if (id === 95744531) { // Griggle
    slotObj.controlEffectUsed = true;
    _applyMonLP(oldOwnerSide, 3000);
    setDuelLog('🌱 Griggle ativou! O antigo controlador ganhou +3.000 LP!');
  } else if (id === 95174353) { // Ameba
    slotObj.controlEffectUsed = true;
    _applyMonLP(newOwnerSide, -2000);
    setDuelLog('🦠 Ameba ativou! Causou 2.000 de dano ao novo controlador!');
  }
}

// ============================================================================
// 2. REGRAS DE PERMISSÃO DE ATAQUE & CUSTO AO ATACAR
// ============================================================================
function canMonsterDirectAttack(slotObj, side) {
  if (!slotObj || !slotObj.card) return false;
  const id = Number(slotObj.card.id);
  if (MONSTER_DIRECT_ATTACK_IDS.has(id)) return true;
  if (MONSTER_TOON_IDS.has(id) && _isToonWorldActive()) return true;
  if (id === 64342551 && _isUmiActive()) return true; // Bugroth Anfíbio MK-3
  if (id === 38670435) { // Tyranno Negro (se rival só tem monstros em DEF)
    const foeMon = side === 'plr' ? duel.oppMon : duel.plrMon;
    const foeList = foeMon.filter(Boolean);
    if (foeList.length > 0 && foeList.every(m => m.pos === 'DEF')) return true;
  }
  return false;
}

function monsterHasPiercing(slotObj, side) {
  if (!slotObj || !slotObj.card) return false;
  const id = Number(slotObj.card.id);
  if (MONSTER_PIERCING_IDS.has(id)) return true;
  // Touro Guerreiro Enfurecido dá Perfurante a Besta / Besta Alada / Besta-Guerreira
  const ownMon = side === 'plr' ? duel.plrMon : duel.oppMon;
  const race = String(slotObj.card.race || '');
  if (['Beast', 'Winged Beast', 'Beast-Warrior'].includes(race) && ownMon.some(m => m && m.card.id === 76909279)) {
    return true;
  }
  return false;
}

// Retorna { blocked: bool, reason?: string } ANTES de resolver a batalha
function checkBeforeMonsterAttack(atkSlot, atkSide, targetIdx) {
  if (!duel || !atkSlot || !atkSlot.card) return { blocked: false };
  const id = Number(atkSlot.card.id);
  const isPlr = atkSide === 'plr';

  // Zombyra, o Negro: NÃO pode atacar diretamente!
  if (id === 88472456 && targetIdx === null) {
    return { blocked: true, reason: 'Zombyra, o Negro não pode atacar diretamente o oponente!' };
  }

  // Elfa Negra: paga 1000 LP para declarar ataque!
  if (id === 21417692) {
    const lp = isPlr ? duel.plrLP : duel.oppLP;
    if (lp <= 1000) return { blocked: true, reason: 'Elfa Negra precisa de mais de 1.000 LP para atacar!' };
    if (isPlr) duel.plrLP -= 1000; else duel.oppLP -= 1000;
    setDuelLog('Elfa Negra pagou 1.000 LP para atacar!');
  }

  // Jirai Gumo: cara ou coroa — se perder, perde metade dos seus LP!
  if (id === 94773007) {
    if (Math.random() < 0.5) {
      if (isPlr) {
        const loss = Math.floor(duel.plrLP / 2);
        duel.plrLP -= loss;
        setDuelLog(`🕷️ Jirai Gumo (ERROU MOEDA)! Você perdeu ${loss} LP!`);
      } else {
        const loss = Math.floor(duel.oppLP / 2);
        duel.oppLP -= loss;
        setDuelLog(`🕷️ Jirai Gumo rival errou a moeda (-${loss} LP)!`);
      }
    }
  }

  // Soldados Insectos do Céu: +1000 ATK ao atacar monstro de VENTO (quando visível)
  if (id === 7019529 && targetIdx !== null) {
    const foeMon = isPlr ? duel.oppMon : duel.plrMon;
    const defSlot = foeMon[targetIdx];
    if (defSlot && !defSlot.facedown) {
      applyPreDamageStepMonsterEffects(atkSlot, atkSide, defSlot, isPlr ? 'opp' : 'plr');
    }
  }

  return { blocked: false };
}

// Sanga / Suijin / Kazejin: 1x em campo, zera o ATK do atacante durante o cálculo de dano!
function checkDefenderZeroAttacker(defSlot, atkSlot) {
  if (!defSlot || !defSlot.card || !atkSlot) return false;
  const id = Number(defSlot.card.id);
  // Artista Negro (72520073): DEF cai pela metade quando atacado por um monstro de LUZ!
  if (id === 72520073 && atkSlot.card && String(atkSlot.card.attribute || '').toUpperCase() === 'LIGHT') {
    defSlot.tempDefMod = -(Math.floor((Number(defSlot.card.def) || 1400) / 2));
    setDuelLog('🎨 Artista Negro: DEF reduzida pela metade contra monstro de LUZ!');
  }
  if (MONSTER_ZERO_ATTACKER_ONCE_IDS.has(id) && !defSlot.usedZeroEffect) {
    defSlot.usedZeroEffect = true;
    setDuelLog(`⚡ ${defSlot.card.name} ativou seu poder! ATK de ${atkSlot.card.name} reduzido a 0 nesta batalha!`);
    return true;
  }
  return false;
}

// ============================================================================
// 3. EFEITOS PÓS-BATALHA (AO DESTRUIR, AO CAUSAR DANO, AO MORRER, DESVANTAGENS)
// ============================================================================
function resolvePostBattleMonsterEffects({ atkSlot, atkIdx, atkSide, defSlot, defIdx, defSide, atkDestroyed, defDestroyed, battleDmgToDef }) {
  if (!duel) return;
  const atkMonArr = atkSide === 'plr' ? duel.plrMon : duel.oppMon;
  const defMonArr = defSide === 'plr' ? duel.plrMon : duel.oppMon;
  const atkGY = atkSide === 'plr' ? duel.plrGY : duel.oppGY;
  const defGY = defSide === 'plr' ? duel.plrGY : duel.oppGY;
  const atkHand = atkSide === 'plr' ? duel.plrHand : duel.oppHand;
  const defHand = defSide === 'plr' ? duel.plrHand : duel.oppHand;
  const atkDeck = atkSide === 'plr' ? duel.plrDeck : duel.oppDeck;
  const defDeck = defSide === 'plr' ? duel.plrDeck : duel.oppDeck;
  const addAtkLP = (v) => _applyMonLP(atkSide, v);
  const addDefLP = (v) => _applyMonLP(defSide, v);
  if (atkSlot) atkSlot._insectWindBoosted = false;

  // --- A) Efeitos no ATACANTE (se sobreviveu) ---
  if (atkSlot && !atkDestroyed && atkMonArr[atkIdx]) {
    const aid = Number(atkSlot.card.id);

    // Força de Ataque dos Goblins: muda para DEF após atacar!
    if (aid === 78658564) {
      atkSlot.pos = 'DEF';
      atkSlot.changedPos = true;
      setDuelLog('Força de Ataque dos Goblins mudou para Posição de Defesa após atacar!');
    }
    // Ataque Duplo (Mataza / Hayabusa / BLS Envoy ao destruir)
    if ((MONSTER_DOUBLE_ATTACK_IDS.has(aid) || (aid === 72989439 && defDestroyed)) && !atkSlot.extraAttackUsed) {
      atkSlot.extraAttackUsed = true;
      atkSlot.attacked = false;
      setDuelLog(`⚔️ ${atkSlot.card.name} pode atacar mais uma vez nesta Fase de Batalha!`);
    }
    // Zombyra: perde -200 ATK cada vez que destrói um monstro
    if (aid === 88472456 && defDestroyed) {
      atkSlot.atkMod = (atkSlot.atkMod || 0) - 200;
    }
    // Joan, o Anjo da Guarda: ganha LP igual ao ATK do monstro destruído!
    if (aid === 68007326 && defDestroyed && defSlot) {
      const heal = Number(defSlot.card.atk) || 0;
      if (heal > 0) { addAtkLP(heal); setDuelLog(`👼 Joan recuperou +${heal} LP!`); }
    }
    // Caçador das Espadas: +200 ATK por monstro destruído!
    if (aid === 51345461 && defDestroyed) {
      atkSlot.atkMod = (atkSlot.atkMod || 0) + 200;
    }
    // Princesa Inseto: +500 ATK ao destruir Inseto!
    if (aid === 37957847 && defDestroyed && defSlot && defSlot.card.race === 'Insect') {
      atkSlot.atkMod = (atkSlot.atkMod || 0) + 500;
    }
    // Inferno: causa 1500 de dano ao destruir monstro em batalha!
    if (aid === 74823665 && defDestroyed) {
      addDefLP(-1500);
      setDuelLog('🔥 Inferno causou 1.500 de dano de efeito!');
    }
    // Bebê Vampiro: invoca o monstro destruído no seu lado!
    if (aid === 56387350 && defDestroyed && defSlot) {
      const empty = atkMonArr.findIndex(s => s === null);
      if (empty !== -1) {
        atkMonArr[empty] = { card: defSlot.card, pos: 'ATK', attacked: true, changedPos: false, atkMod: 0, defMod: 0, equipCount: 0 };
        setDuelLog(`🧛 Bebê Vampiro reviveu ${defSlot.card.name} no seu campo!`);
      }
    }
    // Efeitos ao causar dano de batalha
    if (battleDmgToDef > 0) {
      if (aid === 15150365 && defHand.length > 0) { // Chapéu Mágico Branco
        const dropped = defHand.pop();
        defGY.push(dropped);
        setDuelLog('🎩 Chapéu Mágico Branco fez o rival descartar 1 carta!');
        onCardDiscardedByOpponent(dropped, defSide);
      }
      if (aid === 10189126 && atkDeck.length > 0) { // Feiticeiro Mascarado
        atkHand.push(atkDeck.shift());
        setDuelLog('🃏 Feiticeiro Mascarado comprou 1 carta!');
      }
      if (aid === 71107816) { // O Carniceiro do Bar (desvantagem: rival compra 2!)
        for (let i = 0; i < 2 && defDeck.length > 0; i++) defHand.push(defDeck.shift());
        setDuelLog('🍖 O Carniceiro do Bar: oponente comprou 2 cartas!');
      }
      if (aid === 77379481) { // Samurai Sasuke #3 (rival compra até 7!)
        while (defHand.length < 7 && defDeck.length > 0) defHand.push(defDeck.shift());
      }
      if (aid === 88240808) { // Kycoo: bane 2 monstros do GY rival
        let b = 0;
        for (let i = defGY.length - 1; i >= 0 && b < 2; i--) {
          if (defGY[i].type.includes('Monster')) { defGY.splice(i, 1); b++; }
        }
      }
    }
    // Hiper Cabeça de Martelo: devolve defensor sobrevivente à mão!
    if (aid === 2671330 && defSlot && !defDestroyed && defMonArr[defIdx]) {
      defHand.push(defSlot.card);
      defMonArr[defIdx] = null;
      setDuelLog(`🦕 Hiper Cabeça de Martelo devolveu ${defSlot.card.name} à mão!`);
    }
  }

  // --- B) Efeitos de Batalha Mútua (Ryu Kokki / Getsu Fuhma / Canguru Des / Fada de Espinhos) ---
  if (atkSlot && defSlot) {
    const aid = Number(atkSlot.card.id);
    const did = Number(defSlot.card.id);
    // Ryu Kokki destrói Guerreiros e Magos
    if (aid === 57281778 && !defDestroyed && defMonArr[defIdx] && ['Warrior', 'Spellcaster'].includes(defSlot.card.race)) {
      defGY.push(defSlot.card); defMonArr[defIdx] = null;
      if (typeof triggerBlackPendantBurn === 'function') triggerBlackPendantBurn(defSlot, defSide);
      onMonsterSentFromFieldToGY(defSlot, defSide);
      setDuelLog(`💀 Ryu Kokki destruiu ${defSlot.card.name} após a batalha!`);
    }
    if (did === 57281778 && !atkDestroyed && atkMonArr[atkIdx] && ['Warrior', 'Spellcaster'].includes(atkSlot.card.race)) {
      atkGY.push(atkSlot.card); atkMonArr[atkIdx] = null;
      if (typeof triggerBlackPendantBurn === 'function') triggerBlackPendantBurn(atkSlot, atkSide);
      onMonsterSentFromFieldToGY(atkSlot, atkSide);
      setDuelLog(`💀 Ryu Kokki destruiu ${atkSlot.card.name} após a batalha!`);
    }
    // Getsu Fuhma destrói Demônios e Zumbis
    if (aid === 21887179 && !defDestroyed && defMonArr[defIdx] && ['Fiend', 'Zombie'].includes(defSlot.card.race)) {
      defGY.push(defSlot.card); defMonArr[defIdx] = null;
      if (typeof triggerBlackPendantBurn === 'function') triggerBlackPendantBurn(defSlot, defSide);
      onMonsterSentFromFieldToGY(defSlot, defSide);
      setDuelLog(`⚔️ Getsu Fuhma destruiu ${defSlot.card.name}!`);
    }
    // Karakuri Spider (45688586): ao atacar monstro de TREVAS, destrói após cálculo de dano!
    if (aid === 45688586 && !defDestroyed && defMonArr[defIdx] && String(defSlot.card.attribute || '').toUpperCase() === 'DARK') {
      defGY.push(defSlot.card); defMonArr[defIdx] = null;
      if (typeof triggerBlackPendantBurn === 'function') triggerBlackPendantBurn(defSlot, defSide);
      onMonsterSentFromFieldToGY(defSlot, defSide);
      setDuelLog(`🕷️ Karakuri Spider destruiu ${defSlot.card.name} (TREVAS)!`);
    }
    // Guerreiro D.D. (37043180): após batalha, remove ambos os monstros do campo!
    if ((aid === 37043180 || did === 37043180)) {
      if (atkMonArr[atkIdx]) atkMonArr[atkIdx] = null;
      if (defMonArr[defIdx]) defMonArr[defIdx] = null;
      setDuelLog('🌀 Guerreiro D.D. baniu ambos os monstros da batalha!');
    }
    // Espadachim de uma Terra Distante (85255550): destrói monstros ≤ 2000 ATK (ou reduz -500 ATK de chefes maiores)
    if (aid === 85255550 && !defDestroyed && defMonArr[defIdx]) {
      const defAtkNow = getDynamicAtk(defSlot, defSide);
      if (defAtkNow <= 2000) {
        defGY.push(defSlot.card); defMonArr[defIdx] = null;
        if (typeof triggerBlackPendantBurn === 'function') triggerBlackPendantBurn(defSlot, defSide);
        onMonsterSentFromFieldToGY(defSlot, defSide);
        setDuelLog(`⚔️ ${atkSlot.card.name} destruiu ${defSlot.card.name}!`);
      } else {
        defSlot.atkMod = (defSlot.atkMod || 0) - 500;
        setDuelLog(`⚔️ ${atkSlot.card.name} feriu ${defSlot.card.name} (-500 ATK)!`);
      }
    }
    // Zone Eater (86100785): marca defensor para destruição em 5 turnos
    if (aid === 86100785 && !defDestroyed && defMonArr[defIdx]) {
      defMonArr[defIdx].doomTurns = 5;
      defMonArr[defIdx].doomSource = 'Zone Eater';
      setDuelLog(`🕳️ Zone Eater marcou ${defSlot.card.name} (será destruído em 5 turnos)!`);
    }
    if (did === 21887179 && !atkDestroyed && atkMonArr[atkIdx] && ['Fiend', 'Zombie'].includes(atkSlot.card.race)) {
      atkGY.push(atkSlot.card); atkMonArr[atkIdx] = null;
      if (typeof triggerBlackPendantBurn === 'function') triggerBlackPendantBurn(atkSlot, atkSide);
      onMonsterSentFromFieldToGY(atkSlot, atkSide);
      setDuelLog(`⚔️ Getsu Fuhma destruiu ${atkSlot.card.name}!`);
    }
    // Lagarto Elétrico (55875323): atacante não-Zumbi não pode atacar no próximo turno
    if (did === 55875323 && !atkDestroyed && atkMonArr[atkIdx] && atkSlot.card.race !== 'Zombie') {
      atkMonArr[atkIdx].bindTurns = Math.max(atkMonArr[atkIdx].bindTurns || 0, 1);
      setDuelLog(`⚡ Lagarto Elétrico paralisou ${atkSlot.card.name} por 1 turno!`);
    }
    // Escorpião de Aço (13599884): atacante não-Máquina será destruído em 2 turnos
    if (did === 13599884 && !atkDestroyed && atkMonArr[atkIdx] && atkSlot.card.race !== 'Machine') {
      atkMonArr[atkIdx].doomTurns = 2;
      atkMonArr[atkIdx].doomSource = 'Escorpião de Aço';
      setDuelLog(`🦂 Escorpião de Aço envenenou ${atkSlot.card.name} (será destruído em 2 turnos)!`);
    }
    // Canguru Des: se atacante tinha ATK menor que DEF dele, destrói atacante!
    if (did === 78613627 && !defDestroyed && !atkDestroyed && atkMonArr[atkIdx] && getDynamicAtk(atkSlot, atkSide) < getDynamicDef(defSlot, defSide)) {
      atkGY.push(atkSlot.card); atkMonArr[atkIdx] = null;
      if (typeof triggerBlackPendantBurn === 'function') triggerBlackPendantBurn(atkSlot, atkSide);
      onMonsterSentFromFieldToGY(atkSlot, atkSide);
      setDuelLog(`🦘 Canguru Des nocauteou e destruiu ${atkSlot.card.name}!`);
    }
    // Fada de Espinhos: coloca atacante em DEF!
    if (did === 91559748 && !atkDestroyed && atkMonArr[atkIdx]) {
      atkMonArr[atkIdx].pos = 'DEF';
    }
  }

  // --- C) Efeitos ao ser DESTRUÍDO EM BATALHA (Recrutadores, Granadora, Momonga, Germe, Necrofear, etc.) ---
  const handleBattleDeath = (deadSlot, deadSide, killerSide) => {
    if (!deadSlot || !deadSlot.card) return;
    const id = Number(deadSlot.card.id);
    const ownMon = deadSide === 'plr' ? duel.plrMon : duel.oppMon;
    const foeMon = killerSide === 'plr' ? duel.plrMon : duel.oppMon;
    const ownDeck = deadSide === 'plr' ? duel.plrDeck : duel.oppDeck;
    const ownHand = deadSide === 'plr' ? duel.plrHand : duel.oppHand;
    const ownGY = deadSide === 'plr' ? duel.plrGY : duel.oppGY;
    const addOwnLP = (v) => _applyMonLP(deadSide, v);
    const addFoeLP = (v) => _applyMonLP(killerSide, v);

    // Recrutadores de Atributo (Tomate Místico, Anjo Resplandecente, Rato Gigante, Mãe Ursa, Tartaruga OVNI, Kamakiri)
    const recAttr = MONSTER_BATTLE_RECRUITERS[id];
    if (recAttr) {
      const slot = ownMon.findIndex(s => s === null);
      const di = ownDeck.findIndex(x => x.type.includes('Monster') && String(x.attribute || '').toUpperCase() === recAttr && (Number(x.atk) || 0) <= 1500);
      if (slot !== -1 && di !== -1) {
        const summoned = ownDeck.splice(di, 1)[0];
        ownMon[slot] = { card: summoned, pos: 'ATK', attacked: true, changedPos: false, atkMod: 0, defMod: 0, equipCount: 0 };
        setDuelLog(`✨ ${deadSlot.card.name} recrutou ${summoned.name} do Baralho!`);
      }
      return;
    }
    // Granadora: perde 2000 LP ao ser destruído!
    if (id === 13944422) { addOwnLP(-2000); setDuelLog('💥 Granadora destruído (-2.000 LP)!'); return; }
    // Joaninha Marca de Caveira: +1000 LP
    if (id === 64306248) { addOwnLP(1000); setDuelLog('🐞 Joaninha Marca de Caveira: +1.000 LP!'); return; }
    // Alga Ardente: rival +1000 LP
    if (id === 41859700) { addFoeLP(1000); return; }
    // Momonga Ágil: +1000 LP + invoca cópia do deck em DEF!
    if (id === 22567609) {
      addOwnLP(1000);
      const slot = ownMon.findIndex(s => s === null);
      const di = ownDeck.findIndex(x => x.id === 22567609);
      if (slot !== -1 && di !== -1) {
        ownMon[slot] = { card: ownDeck.splice(di, 1)[0], pos: 'DEF', attacked: true, changedPos: false, atkMod: 0, defMod: 0, equipCount: 0 };
      }
      setDuelLog('🐿️ Momonga Ágil: +1.000 LP e chamou reforço!');
      return;
    }
    // Germe Gigante: 500 dano + invoca cópia do deck!
    if (id === 95178994) {
      addFoeLP(-500);
      const slot = ownMon.findIndex(s => s === null);
      const di = ownDeck.findIndex(x => x.id === 95178994);
      if (slot !== -1 && di !== -1) {
        ownMon[slot] = { card: ownDeck.splice(di, 1)[0], pos: 'ATK', attacked: true, changedPos: false, atkMod: 0, defMod: 0, equipCount: 0 };
      }
      setDuelLog('🦠 Germe Gigante: causou 500 de dano!');
      return;
    }
    // Geleia Renascida: paga 1000 LP para reviver em DEF!
    if (id === 31709826) {
      const lp = deadSide === 'plr' ? duel.plrLP : duel.oppLP;
      const slot = ownMon.findIndex(s => s === null);
      if (lp > 1000 && slot !== -1) {
        addOwnLP(-1000);
        ownMon[slot] = { card: deadSlot.card, pos: 'DEF', attacked: true, changedPos: false, atkMod: 0, defMod: 0, equipCount: 0 };
        setDuelLog('💧 Geleia Renascida pagou 1.000 LP e renasceu em Defesa!');
      }
      return;
    }
    // Gigantes: destrói todas as S/T no campo!
    if (id === 47606319) {
      for (let i = 0; i < 3; i++) {
        if (duel.plrST[i]) { duel.plrGY.push(duel.plrST[i].card); duel.plrST[i] = null; }
        if (duel.oppST[i]) { duel.oppGY.push(duel.oppST[i].card); duel.oppST[i] = null; }
      }
      setDuelLog('🪨 Gigantes destruiu todas as Magias/Armadilhas no campo!');
      return;
    }
    // Necrofear das Trevas: rouba o monstro rival mais forte!
    if (id === 31829185) {
      const slot = ownMon.findIndex(s => s === null);
      let bestIdx = -1, bestA = -1;
      for (let i = 0; i < 3; i++) {
        if (foeMon[i] && getDynamicAtk(foeMon[i], killerSide) > bestA) { bestA = getDynamicAtk(foeMon[i], killerSide); bestIdx = i; }
      }
      if (slot !== -1 && bestIdx !== -1) {
        ownMon[slot] = foeMon[bestIdx];
        foeMon[bestIdx] = null;
        setDuelLog(`👻 Necrofear das Trevas possuiu ${ownMon[slot].card.name}!`);
      }
      return;
    }
    // Lorde Veneno: revive 1 Planta do GY
    if (id === 40320754) {
      const slot = ownMon.findIndex(s => s === null);
      const gi = ownGY.findIndex(x => x.type.includes('Monster') && x.race === 'Plant' && x.id !== 40320754);
      if (slot !== -1 && gi !== -1) {
        ownMon[slot] = { card: ownGY.splice(gi, 1)[0], pos: 'ATK', attacked: true, changedPos: false, atkMod: 0, defMod: 0, equipCount: 0 };
        setDuelLog(`🌿 Lorde Veneno reviveu ${ownMon[slot].card.name}!`);
      }
      return;
    }
    // Gafanhoto Saltitão / A Coisa na Cratera: invoca Inseto/Piro da mão
    if (id === 26185991 || id === 78243409) {
      const raceNeed = id === 26185991 ? 'Insect' : 'Pyro';
      const slot = ownMon.findIndex(s => s === null);
      const hi = ownHand.findIndex(x => x.type.includes('Monster') && x.race === raceNeed);
      if (slot !== -1 && hi !== -1) {
        ownMon[slot] = { card: ownHand.splice(hi, 1)[0], pos: 'ATK', attacked: true, changedPos: false, atkMod: 0, defMod: 0, equipCount: 0 };
        setDuelLog(`✨ ${deadSlot.card.name} invocou ${ownMon[slot].card.name} da mão!`);
      }
    }
  };

  if (defDestroyed) handleBattleDeath(defSlot, defSide, atkSide);
  if (atkDestroyed) handleBattleDeath(atkSlot, atkSide, defSide);
}

// ============================================================================
// 4. EFEITOS AO INVOCAR, FLIP, MUDANÇA DE POSIÇÃO & STANDBY PHASE
// ============================================================================
function applyExtendedOnSummonEffect(slotIdx, side, forcedCoinWon = null) {
  if (!duel) return;
  const ownMon = side === 'plr' ? duel.plrMon : duel.oppMon;
  const foeMon = side === 'plr' ? duel.oppMon : duel.plrMon;
  const foeSide = side === 'plr' ? 'opp' : 'plr';
  const ownHand = side === 'plr' ? duel.plrHand : duel.oppHand;
  const ownDeck = side === 'plr' ? duel.plrDeck : duel.oppDeck;
  const ownGY = side === 'plr' ? duel.plrGY : duel.oppGY;
  const foeGY = side === 'plr' ? duel.oppGY : duel.plrGY;
  const slotObj = ownMon[slotIdx];
  if (!slotObj || !slotObj.card) return;
  const c = slotObj.card;
  const id = Number(c.id);
  const addOwnLP = (v) => _applyMonLP(side, v);
  const addFoeLP = (v) => _applyMonLP(foeSide, v);

  // Passivo: Misterioso Mestre das Marionetes (54098121) — cura +500 LP a cada monstro invocado!
  ['plr', 'opp'].forEach(pSide => {
    const arr = pSide === 'plr' ? duel.plrMon : duel.oppMon;
    const pupCnt = arr.filter((m, idx) => m && !m.facedown && Number(m.card.id) === 54098121 && !(pSide === side && idx === slotIdx)).length;
    if (pupCnt > 0) {
      _applyMonLP(pSide, pupCnt * 500);
      setDuelLog(`🎭 Misterioso Mestre das Marionetes recuperou +${pupCnt * 500} LP!`);
    }
  });

  // Gorila Enraivecido: autodestrói se invocado em DEF!
  if (id === 39168895 && slotObj.pos === 'DEF') {
    ownGY.push(c); ownMon[slotIdx] = null;
    setDuelLog('🦍 Gorila Enraivecido não pode ficar em Defesa e se destruiu!');
    return;
  }
  // Granadora: +1000 LP ao invocar
  if (id === 13944422) { addOwnLP(1000); setDuelLog('💚 Granadora: +1.000 LP ao invocar!'); return; }

  // Dragão Revólver (Barrel Dragon): 3 moedas — 2+ caras destrói monstro rival mais forte!
  if (id === 81480460) {
    let best = -1, bestA = -1;
    for (let i = 0; i < 3; i++) if (foeMon[i] && getDynamicAtk(foeMon[i], foeSide) > bestA) { bestA = getDynamicAtk(foeMon[i], foeSide); best = i; }
    if (best !== -1) {
      const heads = (Math.random() < 0.5 ? 1 : 0) + (Math.random() < 0.5 ? 1 : 0) + (Math.random() < 0.5 ? 1 : 0);
      if (heads >= 2) {
        const dead = foeMon[best].card; foeGY.push(dead); foeMon[best] = null;
        setDuelLog(`🔫 Dragão Revólver (${heads}/3 CARAS)! Destruiu ${dead.name}!`);
      } else {
        setDuelLog(`🔫 Dragão Revólver (${heads}/3 caras): o disparo errou!`);
      }
    }
    return;
  }

  // Mago do Tempo (Time Wizard): 50% limpa campo rival / 50% limpa seu campo!
  if (id === 71625222) {
    const won = forcedCoinWon !== null ? Boolean(forcedCoinWon) : (Math.random() < 0.5);
    if (won) {
      for (let i = 0; i < 3; i++) if (foeMon[i]) { foeGY.push(foeMon[i].card); foeMon[i] = null; }
      setDuelLog('⏱️ Mago do Tempo (ACERTOU)! Todos os monstros rivais envelheceram e foram destruídos!');
    } else {
      let dmg = 0;
      for (let i = 0; i < 3; i++) if (ownMon[i]) { dmg += Math.floor((Number(ownMon[i].card.atk) || 0) / 2); ownGY.push(ownMon[i].card); ownMon[i] = null; }
      addOwnLP(-dmg);
      setDuelLog(`⏱️ Mago do Tempo (ERROU)! Seus monstros foram destruídos (-${dmg} LP)!`);
    }
    return;
  }

  // Renunciado (Relinquished): absorve monstro rival mais forte!
  if (id === 64631466) {
    let best = -1, bestA = -1;
    for (let i = 0; i < 3; i++) if (foeMon[i] && getDynamicAtk(foeMon[i], foeSide) > bestA) { bestA = getDynamicAtk(foeMon[i], foeSide); best = i; }
    if (best !== -1) {
      const abs = foeMon[best].card;
      foeGY.push(abs); foeMon[best] = null;
      slotObj.atkMod = Number(abs.atk) || 0;
      slotObj.defMod = Number(abs.def) || 0;
      setDuelLog(`👁️ Renunciado absorveu ${abs.name} (${slotObj.atkMod}/${slotObj.defMod})!`);
    }
    return;
  }

  // Dragão Imperador do Caos: causa 300 por carta rival em campo
  if (id === 82301904) {
    const foeCnt = foeMon.filter(Boolean).length + (side === 'plr' ? duel.oppST : duel.plrST).filter(Boolean).length;
    if (foeCnt > 0) {
      addFoeLP(-(foeCnt * 300));
      setDuelLog(`🐉 Dragão Imperador do Caos causou ${foeCnt * 300} de dano!`);
    }
    return;
  }

  // Buscadores de Ritual (Manju, Senju, Pássaro Sônico)
  if (id === 95492061 || id === 23401839 || id === 57617178) {
    const wantSpell = id === 57617178;
    const di = ownDeck.findIndex(x => wantSpell ? (x.race === 'Ritual' && x.type.includes('Spell')) : (x.type.includes('Ritual')));
    if (di !== -1) {
      const found = ownDeck.splice(di, 1)[0];
      ownHand.push(found);
      setDuelLog(`✨ ${c.name} adicionou ${found.name} do Baralho à mão!`);
    }
    return;
  }

  // Tartaruga Don: invoca cópias extras da mão
  if (id === 3493978) {
    for (let i = ownHand.length - 1; i >= 0; i--) {
      const empty = ownMon.findIndex(s => s === null);
      if (empty !== -1 && ownHand[i].id === 3493978) {
        ownMon[empty] = { card: ownHand.splice(i, 1)[0], pos: 'ATK', attacked: duel.turn === 1, changedPos: false, atkMod: 0, defMod: 0, equipCount: 0 };
      }
    }
    return;
  }
  // Caçador de Dragões (28563545): ao invocar, destrói 1 Dragão rival!
  if (id === 28563545) {
    const dIdx = foeMon.findIndex(m => m && m.card.race === 'Dragon');
    if (dIdx !== -1) {
      const dead = foeMon[dIdx].card; foeGY.push(dead); foeMon[dIdx] = null;
      setDuelLog(`🐉 Caçador de Dragões destruiu ${dead.name}!`);
    }
    return;
  }
  // Marionetista Misterioso (54098121): +500 LP ao invocar!
  if (id === 54098121) { addOwnLP(500); setDuelLog('🎭 Marionetista Misterioso recuperou +500 LP!'); return; }
  // Tartaruga Catapulta (95727991): dispara 600 de dano de efeito ao entrar!
  if (id === 95727991) { addFoeLP(-600); setDuelLog('🐢 Tartaruga Catapulta causou 600 de dano direto!'); return; }
  // Ampulheta da Coragem (43530283): entra com metade do ATK neste turno!
  if (id === 43530283) {
    slotObj.tempAtkMod = -Math.floor((Number(c.atk) || 1100) / 2);
    setDuelLog('⏳ Hourglass of Courage: ATK reduzido pela metade neste turno!');
    return;
  }
  // Monster Eye (84133008): paga 1000 LP para recuperar Polimerização do Cemitério!
  if (id === 84133008) {
    const polyIdx = ownGY.findIndex(x => x && Number(x.id) === 24094653);
    const curLP = side === 'plr' ? duel.plrLP : duel.oppLP;
    if (polyIdx !== -1 && curLP > 1000) {
      addOwnLP(-1000);
      ownHand.push(ownGY.splice(polyIdx, 1)[0]);
      setDuelLog('👁️ Monster Eye pagou 1.000 LP e recuperou Polimerização do Cemitério!');
    }
    return;
  }
  // Deusa do Capricho (67959180): moeda — 50% dobra ATK (1900), 50% corta pela metade (475)!
  if (id === 67959180) {
    const won = forcedCoinWon !== null ? Boolean(forcedCoinWon) : (Math.random() < 0.5);
    if (won) {
      slotObj.atkMod = (slotObj.atkMod || 0) + 950;
      setDuelLog('🪙 Deusa do Capricho (ACERTOU)! ATK dobrado para 1900!');
    } else {
      slotObj.atkMod = (slotObj.atkMod || 0) - 475;
      setDuelLog('🪙 Deusa do Capricho (ERROU)! ATK caiu pela metade!');
    }
    return;
  }
  // Dragão do Trovão (31786629): ao invocar, busca até 2 cópias no Baralho para a mão!
  if (id === 31786629) {
    let added = 0;
    for (let i = ownDeck.length - 1; i >= 0 && added < 2; i--) {
      if (Number(ownDeck[i].id) === 31786629) {
        ownHand.push(ownDeck.splice(i, 1)[0]);
        added++;
      }
    }
    if (added > 0) {
      _shuffleArr(ownDeck);
      setDuelLog(`⚡ Dragão do Trovão adicionou ${added} cópia(s) do Baralho à mão!`);
    }
    return;
  }
  // Soldado Canhão (11384280): ao invocar, causa 500 de dano direto!
  if (id === 11384280) {
    addFoeLP(-500);
    setDuelLog('💣 Soldado Canhão disparou 500 de dano direto!');
    return;
  }
  // O Pequeno Espadachim de Aile (25109950): sacrifica 1 aliado fraco (<1000 ATK) por +700 ATK neste turno
  if (id === 25109950) {
    let weakIdx = -1, weakAtk = 1000;
    ownMon.forEach((m, i) => {
      if (m && i !== slotIdx) {
        const a = getDynamicAtk(m, side);
        if (a < weakAtk) { weakAtk = a; weakIdx = i; }
      }
    });
    if (weakIdx !== -1) {
      const sac = ownMon[weakIdx];
      ownGY.push(sac.card);
      ownMon[weakIdx] = null;
      if (typeof triggerBlackPendantBurn === 'function') triggerBlackPendantBurn(sac, side);
      onMonsterSentFromFieldToGY(sac, side);
      slotObj.tempAtkMod = (slotObj.tempAtkMod || 0) + 700;
      setDuelLog(`⚔️ O Pequeno Espadachim de Aile sacrificou ${sac.card.name} (+700 ATK neste turno)!`);
    }
    return;
  }
  // Dogra do Vendaval (16229315): paga 3000 LP e envia 1 Fusão do Baralho ao Cemitério
  if (id === 16229315) {
    const curLP = side === 'plr' ? duel.plrLP : duel.oppLP;
    const fIdx = ownDeck.findIndex(x => x && String(x.type || '').includes('Fusion'));
    if (curLP > 3000 && fIdx !== -1) {
      addOwnLP(-3000);
      const sent = ownDeck.splice(fIdx, 1)[0];
      ownGY.push(sent);
      _shuffleArr(ownDeck);
      setDuelLog(`🌪️ Dogra do Vendaval pagou 3.000 LP e enviou ${sent.name} ao Cemitério!`);
    } else {
      setDuelLog('🌪️ Dogra do Vendaval: precisa de > 3.000 LP e 1 Fusão no Baralho.');
    }
    return;
  }
  // Casulo de Evolução (40240595): equipa em Pequeno Moth (58192742) em campo!
  if (id === 40240595) {
    const mothIdx = ownMon.findIndex((m, i) => m && i !== slotIdx && Number(m.card.id) === 58192742);
    if (mothIdx !== -1) {
      const moth = ownMon[mothIdx];
      moth.defMod = Math.max(moth.defMod || 0, 2000 - (Number(moth.card.def) || 0));
      moth.equipCount = (moth.equipCount || 0) + 1;
      moth.cocoonTurns = 0;
      ownGY.push(c);
      ownMon[slotIdx] = null;
      setDuelLog('🛡️ Casulo de Evolução envolveu Pequeno Moth (2.000 DEF — evolução iniciada)!');
    }
    return;
  }
  // Ciber-Stein (69015963): paga 5000 LP para Invocar-Especial 1 Fusão do Baralho!
  if (id === 69015963) {
    const curLP = side === 'plr' ? duel.plrLP : duel.oppLP;
    const empty = ownMon.findIndex(s => s === null);
    let bestF = -1, bestA = -1;
    ownDeck.forEach((x, i) => {
      if (x && String(x.type || '').includes('Fusion') && (Number(x.atk) || 0) > bestA) {
        bestA = Number(x.atk) || 0;
        bestF = i;
      }
    });
    if (curLP > 5000 && empty !== -1 && bestF !== -1) {
      addOwnLP(-5000);
      const fus = ownDeck.splice(bestF, 1)[0];
      ownMon[empty] = { card: fus, pos: 'ATK', attacked: duel.turn === 1 && side === 'plr', changedPos: true, atkMod: 0, defMod: 0, equipCount: 0 };
      _shuffleArr(ownDeck);
      setDuelLog(`🤖 Ciber-Stein pagou 5.000 LP e invocou ${fus.name}!`);
    }
  }
}

function applyExtendedFlipEffect(defSlot, defSide) {
  if (!duel || !defSlot || !defSlot.card) return false;
  const c = defSlot.card;
  const id = Number(c.id);
  const atkSide = defSide === 'plr' ? 'opp' : 'plr';
  const ownMon = defSide === 'plr' ? duel.plrMon : duel.oppMon;
  const foeMon = atkSide === 'plr' ? duel.plrMon : duel.oppMon;
  const foeST  = atkSide === 'plr' ? duel.plrST  : duel.oppST;
  const ownHand = defSide === 'plr' ? duel.plrHand : duel.oppHand;
  const foeHand = atkSide === 'plr' ? duel.plrHand : duel.oppHand;
  const ownDeck = defSide === 'plr' ? duel.plrDeck : duel.oppDeck;
  const ownGY   = defSide === 'plr' ? duel.plrGY   : duel.oppGY;
  const foeGY   = atkSide === 'plr' ? duel.plrGY   : duel.oppGY;
  const addOwnLP = (v) => _applyMonLP(defSide, v);
  const addFoeLP = (v) => _applyMonLP(atkSide, v);

  if (id === 7089711 || id === 77491079) { // Hane-Hane / Lagarto Gale: devolve monstro rival à mão
    const idx = foeMon.findIndex(Boolean);
    if (idx !== -1) {
      const m = foeMon[idx].card; foeHand.push(m); foeMon[idx] = null;
      setDuelLog(`🌪️ FLIP ${c.name}: devolveu ${m.name} à mão!`);
      return true;
    }
  }
  if (id === 31560081) { // Maga da Fé: recupera 1 Magia do GY
    const gi = ownGY.findIndex(x => String(x.type || '').includes('Spell'));
    if (gi !== -1) { const sp = ownGY.splice(gi, 1)[0]; ownHand.push(sp); setDuelLog(`✨ FLIP Maga da Fé recuperou ${sp.name}!`); return true; }
  }
  if (id === 28933734) { // Máscara da Escuridão: recupera 1 Armadilha do GY
    const gi = ownGY.findIndex(x => String(x.type || '').includes('Trap'));
    if (gi !== -1) { const tr = ownGY.splice(gi, 1)[0]; ownHand.push(tr); setDuelLog(`🎭 FLIP Máscara da Escuridão recuperou ${tr.name}!`); return true; }
  }
  if (id === 83994646) { // Ladybug de 4 Estrelas: destrói todos os Nível 4 rivais!
    let n = 0;
    for (let i = 0; i < 3; i++) if (foeMon[i] && (Number(foeMon[i].card.level) || 4) === 4) { foeGY.push(foeMon[i].card); foeMon[i] = null; n++; }
    if (n > 0) { setDuelLog(`🐞 FLIP Ladybug de 4 Estrelas destruiu ${n} monstro(s) ★4!`); return true; }
  }
  if (id === 34124316) { // Jarro Cibernético: destrói todos os monstros e cada lado invoca até 2 monstros ≤★4!
    for (let i = 0; i < 3; i++) {
      if (duel.plrMon[i]) { duel.plrGY.push(duel.plrMon[i].card); duel.plrMon[i] = null; }
      if (duel.oppMon[i]) { duel.oppGY.push(duel.oppMon[i].card); duel.oppMon[i] = null; }
    }
    const refill = (deck, hand, monArr) => {
      for (let k = 0; k < 5 && deck.length > 0; k++) {
        const card = deck.shift();
        const empty = monArr.findIndex(s => s === null);
        if (card.type.includes('Monster') && (Number(card.level) || 4) <= 4 && empty !== -1) {
          monArr[empty] = { card, pos: 'ATK', attacked: true, changedPos: false, atkMod: 0, defMod: 0, equipCount: 0 };
        } else {
          hand.push(card);
        }
      }
    };
    refill(duel.plrDeck, duel.plrHand, duel.plrMon);
    refill(duel.oppDeck, duel.oppHand, duel.oppMon);
    setDuelLog('🏺 FLIP Jarro Cibernético: campo limpo e 5 cartas escavadas para cada lado!');
    return true;
  }
  if (id === 51371017) { // Princesa de Tsurugi: 500 por S/T rival
    const dmg = Math.max(500, foeST.filter(Boolean).length * 500);
    addFoeLP(-dmg);
    setDuelLog(`🗡️ FLIP Princesa de Tsurugi causou ${dmg} de dano!`);
    return true;
  }
  if (id === 90147755 || id === 27132350) { // Dama Assaltante das Chamas / Feiticeira do Fogo: 800 dano
    addFoeLP(-800);
    setDuelLog(`🔥 FLIP ${c.name} causou 800 de dano!`);
    return true;
  }
  if (id === 3510565) { addFoeLP(-1000); setDuelLog('🦅 FLIP Pássaro Furtivo causou 1.000 de dano!'); return true; }
  if (id === 84926738) {
    defSlot.immortalFlipped = true;
    addOwnLP(3000);
    setDuelLog('⚡ FLIP O Imortal do Trovão: +3.000 LP (perderá 5.000 LP no Cemitério)!');
    return true;
  }
  if (id === 33066139 || id === 9076207 || id === 14618326) { // Ceifador / Ninjas: destroem 1 S/T rival
    const si = foeST.findIndex(Boolean);
    if (si !== -1) { foeGY.push(foeST[si].card); foeST[si] = null; setDuelLog(`💥 FLIP ${c.name} destruiu 1 M/A rival!`); return true; }
  }
  if (id === 71283180) { // Pássaro Tornado: devolve S/T à mão
    for (let i = 0; i < 3; i++) if (foeST[i]) { foeHand.push(foeST[i].card); foeST[i] = null; }
    setDuelLog('🌪️ FLIP Pássaro Tornado devolveu M/A rivais à mão!');
    return true;
  }
  if (id === 6104968) { // Verme Bubônico: invoca cópia do deck em DEF
    const empty = ownMon.findIndex(s => s === null);
    const di = ownDeck.findIndex(x => x.id === 6104968);
    if (empty !== -1 && di !== -1) { ownMon[empty] = { card: ownDeck.splice(di, 1)[0], pos: 'DEF', attacked: true, changedPos: false, atkMod: 0, defMod: 0, equipCount: 0 }; return true; }
  }
  if (id === 50122883) { // Sapatos Mordedores: muda posição de 1 monstro rival
    const idx = foeMon.findIndex(Boolean);
    if (idx !== -1) { foeMon[idx].pos = foeMon[idx].pos === 'ATK' ? 'DEF' : 'ATK'; return true; }
  }
  // Efeitos de Virar (FLIP) clássicos do FM1
  if (id === 62121) { // Castelo das Ilusões Sombrias: +200 ATK/DEF para todos os Zumbis
    ownMon.forEach(m => { if (m && m.card.race === 'Zombie') { m.atkMod = (m.atkMod || 0) + 200; m.defMod = (m.defMod || 0) + 200; } });
    setDuelLog('🏰 Castelo das Ilusões Sombrias: +200 ATK/DEF para seus Zumbis!');
    return true;
  }
  if (id === 46461247) { // Mestre das Armadilhas: destrói 1 M/A rival
    const stIdx = foeST.findIndex(Boolean);
    if (stIdx !== -1) { foeGY.push(foeST[stIdx].card); foeST[stIdx] = null; setDuelLog('🔧 Mestre das Armadilhas destruiu 1 carta M/A rival!'); return true; }
  }
  if (id === 61831093) { // Greenkappa: destrói até 2 M/A rivais
    let cnt = 0;
    for (let i = 0; i < 3 && cnt < 2; i++) { if (foeST[i]) { foeGY.push(foeST[i].card); foeST[i] = null; cnt++; } }
    if (cnt > 0) { setDuelLog(`🐢 Greenkappa destruiu ${cnt} carta(s) M/A rival(is)!`); return true; }
  }
  if (id === 60694662) { // Skelengel: compra 1 carta
    if (ownDeck.length > 0) { ownHand.push(ownDeck.shift()); setDuelLog('👼 Skelengel: comprou 1 carta!'); return true; }
  }
  if (id === 93920745) { // Soldado Pinguim (balanceado p/ 3 zonas): devolve o monstro rival mais forte à mão
    let best = -1, bestA = -1;
    for (let i = 0; i < 3; i++) if (foeMon[i] && getDynamicAtk(foeMon[i], atkSide) > bestA) { bestA = getDynamicAtk(foeMon[i], atkSide); best = i; }
    if (best !== -1) {
      const bounced = foeMon[best].card;
      foeHand.push(bounced); foeMon[best] = null;
      setDuelLog(`🐧 Soldado Pinguim devolveu ${bounced.name} à mão do rival!`);
      return true;
    }
  }
  if (id === 33508719) { // Jarro Metamórfico: ambos descartam a mão e compram 5 cartas
    while (ownHand.length) ownGY.push(ownHand.pop());
    while (foeHand.length) foeGY.push(foeHand.pop());
    const foeDeck = atkSide === 'plr' ? duel.plrDeck : duel.oppDeck;
    for (let i = 0; i < 5 && ownDeck.length > 0; i++) ownHand.push(ownDeck.shift());
    for (let i = 0; i < 5 && foeDeck.length > 0; i++) foeHand.push(foeDeck.shift());
    setDuelLog('🏺 Jarro Metamórfico: ambos os duelistas descartaram a mão e compraram 5 cartas!');
    return true;
  }
  if (id === 81863068) { // Escuteiro das Sombras de Hiro: rival compra 3 e descarta Magias
    const foeDeck = atkSide === 'plr' ? duel.plrDeck : duel.oppDeck;
    let mill = 0;
    for (let i = 0; i < 3 && foeDeck.length > 0; i++) {
      const dc = foeDeck.shift();
      if (dc.type.includes('Spell')) { foeGY.push(dc); mill++; onCardMilledByOpponent(dc, atkSide); }
      else foeHand.push(dc);
    }
    setDuelLog(`👁️ Escuteiro de Hiro: rival comprou 3 cartas (${mill} Magia(s) descartada(s))!`);
    return true;
  }
  if (id === 81843628) { // Verme Agulha (Needle Worm): envia 5 cartas do topo do Deck rival ao GY
    const foeDeck = atkSide === 'plr' ? duel.plrDeck : duel.oppDeck;
    let cnt = 0;
    for (let i = 0; i < 5 && foeDeck.length > 0; i++) {
      const milled = foeDeck.shift();
      foeGY.push(milled);
      cnt++;
      onCardMilledByOpponent(milled, atkSide);
    }
    setDuelLog(`🪱 FLIP Verme Agulha enviou ${cnt} carta(s) do Baralho rival ao Cemitério!`);
    return true;
  }
  if (id === 55763552) { // Flautista de Dragões (Dragon Piper): muda todos os Dragões virados para cima para ATK
    let n = 0;
    [...duel.plrMon, ...duel.oppMon].forEach(m => {
      if (m && !m.facedown && m.card.race === 'Dragon') { m.pos = 'ATK'; n++; }
    });
    ownMon.forEach(m => {
      if (m && !m.facedown && m.card.race === 'Dragon') m.bindTurns = 0;
    });
    setDuelLog(`🐉 FLIP Flautista de Dragões despertou ${n} Dragão(ões) para Posição de Ataque!`);
    return true;
  }
  if (id === 72053645) { // Relatório do Tempo: limpa bloqueio de ataque (Espadas da Luz Reveladora)
    duel.plrAttackLockTurns = 0; duel.oppAttackLockTurns = 0;
    setDuelLog('🌦️ Relatório do Tempo removeu Espadas da Luz Reveladora!');
    return true;
  }
  if (id === 94230224) { // Needle Ball: paga 1000 LP para causar 1000 de dano
    addOwnLP(-1000); addFoeLP(-1000);
    setDuelLog('💣 Needle Ball causou 1.000 de dano a ambos os duelistas!');
    return true;
  }
  if (id === 3056267) { // Invasora do Trono (balanceado): troca de controle com monstro rival de até 2000 ATK
    let best = -1, bestA = -1;
    for (let i = 0; i < 3; i++) {
      if (foeMon[i]) {
        const a = getDynamicAtk(foeMon[i], atkSide);
        if (a <= 2000 && a > bestA) { bestA = a; best = i; }
      }
    }
    const myIdx = ownMon.indexOf(defSlot);
    if (best !== -1 && myIdx !== -1) {
      const myMon = ownMon[myIdx];
      const foeSwap = foeMon[best];
      foeMon[best] = myMon;
      ownMon[myIdx] = foeSwap;
      setDuelLog(`👑 Invasora do Trono trocou de lado com ${foeSwap.card.name}!`);
      onMonsterControlSwapped(myMon, defSide, atkSide);
      onMonsterControlSwapped(foeSwap, atkSide, defSide);
      return true;
    }
  }
  if (id === 16768387) { // Grande Olho (adaptado): FLIP compra 1 carta do topo do Baralho
    if (ownDeck.length > 0) { ownHand.push(ownDeck.shift()); setDuelLog('👁️ Grande Olho: comprou 1 carta do topo do Baralho!'); return true; }
  }
  return false;
}

// Standby Phase: efeitos passivos de início de turno (Sereia Restauradora, Fada Dançarina, Bowganian, Maria no GY, etc.)
function applyStandbyMonsterEffects(turnSide) {
  if (!duel) return;
  const foeSide = turnSide === 'plr' ? 'opp' : 'plr';
  const ownMon = turnSide === 'plr' ? duel.plrMon : duel.oppMon;
  const foeMon = foeSide === 'plr' ? duel.plrMon : duel.oppMon;
  const foeST  = foeSide === 'plr' ? duel.plrST  : duel.oppST;
  const ownHand = turnSide === 'plr' ? duel.plrHand : duel.oppHand;
  const ownDeck = turnSide === 'plr' ? duel.plrDeck : duel.oppDeck;
  const ownGY  = turnSide === 'plr' ? duel.plrGY  : duel.oppGY;
  const foeGY  = foeSide === 'plr' ? duel.plrGY  : duel.oppGY;
  const addOwnLP = (v) => _applyMonLP(turnSide, v);
  const addFoeLP = (v) => _applyMonLP(foeSide, v);

  for (let i = 0; i < 3; i++) {
    const m = ownMon[i];
    if (!m || !m.card || m.facedown) continue;
    const id = Number(m.card.id);
    if (id === 85802526) addOwnLP(800); // Sereia Restauradora
    if (id === 90925163 && m.pos === 'DEF') addOwnLP(1000); // Fada Dançarina
    if (id === 53530069 && m.pos === 'ATK') addOwnLP(1000); // Espírito da Brisa
    if (id === 52090844) addFoeLP(-600); // Bowganian
    if (id === 93900406) addOwnLP(-300); // Homem Cogumelo Nº2
    if (id === 29155212 && ownMon.some(x => x && !x.facedown && Number(x.card.id) === 62121)) {
      m.atkMod = (m.atkMod || 0) + 200;
      m.defMod = (m.defMod || 0) + 200;
    } // Pumpking (+200 ATK/DEF por turno com Castelo das Ilusões Sombrias!)
    if (id === 11384280 && ownMon.some((x, xi) => x && xi !== i)) { // Soldado Canhão
      addFoeLP(-500);
      setDuelLog('💣 Soldado Canhão causou 500 de dano na Fase de Apoio!');
    }
    if (id === 76775123) { // Robô Patrulha: escaneia 1 carta virada para baixo rival
      const fdST = foeST.find(Boolean);
      const fdMon = foeMon.find(x => x && x.facedown);
      const scanned = fdST ? fdST.card : (fdMon ? fdMon.card : null);
      if (scanned) setDuelLog(`🤖 Robô Patrulha escaneou: "${scanned.name}"!`);
    }
    if (id === 70138455) { // Malabarista Explosivo: tributa a si mesmo para destruir até 2 monstros rivais <= 1000 ATK
      const lowTargets = [];
      for (let j = 0; j < 3; j++) {
        if (foeMon[j] && !foeMon[j].facedown && getDynamicAtk(foeMon[j], foeSide) <= 1000) lowTargets.push(j);
      }
      if (lowTargets.length > 0) {
        ownGY.push(m.card);
        ownMon[i] = null;
        if (typeof triggerBlackPendantBurn === 'function') triggerBlackPendantBurn(m, turnSide);
        onMonsterSentFromFieldToGY(m, turnSide);
        let killed = 0;
        lowTargets.slice(0, 2).forEach(j => {
          const dead = foeMon[j];
          foeGY.push(dead.card);
          foeMon[j] = null;
          if (typeof triggerBlackPendantBurn === 'function') triggerBlackPendantBurn(dead, foeSide);
          onMonsterSentFromFieldToGY(dead, foeSide);
          killed++;
        });
        setDuelLog(`💥 Malabarista Explosivo se sacrificou e destruiu ${killed} monstro(s) ≤ 1.000 ATK!`);
      }
    }
    // Evolução do Casulo de Evolução + Pequeno Moth
    if (m.cocoonTurns !== undefined && ownMon[i]) {
      m.cocoonTurns++;
      const evoOrder = [];
      if (m.cocoonTurns >= 6) evoOrder.push(48579379); // Grande Moth Final Perfeito
      if (m.cocoonTurns >= 4) evoOrder.push(14141448); // Grande Moth
      if (m.cocoonTurns >= 2) evoOrder.push(87756343); // Mariposa Larva
      for (const evoId of evoOrder) {
        let evoCard = null;
        const hi = ownHand.findIndex(x => Number(x.id) === evoId);
        if (hi !== -1) evoCard = ownHand.splice(hi, 1)[0];
        else {
          const di = ownDeck.findIndex(x => Number(x.id) === evoId);
          if (di !== -1) { evoCard = ownDeck.splice(di, 1)[0]; _shuffleArr(ownDeck); }
        }
        if (evoCard) {
          ownGY.push(m.card);
          ownMon[i] = { card: evoCard, pos: 'ATK', attacked: false, changedPos: false, atkMod: 0, defMod: 0, equipCount: 0 };
          setDuelLog(`🦋 Evolução completa! ${evoCard.name} emergiu do Casulo!`);
          break;
        }
      }
    }
  }

  // Serpente Sinistra (8131171) no Cemitério: retorna 1x por turno à mão
  const sKey = `${turnSide}_${duel.turn}`;
  if (duel._sinisterUsedKey !== sKey) {
    const si = ownGY.findIndex(x => x && Number(x.id) === 8131171);
    if (si !== -1) {
      duel._sinisterUsedKey = sKey;
      const serp = ownGY.splice(si, 1)[0];
      ownHand.push(serp);
      setDuelLog('🐍 Serpente Sinistra retornou do Cemitério para a sua mão!');
    }
  }

  // Senhora Obscura Maria no Cemitério (+200 LP por cópia)
  const marieCnt = ownGY.filter(x => x && Number(x.id) === 57579381).length;
  if (marieCnt > 0) addOwnLP(marieCnt * 200);
}

// Efeitos ao mudar de posição (Palhaço dos Sonhos, Palhaço Grosseiro, Gorila Enraivecido, Yado Karu, Sabedoria Corrompida)
function applyPositionChangeMonsterEffect(slotIdx, side) {
  if (!duel) return;
  const ownMon = side === 'plr' ? duel.plrMon : duel.oppMon;
  const foeMon = side === 'plr' ? duel.oppMon : duel.plrMon;
  const ownHand = side === 'plr' ? duel.plrHand : duel.oppHand;
  const ownDeck = side === 'plr' ? duel.plrDeck : duel.oppDeck;
  const ownGY  = side === 'plr' ? duel.plrGY  : duel.oppGY;
  const foeGY  = side === 'plr' ? duel.oppGY  : duel.plrGY;
  const foeHand = side === 'plr' ? duel.oppHand : duel.plrHand;
  const foeSide = side === 'plr' ? 'opp' : 'plr';
  const m = ownMon[slotIdx];
  if (!m || !m.card) return;
  const id = Number(m.card.id);

  if (id === 39168895 && m.pos === 'DEF') { // Gorila Enraivecido se destrói em DEF!
    ownGY.push(m.card); ownMon[slotIdx] = null;
    if (typeof triggerBlackPendantBurn === 'function') triggerBlackPendantBurn(m, side);
    onMonsterSentFromFieldToGY(m, side);
    setDuelLog('🦍 Gorila Enraivecido foi destruído por ficar em Posição de Defesa!');
  } else if (id === 13215230 && m.pos === 'DEF') { // Palhaço dos Sonhos: ATK->DEF destrói 1 monstro rival
    const idx = foeMon.findIndex(Boolean);
    if (idx !== -1) {
      const dead = foeMon[idx];
      foeGY.push(dead.card); foeMon[idx] = null;
      if (typeof triggerBlackPendantBurn === 'function') triggerBlackPendantBurn(dead, foeSide);
      onMonsterSentFromFieldToGY(dead, foeSide);
      setDuelLog(`🤡 Palhaço dos Sonhos destruiu ${dead.card.name}!`);
    }
  } else if (id === 93889755 && m.pos === 'ATK') { // Palhaço Grosseiro: DEF->ATK devolve 1 monstro rival à mão
    const idx = foeMon.findIndex(Boolean);
    if (idx !== -1) { const d = foeMon[idx].card; foeHand.push(d); foeMon[idx] = null; setDuelLog(`🤡 Palhaço Grosseiro devolveu ${d.name} à mão!`); }
  } else if (id === 29380133 && m.pos === 'DEF') { // Yado Karu: recicla 1 carta da mão ao fundo do Deck e compra 1
    if (ownHand.length > 0 && ownDeck.length > 0) {
      ownDeck.push(ownHand.pop());
      ownHand.push(ownDeck.shift());
      setDuelLog('🐚 Yado Karu reciclou 1 carta da mão para o fundo do Baralho!');
    }
  } else if (id === 28725004 && m.pos === 'DEF') { // Sabedoria Corrompida: embaralha o Deck
    _shuffleArr(ownDeck);
    setDuelLog('📖 Sabedoria Corrompida embaralhou o Baralho!');
  }
}
