'use strict';

let currentPackPulls = [];
let currentPackCount = 1;
let currentPackLuckyCount = 0;
let currentPackIsLucky = false;
let revealCursor = 0;
let isSealTorn = false;
let isRevealSwiping = false;
let revealSwipeTimer = null;

function rollBoosterCards(setCode) {
  const includedCodes = (typeof getBoosterIncludedSets === 'function')
    ? getBoosterIncludedSets(setCode)
    : [setCode];
  const includedSet = new Set(includedCodes);
  const setCards = cardPool.filter(c => includedSet.has(c.set));
  const pool = setCards.length ? setCards : cardPool;

  const byRarity = {
    'Comum': pool.filter(c => c.rarity === 'Comum'),
    'Rara': pool.filter(c => c.rarity === 'Rara'),
    'Super Rara': pool.filter(c => c.rarity === 'Super Rara'),
    'Ultra Rara': pool.filter(c => c.rarity === 'Ultra Rara'),
    'Secreta Rara': pool.filter(c => c.rarity === 'Secreta Rara')
  };

  const aboveCommonPool = pool.filter(c => c.rarity !== 'Comum');
  const safeAboveCommon = aboveCommonPool.length
    ? aboveCommonPool
    : cardPool.filter(c => c.rarity !== 'Comum');

  const pickFrom = (arr, fallback = pool) =>
    (arr && arr.length ? arr[Math.floor(Math.random() * arr.length)] : fallback[Math.floor(Math.random() * fallback.length)]);

  const goldSeen = new Set();
  const goldPool = [];
  includedCodes.forEach(sc => {
    getGoldCardsForSet(sc).forEach(gc => {
      if (gc && !goldSeen.has(gc.id)) {
        goldSeen.add(gc.id);
        goldPool.push(gc);
      }
    });
  });
  const foilPool = byRarity['Secreta Rara'].length
    ? byRarity['Secreta Rara']
    : cardPool.filter(c => c.rarity === 'Secreta Rara');
  const holoPool = byRarity['Ultra Rara'].length
    ? byRarity['Ultra Rara']
    : cardPool.filter(c => c.rarity === 'Ultra Rara');

  const lvlBonus = (typeof getDuelistLevelBonuses === 'function') ? getDuelistLevelBonuses() : { rareBonusPct: 0 };
  const extraRare = Math.max(0, Number(lvlBonus.rareBonusPct) || 0);
  const goldRate = Math.max(0, Number(state.rates.gold) || 0) + (extraRare * 0.07);
  const foilRate = Math.max(0, Number(state.rates.foil) || 0) + (extraRare * 0.28);
  const holoRate = Math.max(0, Number(state.rates.holo ?? 3.5) || 0) + (extraRare * 0.65);
  const luckyRate = Math.max(0, Number(state.rates.luckyPack ?? 0.2) || 0);
  const totalSpecial = goldRate + foilRate + holoRate;

  const isLuckyPack = luckyRate > 0 && (Math.random() * 100) < luckyRate;
  currentPackIsLucky = isLuckyPack;
  if (isLuckyPack) {
    state.stats.luckyPacksOpened = (state.stats.luckyPacksOpened || 0) + 1;
  }

  const pulls = [];
  for (let i = 0; i < 5; i++) {
    let variant = 'normal';

    if (isLuckyPack) {
      // Lucky Pack: 4 primeiras cartas Holo e Foil garantidas; 5ª carta tem 1% de chance de Gold (senão Foil/Holo)
      const lr = Math.random() * 100;
      if (i === 4) {
        if (lr < 1 && goldPool.length > 0) {
          variant = 'gold';
        } else {
          variant = (lr < 50 && foilPool.length > 0) ? 'foil' : (holoPool.length > 0 ? 'holo' : 'foil');
        }
      } else if (i < 3) {
        variant = holoPool.length > 0 ? 'holo' : 'foil';
      } else {
        variant = foilPool.length > 0 ? 'foil' : 'holo';
      }
    } else if (i === 4 && totalSpecial > 0) {
      // Pacote normal: Holo (Ultra), Foil (Secreta) e Gold 24K só saem na 5ª carta (Hit)
      const roll = Math.random() * Math.max(100, totalSpecial);
      if (roll < goldRate && goldPool.length > 0) {
        variant = 'gold';
      } else if (roll < (goldRate + foilRate) && foilPool.length > 0) {
        variant = 'foil';
      } else if (roll < totalSpecial && holoPool.length > 0) {
        variant = 'holo';
      }
    }

    let chosen;
    if (variant === 'gold') {
      chosen = pickFrom(goldPool, safeAboveCommon);
    } else if (variant === 'foil') {
      chosen = pickFrom(foilPool, safeAboveCommon);
    } else if (variant === 'holo') {
      chosen = pickFrom(holoPool, safeAboveCommon);
    } else if (i < 4) {
      chosen = pickFrom(byRarity['Comum'], pool);
    } else {
      // 5ª carta (Hit): 3% Secreta • 9% Ultra • 20% Super • 68% Rara (equilibrado!)
      const r = Math.random() * 100;
      if (r < 3 && byRarity['Secreta Rara'].length) chosen = pickFrom(byRarity['Secreta Rara'], pool);
      else if (r < 12 && byRarity['Ultra Rara'].length) chosen = pickFrom(byRarity['Ultra Rara'], pool);
      else if (r < 32 && byRarity['Super Rara'].length) chosen = pickFrom(byRarity['Super Rara'], pool);
      else if (byRarity['Rara'].length) chosen = pickFrom(byRarity['Rara'], pool);
      else chosen = pickFrom(pool, pool);
    }

    const prevNormal = state.owned[chosen.id] || 0;
    const prevHolo = state.holos[chosen.id] || 0;
    const prevFoil = state.foils[chosen.id] || 0;
    const prevGold = state.golds[chosen.id] || 0;
    const isNew = variant === 'gold'
      ? prevGold === 0
      : variant === 'foil'
        ? prevFoil === 0
        : variant === 'holo'
          ? prevHolo === 0
          : prevNormal === 0;

    state.owned[chosen.id] = prevNormal + 1;
    recordCardAcquisition(chosen);
    if (variant === 'holo') {
      state.holos[chosen.id] = prevHolo + 1;
      state.stats.holosPulled = (state.stats.holosPulled || 0) + 1;
    } else if (variant === 'foil') {
      state.foils[chosen.id] = prevFoil + 1;
      state.stats.foilsPulled++;
    } else if (variant === 'gold') {
      state.golds[chosen.id] = prevGold + 1;
      state.stats.goldsPulled++;
    }
    state.stats.cardsPulled++;

    pulls.push({ card: chosen, variant, isNew, fromLuckyPack: isLuckyPack });
  }

  saveState();
  updateHUD();
  return pulls;
}

