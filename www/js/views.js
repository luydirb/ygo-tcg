'use strict';

function updateHUD() {
  updateEnergyDisplays();
  document.getElementById('hud-coins').textContent = state.coins.toLocaleString('pt-BR');
  document.getElementById('hud-user-tag').textContent = state.username || 'Visitante';
  const hudAvatar = document.getElementById('hud-profile-avatar');
  if (hudAvatar) {
    if (state.loggedIn && state.avatar) {
      hudAvatar.src = state.avatar;
      hudAvatar.style.objectFit = 'cover';
      hudAvatar.style.objectPosition = 'top center';
      hudAvatar.style.border = '1.5px solid #d8bc74';
      hudAvatar.style.background = '#090f20';
    } else {
      hudAvatar.src = 'assets/bosses/boss_4.png';
      hudAvatar.style.objectFit = 'cover';
      hudAvatar.style.objectPosition = 'top center';
      hudAvatar.style.border = '1px solid #b59848';
      hudAvatar.style.background = '#1a2438';
    }
  }

  const curSetCode = (typeof activeTempleSet !== 'undefined' && activeTempleSet) || (SETS_META[0] ? SETS_META[0].code : 'FM1');
  const freeLeft = typeof getFreePacksForSet === 'function' ? getFreePacksForSet(curSetCode) : Math.max(0, Number(state.freePacksLeft) || 0);
  const freeLabelEl = document.getElementById('temple-free-packs-label');
  if (freeLabelEl) {
    freeLabelEl.textContent = `${freeLeft}/3 (${curSetCode})`;
    freeLabelEl.style.color = freeLeft > 0 ? '#4ade80' : 'var(--text-muted)';
  }

  // Dynamic Pack Open Buttons (use Free Boosters first, charge Gold only for remaining)
  const packBtns = [
    { id: 'btn-buy-pack',    subId: 'btn-buy-pack-sub',    qty: 1 },
    { id: 'btn-buy-pack-5',  subId: 'btn-buy-pack-5-sub',  qty: 5 },
    { id: 'btn-buy-pack-10', subId: 'btn-buy-pack-10-sub', qty: 10 }
  ];
  packBtns.forEach(({ id, subId, qty }) => {
    const btn = document.getElementById(id);
    const sub = document.getElementById(subId);
    if (!btn || !sub) return;
    const freeUsed = Math.min(qty, freeLeft);
    const paidQty = qty - freeUsed;
    const unitCost = 250;
    const goldCost = paidQty * unitCost;
    const isAllFree = paidQty === 0;

    btn.disabled = state.coins < goldCost;
    btn.className = `${isAllFree ? 'fm-btn-gold' : 'fm-btn'} tabular`;
    if (isAllFree) {
      sub.textContent = 'GRÁTIS';
      sub.style.color = '#d0ebd3';
    } else if (freeUsed > 0) {
      sub.textContent = `${goldCost.toLocaleString('pt-BR')} G (-${freeUsed} grátis)`;
      sub.style.color = '#86efac';
    } else {
      sub.textContent = `${goldCost.toLocaleString('pt-BR')} G`;
      sub.style.color = '#fde047';
    }
  });


  const holoRateVal = state.rates.holo ?? 3.5;
  document.getElementById('debug-holo-val').textContent = `${holoRateVal}%`;
  document.getElementById('debug-foil-val').textContent = `${state.rates.foil}%`;
  document.getElementById('debug-gold-val').textContent = `${state.rates.gold}%`;
  document.getElementById('debug-lucky-val').textContent = `${state.rates.luckyPack ?? 0.2}%`;
  document.getElementById('debug-holo-slider').value = holoRateVal;
  document.getElementById('debug-foil-slider').value = state.rates.foil;
  document.getElementById('debug-gold-slider').value = state.rates.gold;
  document.getElementById('debug-lucky-slider').value = state.rates.luckyPack ?? 0.2;

  let dupCount = 0;
  Object.values(state.owned).forEach(cnt => { if (cnt > 1) dupCount += (cnt - 1); });
  document.getElementById('dup-total-badge').textContent = dupCount;

  updateTrophiesNotifications();
  renderPalaceHub();
}

let currentMainScreen = 'hub';
let previousMainScreen = 'hub';
let activePalaceRoom = null;
let selectedCityBuilding = 'arena';
let openCityDrawerKey = null;

const PALACE_ROOM_SUBTABS = {
  arena: [
    { key: 'arena:campaign',   label: 'CAMPANHA' },
    { key: 'arena:deck',       label: 'MEUS DECKS' },
    { key: 'arena:ranked',     label: 'RANQUEADA' },
    { key: 'arena:challenges', label: 'DESAFIOS' },
    { key: 'arena:pvp',        label: 'PVP' }
  ],
  bazar: [
    { key: 'bazar:shop',   label: 'LOJA & TROCA' },
    { key: 'bazar:fusion', label: 'FUSÃO' },
    { key: 'bazar:quiz',   label: 'QUIZ' }
  ],
  palace: [
    { key: 'palace:collection', label: 'COLEÇÃO' },
    { key: 'palace:profile',    label: 'PERFIL' }
  ]
};

const CITY_BUILDINGS_META = {
  arena: {
    title: 'ARENA DE DUELOS',
    idleSub: 'Campanha • Meus Decks • Ranqueada • PvP',
    direct: false
  },
  shrine: {
    title: 'MONUMENTO',
    idleSub: 'Boosters Vol. 1 & 2 • 3 pacotes grátis por dia',
    direct: true
  },
  bazar: {
    title: 'LOJA DE CARTAS',
    idleSub: 'Loja & Duplicatas • Fusão • Troca • Quiz',
    direct: false
  },
  trophies: {
    title: 'CÂMARA DOS TROFÉUS',
    idleSub: 'Conquistas • Prestígio por Raça • Decks de Personagem',
    direct: true
  },
  palace: {
    title: 'PALÁCIO DO FARAÓ',
    idleSub: 'Coleção (240 cartas) • Perfil & Conta',
    direct: false
  }
};

function getCityBuildingActions(key) {
  if (key === 'arena') {
    const bossNum = Math.min(CAMPAIGN_BOSSES.length, (Number(state.campaignUnlocked) || 0) + 1);
    const nextBoss = CAMPAIGN_BOSSES[Math.min(CAMPAIGN_BOSSES.length - 1, Number(state.campaignUnlocked) || 0)];
    const deckCards = state.useCustomDeck && state.customDeck.length ? state.customDeck : [];
    const dp = typeof getDeckPower === 'function' && deckCards.length ? getDeckPower(deckCards) : 0;
    const deckMeta = state.useCustomDeck && deckCards.length
      ? `Slot ${(state.activeDeckSlot || 0) + 1} • ${dp.toLocaleString('pt-BR')} DP`
      : 'Auto-Deck • 3 Slots';
    return {
      title: 'ARENA DE DUELOS',
      sub: `Deck Ativo: ${deckMeta}`,
      items: [
        { action: 'arena:campaign',   name: 'CAMPANHA',   sub: `Chefe ${bossNum}/${CAMPAIGN_BOSSES.length} • ${nextBoss ? nextBoss.name : 'Final'}`, active: true },
        { action: 'arena:deck',       name: 'MEUS DECKS', sub: deckMeta },
        { action: 'arena:ranked',     name: 'RANQUEADA',  sub: 'Ligas • MMR • Ranking' },
        { action: 'arena:challenges', name: 'DESAFIOS',   sub: 'Regras especiais' },
        { action: 'arena:pvp',        name: 'PVP ONLINE', sub: 'Criar ou entrar em sala por código', span2: true }
      ]
    };
  }
  if (key === 'bazar') {
    let dupCount = 0;
    Object.values(state.owned || {}).forEach(cnt => { if (cnt > 1) dupCount += (cnt - 1); });
    return {
      title: 'LOJA DE CARTAS',
      sub: 'Comércio, duplicatas e sabedoria do mercado',
      items: [
        { action: 'bazar:shop',   name: 'LOJA DE AVULSAS', sub: `Comprar • Vender (${dupCount} rep.)`, active: true },
        { action: 'bazar:fusion', name: 'FUSÃO',           sub: 'Sacrificar cartas repetidas' },
        { action: 'bazar:trade',  name: 'TROCA',           sub: 'Código entre amigos' },
        { action: 'bazar:quiz',   name: 'QUIZ DO FARAÓ',   sub: 'Trivia diária por Ouro' }
      ]
    };
  }
  if (key === 'palace') {
    const ownedUnique = Object.keys(state.owned || {}).filter(k => (state.owned[k] || 0) > 0).length;
    const totalCards = (typeof cardPool !== 'undefined' && cardPool.length) ? cardPool.length : 240;
    return {
      title: 'PALÁCIO DO FARAÓ',
      sub: `Álbum: ${ownedUnique}/${totalCards} cartas obtidas`,
      items: [
        { action: 'palace:collection', name: 'COLEÇÃO', sub: `${ownedUnique}/${totalCards} cartas no álbum`, active: true },
        { action: 'palace:profile',    name: 'PERFIL',  sub: state.loggedIn ? (state.username || 'Conta Conectada') : 'Login & Nuvem' }
      ]
    };
  }
  return null;
}

// ==================== ERA MODERNA — HUB, 3 INTERIORES, DIÁLOGO FM & MISSÕES ====================
let activeModernInterior = null; // null | 'shop' | 'club' | 'museum'
let modernVisualsInitialized = false;
let pendingPreDuelBoss = null;
let preDuelTypeTimer = null;

const MODERN_INTERIOR_META = {
  shop:   { zx: '26%', zy: '55%', backLabel: 'LOJA' },
  club:   { zx: '78%', zy: '56%', backLabel: 'CAFÉ' },
  museum: { zx: '28%', zy: '27%', backLabel: 'MUSEU' }
};

const MILLENNIUM_RELICS = [
  { id: 'puzzle',   name: 'Enigma do Milênio',  icon: '▲', bossId: 0,  bossName: 'Simon Muran' },
  { id: 'eye',      name: 'Olho do Milênio',    icon: '◉', bossId: 3,  bossName: 'Mai Valentine' },
  { id: 'key',      name: 'Chave do Milênio',   icon: '⚷', bossId: 5,  bossName: 'Shadi' },
  { id: 'ring',     name: 'Anel do Milênio',    icon: '◎', bossId: 6,  bossName: 'Bakura' },
  { id: 'necklace', name: 'Colar do Milênio',   icon: '◈', bossId: 7,  bossName: 'Isis' },
  { id: 'rod',      name: 'Cetro do Milênio',   icon: '☥', bossId: 8,  bossName: 'Priest Seto' },
  { id: 'scale',    name: 'Balança do Milênio', icon: '⚖', bossId: 14, bossName: 'Heishin' }
];

const BOSS_PREDUEL_QUOTES = {
  0:  'Mostre-me se você realmente merece carregar um baralho neste torneio. Vamos começar com um duelo de verdade!',
  1:  'Heh! Você acha mesmo que suas cartas aguentam a fúria dos meus Dinossauros? Vou esmagar seu campo!',
  2:  'Kukuku... Meus insetos já armaram a teia ao seu redor. Quando perceber, não terá mais escapatória!',
  3:  'Espero que não seja mais um duelista metido. Minhas Harpias não perdoam nenhum deslize!',
  4:  'Escuta aqui, garoto: nesse estádio só vence quem joga pesado. Prepara-se pras minhas Máquinas!',
  5:  'O destino das Relíquias do Milênio observa este duelo. Prove a força da sua mente e do seu coração.',
  6:  'Hehehe... O Anel do Milênio escolheu você como meu próximo alvo. Vamos ver quanto tempo sobrevive!',
  7:  'As águas já me revelaram o desfecho desta partida... Mas um verdadeiro duelista pode desafiar o destino.',
  8:  'Somente o mais forte tem o direito de empunhar o Dragão Branco. Mostre-me todo o seu poder!',
  9:  'A floresta sagrada responde ao meu chamado. Nenhum intruso jamais saiu vitorioso daqui!',
  10: 'As ondas do oceano engolem os imprudentes. Sinta a pressão das profundezas!',
  11: 'Os ventos da montanha vão varrer seus monstros do campo antes que consiga reagir!',
  12: 'Sob o sol implacável do deserto, apenas os verdadeiros mestres permanecem de pé!',
  13: 'As trevas consomem os fracos. Seu baralho não passará de cinzas diante da minha magia!',
  14: 'Insolente! Ousa desafiar o Supremo Sacerdote? Vou tomar suas Relíquias à força agora mesmo!',
  15: 'Finalmente chegou diante de mim... Que comece o duelo definitivo que decidirá o destino das Relíquias!'
};

const DAILY_MISSIONS_DEF = [
  { id: 'd_win1',  title: 'Vencer 1 duelo hoje',     metric: 'duelsWon',    target: 1, reward: 150 },
  { id: 'd_pack1', title: 'Abrir 1 booster hoje',    metric: 'packsOpened', target: 1, reward: 120 },
  { id: 'd_win3',  title: 'Vencer 3 duelos hoje',    metric: 'duelsWon',    target: 3, reward: 300 },
  { id: 'd_quiz2', title: 'Acertar 2 perguntas no Quiz', metric: 'quizCorrect', target: 2, reward: 180 }
];

const WEEKLY_MISSIONS_DEF = [
  { id: 'w_win10',  title: 'Vencer 10 duelos na semana',   metric: 'duelsWon',    target: 10, reward: 800 },
  { id: 'w_pack5',  title: 'Abrir 5 boosters na semana',   metric: 'packsOpened', target: 5,  reward: 600 },
  { id: 'w_cards20',title: 'Puxar 20 cartas na semana',    metric: 'cardsPulled', target: 20, reward: 700 }
];

function applyModernGouacheTo(srcUrl, targetId, darkZones) {
  const target = document.getElementById(targetId);
  if (!target) return;
  const img = new Image();
  img.crossOrigin = 'anonymous';
  img.onload = () => {
    try {
      const W = img.width, H = img.height;
      const c = document.createElement('canvas');
      c.width = W; c.height = H;
      const ctx = c.getContext('2d');
      ctx.drawImage(img, 0, 0);
      const id = ctx.getImageData(0, 0, W, H);
      const d = id.data;
      for (let i = 0; i < d.length; i += 4) {
        let r = d[i] / 255, g = d[i+1] / 255, b = d[i+2] / 255;
        const lum = 0.299 * r + 0.587 * g + 0.114 * b;
        const warmth = Math.max(0, r - b);
        const sm = Math.max(0, 1 - lum * 1.25) * (1 - Math.min(1, warmth * 1.8));
        r -= sm * 0.04; g -= sm * 0.01; b += sm * 0.055;
        const mm = Math.max(0, 1 - Math.abs(lum - 0.55) * 2.4) * (1 - Math.min(1, warmth * 2.0));
        r -= mm * 0.035; b += mm * 0.0315;
        r = (r - 0.5) * 1.12 + 0.51;
        g = (g - 0.5) * 1.12 + 0.51;
        b = (b - 0.5) * 1.12 + 0.51;
        const l2 = 0.299 * r + 0.587 * g + 0.114 * b;
        r = l2 + (r - l2) * 1.18; g = l2 + (g - l2) * 1.18; b = l2 + (b - l2) * 1.18;
        d[i] = Math.max(0, Math.min(255, Math.round(r * 255)));
        d[i+1] = Math.max(0, Math.min(255, Math.round(g * 255)));
        d[i+2] = Math.max(0, Math.min(255, Math.round(b * 255)));
      }
      if (darkZones && darkZones.length) {
        for (let y = 0; y < H; y++) {
          for (let x = 0; x < W; x++) {
            let hit = false;
            for (const z of darkZones) if (x >= z[0] && x <= z[2] && y >= z[1] && y <= z[3]) { hit = true; break; }
            if (!hit) continue;
            const i = (y * W + x) * 4;
            const r = d[i], g = d[i+1], b = d[i+2];
            if (r > 165 && g > 125 && (r - b) > 45 && (g - b) > 20) {
              d[i] = Math.round(r * 0.26); d[i+1] = Math.round(g * 0.34); d[i+2] = Math.min(255, Math.round(b * 0.58 + 26));
            }
          }
        }
      }
      const copy = new Uint8ClampedArray(d);
      let seed = 1337;
      for (let y = 1; y < H - 1; y++) {
        for (let x = 1; x < W - 1; x++) {
          const idx = (y * W + x) * 4;
          seed = (seed * 16807) % 2147483647;
          const grain = ((seed / 2147483647) - 0.5) * 14;
          for (let ch = 0; ch < 3; ch++) {
            const avg = (copy[idx-4+ch] + copy[idx+4+ch] + copy[idx-W*4+ch] + copy[idx+W*4+ch]) * 0.25;
            const v = copy[idx+ch] + (copy[idx+ch] - avg) * 0.68 + grain;
            d[idx+ch] = Math.max(0, Math.min(255, Math.round(v)));
          }
        }
      }
      ctx.putImageData(id, 0, 0);
      target.setAttribute('href', c.toDataURL('image/jpeg', 0.92));
    } catch (e) {}
  };
  img.src = srcUrl;
}

