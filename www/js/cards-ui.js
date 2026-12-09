'use strict';

function buildCardWidget(card, opts = {}) {
  const variant = opts.variant || 'normal';
  const isNew = Boolean(opts.isNew);
  const sizeClass = opts.small ? 'card-sm' : '';
  const countBadge = opts.countBadge || '';
  const rarInfo = RARITY_CONFIG[card.rarity] || RARITY_CONFIG['Comum'];

  let outerClass = rarInfo.borderClass;
  let outerLayers = '';
  let innerOverlays = card.rarity === 'Secreta Rara'
    ? `<div class="secret-diag-sheen"></div>`
    : `<div class="std-card-sheen"></div>`;
  let imgExtraClass = '';
  let rarityFooterLabel = card.rarity;
  let footerColor = rarInfo.tagColor;

  if (variant === 'holo') {
    outerClass = `finish-holo ${sizeClass}`;
    outerLayers = '';
    innerOverlays = `<div class="holo-surface-sheen"></div>`;
    rarityFooterLabel = '✧ HOLO';
    footerColor = '#f0abfc';
  } else if (variant === 'foil') {
    outerClass = `finish-foil ${sizeClass}`;
    outerLayers = `<div class="foil-border-shatter"></div><div class="foil-border-glint"></div>`;
    innerOverlays = `<div class="foil-full-prism"></div><div class="foil-diagonal-beam"></div>`;
    rarityFooterLabel = '✦ FOIL';
    footerColor = '#7dd3fc';
  } else if (variant === 'gold') {
    outerClass = `finish-gold ${sizeClass}`;
    outerLayers = `<div class="gold-border-shatter"></div><div class="gold-border-glint"></div>`;
    innerOverlays = `<div class="gold-metal-wash"></div><div class="gold-inner-frame"></div><div class="gold-art-fillet"></div><div class="gold-radial-sheen"></div><span class="gold-24k-seal">★ 24K</span>`;
    imgExtraClass = 'gold-art-grade';
    rarityFooterLabel = '★ GOLD 24K';
    footerColor = '#fde047';
  }

  const sparkles = variant === 'gold'
    ? `
      <span class="gold-sparkle" style="top:14%; left:14%; animation-delay:0s;"></span>
      <span class="gold-sparkle" style="top:24%; right:15%; animation-delay:0.45s;"></span>
      <span class="gold-sparkle" style="top:52%; left:18%; animation-delay:0.9s;"></span>
      <span class="gold-sparkle" style="bottom:22%; right:20%; animation-delay:1.3s;"></span>
      <span class="gold-sparkle" style="top:40%; left:52%; animation-delay:1.65s;"></span>
    `
    : (variant === 'foil' || variant === 'holo')
      ? `
        <span class="holo-sparkle" style="top:18%; left:18%; animation-delay:0s;"></span>
        <span class="holo-sparkle" style="top:34%; right:18%; animation-delay:0.7s;"></span>
        <span class="holo-sparkle" style="bottom:24%; left:22%; animation-delay:1.4s;"></span>
      `
      : '';

  const imgSrc = getCardFullUrl(card.id);

  return `
    <div class="card-unit-wrapper" style="width:100%; display:flex; flex-direction:column; align-items:center;">
      <div class="pocket-stage" style="width:100%;">
        <div class="pocket-card-3d interactive-tilt-card ${outerClass}" style="width:100%; aspect-ratio:2.4/3.5; cursor:pointer;" data-inspect-id="${card.id}" data-inspect-variant="${variant}">
          ${outerLayers}
          <div class="card-inner-shell">
            ${isNew ? '<span class="badge-novo">NOVA!</span>' : ''}
            ${countBadge ? `<span style="position:absolute; top:4px; right:4px; z-index:25; background:rgba(12,9,6,0.9); border:1px solid var(--gold-mid); color:var(--gold-bright); font-size:9px; font-weight:800; padding:1px 4px;">${countBadge}</span>` : ''}
            <img
              src="${imgSrc}"
              alt="${escapeHtml(card.name)}"
              loading="lazy"
              class="${imgExtraClass}"
              style="width:100%; height:100%; object-fit:cover; display:block;"
              onerror="this.style.display='none'; this.nextElementSibling.style.display='flex';"
            />
            <div style="display:none; width:100%; height:100%; padding:4px; flex-direction:column; justify-content:space-between; text-align:center; background:#1b140d;">
              <div style="font-size:8px; color:var(--gold-bright); font-weight:800;">${escapeHtml(card.set)}</div>
              <div class="font-cinzel" style="font-size:9px; font-weight:800; color:#fff;">${escapeHtml(card.name)}</div>
              <div style="font-size:8px; color:var(--text-muted);">${card.type.includes('Monster') ? `${card.atk}/${card.def}` : card.type}</div>
            </div>
            ${innerOverlays}
            ${sparkles}
          </div>
        </div>
      </div>
      <div class="card-meta-footer tabular">
        <span style="color:var(--text-muted);">${formatCardCode(card.num, variant, card.set)}</span>
        <span style="color:${footerColor}; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">${escapeHtml(rarityFooterLabel)}</span>
      </div>
    </div>
  `;
}

