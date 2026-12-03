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
  const setQueries = [
    { code: 'LOB', query: 'Legend of Blue Eyes White Dragon' },
    { code: 'MRD', query: 'Metal Raiders' },
    { code: 'MRL', query: 'Spell Ruler' },
    { code: 'PSV', query: "Pharaoh's Servant" },
    { code: 'LON', query: 'Labyrinth of Nightmare' },
    { code: 'IOC', query: 'Invasion of Chaos' }
  ];

  const loadedMap = new Map();
  FALLBACK_CARDS.forEach(c => loadedMap.set(`${c.set}_${c.id}`, { ...c }));

  let loadedLocal = false;
  try {
    const localRes = await fetch('assets/cards-db.json?v=38');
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

  let fetchedAny = loadedLocal;
  if (!loadedLocal) {
    for (const item of setQueries) {
      try {
        const res = await fetch(`https://db.ygoprodeck.com/api/v7/cardinfo.php?cardset=${encodeURIComponent(item.query)}`);
        if (!res.ok) continue;
        const json = await res.json();
        if (Array.isArray(json.data)) {
          fetchedAny = true;
          json.data.forEach((rawCard, idx) => {
            const key = `${item.code}_${rawCard.id}`;
            const setEntry = Array.isArray(rawCard.card_sets)
              ? rawCard.card_sets.find(cs =>
                  (cs.set_name && cs.set_name.toLowerCase() === item.query.toLowerCase()) ||
                  (cs.set_code && cs.set_code.toUpperCase().startsWith(item.code + '-'))
                )
              : null;

            let officialNum = 9999 + idx;
            if (setEntry && setEntry.set_code) {
              const numMatch = String(setEntry.set_code).match(/(\d+)\s*$/);
              if (numMatch) officialNum = parseInt(numMatch[1], 10);
            }

            const rarity = setEntry
              ? mapApiRarity(setEntry.set_rarity, rawCard)
              : mapApiRarity('', rawCard);

            if (loadedMap.has(key)) {
              const existing = loadedMap.get(key);
              if (officialNum < 9000) existing.num = officialNum;
              if (setEntry && setEntry.set_rarity) existing.rarity = rarity;
              return;
            }

            loadedMap.set(key, {
              id: rawCard.id,
              set: item.code,
              num: officialNum,
              name: rawCard.name,
              type: rawCard.type || 'Monster',
              attribute: rawCard.attribute ? String(rawCard.attribute).toUpperCase() : '',
              atk: rawCard.atk ?? 0,
              def: rawCard.def ?? 0,
              level: rawCard.level ?? 0,
              rarity,
              desc: rawCard.desc || ''
            });
          });
        }
      } catch (err) {}
    }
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
  if (badge) {
    if (fetchedAny) {
      badge.textContent = `● ${cardPool.length} Cartas Sincronizadas`;
      badge.style.color = '#4ade80';
    } else {
      badge.textContent = `● Modo Local (${cardPool.length} Cartas)`;
      badge.style.color = '#fde047';
    }
  }
  renderAllViews();
}