function initModernHubVisuals() {
  if (modernVisualsInitialized) return;
  modernVisualsInitialized = true;

  applyModernGouacheTo('assets/bg/era-moderna-v4-hd.jpg', 'modern-bg-img', [
    [535, 195, 650, 260], [660, 255, 748, 330], [580, 385, 665, 465],
    [472, 415, 535, 495], [0, 515, 128, 608], [632, 512, 756, 618], [0, 780, 72, 878]
  ]);
  applyModernGouacheTo('assets/bg/modern-shop-hd.jpg',   'mshop-bg');
  applyModernGouacheTo('assets/bg/modern-cafe-hd.jpg',   'mcafe-bg');
  applyModernGouacheTo('assets/bg/modern-museum-hd.jpg', 'mmuseum-bg');

  const NS = 'http://www.w3.org/2000/svg';
  const mk = (tag, a, p) => {
    if (!p) return null;
    const n = document.createElementNS(NS, tag);
    for (const k in a) n.setAttribute(k, a[k]);
    p.appendChild(n);
    return n;
  };
  const bayLayer = document.getElementById('modern-bay-layer');
  const starsLayer = document.getElementById('modern-stars-layer');
  const fountainLayer = document.getElementById('modern-fountain-layer');
  if (!bayLayer || !starsLayer || !fountainLayer) return;

  const stars = Array.from({ length: 24 }, (_, i) => ({
    n: mk('circle', { cx: (i * 89 + 20) % 720 + 16, cy: (i * 29 + 10) % 104 + 8, r: 1.0 + (i % 3) * 0.45, fill: '#fff8e0' }, starsLayer),
    p: i * 1.1, s: 0.45 + (i % 4) * 0.15
  }));
  const bayRipples = Array.from({ length: 18 }, (_, i) => {
    const m = i < 6;
    const bx = m ? (368 + (i * 19) % 92) : ((i * 86) % 600);
    return {
      n: mk('rect', { x: bx, y: 198 + (i % 8) * 11, width: m ? (18 + (i % 4) * 10) : (22 + (i % 4) * 12), height: 1.6, rx: 1, fill: m ? '#e2f2ff' : '#9ed2ff' }, bayLayer),
      bx, x: bx, s: m ? 0.03 : (0.06 + (i % 3) * 0.03), p: i * 1.0, m
    };
  });
  const fDrops = Array.from({ length: 7 }, (_, i) => ({
    n: mk('circle', { cx: 455 + (i - 3) * 4, cy: 542, r: 1.5, fill: '#d6f0ff', opacity: 0.5 }, fountainLayer),
    ang: (i / 7) * Math.PI * 2, p: i * 0.9
  }));

  let t = 0;
  function modernLoop() {
    if (currentMainScreen === 'hub' && !activeModernInterior) {
      t += 0.007;
      for (const s of stars) s.n.setAttribute('opacity', (0.28 + 0.56 * Math.abs(Math.sin(t * s.s + s.p))).toFixed(2));
      for (const r of bayRipples) {
        if (r.m) {
          r.n.setAttribute('x', (r.bx + Math.sin(t * 0.7 + r.p) * 5).toFixed(1));
          r.n.setAttribute('opacity', (0.14 + 0.22 * Math.abs(Math.sin(t * 0.8 + r.p))).toFixed(2));
        } else {
          r.x = (r.x + r.s) % 620;
          r.n.setAttribute('x', (r.x - 20).toFixed(1));
          r.n.setAttribute('opacity', (0.07 + 0.13 * Math.abs(Math.sin(t * 0.7 + r.p))).toFixed(2));
        }
      }
      for (const f of fDrops) {
        const rad = 4 + 10 * Math.abs(Math.sin(t * 1.2 + f.p));
        f.n.setAttribute('cx', (455 + Math.cos(f.ang + t * 0.4) * rad).toFixed(1));
        f.n.setAttribute('cy', (542 + Math.sin(f.ang + t * 0.4) * rad * 0.65).toFixed(1));
        f.n.setAttribute('opacity', (0.18 + 0.42 * Math.abs(Math.sin(t * 1.4 + f.p))).toFixed(2));
      }
    }
    requestAnimationFrame(modernLoop);
  }
  requestAnimationFrame(modernLoop);
}

function openModernBuilding(key) {
  if (key === 'stadium') {
    activeModernInterior = null;
    openPalaceRoom('arena', 'arena:campaign');
    return;
  }
  const meta = MODERN_INTERIOR_META[key];
  if (!meta) return;
  const outer = document.getElementById('modern-outer');
  if (outer) {
    outer.style.transformOrigin = `${meta.zx} ${meta.zy}`;
    outer.style.transform = 'scale(2.35)';
    outer.classList.add('zoomed-away');
  }
  ['shop', 'club', 'museum'].forEach(k => {
    const sc = document.getElementById('mscene-' + k);
    if (sc) sc.classList.toggle('open', k === key);
  });
  activeModernInterior = key;
  const backBtn = document.getElementById('btn-modern-interior-back');
  if (backBtn) backBtn.classList.add('show');
}

function closeModernInterior() {
  ['shop', 'club', 'museum'].forEach(k => {
    const sc = document.getElementById('mscene-' + k);
    if (sc) sc.classList.remove('open');
  });
  const outer = document.getElementById('modern-outer');
  if (outer) {
    outer.classList.remove('zoomed-away');
    outer.style.transform = 'scale(1)';
  }
  activeModernInterior = null;
  const backBtn = document.getElementById('btn-modern-interior-back');
  if (backBtn) backBtn.classList.remove('show');
}

function ensureMissionsFresh() {
  if (!state.missions) {
    state.missions = {
      dailyDate: getTodayStr(),
      daily: { duelsWon: 0, packsOpened: 0, quizCorrect: 0 },
      dailyClaimed: {},
      weeklyKey: getWeekKey(),
      weekly: { duelsWon: 0, packsOpened: 0, cardsPulled: 0 },
      weeklyClaimed: {}
    };
  }
  const today = getTodayStr();
  if (state.missions.dailyDate !== today) {
    state.missions.dailyDate = today;
    state.missions.daily = { duelsWon: 0, packsOpened: 0, quizCorrect: 0 };
    state.missions.dailyClaimed = {};
  }
  const wk = getWeekKey();
  if (state.missions.weeklyKey !== wk) {
    state.missions.weeklyKey = wk;
    state.missions.weekly = { duelsWon: 0, packsOpened: 0, cardsPulled: 0 };
    state.missions.weeklyClaimed = {};
  }
}

function recordMissionProgress(metric, amount = 1) {
  ensureMissionsFresh();
  if (metric in state.missions.daily) state.missions.daily[metric] = (state.missions.daily[metric] || 0) + amount;
  if (metric in state.missions.weekly) state.missions.weekly[metric] = (state.missions.weekly[metric] || 0) + amount;
  saveState();
  updateMissionsBadgeDot();
}

function getOwnedRelicsList() {
  return MILLENNIUM_RELICS.map(r => {
    const unlocked = Boolean(state.campaignFirstClear && state.campaignFirstClear[r.bossId])
      || (Number(state.campaignUnlocked) || 0) > r.bossId
      || Boolean(state.campaignClearedFinal);
    return { ...r, owned: unlocked };
  });
}

function countClaimableMissions() {
  ensureMissionsFresh();
  let count = 0;
  DAILY_MISSIONS_DEF.forEach(m => {
    if ((state.missions.daily[m.metric] || 0) >= m.target && !state.missions.dailyClaimed[m.id]) count++;
  });
  WEEKLY_MISSIONS_DEF.forEach(m => {
    if ((state.missions.weekly[m.metric] || 0) >= m.target && !state.missions.weeklyClaimed[m.id]) count++;
  });
  return count;
}

function updateMissionsBadgeDot() {
  const dot = document.getElementById('missions-tab-dot');
  if (dot) dot.classList.toggle('show', countClaimableMissions() > 0);
}

function renderMissionsDrawer() {
  ensureMissionsFresh();
  const relics = getOwnedRelicsList();
  const ownedCnt = relics.filter(r => r.owned).length;
  const rCntEl = document.getElementById('missions-relics-count');
  if (rCntEl) rCntEl.textContent = `${ownedCnt}/7`;
  const rGrid = document.getElementById('missions-relics-grid');
  if (rGrid) {
    rGrid.innerHTML = relics.map(r => `
      <div class="relic-chip ${r.owned ? 'owned' : ''}" title="${r.owned ? 'Conquistada!' : 'Vença ' + r.bossName + ' no Torneio'}">
        <span class="relic-orb">${r.icon}</span>
        <span style="min-width:0; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">${r.name.replace(' do Milênio', '')}</span>
      </div>
    `).join('');
  }

  const renderList = (defs, progressObj, claimedObj, period) => defs.map(m => {
    const cur = Math.min(m.target, progressObj[m.metric] || 0);
    const pct = Math.round((cur / m.target) * 100);
    const claimed = Boolean(claimedObj[m.id]);
    const ready = cur >= m.target && !claimed;
    return `
      <div class="mission-item ${ready ? 'ready' : ''} ${claimed ? 'claimed' : ''}">
        <div class="mission-row-top">
          <span>${m.title}</span>
          <span style="color:#f0cf65; font-size:11px;">+${m.reward}G</span>
        </div>
        <div class="mission-prog-bar"><div class="mission-prog-fill" style="width:${pct}%;"></div></div>
        <div style="display:flex; justify-content:space-between; align-items:center;">
          <span style="font-size:10.5px; color:#b8b3a2;">${cur}/${m.target}</span>
          ${ready
            ? `<button type="button" class="fmr-btn active" data-claim-mission="${period}:${m.id}" style="padding:3px 10px;"><span class="fmr-txt" style="font-size:10.5px;">RESGATAR</span></button>`
            : `<span style="font-size:10px; color:${claimed ? '#84f590' : '#8c8778'}; font-weight:700;">${claimed ? 'CONCLUÍDA' : 'EM ANDAMENTO'}</span>`
          }
        </div>
      </div>
    `;
  }).join('');

  const dEl = document.getElementById('missions-daily-list');
  const wEl = document.getElementById('missions-weekly-list');
  if (dEl) dEl.innerHTML = renderList(DAILY_MISSIONS_DEF, state.missions.daily, state.missions.dailyClaimed, 'daily');
  if (wEl) wEl.innerHTML = renderList(WEEKLY_MISSIONS_DEF, state.missions.weekly, state.missions.weeklyClaimed, 'weekly');
  updateMissionsBadgeDot();
}

function claimMissionReward(period, id) {
  ensureMissionsFresh();
  const defs = period === 'daily' ? DAILY_MISSIONS_DEF : WEEKLY_MISSIONS_DEF;
  const prog = period === 'daily' ? state.missions.daily : state.missions.weekly;
  const claimed = period === 'daily' ? state.missions.dailyClaimed : state.missions.weeklyClaimed;
  const m = defs.find(x => x.id === id);
  if (!m || claimed[id] || (prog[m.metric] || 0) < m.target) return;
  claimed[id] = true;
  state.coins = (state.coins || 0) + m.reward;
  state.stats.goldEarned = (state.stats.goldEarned || 0) + m.reward;
  saveState();
  updateHUD();
  renderMissionsDrawer();
  showToast(`+${m.reward} Ouro resgatado da missão!`, 'success');
}

function openMissionsDrawer() {
  renderMissionsDrawer();
  const bd = document.getElementById('missions-drawer-backdrop');
  if (bd) bd.classList.add('open');
}
function closeMissionsDrawer() {
  const bd = document.getElementById('missions-drawer-backdrop');
  if (bd) bd.classList.remove('open');
}

function openPreDuelDialogue(boss) {
  if (!boss) return;
  pendingPreDuelBoss = boss;
  const modal = document.getElementById('modal-preduel');
  if (!modal) { startDuel('campaign', boss); return; }

  const relic = MILLENNIUM_RELICS.find(r => r.bossId === boss.id);
  const stageChip = document.getElementById('preduel-stage-chip');
  const dpChip = document.getElementById('preduel-dp-chip');
  const img = document.getElementById('preduel-portrait');
  const nameEl = document.getElementById('preduel-name');
  const titleEl = document.getElementById('preduel-title');
  const quoteEl = document.getElementById('preduel-quote');

  if (stageChip) stageChip.textContent = relic ? `RELÍQUIA: ${relic.name.toUpperCase()}` : `TORNEIO • RODADA ${boss.id + 1}`;
  if (dpChip) dpChip.textContent = `DP ~${(boss.maxDeckPower || 3600).toLocaleString('pt-BR')}`;
  if (img) img.src = boss.portrait || 'assets/bosses/boss_0.png';
  if (nameEl) nameEl.textContent = boss.name.toUpperCase();
  if (titleEl) titleEl.textContent = boss.title || 'Duelista do Torneio';

  const fullText = `"${BOSS_PREDUEL_QUOTES[boss.id] || 'Prepare o seu baralho — este duelo não será fácil!'}"`;
  if (preDuelTypeTimer) clearInterval(preDuelTypeTimer);
  if (quoteEl) {
    quoteEl.textContent = '';
    let idx = 0;
    preDuelTypeTimer = setInterval(() => {
      idx++;
      quoteEl.textContent = fullText.slice(0, idx);
      if (idx >= fullText.length) {
        clearInterval(preDuelTypeTimer);
        preDuelTypeTimer = null;
      }
    }, 18);
  }
  modal.classList.add('open');
}

function closePreDuelDialogue() {
  if (preDuelTypeTimer) { clearInterval(preDuelTypeTimer); preDuelTypeTimer = null; }
  pendingPreDuelBoss = null;
  const modal = document.getElementById('modal-preduel');
  if (modal) modal.classList.remove('open');
}

function selectCityBuilding(key, shouldOpen = false) {
  if (shouldOpen) openModernBuilding(key);
}
function openCityDrawer() {}
function closeCityDrawer() {}

function renderPalaceHub() {
  initModernHubVisuals();

  let totalFree = 0;
  if (typeof getFreePacksForSet === 'function' && typeof SETS_META !== 'undefined') {
    SETS_META.forEach(s => { totalFree += getFreePacksForSet(s.code); });
  } else {
    totalFree = Math.max(0, Number(state.freePacksLeft) || 0);
  }
  const shopBg = document.getElementById('hub-svg-badge-shop');
  const shopTxt = document.getElementById('hub-svg-badge-shop-txt');
  const mShopBg = document.getElementById('mshop-badge-free');
  const mShopTxt = document.getElementById('mshop-badge-free-txt');
  if (totalFree > 0) {
    const lbl = `${totalFree} GRÁTIS`;
    if (shopBg) shopBg.style.display = 'inline';
    if (shopTxt) shopTxt.textContent = lbl;
    if (mShopBg) mShopBg.style.display = 'inline';
    if (mShopTxt) mShopTxt.textContent = lbl;
  } else {
    if (shopBg) shopBg.style.display = 'none';
    if (mShopBg) mShopBg.style.display = 'none';
  }

  const ownedUnique = Object.keys(state.owned || {}).filter(k => (state.owned[k] || 0) > 0).length;
  const totalCards = (typeof cardPool !== 'undefined' && cardPool.length) ? cardPool.length : 240;
  const colTxt = document.getElementById('mmuseum-col-txt');
  if (colTxt) colTxt.textContent = `COLEÇÃO ${ownedUnique}/${totalCards}`;

  const achievements = typeof getAchievementsEvaluation === 'function' ? getAchievementsEvaluation() : [];
  const claimableGoals = achievements.filter(a => a.completed && !a.claimed).length;
  const sealableDecks = typeof CHARACTER_DECKS !== 'undefined' && typeof isCharacterDeckReady === 'function'
    ? CHARACTER_DECKS.filter(d => isCharacterDeckReady(d)).length
    : 0;
  const museumReady = claimableGoals + sealableDecks;
  const musBg = document.getElementById('hub-svg-badge-museum');
  const musTxt = document.getElementById('hub-svg-badge-museum-txt');
  const mTroBg = document.getElementById('mmuseum-badge-trophies');
  const mTroTxt = document.getElementById('mmuseum-badge-trophies-txt');
  if (museumReady > 0) {
    const lbl = `${museumReady} PRONTO${museumReady > 1 ? 'S' : ''}`;
    if (musBg) musBg.style.display = 'inline';
    if (musTxt) musTxt.textContent = lbl;
    if (mTroBg) mTroBg.style.display = 'inline';
    if (mTroTxt) mTroTxt.textContent = lbl;
  } else {
    if (musBg) musBg.style.display = 'none';
    if (mTroBg) mTroBg.style.display = 'none';
  }

  updateMissionsBadgeDot();
}