let activeDragCard = null;

const gyroState = {
  active: false,
  hasReadings: false,
  baseBeta: null,
  baseGamma: null,
  smoothX: 0.5,
  smoothY: 0.5,
  targetX: 0.5,
  targetY: 0.5
};

function handleDeviceOrientation(e) {
  if (e.beta === null || e.gamma === null) return;
  if (gyroState.baseBeta === null || gyroState.baseGamma === null) {
    gyroState.baseBeta = e.beta;
    gyroState.baseGamma = e.gamma;
  }
  const deltaGamma = e.gamma - gyroState.baseGamma;
  const deltaBeta = e.beta - gyroState.baseBeta;
  const maxTilt = 26;
  gyroState.targetX = Math.max(0, Math.min(1, 0.5 + (deltaGamma / (maxTilt * 2))));
  gyroState.targetY = Math.max(0, Math.min(1, 0.5 + (deltaBeta / (maxTilt * 2))));
  gyroState.hasReadings = true;
}

function recalibrateGyro() {
  gyroState.baseBeta = null;
  gyroState.baseGamma = null;
  gyroState.smoothX = 0.5;
  gyroState.smoothY = 0.5;
  gyroState.targetX = 0.5;
  gyroState.targetY = 0.5;
}

async function enableGyroscope(autoSilent = false) {
  if (typeof window.DeviceOrientationEvent === 'undefined') return false;
  if (typeof DeviceOrientationEvent.requestPermission === 'function') {
    if (autoSilent) return false;
    try {
      const perm = await DeviceOrientationEvent.requestPermission();
      if (perm !== 'granted') return false;
    } catch (err) {
      return false;
    }
  }
  if (!gyroState.active) {
    gyroState.active = true;
    recalibrateGyro();
    window.addEventListener('deviceorientation', handleDeviceOrientation, true);
  } else {
    recalibrateGyro();
  }
  return true;
}

function isCardIn3DContext(el) {
  return Boolean(el.closest('#modal-card-inspect') || el.closest('#pack-opening-overlay'));
}

function applyTiltToElement(el, normX, normY) {
  const maxDeg = 15;
  const ry = (normX - 0.5) * (maxDeg * 2);
  const rx = (0.5 - normY) * (maxDeg * 2);
  const hue = ((normX - 0.5) * 160 + (normY - 0.5) * 110).toFixed(1);
  const px = (15 + normX * 70).toFixed(1);
  const py = (15 + normY * 70).toFixed(1);

  el.style.setProperty('--rx', `${rx.toFixed(2)}deg`);
  el.style.setProperty('--ry', `${ry.toFixed(2)}deg`);
  el.style.setProperty('--mx', `${(normX * 100).toFixed(1)}%`);
  el.style.setProperty('--my', `${(normY * 100).toFixed(1)}%`);
  el.style.setProperty('--px', `${px}%`);
  el.style.setProperty('--py', `${py}%`);
  el.style.setProperty('--hue', `${hue}deg`);
}

