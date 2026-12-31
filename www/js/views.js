'use strict';

function updateHUD() {
  updateEnergyDisplays();
  document.getElementById('hud-coins').textContent = state.coins.toLocaleString('pt-BR');
  const fragEl = document.getElementById('hud-fragments');
  if (fragEl) fragEl.textContent = Math.max(0, Number(state.fusionDust) || 0).toLocaleString('pt-BR');

  const trigger = document.getElementById('hud-profile-trigger');
  const loginBtnView = document.getElementById('hud-login-btn-view');
  const loggedView = document.getElementById('hud-logged-view');
  const isLogged = Boolean(state.loggedIn);

  if (trigger) {
    trigger.classList.toggle('is-logged-in', isLogged);
    trigger.classList.toggle('is-logged-out', !isLogged);
  }
  if (loginBtnView) loginBtnView.style.display = isLogged ? 'none' : 'inline-flex';
  if (loggedView) loggedView.style.display = isLogged ? 'flex' : 'none';

  const userTag = document.getElementById('hud-user-tag');
  if (userTag) userTag.textContent = state.username || 'Duelista';

  const lvl = typeof getDuelistLevelInfo === 'function' ? getDuelistLevelInfo(state.duelistXp) : { level: 1, pct: 0 };
  const lvlBadge = document.getElementById('hud-lvl-badge');
  const xpFill = document.getElementById('hud-xp-fill');
  const xpPct = document.getElementById('hud-xp-pct');
  if (lvlBadge) lvlBadge.textContent = `NV. ${lvl.level}`;
  if (xpFill) xpFill.style.width = `${lvl.pct}%`;
  if (xpPct) xpPct.textContent = `${lvl.pct}%`;

  const hudAvatar = document.getElementById('hud-profile-avatar');
  if (hudAvatar) {
    hudAvatar.src = (isLogged && state.avatar) ? state.avatar : 'assets/bosses/boss_4.png';
    hudAvatar.style.objectFit = 'cover';
    hudAvatar.style.objectPosition = 'top center';
    hudAvatar.style.border = '1px solid #f3c85c';
    hudAvatar.style.background = '#090f20';
  }

  const freeLeft = typeof getFreePacksLeft === 'function' ? getFreePacksLeft() : Math.max(0, Number(state.freePacksLeft) || 0);
  const maxFree = typeof FREE_PACK_MAX !== 'undefined' ? FREE_PACK_MAX : 4;
  const freeLabelEl = document.getElementById('temple-free-packs-label');
  if (freeLabelEl) {
    freeLabelEl.textContent = `${freeLeft}/${maxFree}`;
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
    const unitCost = typeof BOOSTER_GOLD_COST !== 'undefined' ? BOOSTER_GOLD_COST : 400;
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

  // Fragmentos do Milênio -> Boosters exchange buttons (liberado no Nv. 20)
  const dustUnit = typeof BOOSTER_DUST_COST !== 'undefined' ? BOOSTER_DUST_COST : 300;
  const dustBal = Math.max(0, Number(state.fusionDust) || 0);
  const minDustLvl = typeof BOOSTER_DUST_UNLOCK_LEVEL !== 'undefined' ? BOOSTER_DUST_UNLOCK_LEVEL : 20;
  const dustPackUnlocked = lvl.level >= minDustLvl;
  [
    { id: 'btn-buy-pack-dust-1', subId: 'btn-buy-pack-dust-1-sub', qty: 1 },
    { id: 'btn-buy-pack-dust-5', subId: 'btn-buy-pack-dust-5-sub', qty: 5 }
  ].forEach(({ id, subId, qty }) => {
    const btn = document.getElementById(id);
    const sub = document.getElementById(subId);
    if (!btn || !sub) return;
    if (!dustPackUnlocked) {
      btn.disabled = true;
      btn.title = `Disponível a partir do Nível ${minDustLvl}`;
      sub.textContent = `🔒 NV. ${minDustLvl}`;
      sub.style.color = '#94a3b8';
    } else {
      const cost = qty * dustUnit;
      btn.title = '';
      btn.disabled = dustBal < cost;
      sub.textContent = `${cost.toLocaleString('pt-BR')} FRAG.`;
      sub.style.color = dustBal >= cost ? '#f5d0fe' : '#94a3b8';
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
  const dupBadgeEl = document.getElementById('dup-total-badge');
  if (dupBadgeEl) dupBadgeEl.textContent = dupCount.toLocaleString('pt-BR');

  updateTrophiesNotifications();
  renderPalaceHub();
}

let currentMainScreen = 'hub';
let previousMainScreen = 'hub';
let activePalaceRoom = null;
let selectedCityBuilding = 'arena';
let openCityDrawerKey = null;

const PALACE_ROOM_SUBTABS = {
  arena_campaign: [
    { key: 'arena:campaign', label: 'TORNEIO' },
    { key: 'arena:deck',     label: '🃏 MEUS DECKS' }
  ],
  arena_ranked: [
    { key: 'arena:ranked',   label: 'RANQUEADA' },
    { key: 'arena:deck',     label: '🃏 MEUS DECKS' }
  ],
  bazar: [],
  cafe_duels: [
    { key: 'cafe:training',    label: 'TREINAMENTO' },
    { key: 'cafe:pvp',         label: 'DUELO PRIVADO' },
    { key: 'cafe:deck',        label: '🃏 MEUS DECKS' }
  ],
  cafe_lounge: [
    { key: 'cafe:trade',       label: 'TROCA' },
    { key: 'cafe:deck',        label: '🃏 MEUS DECKS' }
  ],
  palace: []
};

const CITY_BUILDINGS_META = {
  arena: {
    title: 'ARENA DE DUELOS',
    idleSub: 'Campanha • Meus Decks • Ranqueada • PvP',
    direct: false
  },
  shrine: {
    title: 'MONUMENTO',
    idleSub: 'Boosters Vol. 1 & 2 • 4 pacotes grátis por dia',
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
  shop:    { zx: '26%', zy: '55%', backLabel: 'LOJA' },
  club:    { zx: '78%', zy: '56%', backLabel: 'CAFÉ' },
  museum:  { zx: '28%', zy: '27%', backLabel: 'MUSEU' },
  stadium: { zx: '50%', zy: '78%', backLabel: 'ARENA' }
};

const MILLENNIUM_RELICS = [
  { id: 'scale',    name: 'Balança do Milênio', img: 'assets/icons/relic_scale.png',    icon: 'assets/icons/relic_scale.png',    bossId: 4,  bossName: 'Bandit Keith' },
  { id: 'key',      name: 'Chave do Milênio',   img: 'assets/icons/relic_key.png',      icon: 'assets/icons/relic_key.png',      bossId: 5,  bossName: 'Shadi' },
  { id: 'ring',     name: 'Anel do Milênio',    img: 'assets/icons/relic_ring.png',     icon: 'assets/icons/relic_ring.png',     bossId: 6,  bossName: 'Yami Bakura' },
  { id: 'necklace', name: 'Colar do Milênio',   img: 'assets/icons/relic_necklace.png', icon: 'assets/icons/relic_necklace.png', bossId: 7,  bossName: 'Isis' },
  { id: 'eye',      name: 'Olho do Milênio',    img: 'assets/icons/relic_eye.png',      icon: 'assets/icons/relic_eye.png',      bossId: 8,  bossName: 'Maximillion Pegasus' },
  { id: 'rod',      name: 'Cetro do Milênio',   img: 'assets/icons/relic_rod.png',      icon: 'assets/icons/relic_rod.png',      bossId: 9,  bossName: 'Seto Kaiba' },
  { id: 'puzzle',   name: 'Enigma do Milênio',  img: 'assets/icons/relic_puzzle.png',   icon: 'assets/icons/relic_puzzle.png',   bossId: 10, bossName: 'Yami Yugi' }
];

const RANK_EMBLEM_THEMES = [
  { name: 'BRONZE',  c1: '#d98a4e', c2: '#7c3f18', stroke: '#f4b986', gem: '#fb923c', glyph: 'I' },
  { name: 'PRATA',   c1: '#cbd5e1', c2: '#475569', stroke: '#f8fafc', gem: '#93c5fd', glyph: 'II' },
  { name: 'OURO',    c1: '#facc15', c2: '#92400e', stroke: '#fef08a', gem: '#fde047', glyph: '★' },
  { name: 'DIAMANTE',c1: '#38bdf8', c2: '#1e3a8a', stroke: '#bae6fd', gem: '#e0f2fe', glyph: '◆' },
  { name: 'ESMERALDA',c1:'#34d399', c2: '#065f46', stroke: '#a7f3d0', gem: '#6ee7b7', glyph: '❖' },
  { name: 'CAMPEÃO', c1: '#f43f5e', c2: '#7f1d1d', stroke: '#fde047', gem: '#facc15', glyph: '♛', crown: true },
  { name: 'LENDA',   c1: '#a855f7', c2: '#3b0764', stroke: '#fde047', gem: '#f0abfc', glyph: '✦', wings: true },
  { name: 'MESTRE',  c1: '#fbbf24', c2: '#1e1b4b', stroke: '#fef08a', gem: '#38bdf8', glyph: '👑', wings: true, crown: true }
];

function buildRankEmblemSVG(tierIdx, size = 64) {
  const idx = Math.max(0, Math.min(RANK_EMBLEM_THEMES.length - 1, Number(tierIdx) || 0));
  const t = RANK_EMBLEM_THEMES[idx];
  const gid = `rkGrad_${idx}_${size}`;
  const wingsSvg = t.wings
    ? `<path d="M12 42 L2 28 L18 32 Z M68 42 L78 28 L62 32 Z" fill="${t.stroke}" opacity="0.85"/>`
    : '';
  const crownSvg = t.crown
    ? `<path d="M27 16 L33 8 L40 14 L47 8 L53 16 Z" fill="#fde047" stroke="#78350f" stroke-width="1.4"/>`
    : '';
  return `<svg width="${size}" height="${size}" viewBox="0 0 80 80" style="display:inline-block; vertical-align:middle; filter:drop-shadow(0 4px 10px rgba(0,0,0,0.55));">
    <defs>
      <linearGradient id="${gid}" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="${t.c1}"/>
        <stop offset="100%" stop-color="${t.c2}"/>
      </linearGradient>
    </defs>
    ${wingsSvg}
    ${crownSvg}
    <polygon points="40,14 64,25 60,55 40,70 20,55 16,25" fill="url(#${gid})" stroke="${t.stroke}" stroke-width="2.6" stroke-linejoin="round"/>
    <polygon points="40,21 57,29 54,51 40,62 26,51 23,29" fill="rgba(5,10,24,0.42)" stroke="${t.stroke}" stroke-width="1" opacity="0.9"/>
    <text x="40" y="47" text-anchor="middle" fill="${t.gem}" font-family="Cinzel, serif" font-size="${idx === 7 ? '18' : '20'}" font-weight="900">${t.glyph}</text>
  </svg>`;
}

function showChampionTournamentInviteModal() {
  if (typeof showFmDialog !== 'function') return;
  showFmDialog(
    '👑 CONVITE OFICIAL · SETO KAIBA',
    '“Então você finalmente alcançou o ranque CAMPEÃO... Nada mal.\n\nComo presidente da KaibaCorp, convoco você oficialmente para o TORNEIO MUNDIAL na Arena! Sem limite de DP e sem custo de Energia — venha provar se merece enfrentar os melhores do planeta!”',
    { titleColor: '#fde047' }
  );
}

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

  // Option B (Pintura Guache) is now pre-baked directly into all map & interior assets for instant mobile load.

  const NS = 'http://www.w3.org/2000/svg';
  const mk = (tag, a, p) => {
    if (!p) return null;
    const n = document.createElementNS(NS, tag);
    for (const k in a) n.setAttribute(k, a[k]);
    p.appendChild(n);
    return n;
  };

  const waterTurb  = document.getElementById('modern-water-turb');
  const waterTurb2 = document.getElementById('modern-water-turb2');
  const starsLayer = document.getElementById('modern-stars-layer');
  const cloudsLayer = document.getElementById('modern-clouds-layer');
  const shootLayer = document.getElementById('modern-shoot-layer');
  const birdsLayer = document.getElementById('modern-birds-layer');
  const fountainLayer = document.getElementById('modern-fountain-layer');
  const breezeLayer = document.getElementById('modern-breeze-layer');
  const steamLayer = document.getElementById('modern-steam-layer');
  const flashesLayer = document.getElementById('modern-flashes-layer');
  const glowShop = document.getElementById('modern-glow-shop');
  const glowCafe = document.getElementById('modern-glow-cafe');
  const holoL = document.getElementById('modern-holo-l');
  const holoR = document.getElementById('modern-holo-r');
  const holoLine = document.getElementById('modern-holo-line');
  const spot1 = document.getElementById('modern-spot-1');
  const spot2 = document.getElementById('modern-spot-2');
  const canvasBack = document.getElementById('modern-canvas-back');
  const canvasFront = document.getElementById('modern-canvas-front');
  if (!starsLayer || !fountainLayer || !canvasBack || !canvasFront) return;

  const ctxBack  = canvasBack.getContext('2d');
  const ctxFront = canvasFront.getContext('2d');

  // Load transparent sprite atlases
  const atlasCarsClean = new Image();
  atlasCarsClean.src = 'assets/sprites/atlas_cars_clean.png?v=1';
  const atlasCarsFans = new Image();
  atlasCarsFans.src = 'assets/sprites/atlas_cars_fans.png?v=2';
  const atlasNpcs = new Image();
  atlasNpcs.src = 'assets/sprites/atlas_npcs_8dir.png?v=1';

  const CAR_CELLS = [
    [[23,170,36,41],[79,170,54,41],[149,170,60,41],[227,170,54,41],[301,170,36,41],[364,170,55,41],[437,170,56,41],[507,170,47,41]],
    [[22,234,37,42],[77,234,60,42],[149,234,63,42],[225,234,56,42],[301,234,36,42],[360,234,59,42],[433,234,61,42],[507,234,47,42]],
    [[22,303,36,43],[77,303,60,43],[149,303,63,43],[225,303,57,43],[301,303,36,43],[359,303,60,43],[433,303,60,43],[507,303,47,43]],
    [[22,373,38,44],[78,373,55,44],[148,373,58,44],[227,373,53,44],[301,373,36,44],[364,373,55,44],[437,373,56,44],[507,373,47,44]],
    [[27,519,35,49],[83,519,54,49],[152,519,58,49],[228,519,50,49],[299,519,46,49],[365,519,53,49],[436,519,53,49],[508,519,43,49]],
    [[27,596,36,41],[83,596,55,41],[152,596,57,41],[229,596,51,41],[304,596,35,41],[364,596,50,41],[434,596,57,41],[507,596,44,41]],
    [[22,660,40,56],[83,660,55,56],[154,660,58,56],[231,660,48,56],[303,660,38,56],[366,660,55,56],[437,660,55,56],[509,660,45,56]],
    [[27,749,34,44],[85,749,51,44],[156,749,52,44],[230,749,48,44],[303,749,36,44],[369,749,49,44],[438,749,52,44],[508,749,44,44]]
  ];
  const FAN_CELLS = [
    [[22,585,26,56],[89,585,31,56],[160,585,51,56],[238,585,26,56],[315,585,28,56],[384,585,32,56],[447,585,41,56],[528,585,26,56]],
    [[21,644,27,55],[89,644,31,55],[161,644,48,55],[237,644,27,55],[315,644,29,55],[384,644,31,55],[443,644,45,55],[530,644,25,55]],
    [[22,704,26,56],[88,704,32,56],[162,704,49,56],[238,704,26,56],[315,704,24,56],[384,704,32,56],[440,704,48,56],[528,704,28,56]],
    [[22,769,26,56],[88,769,33,56],[161,769,49,56],[238,769,25,56],[314,769,29,56],[384,769,32,56],[441,769,47,56],[528,769,29,56]],
    [[22,831,26,58],[88,831,32,58],[162,831,48,58],[238,831,26,58],[314,831,27,58],[384,831,32,58],[443,831,45,58],[528,831,27,58]]
  ];
  const NPC_CELLS = [
    [[11,0,31,71],[82,0,32,71],[153,0,31,71],[225,0,31,71],[296,0,32,71],[368,0,31,71],[440,0,31,71],[512,0,31,71]],
    [[12,96,29,73],[84,96,27,73],[154,96,28,73],[228,96,27,73],[297,96,31,73],[370,96,27,73],[443,96,24,73],[513,96,30,73]],
    [[9,194,35,72],[82,194,32,72],[152,194,32,72],[225,194,32,72],[294,194,34,72],[367,194,32,72],[440,194,31,72],[511,194,33,72]],
    [[9,279,23,56],[84,279,22,56],[158,279,21,56],[231,279,21,56],[302,279,25,56],[376,279,22,56],[449,279,21,56],[521,279,23,56]],
    [[10,344,25,54],[85,344,24,54],[157,344,24,54],[229,344,24,54],[302,344,22,54],[375,344,24,54],[447,344,24,54],[520,344,24,54]],
    [[10,408,22,56],[85,408,20,56],[155,408,24,56],[231,408,21,56],[302,408,23,56],[376,408,23,56],[449,408,22,56],[520,408,24,56]],
    [[11,474,23,57],[85,474,22,57],[157,474,23,57],[231,474,20,57],[303,474,22,57],[376,474,23,57],[447,474,23,57],[520,474,23,57]],
    [[10,543,23,63],[85,543,22,63],[158,543,22,63],[231,543,23,63],[301,543,27,63],[374,543,23,63],[447,543,25,63],[521,543,22,63]]
  ];

  function lerpAngle(cur, target, maxStep) {
    const diff = ((target - cur + 540) % 360) - 180;
    return Math.abs(diff) <= maxStep ? target : cur + Math.sign(diff) * maxStep;
  }
  function prepPath(pts) {
    let total = 0;
    const segs = [];
    for (let i = 0; i < pts.length - 1; i++) {
      const dx = pts[i + 1][0] - pts[i][0], dy = pts[i + 1][1] - pts[i][1];
      const len = Math.hypot(dx, dy);
      if (len < 1) continue;
      segs.push({ x0: pts[i][0], y0: pts[i][1], dx, dy, len, start: total, ang: Math.atan2(dy, dx) * 180 / Math.PI });
      total += len;
    }
    return { segs, total };
  }
  function samplePath(path, dist) {
    const d = ((dist % path.total) + path.total) % path.total;
    for (const s of path.segs) {
      if (d <= s.start + s.len) {
        const f = (d - s.start) / s.len;
        return { x: s.x0 + s.dx * f, y: s.y0 + s.dy * f, ang: s.ang };
      }
    }
    const last = path.segs[path.segs.length - 1];
    return { x: last.x0 + last.dx, y: last.y0 + last.dy, ang: last.ang };
  }
  function pingPong(pts) { return prepPath(pts.concat(pts.slice(0, -1).reverse())); }

  // User's exact custom car & pedestrian routes
  const carRoute1 = prepPath([[1,752],[221,890],[3,1035]]);
  const carRoute2 = prepPath([[0,994],[164,899],[380,751],[514,640],[652,550],[697,512],[754,530]]);
  const carRoute3 = prepPath([[2,497],[218,539],[249,547],[451,460],[489,438],[755,527]]);
  const carRoute4 = prepPath([[754,545],[704,529],[537,659],[467,705],[287,598],[231,564],[151,550],[2,521]]);

  const cars = [
    { path: carRoute1, dist: 40,  spd: 0.36, row: 0, curAng: 32,   fadeEnds: true },
    { path: carRoute2, dist: 90,  spd: 0.40, row: 2, curAng: -32,  fadeEnds: true },
    { path: carRoute2, dist: 520, spd: 0.35, row: 4, curAng: -32,  fadeEnds: true },
    { path: carRoute3, dist: 120, spd: 0.36, row: 1, curAng: 12,   fadeEnds: true },
    { path: carRoute4, dist: 80,  spd: 0.38, row: 3, curAng: 145,  fadeEnds: true },
    { path: carRoute4, dist: 540, spd: 0.34, row: 5, curAng: -155, fadeEnds: true }
  ];

  const walkMuseum = pingPong([[24,486],[248,518],[435,446]]);
  const walkFount  = prepPath([[493,474],[643,524],[459,639],[316,558],[493,474]]);
  const walkShop   = pingPong([[0,718],[205,830],[405,698],[201,574],[2,541]]);
  const walkCafe   = pingPong([[709,554],[421,783],[755,946]]);
  const walkStad   = pingPong([[102,1006],[60,1152],[252,1284],[505,1284],[694,1152],[656,1008]]);

  const npcs = [
    { path: walkMuseum, dist: 40,  spd: 0.15, row: 0, curAng: 10,   p: 0.0 },
    { path: walkMuseum, dist: 280, spd: 0.14, row: 1, curAng: -20,  p: 1.5 },
    { path: walkFount,  dist: 30,  spd: 0.15, row: 2, curAng: 20,   p: 2.2 },
    { path: walkFount,  dist: 360, spd: 0.14, row: 3, curAng: -150, p: 3.9 },
    { path: walkShop,   dist: 90,  spd: 0.16, row: 4, curAng: 28,   p: 0.7 },
    { path: walkShop,   dist: 480, spd: 0.15, row: 5, curAng: -145, p: 2.8 },
    { path: walkCafe,   dist: 80,  spd: 0.15, row: 6, curAng: 140,  p: 1.1 },
    { path: walkCafe,   dist: 420, spd: 0.14, row: 7, curAng: 26,   p: 4.4 },
    { path: walkStad,   dist: 80,  spd: 0.17, row: 5, curAng: 100,  p: 0.4 },
    { path: walkStad,   dist: 360, spd: 0.16, row: 1, curAng: 0,    p: 1.9 },
    { path: walkStad,   dist: 650, spd: 0.17, row: 4, curAng: -35,  p: 3.1 },
    { path: walkStad,   dist: 960, spd: 0.16, row: 3, curAng: 180,  p: 4.8 }
  ];

  const RAW_GOLD_SEATS = [[312,870],[320,870],[328,870],[336,870],[344,870],[352,870],[288,877],[312,877],[320,877],[328,877],[336,877],[344,877],[352,877],[360,877],[392,877],[400,877],[408,877],[416,877],[424,877],[432,877],[440,877],[448,877],[472,877],[272,884],[280,884],[288,884],[312,884],[320,884],[328,884],[336,884],[344,884],[352,884],[360,884],[392,884],[400,884],[408,884],[416,884],[424,884],[432,884],[440,884],[464,884],[472,884],[480,884],[488,884],[256,891],[264,891],[272,891],[280,891],[288,891],[312,891],[320,891],[328,891],[336,891],[344,891],[352,891],[360,891],[392,891],[400,891],[408,891],[416,891],[424,891],[432,891],[440,891],[464,891],[472,891],[480,891],[488,891],[496,891],[248,898],[256,898],[264,898],[272,898],[280,898],[288,898],[312,898],[320,898],[328,898],[336,898],[344,898],[400,898],[464,898],[472,898],[480,898],[488,898],[504,898],[512,898],[248,905],[256,905],[264,905],[272,905],[280,905],[472,905],[480,905],[488,905],[496,905],[512,905],[256,912],[264,912],[488,912],[504,912],[536,912],[208,919],[216,919],[224,919],[528,919],[536,919],[544,919],[552,919],[192,926],[200,926],[208,926],[216,926],[224,926],[232,926],[528,926],[536,926],[544,926],[552,926],[560,926],[568,926],[176,933],[184,933],[192,933],[200,933],[208,933],[216,933],[224,933],[320,933],[328,933],[336,933],[344,933],[352,933],[360,933],[392,933],[400,933],[408,933],[416,933],[424,933],[432,933],[528,933],[536,933],[544,933],[552,933],[560,933],[568,933],[576,933],[184,940],[192,940],[200,940],[288,940],[296,940],[320,940],[328,940],[336,940],[344,940],[352,940],[360,940],[392,940],[400,940],[408,940],[416,940],[424,940],[432,940],[456,940],[464,940],[544,940],[552,940],[560,940],[568,940],[168,947],[192,947],[280,947],[288,947],[296,947],[320,947],[328,947],[336,947],[344,947],[352,947],[360,947],[392,947],[400,947],[408,947],[416,947],[424,947],[432,947],[456,947],[464,947],[472,947],[480,947],[560,947],[568,947],[584,947],[592,947],[168,954],[280,954],[288,954],[296,954],[304,954],[328,954],[336,954],[344,954],[352,954],[360,954],[400,954],[408,954],[416,954],[424,954],[432,954],[456,954],[464,954],[472,954],[576,954],[592,954],[168,961],[176,961],[184,961],[288,961],[296,961],[304,961],[456,961],[464,961],[472,961],[576,961],[584,961],[592,961],[168,968],[176,968],[184,968],[240,968],[512,968],[520,968],[576,968],[584,968],[592,968],[176,975],[224,975],[232,975],[240,975],[248,975],[512,975],[520,975],[528,975],[584,975],[208,982],[216,982],[224,982],[232,982],[240,982],[248,982],[504,982],[512,982],[520,982],[528,982],[536,982],[544,982],[208,989],[224,989],[232,989],[240,989],[248,989],[512,989],[520,989],[528,989],[536,989],[544,989],[552,989],[160,996],[208,996],[240,996],[520,996],[528,996],[536,996],[544,996],[552,996],[560,996],[592,996],[160,1003],[176,1003],[208,1003],[216,1003],[224,1003],[528,1003],[536,1003],[544,1003],[552,1003],[560,1003],[584,1003],[592,1003],[168,1010],[176,1010],[224,1010],[528,1010],[536,1010],[584,1010],[592,1010],[560,1017],[200,1024],[560,1024],[208,1031],[216,1031],[536,1031],[544,1031],[552,1031],[560,1031]];

  const fans = RAW_GOLD_SEATS
    .slice()
    .sort((a, b) => a[1] - b[1])
    .map((pt, i) => ({
      x: pt[0], y: pt[1],
      row: (i * 3 + Math.floor(pt[0] / 17)) % 5,
      ang: Math.atan2(pt[1] - 1030, pt[0] - 378),
      p: (i * 1.37) % 6.28,
      hasFlag: (i % 4) === 0
    }));

  const stars = Array.from({ length: 28 }, (_, i) => ({
    el: mk('circle', { cx: (i * 97 + 22) % 724 + 16, cy: (i * 31 + 12) % 116 + 8, r: 0.9 + (i % 3) * 0.48, fill: '#fff8e2' }, starsLayer),
    p: i * 1.2, s: 0.45 + (i % 4) * 0.18
  }));
  const clouds = [
    { x: 110, y: 54, rx: 115, ry: 20, spd: 0.075, op: 0.13 },
    { x: 480, y: 82, rx: 140, ry: 22, spd: 0.05,  op: 0.11 },
    { x: 260, y: 122, rx: 105, ry: 16, spd: 0.065, op: 0.10 },
    { x: 640, y: 42, rx: 95, ry: 17, spd: 0.055, op: 0.09 }
  ].map(c => ({ ...c, el: mk('ellipse', { cx: c.x, cy: c.y, rx: c.rx, ry: c.ry, fill: '#8ba4d6', opacity: c.op }, cloudsLayer) }));
  const birds = [
    { x: 90,  y: 164, spd: 0.30,  scale: 0.88, p: 0 },
    { x: 68,  y: 172, spd: 0.28,  scale: 0.76, p: 1.4 },
    { x: 420, y: 186, spd: -0.24, scale: 0.70, p: 2.8 }
  ].map(b => ({ ...b, el: mk('path', { d: 'M-5,0 Q-2,-3 0,0 Q2,-3 5,0', fill: 'none', stroke: '#1a2236', 'stroke-width': 1.4, 'stroke-linecap': 'round', opacity: 0.72 }, birdsLayer) }));
  const shootLine = mk('line', { x1: 0, y1: 0, x2: 0, y2: 0, stroke: '#fff7d6', 'stroke-width': 1.8, 'stroke-linecap': 'round', opacity: 0 }, shootLayer);
  let shootTimer = 6.5, shootActive = null;

  const fRings = [0, 0.33, 0.66].map(off => ({ el: mk('ellipse', { cx: 454, cy: 547, rx: 6, ry: 3.5, fill: 'none', stroke: '#d8f3ff', 'stroke-width': 1.4 }, fountainLayer), off }));
  const fDrops = Array.from({ length: 10 }, (_, i) => ({ el: mk('circle', { cx: 454, cy: 536, r: 1.5, fill: '#e6f7ff' }, fountainLayer), dir: (i / 10) * Math.PI * 2, off: (i * 0.19) % 1 }));
  const motes = Array.from({ length: 12 }, (_, i) => {
    const a = [[215,445],[385,520],[505,535],[140,650],[468,722],[655,765],[45,1050],[710,1040],[160,1265],[610,1255],[315,430],[575,485]][i];
    return { el: mk('circle', { cx: a[0], cy: a[1], r: 1.4 + (i % 2) * 0.6, fill: '#ffe799' }, breezeLayer), ax: a[0], ay: a[1], p: i * 1.3, r: 10 + (i % 3) * 6 };
  });
  const steamPuffs = Array.from({ length: 6 }, (_, i) => ({ el: mk('circle', { cx: 595, cy: 676, r: 4, fill: '#e6edf8', opacity: 0, filter: 'url(#modern-soft-blur)' }, steamLayer), off: i / 6 }));
  const flashes = Array.from({ length: 5 }, () => ({ el: mk('circle', { cx: 0, cy: 0, r: 4.2, fill: '#ffffff', opacity: 0, filter: 'url(#modern-soft-blur)' }, flashesLayer), timer: 1.0 + Math.random() * 3.5, life: 0 }));

  let t = 0, lastTs = performance.now();
  const isMobileGpu = /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent || '');
  let lastMobileFrameTs = 0;

  // Mobile GPU/CPU protection (fixes Chrome Android SVG tile flicker & Safari iOS overheating/lag)
  if (isMobileGpu) {
    document.body.classList.add('is-mobile');
    const wRipple = document.getElementById('modern-water-ripple-img');
    const wShimmer = document.getElementById('modern-water-shimmer-img');
    if (wRipple) wRipple.removeAttribute('filter');
    if (wShimmer) {
      wShimmer.removeAttribute('filter');
      wShimmer.style.mixBlendMode = 'normal';
    }
    const cloudsG = document.getElementById('modern-clouds-layer');
    if (cloudsG) cloudsG.removeAttribute('filter');
    const spot1 = document.getElementById('modern-spot-1');
    const spot2 = document.getElementById('modern-spot-2');
    if (spot1) { const p = spot1.querySelector('polygon'); if (p) p.removeAttribute('filter'); }
    if (spot2) { const p = spot2.querySelector('polygon'); if (p) p.removeAttribute('filter'); }
    const holoLine = document.getElementById('modern-holo-line');
    if (holoLine) holoLine.removeAttribute('filter');
    document.querySelectorAll('#view-hub svg g[style*="mix-blend-mode"]').forEach(g => {
      g.style.mixBlendMode = 'normal';
    });
  }

  function modernLoop(ts) {
    // Pause completely when tab is hidden, title splash is covering screen, or a modal is open
    if (document.hidden) {
      lastTs = ts;
      requestAnimationFrame(modernLoop);
      return;
    }
    const splashEl = document.getElementById('title-splash-overlay');
    const splashVisible = splashEl && !splashEl.classList.contains('gone');
    const anyModalOpen = Boolean(document.querySelector('.fm-modal-backdrop.open'));
    if (splashVisible || anyModalOpen || currentMainScreen !== 'hub' || activeModernInterior) {
      lastTs = ts;
      requestAnimationFrame(modernLoop);
      return;
    }

    // Throttle mobile city loop to ~20fps so Safari iOS stays cool & responsive and Android never flickers
    if (isMobileGpu && (ts - lastMobileFrameTs) < 50) {
      requestAnimationFrame(modernLoop);
      return;
    }
    lastMobileFrameTs = ts;

    const dt = Math.min(0.08, (ts - lastTs) / 1000);
    lastTs = ts;

    {
      t += dt;

      // 1. Water & Fountain (PC uses full SVG feDisplacementMap; Mobile uses lightweight GPU opacity/drift)
      if (!isMobileGpu) {
        if (waterTurb)  waterTurb.setAttribute('baseFrequency',  `${(0.0135 + Math.sin(t * 0.55) * 0.0028).toFixed(4)} ${(0.086 + Math.cos(t * 0.78) * 0.014).toFixed(4)}`);
        if (waterTurb2) waterTurb2.setAttribute('baseFrequency', `${(0.021 + Math.cos(t * 0.62 + 1.2) * 0.0035).toFixed(4)} ${(0.122 + Math.sin(t * 0.85 + 0.7) * 0.018).toFixed(4)}`);
      } else {
        const wShimmer = document.getElementById('modern-water-shimmer-img');
        if (wShimmer) {
          wShimmer.setAttribute('opacity', (0.16 + 0.16 * (0.5 + 0.5 * Math.sin(t * 1.2))).toFixed(2));
          wShimmer.setAttribute('y', (Math.sin(t * 0.8) * 2.5).toFixed(1));
        }
      }
      for (const r of fRings) {
        const p = (t * 0.42 + r.off) % 1;
        r.el.setAttribute('rx', (5 + p * 18).toFixed(1));
        r.el.setAttribute('ry', (3 + p * 10).toFixed(1));
        r.el.setAttribute('opacity', ((1 - p) * 0.50).toFixed(2));
      }
      for (const d of fDrops) {
        const p = (t * 0.78 + d.off) % 1;
        const dist = p * 13, arcY = -Math.sin(p * Math.PI) * 13 + p * 8;
        d.el.setAttribute('cx', (454 + Math.cos(d.dir) * dist).toFixed(1));
        d.el.setAttribute('cy', (536 + Math.sin(d.dir) * dist * 0.55 + arcY).toFixed(1));
        d.el.setAttribute('opacity', (Math.sin(p * Math.PI) * 0.65).toFixed(2));
      }

      // 2. Sky, Clouds, Birds, Shooting Star & Breeze
      for (const s of stars) s.el.setAttribute('opacity', (0.26 + 0.62 * Math.abs(Math.sin(t * s.s + s.p))).toFixed(2));
      for (const c of clouds) { c.x += c.spd * (dt * 60); if (c.x - c.rx > 770) c.x = -c.rx - 20; c.el.setAttribute('cx', c.x.toFixed(1)); }
      for (const b of birds) {
        b.x += b.spd * (dt * 60);
        if (b.spd > 0 && b.x > 790) b.x = -35;
        if (b.spd < 0 && b.x < -35) b.x = 790;
        const flap = Math.sin(t * 5.2 + b.p) * 2.5;
        b.el.setAttribute('d', `M-5,${flap.toFixed(1)} Q-2,${(-2.2 - flap * 0.4).toFixed(1)} 0,0 Q2,${(-2.2 - flap * 0.4).toFixed(1)} 5,${flap.toFixed(1)}`);
        b.el.setAttribute('transform', `translate(${b.x.toFixed(1)},${(b.y + Math.sin(t * 1.4 + b.p) * 2.4).toFixed(1)}) scale(${b.scale})`);
      }
      if (shootLine) {
        if (shootActive) {
          shootActive.p += dt * 1.45;
          if (shootActive.p >= 1) { shootLine.setAttribute('opacity', '0'); shootActive = null; }
          else {
            const p = shootActive.p, tail = Math.max(0, p - 0.18);
            shootLine.setAttribute('x1', (shootActive.x0 + shootActive.dx * p).toFixed(1));
            shootLine.setAttribute('y1', (shootActive.y0 + shootActive.dy * p).toFixed(1));
            shootLine.setAttribute('x2', (shootActive.x0 + shootActive.dx * tail).toFixed(1));
            shootLine.setAttribute('y2', (shootActive.y0 + shootActive.dy * tail).toFixed(1));
            shootLine.setAttribute('opacity', (Math.sin(p * Math.PI) * 0.85).toFixed(2));
          }
        } else {
          shootTimer -= dt;
          if (shootTimer <= 0) { shootActive = { x0: 120 + Math.random() * 440, y0: 16 + Math.random() * 45, dx: 110 + Math.random() * 60, dy: 42 + Math.random() * 25, p: 0 }; shootTimer = 14 + Math.random() * 10; }
        }
      }
      for (const m of motes) {
        m.el.setAttribute('cx', (m.ax + Math.sin(t * 0.55 + m.p) * m.r).toFixed(1));
        m.el.setAttribute('cy', (m.ay + Math.cos(t * 0.45 + m.p * 1.3) * (m.r * 0.7)).toFixed(1));
        m.el.setAttribute('opacity', (0.14 + 0.40 * Math.abs(Math.sin(t * 0.9 + m.p))).toFixed(2));
      }

      // 3. Storefronts & Café Steam
      if (glowShop) glowShop.setAttribute('opacity', (0.56 + 0.20 * Math.sin(t * 1.1)).toFixed(2));
      if (glowCafe) glowCafe.setAttribute('opacity', (0.50 + 0.18 * Math.sin(t * 0.85 + 1.2)).toFixed(2));
      for (const s of steamPuffs) {
        const p = (t * 0.26 + s.off) % 1;
        s.el.setAttribute('cx', (594 + Math.sin(p * Math.PI * 2 + s.off * 6) * 6 + p * 8).toFixed(1));
        s.el.setAttribute('cy', (678 - p * 34).toFixed(1));
        s.el.setAttribute('r', (3 + p * 5.5).toFixed(1));
        s.el.setAttribute('opacity', (Math.sin(p * Math.PI) * 0.22).toFixed(2));
      }

      // 4. Back Canvas: 8-Dir Cars & Walking Street NPCs (strictly below buildings)
      ctxBack.clearRect(0, 0, 756, 1344);
      const backEntities = [];
      if (atlasCarsClean.complete && atlasCarsClean.naturalWidth > 0) {
        for (const c of cars) {
          c.dist += c.spd * (dt * 60);
          const pos = samplePath(c.path, c.dist);
          c.curAng = lerpAngle(c.curAng, pos.ang, 360 * dt);
          backEntities.push({ kind: 'car', c, pos });
        }
      }
      if (atlasNpcs.complete && atlasNpcs.naturalWidth > 0) {
        for (const n of npcs) {
          n.dist += n.spd * (dt * 60);
          const pos = samplePath(n.path, n.dist);
          n.curAng = lerpAngle(n.curAng, pos.ang, 320 * dt);
          backEntities.push({ kind: 'npc', n, pos });
        }
      }
      backEntities.sort((a, b) => a.pos.y - b.pos.y);

      for (const item of backEntities) {
        if (item.kind === 'car') {
          const { c, pos } = item;
          const sc = Math.max(0.46, Math.min(0.88, 0.46 + (pos.y - 240) / 1260));
          const a = ((c.curAng % 360) + 360) % 360;
          let col = 1, mirrorX = false;
          if (a >= 72 && a < 108)       { col = 0; mirrorX = false; }
          else if (a >= 108 && a < 175) { col = 1; mirrorX = false; }
          else if (a >= 175 && a < 252) { col = 3; mirrorX = false; }
          else if (a >= 252 && a < 288) { col = 4; mirrorX = false; }
          else if (a >= 288 && a < 355) { col = 3; mirrorX = true;  }
          else                          { col = 1; mirrorX = true;  }
          const [sx, sy, sw, sh] = CAR_CELLS[c.row][col];
          const dw = sw * sc * 0.68, dh = sh * sc * 0.68;

          let alpha = 1;
          if (c.fadeEnds) {
            const frac = (((c.dist % c.path.total) + c.path.total) % c.path.total) / c.path.total;
            alpha = frac < 0.06 ? frac / 0.06 : (frac > 0.94 ? (1 - frac) / 0.06 : 1);
          }

          ctxBack.save();
          ctxBack.globalAlpha = alpha;
          ctxBack.translate(pos.x, pos.y);
          ctxBack.save();
          ctxBack.rotate(c.curAng * Math.PI / 180);
          const grad = ctxBack.createLinearGradient(8 * sc, 0, 38 * sc, 0);
          grad.addColorStop(0, 'rgba(255, 244, 196, 0.46)');
          grad.addColorStop(1, 'rgba(255, 224, 130, 0)');
          ctxBack.fillStyle = grad;
          ctxBack.beginPath();
          ctxBack.moveTo(8 * sc, -3.5 * sc);
          ctxBack.lineTo(38 * sc, -11 * sc);
          ctxBack.lineTo(38 * sc,  11 * sc);
          ctxBack.lineTo(8 * sc,   3.5 * sc);
          ctxBack.closePath();
          ctxBack.fill();
          ctxBack.restore();

          ctxBack.fillStyle = 'rgba(5, 8, 16, 0.46)';
          ctxBack.beginPath();
          ctxBack.ellipse(0, dh * 0.25, dw * 0.42, dh * 0.22, 0, 0, Math.PI * 2);
          ctxBack.fill();
          if (mirrorX) ctxBack.scale(-1, 1);
          ctxBack.drawImage(atlasCarsClean, sx, sy, sw, sh, -dw * 0.5, -dh * 0.55, dw, dh);
          ctxBack.restore();
        } else {
          const { n, pos } = item;
          const sc = Math.max(0.68, Math.min(0.98, 0.68 + (pos.y - 440) / 1600));
          const col = Math.round(((n.curAng + 90 + 360) % 360) / 45) % 8;
          const [sx, sy, sw, sh] = NPC_CELLS[n.row][col];
          const dh = 20 * sc, dw = dh * (sw / sh);
          const bob = Math.abs(Math.sin(t * 6.0 + n.p)) * 1.2;
          ctxBack.fillStyle = 'rgba(5, 8, 16, 0.46)';
          ctxBack.beginPath();
          ctxBack.ellipse(pos.x, pos.y + 1, 3.8 * sc, 1.8 * sc, 0, 0, Math.PI * 2);
          ctxBack.fill();
          ctxBack.drawImage(atlasNpcs, sx, sy, sw, sh, pos.x - dw * 0.5, pos.y - dh * 0.94 - bob, dw, dh);
        }
      }

      // 5. Front Canvas: 305 Packed Animated Arena Fans & 2 Duelists
      ctxFront.clearRect(0, 0, 756, 1344);
      if (atlasCarsFans.complete && atlasCarsFans.naturalWidth > 0) {
        const waveCycle = t % 9.5;
        const waveActive = waveCycle < 3.8;
        const waveAng = -Math.PI + (waveCycle / 3.8) * Math.PI;
        for (const f of fans) {
          let inWave = false, jump = 0;
          if (waveActive) {
            const diff = Math.abs(f.ang - waveAng);
            if (diff < 0.42) { inWave = true; jump = Math.cos((diff / 0.42) * (Math.PI * 0.5)) * 4.0; }
          }
          let frameCol = 0;
          if (inWave) frameCol = f.hasFlag ? 2 : 1;
          else {
            const cyc = (t * 1.3 + f.p) % 4;
            if (cyc < 1.9) frameCol = 0;
            else if (cyc < 2.9) frameCol = 3;
            else if (cyc < 3.5) frameCol = 1;
            else frameCol = f.hasFlag ? 2 : 3;
          }
          const [sx, sy, sw, sh] = FAN_CELLS[f.row][frameCol];
          const dh = 13.0, dw = dh * (sw / sh);
          ctxFront.drawImage(atlasCarsFans, sx, sy, sw, sh, f.x - dw * 0.5, f.y - dh * 0.78 - jump, dw, dh);
        }
        if (atlasNpcs.complete && atlasNpcs.naturalWidth > 0) {
          const [lx, ly, lw, lh] = NPC_CELLS[5][2];
          const [rx, ry, rw, rh] = NPC_CELLS[0][6];
          const bL = Math.sin(t * 2.2) * 0.8, bR = Math.sin(t * 2.2 + 1.5) * 0.8;
          ctxFront.fillStyle = 'rgba(5, 8, 16, 0.55)';
          ctxFront.beginPath(); ctxFront.ellipse(294, 1046, 4.5, 2.0, 0, 0, Math.PI * 2); ctxFront.fill();
          ctxFront.beginPath(); ctxFront.ellipse(462, 1046, 4.5, 2.0, 0, 0, Math.PI * 2); ctxFront.fill();
          const dh = 22;
          ctxFront.drawImage(atlasNpcs, lx, ly, lw, lh, 294 - (dh * lw / lh) * 0.5, 1046 - dh + bL, dh * lw / lh, dh);
          ctxFront.drawImage(atlasNpcs, rx, ry, rw, rh, 462 - (dh * rw / rh) * 0.5, 1046 - dh + bR, dh * rw / rh, dh);
        }
      }

      // 6. Arena Spotlights, Holo Glow & Camera Flashes
      if (spot1) spot1.setAttribute('transform', `translate(262, 838) rotate(${(-24 + Math.sin(t * 0.36) * 20).toFixed(1)})`);
      if (spot2) spot2.setAttribute('transform', `translate(494, 838) rotate(${(22 + Math.cos(t * 0.31 + 0.8) * 20).toFixed(1)})`);
      if (holoL) holoL.setAttribute('opacity', (0.44 + 0.34 * Math.sin(t * 1.5)).toFixed(2));
      if (holoR) holoR.setAttribute('opacity', (0.44 + 0.34 * Math.sin(t * 1.5 + 1.2)).toFixed(2));
      if (holoLine) holoLine.setAttribute('opacity', (0.22 + 0.25 * Math.abs(Math.sin(t * 1.1))).toFixed(2));
      for (const f of flashes) {
        if (f.life > 0) {
          f.life -= dt * 3.8;
          f.el.setAttribute('opacity', Math.max(0, Math.sin(Math.max(0, f.life) * Math.PI) * 0.92).toFixed(2));
        } else {
          f.timer -= dt;
          if (f.timer <= 0) {
            const s = fans[Math.floor(Math.random() * fans.length)];
            f.el.setAttribute('cx', s.x.toFixed(1));
            f.el.setAttribute('cy', (s.y - 4).toFixed(1));
            f.life = 1;
            f.timer = 1.4 + Math.random() * 3.2;
          }
        }
      }
    }
    requestAnimationFrame(modernLoop);
  }
  requestAnimationFrame(modernLoop);
}

function openModernBuilding(key) {
  const meta = MODERN_INTERIOR_META[key];
  if (!meta) return;
  const outer = document.getElementById('modern-outer');
  if (outer) {
    outer.style.transformOrigin = `${meta.zx} ${meta.zy}`;
    outer.style.transform = 'scale(2.35)';
    outer.classList.add('zoomed-away');
  }
  ['shop', 'club', 'museum', 'stadium'].forEach(k => {
    const sc = document.getElementById('mscene-' + k);
    if (sc) sc.classList.toggle('open', k === key);
  });
  activeModernInterior = key;
  const backBtn = document.getElementById('btn-modern-interior-back');
  if (backBtn) backBtn.classList.add('show');
  if (typeof AudioEngine !== 'undefined') AudioEngine.playTrack(key);
}

function closeModernInterior() {
  if (typeof AudioEngine !== 'undefined') AudioEngine.playTrack('city');
  ['shop', 'club', 'museum', 'stadium'].forEach(k => {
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
  const today = getTodayStr();
  const wk = getWeekKey();
  if (!state.missions || typeof state.missions !== 'object') {
    state.missions = {
      mainClaimed: {},
      dailyDate: today,
      daily: { duelsWon: 0, packsOpened: 0, quizCorrect: 0, shopAction: 0 },
      dailyClaimed: {},
      dailyBonusClaimed: false,
      weeklyKey: wk,
      weeklyDays: [today],
      weekly: { duelsWon: 0, packsOpened: 0, quizCorrect: 0, dailyDone: 0 },
      weeklyClaimed: {},
      weeklyBonusClaimed: false
    };
  }
  if (!state.missions.mainClaimed || typeof state.missions.mainClaimed !== 'object') state.missions.mainClaimed = {};
  if (!state.missions.daily || typeof state.missions.daily !== 'object') state.missions.daily = {};
  if (!state.missions.dailyClaimed || typeof state.missions.dailyClaimed !== 'object') state.missions.dailyClaimed = {};
  if (!state.missions.weekly || typeof state.missions.weekly !== 'object') state.missions.weekly = {};
  if (!state.missions.weeklyClaimed || typeof state.missions.weeklyClaimed !== 'object') state.missions.weeklyClaimed = {};

  if (state.missions.dailyDate !== today) {
    state.missions.dailyDate = today;
    state.missions.daily = { duelsWon: 0, packsOpened: 0, quizCorrect: 0, shopAction: 0 };
    state.missions.dailyClaimed = {};
    state.missions.dailyBonusClaimed = false;
  } else {
    ['duelsWon', 'packsOpened', 'quizCorrect', 'shopAction'].forEach(k => {
      if (!Number.isFinite(Number(state.missions.daily[k]))) state.missions.daily[k] = 0;
    });
  }

  if (state.missions.weeklyKey !== wk) {
    state.missions.weeklyKey = wk;
    state.missions.weeklyDays = [today];
    state.missions.weekly = { duelsWon: 0, packsOpened: 0, quizCorrect: 0, dailyDone: 0 };
    state.missions.weeklyClaimed = {};
    state.missions.weeklyBonusClaimed = false;
  } else {
    ['duelsWon', 'packsOpened', 'quizCorrect', 'dailyDone'].forEach(k => {
      if (!Number.isFinite(Number(state.missions.weekly[k]))) state.missions.weekly[k] = 0;
    });
    const daysSet = new Set(Array.isArray(state.missions.weeklyDays) ? state.missions.weeklyDays.map(String).filter(Boolean) : []);
    daysSet.add(today);
    state.missions.weeklyDays = Array.from(daysSet);
  }
}

function recordMissionProgress(metric, amount = 1) {
  ensureMissionsFresh();
  if (metric in state.missions.daily) state.missions.daily[metric] = (Number(state.missions.daily[metric]) || 0) + amount;
  if (metric in state.missions.weekly) state.missions.weekly[metric] = (Number(state.missions.weekly[metric]) || 0) + amount;
  saveState();
  updateMissionsBadgeDot();
}

function getMainMissionProgress(def) {
  if (!def || !state) return 0;
  const s = state.stats || {};
  const uniqueOwned = Object.keys(state.owned || {}).filter(k => (state.owned[k] || 0) > 0).length;
  const hasDeck30 = Array.isArray(state.decks) && state.decks.some(d => d && Array.isArray(d.cards) && d.cards.length >= 30);
  const relicsOwned = (typeof MILLENNIUM_RELICS !== 'undefined')
    ? MILLENNIUM_RELICS.filter(r => state.campaignFirstClear && state.campaignFirstClear[r.bossId]).length
    : 0;
  const sealedCount = (typeof CHARACTER_DECKS !== 'undefined' && state.deckCompletions)
    ? CHARACTER_DECKS.filter(d => Boolean(state.deckCompletions[d.id])).length
    : 0;
  const normClears = (state.tournamentDiffClears && state.tournamentDiffClears.normal)
    ? Object.keys(state.tournamentDiffClears.normal).filter(k => state.tournamentDiffClears.normal[k]).length
    : Object.keys(state.campaignFirstClear || {}).filter(k => state.campaignFirstClear[k]).length;

  switch (def.id) {
    case 'm_pack1':      return Number(s.packsOpened) || 0;
    case 'm_win1':       return Number(s.duelsWon) || 0;
    case 'm_deck30':     return hasDeck30 ? 1 : 0;
    case 'm_quiz5':      return Number(s.quizCorrect) || 0;
    case 'm_fusion1':    return Number(s.fusionsPerformed) || 0;
    case 'm_rank_gold':  return (Number(state.rankedTierIdx) || 0) >= 2 ? 1 : 0;
    case 'm_cards100':   return uniqueOwned;
    case 'm_rank_champ': return (Number(state.rankedTierIdx) || 0) >= 5 ? 1 : 0;
    case 'm_relic1':     return relicsOwned;
    case 'm_seal1':      return sealedCount;
    case 'm_tour_norm':  return normClears;
    case 'm_rank_leg':   return (Number(state.rankedTierIdx) || 0) >= 6 ? 1 : 0;
    default: return 0;
  }
}

function getWeeklyMissionCurrent(def) {
  if (!def || !state || !state.missions) return 0;
  if (def.metric === 'daysActive') {
    return Array.isArray(state.missions.weeklyDays) ? state.missions.weeklyDays.length : 1;
  }
  return Number(state.missions.weekly[def.metric]) || 0;
}

function getOwnedRelicsList() {
  return MILLENNIUM_RELICS.map(r => {
    const unlocked = Boolean(state.campaignFirstClear && state.campaignFirstClear[r.bossId])
      || (Number(state.campaignUnlocked) || 0) > r.bossId
      || Boolean(state.campaignClearedFinal);
    return { ...r, owned: unlocked };
  });
}

function getClaimableMissionsCounts() {
  ensureMissionsFresh();
  const mainDefs = typeof MAIN_MISSIONS_DEF !== 'undefined' ? MAIN_MISSIONS_DEF : [];
  const dailyDefs = typeof DAILY_MISSIONS_DEF !== 'undefined' ? DAILY_MISSIONS_DEF : [];
  const weeklyDefs = typeof WEEKLY_MISSIONS_DEF !== 'undefined' ? WEEKLY_MISSIONS_DEF : [];

  let main = 0, daily = 0, weekly = 0;
  mainDefs.forEach(m => {
    if (!state.missions.mainClaimed[m.id] && getMainMissionProgress(m) >= m.target) main++;
  });
  let dailyDoneCnt = 0;
  dailyDefs.forEach(m => {
    const done = (Number(state.missions.daily[m.metric]) || 0) >= m.target;
    if (done) dailyDoneCnt++;
    if (done && !state.missions.dailyClaimed[m.id]) daily++;
  });
  if (dailyDefs.length && dailyDoneCnt >= dailyDefs.length && !state.missions.dailyBonusClaimed) daily++;

  let weeklyDoneCnt = 0;
  weeklyDefs.forEach(m => {
    const done = getWeeklyMissionCurrent(m) >= m.target;
    if (done) weeklyDoneCnt++;
    if (done && !state.missions.weeklyClaimed[m.id]) weekly++;
  });
  if (weeklyDefs.length && weeklyDoneCnt >= weeklyDefs.length && !state.missions.weeklyBonusClaimed) weekly++;

  return { main, daily, weekly, total: main + daily + weekly };
}

function countClaimableMissions() {
  return getClaimableMissionsCounts().total;
}

function updateMissionsBadgeDot() {
  const c = getClaimableMissionsCounts();
  const dot = document.getElementById('missions-tab-dot');
  if (dot) dot.classList.toggle('show', c.total > 0);
  const dMain = document.getElementById('missions-dot-main');
  const dDaily = document.getElementById('missions-dot-daily');
  const dWeekly = document.getElementById('missions-dot-weekly');
  if (dMain) dMain.classList.toggle('show', c.main > 0);
  if (dDaily) dDaily.classList.toggle('show', c.daily > 0);
  if (dWeekly) dWeekly.classList.toggle('show', c.weekly > 0);
  const claimAllBtn = document.getElementById('btn-missions-claim-all');
  if (claimAllBtn) claimAllBtn.style.display = c.total > 0 ? 'inline-flex' : 'none';
}

function formatMissionRewardPills(m) {
  const pills = [];
  if (m.gold > 0)  pills.push(`<span class="mission-rpill gold">+${m.gold}G</span>`);
  if (m.dust > 0)  pills.push(`<span class="mission-rpill dust">+${m.dust} Frag.</span>`);
  if (m.xp > 0)    pills.push(`<span class="mission-rpill xp">+${m.xp} XP</span>`);
  if (m.packs > 0) pills.push(`<span class="mission-rpill pack">+${m.packs} Booster${m.packs > 1 ? 's' : ''}</span>`);
  return `<div class="mission-rewards-row">${pills.join('')}</div>`;
}

function grantMissionRewardPayload(m, applyBonuses = true) {
  const goldBase = Number(m.gold) || 0;
  const dustBase = Number(m.dust) || 0;
  const xpBase = Number(m.xp) || 0;
  const packsBase = Number(m.packs) || 0;

  let gold = 0, dust = 0, xp = 0, packs = 0;
  if (goldBase > 0) {
    gold = (applyBonuses && typeof applyGoldLevelBonus === 'function') ? applyGoldLevelBonus(goldBase) : goldBase;
    state.coins = (state.coins || 0) + gold;
    state.stats.goldEarned = (state.stats.goldEarned || 0) + gold;
  }
  if (dustBase > 0) {
    dust = (applyBonuses && typeof applyDustLevelBonus === 'function') ? applyDustLevelBonus(dustBase) : dustBase;
    state.fusionDust = (Number(state.fusionDust) || 0) + dust;
  }
  if (xpBase > 0) {
    xp = typeof addDuelistXp === 'function' ? (Number(addDuelistXp(xpBase)) || xpBase) : xpBase;
  }
  if (packsBase > 0) {
    packs = packsBase;
    if (typeof addFreePacks === 'function') addFreePacks(packsBase);
    else state.freePacksLeft = (state.freePacksLeft || 0) + packsBase;
  }
  return { gold, dust, xp, packs };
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
        <span class="relic-orb"><img src="${r.img}" alt="${r.name}" draggable="false"/></span>
        <span style="min-width:0; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">${r.name.replace(' do Milênio', '')}</span>
      </div>
    `).join('');
  }

  const renderCard = (m, rawCur, claimed, period) => {
    const cur = Math.min(m.target, rawCur);
    const pct = Math.round((cur / Math.max(1, m.target)) * 100);
    const ready = rawCur >= m.target && !claimed;
    return `
      <div class="mission-item ${ready ? 'ready' : ''} ${claimed ? 'claimed' : ''}">
        <div class="mission-row-top">
          <span style="font-size:11.5px; color:var(--pc-ink);">${escapeHtml(m.title)}</span>
          <span class="tabular" style="font-size:10.5px; color:var(--pc-ink-faint); white-space:nowrap;">${cur}/${m.target}</span>
        </div>
        <div class="mission-prog-bar"><div class="mission-prog-fill" style="width:${pct}%;"></div></div>
        <div style="display:flex; justify-content:space-between; align-items:center; gap:6px; flex-wrap:wrap;">
          ${formatMissionRewardPills(m)}
          ${ready
            ? `<button type="button" class="fm-btn-gold" data-claim-mission="${period}:${m.id}" style="padding:3px 10px; font-size:10px;">RESGATAR</button>`
            : `<span style="font-size:9.5px; color:${claimed ? '#84f590' : 'var(--pc-ink-faint)'}; font-weight:700;">${claimed ? 'CONCLUÍDA' : 'EM ANDAMENTO'}</span>`
          }
        </div>
      </div>`;
  };

  const renderBonusBox = (period, doneCnt, totalCnt, bonusClaimed) => {
    const bDef = (typeof MISSION_BONUS_DEF !== 'undefined') ? MISSION_BONUS_DEF[period] : null;
    if (!bDef) return '';
    const pct = Math.round((Math.min(doneCnt, totalCnt) / Math.max(1, totalCnt)) * 100);
    const ready = doneCnt >= totalCnt && !bonusClaimed;
    return `
      <div class="mission-bonus-box ${ready ? 'ready' : ''} ${bonusClaimed ? 'claimed' : ''}">
        <div style="display:flex; justify-content:space-between; align-items:center; gap:6px;">
          <span class="font-cinzel" style="font-size:11px; font-weight:900; color:var(--pc-nav-active-ink);">${escapeHtml(bDef.title)}</span>
          <span class="tabular" style="font-size:10.5px; font-weight:800; color:var(--pc-ink-soft);">${Math.min(doneCnt, totalCnt)}/${totalCnt}</span>
        </div>
        <div class="mission-prog-bar"><div class="mission-prog-fill" style="width:${pct}%;"></div></div>
        <div style="display:flex; justify-content:space-between; align-items:center; gap:6px; flex-wrap:wrap;">
          ${formatMissionRewardPills(bDef)}
          ${ready
            ? `<button type="button" class="fm-btn-gold" data-claim-mission-bonus="${period}" style="padding:4px 10px; font-size:10px;">RESGATAR</button>`
            : `<span style="font-size:9.5px; color:${bonusClaimed ? '#84f590' : 'var(--pc-ink-faint)'}; font-weight:700;">${bonusClaimed ? 'RESGATADO ✓' : 'COMPLETAR TODAS'}</span>`}
        </div>
      </div>`;
  };

  const mainDefs = typeof MAIN_MISSIONS_DEF !== 'undefined' ? MAIN_MISSIONS_DEF : [];
  const dailyDefs = typeof DAILY_MISSIONS_DEF !== 'undefined' ? DAILY_MISSIONS_DEF : [];
  const weeklyDefs = typeof WEEKLY_MISSIONS_DEF !== 'undefined' ? WEEKLY_MISSIONS_DEF : [];

  const mEl = document.getElementById('missions-main-list');
  if (mEl) {
    const items = mainDefs.map(m => {
      const raw = getMainMissionProgress(m);
      const claimed = Boolean(state.missions.mainClaimed[m.id]);
      const rank = (!claimed && raw >= m.target) ? 0 : (!claimed ? 1 : 2);
      return { m, raw, claimed, rank };
    }).sort((a, b) => a.rank - b.rank);
    mEl.innerHTML = items.map(it => renderCard(it.m, it.raw, it.claimed, 'main')).join('');
  }

  const dEl = document.getElementById('missions-daily-list');
  if (dEl) {
    const dDone = dailyDefs.filter(m => (Number(state.missions.daily[m.metric]) || 0) >= m.target).length;
    dEl.innerHTML = renderBonusBox('daily', dDone, dailyDefs.length, Boolean(state.missions.dailyBonusClaimed))
      + dailyDefs.map(m => renderCard(m, Number(state.missions.daily[m.metric]) || 0, Boolean(state.missions.dailyClaimed[m.id]), 'daily')).join('');
  }

  const wEl = document.getElementById('missions-weekly-list');
  if (wEl) {
    const wDone = weeklyDefs.filter(m => getWeeklyMissionCurrent(m) >= m.target).length;
    wEl.innerHTML = renderBonusBox('weekly', wDone, weeklyDefs.length, Boolean(state.missions.weeklyBonusClaimed))
      + weeklyDefs.map(m => renderCard(m, getWeeklyMissionCurrent(m), Boolean(state.missions.weeklyClaimed[m.id]), 'weekly')).join('');
  }

  updateMissionsBadgeDot();
}

function claimMissionReward(period, id) {
  ensureMissionsFresh();
  let m = null;
  if (period === 'main') {
    m = (typeof MAIN_MISSIONS_DEF !== 'undefined' ? MAIN_MISSIONS_DEF : []).find(x => x.id === id);
    if (!m || state.missions.mainClaimed[id] || getMainMissionProgress(m) < m.target) return;
    state.missions.mainClaimed[id] = true;
  } else if (period === 'daily') {
    m = (typeof DAILY_MISSIONS_DEF !== 'undefined' ? DAILY_MISSIONS_DEF : []).find(x => x.id === id);
    if (!m || state.missions.dailyClaimed[id] || (Number(state.missions.daily[m.metric]) || 0) < m.target) return;
    state.missions.dailyClaimed[id] = true;
    state.missions.weekly.dailyDone = (Number(state.missions.weekly.dailyDone) || 0) + 1;
  } else if (period === 'weekly') {
    m = (typeof WEEKLY_MISSIONS_DEF !== 'undefined' ? WEEKLY_MISSIONS_DEF : []).find(x => x.id === id);
    if (!m || state.missions.weeklyClaimed[id] || getWeeklyMissionCurrent(m) < m.target) return;
    state.missions.weeklyClaimed[id] = true;
  } else {
    return;
  }

  const r = grantMissionRewardPayload(m, true);
  saveState();
  updateHUD();
  renderMissionsDrawer();
  const parts = [];
  if (r.gold > 0) parts.push(`+${r.gold}G`);
  if (r.dust > 0) parts.push(`+${r.dust} Frag.`);
  if (r.xp > 0) parts.push(`+${r.xp} XP`);
  if (r.packs > 0) parts.push(`+${r.packs} Booster${r.packs > 1 ? 's' : ''}`);
  showToast(parts.join(' · ') || 'Recompensa resgatada!', 'success');
}

function claimMissionBonus(period) {
  ensureMissionsFresh();
  const bDef = (typeof MISSION_BONUS_DEF !== 'undefined') ? MISSION_BONUS_DEF[period] : null;
  if (!bDef) return;
  if (period === 'daily') {
    const defs = typeof DAILY_MISSIONS_DEF !== 'undefined' ? DAILY_MISSIONS_DEF : [];
    const doneCnt = defs.filter(m => (Number(state.missions.daily[m.metric]) || 0) >= m.target).length;
    if (state.missions.dailyBonusClaimed || doneCnt < defs.length) return;
    state.missions.dailyBonusClaimed = true;
  } else if (period === 'weekly') {
    const defs = typeof WEEKLY_MISSIONS_DEF !== 'undefined' ? WEEKLY_MISSIONS_DEF : [];
    const doneCnt = defs.filter(m => getWeeklyMissionCurrent(m) >= m.target).length;
    if (state.missions.weeklyBonusClaimed || doneCnt < defs.length) return;
    state.missions.weeklyBonusClaimed = true;
  } else {
    return;
  }

  const r = grantMissionRewardPayload(bDef, true);
  saveState();
  updateHUD();
  renderMissionsDrawer();
  const parts = [];
  if (r.dust > 0) parts.push(`+${r.dust} Frag.`);
  if (r.xp > 0) parts.push(`+${r.xp} XP`);
  if (r.packs > 0) parts.push(`+${r.packs} Booster${r.packs > 1 ? 's' : ''}`);
  showToast(`${bDef.title}: ${parts.join(' · ')}`, 'success');
}

function claimAllMissions() {
  ensureMissionsFresh();
  let count = 0;
  const tot = { gold: 0, dust: 0, xp: 0, packs: 0 };
  const add = (r) => { tot.gold += r.gold; tot.dust += r.dust; tot.xp += r.xp; tot.packs += r.packs; count++; };

  (typeof MAIN_MISSIONS_DEF !== 'undefined' ? MAIN_MISSIONS_DEF : []).forEach(m => {
    if (!state.missions.mainClaimed[m.id] && getMainMissionProgress(m) >= m.target) {
      state.missions.mainClaimed[m.id] = true;
      add(grantMissionRewardPayload(m, true));
    }
  });
  const dDefs = typeof DAILY_MISSIONS_DEF !== 'undefined' ? DAILY_MISSIONS_DEF : [];
  dDefs.forEach(m => {
    if (!state.missions.dailyClaimed[m.id] && (Number(state.missions.daily[m.metric]) || 0) >= m.target) {
      state.missions.dailyClaimed[m.id] = true;
      state.missions.weekly.dailyDone = (Number(state.missions.weekly.dailyDone) || 0) + 1;
      add(grantMissionRewardPayload(m, true));
    }
  });
  const dDone = dDefs.filter(m => (Number(state.missions.daily[m.metric]) || 0) >= m.target).length;
  if (dDefs.length && dDone >= dDefs.length && !state.missions.dailyBonusClaimed && typeof MISSION_BONUS_DEF !== 'undefined') {
    state.missions.dailyBonusClaimed = true;
    add(grantMissionRewardPayload(MISSION_BONUS_DEF.daily, true));
  }

  const wDefs = typeof WEEKLY_MISSIONS_DEF !== 'undefined' ? WEEKLY_MISSIONS_DEF : [];
  wDefs.forEach(m => {
    if (!state.missions.weeklyClaimed[m.id] && getWeeklyMissionCurrent(m) >= m.target) {
      state.missions.weeklyClaimed[m.id] = true;
      add(grantMissionRewardPayload(m, true));
    }
  });
  const wDone = wDefs.filter(m => getWeeklyMissionCurrent(m) >= m.target).length;
  if (wDefs.length && wDone >= wDefs.length && !state.missions.weeklyBonusClaimed && typeof MISSION_BONUS_DEF !== 'undefined') {
    state.missions.weeklyBonusClaimed = true;
    add(grantMissionRewardPayload(MISSION_BONUS_DEF.weekly, true));
  }

  if (!count) return;
  saveState();
  updateHUD();
  renderMissionsDrawer();
  const parts = [];
  if (tot.gold > 0) parts.push(`+${tot.gold}G`);
  if (tot.dust > 0) parts.push(`+${tot.dust} Frag.`);
  if (tot.xp > 0) parts.push(`+${tot.xp} XP`);
  if (tot.packs > 0) parts.push(`+${tot.packs} Booster${tot.packs > 1 ? 's' : ''}`);
  showToast(`${count} resgatada${count > 1 ? 's' : ''}: ${parts.join(' · ')}`, 'success');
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

let pendingPreDuelLines = [];
let pendingPreDuelLineIdx = 0;

function typePreDuelQuote(text) {
  const quoteEl = document.getElementById('preduel-quote');
  if (preDuelTypeTimer) clearInterval(preDuelTypeTimer);
  if (!quoteEl) return;
  const fullText = `"${text}"`;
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

function openPreDuelDialogue(boss) {
  if (!boss) return;
  const diffKey = (typeof activeTournamentDifficulty === 'string' && typeof TOURNAMENT_DIFFICULTIES !== 'undefined' && TOURNAMENT_DIFFICULTIES[activeTournamentDifficulty])
    ? activeTournamentDifficulty
    : 'normal';
  const diffCfg = (typeof TOURNAMENT_DIFFICULTIES !== 'undefined' && TOURNAMENT_DIFFICULTIES[diffKey])
    ? TOURNAMENT_DIFFICULTIES[diffKey]
    : { title: 'Normal' };
  const reqIdx = typeof getTournamentDifficultyReqRank === 'function'
    ? getTournamentDifficultyReqRank(diffKey)
    : (typeof TOURNAMENT_REQUIRED_RANK_IDX !== 'undefined' ? TOURNAMENT_REQUIRED_RANK_IDX : 5);
  if ((Number(state.rankedTierIdx) || 0) < reqIdx) {
    const reqName = (typeof RANKED_TIERS !== 'undefined' && RANKED_TIERS[reqIdx]) ? RANKED_TIERS[reqIdx] : 'CAMPEÃO';
    showFmDialog('🔒 DIFICULDADE BLOQUEADA', `Alcance o ranque ${reqName} na Ranqueada para desbloquear o Torneio no nível ${diffCfg.title}!`, { titleColor: '#fde047' });
    return;
  }
  if (!state.tournamentStageByDiff || typeof state.tournamentStageByDiff !== 'object') {
    state.tournamentStageByDiff = { normal: Number(state.campaignUnlocked) || 0, hard: 0, legend: 0 };
  }
  const curStage = Number(state.tournamentStageByDiff[diffKey]) || 0;
  if (curStage >= CAMPAIGN_BOSSES.length) {
    showFmDialog('🏆 TORNEIO CONCLUÍDO', 'Você já concluiu esta chave do Torneio.\n\nUse "Refazer Torneio" (1x por dia) para começar novamente do início!', { titleColor: '#4ade80' });
    return;
  }
  if (Number(boss.id) !== curStage) {
    const nextBoss = CAMPAIGN_BOSSES[curStage];
    showFmDialog('🔒 ORDEM DO TORNEIO', `Enfrente o próximo duelista da chave: ${nextBoss ? nextBoss.name : 'Rodada ' + (curStage + 1)}.`, { titleColor: '#fde047' });
    return;
  }
  if (typeof syncEnergy === 'function') syncEnergy();
  if ((Number(state.energy) || 0) < 1) {
    const waitStr = typeof getEnergyCountdownText === 'function' ? (getEnergyCountdownText() || '05:00') : '05:00';
    showFmDialog('⚡ SEM ENERGIA', `Você precisa de 1 ⚡ para duelar.\nPróxima recarga (+1 ⚡) em ${waitStr}.`, { titleColor: '#f87171' });
    return;
  }
  pendingPreDuelBoss = boss;
  const modal = document.getElementById('modal-preduel');
  if (!modal) { startDuel('campaign', boss); return; }

  const stageChip = document.getElementById('preduel-stage-chip');
  const img = document.getElementById('preduel-portrait');
  const nameEl = document.getElementById('preduel-name');
  const startBtn = document.getElementById('btn-preduel-start');

  if (stageChip) stageChip.textContent = `${String(diffCfg.title || diffKey).toUpperCase()} · ${(boss.round || `RODADA ${boss.id + 1}`).toUpperCase()}`;
  if (img) img.src = boss.portrait || 'assets/bosses/tour_rex.png';
  if (nameEl) nameEl.textContent = boss.name.toUpperCase();

  pendingPreDuelLines = (Array.isArray(boss.lines) && boss.lines.length)
    ? boss.lines
    : [BOSS_PREDUEL_QUOTES[boss.id] || 'Prepare o seu baralho — este duelo não será fácil!'];
  pendingPreDuelLineIdx = 0;
  if (startBtn) startBtn.textContent = pendingPreDuelLines.length > 1 ? 'CONTINUAR ›' : '⚔️ INICIAR DUELO!';

  typePreDuelQuote(pendingPreDuelLines[0]);
  modal.classList.add('open');
}

function advancePreDuelDialogue() {
  if (!pendingPreDuelBoss) return;
  if (pendingPreDuelLineIdx < pendingPreDuelLines.length - 1) {
    pendingPreDuelLineIdx++;
    typePreDuelQuote(pendingPreDuelLines[pendingPreDuelLineIdx]);
    const startBtn = document.getElementById('btn-preduel-start');
    if (startBtn && pendingPreDuelLineIdx >= pendingPreDuelLines.length - 1) {
      startBtn.textContent = '⚔️ INICIAR DUELO!';
    }
    return;
  }
  const b = pendingPreDuelBoss;
  closePreDuelDialogue();
  if (b) startDuel('campaign', b);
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

  const totalFree = typeof getFreePacksLeft === 'function' ? getFreePacksLeft() : Math.max(0, Number(state.freePacksLeft) || 0);
  const shopBg = document.getElementById('hub-svg-badge-shop');
  const mShopBg = document.getElementById('mshop-badge-free');
  if (shopBg) shopBg.style.display = totalFree > 0 ? 'inline' : 'none';
  if (mShopBg) mShopBg.style.display = totalFree > 0 ? 'inline' : 'none';

  const ownedUnique = Object.keys(state.owned || {}).filter(k => (state.owned[k] || 0) > 0).length;
  const totalCards = (typeof cardPool !== 'undefined' && cardPool.length) ? cardPool.length : 240;
  const colTxt = document.getElementById('mmuseum-col-txt');
  if (colTxt) colTxt.textContent = `COLEÇÃO ${ownedUnique}/${totalCards}`;

  const evalTrophies = typeof evaluateTrophies === 'function' ? evaluateTrophies() : [];
  const claimableGoals = evalTrophies.filter(t => t.canClaim).length;
  const sealableDecks = typeof CHARACTER_DECKS !== 'undefined' && typeof isCharacterDeckReady === 'function'
    ? CHARACTER_DECKS.filter(d => isCharacterDeckReady(d)).length
    : 0;
  const museumReady = claimableGoals + sealableDecks;
  const musBg = document.getElementById('hub-svg-badge-museum');
  const mTroBg = document.getElementById('mmuseum-badge-trophies');
  if (musBg) musBg.style.display = museumReady > 0 ? 'inline' : 'none';
  if (mTroBg) mTroBg.style.display = museumReady > 0 ? 'inline' : 'none';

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
    renderRoomSubnav('bazar', 'shrine:temple');
    switchMainScreen('temple');
    return;
  }
  if (roomKey === 'trophies') {
    renderRoomSubnav('palace', 'trophies:main');
    switchMainScreen('trophies');
    return;
  }
  if (roomKey === 'arena') {
    const sub = subKey || 'arena:campaign';
    if (sub === 'arena:deck') {
      const prevBar = activeArenaTab === 'ranked' ? 'arena_ranked' : 'arena_campaign';
      renderRoomSubnav(prevBar, 'arena:deck');
    } else if (sub === 'arena:ranked') {
      renderRoomSubnav('arena_ranked', 'arena:ranked');
    } else {
      renderRoomSubnav('arena_campaign', 'arena:campaign');
    }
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
  if (roomKey === 'cafe') {
    const sub = subKey || 'cafe:training';
    if (sub === 'cafe:training') {
      renderRoomSubnav('cafe_duels', 'cafe:training');
      activeArenaTab = 'challenges';
      switchMainScreen('arena');
    } else if (sub === 'cafe:pvp') {
      renderRoomSubnav('cafe_duels', 'cafe:pvp');
      activeArenaTab = 'pvp';
      switchMainScreen('arena');
    } else if (sub === 'cafe:deck') {
      renderRoomSubnav('cafe_lounge', 'cafe:deck');
      switchMainScreen('deck');
    } else if (sub === 'cafe:collection') {
      renderRoomSubnav('cafe_lounge', 'cafe:collection');
      switchMainScreen('collection');
    } else {
      renderRoomSubnav('cafe_lounge', 'cafe:trade');
      activeShopSubtab = 'trade';
      switchMainScreen('shop');
    }
    return;
  }
  if (roomKey === 'bazar') {
    const sub = subKey || 'bazar:shop';
    if (sub === 'bazar:quiz') {
      renderRoomSubnav(null, null);
      activeArenaTab = 'quiz';
      switchMainScreen('arena');
    } else if (sub === 'bazar:collection') {
      renderRoomSubnav('bazar', 'bazar:collection');
      switchMainScreen('collection');
    } else if (sub === 'bazar:trade') {
      renderRoomSubnav('cafe_lounge', 'cafe:trade');
      activeShopSubtab = 'trade';
      switchMainScreen('shop');
    } else if (sub === 'bazar:fusion') {
      renderRoomSubnav('bazar', 'bazar:fusion');
      activeShopSubtab = 'fusion';
      switchMainScreen('shop');
    } else {
      renderRoomSubnav('bazar', 'bazar:shop');
      activeShopSubtab = 'buy';
      switchMainScreen('shop');
    }
    return;
  }
  if (roomKey === 'palace' || roomKey === 'throne') {
    const sub = subKey || 'palace:collection';
    if (sub === 'palace:profile' || sub === 'throne:profile') {
      renderRoomSubnav('palace', 'palace:profile');
      switchMainScreen('profile');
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
  const sp = document.getElementById('title-splash-overlay');
  const splashOpen = sp && !sp.classList.contains('gone');
  const inActiveDuel = typeof duel !== 'undefined' && Boolean(duel);
  if (targetScreen === 'hub') {
    activePalaceRoom = null;
    closeCityDrawer();
    renderRoomSubnav(null, null);
    if (!splashOpen && !inActiveDuel && typeof AudioEngine !== 'undefined' && typeof AudioEngine.resumeContextTrack === 'function') {
      AudioEngine.resumeContextTrack();
    }
  } else if (!splashOpen && !inActiveDuel && typeof AudioEngine !== 'undefined' && typeof AudioEngine.playTrack === 'function') {
    if (targetScreen === 'deck') AudioEngine.playTrack('deck');
    else if (targetScreen === 'collection' || targetScreen === 'profile' || targetScreen === 'trophies') AudioEngine.playTrack('museum');
    else if (targetScreen === 'temple' || targetScreen === 'shop') AudioEngine.playTrack('shop');
    else if (targetScreen === 'arena') AudioEngine.playTrack(activeModernInterior === 'club' ? 'club' : 'stadium');
  }
  previousMainScreen = currentMainScreen;
  currentMainScreen = targetScreen;

  document.body.classList.toggle('on-city-hub', targetScreen === 'hub');
  document.body.classList.toggle('in-museum-md', targetScreen === 'profile' || targetScreen === 'collection' || targetScreen === 'trophies');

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
  if (targetScreen === 'profile') renderProfileScreen();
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
  const boosterList = (typeof BOOSTER_SETS_META !== 'undefined' && BOOSTER_SETS_META.length) ? BOOSTER_SETS_META : SETS_META;
  if (!boosterList.some(s => s.code === activeTempleSet)) {
    activeTempleSet = boosterList[0].code;
  }
  const setMeta = boosterList.find(s => s.code === activeTempleSet) || boosterList[0];
  document.getElementById('temple-set-code').textContent = setMeta.code;
  document.getElementById('temple-set-name').textContent = setMeta.boosterTitle || setMeta.name;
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

  document.getElementById('temple-set-tabs').innerHTML = boosterList.map(s => {
    const active = s.code === activeTempleSet;
    return `
      <button type="button" data-temple-set="${s.code}" class="temple-set-dot ${active ? 'active' : ''}" title="${s.code} — ${escapeHtml(s.boosterTitle || s.name)}" aria-label="${s.code}"></button>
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
    const packsOpened = Math.max(0, Number(packsBySet[setMeta.parentBooster || code]) || 0);
    const packPillText = setMeta.parentBooster
      ? `📦 Booster ${setMeta.parentBooster} (${packsOpened})`
      : `📦 ${packsOpened} abertos`;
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
                  <span class="col-acc-pill" title="Pacotes abertos desta coleção">${packPillText}</span>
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
let lastFusionResults = [];
let activeFusionBatch = 1;

function getFusionSelectedTotal() {
  return Object.values(fusionSelection).reduce((sum, n) => sum + (n || 0), 0);
}

function collectBatchFusionPlan(sourceRarity, batchCount) {
  const batch = Math.max(1, Number(batchCount) || 1);
  const neededCards = 5 * batch;
  const normalOf = (cid) => (typeof getOwnedCountForVariant === 'function' ? getOwnedCountForVariant(cid, 'normal') : (state.owned[cid] || 0));
  const seen = new Set();
  const picks = {};
  let totalAvailableExcess = 0;
  let pickedTotal = 0;

  for (const c of cardPool) {
    if (c.rarity !== sourceRarity || seen.has(c.id)) continue;
    seen.add(c.id);
    const extra = Math.max(0, normalOf(c.id) - 1);
    if (extra <= 0) continue;
    totalAvailableExcess += extra;
    if (pickedTotal < neededCards) {
      const take = Math.min(extra, neededCards - pickedTotal);
      picks[c.id] = take;
      pickedTotal += take;
    }
  }
  return { ok: pickedTotal === neededCards, totalAvailableExcess, neededCards, picks };
}

function renderFusionLab() {
  const sourceRarity = document.getElementById('fusion-rarity-select').value || 'Comum';
  const targetRarity = FUSION_NEXT_RARITY[sourceRarity] || 'Rara';
  const batch = Math.max(1, Number(activeFusionBatch) || 1);
  const isBatch = batch > 1;

  // Highlight active batch multiplier button
  document.querySelectorAll('.fusion-batch-btn').forEach(btn => {
    const bVal = Number(btn.dataset.fusionBatch) || 1;
    btn.className = `${bVal === batch ? 'fm-btn-gold' : 'fm-btn'} fusion-batch-btn tabular`;
  });

  // Sanitize manual selection against current NORMAL owned counts (protege cópias Holo/Foil/Gold!)
  Object.keys(fusionSelection).forEach(idStr => {
    const cid = Number(idStr);
    const card = cardPool.find(c => c.id === cid);
    const normalCnt = typeof getOwnedCountForVariant === 'function' ? getOwnedCountForVariant(cid, 'normal') : (state.owned[cid] || 0);
    if (!card || card.rarity !== sourceRarity || normalCnt <= 0) {
      delete fusionSelection[cid];
    } else if (fusionSelection[cid] > normalCnt) {
      fusionSelection[cid] = normalCnt;
    }
  });

  const selectedTotal = getFusionSelectedTotal();
  const dustBalance = Math.max(0, Number(state.fusionDust) || 0);
  const dustCost = (typeof FUSION_DUST_COST !== 'undefined' && FUSION_DUST_COST[sourceRarity]) || 50;
  const totalDustCost = dustCost * batch;
  const hasEnoughDust = dustBalance >= totalDustCost;
  const batchPlan = isBatch ? collectBatchFusionPlan(sourceRarity, batch) : null;

  const dustBalEl = document.getElementById('fusion-dust-balance');
  if (dustBalEl) dustBalEl.textContent = dustBalance.toLocaleString('pt-BR');

  const autoBtn = document.getElementById('btn-fusion-auto');
  const clearBtn = document.getElementById('btn-fusion-clear');
  if (autoBtn) autoBtn.disabled = isBatch;
  if (clearBtn) clearBtn.disabled = isBatch;

  document.getElementById('fusion-counter-label').textContent = isBatch
    ? `Repetidas: ${batchPlan.totalAvailableExcess} / ${batchPlan.neededCards} (${batch}x)`
    : `Selecionadas: ${selectedTotal} / 5`;

  // Render 5 visual sacrifice slots -> target rarity
  const slotsWrap = document.getElementById('fusion-visual-slots');
  const targetLbl = document.getElementById('fusion-target-rarity-lbl');
  const targetShort = targetRarity.replace(/\s+Rara/i, '');
  if (targetLbl) targetLbl.textContent = isBatch ? `${targetShort} ×${batch}` : targetShort;
  if (slotsWrap) {
    const srcMap = isBatch ? batchPlan.picks : fusionSelection;
    const flatIds = [];
    Object.keys(srcMap).forEach(idStr => {
      const cid = Number(idStr);
      const cnt = srcMap[cid] || 0;
      for (let i = 0; i < cnt && flatIds.length < 5; i++) flatIds.push(cid);
    });
    slotsWrap.innerHTML = [0, 1, 2, 3, 4].map(idx => {
      const cid = flatIds[idx];
      if (!cid) return `<div class="md-f-slot">+</div>`;
      if (isBatch) {
        return `<div class="md-f-slot filled" title="Seleção automática (repetidas)"><img src="${getCardArtUrl(cid)}" alt="" /></div>`;
      }
      return `<div class="md-f-slot filled" data-remove-fusion-id="${cid}" title="Toque para remover"><img src="${getCardArtUrl(cid)}" alt="" /></div>`;
    }).join('');
  }
  const execBtn = document.getElementById('btn-fusion-execute');
  if (isBatch) {
    execBtn.disabled = !batchPlan.ok || !hasEnoughDust;
    if (!batchPlan.ok) {
      execBtn.textContent = `FALTAM ${(batchPlan.neededCards - batchPlan.totalAvailableExcess).toLocaleString('pt-BR')} REPETIDAS`;
    } else if (!hasEnoughDust) {
      execBtn.textContent = `✨ FALTAM ${(totalDustCost - dustBalance).toLocaleString('pt-BR')} FRAG.`;
    } else {
      execBtn.textContent = `⚗️ FUNDIR ${batch}x (-${totalDustCost.toLocaleString('pt-BR')} FRAG.)`;
    }
  } else {
    execBtn.disabled = selectedTotal !== 5 || !hasEnoughDust;
    if (!hasEnoughDust) {
      execBtn.textContent = `✨ FALTAM ${(totalDustCost - dustBalance).toLocaleString('pt-BR')} FRAG.`;
    } else {
      execBtn.textContent = `⚗️ FUNDIR (-${totalDustCost.toLocaleString('pt-BR')} FRAG.)`;
    }
  }

  const bannerEl = document.getElementById('fusion-result-banner');
  const resultsList = Array.isArray(lastFusionResults) && lastFusionResults.length
    ? lastFusionResults
    : (lastFusionResult ? [lastFusionResult] : []);
  if (resultsList.length === 1) {
    const res = resultsList[0];
    const resCard = res.card;
    const vLabel = res.variant === 'gold' ? '★ GOLD 24K' : res.variant === 'foil' ? '✦ FOIL' : res.variant === 'holo' ? '✧ HOLO' : resCard.rarity;
    bannerEl.style.display = 'flex';
    bannerEl.style.flexDirection = 'row';
    bannerEl.innerHTML = `
      <div style="display:flex; align-items:center; gap:8px; min-width:0;">
        <img src="${getCardArtUrl(resCard.id)}" alt="" style="width:40px; height:40px; object-fit:cover; border:1.5px solid var(--gold-bright); flex-shrink:0;" />
        <div style="min-width:0;">
          <div class="font-cinzel" style="font-size:10px; font-weight:900; color:#4ade80;">FUSÃO CONCLUÍDA!</div>
          <div style="font-size:12px; font-weight:800; color:#fff; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">${escapeHtml(resCard.name)}</div>
          <div style="font-size:10px; color:var(--gold-bright);">${formatCardCode(resCard.num, res.variant, resCard.set)} • ${vLabel}</div>
        </div>
      </div>
      <button type="button" class="fm-btn-gold" data-inspect-fusion-idx="0" style="padding:5px 8px; font-size:9.5px; flex-shrink:0;">VER 3D</button>
    `;
  } else if (resultsList.length > 1) {
    bannerEl.style.display = 'flex';
    bannerEl.style.flexDirection = 'column';
    bannerEl.style.alignItems = 'stretch';
    bannerEl.innerHTML = `
      <div style="display:flex; align-items:center; justify-content:space-between; gap:6px; margin-bottom:4px;">
        <div class="font-cinzel" style="font-size:10px; font-weight:900; color:#4ade80;">FUSÃO ${resultsList.length}x CONCLUÍDA!</div>
        <span style="font-size:9px; color:var(--text-muted);">Toque para ver 3D</span>
      </div>
      <div style="display:grid; grid-template-columns:repeat(2, minmax(0, 1fr)); gap:4px; width:100%;">
        ${resultsList.map((res, idx) => {
          const resCard = res.card;
          const vBadge = res.variant === 'gold' ? '★G' : res.variant === 'foil' ? '✦F' : res.variant === 'holo' ? '✧H' : '';
          return `
            <button type="button" data-inspect-fusion-idx="${idx}" style="display:flex; align-items:center; gap:5px; min-width:0; padding:3px 5px; background:rgba(10,15,31,0.85); border:1px solid ${vBadge ? '#fde047' : 'rgba(212,163,56,0.4)'}; border-radius:4px; cursor:pointer; text-align:left; color:#fff;">
              <img src="${getCardArtUrl(resCard.id)}" alt="" style="width:26px; height:26px; object-fit:cover; border:1px solid var(--gold-mid); flex-shrink:0;" />
              <span style="min-width:0; font-size:9.5px; font-weight:700; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">${vBadge ? `<strong style="color:#fde047;">${vBadge}</strong> ` : ''}${escapeHtml(resCard.name)}</span>
            </button>
          `;
        }).join('')}
      </div>
    `;
  } else {
    bannerEl.style.display = 'none';
  }

  const seenFusionIds = new Set();
  const availableCards = cardPool.filter(c => {
    const normalCnt = typeof getOwnedCountForVariant === 'function' ? getOwnedCountForVariant(c.id, 'normal') : (state.owned[c.id] || 0);
    if (c.rarity !== sourceRarity || normalCnt <= 0 || seenFusionIds.has(c.id)) return false;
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

  const displaySel = isBatch ? batchPlan.picks : fusionSelection;
  gridEl.innerHTML = availableCards.map(card => {
    const ownedCnt = typeof getOwnedCountForVariant === 'function' ? getOwnedCountForVariant(card.id, 'normal') : (state.owned[card.id] || 0);
    const selCnt = displaySel[card.id] || 0;
    const canAdd = !isBatch && selCnt < ownedCnt && selectedTotal < 5;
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
          <button type="button" class="fm-btn fusion-dec-btn" data-fid="${card.id}" style="min-width:0; padding:3px 0; font-size:11px;" ${isBatch || selCnt <= 0 ? 'disabled' : ''}>-</button>
          <span style="font-size:10px; font-weight:900; color:${selCnt > 0 ? '#fde047' : 'var(--text-muted)'};">${selCnt}/${ownedCnt}</span>
          <button type="button" class="fm-btn-gold fusion-inc-btn" data-fid="${card.id}" style="min-width:0; padding:3px 0; font-size:11px;" ${!canAdd ? 'disabled' : ''}>+</button>
        </div>
      </div>
    `;
  }).join('');
}

function autoSelectFusionCards() {
  if ((Number(activeFusionBatch) || 1) > 1) return;
  const sourceRarity = document.getElementById('fusion-rarity-select').value || 'Comum';
  fusionSelection = {};
  const normalOf = (cid) => (typeof getOwnedCountForVariant === 'function' ? getOwnedCountForVariant(cid, 'normal') : (state.owned[cid] || 0));
  const seenAuto = new Set();
  const candidates = cardPool.filter(c => {
    if (c.rarity !== sourceRarity || normalOf(c.id) <= 0 || seenAuto.has(c.id)) return false;
    seenAuto.add(c.id);
    return true;
  });
  let needed = 5;

  // First pass: consume excess Normal duplicates (> 1 copy) so player keeps at least 1 Normal + all Specials
  for (const c of candidates) {
    if (needed <= 0) break;
    const extra = Math.max(0, normalOf(c.id) - 1);
    if (extra > 0) {
      const take = Math.min(extra, needed);
      fusionSelection[c.id] = (fusionSelection[c.id] || 0) + take;
      needed -= take;
    }
  }

  // Second pass: if still < 5, use remaining Normal copies
  if (needed > 0) {
    for (const c of candidates) {
      if (needed <= 0) break;
      const already = fusionSelection[c.id] || 0;
      const avail = normalOf(c.id) - already;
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
  const sourceRarity = document.getElementById('fusion-rarity-select').value || 'Comum';
  const targetRarity = FUSION_NEXT_RARITY[sourceRarity];
  if (!targetRarity) return;

  const batch = Math.max(1, Number(activeFusionBatch) || 1);
  const isBatch = batch > 1;
  const dustCost = (typeof FUSION_DUST_COST !== 'undefined' && FUSION_DUST_COST[sourceRarity]) || 50;
  const totalDustCost = dustCost * batch;
  const curDust = Math.max(0, Number(state.fusionDust) || 0);
  if (curDust < totalDustCost) return;

  let consumeMap = null;
  if (isBatch) {
    const plan = collectBatchFusionPlan(sourceRarity, batch);
    if (!plan.ok) return;
    consumeMap = plan.picks;
  } else {
    if (getFusionSelectedTotal() !== 5) return;
    consumeMap = { ...fusionSelection };
  }

  // Verify NORMAL ownership before consuming (never consumes Holo/Foil/Gold; in batch mode strictly preserves >= 1 copy!)
  for (const [idStr, qty] of Object.entries(consumeMap)) {
    const cid = Number(idStr);
    const normalCnt = typeof getOwnedCountForVariant === 'function' ? getOwnedCountForVariant(cid, 'normal') : (state.owned[cid] || 0);
    if (isBatch) {
      if (normalCnt - qty < 1) return;
    } else if (normalCnt < qty) {
      return;
    }
  }

  // Consume Fusion Dust and the 5 * batch cards
  state.fusionDust = curDust - totalDustCost;
  for (const [idStr, qty] of Object.entries(consumeMap)) {
    const cid = Number(idStr);
    state.owned[cid] = Math.max(0, (state.owned[cid] || 0) - qty);
  }
  fusionSelection = {};

  // Forge `batch` random cards from target rarity using standard variant odds
  const targetPool = cardPool.filter(c => c.rarity === targetRarity);
  const pool = targetPool.length ? targetPool : cardPool;
  const forgedList = [];
  for (let i = 0; i < batch; i++) {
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
    forgedList.push({ card: forgedCard, variant });
  }
  state.stats.fusionsPerformed = (state.stats.fusionsPerformed || 0) + batch;
  if (typeof recordMissionProgress === 'function') recordMissionProgress('shopAction', batch);

  lastFusionResults = forgedList;
  lastFusionResult = forgedList[0] || null;
  saveState();
  updateHUD();
  renderFusionLab();
}

function renderShop() {
  const buySellBar = document.getElementById('shop-buy-sell-bar');
  if (buySellBar) {
    buySellBar.style.display = (activeShopSubtab === 'buy' || activeShopSubtab === 'sell') ? 'flex' : 'none';
  }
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
    let totalExtra = 0;
    const seenSellIds = new Set();

    cardPool.forEach(card => {
      if (seenSellIds.has(card.id)) return;
      seenSellIds.add(card.id);
      const normalCnt = typeof getOwnedCountForVariant === 'function' ? getOwnedCountForVariant(card.id, 'normal') : (state.owned[card.id] || 0);
      if (normalCnt > 1) {
        const extra = normalCnt - 1;
        const info = RARITY_CONFIG[card.rarity] || RARITY_CONFIG['Comum'];
        const val = extra * info.sell;
        totalValue += val;
        totalExtra += extra;
        dups.push({ card, extra, unitSell: info.sell, totalSell: val });
      }
    });

    const dupBadgeEl = document.getElementById('dup-total-badge');
    if (dupBadgeEl) dupBadgeEl.textContent = totalExtra.toLocaleString('pt-BR');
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

function updateDeckFilterBadge() {
  const fType = (document.getElementById('deck-builder-filter') && document.getElementById('deck-builder-filter').value) || 'ALL';
  const fAttr = (document.getElementById('deck-builder-attr') && document.getElementById('deck-builder-attr').value) || 'ALL';
  const fSort = (document.getElementById('deck-builder-sort') && document.getElementById('deck-builder-sort').value) || 'DEFAULT';
  const fStars = (document.getElementById('deck-builder-stars') && document.getElementById('deck-builder-stars').value) || 'ALL';
  const fAtk = (document.getElementById('deck-builder-atk') && document.getElementById('deck-builder-atk').value) || 'ALL';
  const fDef = (document.getElementById('deck-builder-def') && document.getElementById('deck-builder-def').value) || 'ALL';
  const searchVal = ((document.getElementById('deck-builder-search') && document.getElementById('deck-builder-search').value) || '').trim();

  let activeCount = 0;
  if (fType !== 'ALL') activeCount++;
  if (fAttr !== 'ALL') activeCount++;
  if (fSort !== 'DEFAULT') activeCount++;
  if (fStars !== 'ALL') activeCount++;
  if (fAtk !== 'ALL') activeCount++;
  if (fDef !== 'ALL') activeCount++;

  const badge = document.getElementById('deck-filter-badge');
  const toggleBtn = document.getElementById('btn-deck-toggle-filters');
  const resetBtn = document.getElementById('btn-deck-reset-filters');
  if (badge) {
    badge.textContent = String(activeCount);
    badge.style.display = activeCount > 0 ? 'inline-flex' : 'none';
  }
  if (toggleBtn) toggleBtn.classList.toggle('has-active', activeCount > 0);
  if (resetBtn) resetBtn.style.display = (activeCount > 0 || searchVal.length > 0) ? 'inline-flex' : 'none';
}

function renderDeckBuilder() {
  sanitizeCustomDeck();
  const activeSlot = ensureDeckSlots();
  const deckIds = state.customDeck;
  const reqSize = typeof DECK_REQUIRED_SIZE !== 'undefined' ? DECK_REQUIRED_SIZE : 30;
  const count = deckIds.length;
  const isValid = count === reqSize;
  const deckPower = getDeckPower(deckIds);

  document.getElementById('deck-power-badge').textContent = `${deckPower.toLocaleString('pt-BR')} DP`;
  document.getElementById('deck-builder-count').textContent = `${count} / ${reqSize}`;

  // Render 3 saved deck slot buttons
  const slotsBar = document.getElementById('deck-slots-bar');
  if (slotsBar) {
    slotsBar.innerHTML = state.decks.map((slot, idx) => {
      const isAct = idx === state.activeDeckSlot;
      const pwr = getDeckPower(slot.cards);
      return `
        <button type="button" class="${isAct ? 'fm-btn-gold' : 'fm-btn'} deck-slot-btn tabular" data-deck-slot="${idx}" style="padding:3px 3px; font-size:8.5px; line-height:1.1; display:flex; flex-direction:column; align-items:center;">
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
    statusEl.textContent = isValid ? `Deck Custom Válido (${reqSize}/${reqSize}) ✓` : `Faltam ${Math.max(0, reqSize - count)} carta(s)`;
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
      attrSummaryEl.textContent = 'Cartas no Deck';
    }
  }

  const currentEl = document.getElementById('deck-builder-current');
  if (!count) {
    currentEl.innerHTML = `<span style="font-size:10.5px; color:var(--text-muted); padding:4px;">Slot vazio.</span>`;
  } else {
    currentEl.innerHTML = deckIds.map((entry, idx) => {
      const { id: cid, variant } = parseDeckEntry(entry);
      const card = cardPool.find(c => c.id === cid) || FALLBACK_CARDS[0];
      const hasFx = typeof getDuelMonsterEffect === 'function' && Boolean(getDuelMonsterEffect(card));
      const bColor = variant === 'gold' ? '#fef08a' : variant === 'foil' ? '#38bdf8' : variant === 'holo' ? '#f0abfc' : 'var(--gold-bright)';
      const bShadow = variant === 'gold' ? '0 0 8px rgba(250,204,21,0.85)' : variant === 'foil' ? '0 0 7px rgba(56,189,248,0.75)' : variant === 'holo' ? '0 0 7px rgba(232,121,249,0.7)' : 'none';
      const vTag = variant === 'gold' ? '★' : variant === 'foil' ? '✦' : variant === 'holo' ? '◈' : '';
      return `
        <div class="deck-remove-btn" data-deck-remove-idx="${idx}" data-card-id="${card.id}" data-card-variant="${variant}" style="flex:0 0 38px; position:relative; border:1.5px solid ${bColor}; box-shadow:${bShadow}; background:#0b0805; cursor:pointer;">
          ${hasFx ? `<span style="position:absolute; top:1px; left:1px; z-index:4; padding:0 2px; font-size:7px; font-weight:900; background:rgba(88,28,135,0.92); color:#f5d0fe; border:1px solid #e879f9; line-height:9px; pointer-events:none;">⚡</span>` : ''}
          ${vTag ? `<span style="position:absolute; top:1px; right:1px; z-index:4; padding:0 2px; font-size:7px; font-weight:900; background:rgba(10,14,26,0.92); color:${bColor}; line-height:9px; pointer-events:none;">${vTag}</span>` : ''}
          <img src="${getCardArtUrl(card.id)}" alt="" style="width:36px; height:36px; object-fit:cover; display:block;" />
          <div style="font-size:7px; font-weight:800; color:#fca5a5; text-align:center; background:#190c0c; line-height:10px;">- REM</div>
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
  if (typeof updateDeckFilterBadge === 'function') updateDeckFilterBadge();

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
  12580477: 3000, // Raigeki
  83764718: 2950, // Reviver Monstro
  44095762: 2950, // Força Espelho
  53129443: 2900, // Buraco Negro
  4031928:  2900, // Mudança de Coração
  18144507: 2800, // Espanador de Penas da Harpia
  66788016: 2750, // Fissura
  77754944: 2750, // Ruína Generalizada
  72302403: 2700, // Espadas da Luz Reveladora
  // Tier A — Armadilhas & utilitárias fortes do FM1/FM2
  15361130: 2650, // Fio Invisível
  37390589: 2650, // Kunai com Corrente
  62279055: 2650, // Cilindro Mágico
  41356845: 2600, // Buraco Armadilha Ácido
  29267084: 2600, // Feitiço Sombra
  4206964:  2550, // Buraco Armadilha
  78977532: 2500, // Armadilha de Urso
  19613556: 2500, // Tempestade Pesada
  18807109: 2450, // Círculo da Profecia
  5318639:  2400  // Tufão Espacial Místico
};

// Magias/Armadilhas fracas ou situacionais bloqueadas do montador automático (só entram se não houver outras 30 cartas na conta)
const LOW_IMPACT_ST_IDS = new Set([
  // Curas fracas / puras
  58074572, // Mooyan Curry (+200 LP)
  38199696, // Remédio Vermelho (+500 LP)
  11868825, // Remédio Secreto dos Goblins (+600 LP)
  47852924, // Alma do Puro (+800 LP)
  84257640, // Dian Keto (+1000 LP)
  // Danos fracos / puros
  76103675, // Faíscas (200 dano)
  46130346, // Hinotama (500 dano)
  73134081, // Chama Final (600 dano)
  73134082, // Chama Final (600 dano)
  19523799, // Ookazi (800 dano)
  46918794, // Fogo Medonho (1000 / -500)
  // Situacionais mortas / nichadas
  40633297, // Alergia ao Simochi
  4149689,  // Leque Goblin
  69666645, // Quebra-Maldição
  95051344, // Descanso Eterno
  50045299, // Jarro de Captura de Dragões
  3027001,  // Armadilha Falsa
  42578427, // Eatgaboon
  15083728, // Casa de Fita Adesiva
  77622396, // Armadilha de Inversão
  90873992, // Eliminação de Guerreiros
  20101223, // Fôlego da Luz
  21323861, // Chuva Ácida
  56606928, // Aridez Eterna
  94716515, // Aerossol Erradicador
  63102017, // Impedir a Defesa
  45895206, // Luz que Penetra as Trevas
  24094653, // Polimerização
  64389297, // Labirinto Mágico (liberado se tiver Paredes do Labirinto)
  90219263  // Egotista Elegante (liberado se tiver 2+ Harpias)
]);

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

  // Exceções sinérgicas de cartas nichadas
  if (id === 90219263) {
    const harpieCnt = chosenMonsters.filter(m => Number(m.id) === 76812113 || Number(m.id) === 12206212).length;
    return harpieCnt >= 2 ? 2050 : 0;
  }
  if (id === 64389297) {
    return chosenMonsters.some(m => Number(m.id) === 67284908) ? 2000 : 0;
  }
  if (LOW_IMPACT_ST_IDS.has(id)) return 0;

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

  // Outras Magias / Armadilhas genéricas (apenas remoção/compra/revive/reativas — ignora curas e burns fracos!)
  const cardType = String(card.type || '');
  if (cardType.includes('Trap')) {
    const isReactive = typeof isExtendedReactiveTrap === 'function' && isExtendedReactiveTrap(card);
    return isReactive ? 2150 : 0;
  }
  if (String(card.race || '') === 'Ritual') return 0;
  const desc = String(card.desc || '').toLowerCase();
  if (desc.includes('destr') || desc.includes('compre') || desc.includes('reviv')) return 1900;
  return 0;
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
      const dpWeight = maxDP <= 2600 ? 6.0 : (maxDP <= 3200 ? 3.5 : 1.5);
      return (monScore(b) - getCardPower(b) * dpWeight) - (monScore(a) - getCardPower(a) * dpWeight);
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

  // ==================== FASE 1: NÚCLEO DE MONSTROS (MOTORES AUXILIARES <1000 ATK + CURVA + SINERGIA) ====================
  const isAuxMon = (c) => {
    const tp = String(c.type || '');
    if (!tp.includes('Monster') || tp.includes('Effect') || tp.includes('Flip') || tp.includes('Toon')) return false;
    if (exodiaSet.has(c.id)) return false;
    return (Number(c.atk) || 0) < 1000 && (Number(c.def) || 0) < 1400;
  };
  const targetMonsTotal = 21;
  if (focusAttr) {
    const isElFocus = ['FIRE', 'WATER', 'EARTH', 'WIND', 'LIGHT', 'DARK'].includes(focusAttr);
    const matchFocus = (c) => isElFocus
      ? String(c.attribute || '').toUpperCase() === focusAttr
      : String(c.race || '') === focusAttr;
    const attrMons = validMons.filter(matchFocus);
    fillFrom(sortBucket(attrMons.filter(c => isAuxMon(c))), 3, 2);
    fillFrom(sortBucket(attrMons.filter(c => lvlOf(c) <= 4 && !isAuxMon(c))), 8, 3);
    fillFrom(sortBucket(attrMons.filter(c => lvlOf(c) >= 5 && lvlOf(c) <= 6)), 3, 2);
    fillFrom(sortBucket(attrMons.filter(c => lvlOf(c) >= 7)), 2, 2);
    const curAttr = deck.filter(c => isMon(c) && matchFocus(c)).length;
    if (curAttr < 14) fillFrom(sortBucket(attrMons), 14 - curAttr, 3);
  }

  const countStars = (minL, maxL) => deck.filter(c => isMon(c) && lvlOf(c) >= minL && lvlOf(c) <= maxL).length;
  const countAux = () => deck.filter(isAuxMon).length;
  const auxPool = [...validMons.filter(isAuxMon)].sort((a, b) => ((Number(b.atk) || 0) + (Number(b.def) || 0)) - ((Number(a.atk) || 0) + (Number(a.def) || 0)));
  const lowPool = sortBucket(validMons.filter(c => lvlOf(c) <= 4 && !isAuxMon(c)));
  const allLowPool = sortBucket(validMons.filter(c => lvlOf(c) <= 4));
  const midPool = sortBucket(validMons.filter(c => lvlOf(c) >= 5 && lvlOf(c) <= 6));
  const highPool = sortBucket(validMons.filter(c => lvlOf(c) >= 7));

  const targetAux = (maxDP > 0 && maxDP <= 2600) ? 7 : (maxDP > 0 && maxDP <= 3800) ? 5 : 4;
  const targetLow = lowStarOnly ? targetMonsTotal : 15;
  const targetMid = lowStarOnly ? 0 : (maxDP > 0 && maxDP <= 2600 ? 2 : 4);
  const targetHigh = lowStarOnly ? 0 : (maxDP > 0 && maxDP <= 3100 ? 0 : (maxDP > 0 && maxDP <= 4600 ? 1 : 2));

  if (countAux() < targetAux) fillFrom(auxPool, targetAux - countAux(), 2);
  if (countStars(1, 4) < targetLow) fillFrom(lowPool, targetLow - countStars(1, 4), 2);
  if (targetMid > 0 && countStars(5, 6) < targetMid) fillFrom(midPool, targetMid - countStars(5, 6), 2);
  if (targetHigh > 0 && countStars(7, 12) < targetHigh) fillFrom(highPool, targetHigh - countStars(7, 12), 2);
  if (deck.length < targetMonsTotal) fillFrom(allLowPool, targetMonsTotal - deck.length, 3);

  // ==================== FASE 2: MAGIAS & ARMADILHAS COM SINERGIA REAL ====================
  const chosenMonsters = deck.filter(isMon);
  const scoredST = allSpellsTraps
    .map(c => ({ card: c, score: scoreSpellTrapForDeck(c, chosenMonsters) }))
    .filter(x => x.score > 0) // Descarta Equips incompatíveis e Campos inúteis!
    .sort((a, b) => b.score - a.score);

  let fieldAdded = 0;
  let equipAdded = 0;
  const MAX_FIELDS = 2;
  const MAX_EQUIPS = 5;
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
  if (deck.length < DECK_MAX_SIZE) fillFrom(allLowPool, DECK_MAX_SIZE - deck.length, 3);
  if (deck.length < DECK_MAX_SIZE) fillFrom(scoredST.map(x => x.card), DECK_MAX_SIZE - deck.length, 3);
  if (deck.length < DECK_MAX_SIZE) fillFrom(sortBucket(validMons), DECK_MAX_SIZE - deck.length, 3);
  if (deck.length < DECK_MAX_SIZE) fillFrom(pool.filter(c => !exodiaSet.has(c.id)), DECK_MAX_SIZE - deck.length, 3);

  // ==================== FASE 4: RESPEITAR LIMITE DE DP MANTENDO 30 CARTAS ====================
  if (maxDP > 0 && getDeckPower(deck) > maxDP) {
    const cheapMons = [...validMons].sort((a, b) => getCardPower(a) - getCardPower(b));
    const cheapAttrMons = focusAttr
      ? cheapMons.filter(c => {
          const isEl = ['FIRE', 'WATER', 'EARTH', 'WIND', 'LIGHT', 'DARK'].includes(focusAttr);
          return isEl ? String(c.attribute || '').toUpperCase() === focusAttr : String(c.race || '') === focusAttr;
        })
      : [];
    const cheapST = scoredST.map(x => x.card).sort((a, b) => getCardPower(a) - getCardPower(b));
    const cheapAny = [...cheapMons, ...cheapST].sort((a, b) => getCardPower(a) - getCardPower(b));

    let guard = 0;
    while (getDeckPower(deck) > maxDP && guard < 120) {
      guard++;
      const order = deck
        .map((c, idx) => ({ c, idx, p: getCardPower(c) }))
        .sort((a, b) => b.p - a.p);

      let swapped = false;
      for (const { c: curCard, idx: worstIdx, p: worstPwr } of order) {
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
          candidates = cheapST.length ? cheapST : cheapAny;
        } else if (curMatchesFocus && attrCount <= 8) {
          candidates = cheapAttrMons.length ? cheapAttrMons : cheapMons;
        } else {
          candidates = curIsMon ? cheapMons : (cheapST.length ? cheapST : cheapAny);
        }

        let replacement = candidates.find(cand =>
          cand.id !== curCard.id &&
          getCardPower(cand) < worstPwr &&
          (usedCounts[cand.id] || 0) < maxCopiesOf(cand)
        );
        if (!replacement) {
          replacement = cheapAny.find(cand =>
            cand.id !== curCard.id &&
            getCardPower(cand) < worstPwr &&
            (usedCounts[cand.id] || 0) < maxCopiesOf(cand)
          );
        }
        if (replacement) {
          usedCounts[curCard.id] = Math.max(0, (usedCounts[curCard.id] || 1) - 1);
          usedCounts[replacement.id] = (usedCounts[replacement.id] || 0) + 1;
          deck[worstIdx] = replacement;
          swapped = true;
          break;
        }
      }
      if (!swapped) break;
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

  const reqSize = typeof DECK_REQUIRED_SIZE !== 'undefined' ? DECK_REQUIRED_SIZE : 30;
  activeSlot.cards = encodedDeck;
  state.customDeck = activeSlot.cards;
  state.useCustomDeck = encodedDeck.length === reqSize;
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

  const challengesHtml = ARENA_CHALLENGES.map(ch => {
    const cleared = Boolean(state.challengeFirstClear && state.challengeFirstClear[ch.id]);
    const rewardLabel = cleared
      ? `🪙 +${ch.rewardGold || 180} G`
      : `🪙 +${ch.rewardGold} G · 🎁 +${ch.rewardPacks} Booster (1ª Vit.)`;

    return `
      <div class="md-duelist-card">
        <div class="md-d-av">
          <img src="${ch.portrait || 'assets/bosses/cafe_villager1.png'}" alt="${escapeHtml(ch.name)}" draggable="false" />
        </div>
        <div style="flex:1; min-width:0;">
          <div class="font-cinzel" style="font-size:12px; font-weight:800; color:${cleared ? '#86efac' : '#f4f7ff'};">
            ${escapeHtml(ch.name)} ${cleared ? '✓' : ''}
          </div>
          <div style="font-size:10px; color:#5cb8ff; font-weight:700; margin-top:1px;">${escapeHtml(ch.desc)}</div>
          <div class="tabular" style="font-size:9.5px; color:#fde047; font-weight:700; margin-top:3px;">
            ${rewardLabel}
          </div>
        </div>
        <button type="button" class="fm-btn-gold start-challenge-btn" data-challenge-id="${ch.id}" style="padding:7px 10px; font-size:10px; flex-shrink:0;">
          DUELAR
        </button>
      </div>
    `;
  }).join('');

  let cafeDuelistsHtml = '';
  if (typeof hasUnlockedCafeTournamentDuelists === 'function' && hasUnlockedCafeTournamentDuelists() && typeof CAMPAIGN_BOSSES !== 'undefined') {
    cafeDuelistsHtml = `
      <div class="md-round-hdr" style="margin-top:6px;">☕ DUELISTAS DO TORNEIO</div>
      ${CAMPAIGN_BOSSES.map(b => `
        <div class="md-duelist-card">
          <div class="md-d-av">
            <img src="${b.portrait || 'assets/bosses/tour_rex.png'}" alt="${escapeHtml(b.name)}" draggable="false" />
          </div>
          <div style="flex:1; min-width:0;">
            <div class="font-cinzel" style="font-size:12px; font-weight:800; color:#f4f7ff;">${escapeHtml(b.name)}</div>
            <div style="font-size:10px; color:#5cb8ff; font-weight:700;">${escapeHtml(b.themeLabel || b.title || '')}</div>
          </div>
          <button type="button" class="fm-btn-gold start-cafe-boss-btn" data-cafe-boss-id="${b.id}" style="padding:7px 10px; font-size:10px; flex-shrink:0;">DUELAR</button>
        </div>
      `).join('')}
    `;
  }

  listEl.innerHTML = challengesHtml + cafeDuelistsHtml;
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
    const curRankIdx = Number(state.rankedTierIdx) || 0;
    const bossListEl = document.getElementById('campaign-boss-list');
    const diffKey = (typeof TOURNAMENT_DIFFICULTIES !== 'undefined' && TOURNAMENT_DIFFICULTIES[activeTournamentDifficulty])
      ? activeTournamentDifficulty
      : 'normal';
    const diffCfg = (typeof TOURNAMENT_DIFFICULTIES !== 'undefined' && TOURNAMENT_DIFFICULTIES[diffKey])
      ? TOURNAMENT_DIFFICULTIES[diffKey]
      : { title: 'Normal', rewardMult: 1, dpMul: 1 };
    const reqIdx = typeof getTournamentDifficultyReqRank === 'function'
      ? getTournamentDifficultyReqRank(diffKey)
      : (typeof TOURNAMENT_REQUIRED_RANK_IDX !== 'undefined' ? TOURNAMENT_REQUIRED_RANK_IDX : 5);

    document.querySelectorAll('#tour-diff-bar [data-tour-diff]').forEach(btn => {
      const dKey = btn.dataset.tourDiff;
      const dReq = typeof getTournamentDifficultyReqRank === 'function' ? getTournamentDifficultyReqRank(dKey) : 5;
      const dLocked = curRankIdx < dReq;
      const dTitle = (typeof TOURNAMENT_DIFFICULTIES !== 'undefined' && TOURNAMENT_DIFFICULTIES[dKey])
        ? TOURNAMENT_DIFFICULTIES[dKey].title
        : dKey;
      btn.classList.toggle('active', dKey === diffKey);
      btn.classList.toggle('locked', dLocked);
      btn.textContent = dLocked ? `🔒 ${dTitle}` : dTitle;
    });

    if (curRankIdx < reqIdx) {
      const reqName = (typeof RANKED_TIERS !== 'undefined' && RANKED_TIERS[reqIdx]) ? RANKED_TIERS[reqIdx] : 'CAMPEÃO';
      const curName = (typeof RANKED_TIERS !== 'undefined' && RANKED_TIERS[curRankIdx]) ? RANKED_TIERS[curRankIdx] : 'BRONZE';
      const lockTitle = diffKey === 'normal' ? 'TORNEIO BLOQUEADO' : `${String(diffCfg.title || diffKey).toUpperCase()} BLOQUEADO`;
      bossListEl.innerHTML = `
        <div class="fm-window-lapis" style="padding:18px 14px; text-align:center; display:flex; flex-direction:column; align-items:center; gap:9px;">
          ${buildRankEmblemSVG(reqIdx, 72)}
          <div class="font-cinzel" style="font-size:14px; font-weight:900; color:#fde047; letter-spacing:1px;">🔒 ${escapeHtml(lockTitle)}</div>
          <div style="font-size:12px; color:#e2e8f0; line-height:1.45;">
            Ranque necessário: <strong style="color:#fde047;">${escapeHtml(reqName)}</strong> · Seu ranque: <strong style="color:#7dd3fc;">${escapeHtml(curName)}</strong>
          </div>
          <button type="button" class="fm-btn-gold" onclick="activeArenaTab='ranked'; renderArenaHub();" style="padding:9px 16px; font-size:11px; margin-top:4px;">⚔️ IR PARA RANQUEADA</button>
        </div>
      `;
    } else {
      const diffClears = (state.tournamentDiffClears && state.tournamentDiffClears[diffKey])
        ? state.tournamentDiffClears[diffKey]
        : {};
      if (!state.tournamentStageByDiff || typeof state.tournamentStageByDiff !== 'object') {
        state.tournamentStageByDiff = { normal: Number(state.campaignUnlocked) || 0, hard: 0, legend: 0 };
      }
      const curStage = Number.isFinite(Number(state.tournamentStageByDiff[diffKey]))
        ? Math.max(0, Math.min(CAMPAIGN_BOSSES.length, Number(state.tournamentStageByDiff[diffKey])))
        : 0;
      const runCleared = curStage >= CAMPAIGN_BOSSES.length;
      const canRestart = typeof canRestartTournamentToday === 'function' ? canRestartTournamentToday() : false;

      const restartBannerHtml = runCleared ? `
        <div class="fm-window-lapis" style="padding:12px 14px; text-align:center; display:flex; flex-direction:column; align-items:center; gap:7px;">
          <div class="font-cinzel" style="font-size:13px; font-weight:900; color:#4ade80; letter-spacing:0.06em;">🏆 TORNEIO CONCLUÍDO (${escapeHtml(String(diffCfg.title || diffKey).toUpperCase())})</div>
          ${canRestart
            ? `<button type="button" id="btn-tour-restart" class="fm-btn-gold" data-tour-restart-diff="${diffKey}" style="padding:8px 16px; font-size:10.5px;">↻ REFAZER TORNEIO</button>`
            : `<div style="font-size:11px; color:var(--pc-ink-faint); font-weight:700;">Nova tentativa disponível amanhã</div>`}
        </div>` : '';

      const rounds = [];
      const byRound = {};
      CAMPAIGN_BOSSES.forEach(b => {
        const rName = b.round || 'Torneio Mundial';
        if (!byRound[rName]) {
          byRound[rName] = [];
          rounds.push(rName);
        }
        byRound[rName].push(b);
      });

      bossListEl.innerHTML = restartBannerHtml + rounds.map(rName => {
        const cardsHtml = byRound[rName].map(b => {
          const clearedThisDiff = Boolean(diffClears[b.id]);
          const relicOwned = Boolean(state.campaignFirstClear && state.campaignFirstClear[b.id]);
          const clearedInRun = b.id < curStage;
          const isCurrent = b.id === curStage;
          const isLockedFuture = b.id > curStage;
          const rw = (typeof getTournamentBossReward === 'function')
            ? getTournamentBossReward(b, diffKey, !clearedThisDiff)
            : { gold: b.reward, dust: b.dustReward || 25 };
          const goldVal = rw.gold;
          const dustVal = rw.dust;
          const relic = MILLENNIUM_RELICS.find(r => r.bossId === b.id);
          const relicShort = relic ? String(relic.name).replace(/\s+do\s+Milênio/i, '') : '';
          const cardCls = isLockedFuture ? 'locked' : (isCurrent ? 'next' : '');
          const btnHtml = isLockedFuture
            ? `<span style="font-size:12px; color:#8ea8d4; font-weight:800; padding:0 6px;">🔒</span>`
            : (clearedInRun
              ? `<span style="font-size:10px; color:#4ade80; font-weight:800; padding:0 4px; white-space:nowrap;">✓ VENCIDO</span>`
              : `<button type="button" class="fm-btn-gold start-boss-btn" data-boss-id="${b.id}" style="padding:7px 10px; font-size:10px; flex-shrink:0;">DESAFIAR</button>`);

          return `
            <div class="md-duelist-card ${cardCls}">
              <div class="md-d-av">
                <img src="${b.portrait || 'assets/bosses/tour_rex.png'}" alt="${escapeHtml(b.name)}" draggable="false" />
              </div>
              <div style="flex:1; min-width:0;">
                <div class="font-cinzel" style="font-size:12px; font-weight:800; color:${clearedInRun ? '#86efac' : '#f4f7ff'}; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">
                  ${escapeHtml(b.name)} ${clearedInRun ? '✓' : ''}
                </div>
                <div style="font-size:10px; color:#5cb8ff; font-weight:700; margin-top:1px;">
                  ${escapeHtml(b.themeLabel || b.title || '')}
                </div>
                <div style="display:flex; flex-wrap:wrap; gap:4px; margin-top:4px;">
                  <span class="md-dtag tabular">🪙 +${goldVal.toLocaleString('pt-BR')} G</span>
                  <span class="md-dtag tabular" style="color:#f5d0fe; border-color:rgba(232,121,249,0.45);">✨ +${dustVal} Frag.</span>
                  ${relic ? `<span class="md-dtag relic"><img src="${relic.img || relic.icon}" alt="" /> ${escapeHtml(relicShort)}${relicOwned ? ' ✓' : ''}</span>` : ''}
                </div>
              </div>
              ${btnHtml}
            </div>`;
        }).join('');
        return `<div class="md-round-hdr">${escapeHtml(rName)}</div>${cardsHtml}`;
      }).join('');
    }
  } else if (activeArenaTab === 'challenges') {
    renderArenaChallenges();
  } else if (activeArenaTab === 'ranked') {
    const tierIdx = Number(state.rankedTierIdx) || 0;
    const tierName = (typeof RANKED_TIERS !== 'undefined' && RANKED_TIERS[tierIdx]) ? RANKED_TIERS[tierIdx] : 'BRONZE';
    const dpCap = (typeof RANKED_DP_CAPS !== 'undefined') ? RANKED_DP_CAPS[tierIdx] : null;
    const emblemEl = document.getElementById('ranked-tier-emblem');
    if (emblemEl) emblemEl.innerHTML = buildRankEmblemSVG(tierIdx, 66);
    document.getElementById('ranked-tier-name').textContent = tierName;
    const dpCapEl = document.getElementById('ranked-dp-cap-pill');
    if (dpCapEl) {
      dpCapEl.textContent = dpCap
        ? `⚡ Limite do Rank: ${dpCap.toLocaleString('pt-BR')} DP`
        : '⚡ Sem limite de DP';
    }
    document.getElementById('ranked-win-streak').textContent = `${state.rankedWinStreak} / 5`;
    document.getElementById('ranked-loss-streak').textContent = `${state.rankedLossStreak} / 3`;

    const winDots = document.getElementById('ranked-win-dots');
    if (winDots) {
      winDots.innerHTML = [0,1,2,3,4].map(i => `<span class="md-dot ${i < (state.rankedWinStreak || 0) ? 'win' : ''}"></span>`).join('');
    }
    const lossDots = document.getElementById('ranked-loss-dots');
    if (lossDots) {
      lossDots.innerHTML = [0,1,2].map(i => `<span class="md-dot ${i < (state.rankedLossStreak || 0) ? 'loss' : ''}"></span>`).join('');
    }
    const deckNmEl = document.getElementById('ranked-active-deck-name');
    const deckSubEl = document.getElementById('ranked-active-deck-sub');
    if (deckNmEl && deckSubEl) {
      const reqSize = typeof DECK_REQUIRED_SIZE !== 'undefined' ? DECK_REQUIRED_SIZE : 30;
      if (state.useCustomDeck && Array.isArray(state.customDeck) && state.customDeck.length === reqSize) {
        const slot = (state.decks && state.decks[state.activeDeckSlot]) ? state.decks[state.activeDeckSlot] : null;
        const dp = typeof getDeckPower === 'function' ? getDeckPower(state.customDeck) : 0;
        deckNmEl.textContent = (slot && slot.name) ? slot.name : `Deck ${(state.activeDeckSlot || 0) + 1}`;
        deckSubEl.textContent = `${state.customDeck.length} cartas · ${dp.toLocaleString('pt-BR')} DP`;
      } else {
        deckNmEl.textContent = 'Auto-Deck';
        deckSubEl.textContent = '';
      }
    }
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

const MD_TROPHY_MEDAL_PALETTE = {
  locked:   { label: 'Bloqueado', stars: 0, textColor: '#8ea0bc', rim1: '#4d586e', rim2: '#232a38', rim3: '#3b4457', inner1: '#232b3d', inner2: '#111622', glow: '#4f6082', star: '#59657c' },
  bronze:   { label: 'Bronze',    stars: 1, textColor: '#f4b77d', rim1: '#f0ab6c', rim2: '#7a3f15', rim3: '#c87734', inner1: '#6e3718', inner2: '#241007', glow: '#e89652', star: '#f4b77d' },
  silver:   { label: 'Prata',     stars: 2, textColor: '#e2ecf8', rim1: '#ffffff', rim2: '#6e83a0', rim3: '#cad9ec', inner1: '#355078', inner2: '#101b30', glow: '#9ec8ff', star: '#e2ecf8' },
  gold:     { label: 'Ouro',      stars: 3, textColor: '#ffe285', rim1: '#fff2b2', rim2: '#9a630d', rim3: '#f3c44b', inner1: '#704d10', inner2: '#1f1404', glow: '#ffd966', star: '#ffe285' },
  platinum: { label: 'Platina',   stars: 4, textColor: '#b8f5ff', rim1: '#ffffff', rim2: '#3f86d6', rim3: '#8eeeff', inner1: '#1d5388', inner2: '#081a36', glow: '#7ef2ff', star: '#9ff2ff' }
};

let _mdMedalUid = 0;
function buildRelicTrophyMedalSVG(iconSrc, tierKey = 'locked', sizeClass = 'md-medal-md') {
  const t = MD_TROPHY_MEDAL_PALETTE[tierKey] || MD_TROPHY_MEDAL_PALETTE.locked;
  const uid = 'rm' + (++_mdMedalUid);
  const starPositions = { 1: [32], 2: [26, 38], 3: [21, 32, 43], 4: [17, 27, 37, 47] }[t.stars] || [];
  const starsSvg = starPositions.map(cx =>
    `<polygon points="${cx},61 ${cx+1.5},64.2 ${cx+5},64.6 ${cx+2.3},66.9 ${cx+3},70.2 ${cx},68.4 ${cx-3},70.2 ${cx-2.3},66.9 ${cx-5},64.6 ${cx-1.5},64.2" fill="${t.star}" stroke="#080c18" stroke-width="0.65"/>`
  ).join('');
  return `
    <div class="md-medal-wrap tier-${tierKey}">
      <svg class="md-medal-svg ${sizeClass}" viewBox="0 0 64 72">
        <defs>
          <linearGradient id="${uid}_rim" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stop-color="${t.rim1}"/>
            <stop offset="48%" stop-color="${t.rim3}"/>
            <stop offset="100%" stop-color="${t.rim2}"/>
          </linearGradient>
          <linearGradient id="${uid}_facet" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="${t.rim1}" stop-opacity="0.32"/>
            <stop offset="100%" stop-color="${t.rim2}" stop-opacity="0.1"/>
          </linearGradient>
          <radialGradient id="${uid}_in" cx="50%" cy="34%" r="65%">
            <stop offset="0%" stop-color="${t.glow}" stop-opacity="0.42"/>
            <stop offset="45%" stop-color="${t.inner1}"/>
            <stop offset="100%" stop-color="${t.inner2}"/>
          </radialGradient>
          <filter id="${uid}_sh" x="-20%" y="-20%" width="140%" height="140%">
            <feDropShadow dx="0" dy="1.4" stdDeviation="1.4" flood-color="#000000" flood-opacity="0.72"/>
          </filter>
          <clipPath id="${uid}_clip">
            <polygon points="10.5,14.5 53.5,14.5 32,54.5"/>
          </clipPath>
        </defs>
        <circle cx="32" cy="6.2" r="4.3" fill="none" stroke="url(#${uid}_rim)" stroke-width="2.4"/>
        <rect x="28.5" y="8.8" width="7" height="3.2" rx="1" fill="url(#${uid}_rim)" stroke="#090e1c" stroke-width="0.7"/>
        <polygon points="4.5,11 59.5,11 61,13.5 34.5,60 29.5,60 3,13.5" fill="url(#${uid}_rim)" stroke="#090e1c" stroke-width="1.35" stroke-linejoin="round"/>
        <polygon points="5,11.5 32,11.5 32,59 4,13.5" fill="url(#${uid}_facet)"/>
        <polygon points="10.5,14.5 53.5,14.5 32,54.5" fill="url(#${uid}_in)" stroke="${t.rim1}" stroke-width="1" stroke-opacity="0.8" stroke-linejoin="round"/>
        <g clip-path="url(#${uid}_clip)" opacity="0.22">
          <line x1="32" y1="29" x2="10" y2="14" stroke="${t.rim1}" stroke-width="1"/>
          <line x1="32" y1="29" x2="22" y2="14" stroke="${t.rim1}" stroke-width="0.8"/>
          <line x1="32" y1="29" x2="42" y2="14" stroke="${t.rim1}" stroke-width="0.8"/>
          <line x1="32" y1="29" x2="54" y2="14" stroke="${t.rim1}" stroke-width="1"/>
          <line x1="32" y1="29" x2="32" y2="55" stroke="${t.rim1}" stroke-width="1"/>
          <circle cx="32" cy="28" r="11" fill="none" stroke="${t.rim1}" stroke-width="0.7"/>
        </g>
        <line x1="13" y1="16.8" x2="51" y2="16.8" stroke="${t.rim1}" stroke-width="0.65" stroke-opacity="0.5"/>
        <image href="${iconSrc}" x="18.5" y="17" width="27" height="27" preserveAspectRatio="xMidYMid meet" filter="url(#${uid}_sh)" clip-path="url(#${uid}_clip)"/>
        <polygon points="10.5,14.5 34,14.5 22,36" fill="#ffffff" opacity="0.08"/>
        ${starsSvg}
      </svg>
    </div>`;
}

function getTrophyCurrentValue(id) {
  const s = state.stats || {};
  const dm = s.duelsByMode || {};
  const pr = s.pulledByRace || {};
  const ur = s.usedByRace || {};
  const pt = s.pulledByType || {};
  switch (id) {
    case 'duels_played':    return (s.duelsWon || 0) + (s.duelsLost || 0);
    case 'duels_won':       return s.duelsWon || 0;
    case 'pvp_won':         return Math.max(Number(s.pvpWon) || 0, Number(dm.pvp && dm.pvp.won) || 0);
    case 'tournament_won':  return (dm.tournament && dm.tournament.won) || Object.keys(state.campaignFirstClear || {}).filter(k => state.campaignFirstClear[k]).length;
    case 'quiz_correct':    return Number(s.quizCorrect) || 0;
    case 'training_won':    return Number(dm.training && dm.training.won) || 0;
    case 'packs_opened':    return s.packsOpened || 0;
    case 'special_cards':   return (s.holosPulled || 0) + (s.foilsPulled || 0) + (s.goldsPulled || 0);
    case 'fusions_done':    return s.fusionsPerformed || 0;
    case 'pull_fiend':      return pr.Fiend || 0;
    case 'pull_spellcaster':return pr.Spellcaster || 0;
    case 'pull_warrior':    return pr.Warrior || 0;
    case 'pull_dragon':     return pr.Dragon || 0;
    case 'pull_spelltrap':  return (pt.SPELL || 0) + (pt.TRAP || 0);
    case 'use_spellcaster': return ur.Spellcaster || 0;
    case 'use_dragon':      return ur.Dragon || 0;
    case 'use_fiend':       return ur.Fiend || 0;
    case 'use_warrior':     return ur.Warrior || 0;
    case 'unique_cards':    return Object.keys(state.owned || {}).filter(k => state.owned[k] > 0).length;
    case 'decks_sealed':    return (typeof CHARACTER_DECKS !== 'undefined' && state.deckCompletions) ? CHARACTER_DECKS.filter(d => Boolean(state.deckCompletions[d.id])).length : 0;
    default: return 0;
  }
}

function evaluateTrophies() {
  const defs = (typeof TROPHY_DEFINITIONS !== 'undefined') ? TROPHY_DEFINITIONS : [];
  const claimedMap = state.claimedTrophies || {};
  const pinnedArr = Array.isArray(state.pinnedTrophies) ? state.pinnedTrophies : [];
  return defs.map(def => {
    const val = getTrophyCurrentValue(def.id);
    const claimedTier = Math.max(0, Math.min(4, Number(claimedMap[def.id]) || 0));
    const reachedTier = def.tiers.filter(th => val >= th).length;
    const canClaim = reachedTier > claimedTier;
    const nextTierIdx = Math.min(4, claimedTier + 1);
    const nextTarget = def.tiers[Math.min(3, claimedTier)];
    const displayTierIdx = canClaim ? (claimedTier + 1) : claimedTier;
    const displayTierMeta = TROPHY_TIER_META[displayTierIdx] || TROPHY_TIER_META[0];
    const nextTierMeta = TROPHY_TIER_META[nextTierIdx] || TROPHY_TIER_META[4];
    const isMax = claimedTier >= 4;
    const isPinned = pinnedArr.includes(def.id) && claimedTier > 0;
    return {
      ...def,
      val,
      claimedTier,
      reachedTier,
      canClaim,
      isMax,
      isPinned,
      nextTarget,
      displayTierKey: displayTierMeta.key,
      displayTierLabel: displayTierMeta.label,
      nextTierLabel: nextTierMeta.label,
      claimRewardXp: nextTierMeta.xp,
      claimRewardGold: nextTierMeta.gold,
      claimRewardDust: nextTierMeta.dust || 0,
      claimRewardPacks: nextTierMeta.packs || 0,
      desc: def.descTpl.replace('{n}', nextTarget)
    };
  });
}

function applyTrophyMetaReward(meta) {
  const goldGain = typeof applyGoldLevelBonus === 'function' ? applyGoldLevelBonus(meta.gold || 0) : (meta.gold || 0);
  state.coins = (state.coins || 0) + goldGain;
  state.stats.goldEarned = (state.stats.goldEarned || 0) + goldGain;
  const dustGain = meta.dust ? (typeof applyDustLevelBonus === 'function' ? applyDustLevelBonus(meta.dust) : meta.dust) : 0;
  if (dustGain > 0) state.fusionDust = (Number(state.fusionDust) || 0) + dustGain;
  const xpGain = typeof addDuelistXp === 'function' ? (Number(addDuelistXp(meta.xp || 0)) || (meta.xp || 0)) : (meta.xp || 0);
  const packsGain = Number(meta.packs) || 0;
  if (packsGain > 0) {
    if (typeof addFreePacks === 'function') addFreePacks(packsGain);
    else state.freePacksLeft = (state.freePacksLeft || 0) + packsGain;
  }
  return { goldGain, dustGain, xpGain, packsGain };
}

function claimTrophyTier(trophyId) {
  const list = evaluateTrophies();
  const item = list.find(t => t.id === trophyId);
  if (!item || !item.canClaim) return;
  if (!state.claimedTrophies) state.claimedTrophies = {};
  const newTier = item.claimedTier + 1;
  state.claimedTrophies[trophyId] = newTier;
  const meta = TROPHY_TIER_META[newTier] || TROPHY_TIER_META[1];
  const r = applyTrophyMetaReward(meta);
  if (!Array.isArray(state.pinnedTrophies)) state.pinnedTrophies = [];
  if (state.pinnedTrophies.length < 3 && !state.pinnedTrophies.includes(trophyId)) {
    state.pinnedTrophies.push(trophyId);
  }
  saveState();
  updateHUD();
  renderTrophies();
  if (document.getElementById('view-profile') && document.getElementById('view-profile').classList.contains('active')) {
    renderProfileScreen();
  }
  if (typeof showFmDialog === 'function') {
    const extraParts = [`+${r.xpGain} XP`, `+${r.goldGain} G`];
    if (r.dustGain > 0) extraParts.push(`+${r.dustGain} Frag.`);
    if (r.packsGain > 0) extraParts.push(`+${r.packsGain} Booster`);
    showFmDialog(`🏆 TROFÉU ${meta.label.toUpperCase()}!`, `${item.name} desbloqueado!\n\n${extraParts.join(' · ')}`, { titleColor: '#fde047' });
  }
}

function claimAllTrophies() {
  if (!state.claimedTrophies) state.claimedTrophies = {};
  if (!Array.isArray(state.pinnedTrophies)) state.pinnedTrophies = [];
  let totalClaimed = 0;
  const tot = { gold: 0, dust: 0, xp: 0, packs: 0 };
  let guard = 0;
  while (guard < 120) {
    guard++;
    const ready = evaluateTrophies().filter(t => t.canClaim);
    if (!ready.length) break;
    for (const item of ready) {
      const newTier = item.claimedTier + 1;
      state.claimedTrophies[item.id] = newTier;
      const meta = TROPHY_TIER_META[newTier] || TROPHY_TIER_META[1];
      const r = applyTrophyMetaReward(meta);
      tot.gold += r.goldGain;
      tot.dust += r.dustGain;
      tot.xp += r.xpGain;
      tot.packs += r.packsGain;
      if (state.pinnedTrophies.length < 3 && !state.pinnedTrophies.includes(item.id)) {
        state.pinnedTrophies.push(item.id);
      }
      totalClaimed++;
    }
  }
  if (!totalClaimed) return;
  saveState();
  updateHUD();
  renderTrophies();
  if (document.getElementById('view-profile') && document.getElementById('view-profile').classList.contains('active')) {
    renderProfileScreen();
  }
  if (typeof showFmDialog === 'function') {
    const parts = [`+${tot.xp} XP`, `+${tot.gold} G`];
    if (tot.dust > 0) parts.push(`+${tot.dust} Frag.`);
    if (tot.packs > 0) parts.push(`+${tot.packs} Booster${tot.packs > 1 ? 's' : ''}`);
    showFmDialog(`🏆 ${totalClaimed} TROFÉU${totalClaimed > 1 ? 'S' : ''} RESGATADO${totalClaimed > 1 ? 'S' : ''}!`, parts.join(' · '), { titleColor: '#fde047' });
  }
}

function showDuelistLevelBonusesModal() {
  if (typeof showFmDialog !== 'function' || typeof getDuelistLevelBonuses !== 'function') return;
  const cur = getDuelistLevelBonuses();
  const next = getDuelistLevelBonuses(Math.min(50, cur.level + 1));
  const atCap = cur.level >= 50;
  const fmtRare = v => v.toFixed(2).replace('.', ',');
  const nextBlock = atCap
    ? '\n\n★ Teto máximo de bônus (Nv. 50) alcançado!'
    : `\n\nPróximo Nível (Nv. ${next.level}):\n• Drop Raro/Especial: +${fmtRare(next.rareBonusPct)}%\n• Moedas & Fragmentos: +${next.goldDustPct}%\n• Bônus de XP: +${next.xpPct}%`;
  showFmDialog(
    `✦ BÔNUS DO NÍVEL ${cur.level}`,
    `Bônus ativos agora:\n• Chance Extra Raras/Especiais: +${fmtRare(cur.rareBonusPct)}%\n• Moedas & Fragmentos do Milênio: +${cur.goldDustPct}%\n• Bônus de XP: +${cur.xpPct}%${nextBlock}`,
    { titleColor: '#f3c85c' }
  );
}

function togglePinTrophy(trophyId) {
  const item = evaluateTrophies().find(t => t.id === trophyId);
  if (!item || item.claimedTier <= 0) return;
  if (!Array.isArray(state.pinnedTrophies)) state.pinnedTrophies = [];
  const idx = state.pinnedTrophies.indexOf(trophyId);
  if (idx !== -1) {
    state.pinnedTrophies.splice(idx, 1);
  } else {
    if (state.pinnedTrophies.length >= 3) state.pinnedTrophies.shift();
    state.pinnedTrophies.push(trophyId);
  }
  saveState();
  renderTrophies();
  if (document.getElementById('view-profile') && document.getElementById('view-profile').classList.contains('active')) {
    renderProfileScreen();
  }
}

let _favPickerSlot = 0;
function openFavoriteCardPicker(slotIdx) {
  _favPickerSlot = Math.max(0, Math.min(2, Number(slotIdx) || 0));
  const modal = document.getElementById('modal-fav-picker');
  const title = document.getElementById('fav-picker-title');
  const search = document.getElementById('fav-picker-search');
  if (title) title.textContent = `Carta Favorita #${_favPickerSlot + 1}`;
  if (search) search.value = '';
  renderFavoriteCardPickerGrid('');
  if (modal) modal.classList.add('open');
}

function renderFavoriteCardPickerGrid(queryText = '') {
  const grid = document.getElementById('fav-picker-grid');
  if (!grid) return;
  const q = String(queryText || '').trim().toLowerCase();
  const seen = new Set();
  const ownedCards = [];
  cardPool.forEach(c => {
    if (!seen.has(c.id) && (state.owned[c.id] || 0) > 0) {
      seen.add(c.id);
      if (!q || String(c.name || '').toLowerCase().includes(q) || String(c.race || '').toLowerCase().includes(q)) {
        ownedCards.push(c);
      }
    }
  });
  ownedCards.sort((a, b) => (Number(b.atk) || 0) - (Number(a.atk) || 0));
  if (!ownedCards.length) {
    grid.innerHTML = `<div style="grid-column:1/-1; text-align:center; padding:18px; font-size:11.5px; color:#8ea8d4;">Nenhuma carta encontrada na coleção.</div>`;
    return;
  }
  grid.innerHTML = ownedCards.slice(0, 60).map(c => `
    <div class="md-fav-pick-item" data-pick-fav-id="${c.id}">
      <img src="${getCardArtUrl(c.id)}" alt="${escapeHtml(c.name)}" loading="lazy" />
      <span>${escapeHtml(c.name)}</span>
    </div>`).join('');
}

function selectFavoriteCard(cardId) {
  const cid = Number(cardId);
  if (!cid) return;
  if (!Array.isArray(state.favoriteCards)) state.favoriteCards = [];
  state.favoriteCards[_favPickerSlot] = cid;
  state.favoriteCards = state.favoriteCards.filter(Boolean).slice(0, 3);
  saveState();
  const modal = document.getElementById('modal-fav-picker');
  if (modal) modal.classList.remove('open');
  renderProfileScreen();
}

function renderProfileScreen() {
  const body = document.getElementById('profile-scroll-body');
  if (!body) return;
  const lvl = typeof getDuelistLevelInfo === 'function' ? getDuelistLevelInfo(state.duelistXp) : { level: 1, currentXp: 0, nextXp: 200, pct: 0 };
  const tierName = (typeof RANKED_TIERS !== 'undefined' && RANKED_TIERS[state.rankedTierIdx]) ? RANKED_TIERS[state.rankedTierIdx] : 'Bronze I';
  const s = state.stats || {};
  const totalWins = s.duelsWon || 0;
  const totalLosses = s.duelsLost || 0;
  const totalDuels = totalWins + totalLosses;
  const winRate = totalDuels > 0 ? Math.round((totalWins / totalDuels) * 100) : 0;
  const uniqueOwned = Object.keys(state.owned || {}).filter(k => state.owned[k] > 0).length;

  const dm = s.duelsByMode || {};
  const mTour = dm.tournament || { played: 0, won: 0 };
  const mPvp  = dm.pvp        || { played: 0, won: 0 };
  const mTrn  = dm.training   || { played: 0, won: 0 };

  const favs = Array.isArray(state.favoriteCards) ? state.favoriteCards : [];
  const favSlotsHtml = [0, 1, 2].map(idx => {
    const cid = favs[idx];
    const card = cid ? cardPool.find(c => c.id === cid) : null;
    if (!card) {
      return `
        <div class="md-fav-slot empty" data-edit-fav-slot="${idx}">
          <span style="font-size:18px; color:var(--md-accent);">＋</span>
          <span style="font-size:9.5px; font-weight:700;">Escolher<br>Favorita #${idx + 1}</span>
        </div>`;
    }
    return `
      <div class="md-fav-slot" data-edit-fav-slot="${idx}">
        <div class="md-fav-art">
          <img src="${getCardArtUrl(card.id)}" alt="${escapeHtml(card.name)}" />
          <span class="md-fav-tag">#${idx + 1}</span>
        </div>
        <div class="md-fav-nm">${escapeHtml(card.name)}</div>
      </div>`;
  }).join('');

  const evalTrophies = evaluateTrophies();
  const pinnedItems = (Array.isArray(state.pinnedTrophies) ? state.pinnedTrophies : [])
    .map(id => evalTrophies.find(t => t.id === id && t.claimedTier > 0))
    .filter(Boolean)
    .slice(0, 3);

  const pinnedHtml = [0, 1, 2].map(idx => {
    const t = pinnedItems[idx];
    if (!t) {
      return `
        <div class="md-pin-card empty" data-open-trophies="1">
          <span style="font-size:14px;">☆</span>
          <span style="font-size:9.5px; font-weight:700;">Fixar Troféu</span>
        </div>`;
    }
    const pal = MD_TROPHY_MEDAL_PALETTE[t.displayTierKey] || MD_TROPHY_MEDAL_PALETTE.bronze;
    return `
      <div class="md-pin-card">
        ${buildRelicTrophyMedalSVG(t.icon, t.displayTierKey, 'md-medal-sm')}
        <div class="md-pin-nm">${escapeHtml(t.name)}</div>
        <div class="md-pin-tier" style="color:${pal.textColor};">${t.displayTierLabel}</div>
      </div>`;
  }).join('');

  const relicsList = (typeof MILLENNIUM_RELICS !== 'undefined') ? MILLENNIUM_RELICS : [];
  const relicsEarned = relicsList.filter(r => state.campaignFirstClear && state.campaignFirstClear[r.bossId]).length;
  const relicsHtml = relicsList.map(r => {
    const owned = Boolean(state.campaignFirstClear && state.campaignFirstClear[r.bossId]);
    const shortNm = String(r.name || '').replace(/\s+do\s+Milênio/i, '');
    return `
      <div class="md-relic-slot ${owned ? '' : 'locked'}">
        <img src="${r.icon}" alt="${escapeHtml(r.name)}" />
        <span class="md-relic-name">${escapeHtml(shortNm)}</span>
      </div>`;
  }).join('');

  const curAvatar = state.avatar || 'assets/avatars/default.jpg';
  const friendCodeFormatted = (typeof formatFriendCode === 'function') ? formatFriendCode(state.friendCode) : (state.friendCode || '--------');

  body.innerHTML = `
    <div class="md-panel gold-frame">
      <div class="md-profile-top">
        <div class="md-avatar-wrap">
          <div class="md-avatar-ring">
            <img src="${curAvatar}" alt="Avatar" />
          </div>
          <div class="md-lvl-badge">NV. ${lvl.level}</div>
        </div>
        <div class="md-prof-info">
          <div class="md-prof-name-row">
            <div class="md-prof-name">${escapeHtml(state.username || 'Duelista')}</div>
            <div class="md-pvp-pill">◆ ${escapeHtml(tierName)}</div>
          </div>
          <div style="display:flex; align-items:center; justify-content:space-between; gap:6px; margin-top:3px;">
            <span style="font-size:10.5px; color:var(--md-muted);">${state.login ? '@' + escapeHtml(state.login) : (state.loggedIn ? 'Conta ativa' : 'Modo Local')}</span>
            <button type="button" class="md-btn-mini" id="btn-prof-lvl-bonuses" style="padding:1px 7px; font-size:9.5px;">Bônus Nv. ${lvl.level}</button>
          </div>
          <div class="md-xp-wrap">
            <div class="md-xp-labels">
              <span>Nível do Duelista</span>
              <b>${lvl.currentXp} / ${lvl.nextXp} XP</b>
            </div>
            <div class="md-prog-track"><div class="md-prog-fill" style="width:${lvl.pct}%;"></div></div>
          </div>
        </div>
      </div>

      <div class="prof-code-row tabular">
        <div>
          <div style="font-size:9px; color:var(--md-muted); font-family:var(--font-head); letter-spacing:0.06em;">CÓDIGO DE AMIZADE</div>
          <div class="prof-code-val">${escapeHtml(friendCodeFormatted)}</div>
        </div>
        <button type="button" class="md-btn-mini" id="btn-prof-copy-code" data-friend-code="${escapeHtml(state.friendCode || '')}" style="padding:5px 10px; font-size:10px;">COPIAR</button>
      </div>

      <div class="md-stats-grid tabular">
        <div class="md-stat-box"><div class="md-stat-val">${totalDuels}</div><div class="md-stat-lbl">Duelos</div></div>
        <div class="md-stat-box"><div class="md-stat-val gold">${winRate}%</div><div class="md-stat-lbl">Win Rate</div></div>
        <div class="md-stat-box"><div class="md-stat-val">${s.packsOpened || 0}</div><div class="md-stat-lbl">Boosters</div></div>
        <div class="md-stat-box"><div class="md-stat-val">${uniqueOwned}</div><div class="md-stat-lbl">Cartas</div></div>
      </div>
    </div>

    <div class="md-panel">
      <div class="md-sec-title">
        <span>Registro de Duelos</span>
        <span class="md-sec-sub tabular">${totalWins}V · ${totalLosses}D</span>
      </div>
      <div class="md-mode-grid tabular">
        <div class="md-mode-card">
          <div class="md-mode-name">Torneio</div>
          <div class="md-mode-count">${mTour.played || 0}</div>
          <div class="md-mode-sub"><b>${mTour.won || 0}V</b> · ${Math.max(0, (mTour.played || 0) - (mTour.won || 0))}D</div>
        </div>
        <div class="md-mode-card">
          <div class="md-mode-name">Arena PvP</div>
          <div class="md-mode-count">${mPvp.played || 0}</div>
          <div class="md-mode-sub"><b>${mPvp.won || 0}V</b> · ${Math.max(0, (mPvp.played || 0) - (mPvp.won || 0))}D</div>
        </div>
        <div class="md-mode-card">
          <div class="md-mode-name">Treino</div>
          <div class="md-mode-count">${mTrn.played || 0}</div>
          <div class="md-mode-sub"><b>${mTrn.won || 0}V</b> · ${Math.max(0, (mTrn.played || 0) - (mTrn.won || 0))}D</div>
        </div>
      </div>
    </div>

    <div class="md-panel">
      <div class="md-sec-title">
        <span>Cartas Favoritas</span>
        <button type="button" class="md-btn-mini" data-edit-fav-slot="0">✎ Trocar</button>
      </div>
      <div class="md-fav-grid">${favSlotsHtml}</div>
    </div>

    <div class="md-panel">
      <div class="md-sec-title">
        <span>Troféus em Destaque</span>
        <button type="button" class="md-btn-mini" data-open-trophies="1">★ Gerenciar</button>
      </div>
      <div class="md-pinned-row">${pinnedHtml}</div>
    </div>

    <div class="md-panel">
      <div class="md-sec-title">
        <span>Relíquias do Milênio</span>
        <span class="md-sec-sub tabular">${relicsEarned} / ${relicsList.length || 7}</span>
      </div>
      <div class="md-relics-grid">${relicsHtml}</div>
    </div>

    <div class="md-panel">
      <div class="md-sec-title"><span>Social &amp; Conta</span></div>
      <div style="display:grid; grid-template-columns:1fr 1fr; gap:7px;">
        <button type="button" class="fm-btn-gold" id="btn-prof-open-friends" style="padding:8px; font-size:10.5px;">
          👥 LISTA DE AMIGOS
        </button>
        <button type="button" class="fm-btn" id="btn-prof-open-auth" style="padding:8px; font-size:10.5px;">
          ${state.loggedIn ? 'CONTA &amp; AVATAR' : 'ENTRAR / CADASTRAR'}
        </button>
      </div>
      <button type="button" class="fm-btn" id="btn-prof-preview-public" style="width:100%; margin-top:7px; padding:7px; font-size:10px;">
        👁 VER MEU PERFIL PÚBLICO
      </button>
    </div>
  `;
}

let _currentPublicProfileUid = null;

function renderPublicProfileContent(profile) {
  const body = document.getElementById('public-profile-body');
  if (!body || !profile) return;

  const pc = (profile.public_card && typeof profile.public_card === 'object') ? profile.public_card : {};
  const lvlVal = pc.level
    ? Number(pc.level)
    : ((typeof getDuelistLevelInfo === 'function') ? getDuelistLevelInfo(pc.duelistXp || 0).level : 1);
  const tierName = profile.ranked_tier
    || ((typeof RANKED_TIERS !== 'undefined' && RANKED_TIERS[Number(pc.rankedTierIdx) || 0]) || 'BRONZE');

  const totalWins = Number.isFinite(Number(pc.duelsWon)) ? Number(pc.duelsWon) : (Number(profile.duels_won) || 0);
  const totalLosses = Number(pc.duelsLost) || 0;
  const totalDuels = totalWins + totalLosses;
  const winRate = totalDuels > 0 ? Math.round((totalWins / totalDuels) * 100) : 0;
  const packsOpened = Number(pc.packsOpened) || 0;
  const uniqueOwned = Number(pc.uniqueOwned) || 0;

  const dm = (pc.duelsByMode && typeof pc.duelsByMode === 'object') ? pc.duelsByMode : {};
  const mTour = dm.tournament || { played: 0, won: 0 };
  const mPvp  = dm.pvp        || { played: 0, won: 0 };
  const mTrn  = dm.training   || { played: 0, won: 0 };

  const rawFavs = Array.isArray(pc.favoriteCards) ? pc.favoriteCards.map(Number).filter(Boolean).slice(0, 3) : [];
  const favHtml = [0, 1, 2].map(idx => {
    const cid = rawFavs[idx];
    const card = (cid && typeof cardPool !== 'undefined') ? cardPool.find(c => c.id === cid) : null;
    if (!card) {
      return `
        <div class="md-fav-slot empty" style="min-height:110px; cursor:default;">
          <span style="font-size:14px; color:var(--pc-ink-faint);">—</span>
        </div>`;
    }
    return `
      <div class="md-fav-slot" data-pub-inspect-card="${card.id}" title="Toque para ampliar">
        <div class="md-fav-art">
          <img src="${getCardArtUrl(card.id)}" alt="${escapeHtml(card.name)}" />
          <span class="md-fav-tag">#${idx + 1}</span>
        </div>
        <div class="md-fav-nm">${escapeHtml(card.name)}</div>
      </div>`;
  }).join('');

  // Resolve pinned trophies (supports pre-evaluated array OR raw trophy IDs fallback)
  let pinnedList = [];
  if (Array.isArray(pc.pinnedTrophies) && pc.pinnedTrophies.length) {
    pinnedList = pc.pinnedTrophies.slice(0, 3);
  } else if (Array.isArray(pc.pinnedTrophyIds) && pc.pinnedTrophyIds.length && typeof TROPHY_DEFINITIONS !== 'undefined') {
    const claimedMap = (pc.claimedTrophies && typeof pc.claimedTrophies === 'object') ? pc.claimedTrophies : {};
    const tierKeys = ['locked', 'bronze', 'silver', 'gold', 'platinum'];
    const tierLabels = ['—', 'Bronze', 'Prata', 'Ouro', 'Platina'];
    pinnedList = pc.pinnedTrophyIds.slice(0, 3).map(tid => {
      const def = TROPHY_DEFINITIONS.find(d => d.id === tid);
      if (!def) return null;
      const tierNum = Math.max(0, Math.min(4, Number(claimedMap[tid]) || 0));
      if (!tierNum) return null;
      return { id: tid, name: def.name, icon: def.icon, tierKey: tierKeys[tierNum], tierLabel: tierLabels[tierNum] };
    }).filter(Boolean);
  }
  const pinnedHtml = [0, 1, 2].map(idx => {
    const t = pinnedList[idx];
    if (!t) {
      return `
        <div class="md-pin-card empty" style="min-height:86px; cursor:default;">
          <span style="font-size:13px; color:var(--pc-ink-faint);">—</span>
        </div>`;
    }
    const pal = (typeof MD_TROPHY_MEDAL_PALETTE !== 'undefined' && MD_TROPHY_MEDAL_PALETTE[t.tierKey])
      ? MD_TROPHY_MEDAL_PALETTE[t.tierKey]
      : { textColor: '#f5d276' };
    return `
      <div class="md-pin-card">
        ${buildRelicTrophyMedalSVG(t.icon, t.tierKey || 'bronze', 'md-medal-sm')}
        <div class="md-pin-nm">${escapeHtml(t.name || '')}</div>
        <div class="md-pin-tier" style="color:${pal.textColor};">${escapeHtml(t.tierLabel || '')}</div>
      </div>`;
  }).join('');

  const relicsList = (typeof MILLENNIUM_RELICS !== 'undefined') ? MILLENNIUM_RELICS : [];
  const relicIdSet = new Set(
    Array.isArray(pc.relicIds)
      ? pc.relicIds.map(Number)
      : (pc.campaignFirstClear && typeof pc.campaignFirstClear === 'object'
          ? Object.keys(pc.campaignFirstClear).filter(k => pc.campaignFirstClear[k]).map(Number)
          : [])
  );
  const relicsEarned = relicsList.filter(r => relicIdSet.has(Number(r.bossId))).length;
  const relicsHtml = relicsList.map(r => {
    const owned = relicIdSet.has(Number(r.bossId));
    return `
      <div class="pub-relic-chip ${owned ? '' : 'locked'}" title="${escapeHtml(r.name)}">
        <img src="${r.icon}" alt="${escapeHtml(r.name)}" draggable="false" />
      </div>`;
  }).join('');

  const fcRaw = String(profile.friend_code || '').replace(/[^0-9]/g, '').slice(0, 8);
  const fcFmt = (typeof formatFriendCode === 'function') ? formatFriendCode(fcRaw) : (fcRaw || '--------');
  const avatarUrl = profile.avatar || 'assets/avatars/default.jpg';

  const rel = profile.friendship_status || 'none';
  const fid = profile.friendship_id ? Number(profile.friendship_id) : 0;
  let actionsHtml = '';
  if (rel === 'self') {
    actionsHtml = '';
  } else if (rel === 'friends') {
    actionsHtml = `
      <div style="flex:1 1 auto; text-align:center; padding:7px 10px; border-radius:10px; background:rgba(34,197,94,0.14); border:1px solid rgba(134,239,172,0.45); color:#86efac; font-family:var(--font-head); font-size:10.5px; font-weight:800;">✓ AMIGOS</div>
      <button type="button" class="fm-btn-crimson btn-pub-friend-remove" data-fid="${fid}" data-uid="${escapeHtml(profile.user_id)}" style="padding:8px 12px; font-size:10px;">REMOVER</button>`;
  } else if (rel === 'incoming') {
    actionsHtml = `
      <button type="button" class="fm-btn-gold btn-pub-friend-accept" data-fid="${fid}" data-uid="${escapeHtml(profile.user_id)}" style="padding:8px 10px; font-size:10.5px;">✓ ACEITAR PEDIDO</button>
      <button type="button" class="fm-btn-crimson btn-pub-friend-reject" data-fid="${fid}" data-uid="${escapeHtml(profile.user_id)}" style="padding:8px 10px; font-size:10.5px;">RECUSAR</button>`;
  } else if (rel === 'outgoing') {
    actionsHtml = `
      <button type="button" class="fm-btn" disabled style="padding:8px 10px; font-size:10.5px; opacity:0.65;">PEDIDO ENVIADO</button>
      <button type="button" class="fm-btn-crimson btn-pub-friend-reject" data-fid="${fid}" data-uid="${escapeHtml(profile.user_id)}" style="padding:8px 10px; font-size:10.5px;">CANCELAR</button>`;
  } else {
    actionsHtml = `
      <button type="button" class="fm-btn-gold btn-pub-friend-add" data-uid="${escapeHtml(profile.user_id)}" style="padding:9px 12px; font-size:11px;">+ ADICIONAR AMIGO</button>`;
  }

  body.innerHTML = `
    <div class="pub-prof-section">
      <div class="md-profile-top">
        <div class="md-avatar-wrap">
          <div class="md-avatar-ring">
            <img src="${avatarUrl}" alt="Avatar" draggable="false" />
          </div>
          <div class="md-lvl-badge">NV. ${lvlVal}</div>
        </div>
        <div class="md-prof-info">
          <div class="md-prof-name-row">
            <div class="md-prof-name">${escapeHtml(profile.username || 'Duelista')}</div>
            <div class="md-pvp-pill">◆ ${escapeHtml(tierName)}</div>
          </div>
          <div style="font-size:11px; color:var(--pc-ink-faint); margin-top:2px;">
            ${profile.login ? '@' + escapeHtml(profile.login) : 'Duelista'}
          </div>
          <div class="prof-code-row tabular" style="margin-top:6px; padding:5px 8px;">
            <span class="prof-code-val" style="font-size:12px;">${escapeHtml(fcFmt)}</span>
            ${fcRaw ? `<button type="button" class="md-btn-mini" id="btn-pub-copy-code" data-friend-code="${escapeHtml(fcRaw)}" style="padding:3px 8px; font-size:9.5px;">COPIAR</button>` : ''}
          </div>
        </div>
      </div>

      <div class="md-stats-grid tabular" style="margin-top:4px; padding-top:8px;">
        <div class="md-stat-box"><div class="md-stat-val">${totalDuels}</div><div class="md-stat-lbl">Duelos</div></div>
        <div class="md-stat-box"><div class="md-stat-val gold">${winRate}%</div><div class="md-stat-lbl">Win Rate</div></div>
        <div class="md-stat-box"><div class="md-stat-val">${packsOpened}</div><div class="md-stat-lbl">Boosters</div></div>
        <div class="md-stat-box"><div class="md-stat-val">${uniqueOwned}</div><div class="md-stat-lbl">Cartas</div></div>
      </div>
    </div>

    <div class="pub-prof-section">
      <div class="md-sec-title" style="margin-bottom:0;">
        <span>Registro de Duelos</span>
        <span class="md-sec-sub tabular">${totalWins}V · ${totalLosses}D</span>
      </div>
      <div class="md-mode-grid tabular">
        <div class="md-mode-card">
          <div class="md-mode-name">Torneio</div>
          <div class="md-mode-count">${mTour.played || 0}</div>
          <div class="md-mode-sub"><b>${mTour.won || 0}V</b> · ${Math.max(0, (mTour.played || 0) - (mTour.won || 0))}D</div>
        </div>
        <div class="md-mode-card">
          <div class="md-mode-name">Arena PvP</div>
          <div class="md-mode-count">${mPvp.played || 0}</div>
          <div class="md-mode-sub"><b>${mPvp.won || 0}V</b> · ${Math.max(0, (mPvp.played || 0) - (mPvp.won || 0))}D</div>
        </div>
        <div class="md-mode-card">
          <div class="md-mode-name">Treino</div>
          <div class="md-mode-count">${mTrn.played || 0}</div>
          <div class="md-mode-sub"><b>${mTrn.won || 0}V</b> · ${Math.max(0, (mTrn.played || 0) - (mTrn.won || 0))}D</div>
        </div>
      </div>
    </div>

    <div class="pub-prof-section">
      <div class="md-sec-title" style="margin-bottom:0;">
        <span>Cartas Favoritas</span>
      </div>
      <div class="md-fav-grid">${favHtml}</div>
    </div>

    <div class="pub-prof-section">
      <div class="md-sec-title" style="margin-bottom:0;">
        <span>Troféus em Destaque</span>
      </div>
      <div class="md-pinned-row">${pinnedHtml}</div>
    </div>

    <div class="pub-prof-section">
      <div class="md-sec-title" style="margin-bottom:0;">
        <span>Relíquias do Milênio</span>
        <span class="md-sec-sub tabular">${relicsEarned} / ${relicsList.length || 7}</span>
      </div>
      <div class="pub-relics-row">${relicsHtml}</div>
    </div>

    ${actionsHtml ? `<div class="pub-prof-actions">${actionsHtml}</div>` : ''}
  `;
}

async function openPublicProfileModal(userId, localSelfPreview = false) {
  const modal = document.getElementById('modal-public-profile');
  const body = document.getElementById('public-profile-body');
  if (!modal || !body) return;
  _currentPublicProfileUid = userId || null;
  modal.classList.add('open');

  if (localSelfPreview || (typeof sbUser !== 'undefined' && sbUser && userId === sbUser.id)) {
    const snap = (typeof buildPublicProfileCardSnapshot === 'function') ? buildPublicProfileCardSnapshot() : {};
    renderPublicProfileContent({
      user_id: (typeof sbUser !== 'undefined' && sbUser) ? sbUser.id : 'self',
      username: state.username || 'Duelista',
      login: state.login || '',
      avatar: state.avatar || 'assets/avatars/default.jpg',
      friend_code: state.friendCode || '',
      ranked_tier: (typeof RANKED_TIERS !== 'undefined' && RANKED_TIERS[state.rankedTierIdx]) || 'BRONZE',
      duels_won: (state.stats && state.stats.duelsWon) || 0,
      pvp_won: (state.stats && state.stats.pvpWon) || 0,
      public_card: snap,
      friendship_status: 'self',
      friendship_id: null
    });
    return;
  }

  body.innerHTML = `<div style="text-align:center; padding:24px 12px; color:var(--pc-ink-faint); font-size:12.5px;">Carregando perfil...</div>`;
  if (typeof fetchPublicDuelistProfile !== 'function') {
    body.innerHTML = `<div style="text-align:center; padding:24px 12px; color:#f87171; font-size:12.5px;">Serviço indisponível.</div>`;
    return;
  }
  const res = await fetchPublicDuelistProfile(userId);
  if (_currentPublicProfileUid !== userId) return;
  if (!res || !res.ok || !res.profile) {
    body.innerHTML = `<div style="text-align:center; padding:24px 12px; color:#f87171; font-size:12.5px;">${escapeHtml((res && res.error) || 'Não foi possível carregar o perfil.')}</div>`;
    return;
  }
  renderPublicProfileContent(res.profile);
}

function updateTrophiesNotifications() {
  const trophiesList = evaluateTrophies();
  const claimableTrophies = trophiesList.filter(t => t.canClaim).length;
  const sealableDecks = CHARACTER_DECKS.filter(d => isCharacterDeckReady(d)).length;
  const totalReady = claimableTrophies + sealableDecks;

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
  if (goalsDot) goalsDot.style.display = claimableTrophies > 0 ? 'inline' : 'none';
}

function renderTrophies() {
  updateTrophiesNotifications();

  const tabTrophies = document.getElementById('trophies-tab-trophies');
  const tabDecks = document.getElementById('trophies-tab-decks');
  const panelTrophies = document.getElementById('trophies-panel-trophies');
  const panelDecks = document.getElementById('trophies-panel-decks');
  const filterBar = document.getElementById('trophies-filter-bar');

  if (activeTrophiesSubtab !== 'decks') activeTrophiesSubtab = 'trophies';
  if (tabTrophies) tabTrophies.className = activeTrophiesSubtab === 'trophies' ? 'fm-btn-gold' : 'fm-btn';
  if (tabDecks) tabDecks.className = activeTrophiesSubtab === 'decks' ? 'fm-btn-gold' : 'fm-btn';
  if (panelTrophies) panelTrophies.style.display = activeTrophiesSubtab === 'trophies' ? 'flex' : 'none';
  if (panelDecks) panelDecks.style.display = activeTrophiesSubtab === 'decks' ? 'flex' : 'none';
  if (filterBar) filterBar.style.display = activeTrophiesSubtab === 'trophies' ? 'flex' : 'none';

  const list = evaluateTrophies();
  const earnedCount = list.filter(t => t.claimedTier > 0).length;
  const hasClaimableTrophy = list.some(t => t.canClaim);
  const pinnedCount = list.filter(t => t.isPinned).length;
  const sealedCount = CHARACTER_DECKS.filter(d => Boolean(state.deckCompletions[d.id])).length;
  const sumEl = document.getElementById('trophies-header-summary');
  if (sumEl) {
    sumEl.textContent = activeTrophiesSubtab === 'decks'
      ? `${sealedCount} / ${CHARACTER_DECKS.length} selados`
      : `${earnedCount} / ${list.length} conquistados`;
  }
  const claimAllEl = document.getElementById('btn-trophies-claim-all');
  if (claimAllEl) {
    claimAllEl.style.display = (activeTrophiesSubtab === 'trophies' && hasClaimableTrophy) ? 'inline-flex' : 'none';
  }
  const pinEl = document.getElementById('trophies-pin-counter');
  if (pinEl) pinEl.textContent = `★ ${pinnedCount} / 3 no Perfil`;

  document.querySelectorAll('#trophies-filter-bar .md-fchip').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.trophyFilter === activeTrophyFilter);
  });

  if (activeTrophiesSubtab === 'trophies' && panelTrophies) {
    const filtered = list.filter(t => {
      if (activeTrophyFilter === 'done') return t.claimedTier > 0 || t.canClaim;
      if (activeTrophyFilter === 'progress') return !t.isMax && !t.canClaim;
      if (activeTrophyFilter === 'pinned') return t.isPinned;
      return true;
    }).sort((a, b) => (b.canClaim ? 1 : 0) - (a.canClaim ? 1 : 0));

    if (!filtered.length) {
      panelTrophies.innerHTML = `<div class="md-panel" style="text-align:center; padding:18px; color:var(--md-muted); font-size:12px;">Nenhum troféu neste filtro ainda.</div>`;
    } else {
      panelTrophies.innerHTML = filtered.map(t => {
        const pct = t.isMax ? 100 : Math.min(100, Math.round((t.val / Math.max(1, t.nextTarget)) * 100));
        let actionHtml = '';
        if (t.canClaim) {
          const packTag = t.claimRewardPacks > 0 ? ` · +${t.claimRewardPacks}📦` : '';
          const dustTag = t.claimRewardDust > 0 ? ` · +${t.claimRewardDust}F` : '';
          actionHtml = `<button type="button" class="md-t-claim" data-claim-trophy="${t.id}">RESGATAR<br><span style="font-size:8px;">+${t.claimRewardXp} XP · +${t.claimRewardGold}G${dustTag}${packTag}</span></button>`;
        } else if (t.claimedTier > 0) {
          actionHtml = `<button type="button" class="md-t-pin ${t.isPinned ? 'active' : ''}" data-pin-trophy="${t.id}">${t.isPinned ? '★ No Perfil' : '☆ Exibir'}</button>`;
        } else {
          actionHtml = `<span class="tabular" style="font-size:10px; font-weight:800; color:var(--md-cyan); white-space:nowrap;">${t.val}/${t.nextTarget}</span>`;
        }
        return `
          <div class="md-trophy-row ${t.canClaim ? 'ready' : ''} ${t.isPinned ? 'pinned' : ''}">
            ${buildRelicTrophyMedalSVG(t.icon, t.displayTierKey, 'md-medal-md')}
            <div style="flex:1; min-width:0;">
              <div style="display:flex; align-items:center; gap:5px; flex-wrap:wrap;">
                <span style="font-size:12px; font-weight:800; color:var(--md-text);">${escapeHtml(t.name)}</span>
                <span class="md-t-pill ${t.displayTierKey}">${t.displayTierLabel}</span>
              </div>
              <div style="font-size:10.5px; color:var(--md-muted); margin-top:2px;">
                ${t.isMax ? 'Platina' : escapeHtml(t.desc)}
              </div>
              ${!t.canClaim && !t.isMax ? `
                <div style="margin-top:5px; display:flex; align-items:center; gap:6px;">
                  <div class="md-prog-track" style="flex:1; height:5px;"><div class="md-prog-fill" style="width:${pct}%;"></div></div>
                  <span class="tabular" style="font-size:9.5px; font-weight:800; color:var(--md-cyan);">${t.val}/${t.nextTarget}</span>
                </div>` : ''}
            </div>
            ${actionHtml}
          </div>`;
      }).join('');
    }
  } else if (activeTrophiesSubtab === 'decks' && panelDecks) {
    panelDecks.innerHTML = CHARACTER_DECKS.map(deck => {
      const isSealed = Boolean(state.deckCompletions[deck.id]);
      let ownedInDeck = 0;
      const thumbsHtml = deck.cards.map(req => {
        const card = resolveDeckCard(req);
        const cnt = state.owned[card.id] || 0;
        const hasOne = isSealed || cnt >= 1;
        if (hasOne) ownedInDeck++;
        return `
          <div class="deck-mini-card ${hasOne ? 'owned' : 'missing'}" data-inspect-deck-card="${card.id}">
            <img src="${getCardArtUrl(card.id)}" alt="${escapeHtml(req.name)}" style="width:36px; height:36px; max-width:100%; object-fit:cover; display:block; border:1px solid ${hasOne ? 'var(--md-border-hi)' : 'rgba(104,162,255,0.2)'};" />
            <div style="font-size:6.8px; font-weight:700; line-height:1.1; color:${hasOne ? '#fef08a' : 'var(--md-muted)'}; width:100%; text-align:center; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; margin-top:2px;">
              ${escapeHtml(req.name)}
            </div>
            <div class="tabular" style="font-size:7px; font-weight:800; line-height:1.1; color:${hasOne ? '#4ade80' : '#f87171'};">
              ${isSealed ? '✓' : (cnt >= 1 ? `x${cnt}` : '0/1')}
            </div>
          </div>`;
      }).join('');

      const ready = !isSealed && ownedInDeck === deck.cards.length;
      return `
        <div class="md-panel ${(ready || isSealed) ? 'gold-frame' : ''}" style="padding:9px 10px; display:flex; flex-direction:column; gap:7px;">
          <div style="display:flex; align-items:flex-start; justify-content:space-between; gap:6px;">
            <div>
              <div class="font-cinzel" style="font-size:12px; font-weight:900; color:${isSealed ? '#86efac' : 'var(--md-accent)'};">
                ${escapeHtml(deck.character)} ${isSealed ? '✓' : ''}
              </div>
              <div style="font-size:10px; color:var(--md-muted);">
                ${escapeHtml(deck.title)} • <strong style="color:#fde047;">🎁 +${deck.rewardPacks} Boosters</strong>
              </div>
            </div>
            <div class="md-pvp-pill tabular" style="flex-shrink:0;">${isSealed ? '🏆 SELADO' : `${ownedInDeck}/15`}</div>
          </div>
          <div class="deck-mini-strip">${thumbsHtml}</div>
          <div style="display:flex; align-items:center; justify-content:space-between; gap:8px;">
            <span class="tabular" style="font-size:10px; font-weight:700; color:${(ready || isSealed) ? '#4ade80' : 'var(--md-muted)'};">
              ${isSealed ? 'Selado' : `Cartas prontas: ${ownedInDeck} / ${deck.cards.length}`}
            </span>
            ${isSealed ? `
              <span class="font-cinzel" style="padding:4px 9px; font-size:9.5px; font-weight:900; color:#86efac; border:1px solid rgba(74,222,128,0.45); background:rgba(6,95,70,0.3);">SELADO ✓</span>
            ` : `
              <button type="button" class="${ready ? 'fm-btn-gold' : 'fm-btn'} seal-deck-btn" data-deck-id="${deck.id}" style="padding:6px 10px; font-size:10px;" ${ready ? '' : 'disabled'}>
                SELAR (+${deck.rewardPacks} BOOSTERS)
              </button>
            `}
          </div>
        </div>`;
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
  if (document.getElementById('view-profile') && document.getElementById('view-profile').classList.contains('active')) {
    renderProfileScreen();
  }
  if (document.getElementById('view-trophies').classList.contains('active')) {
    renderTrophies();
  }
  if (document.getElementById('view-deck').classList.contains('active')) {
    renderDeckBuilder();
  }
}