function renderRoomSubnav(roomKey, activeSubKey) {
  const bar = document.getElementById('room-subnav');
  if (!bar) return;
  const tabs = PALACE_ROOM_SUBTABS[roomKey];
  if (!tabs || !tabs.length) {
    bar.style.display = 'none';
    bar.innerHTML = '';
    return;
  }
  bar.style.display = 'grid';
  bar.innerHTML = tabs.map(t => `
    <button type="button" class="room-subtab ${t.key === activeSubKey ? 'active' : ''}" data-room-sub="${t.key}">
      ${t.label}
    </button>
  `).join('');
}

function openPalaceRoom(roomKey, subKey = null) {
  closeCityDrawer();
  activePalaceRoom = roomKey;

  if (roomKey === 'shrine') {
    renderRoomSubnav(null, null);
    switchMainScreen('temple');
    return;
  }
  if (roomKey === 'trophies') {
    renderRoomSubnav(null, null);
    switchMainScreen('trophies');
    return;
  }
  if (roomKey === 'arena') {
    const sub = subKey || 'arena:campaign';
    renderRoomSubnav('arena', sub);
    if (sub === 'arena:deck') {
      switchMainScreen('deck');
    } else {
      const tabMap = {
        'arena:campaign': 'campaign',
        'arena:ranked': 'ranked',
        'arena:challenges': 'challenges',
        'arena:pvp': 'pvp'
      };
      activeArenaTab = tabMap[sub] || 'campaign';
      switchMainScreen('arena');
    }
    return;
  }
  if (roomKey === 'bazar') {
    const sub = subKey || 'bazar:shop';
    const normSub = sub === 'bazar:trade' ? 'bazar:shop' : sub;
    renderRoomSubnav('bazar', normSub);
    if (sub === 'bazar:quiz') {
      activeArenaTab = 'quiz';
      switchMainScreen('arena');
    } else if (sub === 'bazar:fusion') {
      activeShopSubtab = 'fusion';
      switchMainScreen('shop');
    } else if (sub === 'bazar:trade') {
      activeShopSubtab = 'trade';
      switchMainScreen('shop');
    } else {
      activeShopSubtab = 'buy';
      switchMainScreen('shop');
    }
    return;
  }
  if (roomKey === 'palace' || roomKey === 'throne') {
    const sub = subKey || 'palace:collection';
    if (sub === 'palace:profile' || sub === 'throne:profile') {
      if (typeof renderAuthModal === 'function') renderAuthModal();
      const authModal = document.getElementById('modal-auth');
      if (authModal) authModal.classList.add('open');
      return;
    }
    renderRoomSubnav('palace', 'palace:collection');
    switchMainScreen('collection');
    return;
  }

  activePalaceRoom = null;
  renderRoomSubnav(null, null);
  switchMainScreen('hub');
}

function switchMainScreen(screenKey) {
  let targetScreen = screenKey || 'hub';
  if (targetScreen === 'hub') {
    activePalaceRoom = null;
    closeCityDrawer();
    renderRoomSubnav(null, null);
  }
  previousMainScreen = currentMainScreen;
  currentMainScreen = targetScreen;

  document.body.classList.toggle('on-city-hub', targetScreen === 'hub');

  const backBtn = document.getElementById('btn-palace-back');
  const backLbl = document.getElementById('palace-back-label');
  const profPill = document.getElementById('hud-profile-trigger');
  if (backBtn) backBtn.style.display = targetScreen === 'hub' ? 'none' : 'inline-flex';
  if (backLbl) {
    const meta = activeModernInterior && MODERN_INTERIOR_META[activeModernInterior];
    backLbl.textContent = meta ? meta.backLabel : 'CIDADE';
  }
  if (profPill) profPill.style.display = targetScreen === 'hub' ? 'flex' : 'none';

  document.querySelectorAll('.nav-tab, .hud-icon-btn[data-nav]').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.nav === targetScreen);
  });
  document.querySelectorAll('.screen-view').forEach(sec => {
    sec.classList.toggle('active', sec.id === `view-${targetScreen}`);
  });

  if (targetScreen === 'hub') renderPalaceHub();
  if (targetScreen === 'temple') renderTemple();
  if (targetScreen === 'collection') renderCollection();
  if (targetScreen === 'shop') renderShop();
  if (targetScreen !== 'arena') {
    document.body.classList.remove('in-duel');
  }
  if (targetScreen === 'arena') {
    if (duel) {
      document.getElementById('arena-energy-bar').style.display = 'none';
      document.getElementById('arena-panel-campaign').style.display = 'none';
      document.getElementById('arena-panel-challenges').style.display = 'none';
      document.getElementById('arena-panel-ranked').style.display = 'none';
      document.getElementById('arena-panel-pvp').style.display = 'none';
      document.getElementById('arena-panel-quiz').style.display = 'none';
      document.getElementById('arena-duel-screen').style.display = 'flex';
      document.body.classList.add('in-duel');
      renderDuelBoard();
    } else {
      renderArenaHub();
    }
  }
  if (targetScreen === 'deck') renderDeckBuilder();
  if (targetScreen === 'trophies') renderTrophies();
}

function renderTemple() {
  const setMeta = SETS_META.find(s => s.code === activeTempleSet) || SETS_META[0];
  document.getElementById('temple-set-code').textContent = setMeta.code;
  document.getElementById('temple-set-name').textContent = setMeta.name;
  const templeView = document.getElementById('view-temple');
  if (templeView && setMeta.glow) {
    templeView.style.setProperty('--set-glow', setMeta.glow);
  }
  const dynArt = document.getElementById('temple-dynamic-art');
  if (dynArt && setMeta.coverId) {
    dynArt.style.backgroundImage = `url('${getCardArtUrl(setMeta.coverId)}')`;
  }
  const packUrl = setMeta.packImg || `assets/packs/${setMeta.code}.jpg`;
  const coverEl = document.getElementById('booster-cover-art');
  const boxEl = document.getElementById('booster-visual-box');
  if (coverEl.getAttribute('src') !== packUrl) {
    coverEl.src = packUrl;
    if (boxEl) {
      boxEl.classList.remove('pack-swap-in');
      void boxEl.offsetWidth;
      boxEl.classList.add('pack-swap-in');
    }
  }
  const footerEl = document.getElementById('booster-pack-footer');
  if (footerEl) footerEl.textContent = setMeta.code;

  document.getElementById('temple-set-tabs').innerHTML = SETS_META.map(s => {
    const active = s.code === activeTempleSet;
    return `
      <button type="button" data-temple-set="${s.code}" class="temple-set-dot ${active ? 'active' : ''}" title="${s.code} — ${escapeHtml(s.name)}" aria-label="${s.code}"></button>
    `;
  }).join('');
  updateHUD();
}

function renderCollection() {
  const accordion = document.getElementById('collection-accordion');
  if (!accordion) return;

  const packsBySet = (state.stats && state.stats.packsBySet) ? state.stats.packsBySet : {};

  accordion.innerHTML = SETS_META.map(setMeta => {
    const code = setMeta.code;
    const isOpen = Boolean(openCollectionSets[code]);
    const subFilter = collectionSubFilters[code] || 'all';
    const list = cardPool.filter(c => c.set === code);

    const specialEntries = [];
    list.filter(c => c.rarity === 'Ultra Rara').forEach(c => {
      specialEntries.push({ card: c, variant: 'holo', count: state.holos[c.id] || 0 });
    });
    list.filter(c => c.rarity === 'Secreta Rara').forEach(c => {
      specialEntries.push({ card: c, variant: 'foil', count: state.foils[c.id] || 0 });
    });
    getGoldCardsForSet(code).forEach(c => {
      specialEntries.push({ card: c, variant: 'gold', count: state.golds[c.id] || 0 });
    });

    const baseDiscovered = list.filter(c => (state.owned[c.id] || 0) > 0).length;
    const specDiscovered = specialEntries.filter(e => e.count > 0).length;
    const packsOpened = Math.max(0, Number(packsBySet[code]) || 0);
    const pct = list.length ? Math.round((baseDiscovered / list.length) * 100) : 0;
    const isComplete = list.length > 0 && baseDiscovered >= list.length;
    const packUrl = setMeta.packImg || `assets/packs/${code}.jpg`;

    let bodyHtml = '';
    if (isOpen) {
      const showBase = subFilter === 'all' || subFilter === 'normal';
      const showSpecial = subFilter === 'all' || subFilter === 'special';

      const baseHtml = showBase ? list.map(card => {
        const count = state.owned[card.id] || 0;
        if (count > 0) {
          return buildCardWidget(card, {
            variant: 'normal',
            small: true,
            countBadge: `x${count}`
          });
        }
        const rCfg = RARITY_CONFIG[card.rarity] || RARITY_CONFIG['Comum'];
        return `
          <div style="width:100%; display:flex; flex-direction:column; align-items:center;">
            <div style="width:100%; aspect-ratio:2.4/3.5; background:linear-gradient(180deg, #101526 0%, #090c17 100%); border:1.5px solid rgba(156,114,36,0.38); border-radius:4px; display:flex; flex-direction:column; align-items:center; justify-content:center; text-align:center; padding:6px 5px; gap:4px;">
              <span style="font-size:10px; font-weight:800; color:#e2e8f0; line-height:1.22; word-break:break-word;">${escapeHtml(card.name)}</span>
              <span style="font-size:8px; font-weight:800; color:${rCfg.tagColor}; opacity:0.9;">${card.rarity}</span>
            </div>
            <div class="card-meta-footer tabular">
              <span style="color:var(--text-muted);">${formatCardNum(card.num, card.set)}</span>
              <span style="color:rgba(184,166,132,0.55);">NÃO OBTIDA</span>
            </div>
          </div>
        `;
      }).join('') : '';

      const specialDivider = (showBase && showSpecial && specialEntries.length)
        ? `
          <div style="grid-column:1 / -1; margin-top:4px; padding:5px 8px; background:rgba(29,46,82,0.85); border:1px solid var(--gold-mid); display:flex; align-items:center; justify-content:space-between;">
            <span class="font-cinzel" style="font-size:10px; font-weight:900; color:var(--gold-bright);">★ VARIAÇÕES ESPECIAIS (${code})</span>
            <span class="tabular" style="font-size:9.5px; color:var(--text-muted);">H: Ultra • F: Secreta • G: Gold 24K</span>
          </div>
        `
        : '';

      const specialHtml = showSpecial ? specialEntries.map(e => {
        if (e.count > 0) {
          return buildCardWidget(e.card, {
            variant: e.variant,
            small: true,
            countBadge: `x${e.count}`
          });
        }
        const vColor = e.variant === 'gold' ? '#fde047' : e.variant === 'foil' ? '#7dd3fc' : '#f0abfc';
        const vLabel = e.variant === 'gold' ? 'GOLD 24K' : e.variant === 'foil' ? 'FOIL' : 'HOLO';
        return `
          <div style="width:100%; display:flex; flex-direction:column; align-items:center;">
            <div style="width:100%; aspect-ratio:2.4/3.5; background:linear-gradient(180deg, #121426 0%, #090a14 100%); border:1.5px dashed ${vColor}88; border-radius:4px; display:flex; flex-direction:column; align-items:center; justify-content:center; text-align:center; padding:6px 5px; gap:4px;">
              <span style="font-size:9.5px; font-weight:800; color:#f8fafc; line-height:1.22; word-break:break-word;">${escapeHtml(e.card.name)}</span>
              <span class="font-cinzel" style="font-size:8px; font-weight:900; color:${vColor};">★ ${vLabel}</span>
            </div>
            <div class="card-meta-footer tabular">
              <span style="color:var(--text-muted);">${formatCardCode(e.card.num, e.variant, e.card.set)}</span>
              <span style="color:${vColor};">${vLabel}</span>
            </div>
          </div>
        `;
      }).join('') : '';

      const filterBtns = [
        { key: 'all', label: 'TODAS' },
        { key: 'normal', label: 'NORMAIS' },
        { key: 'special', label: 'ESPECIAIS ★' }
      ].map(f => {
        const isAct = subFilter === f.key;
        return `<button type="button" data-col-subfilter="${code}:${f.key}" class="${isAct ? 'fm-btn-gold' : 'fm-btn'}" style="padding:4px 8px; font-size:9.5px;">${f.label}</button>`;
      }).join('');

      bodyHtml = `
        <div class="col-acc-body">
          <div style="display:flex; align-items:center; justify-content:space-between; gap:6px;">
            <div style="display:flex; align-items:center; gap:4px;">${filterBtns}</div>
            <span class="tabular" style="font-size:10px; font-weight:800; color:var(--text-muted);">${pct}%</span>
          </div>
          <div class="col-acc-grid">
            ${baseHtml}${specialDivider}${specialHtml}
          </div>
        </div>
      `;
    }

    return `
      <div class="col-acc-item ${isOpen ? 'is-open' : ''}">
        <button type="button" class="col-acc-header ${isComplete ? 'is-complete' : ''}" data-col-toggle="${code}">
          <div style="display:flex; align-items:flex-start; justify-content:space-between; gap:8px; width:100%;">
            <div style="display:flex; align-items:center; gap:8px; min-width:0; flex:1;">
              <img src="${packUrl}" alt="${code}" class="col-acc-thumb" draggable="false" />
              <div style="min-width:0; flex:1;">
                <div class="font-cinzel" style="font-size:11.5px; font-weight:900; color:var(--gold-bright); white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">
                  ${code} • ${escapeHtml(setMeta.name)}
                </div>
                <div class="tabular" style="display:flex; flex-wrap:wrap; align-items:center; gap:4px; margin-top:5px;">
                  <span class="col-acc-pill" title="Pacotes abertos desta coleção">📦 ${packsOpened} abertos</span>
                  <span class="col-acc-pill" style="color:${isComplete ? '#4ade80' : '#f8fafc'};" title="Cartas normais coletadas">${baseDiscovered}/${list.length}</span>
                  <span class="col-acc-pill" style="color:#f0abfc;" title="Variações Especiais (Holo, Foil, Gold 24K)">★ ${specDiscovered}/${specialEntries.length}</span>
                </div>
              </div>
            </div>
            <span class="col-acc-chevron">▼</span>
          </div>
          <div class="col-acc-progress">
            <div class="col-acc-progress-fill ${isComplete ? 'is-complete' : ''}" style="width:${pct}%;"></div>
          </div>
        </button>
        ${bodyHtml}
      </div>
    `;
  }).join('');

  bindAllInteractiveCards();
}

const FUSION_NEXT_RARITY = {
  'Comum': 'Rara',
  'Rara': 'Super Rara',
  'Super Rara': 'Ultra Rara',
  'Ultra Rara': 'Secreta Rara'
};

let fusionSelection = {};
let lastFusionResult = null;

function getFusionSelectedTotal() {
  return Object.values(fusionSelection).reduce((sum, n) => sum + (n || 0), 0);
}