function resetTearStripVisuals() {
  isSealTorn = false;
  const strip = document.getElementById('tear-top-strip');
  const beam = document.getElementById('tear-progress-beam');
  const knob = document.getElementById('tear-scissor-knob');
  const shell = document.getElementById('sealed-pack-shell');
  const flash = document.getElementById('pack-burst-flash');
  strip.classList.remove('is-torn');
  shell.classList.remove('pack-burst');
  if (flash) flash.classList.remove('active', 'tier-gold', 'tier-foil', 'tier-holo');
  beam.style.transition = 'none';
  knob.style.transition = 'none';
  beam.style.width = '0%';
  knob.style.left = '4px';
}

function setTearProgress(progress) {
  const clamped = Math.max(0, Math.min(1, progress));
  const strip = document.getElementById('tear-top-strip');
  const beam = document.getElementById('tear-progress-beam');
  const knob = document.getElementById('tear-scissor-knob');
  const maxLeft = Math.max(4, (strip.clientWidth || 214) - 34);
  beam.style.width = `${(clamped * 100).toFixed(1)}%`;
  knob.style.left = `${(4 + clamped * (maxLeft - 4)).toFixed(1)}px`;
}

function triggerSealTearOff() {
  if (isSealTorn) return;
  isSealTorn = true;
  const strip = document.getElementById('tear-top-strip');
  const beam = document.getElementById('tear-progress-beam');
  const knob = document.getElementById('tear-scissor-knob');
  const shell = document.getElementById('sealed-pack-shell');
  const flash = document.getElementById('pack-burst-flash');

  beam.style.transition = 'width 0.12s ease-out';
  knob.style.transition = 'left 0.12s ease-out';
  setTearProgress(1);

  if (navigator.vibrate) {
    try { navigator.vibrate([25, 30, 50]); } catch (e) {}
  }

  strip.classList.add('is-torn');
  shell.classList.add('pack-burst');

  if (flash) {
    flash.classList.remove('active', 'tier-gold', 'tier-foil', 'tier-holo');
    const hasGold = currentPackPulls.some(p => p.variant === 'gold');
    const hasFoil = currentPackIsLucky || currentPackPulls.some(p => p.variant === 'foil');
    const hasHolo = currentPackPulls.some(p => p.variant === 'holo');
    if (hasGold) flash.classList.add('tier-gold');
    else if (hasFoil) flash.classList.add('tier-foil');
    else if (hasHolo) flash.classList.add('tier-holo');
    void flash.offsetWidth;
    flash.classList.add('active');
  }

  document.getElementById('pack-open-counter').textContent = 'Lacre Rompido!';

  setTimeout(() => {
    showRevealStep(0, true);
  }, 560);
}