function resetTiltElement(el) {
  el.style.setProperty('--rx', '0deg');
  el.style.setProperty('--ry', '0deg');
  el.style.setProperty('--mx', '50%');
  el.style.setProperty('--my', '50%');
  el.style.setProperty('--px', '50%');
  el.style.setProperty('--py', '50%');
  el.style.setProperty('--hue', '0deg');
}

function attachInteractiveTilt(el) {
  if (el.dataset.tiltBound === '1') return;
  el.dataset.tiltBound = '1';

  let downX = 0;
  let downY = 0;
  let moved = false;

  const updatePointer = (clientX, clientY) => {
    if (!isCardIn3DContext(el)) return;
    const rect = el.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const nx = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
    const ny = Math.max(0, Math.min(1, (clientY - rect.top) / rect.height));
    applyTiltToElement(el, nx, ny);
  };

  el.addEventListener('pointerdown', (e) => {
    activeDragCard = el;
    downX = e.clientX;
    downY = e.clientY;
    moved = false;
    if (isCardIn3DContext(el)) {
      el.classList.add('is-dragging');
      updatePointer(e.clientX, e.clientY);
    }
  });

  el.addEventListener('pointermove', (e) => {
    if (activeDragCard === el) {
      if (Math.hypot(e.clientX - downX, e.clientY - downY) > 6) moved = true;
      updatePointer(e.clientX, e.clientY);
    } else if (e.pointerType === 'mouse' && !activeDragCard) {
      updatePointer(e.clientX, e.clientY);
    }
  });

  const endPointer = () => {
    if (activeDragCard === el) activeDragCard = null;
    el.classList.remove('is-dragging');
    if (!isCardIn3DContext(el)) resetTiltElement(el);
  };

  el.addEventListener('pointerup', () => {
    const wasTap = !moved;
    endPointer();
    if (!wasTap) return;
    if (el.closest('#reveal-card-slot')) {
      advanceRevealWithSwipe();
      return;
    }
    if (el.dataset.inspectId && !el.closest('#modal-card-inspect')) {
      openCardInspection(Number(el.dataset.inspectId), el.dataset.inspectVariant || 'normal');
    }
  });
  el.addEventListener('pointerleave', endPointer);
  el.addEventListener('pointercancel', endPointer);
}

function bindAllInteractiveCards() {
  document.querySelectorAll('.interactive-tilt-card').forEach(el => {
    attachInteractiveTilt(el);
    if (!isCardIn3DContext(el)) resetTiltElement(el);
  });
}

let animClock = null;
function continuousCardShineLoop(ts) {
  if (!animClock) animClock = ts;
  const t = (ts - animClock) / 1000;

  if (gyroState.hasReadings) {
    gyroState.smoothX += (gyroState.targetX - gyroState.smoothX) * 0.16;
    gyroState.smoothY += (gyroState.targetY - gyroState.smoothY) * 0.16;
  }

  const inspectOpen = document.getElementById('modal-card-inspect').classList.contains('open');
  const packOpen = document.getElementById('pack-opening-overlay').classList.contains('active');

  if (inspectOpen) {
    document.querySelectorAll('#inspect-card-stage .interactive-tilt-card').forEach(el => {
      if (activeDragCard === el) return;
      if (gyroState.hasReadings) {
        el.classList.add('is-gyro-live');
        applyTiltToElement(el, gyroState.smoothX, gyroState.smoothY);
      } else {
        el.classList.remove('is-gyro-live');
      }
    });
  }

  if (packOpen && !inspectOpen) {
    document.querySelectorAll('#pack-opening-overlay .finish-holo, #pack-opening-overlay .finish-foil, #pack-opening-overlay .finish-gold, #reveal-card-slot .interactive-tilt-card').forEach((el, i) => {
      if (activeDragCard === el) return;
      if (gyroState.hasReadings) {
        el.classList.add('is-gyro-live');
        applyTiltToElement(el, gyroState.smoothX, gyroState.smoothY);
      } else {
        el.classList.remove('is-gyro-live');
        const phase = i * 0.55;
        const px = 0.5 + Math.sin(t * 1.65 + phase) * 0.34;
        const py = 0.5 + Math.cos(t * 1.15 + phase) * 0.25;
        applyTiltToElement(el, px, py);
      }
    });
  }

  requestAnimationFrame(continuousCardShineLoop);
}