function renderFusionLab() {
  const sourceRarity = document.getElementById('fusion-rarity-select').value || 'Comum';
  const targetRarity = FUSION_NEXT_RARITY[sourceRarity] || 'Rara';

  // Sanitize selection against current owned counts & source rarity
  Object.keys(fusionSelection).forEach(idStr => {
    const cid = Number(idStr);
    const card = cardPool.find(c => c.id === cid);
    const ownedCnt = state.owned[cid] || 0;
    if (!card || card.rarity !== sourceRarity || ownedCnt <= 0) {
      delete fusionSelection[cid];
    } else if (fusionSelection[cid] > ownedCnt) {
      fusionSelection[cid] = ownedCnt;
    }
  });

  const selectedTotal = getFusionSelectedTotal();
  const dustBalance = Math.max(0, Number(state.fusionDust) || 0);
  const dustCost = (typeof FUSION_DUST_COST !== 'undefined' && FUSION_DUST_COST[sourceRarity]) || 50;
  const hasEnoughDust = dustBalance >= dustCost;

  const dustBalEl = document.getElementById('fusion-dust-balance');
  if (dustBalEl) dustBalEl.textContent = dustBalance.toLocaleString('pt-BR');

  document.getElementById('fusion-counter-label').textContent = `Selecionadas: ${selectedTotal} / 5`;
  const execBtn = document.getElementById('btn-fusion-execute');
  execBtn.disabled = selectedTotal !== 5 || !hasEnoughDust;
  if (!hasEnoughDust) {
    execBtn.textContent = `✨ FALTAM ${(dustCost - dustBalance).toLocaleString('pt-BR')} PÓ`;
  } else {
    execBtn.textContent = `⚗️ FUNDIR (-${dustCost.toLocaleString('pt-BR')} PÓ)`;
  }

  const bannerEl = document.getElementById('fusion-result-banner');
  if (lastFusionResult) {
    const resCard = lastFusionResult.card;
    const vLabel = lastFusionResult.variant === 'gold' ? '★ GOLD 24K' : lastFusionResult.variant === 'foil' ? '✦ FOIL' : lastFusionResult.variant === 'holo' ? '✧ HOLO' : resCard.rarity;
    bannerEl.style.display = 'flex';
    bannerEl.innerHTML = `
      <div style="display:flex; align-items:center; gap:8px; min-width:0;">
        <img src="${getCardArtUrl(resCard.id)}" alt="" style="width:40px; height:40px; object-fit:cover; border:1.5px solid var(--gold-bright); flex-shrink:0;" />
        <div style="min-width:0;">
          <div class="font-cinzel" style="font-size:10px; font-weight:900; color:#4ade80;">FUSÃO CONCLUÍDA!</div>
          <div style="font-size:12px; font-weight:800; color:#fff; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">${escapeHtml(resCard.name)}</div>
          <div style="font-size:10px; color:var(--gold-bright);">${formatCardCode(resCard.num, lastFusionResult.variant, resCard.set)} • ${vLabel}</div>
        </div>
      </div>
      <button type="button" class="fm-btn-gold" data-inspect-fusion="1" style="padding:5px 8px; font-size:9.5px; flex-shrink:0;">VER 3D</button>
    `;
  } else {
    bannerEl.style.display = 'none';
  }

  const seenFusionIds = new Set();
  const availableCards = cardPool.filter(c => {
    if (c.rarity !== sourceRarity || (state.owned[c.id] || 0) <= 0 || seenFusionIds.has(c.id)) return false;
    seenFusionIds.add(c.id);
    return true;
  });
  const gridEl = document.getElementById('fusion-cards-grid');

  if (!availableCards.length) {
    gridEl.innerHTML = `
      <div class="fm-window" style="grid-column:1 / -1; padding:18px; text-align:center; color:var(--text-muted); font-size:12px;">
        Você não possui cartas de raridade <strong>${escapeHtml(sourceRarity)}</strong> para fundir.
      </div>
    `;
    return;
  }

  gridEl.innerHTML = availableCards.map(card => {
    const ownedCnt = state.owned[card.id] || 0;
    const selCnt = fusionSelection[card.id] || 0;
    const canAdd = selCnt < ownedCnt && selectedTotal < 5;
    return `
      <div class="${selCnt > 0 ? 'fm-window-lapis' : 'fm-window'}" style="min-width:0; width:100%; overflow:hidden; padding:5px; display:flex; flex-direction:column; align-items:center; gap:4px; ${selCnt > 0 ? 'border-color:#fde047;' : ''}">
        <div style="position:relative; width:100%; aspect-ratio:1/1; overflow:hidden; border:1px solid var(--gold-mid); background:#070b14;">
          <img src="${getCardArtUrl(card.id)}" alt="${escapeHtml(card.name)}" loading="lazy" style="display:block; width:100%; height:100%; object-fit:cover;" />
          <span class="tabular" style="position:absolute; top:2px; right:2px; background:rgba(10,7,4,0.9); border:1px solid var(--gold-mid); color:var(--gold-bright); font-size:9px; font-weight:800; padding:0 4px;">x${ownedCnt}</span>
        </div>
        <div style="width:100%; min-width:0; font-size:9.5px; font-weight:700; color:#fff; text-align:center; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">
          ${escapeHtml(card.name)}
        </div>
        <div class="tabular" style="width:100%; min-width:0; display:grid; grid-template-columns:1fr 1.2fr 1fr; gap:3px; align-items:center; text-align:center;">
          <button type="button" class="fm-btn fusion-dec-btn" data-fid="${card.id}" style="min-width:0; padding:3px 0; font-size:11px;" ${selCnt <= 0 ? 'disabled' : ''}>-</button>
          <span style="font-size:10px; font-weight:900; color:${selCnt > 0 ? '#fde047' : 'var(--text-muted)'};">${selCnt}/${ownedCnt}</span>
          <button type="button" class="fm-btn-gold fusion-inc-btn" data-fid="${card.id}" style="min-width:0; padding:3px 0; font-size:11px;" ${!canAdd ? 'disabled' : ''}>+</button>
        </div>
      </div>
    `;
  }).join('');
}

function autoSelectFusionCards() {
  const sourceRarity = document.getElementById('fusion-rarity-select').value || 'Comum';
  fusionSelection = {};
  const candidates = cardPool.filter(c => c.rarity === sourceRarity && (state.owned[c.id] || 0) > 0);
  let needed = 5;

  // First pass: consume excess duplicates (> 1 copy) so player keeps at least 1 of each
  for (const c of candidates) {
    if (needed <= 0) break;
    const extra = Math.max(0, (state.owned[c.id] || 0) - 1);
    if (extra > 0) {
      const take = Math.min(extra, needed);
      fusionSelection[c.id] = (fusionSelection[c.id] || 0) + take;
      needed -= take;
    }
  }

  // Second pass: if still < 5, use remaining copies
  if (needed > 0) {
    for (const c of candidates) {
      if (needed <= 0) break;
      const already = fusionSelection[c.id] || 0;
      const avail = (state.owned[c.id] || 0) - already;
      if (avail > 0) {
        const take = Math.min(avail, needed);
        fusionSelection[c.id] = already + take;
        needed -= take;
      }
    }
  }
  renderFusionLab();
}

function executeFusion() {
  if (getFusionSelectedTotal() !== 5) return;
  const sourceRarity = document.getElementById('fusion-rarity-select').value || 'Comum';
  const targetRarity = FUSION_NEXT_RARITY[sourceRarity];
  if (!targetRarity) return;

  const dustCost = (typeof FUSION_DUST_COST !== 'undefined' && FUSION_DUST_COST[sourceRarity]) || 50;
  const curDust = Math.max(0, Number(state.fusionDust) || 0);
  if (curDust < dustCost) return;

  // Verify ownership before consuming
  for (const [idStr, qty] of Object.entries(fusionSelection)) {
    const cid = Number(idStr);
    if ((state.owned[cid] || 0) < qty) return;
  }

  // Consume Fusion Dust and the 5 cards
  state.fusionDust = curDust - dustCost;
  for (const [idStr, qty] of Object.entries(fusionSelection)) {
    const cid = Number(idStr);
    state.owned[cid] = Math.max(0, (state.owned[cid] || 0) - qty);
  }
  fusionSelection = {};

  // Pick 1 random card from target rarity
  const targetPool = cardPool.filter(c => c.rarity === targetRarity);
  const pool = targetPool.length ? targetPool : cardPool;
  const forgedCard = pool[Math.floor(Math.random() * pool.length)];

  let variant = 'normal';
  const isGoldEligible = (GOLD_TOP3_BY_SET[forgedCard.set] || []).includes(forgedCard.id);
  const gRate = isGoldEligible ? Math.max(0, Number(state.rates.gold) || 0) : 0;
  const fRate = forgedCard.rarity === 'Secreta Rara' ? Math.max(0, Number(state.rates.foil) || 0) : 0;
  const hRate = forgedCard.rarity === 'Ultra Rara' ? Math.max(0, Number(state.rates.holo ?? 3.5) || 0) : 0;
  const tot = gRate + fRate + hRate;
  if (tot > 0) {
    const roll = Math.random() * Math.max(100, tot);
    if (roll < gRate) variant = 'gold';
    else if (roll < gRate + fRate) variant = 'foil';
    else if (roll < tot) variant = 'holo';
  }

  state.owned[forgedCard.id] = (state.owned[forgedCard.id] || 0) + 1;
  recordCardAcquisition(forgedCard);
  if (variant === 'gold') {
    state.golds[forgedCard.id] = (state.golds[forgedCard.id] || 0) + 1;
    state.stats.goldsPulled++;
  } else if (variant === 'foil') {
    state.foils[forgedCard.id] = (state.foils[forgedCard.id] || 0) + 1;
    state.stats.foilsPulled++;
  } else if (variant === 'holo') {
    state.holos[forgedCard.id] = (state.holos[forgedCard.id] || 0) + 1;
    state.stats.holosPulled = (state.stats.holosPulled || 0) + 1;
  }
  state.stats.fusionsPerformed = (state.stats.fusionsPerformed || 0) + 1;

  lastFusionResult = { card: forgedCard, variant };
  saveState();
  updateHUD();
  renderFusionLab();
}

function renderShop() {
  document.getElementById('shop-subtab-buy').className = activeShopSubtab === 'buy' ? 'fm-btn-gold' : 'fm-btn';
  document.getElementById('shop-subtab-sell').className = activeShopSubtab === 'sell' ? 'fm-btn-gold' : 'fm-btn';
  document.getElementById('shop-subtab-fusion').className = activeShopSubtab === 'fusion' ? 'fm-btn-gold' : 'fm-btn';
  const tradeTabBtn = document.getElementById('shop-subtab-trade');
  if (tradeTabBtn) tradeTabBtn.className = activeShopSubtab === 'trade' ? 'fm-btn-gold' : 'fm-btn';

  document.getElementById('shop-buy-panel').style.display = activeShopSubtab === 'buy' ? 'flex' : 'none';
  document.getElementById('shop-sell-panel').style.display = activeShopSubtab === 'sell' ? 'flex' : 'none';
  document.getElementById('shop-fusion-panel').style.display = activeShopSubtab === 'fusion' ? 'flex' : 'none';
  const tradePanel = document.getElementById('shop-trade-panel');
  if (tradePanel) tradePanel.style.display = activeShopSubtab === 'trade' ? 'flex' : 'none';

  if (activeShopSubtab === 'buy') {
    const setF = document.getElementById('shop-set-filter').value;
    const searchQ = (document.getElementById('shop-search-input').value || '').trim().toLowerCase();
    const seenIds = new Set();
    const filtered = [];

    for (const c of cardPool) {
      if (c.rarity !== 'Comum') continue;
      if (setF !== 'ALL' && c.set !== setF) continue;
      if (searchQ && !`${c.name || ''} ${c.nameEn || ''}`.toLowerCase().includes(searchQ)) continue;
      if (setF === 'ALL' && seenIds.has(c.id)) continue;
      seenIds.add(c.id);
      filtered.push(c);
    }

    const gridEl = document.getElementById('shop-buy-grid');
    if (!filtered.length) {
      gridEl.innerHTML = `
        <div class="fm-window" style="grid-column:1 / -1; padding:16px; text-align:center; color:var(--text-muted); font-size:11.5px;">
          Nenhuma carta Comum encontrada para este filtro.
        </div>
      `;
      return;
    }

    gridEl.innerHTML = filtered.map(card => {
      const info = RARITY_CONFIG['Comum'];
      const ownedCnt = state.owned[card.id] || 0;
      return `
        <div style="display:flex; flex-direction:column; gap:3px;">
          ${buildCardWidget(card, { variant: 'normal', small: true, countBadge: ownedCnt > 0 ? `x${ownedCnt}` : '' })}
          <button type="button" class="fm-btn-gold shop-buy-card-btn tabular" data-buy-id="${card.id}" style="width:100%; padding:4px 2px; font-size:9.5px;" ${state.coins < info.price ? 'disabled' : ''}>
            ${info.price.toLocaleString('pt-BR')} G
          </button>
        </div>
      `;
    }).join('');
    bindAllInteractiveCards();
  } else if (activeShopSubtab === 'sell') {
    const dups = [];
    let totalValue = 0;
    const seenSellIds = new Set();

    cardPool.forEach(card => {
      if (seenSellIds.has(card.id)) return;
      seenSellIds.add(card.id);
      const cnt = state.owned[card.id] || 0;
      if (cnt > 1) {
        const extra = cnt - 1;
        const info = RARITY_CONFIG[card.rarity] || RARITY_CONFIG['Comum'];
        const val = extra * info.sell;
        totalValue += val;
        dups.push({ card, extra, unitSell: info.sell, totalSell: val });
      }
    });

    document.getElementById('dup-sell-value').textContent = totalValue.toLocaleString('pt-BR');
    document.getElementById('btn-sell-all-dups').disabled = dups.length === 0;

    const listEl = document.getElementById('shop-sell-list');
    if (!dups.length) {
      listEl.innerHTML = `
        <div class="fm-window" style="padding:18px; text-align:center; color:var(--text-muted); font-size:12px;">
          Nenhuma carta repetida disponível para venda no momento.
        </div>
      `;
      return;
    }

    listEl.innerHTML = dups.map(d => `
      <div class="fm-window" style="padding:6px 8px; display:flex; align-items:center; justify-content:space-between; gap:8px;">
        <div style="display:flex; align-items:center; gap:7px; min-width:0;">
          <img src="${getCardArtUrl(d.card.id)}" alt="" style="width:36px; height:36px; object-fit:cover; border:1px solid var(--gold-mid); flex-shrink:0;" />
          <div style="min-width:0;">
            <div style="font-size:12px; font-weight:800; color:#fff; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">${escapeHtml(d.card.name)}</div>
            <div class="tabular" style="font-size:10px; color:var(--text-muted);">
              ${formatCardNum(d.card.num, d.card.set)} • ${d.card.rarity} • <strong style="color:#fde047;">+${d.extra} repetidas</strong> (${d.unitSell} G cada)
            </div>
          </div>
        </div>
        <div style="display:flex; gap:4px; flex-shrink:0;">
          <button type="button" class="fm-btn sell-one-dup-btn tabular" data-sell-id="${d.card.id}" style="padding:5px 7px; font-size:9.5px;">
            -1 (+${d.unitSell}G)
          </button>
          ${d.extra > 1 ? `
            <button type="button" class="fm-btn-gold sell-all-one-btn tabular" data-sell-id="${d.card.id}" style="padding:5px 7px; font-size:9.5px;">
              TUDO (+${d.totalSell}G)
            </button>
          ` : ''}
        </div>
      </div>
    `).join('');
  } else if (activeShopSubtab === 'fusion') {
    renderFusionLab();
  } else if (activeShopSubtab === 'trade') {
    if (typeof renderTradePanel === 'function') renderTradePanel();
  }
}

/* ==================== DECK BUILDER (3 SLOTS • 15 A 30 CARTAS) ==================== */
function getOwnedCountForVariant(cid, variant) {
  const total = state.owned[cid] || 0;
  const g = (state.golds && state.golds[cid]) || 0;
  const f = (state.foils && state.foils[cid]) || 0;
  const h = (state.holos && state.holos[cid]) || 0;
  if (variant === 'gold') return g;
  if (variant === 'foil') return f;
  if (variant === 'holo') return h;
  return Math.max(0, total - g - f - h);
}

function sanitizeCustomDeck() {
  const activeSlot = ensureDeckSlots();
  // Sanitize all 3 slots against current owned counts (per-variant + combined card ID copy limit!)
  state.decks.forEach(slot => {
    const idCounts = {};
    const varCounts = {};
    const valid = [];
    for (const rawEntry of (slot.cards || [])) {
      const { id: cid, variant } = parseDeckEntry(rawEntry);
      if (!cid) continue;
      const limit = typeof getCardDeckCopyLimit === 'function' ? getCardDeckCopyLimit(cid) : 3;
      const usedId = idCounts[cid] || 0;
      if (usedId >= limit || valid.length >= 30) continue;

      let chosenVar = variant;
      const vKey = `${cid}:${chosenVar}`;
      if (getOwnedCountForVariant(cid, chosenVar) <= (varCounts[vKey] || 0)) {
        // Fallback para outra variante disponível caso o jogador tenha vendido/trocado
        const fallback = ['gold', 'foil', 'holo', 'normal'].find(v => getOwnedCountForVariant(cid, v) > (varCounts[`${cid}:${v}`] || 0));
        if (!fallback) continue;
        chosenVar = fallback;
      }
      idCounts[cid] = usedId + 1;
      varCounts[`${cid}:${chosenVar}`] = (varCounts[`${cid}:${chosenVar}`] || 0) + 1;
      valid.push(encodeDeckEntry(cid, chosenVar));
    }
    slot.cards = valid;
  });
  state.customDeck = activeSlot.cards;
}