function launchBoosterOpeningOverlay(setMeta, packCount = 1) {
  const qty = Math.max(1, Number(packCount) || 1);
  state.stats.packsOpened += qty;
  if (typeof recordMissionProgress === 'function') {
    recordMissionProgress('packsOpened', qty);
    recordMissionProgress('cardsPulled', qty * 5);
  }

  if (!state.stats.packsBySet || typeof state.stats.packsBySet !== 'object') {
    state.stats.packsBySet = {};
  }
  state.stats.packsBySet[setMeta.code] = (state.stats.packsBySet[setMeta.code] || 0) + qty;
  currentPackCount = qty;
  currentPackLuckyCount = 0;
  const allPulls = [];
  for (let p = 0; p < qty; p++) {
    const singlePulls = rollBoosterCards(setMeta.code);
    if (currentPackIsLucky) currentPackLuckyCount++;
    if (typeof recordCardPulledRace === 'function') {
      singlePulls.forEach(item => recordCardPulledRace(item && item.card ? item.card : item));
    }
    allPulls.push(...singlePulls);
  }
  currentPackIsLucky = currentPackLuckyCount > 0;
  currentPackPulls = allPulls;
  revealCursor = 0;
  isRevealSwiping = false;
  resetTearStripVisuals();

  document.getElementById('pack-open-set-title').textContent = `${setMeta.code} • ${setMeta.boosterTitle || setMeta.name}`;
  document.getElementById('pack-open-counter').textContent = qty > 1 ? `Lacre Selado (${qty}x)` : 'Lacre Selado';
  document.getElementById('sealed-pack-count-label').textContent = qty > 1
    ? `YGO TCG • ${qty}x (${allPulls.length} CARTAS)`
    : 'YGO TCG • 5 CARTAS';
  const packUrl = setMeta.packImg || `assets/packs/${setMeta.code}.jpg`;
  document.getElementById('sealed-pack-img').src = packUrl;
  const topArtEl = document.getElementById('tear-top-art');
  if (topArtEl) topArtEl.style.backgroundImage = `url('${packUrl}')`;

  document.getElementById('pack-step-sealed').style.display = 'flex';
  document.getElementById('pack-step-reveal').style.display = 'none';
  document.getElementById('pack-step-summary').style.display = 'none';

  document.getElementById('pack-opening-overlay').classList.add('active');
  if (typeof saveState === 'function') saveState();
  if (typeof updateHUD === 'function') updateHUD();
}