function openCardInspection(cardId, variant, opts = {}) {
  enableGyroscope(false);
  recalibrateGyro();
  const card = cardPool.find(c => c.id === cardId);
  if (!card) return;
  const stageEl = document.getElementById('inspect-card-stage');
  if (opts && opts.style === 'anime') {
    stageEl.innerHTML = `<div style="width:210px; margin:0 auto;">${buildAnimeCardHtml(card, { mode: 'inspect', variant })}</div>`;
  } else {
    stageEl.innerHTML = buildCardWidget(card, { variant });
  }
  document.getElementById('inspect-card-name').textContent = `${card.name} (${formatCardCode(card.num, variant, card.set)})`;
  const duelFxText = typeof getDuelMonsterEffect === 'function' ? getDuelMonsterEffect(card) : '';
  const cardType = String(card.type || '');
  const isMon = cardType.includes('Monster');
  const isEffectCard = !isMon || cardType.includes('Effect') || cardType.includes('Flip') || cardType.includes('Ritual') || cardType.includes('Fusion');
  const raceMeta = getMonsterRaceMeta(card.race);
  const attrKey = String(card.attribute || 'DARK').toUpperCase();
  const attrMeta = ANIME_ATTR_META[attrKey] || ANIME_ATTR_META.DARK;
  const headerLine = isMon && raceMeta ? `Tipo: ${raceMeta.pt} • Atributo: ${attrMeta.pt} • ★${card.level || 4} • ATK ${card.atk || 0} / DEF ${card.def || 0}` : `${cardType}`;
  const rawDesc = String(card.desc || '').trim();
  let descOut = headerLine;
  if (duelFxText) {
    descOut += `\n\n⚡ EFEITO NO DUELO: ${duelFxText}`;
    if (rawDesc) descOut += `\n\n${rawDesc}`;
  } else if (isEffectCard && rawDesc) {
    descOut += `\n\n⚡ EFEITO: ${rawDesc}`;
  } else if (rawDesc) {
    descOut += `\n\n${rawDesc}`;
  }
  document.getElementById('inspect-card-desc').textContent = descOut;
  document.getElementById('modal-card-inspect').classList.add('open');
  bindAllInteractiveCards();
}

const ANIME_ATTR_META = {
  DARK:  { kanji: '闇', bg: '#6b21a8', pt: 'Trevas', icon: 'assets/icons/attrs/attr_dark.svg?v=2' },
  LIGHT: { kanji: '光', bg: '#ca8a04', pt: 'Luz',    icon: 'assets/icons/attrs/attr_light.svg?v=2' },
  FIRE:  { kanji: '炎', bg: '#dc2626', pt: 'Fogo',   icon: 'assets/icons/attrs/attr_fire.svg?v=2' },
  WATER: { kanji: '水', bg: '#0284c7', pt: 'Água',   icon: 'assets/icons/attrs/attr_water.svg?v=2' },
  EARTH: { kanji: '地', bg: '#92400e', pt: 'Terra',  icon: 'assets/icons/attrs/attr_earth.svg?v=2' },
  WIND:  { kanji: '風', bg: '#16a34a', pt: 'Vento',  icon: 'assets/icons/attrs/attr_wind.svg?v=2' }
};