function renderDeckBuilder() {
  sanitizeCustomDeck();
  const activeSlot = ensureDeckSlots();
  const deckIds = state.customDeck;
  const count = deckIds.length;
  const isValid = count >= 15 && count <= 30;
  const deckPower = getDeckPower(deckIds);

  document.getElementById('deck-power-badge').textContent = `${deckPower.toLocaleString('pt-BR')} DP`;
  document.getElementById('deck-builder-count').textContent = `${count} / 30 (Mín. 15)`;

  // Render 3 saved deck slot buttons
  const slotsBar = document.getElementById('deck-slots-bar');
  if (slotsBar) {
    slotsBar.innerHTML = state.decks.map((slot, idx) => {
      const isAct = idx === state.activeDeckSlot;
      const pwr = getDeckPower(slot.cards);
      return `
        <button type="button" class="${isAct ? 'fm-btn-gold' : 'fm-btn'} deck-slot-btn tabular" data-deck-slot="${idx}" style="padding:4px 3px; font-size:8.5px; line-height:1.15; display:flex; flex-direction:column; align-items:center;">
          <span style="max-width:100%; overflow:hidden; text-overflow:ellipsis; white-space:nowrap;">${escapeHtml(slot.name || `Deck ${idx + 1}`)}</span>
          <span style="font-size:7.5px; opacity:0.88;">${slot.cards.length}/30 • ${pwr} DP</span>
        </button>
      `;
    }).join('');
  }

  const nameInput = document.getElementById('deck-name-input');
  if (nameInput && document.activeElement !== nameInput) {
    nameInput.value = activeSlot.name || `Deck ${state.activeDeckSlot + 1}`;
  }

  const toggleBtn = document.getElementById('btn-deck-toggle-mode');
  toggleBtn.className = state.useCustomDeck ? 'fm-btn-gold' : 'fm-btn';
  toggleBtn.textContent = state.useCustomDeck ? 'MODO: DECK CUSTOM' : 'MODO: AUTO-DECK';

  const statusEl = document.getElementById('deck-builder-status');
  if (state.useCustomDeck) {
    statusEl.textContent = isValid ? 'Deck Custom Válido ✓' : `Faltam ${15 - count} carta(s)`;
    statusEl.style.color = isValid ? '#4ade80' : '#f87171';
  } else {
    statusEl.textContent = 'Auto-Deck Ativo';
    statusEl.style.color = '#fde047';
  }

  // Monster Type (Race) breakdown summary with authentic Forbidden Memories icons
  const raceCounts = {};
  deckIds.forEach(entry => {
    const { id: cid } = parseDeckEntry(entry);
    const c = cardPool.find(x => x.id === cid);
    if (c && String(c.type || '').includes('Monster') && c.race) {
      raceCounts[c.race] = (raceCounts[c.race] || 0) + 1;
    }
  });
  const topRaces = Object.entries(raceCounts).sort((a, b) => b[1] - a[1]).slice(0, 5);
  const attrSummaryEl = document.getElementById('deck-attr-summary');
  if (attrSummaryEl) {
    if (topRaces.length && typeof getMonsterRaceMeta === 'function') {
      attrSummaryEl.innerHTML = topRaces.map(([race, n]) => {
        const rm = getMonsterRaceMeta(race);
        return `<span style="display:inline-flex; align-items:center; gap:2px; margin-right:5px;" title="${rm.pt}"><img src="${rm.icon}" alt="${rm.pt}" style="width:12px; height:12px; object-fit:contain;" />${n}</span>`;
      }).join('');
    } else {
      attrSummaryEl.textContent = 'Toque na carta para remover';
    }
  }

  const currentEl = document.getElementById('deck-builder-current');
  if (!count) {
    currentEl.innerHTML = `<span style="font-size:10.5px; color:var(--text-muted); padding:4px;">Nenhuma carta neste slot. Use MONTAR AUTO ou toque abaixo.</span>`;
  } else {
    currentEl.innerHTML = deckIds.map((entry, idx) => {
      const { id: cid, variant } = parseDeckEntry(entry);
      const card = cardPool.find(c => c.id === cid) || FALLBACK_CARDS[0];
      const hasFx = typeof getDuelMonsterEffect === 'function' && Boolean(getDuelMonsterEffect(card));
      const bColor = variant === 'gold' ? '#fef08a' : variant === 'foil' ? '#38bdf8' : variant === 'holo' ? '#f0abfc' : 'var(--gold-bright)';
      const bShadow = variant === 'gold' ? '0 0 8px rgba(250,204,21,0.85)' : variant === 'foil' ? '0 0 7px rgba(56,189,248,0.75)' : variant === 'holo' ? '0 0 7px rgba(232,121,249,0.7)' : 'none';
      const vTag = variant === 'gold' ? '★' : variant === 'foil' ? '✦' : variant === 'holo' ? '◈' : '';
      return `
        <div class="deck-remove-btn" data-deck-remove-idx="${idx}" data-card-id="${card.id}" data-card-variant="${variant}" style="flex:0 0 44px; position:relative; border:1.5px solid ${bColor}; box-shadow:${bShadow}; background:#0b0805; cursor:pointer;">
          ${hasFx ? `<span style="position:absolute; top:1px; left:1px; z-index:4; padding:0 2px; font-size:7px; font-weight:900; background:rgba(88,28,135,0.92); color:#f5d0fe; border:1px solid #e879f9; line-height:10px; pointer-events:none;">⚡</span>` : ''}
          ${vTag ? `<span style="position:absolute; top:1px; right:1px; z-index:4; padding:0 2px; font-size:7px; font-weight:900; background:rgba(10,14,26,0.92); color:${bColor}; line-height:10px; pointer-events:none;">${vTag}</span>` : ''}
          <img src="${getCardArtUrl(card.id)}" alt="" style="width:42px; height:42px; object-fit:cover; display:block;" />
          <div style="font-size:7.5px; font-weight:800; color:#fca5a5; text-align:center; background:#190c0c; line-height:11px;">- REM</div>
        </div>
      `;
    }).join('');
  }

  const searchQ = ((document.getElementById('deck-builder-search') && document.getElementById('deck-builder-search').value) || '').trim().toLowerCase();
  const filterType = document.getElementById('deck-builder-filter').value || 'ALL';
  const filterAttr = (document.getElementById('deck-builder-attr') && document.getElementById('deck-builder-attr').value) || 'ALL';
  const filterStars = document.getElementById('deck-builder-stars').value || 'ALL';
  const filterAtk = document.getElementById('deck-builder-atk').value || 'ALL';
  const filterDef = document.getElementById('deck-builder-def').value || 'ALL';
  const sortBy = document.getElementById('deck-builder-sort').value || 'DEFAULT';

  const usedMap = {};
  const usedVarMap = {};
  deckIds.forEach(entry => {
    const { id: cid, variant } = parseDeckEntry(entry);
    usedMap[cid] = (usedMap[cid] || 0) + 1;
    const vk = `${cid}:${variant}`;
    usedVarMap[vk] = (usedVarMap[vk] || 0) + 1;
  });

  const matchStatFilter = (val, rule) => {
    if (rule === 'ALL') return true;
    if (rule === '0-1000') return val <= 1000;
    if (rule === '1000+') return val >= 1000;
    if (rule === '1500+') return val >= 1500;
    if (rule === '2000+') return val >= 2000;
    if (rule === '2500+') return val >= 2500;
    return true;
  };

  const matchStarsFilter = (lvl, rule) => {
    if (rule === 'ALL') return true;
    if (rule === '1-4') return lvl >= 1 && lvl <= 4;
    if (rule === '5-6') return lvl >= 5 && lvl <= 6;
    if (rule === '7+') return lvl >= 7;
    if (rule === '8+') return lvl >= 8;
    return lvl === Number(rule);
  };

  const seenIds = new Set();
  const ownedList = [];
  for (const c of cardPool) {
    if (!c || seenIds.has(c.id)) continue;
    if ((state.owned[c.id] || 0) <= 0) continue;
    if (searchQ && !`${c.name || ''} ${c.nameEn || ''}`.toLowerCase().includes(searchQ)) continue;
    const cardType = String(c.type || '');
    const isMon = cardType.includes('Monster');
    if (filterType === 'MONSTER' && !isMon) continue;
    if (filterType === 'SPELL' && !cardType.includes('Spell')) continue;
    if (filterType === 'TRAP' && !cardType.includes('Trap')) continue;

    if (filterAttr !== 'ALL') {
      const isEl = ['FIRE', 'WATER', 'EARTH', 'WIND', 'LIGHT', 'DARK'].includes(filterAttr);
      if (!isMon) continue;
      if (isEl ? (String(c.attribute || '').toUpperCase() !== filterAttr) : (String(c.race || '') !== filterAttr)) continue;
    }

    if (filterStars !== 'ALL' || filterAtk !== 'ALL' || filterDef !== 'ALL') {
      if (!isMon) continue;
      if (!matchStarsFilter(Number(c.level) || 0, filterStars)) continue;
      if (!matchStatFilter(Number(c.atk) || 0, filterAtk)) continue;
      if (!matchStatFilter(Number(c.def) || 0, filterDef)) continue;
    }
    seenIds.add(c.id);
    ownedList.push(c);
  }

  if (sortBy === 'DP_ASC') ownedList.sort((a, b) => getCardPower(a) - getCardPower(b));
  else if (sortBy === 'DP_DESC') ownedList.sort((a, b) => getCardPower(b) - getCardPower(a));
  else if (sortBy === 'ATK_DESC') ownedList.sort((a, b) => (Number(b.atk) || 0) - (Number(a.atk) || 0));
  else if (sortBy === 'ATK_ASC') ownedList.sort((a, b) => (Number(a.atk) || 0) - (Number(b.atk) || 0));
  else if (sortBy === 'DEF_DESC') ownedList.sort((a, b) => (Number(b.def) || 0) - (Number(a.def) || 0));
  else if (sortBy === 'DEF_ASC') ownedList.sort((a, b) => (Number(a.def) || 0) - (Number(b.def) || 0));
  else if (sortBy === 'STARS_DESC') ownedList.sort((a, b) => (Number(b.level) || 0) - (Number(a.level) || 0));
  else if (sortBy === 'STARS_ASC') ownedList.sort((a, b) => (Number(a.level) || 0) - (Number(b.level) || 0));

  const poolEl = document.getElementById('deck-builder-pool');
  const prevScrollTop = poolEl.scrollTop;
  if (!ownedList.length) {
    poolEl.innerHTML = `<div class="fm-window" style="grid-column:1 / -1; padding:14px; text-align:center; font-size:11px; color:var(--text-muted);">Nenhuma carta encontrada neste filtro.</div>`;
    return;
  }

  // Expande cada carta para exibir também as versões Gold 24K, Foil e Holo que o jogador possui!
  const variantTiles = [];
  ownedList.forEach(card => {
    ['gold', 'foil', 'holo', 'normal'].forEach(variant => {
      const ownedVar = getOwnedCountForVariant(card.id, variant);
      if (ownedVar > 0) {
        variantTiles.push({ card, variant, ownedVar });
      }
    });
  });

  poolEl.innerHTML = variantTiles.map(({ card, variant, ownedVar }) => {
    const inDeckTotal = usedMap[card.id] || 0;
    const inDeckVar = usedVarMap[`${card.id}:${variant}`] || 0;
    const copyLimit = typeof getCardDeckCopyLimit === 'function' ? getCardDeckCopyLimit(card.id) : 3;
    const maxVar = Math.min(ownedVar, copyLimit);
    const canAdd = inDeckVar < ownedVar && inDeckTotal < copyLimit && count < 30;
    const pwrVal = getCardPower(card);
    return buildAnimeCardHtml(card, {
      mode: 'deck',
      variant,
      dpBadge: pwrVal,
      countBadge: `${inDeckVar}/${maxVar}`,
      extraClass: 'deck-add-btn',
      extraAttrs: `data-deck-add-id="${card.id}" data-deck-add-variant="${variant}"`,
      extraStyle: `cursor:${canAdd ? 'pointer' : 'not-allowed'}; opacity:${canAdd ? '1' : '0.48'};`
    });
  }).join('');
  poolEl.scrollTop = prevScrollTop;
}

const STAPLE_ST_SCORES = {
  // Tier S — Viradores de jogo & remoções globais
  53129443: 3000, // Buraco Negro
  72302403: 2950, // Espadas da Luz Reveladora
  12580477: 3000, // Raigeki
  55144522: 3000, // Pote da Ganância
  83764718: 2950, // Reviver Monstro
  44095762: 2950, // Força Espelho
  4031928:  2900, // Mudança de Coração
  66788016: 2750, // Fissura
  // Tier A — Armadilhas & utilitárias fortes do FM1/FM2
  37390589: 2650, // Kunai com Corrente
  41356845: 2600, // Buraco Armadilha Ácido
  29267084: 2550, // Feitiço Sombra
  78977532: 2500, // Armadilha de Urso
  15083728: 2450, // Casa de Fita Adesiva
  62279055: 2650, // Cilindro Mágico
  4206964:  2550, // Buraco Armadilha
  18807109: 2350, // Círculo da Profecia
  84257640: 2250, // Dian Keto, Mestre da Cura
  47852924: 2150, // Alma do Puro
  19613556: 2500, // Tempestade Pesada
  5318639:  2400  // Tufão Espacial Místico
};

function countCompatibleMonstersForEquip(monsters, eqRule) {
  if (!eqRule || !monsters.length) return 0;
  if (eqRule.target === 'foe') return monsters.length; // Debuff no inimigo sempre funciona
  if (!eqRule.races && !eqRule.attrs) return monsters.length; // Equip universal
  let n = 0;
  for (const m of monsters) {
    const race = String(m.race || '');
    const attr = String(m.attribute || '').toUpperCase();
    if (eqRule.races && !eqRule.races.includes(race)) continue;
    if (eqRule.attrs && !eqRule.attrs.includes(attr)) continue;
    if (eqRule.excludeRaces && eqRule.excludeRaces.includes(race)) continue;
    n++;
  }
  return n;
}

function scoreFieldSpellForMonsters(monsters, fldRule) {
  if (!fldRule || !monsters.length) return -1;
  if (fldRule.defPosOnly) return monsters.filter(m => (Number(m.def) || 0) >= 1500).length >= 5 ? 1900 : 0;
  let buffed = 0;
  let debuffed = 0;
  for (const m of monsters) {
    const race = String(m.race || '');
    const attr = String(m.attribute || '').toUpperCase();
    if (fldRule.races && fldRule.races.includes(race)) buffed++;
    if (fldRule.attrs && fldRule.attrs.includes(attr)) buffed++;
    if (fldRule.debuffRaces && fldRule.debuffRaces.includes(race)) debuffed++;
  }
  const net = buffed - debuffed;
  if (buffed < 6 || net < 5) return 0; // Não entra se não beneficia o núcleo do deck!
  return 1850 + net * 70 + (Number(fldRule.atk) || 200) * 0.5;
}

function scoreSpellTrapForDeck(card, chosenMonsters = []) {
  const id = Number(card.id);
  const eqRule = typeof EQUIP_SPELL_RULES !== 'undefined' ? EQUIP_SPELL_RULES[id] : null;
  const fldRule = typeof FIELD_SPELL_RULES !== 'undefined' ? FIELD_SPELL_RULES[id] : null;

  if (eqRule) {
    if (eqRule.target === 'foe') return 2100 + Math.abs(Number(eqRule.atk) || 300) * 0.4;
    const compat = countCompatibleMonstersForEquip(chosenMonsters, eqRule);
    const isUniversal = !eqRule.races && !eqRule.attrs;
    // Bloqueia equips restritos que servem em menos de 4 monstros do deck!
    if (!isUniversal && compat < 4) return 0;
    if (isUniversal && chosenMonsters.length < 6) return 0;
    const atkBonus = eqRule.special ? 800 : Math.max(0, Number(eqRule.atk) || 0);
    return 1750 + atkBonus * 0.7 + Math.min(compat, 12) * 35;
  }

  if (fldRule) {
    return scoreFieldSpellForMonsters(chosenMonsters, fldRule);
  }

  if (STAPLE_ST_SCORES[id]) return STAPLE_ST_SCORES[id];

  // Outras Magias / Armadilhas genéricas (queimadura, cura, remoção, reativas)
  const cardType = String(card.type || '');
  if (cardType.includes('Trap')) {
    const isReactive = typeof isExtendedReactiveTrap === 'function' && isExtendedReactiveTrap(card);
    return isReactive ? 2150 : 1750;
  }
  const desc = String(card.desc || '').toLowerCase();
  if (desc.includes('destr') || desc.includes('compre') || desc.includes('reviv')) return 2050;
  if (desc.includes('dano') || desc.includes('lp') || desc.includes('vida')) return 1700;
  return 1450;
}