function startBoosterOpening(isFree, packCount = 1) {
  if (typeof syncFreePacks === 'function') syncFreePacks();
  enableGyroscope(false);
  recalibrateGyro();
  const boosterList = (typeof BOOSTER_SETS_META !== 'undefined' && BOOSTER_SETS_META.length) ? BOOSTER_SETS_META : SETS_META;
  const setMeta = boosterList.find(s => s.code === activeTempleSet) || boosterList[0];
  const qty = Math.max(1, Number(packCount) || 1);
  const availFree = typeof getFreePacksForSet === 'function' ? getFreePacksForSet(setMeta.code) : Math.max(0, Number(state.freePacksLeft) || 0);
  const freeUsed = Math.min(qty, availFree);
  const paidQty = qty - freeUsed;
  const unitCost = typeof BOOSTER_GOLD_COST !== 'undefined' ? BOOSTER_GOLD_COST : 400;
  const totalCost = paidQty * unitCost;

  if (isFree && freeUsed <= 0) return;
  if (state.coins < totalCost) return;

  if (freeUsed > 0) {
    if (typeof setFreePacksForSet === 'function') {
      setFreePacksForSet(setMeta.code, availFree - freeUsed);
    } else {
      state.freePacksLeft = Math.max(0, availFree - freeUsed);
    }
    state.stats.freePacksOpened += freeUsed;
  }
  if (paidQty > 0) {
    state.coins -= totalCost;
    state.stats.goldSpent += totalCost;
    state.stats.paidPacksOpened += paidQty;
  }
  launchBoosterOpeningOverlay(setMeta, qty);
}

function startBoosterOpeningWithDust(packCount = 1) {
  const minLvl = typeof BOOSTER_DUST_UNLOCK_LEVEL !== 'undefined' ? BOOSTER_DUST_UNLOCK_LEVEL : 20;
  const curLvl = typeof getDuelistLevelInfo === 'function' ? getDuelistLevelInfo(state.duelistXp).level : 1;
  if (curLvl < minLvl) return false;

  enableGyroscope(false);
  recalibrateGyro();
  const boosterList = (typeof BOOSTER_SETS_META !== 'undefined' && BOOSTER_SETS_META.length) ? BOOSTER_SETS_META : SETS_META;
  const setMeta = boosterList.find(s => s.code === activeTempleSet) || boosterList[0];
  const qty = Math.max(1, Number(packCount) || 1);
  const unitDust = typeof BOOSTER_DUST_COST !== 'undefined' ? BOOSTER_DUST_COST : 300;
  const totalDust = qty * unitDust;
  const curDust = Math.max(0, Number(state.fusionDust) || 0);

  if (curDust < totalDust) return false;

  state.fusionDust = curDust - totalDust;
  state.stats.paidPacksOpened += qty;
  launchBoosterOpeningOverlay(setMeta, qty);
  return true;
}

