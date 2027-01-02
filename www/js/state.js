'use strict';

function parseDeckEntry(entry) {
  if (typeof entry === 'object' && entry !== null) {
    return { id: Number(entry.id) || 0, variant: entry.variant || entry._variant || 'normal' };
  }
  const s = String(entry || '');
  if (s.includes(':')) {
    const [idPart, vPart] = s.split(':');
    const v = ['holo', 'foil', 'gold'].includes(vPart) ? vPart : 'normal';
    return { id: Number(idPart) || 0, variant: v };
  }
  return { id: Number(s) || 0, variant: 'normal' };
}

function encodeDeckEntry(id, variant = 'normal') {
  const numId = Number(id) || 0;
  return (variant && variant !== 'normal') ? `${numId}:${variant}` : numId;
}

function normalizeDeckEntry(entry) {
  const p = parseDeckEntry(entry);
  return encodeDeckEntry(p.id, p.variant);
}

function getTodayStr() {
  if (typeof window !== 'undefined' && window._serverTodayStr) {
    return window._serverTodayStr;
  }
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function getWeekKey() {
  const d = new Date();
  const day = d.getDay() || 7;
  d.setDate(d.getDate() - day + 1);
  return `${d.getFullYear()}-W-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function createDefaultState() {
  return {
    coins: 1000,
    fusionDust: 200,
    energy: ENERGY_MAX,
    energyUpdatedAt: Date.now(),
    freePacksDate: getTodayStr(),
    freePacksLeft: typeof FREE_PACK_MAX !== 'undefined' ? FREE_PACK_MAX : 4,
    freePacksUnified: true,
    freePacksBySet: {},
    freePacksUpdatedAt: Date.now(),
    quizDate: getTodayStr(),
    quizLeftToday: 10,
    quizStreak: 0,
    campaignFirstClear: {},
    challengeFirstClear: {},
    owned: {},
    holos: {},
    foils: {},
    golds: {},
    deckCompletions: {},
    claimedAchievements: {},
    claimedTrophies: {},
    duelistXp: 0,
    favoriteCards: [],
    pinnedTrophies: [],
    tutorialSeen: {},
    redeemedPromoCodes: [],
    debugUnlocked: false,
    championInvited: false,
    tutorialDuelCleared: false,
    tournamentSeasonCleared: {},
    tournamentDiffClears: { normal: {}, hard: {}, legend: {} },
    tournamentChampionClaimed: {},
    tournamentStageByDiff: { normal: 0, hard: 0, legend: 0 },
    tournamentReplayDate: '',
    settings: {
      masterVol: 100,
      musicVol: 65,
      sfxVol: 80,
      vibration: true,
      lang: 'pt-BR'
    },
    decks: [
      { name: 'Deck 1', cards: [] },
      { name: 'Deck 2', cards: [] },
      { name: 'Deck 3', cards: [] }
    ],
    activeDeckSlot: 0,
    customDeck: [],
    useCustomDeck: false,
    campaignUnlocked: 0,
    campaignClearedFinal: false,
    rankedTierIdx: 0,
    rankedWinStreak: 0,
    rankedLossStreak: 0,
    username: 'Visitante',
    login: '',
    friendCode: '',
    avatar: 'assets/avatars/default.jpg',
    unlockedAvatars: [],
    profileCompleted: false,
    loggedIn: false,
    lastUserId: null,
    saveRev: 0,
    localUpdatedAt: 0,
    cloudSyncedRev: 0,
    resetAt: 0,
    missions: {
      mainClaimed: {},
      dailyDate: getTodayStr(),
      daily: { duelsWon: 0, packsOpened: 0, quizCorrect: 0, shopAction: 0 },
      dailyClaimed: {},
      dailyBonusClaimed: false,
      weeklyKey: getWeekKey(),
      weeklyDays: [getTodayStr()],
      weekly: { duelsWon: 0, packsOpened: 0, quizCorrect: 0, dailyDone: 0 },
      weeklyClaimed: {},
      weeklyBonusClaimed: false
    },
    rates: { holo: 3.5, foil: 1.5, gold: 0.3, luckyPack: 0.2 },
    stats: {
      packsOpened: 0,
      packsBySet: {},
      luckyPacksOpened: 0,
      freePacksOpened: 0,
      paidPacksOpened: 0,
      cardsPulled: 0,
      holosPulled: 0,
      foilsPulled: 0,
      goldsPulled: 0,
      secretsPulled: 0,
      dupsSold: 0,
      fusionsPerformed: 0,
      goldEarned: 0,
      goldSpent: 0,
      duelsWon: 0,
      duelsLost: 0,
      pvpWon: 0,
      quizCorrect: 0,
      pulledByAttr: { FIRE: 0, DARK: 0, LIGHT: 0, EARTH: 0, WATER: 0, WIND: 0 },
      pulledByType: { SPELL: 0, TRAP: 0 },
      pulledByRace: {},
      usedByRace: {},
      duelsByMode: {
        tournament: { played: 0, won: 0 },
        pvp:        { played: 0, won: 0 },
        training:   { played: 0, won: 0 }
      }
    }
  };
}

function normalizeStateObject(parsed) {
  const def = createDefaultState();
  if (!parsed || typeof parsed !== 'object') return def;
  const normalizedDecks = {};
  if (parsed.deckCompletions && typeof parsed.deckCompletions === 'object') {
    Object.keys(parsed.deckCompletions).forEach(k => {
      if (parsed.deckCompletions[k]) normalizedDecks[k] = true;
    });
  }
  const parsedEnergy = Number.isFinite(Number(parsed.energy)) ? Math.max(0, Math.floor(Number(parsed.energy))) : ENERGY_MAX;
  const parsedEnergyAt = Number.isFinite(Number(parsed.energyUpdatedAt)) ? Number(parsed.energyUpdatedAt) : Date.now();
  const inferredFirstClear = { ...(parsed.campaignFirstClear || {}) };
  const unlockedNum = Number(parsed.campaignUnlocked) || 0;
  for (let bi = 0; bi < unlockedNum; bi++) inferredFirstClear[bi] = true;
  if (parsed.campaignClearedFinal) inferredFirstClear[CAMPAIGN_BOSSES.length - 1] = true;

  const legacyCustom = Array.isArray(parsed.customDeck) ? parsed.customDeck.map(normalizeDeckEntry) : [];
  let normalizedDeckSlots = [
    { name: 'Deck 1', cards: [...legacyCustom] },
    { name: 'Deck 2', cards: [] },
    { name: 'Deck 3', cards: [] }
  ];
  if (Array.isArray(parsed.decks) && parsed.decks.length) {
    normalizedDeckSlots = [0, 1, 2].map(i => {
      const slot = parsed.decks[i];
      return {
        name: (slot && typeof slot.name === 'string' && slot.name.trim()) ? slot.name.trim().slice(0, 20) : `Deck ${i + 1}`,
        cards: (slot && Array.isArray(slot.cards)) ? slot.cards.map(normalizeDeckEntry) : (i === 0 ? [...legacyCustom] : [])
      };
    });
  }
  const activeSlot = Number.isInteger(Number(parsed.activeDeckSlot))
    ? Math.max(0, Math.min(2, Number(parsed.activeDeckSlot)))
    : 0;

  const normPacksBySet = { ...((parsed.stats && parsed.stats.packsBySet) || {}) };
  if (normPacksBySet.FM3) {
    normPacksBySet.FM1 = (Number(normPacksBySet.FM1) || 0) + (Number(normPacksBySet.FM3) || 0);
    delete normPacksBySet.FM3;
  }
  if (normPacksBySet.FM4) {
    normPacksBySet.FM2 = (Number(normPacksBySet.FM2) || 0) + (Number(normPacksBySet.FM4) || 0);
    delete normPacksBySet.FM4;
  }

  const maxFreePacks = typeof FREE_PACK_MAX !== 'undefined' ? FREE_PACK_MAX : 4;
  const todayStr = getTodayStr();
  let normFreePacksLeft = maxFreePacks;
  if (parsed.freePacksUnified === true) {
    normFreePacksLeft = Number.isFinite(Number(parsed.freePacksLeft))
      ? Math.max(0, Math.floor(Number(parsed.freePacksLeft)))
      : maxFreePacks;
  } else if (parsed.freePacksDate === todayStr && parsed.freePacksBySet && typeof parsed.freePacksBySet === 'object') {
    const legacySum = (Number(parsed.freePacksBySet.FM1) || 0) + (Number(parsed.freePacksBySet.FM2) || 0);
    if (legacySum >= 6) {
      normFreePacksLeft = maxFreePacks + Math.max(0, Math.floor(legacySum - 6));
    } else {
      normFreePacksLeft = Math.min(maxFreePacks, Math.max(0, Math.floor(legacySum)));
    }
  } else if (parsed.freePacksDate === todayStr && Number.isFinite(Number(parsed.freePacksLeft))) {
    normFreePacksLeft = Math.min(maxFreePacks, Math.max(0, Math.floor(Number(parsed.freePacksLeft))));
  }

  // Sanitiza cartas não-TCG removidas do catálogo (inventário, variantes, favoritos e decks)
  const removedSet = (typeof REMOVED_NON_TCG_IDS !== 'undefined' && REMOVED_NON_TCG_IDS instanceof Set) ? REMOVED_NON_TCG_IDS : new Set();
  const entryIdSafe = (entry) => (typeof parseDeckEntry === 'function' ? parseDeckEntry(entry).id : Number(String(entry || '').split(':')[0]));
  const cleanOwned = { ...(parsed.owned || {}) };
  const cleanHolos = { ...(parsed.holos || {}) };
  const cleanFoils = { ...(parsed.foils || {}) };
  const cleanGolds = { ...(parsed.golds || {}) };
  let removedRefundCoins = 0;
  removedSet.forEach(remId => {
    const key = String(remId);
    const qty = Math.max(0, Math.floor(Number(cleanOwned[key]) || 0));
    if (qty > 0) removedRefundCoins += qty * 100;
    delete cleanOwned[key];
    delete cleanHolos[key];
    delete cleanFoils[key];
    delete cleanGolds[key];
  });
  const cleanFavs = Array.isArray(parsed.favoriteCards)
    ? parsed.favoriteCards.map(Number).filter(id => id && !removedSet.has(id)).slice(0, 3)
    : [];
  const cleanedDeckSlots = normalizedDeckSlots.map(slot => ({
    ...slot,
    cards: Array.isArray(slot.cards) ? slot.cards.filter(entry => !removedSet.has(entryIdSafe(entry))) : []
  }));
  const cleanedActiveCustom = cleanedDeckSlots[activeSlot].cards;
  const reqDeckSizeSafe = typeof DECK_REQUIRED_SIZE !== 'undefined' ? DECK_REQUIRED_SIZE : 30;
  const safeUseCustomDeck = Boolean(parsed.useCustomDeck) && cleanedActiveCustom.length >= reqDeckSizeSafe;
  const baseCoins = Number.isFinite(Number(parsed.coins)) ? Math.max(0, Number(parsed.coins)) : def.coins;

  return {
    ...def,
    ...parsed,
    coins: baseCoins + removedRefundCoins,
    fusionDust: Number.isFinite(Number(parsed.fusionDust)) ? Math.max(0, Math.floor(Number(parsed.fusionDust))) : def.fusionDust,
    energy: parsedEnergy,
    energyUpdatedAt: parsedEnergyAt,
    freePacksLeft: normFreePacksLeft,
    freePacksUnified: true,
    freePacksUpdatedAt: Number.isFinite(Number(parsed.freePacksUpdatedAt)) ? Number(parsed.freePacksUpdatedAt) : Date.now(),
    quizDate: parsed.quizDate || getTodayStr(),
    quizLeftToday: Number.isFinite(Number(parsed.quizLeftToday)) ? Math.max(0, Math.min(10, Math.floor(Number(parsed.quizLeftToday)))) : 10,
    quizStreak: Number.isFinite(Number(parsed.quizStreak)) ? Math.max(0, Math.floor(Number(parsed.quizStreak))) : 0,
    campaignFirstClear: inferredFirstClear,
    challengeFirstClear: { ...(parsed.challengeFirstClear || {}) },
    owned: cleanOwned,
    holos: cleanHolos,
    foils: cleanFoils,
    golds: cleanGolds,
    deckCompletions: normalizedDecks,
    claimedAchievements: { ...(parsed.claimedAchievements || {}) },
    claimedTrophies: { ...(parsed.claimedTrophies || {}) },
    duelistXp: Number.isFinite(Number(parsed.duelistXp)) ? Math.max(0, Math.floor(Number(parsed.duelistXp))) : 0,
    favoriteCards: cleanFavs,
    pinnedTrophies: Array.isArray(parsed.pinnedTrophies) ? parsed.pinnedTrophies.map(String).filter(Boolean).slice(0, 3) : [],
    tutorialSeen: (parsed.tutorialSeen && typeof parsed.tutorialSeen === 'object') ? parsed.tutorialSeen : {},
    redeemedPromoCodes: Array.isArray(parsed.redeemedPromoCodes) ? parsed.redeemedPromoCodes.map(String) : [],
    debugUnlocked: Boolean(parsed.debugUnlocked),
    championInvited: Boolean(parsed.championInvited),
    tutorialDuelCleared: Boolean(parsed.tutorialDuelCleared),
    tournamentSeasonCleared: (parsed.tournamentSeasonCleared && typeof parsed.tournamentSeasonCleared === 'object') ? parsed.tournamentSeasonCleared : {},
    tournamentDiffClears: (() => {
      const src = (parsed.tournamentDiffClears && typeof parsed.tournamentDiffClears === 'object') ? parsed.tournamentDiffClears : null;
      const normalMap = src && src.normal && typeof src.normal === 'object' ? { ...src.normal } : { ...inferredFirstClear };
      const hardMap = src && src.hard && typeof src.hard === 'object' ? { ...src.hard } : {};
      const legendMap = src && src.legend && typeof src.legend === 'object' ? { ...src.legend } : {};
      return { normal: normalMap, hard: hardMap, legend: legendMap };
    })(),
    tournamentChampionClaimed: (() => {
      if (parsed.tournamentChampionClaimed && typeof parsed.tournamentChampionClaimed === 'object') {
        return { ...parsed.tournamentChampionClaimed };
      }
      const hadSeasonClear = Boolean(parsed.campaignClearedFinal) || Boolean(parsed.tournamentSeasonCleared && Object.keys(parsed.tournamentSeasonCleared).length > 0);
      return hadSeasonClear ? { normal: true } : {};
    })(),
    tournamentStageByDiff: (() => {
      const bossCount = (typeof CAMPAIGN_BOSSES !== 'undefined' && CAMPAIGN_BOSSES.length) ? CAMPAIGN_BOSSES.length : 11;
      const src = (parsed.tournamentStageByDiff && typeof parsed.tournamentStageByDiff === 'object') ? parsed.tournamentStageByDiff : null;
      const clampStage = (v, fb = 0) => Number.isFinite(Number(v)) ? Math.max(0, Math.min(bossCount, Math.floor(Number(v)))) : fb;
      let defaultNormal = clampStage(parsed.campaignUnlocked, 0);
      if (parsed.campaignClearedFinal || inferredFirstClear[bossCount - 1]) defaultNormal = bossCount;
      return {
        normal: src ? clampStage(src.normal, defaultNormal) : defaultNormal,
        hard: src ? clampStage(src.hard, 0) : 0,
        legend: src ? clampStage(src.legend, 0) : 0
      };
    })(),
    tournamentReplayDate: typeof parsed.tournamentReplayDate === 'string' ? parsed.tournamentReplayDate : '',
    lastUserId: parsed.lastUserId ? String(parsed.lastUserId) : null,
    login: typeof parsed.login === 'string' ? parsed.login : '',
    friendCode: typeof parsed.friendCode === 'string' ? parsed.friendCode.replace(/[^0-9]/g, '').slice(0, 8) : '',
    avatar: (typeof parsed.avatar === 'string' && parsed.avatar.trim()) ? parsed.avatar.trim() : def.avatar,
    unlockedAvatars: (() => {
      const set = new Set(Array.isArray(parsed.unlockedAvatars) ? parsed.unlockedAvatars.map(String).filter(Boolean) : []);
      if (typeof CAMPAIGN_BOSSES !== 'undefined' && Array.isArray(CAMPAIGN_BOSSES)) {
        CAMPAIGN_BOSSES.forEach(b => {
          if (b && b.portrait && inferredFirstClear[b.id]) set.add(b.portrait);
        });
      }
      return Array.from(set);
    })(),
    profileCompleted: Boolean(parsed.profileCompleted),
    saveRev: Number.isFinite(Number(parsed.saveRev)) ? Math.max(0, Math.floor(Number(parsed.saveRev))) : 0,
    localUpdatedAt: Number.isFinite(Number(parsed.localUpdatedAt)) ? Math.max(0, Math.floor(Number(parsed.localUpdatedAt))) : 0,
    cloudSyncedRev: Number.isFinite(Number(parsed.cloudSyncedRev)) ? Math.max(0, Math.floor(Number(parsed.cloudSyncedRev))) : 0,
    resetAt: Number.isFinite(Number(parsed.resetAt)) ? Math.max(0, Math.floor(Number(parsed.resetAt))) : 0,
    settings: {
      masterVol: (parsed.settings && Number.isFinite(Number(parsed.settings.masterVol))) ? Math.max(0, Math.min(100, Number(parsed.settings.masterVol))) : 100,
      musicVol: (parsed.settings && Number.isFinite(Number(parsed.settings.musicVol))) ? Math.max(0, Math.min(100, Number(parsed.settings.musicVol))) : 65,
      sfxVol: (parsed.settings && Number.isFinite(Number(parsed.settings.sfxVol))) ? Math.max(0, Math.min(100, Number(parsed.settings.sfxVol))) : 80,
      vibration: (parsed.settings && typeof parsed.settings.vibration === 'boolean') ? parsed.settings.vibration : true,
      lang: (parsed.settings && parsed.settings.lang) ? String(parsed.settings.lang) : 'pt-BR'
    },
    decks: cleanedDeckSlots,
    activeDeckSlot: activeSlot,
    customDeck: cleanedActiveCustom,
    useCustomDeck: safeUseCustomDeck,
    campaignClearedFinal: Boolean(parsed.campaignClearedFinal),
    missions: (() => {
      const pm = (parsed.missions && typeof parsed.missions === 'object') ? parsed.missions : {};
      const wk = getWeekKey();
      const today = getTodayStr();
      const isSameWeek = (pm.weeklyKey || wk) === wk;
      const rawDays = (isSameWeek && Array.isArray(pm.weeklyDays)) ? pm.weeklyDays.map(String).filter(Boolean) : [];
      const daySet = new Set(rawDays);
      daySet.add(today);
      const isSameDay = (pm.dailyDate || today) === today;
      return {
        mainClaimed: (pm.mainClaimed && typeof pm.mainClaimed === 'object') ? { ...pm.mainClaimed } : {},
        dailyDate: pm.dailyDate || today,
        daily: isSameDay
          ? { duelsWon: 0, packsOpened: 0, quizCorrect: 0, shopAction: 0, ...(pm.daily || {}) }
          : { duelsWon: 0, packsOpened: 0, quizCorrect: 0, shopAction: 0 },
        dailyClaimed: isSameDay ? { ...(pm.dailyClaimed || {}) } : {},
        dailyBonusClaimed: isSameDay ? Boolean(pm.dailyBonusClaimed) : false,
        weeklyKey: pm.weeklyKey || wk,
        weeklyDays: Array.from(daySet),
        weekly: isSameWeek
          ? { duelsWon: 0, packsOpened: 0, quizCorrect: 0, dailyDone: 0, ...(pm.weekly || {}) }
          : { duelsWon: 0, packsOpened: 0, quizCorrect: 0, dailyDone: 0 },
        weeklyClaimed: isSameWeek ? { ...(pm.weeklyClaimed || {}) } : {},
        weeklyBonusClaimed: isSameWeek ? Boolean(pm.weeklyBonusClaimed) : false
      };
    })(),
    rates: { ...def.rates, ...(parsed.rates || {}) },
    stats: {
      ...def.stats,
      ...(parsed.stats || {}),
      packsBySet: normPacksBySet,
      pulledByAttr: { ...def.stats.pulledByAttr, ...((parsed.stats && parsed.stats.pulledByAttr) || {}) },
      pulledByType: { ...def.stats.pulledByType, ...((parsed.stats && parsed.stats.pulledByType) || {}) },
      pulledByRace: { ...((parsed.stats && parsed.stats.pulledByRace) || {}) },
      usedByRace: { ...((parsed.stats && parsed.stats.usedByRace) || {}) },
      duelsByMode: {
        tournament: { played: 0, won: 0, ...((parsed.stats && parsed.stats.duelsByMode && parsed.stats.duelsByMode.tournament) || {}) },
        pvp:        { played: 0, won: 0, ...((parsed.stats && parsed.stats.duelsByMode && parsed.stats.duelsByMode.pvp) || {}) },
        training:   { played: 0, won: 0, ...((parsed.stats && parsed.stats.duelsByMode && parsed.stats.duelsByMode.training) || {}) }
      }
    }
  };
}

function computeSaveProgressScore(s) {
  if (!s || typeof s !== 'object') return 0;
  let ownedCount = 0;
  if (s.owned && typeof s.owned === 'object') {
    for (const k of Object.keys(s.owned)) {
      ownedCount += Math.max(0, Number(s.owned[k]) || 0);
    }
  }
  const st = (s.stats && typeof s.stats === 'object') ? s.stats : {};
  const packsOpened = Math.max(0, Number(st.packsOpened) || 0);
  const duelsPlayed = Math.max(0, Number(st.duelsWon) || 0) + Math.max(0, Number(st.duelsLost) || 0);
  const quizCorrect = Math.max(0, Number(st.quizCorrect) || 0);
  const xpScore = Math.floor(Math.max(0, Number(s.duelistXp) || 0) / 10);
  const campaign = Math.max(0, Number(s.campaignUnlocked) || 0);
  const ranked = Math.max(0, Number(s.rankedTierIdx) || 0);
  const promos = Array.isArray(s.redeemedPromoCodes) ? s.redeemedPromoCodes.length : 0;
  const trophies = (s.claimedTrophies && typeof s.claimedTrophies === 'object') ? Object.keys(s.claimedTrophies).length : 0;
  return ownedCount + packsOpened * 5 + duelsPlayed * 10 + quizCorrect * 2 + xpScore + campaign * 25 + ranked * 30 + promos * 20 + trophies * 15;
}

function formatFriendCode(rawCode) {
  const digits = String(rawCode || '').replace(/[^0-9]/g, '').slice(0, 8);
  if (digits.length === 8) return `${digits.slice(0, 4)}-${digits.slice(4)}`;
  return digits || '--------';
}

function isAvatarUnlocked(avatarPath) {
  if (!avatarPath) return false;
  const starters = (typeof STARTER_AVATARS !== 'undefined' && Array.isArray(STARTER_AVATARS))
    ? STARTER_AVATARS.map(a => typeof a === 'string' ? a : a.path)
    : [
        'assets/avatars/default.jpg',
        'assets/avatars/toon_mermaid.png',
        'assets/avatars/toon_skull.png',
        'assets/avatars/toon_dmg.png',
        'assets/avatars/toon_dragon.jpg'
      ];
  if (starters.includes(avatarPath)) return true;
  if (state && Array.isArray(state.unlockedAvatars) && state.unlockedAvatars.includes(avatarPath)) return true;
  if (typeof CAMPAIGN_BOSSES !== 'undefined' && Array.isArray(CAMPAIGN_BOSSES) && state && state.campaignFirstClear) {
    const matchBoss = CAMPAIGN_BOSSES.find(b => b && b.portrait === avatarPath);
    if (matchBoss && state.campaignFirstClear[matchBoss.id]) return true;
  }
  return false;
}

function unlockDuelistAvatar(portraitPath) {
  if (!portraitPath || !state) return false;
  if (!Array.isArray(state.unlockedAvatars)) state.unlockedAvatars = [];
  if (state.unlockedAvatars.includes(portraitPath)) return false;
  state.unlockedAvatars.push(portraitPath);
  return true;
}

function getDuelistLevelInfo(totalXp) {
  let xp = Math.max(0, Math.floor(Number(totalXp) || 0));
  let level = 1;
  let need = 180;
  while (xp >= need && level < 99) {
    xp -= need;
    level++;
    need = 180 + (level - 1) * 75;
  }
  return { level, currentXp: xp, nextXp: need, pct: Math.min(100, Math.round((xp / need) * 100)) };
}

function getDuelistLevelBonuses(levelOverride = null) {
  const level = Math.max(1, Math.min(99, Math.floor(Number(levelOverride) || getDuelistLevelInfo(state.duelistXp).level)));
  if (level <= 1) {
    return { level: 1, rareBonusPct: 0, goldDustPct: 0, xpPct: 0 };
  }
  const n = level - 1;
  const rareBonusPct = Math.min(5.0, Number((0.02 * Math.pow(n, 1.45)).toFixed(2)));
  const goldDustPct = Math.min(100, n * 2);
  const xpPct = level === 2 ? 2 : Math.min(50, Math.round(Math.pow(n, 0.85) * 2.0));
  return { level, rareBonusPct, goldDustPct, xpPct };
}

function applyGoldLevelBonus(baseAmount) {
  const base = Math.max(0, Math.floor(Number(baseAmount) || 0));
  if (!base) return 0;
  const { goldDustPct } = getDuelistLevelBonuses();
  return Math.round(base * (1 + goldDustPct / 100));
}

function applyDustLevelBonus(baseAmount) {
  const base = Math.max(0, Math.floor(Number(baseAmount) || 0));
  if (!base) return 0;
  const { goldDustPct } = getDuelistLevelBonuses();
  return Math.round(base * (1 + goldDustPct / 100));
}

function addDuelistXp(amount, opts = {}) {
  const base = Math.max(0, Math.floor(Number(amount) || 0));
  if (!base) return 0;
  const { xpPct } = getDuelistLevelBonuses();
  const gained = opts.raw ? base : Math.round(base * (1 + xpPct / 100));
  state.duelistXp = (Number(state.duelistXp) || 0) + gained;
  return gained;
}

function recordDuelModeStat(modeKey, won) {
  if (!state.stats.duelsByMode) {
    state.stats.duelsByMode = { tournament: { played: 0, won: 0 }, pvp: { played: 0, won: 0 }, training: { played: 0, won: 0 } };
  }
  const bucket = state.stats.duelsByMode[modeKey] || state.stats.duelsByMode.tournament;
  bucket.played = (bucket.played || 0) + 1;
  if (won) bucket.won = (bucket.won || 0) + 1;
}

function recordCardPulledRace(card) {
  if (!card) return;
  if (!state.stats.pulledByRace) state.stats.pulledByRace = {};
  const race = String(card.race || '').trim();
  if (race) state.stats.pulledByRace[race] = (state.stats.pulledByRace[race] || 0) + 1;
}

function recordCardUsedInDuel(card) {
  if (!card) return;
  if (!state.stats.usedByRace) state.stats.usedByRace = {};
  const race = String(card.race || '').trim();
  if (race) state.stats.usedByRace[race] = (state.stats.usedByRace[race] || 0) + 1;
  const tp = String(card.type || '').toUpperCase();
  if (tp.includes('SPELL')) state.stats.usedByRace._SPELL = (state.stats.usedByRace._SPELL || 0) + 1;
  if (tp.includes('TRAP'))  state.stats.usedByRace._TRAP  = (state.stats.usedByRace._TRAP  || 0) + 1;
}

let state = loadState();
let cardPool = [...FALLBACK_CARDS];
let activeTempleSet = 'FM1';
let activeCollectionFilter = 'FM1';
let openCollectionSets = {};
let collectionSubFilters = {};
let activeShopSubtab = 'buy';
let activeArenaTab = 'campaign';
let activeTournamentDifficulty = 'normal';
let activeTrophiesSubtab = 'trophies';
let activeTrophyFilter = 'all';

function stateHasRemovedNonTcgCards(parsed) {
  if (!parsed || typeof parsed !== 'object' || typeof REMOVED_NON_TCG_IDS === 'undefined') return false;
  const entryIdSafe = (entry) => (typeof parseDeckEntry === 'function' ? parseDeckEntry(entry).id : Number(String(entry || '').split(':')[0]));
  for (const mapKey of ['owned', 'holos', 'foils', 'golds']) {
    const m = parsed[mapKey];
    if (!m || typeof m !== 'object') continue;
    for (const k of Object.keys(m)) {
      if (REMOVED_NON_TCG_IDS.has(Number(k))) return true;
    }
  }
  if (Array.isArray(parsed.favoriteCards) && parsed.favoriteCards.some(id => REMOVED_NON_TCG_IDS.has(Number(id)))) return true;
  if (Array.isArray(parsed.customDeck) && parsed.customDeck.some(e => REMOVED_NON_TCG_IDS.has(entryIdSafe(e)))) return true;
  if (Array.isArray(parsed.decks) && parsed.decks.some(d => d && Array.isArray(d.cards) && d.cards.some(e => REMOVED_NON_TCG_IDS.has(entryIdSafe(e))))) return true;
  return false;
}

function loadState() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return createDefaultState();
    const parsed = JSON.parse(raw);
    const hadRemoved = stateHasRemovedNonTcgCards(parsed);
    const merged = normalizeStateObject(parsed);
    if (merged.quizDate !== getTodayStr()) {
      merged.quizDate = getTodayStr();
      merged.quizLeftToday = 10;
    }
    if (hadRemoved) {
      localStorage.setItem(SAVE_KEY, JSON.stringify(merged));
    }
    return merged;
  } catch (e) {
    return createDefaultState();
  }
}

function saveState(skipCloud = false) {
  if (!skipCloud && state && typeof state === 'object') {
    state.saveRev = (Number(state.saveRev) || 0) + 1;
    state.localUpdatedAt = Date.now();
    if (typeof sbUser !== 'undefined' && sbUser && sbUser.id) {
      state.lastUserId = sbUser.id;
      state.loggedIn = true;
    }
  }
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(state));
  } catch (e) {}
  if (!skipCloud && typeof scheduleCloudSave === 'function') {
    scheduleCloudSave();
  }
}

function syncEnergy() {
  if (!state) return;
  if (typeof state.energy !== 'number' || Number.isNaN(state.energy)) state.energy = ENERGY_MAX;
  if (typeof state.energyUpdatedAt !== 'number' || Number.isNaN(state.energyUpdatedAt)) state.energyUpdatedAt = Date.now();

  const now = Date.now();
  if (state.energy >= ENERGY_MAX) {
    state.energyUpdatedAt = now;
    return;
  }
  const elapsed = now - state.energyUpdatedAt;
  if (elapsed >= ENERGY_REGEN_MS) {
    const gained = Math.floor(elapsed / ENERGY_REGEN_MS);
    state.energy = Math.min(ENERGY_MAX, state.energy + gained);
    if (state.energy >= ENERGY_MAX) {
      state.energyUpdatedAt = now;
    } else {
      state.energyUpdatedAt += gained * ENERGY_REGEN_MS;
    }
    saveState();
  }
}

function getEnergyCountdownText() {
  if (state.energy >= ENERGY_MAX) return '';
  const remMs = Math.max(0, ENERGY_REGEN_MS - (Date.now() - state.energyUpdatedAt));
  const totalSec = Math.ceil(remMs / 1000);
  const mins = Math.floor(totalSec / 60);
  const secs = totalSec % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

function getFreePacksLeft() {
  if (!state) return FREE_PACK_MAX;
  if (!Number.isFinite(Number(state.freePacksLeft))) {
    state.freePacksLeft = FREE_PACK_MAX;
  }
  return Math.max(0, Math.floor(Number(state.freePacksLeft)));
}

function setFreePacksLeft(value) {
  if (!state) return;
  state.freePacksLeft = Math.max(0, Math.floor(Number(value) || 0));
  state.freePacksUnified = true;
}

function addFreePacks(delta) {
  setFreePacksLeft(getFreePacksLeft() + (Number(delta) || 0));
}

function getFreePacksForSet(_setCode) {
  return getFreePacksLeft();
}

function setFreePacksForSet(_setCode, value) {
  setFreePacksLeft(value);
}

function addFreePacksForSet(_setCode, delta) {
  addFreePacks(delta);
}

function syncFreePacks() {
  if (!state) return false;
  const today = getTodayStr();
  let changed = false;

  // Novo dia: recarrega saldo único para pelo menos FREE_PACK_MAX (4) boosters grátis!
  if (state.freePacksDate !== today) {
    state.freePacksDate = today;
    state.freePacksLeft = Math.max(getFreePacksLeft(), FREE_PACK_MAX);
    state.freePacksUnified = true;
    changed = true;
  } else if (!Number.isFinite(Number(state.freePacksLeft))) {
    state.freePacksLeft = FREE_PACK_MAX;
    state.freePacksUnified = true;
    changed = true;
  }

  if (changed) saveState();
  return changed;
}

function getFreePackCountdownText() {
  if (!state || getFreePacksLeft() >= FREE_PACK_MAX) return '';
  // Tempo restante até a meia-noite (reset diário dos 4 boosters grátis)
  const now = new Date();
  const nextMidnight = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, 0, 0, 0, 0);
  const remMs = Math.max(0, nextMidnight.getTime() - now.getTime());
  const totalSec = Math.ceil(remMs / 1000);
  const hrs = Math.floor(totalSec / 3600);
  const mins = Math.floor((totalSec % 3600) / 60);
  const secs = totalSec % 60;
  return `${String(hrs).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

function updateFreePackDisplays() {
  const gained = syncFreePacks();
  const timerEl = document.getElementById('temple-free-packs-timer');
  const countdown = getFreePackCountdownText();
  if (timerEl) {
    if (countdown) {
      timerEl.style.display = 'inline';
      timerEl.textContent = `• ${countdown}`;
    } else {
      timerEl.style.display = 'none';
    }
  }
  if (gained && typeof updateHUD === 'function') {
    updateHUD();
  }
}

function updateEnergyDisplays() {
  syncEnergy();
  updateFreePackDisplays();
  const hudEnergy = document.getElementById('hud-energy');
  const hudTimer = document.getElementById('hud-energy-timer');
  const arenaEnergy = document.getElementById('arena-energy-text');
  const arenaRegen = document.getElementById('arena-energy-regen');
  const countdown = getEnergyCountdownText();

  if (hudEnergy) {
    hudEnergy.textContent = `${state.energy}/${ENERGY_MAX}`;
    hudEnergy.style.color = state.energy > ENERGY_MAX ? '#fde047' : state.energy > 0 ? '#7dd3fc' : '#f87171';
  }
  if (hudTimer) {
    if (countdown) {
      hudTimer.style.display = 'inline';
      hudTimer.textContent = countdown;
    } else {
      hudTimer.style.display = 'none';
    }
  }
  if (arenaEnergy) {
    arenaEnergy.textContent = `Energia: ${state.energy} / ${ENERGY_MAX}`;
    arenaEnergy.style.color = state.energy > ENERGY_MAX ? '#fde047' : state.energy > 0 ? '#7dd3fc' : '#f87171';
  }
  if (arenaRegen) {
    arenaRegen.textContent = countdown
      ? `+1 ⚡ em ${countdown}`
      : (state.energy > ENERGY_MAX ? 'Energia bônus' : 'Cheia');
  }
}

function addEnergy(delta) {
  if (!state) return 0;
  syncEnergy();
  const add = Math.max(0, Math.floor(Number(delta) || 0));
  state.energy = Math.max(0, Math.floor(Number(state.energy) || 0)) + add;
  if (state.energy >= ENERGY_MAX) state.energyUpdatedAt = Date.now();
  return state.energy;
}

function consumeEnergy(cost = 1) {
  syncEnergy();
  if (state.energy < cost) {
    updateEnergyDisplays();
    return false;
  }
  if (state.energy >= ENERGY_MAX) {
    state.energyUpdatedAt = Date.now();
  }
  state.energy = Math.max(0, state.energy - cost);
  saveState();
  updateEnergyDisplays();
  return true;
}

let dialogConfirmCallback = null;

function showFmDialog(title, message, opts = {}) {
  const modal = document.getElementById('modal-dialog');
  document.getElementById('dialog-title').textContent = title || 'AVISO';
  document.getElementById('dialog-title').style.color = opts.titleColor || 'var(--gold-bright)';
  document.getElementById('dialog-body').textContent = message || '';

  const dropBox = document.getElementById('dialog-drop-box');
  if (opts.dropCard) {
    dropBox.style.display = 'flex';
    document.getElementById('dialog-drop-img').src = getCardArtUrl(opts.dropCard.id);
    document.getElementById('dialog-drop-name').textContent = opts.dropCard.name;
    document.getElementById('dialog-drop-sub').textContent = `${formatCardNum(opts.dropCard.num, opts.dropCard.set)} • ${opts.dropCard.rarity}`;
  } else {
    dropBox.style.display = 'none';
  }

  const actionsEl = document.getElementById('dialog-actions');
  if (opts.confirm) {
    dialogConfirmCallback = opts.onConfirm || null;
    actionsEl.style.gridTemplateColumns = '1fr 1fr';
    actionsEl.innerHTML = `
      <button type="button" id="btn-dialog-cancel" class="fm-btn" style="padding:9px; font-size:11px;">CANCELAR</button>
      <button type="button" id="btn-dialog-confirm" class="fm-btn-crimson" style="padding:9px; font-size:11px;">CONFIRMAR</button>
    `;
  } else {
    dialogConfirmCallback = null;
    actionsEl.style.gridTemplateColumns = '1fr';
    actionsEl.innerHTML = `
      <button type="button" id="btn-dialog-ok" class="fm-btn-gold" style="padding:9px; font-size:11.5px;">OK</button>
    `;
  }
  modal.classList.add('open');
}

function recordCardAcquisition(card) {
  if (!card) return;
  if (!state.stats.pulledByAttr) {
    state.stats.pulledByAttr = { FIRE: 0, DARK: 0, LIGHT: 0, EARTH: 0, WATER: 0, WIND: 0 };
  }
  if (!state.stats.pulledByType) {
    state.stats.pulledByType = { SPELL: 0, TRAP: 0 };
  }
  const attr = (card.attribute || '').toUpperCase();
  if (attr && Object.prototype.hasOwnProperty.call(state.stats.pulledByAttr, attr)) {
    state.stats.pulledByAttr[attr] = (state.stats.pulledByAttr[attr] || 0) + 1;
  }
  const t = card.type || '';
  if (t.includes('Spell')) state.stats.pulledByType.SPELL = (state.stats.pulledByType.SPELL || 0) + 1;
  if (t.includes('Trap')) state.stats.pulledByType.TRAP = (state.stats.pulledByType.TRAP || 0) + 1;
  if (card.rarity === 'Secreta Rara') state.stats.secretsPulled = (state.stats.secretsPulled || 0) + 1;
}

function escapeHtml(s) {
  return String(s || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function formatCardNum(num) {
  return '#' + String(num || 1).padStart(4, '0');
}

function formatCardCode(num, variant = 'normal') {
  const base = formatCardNum(num);
  if (variant === 'holo') return `${base}H`;
  if (variant === 'foil') return `${base}F`;
  if (variant === 'gold') return `${base}G`;
  return base;
}

function getGoldCardsForSet(setCode) {
  const ids = GOLD_TOP3_BY_SET[setCode] || [];
  const setCards = cardPool.filter(c => c.set === setCode);
  const result = [];
  ids.forEach(id => {
    const found = setCards.find(c => c.id === id) || cardPool.find(c => c.id === id);
    if (found) result.push(found);
  });
  return result;
}

const POWER_STAPLE_KEYWORDS = [
  'Raigeki', 'Dark Hole', 'Mirror Force', 'Pot of Greed', 'Monster Reborn',
  'Change of Heart', 'Snatch Steal', 'Torrential Tribute', 'Call of the Haunted',
  "Harpie's Feather Duster", 'Heavy Storm', 'Magic Cylinder', 'Swords of Revealing Light',
  'Solemn Judgment', 'Delinquent Duo', 'Confiscation', 'The Forceful Sentry'
];

// Banlist Clássica: Máx. 1 cópia por deck para as staples lendárias e peças do Exodia
const LIMITED_CARD_IDS = new Set([
  55144522, // Pote da Ganância (Pot of Greed)
  12580477, // Raigeki
  53129443, // Buraco Negro (Dark Hole)
  44095762, // Força do Espelho (Mirror Force)
  62279055, // Cilindro Mágico (Magic Cylinder)
  83764718, // Reviver Monstro (Monster Reborn)
  4031928,  // Troca de Coração (Change of Heart)
  18144506, // Espanador de Penas da Harpia
  18144507, // Espanador de Penas da Harpia (ID no DB FM4)
  19613556, // Tempestade Pesada (Heavy Storm)
  44763025, // Duo Delinquente (Delinquent Duo)
  17375316, // Confiscação (Confiscation)
  42829885, // O Sentinela Inflexível (The Forceful Sentry)
  72302403, // Espadas da Luz Reveladora
  41420027, // Julgamento Solene (Solemn Judgment)
  53582587, // Tributo Torrencial (Torrential Tribute)
  // Monstros Limitados da Banlist Clássica (1 cópia por deck)
  82301904, // Dragão Imperador do Caos - Enviado do Fim
  72989439, // Soldado do Lustro Negro - Enviado do Princípio
  77585513, // Jinzo
  34124316, // Jarro Cibernético
  26202165, // Sangan
  78010363, // Bruxa da Floresta Negra
  31560081, // Maga da Fé
  25833572, // Guardião do Portão
  71625222, // Mago do Tempo (Time Wizard)
  63162310, // Parede das Sombras (Wall Shadow)
  33508719, // Jarro Metamórfico (Morphing Jar)
  38999506, // Rainha Cosmos (2900 ATK por 1 Tributo)
  76232340, // Sengenjin (2750 ATK por 1 Tributo)
  // Peças do Exodia (1 de cada)
  33396948, 7902349, 70903634, 44519536, 8124921
]);

function getCardDeckCopyLimit(cardId) {
  return LIMITED_CARD_IDS.has(Number(cardId)) ? 1 : 3;
}

function getCardPower(card) {
  if (!card) return 60;
  const typeStr = String(card.type || '');
  const cid = Number(card.id) || 0;
  if (typeStr.includes('Monster')) {
    if (cid === 33396948) return 380; // Exodia, o Proibido (Cabeça)
    if (cid === 7902349 || cid === 70903634 || cid === 44519536 || cid === 8124921) return 320; // Membros do Exodia (Kit total = 1.660 DP)
    if (cid === 64631466 || cid === 63519819) return 300; // Relinquished / Thousand-Eyes
    if (cid === 36584821) return 250; // Gren Maju Da Eiza
    const atk = Number(card.atk) || 0;
    const def = Number(card.def) || 0;
    const lv = Number(card.level) || 4;
    const isEff = typeStr.includes('Effect') || typeStr.includes('Flip') || typeStr.includes('Toon');
    const best = Math.max(atk, Math.round(def * 0.88));

    // Monstros Normais < 1.000 ATK (e DEF < 1.400): super econômicos em DP (20–42 DP) e elegíveis para Invocação Auxiliar!
    if (!isEff && atk < 1000 && def < 1400) {
      return Math.max(20, Math.min(42, Math.round((atk + def * 0.5) / 28)));
    }
    if (isEff && atk < 1000 && def < 1400) {
      if (card.rarity === 'Ultra Rara' || card.rarity === 'Secreta Rara') return 185;
      if (card.rarity === 'Super Rara') return 150;
      return 110;
    }
    if (lv <= 4) {
      let p;
      if (best >= 1800) p = 195 + Math.round((best - 1800) / 8);
      else if (best >= 1500) p = 140 + Math.round((best - 1500) / 7);
      else if (best >= 1300) p = 95 + Math.round((best - 1300) / 6);
      else p = 55 + Math.round(Math.max(0, best - 900) / 11);
      if (isEff) p += 25;
      return p;
    }
    if (lv === 5 || lv === 6) {
      let p = 145 + Math.round(Math.max(0, best - 1600) / 8.5);
      if (isEff) p += 25;
      return p;
    }
    let p = 240 + Math.round(Math.max(0, best - 2100) / 8.5);
    if (isEff) p += 25;
    return p;
  }
  const nameAll = `${card.name || ''} ${card.nameEn || ''}`;
  if (POWER_STAPLE_KEYWORDS.some(kw => nameAll.includes(kw)) || card.rarity === 'Ultra Rara' || card.rarity === 'Secreta Rara') {
    return 240;
  }
  if (card.rarity === 'Super Rara') return 155;
  if (card.rarity === 'Rara') return 115;
  return 70;
}

function getDeckPower(cardList) {
  if (!Array.isArray(cardList)) return 0;
  let total = 0;
  for (const item of cardList) {
    const card = typeof item === 'object' && item !== null
      ? item
      : (cardPool.find(c => c.id === parseDeckEntry(item).id) || FALLBACK_CARDS[0]);
    total += getCardPower(card);
  }
  return total;
}

function ensureDeckSlots() {
  if (!Array.isArray(state.decks) || state.decks.length < 3) {
    const base = Array.isArray(state.customDeck) ? [...state.customDeck] : [];
    state.decks = [
      { name: 'Deck 1', cards: base },
      { name: 'Deck 2', cards: [] },
      { name: 'Deck 3', cards: [] }
    ];
  }
  state.activeDeckSlot = Math.max(0, Math.min(2, Number(state.activeDeckSlot) || 0));
  state.customDeck = state.decks[state.activeDeckSlot].cards;
  return state.decks[state.activeDeckSlot];
}

function evaluateDeckForChallenge(challenge, cardIds) {
  const cards = (cardIds || []).map(entry => cardPool.find(c => c.id === parseDeckEntry(entry).id)).filter(Boolean);
  const count = cards.length;
  const power = getDeckPower(cards);
  const reasons = [];

  const reqSize = typeof DECK_REQUIRED_SIZE !== 'undefined' ? DECK_REQUIRED_SIZE : 30;
  if (count !== reqSize) {
    reasons.push(`Deck precisa ter exatamente ${reqSize} cartas (atual: ${count})`);
  }
  if (challenge.maxDeckPower && power > challenge.maxDeckPower) {
    reasons.push(`Poder ${power.toLocaleString('pt-BR')} DP excede ${challenge.maxDeckPower.toLocaleString('pt-BR')} DP`);
  }
  let attrCount = 0;
  if (challenge.requiredAttr) {
    attrCount = cards.filter(c =>
      String(c.type || '').includes('Monster') &&
      String(c.attribute || '').toUpperCase() === challenge.requiredAttr
    ).length;
    if (attrCount < (challenge.minAttrCount || 0)) {
      reasons.push(`${challenge.requiredAttr}: ${attrCount}/${challenge.minAttrCount} monstros`);
    }
  }
  if (challenge.maxStars) {
    const overStar = cards.filter(c =>
      String(c.type || '').includes('Monster') &&
      (Number(c.level) || 4) > challenge.maxStars
    );
    if (overStar.length > 0) {
      reasons.push(`${overStar.length} monstro(s) acima de ★${challenge.maxStars}`);
    }
  }

  return { ok: reasons.length === 0, reasons, power, attrCount, count };
}