function buildBalancedDeckIds(sourceCards, opts = {}) {
  const maxDP = Number(opts.maxDP) || 0;
  const focus = opts.focus || 'ALL'; // 'ALL', Race, Element, or 'LOW_STAR'
  const respectOwned = opts.respectOwned !== false;
  const lowStarOnly = focus === 'LOW_STAR';
  const focusAttr = (!lowStarOnly && focus !== 'ALL') ? focus : null;

  // Deduplicate sourceCards by id
  const seen = new Set();
  const pool = [];
  for (const c of sourceCards) {
    if (!c || seen.has(c.id)) continue;
    seen.add(c.id);
    pool.push(c);
  }
  if (!pool.length) return [];

  const maxCopiesOf = (c) => {
    const lim = typeof getCardDeckCopyLimit === 'function' ? getCardDeckCopyLimit(c.id) : 3;
    return respectOwned ? Math.min(state.owned[c.id] || 0, lim) : Math.min(2, lim);
  };
  const usedCounts = {};
  const deck = [];

  const DECK_MAX_SIZE = 30;
  const canTake = (c) => (usedCounts[c.id] || 0) < maxCopiesOf(c) && deck.length < DECK_MAX_SIZE;
  const addCard = (c) => {
    if (!canTake(c)) return false;
    usedCounts[c.id] = (usedCounts[c.id] || 0) + 1;
    deck.push(c);
    return true;
  };

  // Separate into tactical buckets (exclude Fusion/Ritual/Exodia from normal monster pool)
  const isMon = (c) => String(c.type || '').includes('Monster');
  const isNormalPlayableMon = (c) => {
    const t = String(c.type || '');
    return t.includes('Monster') && !t.includes('Fusion') && !t.includes('Ritual');
  };
  const lvlOf = (c) => Number(c.level) || 4;
  const hasDuelFx = (c) => typeof getDuelMonsterEffect === 'function' && Boolean(getDuelMonsterEffect(c));

  const exodiaSet = new Set(typeof EXODIA_IDS !== 'undefined' ? EXODIA_IDS : [33396948, 7902349, 70903634, 44519536, 8124921]);
  const allSpellsTraps = pool.filter(c => !isMon(c));
  const validMons = pool.filter(c => isNormalPlayableMon(c) && !exodiaSet.has(c.id) && (!lowStarOnly || lvlOf(c) <= 4));

  // Detect natural best Race synergy if user owns matching Field/Equip spells and left focus = 'ALL'
  let autoSynergyRaces = new Set();
  if (!focusAttr && !lowStarOnly && typeof FIELD_SPELL_RULES !== 'undefined') {
    const racePower = {};
    for (const m of validMons) {
      if (lvlOf(m) <= 6) {
        const r = String(m.race || '');
        racePower[r] = (racePower[r] || 0) + (Number(m.atk) || 0) * Math.min(2, maxCopiesOf(m));
      }
    }
    let bestFieldScore = 0;
    for (const sp of allSpellsTraps) {
      const fld = FIELD_SPELL_RULES[sp.id];
      if (!fld || !fld.races) continue;
      const sc = fld.races.reduce((acc, r) => acc + (racePower[r] || 0), 0);
      if (sc > bestFieldScore) {
        bestFieldScore = sc;
        autoSynergyRaces = new Set(fld.races);
      }
    }
  }

  const monScore = (c) => {
    const atk = Number(c.atk) || 0;
    const def = Number(c.def) || 0;
    // Strong wall defenders (e.g. Giant Soldier of Stone 1300/2000) get fair credit
    let base = Math.max(atk + def * 0.25, def * 0.88 + atk * 0.15);
    if (hasDuelFx(c)) base += 280;
    if (c.id === 54652250 || c.id === 40640057 || c.id === 34124316) base = Math.max(base, 1950); // Man-Eater / Kuriboh / Cyber Jar
    if (autoSynergyRaces.size && autoSynergyRaces.has(String(c.race || ''))) base += 160;
    return base;
  };

  const sortBucket = (arr) => [...arr].sort((a, b) => {
    if (maxDP > 0 && maxDP <= 4200) {
      const effA = monScore(a) / Math.max(80, getCardPower(a));
      const effB = monScore(b) / Math.max(80, getCardPower(b));
      return effB - effA;
    }
    return monScore(b) - monScore(a);
  });

  const fillFrom = (list, quota, perCardLimit = 2) => {
    let added = 0;
    for (const c of list) {
      if (added >= quota || deck.length >= DECK_MAX_SIZE) break;
      const cap = Math.min(maxCopiesOf(c), perCardLimit);
      while ((usedCounts[c.id] || 0) < cap && added < quota && deck.length < DECK_MAX_SIZE) {
        addCard(c);
        added++;
      }
    }
    return added;
  };

  // ==================== FASE 1: NÚCLEO DE MONSTROS (CURVA EQUILIBRADA + SINERGIA) ====================
  const targetMonsTotal = 21;
  if (focusAttr) {
    const isElFocus = ['FIRE', 'WATER', 'EARTH', 'WIND', 'LIGHT', 'DARK'].includes(focusAttr);
    const matchFocus = (c) => isElFocus
      ? String(c.attribute || '').toUpperCase() === focusAttr
      : String(c.race || '') === focusAttr;
    const attrMons = validMons.filter(matchFocus);
    fillFrom(sortBucket(attrMons.filter(c => lvlOf(c) <= 4)), 9, 3);
    fillFrom(sortBucket(attrMons.filter(c => lvlOf(c) >= 5 && lvlOf(c) <= 6)), 3, 2);
    fillFrom(sortBucket(attrMons.filter(c => lvlOf(c) >= 7)), 2, 2);
    const curAttr = deck.filter(c => isMon(c) && matchFocus(c)).length;
    if (curAttr < 14) fillFrom(sortBucket(attrMons), 14 - curAttr, 3);
  }

  const countStars = (minL, maxL) => deck.filter(c => isMon(c) && lvlOf(c) >= minL && lvlOf(c) <= maxL).length;
  const lowPool = sortBucket(validMons.filter(c => lvlOf(c) <= 4));
  const midPool = sortBucket(validMons.filter(c => lvlOf(c) >= 5 && lvlOf(c) <= 6));
  const highPool = sortBucket(validMons.filter(c => lvlOf(c) >= 7));

  const targetLow = lowStarOnly ? targetMonsTotal : 14;
  const targetMid = lowStarOnly ? 0 : 4;
  const targetHigh = lowStarOnly ? 0 : (maxDP > 0 && maxDP <= 4000 ? 1 : 3);

  if (countStars(1, 4) < targetLow) fillFrom(lowPool, targetLow - countStars(1, 4), 2);
  if (targetMid > 0 && countStars(5, 6) < targetMid) fillFrom(midPool, targetMid - countStars(5, 6), 2);
  if (targetHigh > 0 && countStars(7, 12) < targetHigh) fillFrom(highPool, targetHigh - countStars(7, 12), 2);
  if (deck.length < targetMonsTotal) fillFrom(lowPool, targetMonsTotal - deck.length, 3);

  // ==================== FASE 2: MAGIAS & ARMADILHAS COM SINERGIA REAL ====================
  const chosenMonsters = deck.filter(isMon);
  const scoredST = allSpellsTraps
    .map(c => ({ card: c, score: scoreSpellTrapForDeck(c, chosenMonsters) }))
    .filter(x => x.score > 0) // Descarta Equips incompatíveis e Campos inúteis!
    .sort((a, b) => b.score - a.score);

  let fieldAdded = 0;
  let equipAdded = 0;
  const MAX_FIELDS = 2;
  const MAX_EQUIPS = 3;
  const MAX_ST_TARGET = Math.min(9, DECK_MAX_SIZE - deck.length);
  let stAdded = 0;

  for (const { card } of scoredST) {
    if (stAdded >= MAX_ST_TARGET || deck.length >= DECK_MAX_SIZE) break;
    const isField = typeof FIELD_SPELL_RULES !== 'undefined' && Boolean(FIELD_SPELL_RULES[card.id]);
    const isEquip = typeof EQUIP_SPELL_RULES !== 'undefined' && Boolean(EQUIP_SPELL_RULES[card.id]) && EQUIP_SPELL_RULES[card.id].target !== 'foe';
    if (isField && fieldAdded >= MAX_FIELDS) continue;
    if (isEquip && equipAdded >= MAX_EQUIPS) continue;

    const perCardCap = isField ? 1 : (isEquip ? 2 : 2);
    const cap = Math.min(maxCopiesOf(card), perCardCap);
    while ((usedCounts[card.id] || 0) < cap && stAdded < MAX_ST_TARGET && deck.length < DECK_MAX_SIZE) {
      if (isField && fieldAdded >= MAX_FIELDS) break;
      if (isEquip && equipAdded >= MAX_EQUIPS) break;
      addCard(card);
      stAdded++;
      if (isField) fieldAdded++;
      if (isEquip) equipAdded++;
    }
  }

  // ==================== FASE 3: COMPLETAR ATÉ 30 CARTAS SE NECESSÁRIO ====================
  if (deck.length < DECK_MAX_SIZE) fillFrom(lowPool, DECK_MAX_SIZE - deck.length, 3);
  if (deck.length < DECK_MAX_SIZE) fillFrom(scoredST.map(x => x.card), DECK_MAX_SIZE - deck.length, 3);
  if (deck.length < DECK_MAX_SIZE) fillFrom(sortBucket(validMons), DECK_MAX_SIZE - deck.length, 3);

  // ==================== FASE 4: RESPEITAR LIMITE DE DP (SE DEFINIDO) ====================
  if (maxDP > 0 && getDeckPower(deck) > maxDP) {
    const cheapMons = [...validMons].sort((a, b) => getCardPower(a) - getCardPower(b));
    const cheapAttrMons = focusAttr
      ? cheapMons.filter(c => {
          const isEl = ['FIRE', 'WATER', 'EARTH', 'WIND', 'LIGHT', 'DARK'].includes(focusAttr);
          return isEl ? String(c.attribute || '').toUpperCase() === focusAttr : String(c.race || '') === focusAttr;
        })
      : [];
    const cheapST = scoredST.map(x => x.card).sort((a, b) => getCardPower(a) - getCardPower(b));

    let guard = 0;
    while (getDeckPower(deck) > maxDP && guard < 40) {
      guard++;
      let worstIdx = -1;
      let worstPwr = -1;
      for (let i = 0; i < deck.length; i++) {
        const p = getCardPower(deck[i]);
        if (p > worstPwr) { worstPwr = p; worstIdx = i; }
      }
      if (worstIdx === -1) break;

      const curCard = deck[worstIdx];
      const curIsMon = isMon(curCard);
      const isEl = focusAttr && ['FIRE', 'WATER', 'EARTH', 'WIND', 'LIGHT', 'DARK'].includes(focusAttr);
      const curMatchesFocus = focusAttr && curIsMon && (isEl
        ? String(curCard.attribute || '').toUpperCase() === focusAttr
        : String(curCard.race || '') === focusAttr);
      const attrCount = focusAttr
        ? deck.filter(c => isMon(c) && (isEl ? String(c.attribute || '').toUpperCase() === focusAttr : String(c.race || '') === focusAttr)).length
        : 0;
      const stCount = deck.filter(c => !isMon(c)).length;

      let candidates;
      if (!curIsMon && stCount <= 4) {
        candidates = cheapST;
      } else if (curMatchesFocus && attrCount <= 8) {
        candidates = cheapAttrMons;
      } else {
        candidates = curIsMon ? cheapMons : cheapST;
      }

      const replacement = candidates.find(cand =>
        cand.id !== curCard.id &&
        getCardPower(cand) < worstPwr &&
        (usedCounts[cand.id] || 0) < maxCopiesOf(cand)
      );

      if (replacement) {
        usedCounts[curCard.id] = Math.max(0, (usedCounts[curCard.id] || 1) - 1);
        usedCounts[replacement.id] = (usedCounts[replacement.id] || 0) + 1;
        deck[worstIdx] = replacement;
      } else if (deck.length > 15) {
        let trimIdx = -1;
        let trimPwr = -1;
        for (let i = 0; i < deck.length; i++) {
          const c = deck[i];
          const isProtectedST = !isMon(c) && stCount <= 4;
          const isProtectedFocus = focusAttr && isMon(c) && (isEl ? String(c.attribute || '').toUpperCase() === focusAttr : String(c.race || '') === focusAttr) && attrCount <= 8;
          if (isProtectedST || isProtectedFocus) continue;
          const p = getCardPower(c);
          if (p > trimPwr) { trimPwr = p; trimIdx = i; }
        }
        if (trimIdx === -1) trimIdx = worstIdx;
        const removed = deck.splice(trimIdx, 1)[0];
        usedCounts[removed.id] = Math.max(0, (usedCounts[removed.id] || 1) - 1);
      } else {
        break;
      }
    }
  }

  return deck.map(c => c.id);
}

function autoFillCustomDeck() {
  const activeSlot = ensureDeckSlots();
  const seenIds = new Set();
  const ownedCards = cardPool.filter(c => {
    if ((state.owned[c.id] || 0) <= 0 || seenIds.has(c.id)) return false;
    seenIds.add(c.id);
    return true;
  });
  if (!ownedCards.length) {
    showFmDialog('SEM CARTAS NA COLEÇÃO', 'Abra alguns boosters no Templo antes de montar um deck personalizado.');
    return;
  }

  const maxDP = Number((document.getElementById('deck-auto-dp') && document.getElementById('deck-auto-dp').value) || 0);
  const focus = (document.getElementById('deck-auto-attr') && document.getElementById('deck-auto-attr').value) || 'ALL';

  const builtIds = buildBalancedDeckIds(ownedCards, { maxDP, focus, respectOwned: true });

  // Promove automaticamente para as versões especiais mais raras que o jogador possui (Gold > Foil > Holo > Normal)!
  const usedVarCounts = {};
  const encodedDeck = builtIds.map(id => {
    for (const v of ['gold', 'foil', 'holo', 'normal']) {
      const ownedV = typeof getOwnedCountForVariant === 'function' ? getOwnedCountForVariant(id, v) : (v === 'normal' ? (state.owned[id] || 0) : 0);
      const vk = `${id}:${v}`;
      if ((usedVarCounts[vk] || 0) < ownedV) {
        usedVarCounts[vk] = (usedVarCounts[vk] || 0) + 1;
        return typeof encodeDeckEntry === 'function' ? encodeDeckEntry(id, v) : id;
      }
    }
    return id;
  });

  activeSlot.cards = encodedDeck;
  state.customDeck = activeSlot.cards;
  state.useCustomDeck = encodedDeck.length >= 15;
  saveState();
  renderDeckBuilder();

  // Summarize balanced composition & synergy for the player
  const builtCards = builtIds.map(id => cardPool.find(c => c.id === id)).filter(Boolean);
  const stCnt = builtCards.filter(c => !String(c.type || '').includes('Monster')).length;
  const lowCnt = builtCards.filter(c => String(c.type || '').includes('Monster') && (Number(c.level) || 4) <= 4).length;
  const midCnt = builtCards.filter(c => String(c.type || '').includes('Monster') && (Number(c.level) || 4) >= 5 && (Number(c.level) || 4) <= 6).length;
  const highCnt = builtCards.filter(c => String(c.type || '').includes('Monster') && (Number(c.level) || 4) >= 7).length;
  const equipCnt = typeof EQUIP_SPELL_RULES !== 'undefined' ? builtCards.filter(c => EQUIP_SPELL_RULES[c.id]).length : 0;
  const fieldCnt = typeof FIELD_SPELL_RULES !== 'undefined' ? builtCards.filter(c => FIELD_SPELL_RULES[c.id]).length : 0;
  const finalDP = getDeckPower(builtCards);
  const dpNote = maxDP > 0
    ? (finalDP <= maxDP ? `✓ Dentro do limite (${finalDP.toLocaleString('pt-BR')} / ${maxDP.toLocaleString('pt-BR')} DP)` : `⚠ Mínimo possível com suas cartas: ${finalDP.toLocaleString('pt-BR')} DP`)
    : `Poder Total: ${finalDP.toLocaleString('pt-BR')} DP`;

  showFmDialog(
    '⚡ DECK COM SINERGIA MONTADO!',
    `${builtIds.length} cartas • ${dpNote}\n\n• Rápidos (★1–4): ${lowCnt} | Médios (★5–6): ${midCnt} | Chefes (★7+): ${highCnt}\n• Magias/Armadilhas: ${stCnt} (${fieldCnt} Campo • ${equipCnt} Equips compatíveis)\n• Versões Gold/Foil/Holo equipadas automaticamente!`,
    { titleColor: '#4ade80' }
  );
}