function showRevealStep(idx, animateEntrance = true) {
  revealCursor = idx;
  isRevealSwiping = false;
  if (revealCursor >= currentPackPulls.length) {
    showPackSummary();
    return;
  }
  const item = currentPackPulls[revealCursor];
  const remaining = currentPackPulls.length - 1 - revealCursor;

  document.getElementById('pack-step-sealed').style.display = 'none';
  document.getElementById('pack-step-reveal').style.display = 'flex';
  document.getElementById('pack-step-summary').style.display = 'none';

  const back1 = document.getElementById('reveal-stack-back-1');
  const back2 = document.getElementById('reveal-stack-back-2');
  back1.style.display = remaining >= 1 ? 'flex' : 'none';
  back2.style.display = remaining >= 2 ? 'flex' : 'none';

  document.getElementById('pack-open-counter').textContent = `Carta ${revealCursor + 1} / ${currentPackPulls.length}`;
  const slotEl = document.getElementById('reveal-card-slot');
  slotEl.classList.remove('card-swipe-out', 'card-enter-pop');
  slotEl.innerHTML = buildCardWidget(item.card, {
    variant: item.variant,
    isNew: item.isNew
  });
  if (animateEntrance) {
    void slotEl.offsetWidth;
    slotEl.classList.add('card-enter-pop');
  }

  document.getElementById('reveal-card-name').textContent = item.card.name;
  const variantLabel = item.variant === 'gold' ? '★ GOLD 24K' : item.variant === 'foil' ? '✦ FOIL EDITION' : item.variant === 'holo' ? '✧ HOLO EDITION' : item.card.rarity;
  document.getElementById('reveal-card-sub').textContent = `${formatCardCode(item.card.num, item.variant, item.card.set)} • ${variantLabel}${item.isNew ? ' • NOVA!' : ''}`;
  document.getElementById('btn-next-reveal').textContent = revealCursor === currentPackPulls.length - 1 ? 'VER RESUMO ▶' : 'PRÓXIMA CARTA ▶';
  bindAllInteractiveCards();
}

function advanceRevealWithSwipe() {
  if (isRevealSwiping) return;
  isRevealSwiping = true;
  const slotEl = document.getElementById('reveal-card-slot');
  slotEl.classList.remove('card-enter-pop');
  slotEl.classList.add('card-swipe-out');
  if (revealSwipeTimer) clearTimeout(revealSwipeTimer);
  revealSwipeTimer = setTimeout(() => {
    revealSwipeTimer = null;
    if (document.getElementById('pack-step-reveal').style.display === 'none') return;
    showRevealStep(revealCursor + 1, true);
  }, 250);
}

function showPackSummary() {
  if (revealSwipeTimer) {
    clearTimeout(revealSwipeTimer);
    revealSwipeTimer = null;
  }
  isRevealSwiping = false;
  document.getElementById('pack-step-sealed').style.display = 'none';
  document.getElementById('pack-step-reveal').style.display = 'none';
  document.getElementById('pack-step-summary').style.display = 'flex';
  document.getElementById('pack-open-counter').textContent = currentPackCount > 1
    ? `Resumo (${currentPackCount}x • ${currentPackPulls.length} Cartas)`
    : `Resumo (${currentPackPulls.length} Cartas)`;

  const newCnt = currentPackPulls.filter(p => p.isNew).length;
  const specCnt = currentPackPulls.filter(p => p.variant !== 'normal').length;
  const parts = [];
  if (newCnt > 0) parts.push(`${newCnt} NOVA${newCnt > 1 ? 'S' : ''}!`);
  if (specCnt > 0) parts.push(`${specCnt} Especial`);
  document.getElementById('pack-summary-highlights').textContent = parts.join(' • ');

  const rarWeight = { 'Secreta Rara': 5, 'Ultra Rara': 4, 'Super Rara': 3, 'Rara': 2, 'Comum': 1 };
  const varWeight = { gold: 30, foil: 20, holo: 12, normal: 0 };
  const displayList = currentPackCount > 1
    ? [...currentPackPulls].sort((a, b) =>
        ((varWeight[b.variant] || 0) + (rarWeight[b.card.rarity] || 0)) -
        ((varWeight[a.variant] || 0) + (rarWeight[a.card.rarity] || 0))
      )
    : currentPackPulls;

  document.getElementById('pack-summary-grid').innerHTML = displayList.map(item =>
    buildCardWidget(item.card, {
      variant: item.variant,
      isNew: item.isNew,
      small: true
    })
  ).join('');
  bindAllInteractiveCards();
}

function closePackOpening() {
  if (revealSwipeTimer) {
    clearTimeout(revealSwipeTimer);
    revealSwipeTimer = null;
  }
  isRevealSwiping = false;
  document.getElementById('pack-opening-overlay').classList.remove('active');
  renderAllViews();
}
