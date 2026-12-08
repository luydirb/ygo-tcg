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

  const loadedMap = new Map();
  let loadedLocal = false;
  try {
    const localRes = await fetch('assets/cards-db.json?v=77');
    if (localRes.ok) {
      const localList = await localRes.json();
      if (Array.isArray(localList) && localList.length > 0) {
        loadedLocal = true;
        localList.forEach(c => {
          const key = `${c.set}_${c.id}`;
          loadedMap.set(key, { ...c });
        });
      }
    }
  } catch (err) {}

  if (!loadedLocal) {
    FALLBACK_CARDS.forEach(c => loadedMap.set(`${c.set}_${c.id}`, { ...c }));
  }

  const bySet = {};
  Array.from(loadedMap.values()).forEach(c => {
    if (!bySet[c.set]) bySet[c.set] = [];
    bySet[c.set].push(c);
  });
  const finalPool = [];
  SETS_META.forEach(s => {
    const list = bySet[s.code] || [];
    list.sort((a, b) => (a.num || 9999) - (b.num || 9999));
    list.forEach((c, i) => {
      c.num = i + 1;
      finalPool.push(c);
    });
  });

  cardPool = finalPool;
  // Migração suave: limpa cartas antigas de fora do catálogo FM (mantendo FM2 preservado para quando for reativado!)
  if (typeof state !== 'undefined' && state && loadedLocal && cardPool.length >= 300) {
    const activeSet = new Set(cardPool.map(c => Number(c.id)));
    const allFmSet = new Set(Array.from(loadedMap.values()).map(c => Number(c.id)));
    let refunded = 0;
    let changed = false;
    if (state.owned) {
      Object.keys(state.owned).forEach(k => {
        const cid = Number(k);
        if (!allFmSet.has(cid)) {
          refunded += (Number(state.owned[k]) || 1) * 40;
          delete state.owned[k];
          changed = true;
        }
      });
    }
    if (Array.isArray(state.decks)) {
      state.decks.forEach(d => {
        if (Array.isArray(d.cards)) {
          const filtered = d.cards.filter(cid => activeSet.has(Number(cid)));
          if (filtered.length !== d.cards.length) {
            d.cards = filtered;
            changed = true;
          }
        }
      });
    }
    if (Array.isArray(state.deck)) {
      const filtered = state.deck.filter(cid => activeSet.has(Number(cid)));
      if (filtered.length !== state.deck.length) {
        state.deck = filtered;
        changed = true;
      }
    }
    if (changed) {
      if (refunded > 0) state.gold = (state.gold || 0) + refunded;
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