function renderArenaChallenges() {
  sanitizeCustomDeck();
  const listEl = document.getElementById('arena-challenges-list');
  if (!listEl) return;

  listEl.innerHTML = ARENA_CHALLENGES.map(ch => {
    const cleared = Boolean(state.challengeFirstClear && state.challengeFirstClear[ch.id]);
    const check = state.useCustomDeck
      ? evaluateDeckForChallenge(ch, state.customDeck)
      : { ok: false, reasons: ['Ative um Deck Custom (15–30 cartas) em 🃏 Decks'] };
    const rewardLabel = cleared
      ? 'Revanche: +220 G'
      : `1ª Vitória: +${ch.rewardGold} G + 🎁 ${ch.rewardPacks} Booster${ch.rewardPacks > 1 ? 's' : ''}`;

    return `
      <div class="${check.ok ? 'fm-window-lapis' : 'fm-window'}" style="padding:8px 10px; display:flex; flex-direction:column; gap:5px;">
        <div style="display:flex; align-items:flex-start; justify-content:space-between; gap:8px;">
          <div style="min-width:0;">
            <div class="font-cinzel" style="font-size:12px; font-weight:800; color:${cleared ? '#4ade80' : 'var(--gold-bright)'};">
              ${ch.icon} ${escapeHtml(ch.name)} ${cleared ? '✓' : ''}
            </div>
            <div style="font-size:10.5px; color:var(--text-parchment);">${escapeHtml(ch.desc)}</div>
            <div class="tabular" style="font-size:9.5px; color:var(--text-muted); margin-top:2px;">
              LP ${ch.lp.toLocaleString('pt-BR')} • <strong style="color:#fde047;">${rewardLabel}</strong>
            </div>
          </div>
          <button type="button" class="${check.ok ? 'fm-btn-gold' : 'fm-btn'} start-challenge-btn" data-challenge-id="${ch.id}" style="padding:6px 9px; font-size:9.5px; flex-shrink:0;">
            DESAFIAR
          </button>
        </div>
        <div style="font-size:9.5px; font-weight:700; color:${check.ok ? '#4ade80' : '#fca5a5'};">
          ${check.ok ? `✓ Deck pronto (${check.power.toLocaleString('pt-BR')} / ${ch.maxDeckPower.toLocaleString('pt-BR')} DP)` : `✗ ${escapeHtml(check.reasons.join(' • '))}`}
        </div>
      </div>
    `;
  }).join('');
}

function renderArenaHub() {
  document.body.classList.remove('in-duel');
  document.getElementById('arena-duel-screen').style.display = 'none';
  document.getElementById('arena-energy-bar').style.display = 'flex';
  updateEnergyDisplays();
  if (activeArenaTab === 'deck') activeArenaTab = 'campaign';

  document.getElementById('arena-panel-campaign').style.display = activeArenaTab === 'campaign' ? 'flex' : 'none';
  document.getElementById('arena-panel-challenges').style.display = activeArenaTab === 'challenges' ? 'flex' : 'none';
  document.getElementById('arena-panel-ranked').style.display = activeArenaTab === 'ranked' ? 'flex' : 'none';
  document.getElementById('arena-panel-pvp').style.display = activeArenaTab === 'pvp' ? 'flex' : 'none';
  document.getElementById('arena-panel-quiz').style.display = activeArenaTab === 'quiz' ? 'flex' : 'none';

  document.getElementById('arena-tab-campaign').className = activeArenaTab === 'campaign' ? 'fm-btn-gold' : 'fm-btn';
  document.getElementById('arena-tab-challenges').className = activeArenaTab === 'challenges' ? 'fm-btn-gold' : 'fm-btn';
  document.getElementById('arena-tab-ranked').className = activeArenaTab === 'ranked' ? 'fm-btn-gold' : 'fm-btn';
  document.getElementById('arena-tab-pvp').className = activeArenaTab === 'pvp' ? 'fm-btn-gold' : 'fm-btn';
  document.getElementById('arena-tab-quiz').className = activeArenaTab === 'quiz' ? 'fm-btn-gold' : 'fm-btn';

  if (activeArenaTab === 'campaign') {
    document.getElementById('campaign-boss-list').innerHTML = CAMPAIGN_BOSSES.map(b => {
      const unlocked = b.id <= state.campaignUnlocked;
      const cleared = Boolean(state.campaignFirstClear && state.campaignFirstClear[b.id]) || b.id < state.campaignUnlocked || (b.id === CAMPAIGN_BOSSES.length - 1 && state.campaignClearedFinal);
      const rematchGold = Math.min(400, Math.round(b.reward * 0.25) + 120);
      const rewardLabel = cleared
        ? `Revanche: +${rematchGold} G • 40% Drop`
        : `1ª Vitória: +${b.reward} G + Carta`;
      const powerTag = cleared
        ? `<span style="color:#4ade80;">Deck Livre ✓</span>`
        : `<span style="color:#7dd3fc;">Máx. ${(b.maxDeckPower || 5000).toLocaleString('pt-BR')} DP</span>`;
      const portraitHtml = b.portrait
        ? `<img src="${b.portrait}" alt="${escapeHtml(b.name)}" draggable="false" style="width:48px; height:48px; object-fit:cover; object-position:top center; flex-shrink:0; background:radial-gradient(circle at 50% 35%, #233769, #080d1c); border-top:2px solid #d8bc74; border-left:2px solid #ba9848; border-right:2px solid #4e3914; border-bottom:2px solid #36250a; box-shadow:0 0 0 1px #05070e; ${unlocked ? '' : 'filter:grayscale(0.9) brightness(0.6);'}" />`
        : '';
      return `
        <div class="fm-window${unlocked ? '-lapis' : ''}" style="padding:7px 9px; display:flex; align-items:center; justify-content:space-between; gap:8px; opacity:${unlocked ? '1' : '0.58'};">
          <div style="display:flex; align-items:center; gap:9px; min-width:0; flex:1;">
            ${portraitHtml}
            <div style="min-width:0;">
              <div class="font-cinzel" style="font-size:12px; font-weight:800; color:${cleared ? '#4ade80' : 'var(--gold-bright)'}; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">
                ${b.id + 1}. ${escapeHtml(b.name)} ${cleared ? '✓' : ''}
              </div>
              <div class="tabular" style="font-size:10px; color:var(--text-muted);">
                ${escapeHtml(b.title)} • LP ${b.lp.toLocaleString('pt-BR')} • ${powerTag}
              </div>
              <div class="tabular" style="font-size:9.5px; color:var(--text-muted);">
                ${rewardLabel}
              </div>
            </div>
          </div>
          <button type="button" class="${unlocked ? 'fm-btn-gold' : 'fm-btn'} start-boss-btn" data-boss-id="${b.id}" style="padding:6px 10px; font-size:10px;" ${unlocked ? '' : 'disabled'}>
            ${unlocked ? 'DUELAR' : 'BLOQUEADO'}
          </button>
        </div>
      `;
    }).join('');
  } else if (activeArenaTab === 'challenges') {
    renderArenaChallenges();
  } else if (activeArenaTab === 'ranked') {
    document.getElementById('ranked-tier-name').textContent = RANKED_TIERS[state.rankedTierIdx] || 'MADEIRA';
    document.getElementById('ranked-win-streak').textContent = `${state.rankedWinStreak} / 5`;
    document.getElementById('ranked-loss-streak').textContent = `${state.rankedLossStreak} / 3`;
  } else if (activeArenaTab === 'quiz') {
    loadNextQuizQuestion();
  }
}

let currentQuizAnswerId = null;
let quizLocked = false;

function updateQuizBadges() {
  if (state.quizDate !== getTodayStr()) {
    state.quizDate = getTodayStr();
    state.quizLeftToday = 10;
    saveState();
  }
  const dailyEl = document.getElementById('quiz-daily-badge');
  const streakEl = document.getElementById('quiz-streak-text');
  if (dailyEl) {
    dailyEl.textContent = `${state.quizLeftToday} / 10 hoje`;
    dailyEl.style.color = state.quizLeftToday > 0 ? '#86efac' : '#f87171';
  }
  if (streakEl) {
    streakEl.textContent = `${state.quizStreak || 0} / 10`;
  }
}

function loadNextQuizQuestion() {
  updateQuizBadges();
  quizLocked = false;
  const fb = document.getElementById('quiz-feedback');
  if (state.quizLeftToday <= 0) {
    fb.textContent = 'Limite diário atingido (10/10). Volte amanhã!';
    fb.style.color = '#fde047';
    document.getElementById('quiz-options-grid').innerHTML = `
      <div class="fm-window" style="grid-column:1 / -1; padding:12px; text-align:center; font-size:11px; color:var(--text-muted);">
        Você completou as 10 perguntas gratuitas de hoje.
      </div>
    `;
    return;
  }
  fb.textContent = '';
  const monsters = cardPool.filter(c => c.id);
  const shuffled = [...monsters].sort(() => Math.random() - 0.5);
  const choices = shuffled.slice(0, 4);
  const target = choices[Math.floor(Math.random() * choices.length)];
  currentQuizAnswerId = target.id;

  document.getElementById('quiz-card-img').src = getCardArtUrl(target.id);
  document.getElementById('quiz-options-grid').innerHTML = choices.map(ch => `
    <button type="button" class="fm-btn quiz-choice-btn" data-choice-id="${ch.id}" style="padding:9px 6px; font-size:11px; line-height:1.2; min-height:44px;">
      ${escapeHtml(ch.name)}
    </button>
  `).join('');
}

function resolveDeckCard(reqCard) {
  let found = cardPool.find(c => c.id === reqCard.id);
  if (!found) {
    const norm = reqCard.name.toLowerCase();
    found = cardPool.find(c => c.name.toLowerCase() === norm || c.name.toLowerCase().startsWith(norm));
  }
  return found || { id: reqCard.id, name: reqCard.name, set: 'FM1', num: 1, rarity: 'Ultra Rara' };
}

function isCharacterDeckReady(deck) {
  if (state.deckCompletions[deck.id]) return false;
  return deck.cards.every(req => {
    const card = resolveDeckCard(req);
    return (state.owned[card.id] || 0) >= 1;
  });
}

function getPrestigeProgressValues() {
  const uniquePool = [];
  const seenPrestigeIds = new Set();
  for (const c of cardPool) {
    if (!seenPrestigeIds.has(c.id)) {
      seenPrestigeIds.add(c.id);
      uniquePool.push(c);
    }
  }
  const uniqueOwnedByRaces = (races) => uniquePool
    .filter(c => String(c.type || '').includes('Monster') && races.includes(String(c.race || '')) && (state.owned[c.id] || 0) > 0)
    .length;
  const uniqueOwnedByType = (kw) => uniquePool
    .filter(c => (c.type || '').includes(kw) && (state.owned[c.id] || 0) > 0)
    .length;

  const uniqueHolos = Object.keys(state.holos || {}).filter(k => (state.holos[k] || 0) > 0).length;
  const uniqueFoils = Object.keys(state.foils || {}).filter(k => (state.foils[k] || 0) > 0).length;
  const uniqueGolds = Object.keys(state.golds || {}).filter(k => (state.golds[k] || 0) > 0).length;
  const specialUniqueTotal = uniqueHolos + uniqueFoils + uniqueGolds;

  return {
    race_spellcaster:  uniqueOwnedByRaces(['Spellcaster']),
    race_warrior:      uniqueOwnedByRaces(['Warrior', 'Beast-Warrior']),
    race_dragon:       uniqueOwnedByRaces(['Dragon']),
    race_fiend:        uniqueOwnedByRaces(['Fiend']),
    race_beast:        uniqueOwnedByRaces(['Beast', 'Winged Beast']),
    race_machine:      uniqueOwnedByRaces(['Machine']),
    race_insect_plant: uniqueOwnedByRaces(['Insect', 'Plant']),
    race_aqua_fish:    uniqueOwnedByRaces(['Aqua', 'Fish', 'Sea Serpent']),
    race_zombie_rock:  uniqueOwnedByRaces(['Zombie', 'Rock']),
    type_spell:        uniqueOwnedByType('Spell'),
    type_trap:         uniqueOwnedByType('Trap'),
    special_fg:        specialUniqueTotal,
    duels_won:         state.stats.duelsWon || 0,
    packs_open:        state.stats.packsOpened || 0
  };
}

const TIER_LABELS = ['Bronze', 'Prata', 'Ouro', 'Faraó'];

function getAchievementsEvaluation() {
  const uniqueOwned = Object.keys(state.owned).filter(k => (state.owned[k] || 0) > 0).length;
  const seenSecretIds = new Set();
  const secretUnique = cardPool.filter(c => {
    if (c.rarity !== 'Secreta Rara' || seenSecretIds.has(c.id)) return false;
    seenSecretIds.add(c.id);
    return (state.owned[c.id] || 0) > 0;
  }).length;
  const holoUnique = Object.keys(state.holos || {}).filter(k => (state.holos[k] || 0) > 0).length;
  const foilUnique = Object.keys(state.foils || {}).filter(k => (state.foils[k] || 0) > 0).length;
  const holoFoilUnique = holoUnique + foilUnique;
  const goldUnique = Object.keys(state.golds || {}).filter(k => (state.golds[k] || 0) > 0).length;
  const bossesCleared = CAMPAIGN_BOSSES.filter(b =>
    Boolean(state.campaignFirstClear && state.campaignFirstClear[b.id]) ||
    b.id < state.campaignUnlocked ||
    (b.id === CAMPAIGN_BOSSES.length - 1 && state.campaignClearedFinal)
  ).length;

  const progressiveTracks = [
    {
      key: 'packs',
      icon: '✂️',
      baseTitle: 'Abridor de Pacotes',
      current: state.stats.packsOpened || 0,
      verb: (t) => `Abra ${t} pacote${t > 1 ? 's' : ''} no Templo.`,
      steps: [
        { id: 'primeiro_rasgo', tier: 'Bronze', target: 1,   reward: 150 },
        { id: 'packs_prata',    tier: 'Prata',  target: 15,  reward: 400 },
        { id: 'packs_ouro',     tier: 'Ouro',   target: 50,  reward: 900 },
        { id: 'packs_farao',    tier: 'Faraó',  target: 150, reward: 1800 }
      ]
    },
    {
      key: 'duels',
      icon: '⚔️',
      baseTitle: 'Duelista da Arena',
      current: state.stats.duelsWon || 0,
      verb: (t) => `Vença ${t} duelo${t > 1 ? 's' : ''} na Arena.`,
      steps: [
        { id: 'duelista_novato', tier: 'Bronze', target: 1,  reward: 200 },
        { id: 'campeao_arena',   tier: 'Prata',  target: 5,  reward: 450 },
        { id: 'duels_ouro',      tier: 'Ouro',   target: 25, reward: 1000 },
        { id: 'duels_farao',     tier: 'Faraó',  target: 75, reward: 2000 }
      ]
    },
    {
      key: 'campaign',
      icon: '🏛️',
      baseTitle: 'Conquistador da Campanha',
      current: bossesCleared,
      verb: (t) => `Derrote ${t} chefes diferentes na Campanha.`,
      steps: [
        { id: 'boss_bronze', tier: 'Bronze', target: 3,  reward: 250 },
        { id: 'boss_prata',  tier: 'Prata',  target: 8,  reward: 600 },
        { id: 'boss_ouro',   tier: 'Ouro',   target: 16, reward: 1500 }
      ]
    },
    {
      key: 'unique',
      icon: '📖',
      baseTitle: 'Arquivo do Faraó',
      current: uniqueOwned,
      verb: (t) => `Descubra ${t} cartas únicas na Coleção.`,
      steps: [
        { id: 'fichario_iniciado', tier: 'Bronze', target: 15,  reward: 200 },
        { id: 'arquivo_farao',     tier: 'Prata',  target: 60,  reward: 500 },
        { id: 'unique_ouro',       tier: 'Ouro',   target: 130, reward: 1000 },
        { id: 'unique_farao',      tier: 'Faraó',  target: 220, reward: 2000 }
      ]
    },
    {
      key: 'quiz',
      icon: '🧠',
      baseTitle: 'Oráculo do Quiz',
      current: state.stats.quizCorrect || 0,
      verb: (t) => `Acerte ${t} perguntas no Quiz de Nomes.`,
      steps: [
        { id: 'quiz_bronze', tier: 'Bronze', target: 5,   reward: 200 },
        { id: 'quiz_prata',  tier: 'Prata',  target: 25,  reward: 500 },
        { id: 'quiz_ouro',   tier: 'Ouro',   target: 100, reward: 1200 }
      ]
    },
    {
      key: 'fusion',
      icon: '⚗️',
      baseTitle: 'Alquimista da Fusão',
      current: state.stats.fusionsPerformed || 0,
      verb: (t) => `Realize ${t} fus${t > 1 ? 'ões' : 'ão'} no Laboratório.`,
      steps: [
        { id: 'fusion_bronze', tier: 'Bronze', target: 1,  reward: 200 },
        { id: 'fusion_prata',  tier: 'Prata',  target: 10, reward: 550 },
        { id: 'fusion_ouro',   tier: 'Ouro',   target: 30, reward: 1200 }
      ]
    },
    {
      key: 'secret',
      icon: '🔮',
      baseTitle: 'Raridade Secreta',
      current: secretUnique,
      verb: (t) => `Descubra ${t} carta${t > 1 ? 's' : ''} única${t > 1 ? 's' : ''} Secreta Rara.`,
      steps: [
        { id: 'raridade_secreta', tier: 'Bronze', target: 1, reward: 400 },
        { id: 'secret_prata',     tier: 'Prata',  target: 2, reward: 900 },
        { id: 'secret_ouro',      tier: 'Ouro',   target: 4, reward: 1600 }
      ]
    },
    {
      key: 'foil',
      icon: '🌟',
      baseTitle: 'Brilho do Milênio',
      current: holoFoilUnique,
      verb: (t) => `Descubra ${t} carta${t > 1 ? 's' : ''} única${t > 1 ? 's' : ''} edição Holo ou Foil.`,
      steps: [
        { id: 'brilho_milenio', tier: 'Bronze', target: 1,  reward: 300 },
        { id: 'foil_prata',     tier: 'Prata',  target: 5,  reward: 700 },
        { id: 'foil_ouro',      tier: 'Ouro',   target: 12, reward: 1500 }
      ]
    },
    {
      key: 'gold',
      icon: '👑',
      baseTitle: 'Sabedoria do Milênio',
      current: goldUnique,
      verb: (t) => `Descubra ${t} carta${t > 1 ? 's' : ''} única${t > 1 ? 's' : ''} edição Gold 24K.`,
      steps: [
        { id: 'sabedoria_milenio', tier: 'Bronze', target: 1, reward: 800 },
        { id: 'gold_ouro',         tier: 'Ouro',   target: 2, reward: 2000 }
      ]
    }
  ];

  return progressiveTracks.map(track => {
    // Show the first unclaimed step; if all claimed, show the final step as completed+claimed
    let activeStepIdx = track.steps.findIndex(st => !state.claimedAchievements[st.id]);
    const allClaimed = activeStepIdx === -1;
    if (allClaimed) activeStepIdx = track.steps.length - 1;
    const step = track.steps[activeStepIdx];

    return {
      id: step.id,
      icon: track.icon,
      title: `${track.baseTitle} (${step.tier})`,
      tierIndex: activeStepIdx + 1,
      totalTiers: track.steps.length,
      desc: track.verb(step.target),
      reward: step.reward,
      current: Math.min(track.current, step.target),
      rawCurrent: track.current,
      target: step.target,
      completed: track.current >= step.target,
      claimed: allClaimed
    };
  });
}