const FM_RACE_META = {
  'Dragon':        { pt: 'Dragão',           icon: 'assets/icons/types/type_dragon.png?v=5' },
  'Spellcaster':   { pt: 'Mago',             icon: 'assets/icons/types/type_spellcaster.png?v=5' },
  'Zombie':        { pt: 'Zumbi',            icon: 'assets/icons/types/type_zombie.png?v=5' },
  'Warrior':       { pt: 'Guerreiro',        icon: 'assets/icons/types/type_warrior.png?v=5' },
  'Beast-Warrior': { pt: 'Besta-Guerreira',  icon: 'assets/icons/types/type_beast_warrior.png?v=5' },
  'Beast':         { pt: 'Besta',            icon: 'assets/icons/types/type_beast.png?v=5' },
  'Winged Beast':  { pt: 'Besta Alada',      icon: 'assets/icons/types/type_winged_beast.png?v=5' },
  'Fiend':         { pt: 'Demônio',          icon: 'assets/icons/types/type_fiend.png?v=5' },
  'Fairy':         { pt: 'Fada',             icon: 'assets/icons/types/type_fairy.png?v=5' },
  'Insect':        { pt: 'Inseto',           icon: 'assets/icons/types/type_insect.png?v=5' },
  'Dinosaur':      { pt: 'Dinossauro',       icon: 'assets/icons/types/type_dinosaur.png?v=5' },
  'Reptile':       { pt: 'Réptil',           icon: 'assets/icons/types/type_reptile.png?v=5' },
  'Fish':          { pt: 'Peixe',            icon: 'assets/icons/types/type_fish.png?v=5' },
  'Sea Serpent':   { pt: 'Serpente Marinha', icon: 'assets/icons/types/type_sea_serpent.png?v=5' },
  'Machine':       { pt: 'Máquina',          icon: 'assets/icons/types/type_machine.png?v=5' },
  'Thunder':       { pt: 'Trovão',           icon: 'assets/icons/types/type_thunder.png?v=5' },
  'Aqua':          { pt: 'Aqua',             icon: 'assets/icons/types/type_aqua.png?v=5' },
  'Pyro':          { pt: 'Piro',             icon: 'assets/icons/types/type_pyro.png?v=5' },
  'Rock':          { pt: 'Rocha',            icon: 'assets/icons/types/type_rock.png?v=5' },
  'Plant':         { pt: 'Planta',           icon: 'assets/icons/types/type_plant.png?v=5' }
};

function getMonsterRaceMeta(race) {
  return FM_RACE_META[String(race || '')] || FM_RACE_META['Warrior'];
}

