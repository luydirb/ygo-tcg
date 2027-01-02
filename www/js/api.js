'use strict';

function mapApiRarity(apiRarity, rawCard) {
  const r = String(apiRarity || '').toLowerCase();
  if (r.includes('secret')) return 'Secreta Rara';
  if (r.includes('ultra')) return 'Ultra Rara';
  if (r.includes('super')) return 'Super Rara';
  if (r.includes('rare') && !r.includes('common') && !r.includes('short')) return 'Rara';
  if (r.includes('common') || r.includes('short')) return 'Comum';
  if (ICONIC_SPECIAL_IDS.has(rawCard.id)) return 'Ultra Rara';
  if ((rawCard.atk || 0) >= 2400) return 'Super Rara';
  if ((rawCard.atk || 0) >= 1700) return 'Rara';
  return 'Comum';
}

async function syncClassicSetsFromAPI() {
  const badge = document.getElementById('api-status-badge');

  const SET_MERGE_MAP = { FM3: 'FM1', FM4: 'FM2' };
  const SET_ORIG_RANK = { FM1: 0, FM3: 1, FM2: 0, FM4: 1, FM5: 0, FM6: 0 };
  const addRawCard = (c) => {
    const rawSet = String(c.set || 'FM1');
    const mappedSet = SET_MERGE_MAP[rawSet] || rawSet;
    const key = `${mappedSet}_${c.id}`;
    loadedMap.set(key, {
      ...c,
      set: mappedSet,
      _origSetRank: SET_ORIG_RANK[rawSet] !== undefined ? SET_ORIG_RANK[rawSet] : 0
    });
  };

  const loadedMap = new Map();
  let loadedLocal = false;
  try {
    const localRes = await fetch('assets/cards-db.json?v=81');
    if (localRes.ok) {
      const localList = await localRes.json();
      if (Array.isArray(localList) && localList.length > 0) {
        loadedLocal = true;
        localList.forEach(addRawCard);
      }
    }
  } catch (err) {}

  if (!loadedLocal) {
    FALLBACK_CARDS.forEach(addRawCard);
  }

  const bySet = {};
  const allFmList = [];
  Array.from(loadedMap.values()).forEach(c => {
    if (!bySet[c.set]) bySet[c.set] = [];
    bySet[c.set].push(c);
  });
  let globalNum = 0;
  ALL_SETS_META.forEach(s => {
    const list = bySet[s.code] || [];
    list.sort((a, b) => (a._origSetRank - b._origSetRank) || ((a.num || 9999) - (b.num || 9999)));
    list.forEach(c => {
      c.num = ++globalNum;
      delete c._origSetRank;
      allFmList.push(c);
    });
  });
  if (typeof window !== 'undefined') {
    window.allFmCardPool = allFmList;
  }
  const finalPool = [];
  SETS_META.forEach(s => {
    const list = bySet[s.code] || [];
    list.forEach(c => finalPool.push(c));
  });

  cardPool = finalPool;
  // Migração suave: limpa apenas IDs inexistentes no catálogo FM, preservando variantes (:holo/:foil/:gold)
  if (typeof state !== 'undefined' && state && loadedLocal && cardPool.length >= 300) {
    const activeSet = new Set(cardPool.map(c => Number(c.id)));
    const allFmSet = new Set(allFmList.map(c => Number(c.id)));
    const entryIdOf = (entry) => (typeof parseDeckEntry === 'function' ? parseDeckEntry(entry).id : Number(String(entry || '').split(':')[0]));
    let refunded = 0;
    let changed = false;
    if (state.owned) {
      Object.keys(state.owned).forEach(k => {
        const cid = Number(k);
        if (!allFmSet.has(cid)) {
          refunded += (Number(state.owned[k]) || 1) * 100;
          delete state.owned[k];
          changed = true;
        }
      });
    }
    ['holos', 'foils', 'golds'].forEach(mapKey => {
      if (state[mapKey] && typeof state[mapKey] === 'object') {
        Object.keys(state[mapKey]).forEach(k => {
          if (!allFmSet.has(Number(k))) {
            delete state[mapKey][k];
            changed = true;
          }
        });
      }
    });
    if (Array.isArray(state.favoriteCards)) {
      const favFiltered = state.favoriteCards.filter(id => allFmSet.has(Number(id)));
      if (favFiltered.length !== state.favoriteCards.length) {
        state.favoriteCards = favFiltered;
        changed = true;
      }
    }
    if (Array.isArray(state.decks)) {
      state.decks.forEach(d => {
        if (Array.isArray(d.cards)) {
          const filtered = d.cards.filter(entry => activeSet.has(entryIdOf(entry)));
          if (filtered.length !== d.cards.length) {
            d.cards = filtered;
            changed = true;
          }
        }
      });
    }
    if (Array.isArray(state.customDeck)) {
      const filteredCustom = state.customDeck.filter(entry => activeSet.has(entryIdOf(entry)));
      if (filteredCustom.length !== state.customDeck.length) {
        state.customDeck = filteredCustom;
        changed = true;
      }
      const reqSize = typeof DECK_REQUIRED_SIZE !== 'undefined' ? DECK_REQUIRED_SIZE : 30;
      if (state.useCustomDeck && state.customDeck.length < reqSize) {
        state.useCustomDeck = false;
        changed = true;
      }
    }
    if (Array.isArray(state.deck)) {
      const filtered = state.deck.filter(entry => activeSet.has(entryIdOf(entry)));
      if (filtered.length !== state.deck.length) {
        state.deck = filtered;
        changed = true;
      }
    }
    if (changed) {
      if (refunded > 0) state.coins = (Number(state.coins) || 0) + refunded;
      if (typeof saveState === 'function') saveState(true);
    }
  }
  if (badge) {
    if (loadedLocal) {
      badge.textContent = `● ${cardPool.length} Cartas FM Sincronizadas`;
      badge.style.color = '#4ade80';
    } else {
      badge.textContent = `● Modo Local (${cardPool.length} Cartas)`;
      badge.style.color = '#fde047';
    }
  }
  renderAllViews();
}