function updateTrophiesNotifications() {
  const achievements = getAchievementsEvaluation();
  const claimableGoals = achievements.filter(a => a.completed && !a.claimed).length;
  const sealableDecks = CHARACTER_DECKS.filter(d => isCharacterDeckReady(d)).length;
  const totalReady = claimableGoals + sealableDecks;

  const navBadge = document.getElementById('nav-trophies-badge');
  if (navBadge) {
    if (totalReady > 0) {
      navBadge.style.display = 'block';
      navBadge.textContent = totalReady;
    } else {
      navBadge.style.display = 'none';
    }
  }

  const decksDot = document.getElementById('subtab-decks-dot');
  if (decksDot) decksDot.style.display = sealableDecks > 0 ? 'inline' : 'none';

  const goalsDot = document.getElementById('subtab-goals-dot');
  if (goalsDot) goalsDot.style.display = claimableGoals > 0 ? 'inline' : 'none';
}

function renderTrophies() {
  updateTrophiesNotifications();

  document.getElementById('trophies-tab-decks').className = activeTrophiesSubtab === 'decks' ? 'fm-btn-gold' : 'fm-btn';
  document.getElementById('trophies-tab-prestige').className = activeTrophiesSubtab === 'prestige' ? 'fm-btn-gold' : 'fm-btn';
  document.getElementById('trophies-tab-goals').className = activeTrophiesSubtab === 'goals' ? 'fm-btn-gold' : 'fm-btn';

  document.getElementById('trophies-panel-decks').style.display = activeTrophiesSubtab === 'decks' ? 'flex' : 'none';
  document.getElementById('trophies-panel-prestige').style.display = activeTrophiesSubtab === 'prestige' ? 'flex' : 'none';
  document.getElementById('trophies-panel-goals').style.display = activeTrophiesSubtab === 'goals' ? 'flex' : 'none';

  const sealedCount = CHARACTER_DECKS.filter(d => Boolean(state.deckCompletions[d.id])).length;
  const claimedTiersCount = Object.keys(state.claimedAchievements).filter(k => state.claimedAchievements[k]).length;
  document.getElementById('trophies-header-summary').textContent = `🏆 ${sealedCount}/${CHARACTER_DECKS.length} Baralhos • ${claimedTiersCount} Metas`;

  if (activeTrophiesSubtab === 'decks') {
    document.getElementById('trophies-panel-decks').innerHTML = CHARACTER_DECKS.map(deck => {
      const isSealed = Boolean(state.deckCompletions[deck.id]);
      let ownedInDeck = 0;
      const thumbsHtml = deck.cards.map(req => {
        const card = resolveDeckCard(req);
        const cnt = state.owned[card.id] || 0;
        const hasOne = isSealed || cnt >= 1;
        if (hasOne) ownedInDeck++;
        return `
          <div class="deck-mini-card ${hasOne ? 'owned' : 'missing'}" data-inspect-deck-card="${card.id}">
            <img src="${getCardArtUrl(card.id)}" alt="${escapeHtml(req.name)}" style="width:36px; height:36px; max-width:100%; object-fit:cover; display:block; border:1px solid ${hasOne ? 'var(--gold-mid)' : 'rgba(156,114,36,0.2)'};" />
            <div style="font-size:6.8px; font-weight:700; line-height:1.1; color:${hasOne ? '#fef08a' : 'var(--text-muted)'}; width:100%; text-align:center; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; margin-top:2px;">
              ${escapeHtml(req.name)}
            </div>
            <div class="tabular" style="font-size:7px; font-weight:800; line-height:1.1; color:${hasOne ? '#4ade80' : '#f87171'};">
              ${isSealed ? '✓' : (cnt >= 1 ? `x${cnt}` : '0/1')}
            </div>
          </div>
        `;
      }).join('');

      const ready = !isSealed && ownedInDeck === deck.cards.length;
      return `
        <div class="${(ready || isSealed) ? 'fm-window-lapis' : 'fm-window'}" style="padding:8px 9px; display:flex; flex-direction:column; gap:7px;">
          <div style="display:flex; align-items:flex-start; justify-content:space-between; gap:6px;">
            <div>
              <div class="font-cinzel" style="font-size:12.5px; font-weight:900; color:${isSealed ? '#86efac' : 'var(--gold-bright)'};">
                ${escapeHtml(deck.character)} ${isSealed ? '✓' : ''}
              </div>
              <div style="font-size:10px; color:var(--text-muted);">
                ${escapeHtml(deck.title)} • <strong style="color:#fde047;">🎁 +${deck.rewardPacks} Boosters</strong>
              </div>
            </div>
            <div class="fm-window tabular" style="padding:2px 7px; font-size:10px; font-weight:900; color:${isSealed ? '#4ade80' : 'var(--text-muted)'}; flex-shrink:0;">
              ${isSealed ? '🏆 SELADO' : `${ownedInDeck}/15`}
            </div>
          </div>

          <div class="deck-mini-strip">
            ${thumbsHtml}
          </div>

          <div style="display:flex; align-items:center; justify-content:space-between; gap:8px;">
            <span class="tabular" style="font-size:10px; font-weight:700; color:${(ready || isSealed) ? '#4ade80' : 'var(--text-muted)'};">
              ${isSealed ? 'Baralho completo selado permanentemente' : `Cartas prontas: ${ownedInDeck} / ${deck.cards.length}`}
            </span>
            ${isSealed ? `
              <span class="font-cinzel" style="padding:5px 10px; font-size:10px; font-weight:900; color:#86efac; border:1px solid rgba(74,222,128,0.45); background:rgba(6,95,70,0.3);">
                SELADO ✓
              </span>
            ` : `
              <button type="button" class="${ready ? 'fm-btn-gold' : 'fm-btn'} seal-deck-btn" data-deck-id="${deck.id}" style="padding:6px 10px; font-size:10px;" ${ready ? '' : 'disabled'}>
                SELAR (+${deck.rewardPacks} BOOSTERS)
              </button>
            `}
          </div>
        </div>
      `;
    }).join('');
  } else if (activeTrophiesSubtab === 'prestige') {
    const vals = getPrestigeProgressValues();
    document.getElementById('trophies-panel-prestige').innerHTML = PRESTIGE_MILESTONES.map(m => {
      const val = vals[m.id] || 0;
      const [t1, t2, t3, t4] = m.tiers;
      const hasBronze = val >= t1;
      const hasSilver = val >= t2;
      const hasGold   = val >= t3;
      const hasPharaoh = val >= t4;

      let nextTarget = t1;
      let currentTierTitle = 'Bronze';
      if (hasPharaoh) { nextTarget = t4; currentTierTitle = 'Faraó ✓'; }
      else if (hasGold) { nextTarget = t4; currentTierTitle = 'Faraó'; }
      else if (hasSilver) { nextTarget = t3; currentTierTitle = 'Ouro'; }
      else if (hasBronze) { nextTarget = t2; currentTierTitle = 'Prata'; }

      const pct = Math.min(100, (val / nextTarget) * 100);
      const rankText = hasPharaoh ? '👑 FARAÓ' : hasGold ? '🥇 OURO' : hasSilver ? '🥈 PRATA' : hasBronze ? '🥉 BRONZE' : 'EM PROGRESSO';

      return `
        <div class="${hasGold ? 'fm-window-lapis' : 'fm-window'}" style="padding:8px 9px; display:flex; flex-direction:column; gap:5px;">
          <div style="display:flex; align-items:center; justify-content:space-between; gap:6px;">
            <div style="display:flex; align-items:center; gap:6px; min-width:0;">
              <span style="font-size:16px;">${m.icon}</span>
              <div style="min-width:0;">
                <div class="font-cinzel" style="font-size:11px; font-weight:800; color:var(--gold-bright);">
                  ${escapeHtml(m.label)} — ${currentTierTitle}
                </div>
                <div style="font-size:10px; color:var(--text-muted);">
                  ${hasPharaoh ? `Marco máximo alcançado (${t4} ${m.unit})!` : `Objetivo atual: ${nextTarget} ${m.unit}`}
                </div>
              </div>
            </div>
            <div class="tabular" style="text-align:right; flex-shrink:0;">
              <div style="font-size:12px; font-weight:900; color:#fff;">${val} / ${nextTarget}</div>
              <div style="font-size:9px; font-weight:800; color:${hasPharaoh ? '#f472b6' : hasGold ? '#fde047' : hasSilver ? '#e2e8f0' : hasBronze ? '#fbbf24' : 'var(--text-muted)'};">${rankText}</div>
            </div>
          </div>

          <div style="width:100%; height:6px; background:#090705; border:1px solid rgba(156,114,36,0.45); overflow:hidden;">
            <div style="width:${pct.toFixed(1)}%; height:100%; background:linear-gradient(90deg, #b45309, #facc15, #fef08a);"></div>
          </div>

          <div class="tabular" style="display:grid; grid-template-columns:repeat(4, 1fr); gap:3px; text-align:center;">
            <div class="prestige-medal-pill ${hasBronze ? 'earned-bronze' : ''}">🥉 ${t1}</div>
            <div class="prestige-medal-pill ${hasSilver ? 'earned-silver' : ''}">🥈 ${t2}</div>
            <div class="prestige-medal-pill ${hasGold ? 'earned-gold' : ''}">🥇 ${t3}</div>
            <div class="prestige-medal-pill ${hasPharaoh ? 'earned-gold' : ''}">👑 ${t4}</div>
          </div>
        </div>
      `;
    }).join('');
  } else if (activeTrophiesSubtab === 'goals') {
    const achievements = getAchievementsEvaluation();
    document.getElementById('trophies-panel-goals').innerHTML = achievements.map(ach => {
      const pct = Math.min(100, (ach.current / ach.target) * 100);
      const canClaim = ach.completed && !ach.claimed;

      return `
        <div class="${canClaim ? 'fm-window-lapis' : 'fm-window'}" style="padding:8px 9px; display:flex; flex-direction:column; gap:6px; opacity:${ach.claimed ? '0.78' : '1'};">
          <div style="display:flex; align-items:center; justify-content:space-between; gap:8px;">
            <div style="display:flex; align-items:center; gap:7px; min-width:0;">
              <span style="font-size:18px; flex-shrink:0;">${ach.icon}</span>
              <div style="min-width:0;">
                <div class="font-cinzel" style="font-size:11.5px; font-weight:900; color:${ach.claimed ? '#86efac' : 'var(--gold-bright)'};">
                  ${escapeHtml(ach.title)} <span style="font-size:9px; color:var(--text-muted);">[${ach.tierIndex}/${ach.totalTiers}]</span> ${ach.claimed ? '✓' : ''}
                </div>
                <div style="font-size:10.5px; color:var(--text-muted); line-height:1.25;">
                  ${escapeHtml(ach.desc)}
                </div>
              </div>
            </div>
            <div class="tabular" style="font-size:11px; font-weight:900; color:#fde047; flex-shrink:0;">
              +${ach.reward.toLocaleString('pt-BR')} G
            </div>
          </div>

          <div style="display:flex; align-items:center; gap:8px;">
            <div style="flex:1; height:7px; background:#090705; border:1px solid rgba(156,114,36,0.45); overflow:hidden;">
              <div style="width:${pct.toFixed(1)}%; height:100%; background:${ach.claimed ? '#22c55e' : 'linear-gradient(90deg, #d97706, #fde047)'};"></div>
            </div>
            <span class="tabular" style="font-size:10px; font-weight:800; color:var(--text-parchment); min-width:52px; text-align:right;">
              ${ach.current} / ${ach.target}
            </span>
            ${ach.claimed ? `
              <span class="font-cinzel" style="padding:5px 8px; font-size:9.5px; font-weight:800; color:#86efac; border:1px solid rgba(74,222,128,0.4); background:rgba(6,95,70,0.28);">
                MÁXIMO ✓
              </span>
            ` : `
              <button type="button" class="${canClaim ? 'fm-btn-gold' : 'fm-btn'} claim-achievement-btn" data-ach-id="${ach.id}" style="padding:5px 10px; font-size:10px;" ${canClaim ? '' : 'disabled'}>
                ${canClaim ? 'RESGATAR' : 'BLOQUEADO'}
              </button>
            `}
          </div>
        </div>
      `;
    }).join('');
  }
}

function renderStatsModal() {
  const uniqueOwned = Object.keys(state.owned).filter(k => state.owned[k] > 0).length;
  const totalUniqueCards = new Set(cardPool.map(c => c.id)).size;
  const totalSeals = CHARACTER_DECKS.filter(d => Boolean(state.deckCompletions[d.id])).length;
  const claimedCount = Object.keys(state.claimedAchievements).filter(k => state.claimedAchievements[k]).length;
  const items = [
    { label: 'Pacotes Abertos', val: state.stats.packsOpened },
    { label: 'Pacotes Grátis', val: state.stats.freePacksOpened },
    { label: 'Cartas Únicas', val: `${uniqueOwned} / ${totalUniqueCards}` },
    { label: 'Cartas Retiradas', val: state.stats.cardsPulled },
    { label: 'Edições Holo (H)', val: state.stats.holosPulled || 0 },
    { label: 'Edições Foil (F)', val: state.stats.foilsPulled },
    { label: 'Edições Gold (G)', val: state.stats.goldsPulled },
    { label: 'Repetidas Vendidas', val: state.stats.dupsSold },
    { label: 'Acertos no Quiz', val: state.stats.quizCorrect },
    { label: 'Duelos Vencidos', val: state.stats.duelsWon },
    { label: 'Duelos Perdidos', val: state.stats.duelsLost },
    { label: 'Baralhos Selados', val: `${totalSeals} / ${CHARACTER_DECKS.length}` },
    { label: 'Metas Resgatadas', val: `${claimedCount}` }
  ];
  document.getElementById('stats-content-grid').innerHTML = items.map(it => `
    <div class="fm-window-lapis" style="padding:6px 8px;">
      <div style="font-size:10px; color:var(--text-muted);">${it.label}</div>
      <div style="font-size:14px; font-weight:900; color:var(--gold-bright);">${it.val}</div>
    </div>
  `).join('');
}

function renderAllViews() {
  updateHUD();
  renderTemple();
  renderCollection();
  renderShop();
  if (document.getElementById('view-trophies').classList.contains('active')) {
    renderTrophies();
  }
  if (document.getElementById('view-deck').classList.contains('active')) {
    renderDeckBuilder();
  }
}