function buildAnimeCardHtml(card, opts = {}) {
  const {
    mode = 'deck', // 'deck' | 'battle' | 'hand'
    variant = null,
    atkOverride = null,
    defOverride = null,
    isDef = false,
    dpBadge = null,
    countBadge = null,
    extraClass = '',
    extraAttrs = '',
    extraStyle = ''
  } = opts;

  const cardType = String(card.type || '');
  const isMon = cardType.includes('Monster');
  let kindClass = 'k-normal';
  if (cardType.includes('Spell')) kindClass = 'k-spell';
  else if (cardType.includes('Trap')) kindClass = 'k-trap';
  else if (cardType.includes('Fusion')) kindClass = 'k-fusion';
  else if (cardType.includes('Ritual')) kindClass = 'k-ritual';
  else if (cardType.includes('Effect') || cardType.includes('Flip') || cardType.includes('Toon')) kindClass = 'k-effect';

  const modeClass = mode === 'battle' ? 'is-battle' : mode === 'hand' ? 'is-hand' : mode === 'inspect' ? 'is-inspect' : '';
  const defClass = isDef ? 'is-def' : '';
  const effVariant = variant || card._variant || 'normal';
  const varClass = effVariant !== 'normal' ? `v-${effVariant} finish-${effVariant}` : '';
  const varBadgeHtml = effVariant === 'gold'
    ? `<span style="position:absolute; top:${dpBadge !== null ? '16px' : '2px'}; left:2px; z-index:16; background:linear-gradient(180deg,#fde047,#b45309); border:1px solid #fef9c3; color:#160c02; font-size:6.5px; font-weight:900; padding:0 3px; line-height:11px; border-radius:2px;">★24K</span>`
    : effVariant === 'foil'
      ? `<span style="position:absolute; top:${dpBadge !== null ? '16px' : '2px'}; left:2px; z-index:16; background:rgba(7,89,133,0.95); border:1px solid #7dd3fc; color:#e0f2fe; font-size:6.5px; font-weight:900; padding:0 3px; line-height:11px; border-radius:2px;">✦FOIL</span>`
      : effVariant === 'holo'
        ? `<span style="position:absolute; top:${dpBadge !== null ? '16px' : '2px'}; left:2px; z-index:16; background:rgba(134,25,143,0.95); border:1px solid #f0abfc; color:#fae8ff; font-size:6.5px; font-weight:900; padding:0 3px; line-height:11px; border-radius:2px;">✧HOLO</span>`
        : '';

  // Exact same special finish layers as Booster Opening & Collection (Holo / Foil / Gold 24K)!
  let finishOuterLayers = '';
  let finishInnerLayers = '';
  let artImgClass = '';
  if (effVariant === 'holo') {
    finishInnerLayers = `
      <div class="holo-surface-sheen"></div>
      <span class="holo-sparkle" style="top:18%; left:18%; animation-delay:0s;"></span>
      <span class="holo-sparkle" style="top:38%; right:18%; animation-delay:0.7s;"></span>
      <span class="holo-sparkle" style="bottom:28%; left:22%; animation-delay:1.4s;"></span>
    `;
  } else if (effVariant === 'foil') {
    finishOuterLayers = `<div class="foil-border-shatter"></div><div class="foil-border-glint"></div>`;
    finishInnerLayers = `
      <div class="foil-full-prism"></div>
      <div class="foil-diagonal-beam"></div>
      <span class="holo-sparkle" style="top:16%; left:16%; animation-delay:0s;"></span>
      <span class="holo-sparkle" style="top:34%; right:16%; animation-delay:0.65s;"></span>
      <span class="holo-sparkle" style="bottom:26%; left:24%; animation-delay:1.3s;"></span>
    `;
  } else if (effVariant === 'gold') {
    finishOuterLayers = `<div class="gold-border-shatter"></div><div class="gold-border-glint"></div>`;
    finishInnerLayers = `
      <div class="gold-metal-wash"></div>
      <div class="gold-inner-frame"></div>
      <div class="gold-radial-sheen"></div>
      <span class="gold-sparkle" style="top:14%; left:14%; animation-delay:0s;"></span>
      <span class="gold-sparkle" style="top:24%; right:15%; animation-delay:0.45s;"></span>
      <span class="gold-sparkle" style="top:52%; left:18%; animation-delay:0.9s;"></span>
      <span class="gold-sparkle" style="bottom:24%; right:20%; animation-delay:1.3s;"></span>
    `;
    artImgClass = 'gold-art-grade';
  }

  const hasFx = isMon && (
    cardType.includes('Effect') || cardType.includes('Flip') || cardType.includes('Toon') || cardType.includes('Ritual') ||
    (typeof getDuelMonsterEffect === 'function' && Boolean(getDuelMonsterEffect(card)))
  );
  const isLimited = mode === 'deck' && typeof getCardDeckCopyLimit === 'function' && getCardDeckCopyLimit(card.id) === 1;

  const baseAtk = Number(card.atk) || 0;
  const baseDef = Number(card.def) || 0;
  const atkVal = atkOverride !== null ? atkOverride : baseAtk;
  const defVal = defOverride !== null ? defOverride : baseDef;
  const atkModCls = atkVal > baseAtk ? 'is-buff' : (atkVal < baseAtk ? 'is-debuff' : '');
  const defModCls = defVal > baseDef ? 'is-buff' : (defVal < baseDef ? 'is-debuff' : '');
  const starCount = isMon ? Math.max(1, Math.min(12, typeof getCardStarCost === 'function' ? getCardStarCost(card) : (Number(card.level) || 4))) : 0;
  const raceMeta = isMon ? getMonsterRaceMeta(card.race) : null;
  const attrKey = String(card.attribute || 'DARK').toUpperCase();
  const attrMeta = ANIME_ATTR_META[attrKey] || ANIME_ATTR_META.DARK;

  // Render exact official Yu-Gi-Oh! stars up to 8 (tighter spacing on 7+ stars)
  let starsHtml = '';
  if (isMon) {
    if ((mode === 'hand' || mode === 'battle') && starCount > 8) {
      starsHtml = `<img src="assets/icons/star.svg?v=3" alt="★" class="ygo-star-icon" style="width:9px; height:9px;" draggable="false" /><span class="tabular" style="font-size:8px; font-weight:900; color:#160c02; margin-left:2px;">×${starCount}</span>`;
    } else {
      starsHtml = Array.from({ length: Math.min(starCount, 8) })
        .map(() => `<img src="assets/icons/star.svg?v=3" alt="★" class="ygo-star-icon" draggable="false" />`)
        .join('');
    }
  }

  const panelHtml = isMon
    ? `
      <div class="ygo-anime-meta">
        <img class="ygo-type-icon" src="${raceMeta.icon}" alt="${raceMeta.pt}" title="${raceMeta.pt}" draggable="false" />
        <div class="ygo-star-row ${starCount >= 7 ? 'many-stars' : ''}">${starsHtml}</div>
        <img class="ygo-attr-svg" src="${attrMeta.icon}" alt="${attrMeta.pt}" title="${attrMeta.pt}" draggable="false" />
      </div>
      <div class="ygo-stat-boxes tabular">
        <div class="ygo-stat-box ${atkModCls}">${atkVal}</div>
        <div class="ygo-stat-box ${defModCls}">${defVal}</div>
      </div>
    `
    : `<div class="ygo-st-badge">${cardType.includes('Trap') ? 'ARMADILHA' : 'MAGIA'}</div>`;

  return `
    <div class="ygo-anime-card ${kindClass} ${modeClass} ${defClass} ${varClass} ${extraClass}" ${extraAttrs} style="${extraStyle}">
      ${finishOuterLayers}
      <div class="ygo-anime-inner">
        <div class="ygo-anime-art">
          <img src="${getCardArtUrl(card.id)}" alt="${escapeHtml(card.name)}" class="${artImgClass}" loading="lazy" draggable="false" />
          ${dpBadge !== null ? `<span class="tabular" style="position:absolute; top:2px; left:2px; z-index:16; background:rgba(14,23,42,0.92); border:1px solid #38bdf8; color:#7dd3fc; font-size:7.5px; font-weight:900; padding:0 3px; line-height:12px;">${dpBadge}</span>` : ''}
          ${varBadgeHtml}
          ${countBadge !== null ? `<span class="tabular" style="position:absolute; top:2px; right:2px; z-index:16; background:rgba(10,12,20,0.9); border:1px solid rgba(253,224,71,0.65); color:#fde047; font-size:7.5px; font-weight:900; padding:0 3px; line-height:12px;">${countBadge}</span>` : ''}
          ${isLimited ? `<span title="Carta Limitada (máx. 1 por deck)" style="position:absolute; bottom:2px; left:2px; z-index:16; background:rgba(120,53,15,0.95); border:1px solid #fde047; color:#fef08a; font-size:7.5px; font-weight:900; padding:0 3px; line-height:11px; border-radius:2px;">①</span>` : ''}
          ${hasFx ? `<span title="Monstro com Efeito Especial no Duelo" style="position:absolute; bottom:2px; right:2px; z-index:16; background:rgba(88,28,135,0.94); border:1px solid #e879f9; color:#f5d0fe; font-size:7px; font-weight:900; padding:0 3px; line-height:11px; border-radius:2px;">⚡FX</span>` : ''}
        </div>
        <div class="ygo-anime-panel">
          ${panelHtml}
        </div>
        ${finishInnerLayers}
      </div>
    </div>
  `;
}
