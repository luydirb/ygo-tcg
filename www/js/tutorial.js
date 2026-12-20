'use strict';

/* ==================== YUGI MUTO INTERACTIVE TUTORIAL ENGINE ==================== */
const YUGI_TUTORIAL_CHAPTERS = {
  city: [
    // 1. MAPA — INTRO & CABEÇALHO
    {
      scene: 'map',
      tag: 'BOAS-VINDAS',
      selector: null,
      pos: 'bottom',
      text: 'Oi, eu sou <b>Yugi</b>! Ser duelista não é fácil e eu batalhei muito pra chegar ao topo — se quiser chegar ao nível de me desafiar e perder, vou te mostrar o caminho!'
    },
    {
      scene: 'map',
      tag: 'CABEÇALHO',
      selector: '#top-hud',
      pos: 'bottom',
      text: 'Ali em cima ficam suas <b>Moedas</b>, seu <b>Nível</b> e o seu <b>Perfil</b>.'
    },

    // 2. LOJA DE CARTAS (Mapa -> entra na Loja)
    {
      scene: 'map',
      tag: 'LOJA DE CARTAS',
      selector: '[data-modern-bldg="shop"]',
      pos: 'bottom',
      text: 'Logo ali é a <b>Loja de Cartas</b>! Todo grande baralho começa lá dentro: você abre <b>Boosters</b>, negocia cartas e ainda pode fundir cartas repetidas usando <b>Fragmentos do Milênio</b>! Vamos entrar!'
    },
    {
      scene: 'shop',
      tag: 'LOJA · BOOSTERS',
      selector: '#mscene-shop [data-city-action="shrine:temple"]',
      pos: 'bottom',
      text: 'Sente o cheiro de carta nova? Aqui nos <b>Boosters</b> você abre pacotes das coleções torcendo pra tirar aquela carta rara pro seu deck!'
    },
    {
      scene: 'shop',
      tag: 'LOJA · COMPRA & VENDA',
      selector: '#mscene-shop [data-city-action="bazar:shop"]',
      pos: 'bottom',
      text: 'No balcão de <b>Compra &amp; Venda</b> você pode comprar cartas de raridade comum e vender aquele monte de repetidas que você tem.'
    },
    {
      scene: 'shop',
      tag: 'LOJA · FUSÃO',
      selector: '#mscene-shop [data-city-action="bazar:fusion"]',
      pos: 'top',
      text: 'Juntou muitas cartas parecidas? No <b>Laboratório de Fusão</b> você combina <b>5 cartas</b> + <b>Fragmentos do Milênio</b> pra forjar uma carta de raridade maior!'
    },
    {
      scene: 'shop',
      tag: 'LOJA · COLEÇÃO',
      selector: '#mscene-shop [data-city-action="bazar:collection"]',
      pos: 'top',
      text: 'E ali no <b>Computador</b> você pode visualizar toda a sua coleção de cartas.'
    },

    // 3. CAFÉ DOS DUELISTAS (volta pro Mapa -> entra no Café)
    {
      scene: 'map',
      tag: 'CAFÉ DOS DUELISTAS',
      selector: '[data-modern-bldg="club"]',
      pos: 'bottom',
      text: 'Agora atravessando a praça fica o <b>Café dos Duelistas</b>. É onde o pessoal se reúne pra <b>treinar</b>, duelar e <b>trocar cartas</b> com amigos, arrumar os <b>Decks</b> e encarar o <b>Quiz do Faraó</b>! Bora dar uma olhada!'
    },
    {
      scene: 'club',
      tag: 'CAFÉ · DUELOS',
      selector: '#mscene-club [data-city-action="cafe:training"]',
      pos: 'top',
      text: 'Aqui nos <b>Duelos do Café</b> você pode desafiar amigos e treinadores locais para aprimorar suas estratégias e melhorar o seu deck.'
    },
    {
      scene: 'club',
      tag: 'CAFÉ · QUIZ DO FARAÓ',
      selector: '#mscene-club [data-city-action="bazar:quiz"]',
      pos: 'bottom',
      text: 'Todo dia você pode fazer o <b>Quiz do Faraó</b>, que vai te garantir <b>Moedas</b> e <b>Fragmentos</b> — e se você acertar todas, recebe uma recompensa especial!'
    },
    {
      scene: 'club',
      tag: 'CAFÉ · TROCA & DECKS',
      selector: '#mscene-club [data-city-action="cafe:trade"]',
      pos: 'top',
      text: 'É aqui que os duelistas se sentam para <b>trocar cartas</b>, experiências e montar seus <b>decks</b> para encarar novos desafios.'
    },

    // 4. ARENA (volta pro Mapa -> entra na Arena)
    {
      scene: 'map',
      tag: 'ARENA',
      selector: '[data-modern-bldg="stadium"]',
      pos: 'top',
      text: 'Olha o tamanho dessa <b>Arena</b>! É lá que acontecem as batalhas <b>Ranqueadas</b> e o famoso <b>Torneio Mundial</b>! Quando seu deck estiver pronto e você estiver no ranque adequado, poderá desafiar os melhores duelistas em busca do topo!'
    },
    {
      scene: 'stadium',
      tag: 'ARENA · MEUS DECKS',
      selector: '#mscene-stadium [data-city-action="arena:deck"]',
      pos: 'top',
      text: 'Precisou ajustar uma carta antes de subir no palco? Aqui você deixa o seu <b>baralho</b> perfeito pra não passar vergonha em frente aos torcedores.'
    },
    {
      scene: 'stadium',
      tag: 'ARENA · PVP & RANQUEADA',
      selector: '#mscene-stadium [data-city-action="arena:ranked"]',
      pos: 'top',
      text: 'Quer se desafiar, enfrentar outros duelistas e receber recompensas por isso? Aqui é o lugar certo! Desafie tanto seus amigos quanto duelistas do mundo todo nos duelos <b>Ranqueados</b>!'
    },
    {
      scene: 'stadium',
      tag: 'ARENA · TORNEIO MUNDIAL',
      selector: '#mscene-stadium [data-city-action="arena:campaign"]',
      pos: 'bottom',
      text: 'Se sentindo confiante? Eu não ficaria tanto, porque aqui só entram os melhores do planeta — e se conseguir derrotar todos eles, te darei uma chance de me derrotar e se tornar o maior dos maiores!'
    },

    // 5. MUSEU DO MILÊNIO (volta pro Mapa -> entra no Museu)
    {
      scene: 'map',
      tag: 'MUSEU DO MILÊNIO',
      selector: '[data-modern-bldg="museum"]',
      pos: 'bottom',
      text: 'E lá em cima brilha o <b>Museu do Milênio</b>, onde você poderá exibir suas conquistas, troféus e cartas raras. Vamos entrar rapidinho!'
    },
    {
      scene: 'museum',
      tag: 'MUSEU · PERFIL & RELÍQUIAS',
      selector: '#mscene-museum [data-city-action="palace:profile"]',
      pos: 'bottom',
      text: 'Quer exibir suas conquistas e deixar os seus amigos com inveja? No <b>Perfil</b> você pode exibir tanto suas <b>cartas raras</b> quanto seus <b>troféus</b> para serem lembrados pela eternidade!'
    },
    {
      scene: 'museum',
      tag: 'MUSEU · COLEÇÃO',
      selector: '#mscene-museum [data-city-action="palace:collection"]',
      pos: 'top',
      text: 'Na vitrine, você pode visualizar sua <b>coleção de cartas</b> e ver quais estão faltando para completar o seu álbum.'
    },
    {
      scene: 'museum',
      tag: 'MUSEU · TROFÉUS',
      selector: '#mscene-museum [data-city-action="trophies:main"]',
      pos: 'top',
      text: 'E aqui brilham os seus <b>Troféus</b>! Cada duelo vencido, booster aberto e tipo de monstro usado faz eles evoluírem de Bronze até Platina — e ao conquistá-los, você terá direito a grandes recompensas.'
    },

    // 6. ENCERRAMENTO -> DISPARA DUELO TUTORIAL AUTOMATICAMENTE!
    {
      scene: 'map',
      tag: 'HORA DA PRÁTICA!',
      selector: null,
      pos: 'bottom',
      nextLabel: '⚔️ IR PRO DUELO ›',
      launchTutorialDuel: true,
      text: 'Agora você já conhece a cidade inteira — e se tiver dúvida em qualquer tela, é só tocar no botão <b>?</b> no canto! Chegou a hora da prática: vamos pro seu <b>primeiro duelo</b> agora!'
    }
  ],

  // 6. DUELO (dispara automaticamente ao final do tour ou no 1º duelo / menu ☰)
  duel: [
    {
      tag: 'HORA DO DUELO · 1/7',
      selector: '.hud-pill-opp',
      pos: 'bottom',
      text: 'Chegou a hora! Respira fundo e confia no <b>coração das cartas</b>! Nós dois começamos com <b>8.000 Pontos de Vida (LP)</b> — vence quem zerar os LP do rival ou deixá-lo sem cartas no Deck!'
    },
    {
      tag: 'SUA MÃO · 2/7',
      selector: '#duel-hand-bar',
      pos: 'top',
      text: 'Aqui embaixo está a sua <b>Mão</b> (até 6 cartas). No começo de todo turno você compra 1 carta nova. <b>Toque em qualquer carta</b> para ler o efeito e escolher como jogá-la!'
    },
    {
      tag: 'INVOCAÇÃO · 3/7',
      selector: '#row-plr-mon',
      pos: 'top',
      text: 'Você tem <b>1 Invocação Normal/turno</b> (★1–4 entram direto; <b>★5–6</b> pedem <b>1 Tributo</b> e <b>★7+</b> pedem <b>2 Tributos</b>) + <b>1 Invocação Auxiliar extra</b> para um Monstro Normal de <b>&lt; 1.000 ATK</b>!'
    },
    {
      tag: 'ATAQUE OU DEFESA · 4/7',
      selector: '#row-plr-mon',
      pos: 'top',
      text: 'Pense bem na posição! Em <b>Ataque (ATK)</b> seu monstro pode partir pra cima do rival. Em <b>Defesa (DEF)</b> ele serve de escudo: mesmo se for destruído, seus <b>Pontos de Vida</b> ficam protegidos!'
    },
    {
      tag: 'MAGIAS & ARMADILHAS · 5/7',
      selector: '#row-plr-st',
      pos: 'top',
      text: 'Um bom duelista não vive só de força bruta! <b>Magias</b> ativam na hora para virar o jogo; <b>Armadilhas</b> ficam escondidas pra pegar o rival de surpresa! E fique de olho no <b>TERR.</b> à esquerda — ele muda o clima da batalha pros dois lados!'
    },
    {
      tag: 'COMBATE · 6/7',
      selector: '#row-opp-mon',
      pos: 'bottom',
      text: 'Quem joga o <b>Turno 1</b> não pode atacar ainda. Nos outros turnos, toque no seu monstro em <b>ATK</b> e escolha qual rival enfrentar — e se o campo dele estiver limpo, mande um <b>Ataque Direto</b> nos LP!'
    },
    {
      tag: 'SEU TURNO · 7/7',
      selector: '#duel-bar-default',
      pos: 'top',
      text: 'Cada turno tem <b>30 segundos</b>: terminou sua jogada, toque em <b>PASSAR TURNO</b>! Ali na lateral ficam seu <b>DECK</b> e o <b>Cemitério (GY)</b>, e no <b>☰</b> você ajusta o som ou a velocidade 2x. Agora é com você — vença este duelo!'
    }
  ],

  // MINI-TUTORIAIS CONTEXTUAIS (acionados pelo botão ? de cada tela)
  help_temple: [
    {
      tag: 'BOOSTERS · 1/3',
      selector: '#view-temple',
      pos: 'bottom',
      text: 'Escolha a <b>Coleção</b> desejada e toque para abrir um pacote (você ganha pacotes grátis periodicamente ou pode comprar com <b>Moedas</b>).'
    },
    {
      tag: 'BOOSTERS · 2/3',
      selector: '#view-temple',
      pos: 'bottom',
      text: 'Deslize o dedo para <b>rasgar o booster</b> e revelar suas 5 cartas! Cada pacote garante variedade e chances de raridades <b>Super, Ultra e Secreta</b>.'
    },
    {
      tag: 'BOOSTERS · 3/3',
      selector: '#view-temple',
      pos: 'bottom',
      text: 'Dica de ouro: cartas ainda podem vir nas versões especiais <b>✧ Holo</b>, <b>✦ Foil</b> ou <b>★ Gold 24K</b> — e quanto maior seu <b>Nível de Duelista</b>, maior sua chance de tirar raridades!'
    }
  ],

  help_deck: [
    {
      tag: 'DECKS · 1/3',
      selector: '#view-deck',
      pos: 'bottom',
      text: 'Aqui você monta até <b>3 Decks personalizados</b>! Todo deck precisa ter exatamente <b>30 cartas</b>, com no máximo <b>3 cópias</b> da mesma carta (ou 1 se for Limitada).'
    },
    {
      tag: 'DECKS · 2/3',
      selector: '#view-deck',
      pos: 'bottom',
      text: 'Toque nas cartas da sua coleção para adicionar ao deck, ou toque nas cartas do deck para remover. Depois, certifique-se de deixar o <b>Deck Custom ativado</b> para usá-lo nos duelos!'
    },
    {
      tag: 'DECKS · 3/3',
      selector: '#view-deck',
      pos: 'bottom',
      text: 'Dica tática: inclua Monstros Normais de <b>&lt; 1.000 ATK</b> (custam pouco DP e ganham <b>1 Invocação Auxiliar extra/turno</b>) para acelerar os Tributos dos seus chefes <b>★5–6 (1 Tributo)</b> e <b>★7+ (2 Tributos)</b>!'
    }
  ],

  help_trade: [
    {
      tag: 'TROCA · 1/3',
      selector: '#shop-trade-panel',
      pos: 'bottom',
      text: 'Na <b>Troca por Código</b>, um duelista toca em <b>Criar Sala</b> e manda o código (ex: TRC-4821) pro amigo entrar em tempo real!'
    },
    {
      tag: 'TROCA · 2/3',
      selector: '#shop-trade-panel',
      pos: 'bottom',
      text: 'Cada lado escolhe de <b>1 a 5 cartas</b> para oferecer. Só é possível confirmar quando os dois estiverem de acordo com as ofertas na mesa!'
    },
    {
      tag: 'TROCA · 3/3',
      selector: '#shop-trade-panel',
      pos: 'bottom',
      text: 'Cada jogador paga <b>Fragmentos do Milênio</b> pelas cartas que <b>receber</b>: Comum 50 · Rara 75 · Super 100 · Ultra 150 · Secreta 200 · ✧ Holo 250 · ✦ Foil 300. Cartas <b>★ Gold 24K</b> são exclusivas e não podem ser trocadas.'
    }
  ],

  help_fusion: [
    {
      tag: 'FUSÃO · 1/2',
      selector: '#shop-fusion-panel',
      pos: 'bottom',
      text: 'No <b>Laboratório de Fusão</b> você escolhe <b>5 cartas</b> da mesma raridade (ou usa o botão <b>AUTO (5)</b>) para forjar 1 carta garantida da raridade seguinte!'
    },
    {
      tag: 'FUSÃO · 2/2',
      selector: '#shop-fusion-panel',
      pos: 'bottom',
      text: 'Cada fusão consome <b>Fragmentos do Milênio</b>: 50 (Rara), 150 (Super), 400 (Ultra) ou 1.000 (Secreta). Ganhe mais Fragmentos vencendo na <b>Ranqueada</b> e acertando o <b>Quiz do Faraó</b>!'
    }
  ]
};

let _yugiTut = {
  open: false,
  chapter: null,
  stepIdx: 0,
  typeTimer: null,
  spotTimer: null,
  fullHtml: '',
  typing: false,
  lastScene: null
};

function ensureTutorialState() {
  if (!state) return {};
  if (!state.tutorialSeen || typeof state.tutorialSeen !== 'object') {
    state.tutorialSeen = {};
  }
  return state.tutorialSeen;
}

function isYugiTutorialOpen() {
  return Boolean(_yugiTut.open);
}

function markTutorialChapterSeen(chapter) {
  if (!chapter || chapter.startsWith('help_')) return;
  const seen = ensureTutorialState();
  if (!seen[chapter]) {
    seen[chapter] = true;
    if (chapter === 'city') {
      seen.map = true;
      seen.shop = true;
      seen.club = true;
      seen.stadium = true;
      seen.museum = true;
    }
    if (typeof saveState === 'function') saveState();
  }
}

function maybeStartYugiTutorial(chapter, delayMs = 380) {
  const chKey = chapter === 'map' ? 'city' : chapter;
  if (!chKey || !YUGI_TUTORIAL_CHAPTERS[chKey]) return;
  if (_yugiTut.open) return;
  const seen = ensureTutorialState();
  if (seen[chKey]) return;

  const splash = document.getElementById('title-splash-overlay');
  if (splash && !splash.classList.contains('gone')) return;
  const authModal = document.getElementById('modal-auth');
  if (authModal && authModal.classList.contains('open')) return;

  setTimeout(() => {
    if (_yugiTut.open) return;
    const seenNow = ensureTutorialState();
    if (seenNow[chKey]) return;
    const sp = document.getElementById('title-splash-overlay');
    if (sp && !sp.classList.contains('gone')) return;
    const am = document.getElementById('modal-auth');
    if (am && am.classList.contains('open')) return;
    startYugiTutorial(chKey, false);
  }, delayMs);
}

function startYugiTutorial(chapter, force = true) {
  const chKey = chapter === 'map' ? 'city' : chapter;
  const steps = YUGI_TUTORIAL_CHAPTERS[chKey];
  if (!steps || !steps.length) return;
  const seen = ensureTutorialState();
  if (!force && !chKey.startsWith('help_') && seen[chKey]) return;

  const overlay = document.getElementById('yugi-tutorial-overlay');
  if (!overlay) return;

  _yugiTut.open = true;
  _yugiTut.chapter = chKey;
  _yugiTut.stepIdx = 0;
  _yugiTut.lastScene = null;

  overlay.classList.add('open');
  renderYugiTutorialStep();
}

function closeYugiTutorial(launchDuelAfter = false) {
  if (_yugiTut.typeTimer) {
    clearInterval(_yugiTut.typeTimer);
    _yugiTut.typeTimer = null;
  }
  if (_yugiTut.spotTimer) {
    clearTimeout(_yugiTut.spotTimer);
    _yugiTut.spotTimer = null;
  }
  const ch = _yugiTut.chapter;
  _yugiTut.open = false;
  _yugiTut.chapter = null;
  _yugiTut.typing = false;
  _yugiTut.lastScene = null;

  const overlay = document.getElementById('yugi-tutorial-overlay');
  if (overlay) overlay.classList.remove('open');

  if (ch) markTutorialChapterSeen(ch);

  if (launchDuelAfter && typeof startDuel === 'function') {
    if (typeof closeModernInterior === 'function') closeModernInterior();
    if (typeof switchTab === 'function') switchTab('arena');
    // Ensure the duel tutorial fires cleanly for this guided practice match
    const seen = ensureTutorialState();
    seen.duel = false;
    setTimeout(() => {
      startDuel('tutorial', null);
    }, 220);
    return;
  }

  if (ch === 'city') {
    if (typeof closeModernInterior === 'function') closeModernInterior();
    if (typeof switchTab === 'function') switchTab('hub');
  }
}

function resetYugiTutorialProgress() {
  if (!state) return;
  state.tutorialSeen = {};
  if (typeof saveState === 'function') saveState();
}

function syncTutorialScene(scene) {
  if (!scene) return false;
  if (_yugiTut.lastScene === scene) return false;
  _yugiTut.lastScene = scene;

  if (typeof switchTab === 'function') switchTab('hub');
  if (scene === 'map') {
    if (typeof closeModernInterior === 'function') closeModernInterior();
  } else if (typeof openModernBuilding === 'function') {
    openModernBuilding(scene);
  }
  return true;
}

function positionYugiSpotlight(selector) {
  const spot = document.getElementById('yugi-tut-spotlight');
  const overlay = document.getElementById('yugi-tutorial-overlay');
  if (!spot || !overlay) return;

  const oRect = overlay.getBoundingClientRect();
  const appShell = document.getElementById('app-shell');
  const bounds = appShell ? appShell.getBoundingClientRect() : oRect;

  if (!selector) {
    spot.style.left = `${oRect.width / 2}px`;
    spot.style.top = `${oRect.height / 2}px`;
    spot.style.width = '0px';
    spot.style.height = '0px';
    spot.style.opacity = '0.95';
    return;
  }

  spot.style.opacity = '1';
  let el = null;
  try { el = document.querySelector(selector); } catch (e) {}

  let rect = null;
  if (el) {
    const r = el.getBoundingClientRect();
    if (r && r.width > 8 && r.height > 8) {
      rect = r;
    }
  }

  if (!rect) {
    const w = Math.min(bounds.width * 0.84, 340);
    const h = Math.min(bounds.height * 0.36, 240);
    spot.style.left = `${bounds.left - oRect.left + (bounds.width - w) / 2}px`;
    spot.style.top = `${bounds.top - oRect.top + Math.max(58, (bounds.height - h) / 2 - 40)}px`;
    spot.style.width = `${w}px`;
    spot.style.height = `${h}px`;
    return;
  }

  const pad = 6;
  const minLeft = Math.max(4, bounds.left - oRect.left + 4);
  const minTop = Math.max(4, bounds.top - oRect.top + 4);
  const maxRight = Math.min(oRect.width - 4, bounds.right - oRect.left - 4);
  const maxBottom = Math.min(oRect.height - 4, bounds.bottom - oRect.top - 4);

  const rawLeft = rect.left - oRect.left - pad;
  const rawTop = rect.top - oRect.top - pad;
  const rawRight = rect.right - oRect.left + pad;
  const rawBottom = rect.bottom - oRect.top + pad;

  const left = Math.max(minLeft, Math.min(maxRight - 36, rawLeft));
  const top = Math.max(minTop, Math.min(maxBottom - 36, rawTop));
  const right = Math.min(maxRight, Math.max(left + 36, rawRight));
  const bottom = Math.min(maxBottom, Math.max(top + 36, rawBottom));

  spot.style.left = `${left}px`;
  spot.style.top = `${top}px`;
  spot.style.width = `${right - left}px`;
  spot.style.height = `${bottom - top}px`;
}

function typeYugiTutorialText(html) {
  const textEl = document.getElementById('yugi-tut-text');
  if (!textEl) return;
  if (_yugiTut.typeTimer) {
    clearInterval(_yugiTut.typeTimer);
    _yugiTut.typeTimer = null;
  }
  _yugiTut.fullHtml = html;
  _yugiTut.typing = true;
  textEl.innerHTML = '';

  let i = 0;
  _yugiTut.typeTimer = setInterval(() => {
    if (i >= html.length) {
      clearInterval(_yugiTut.typeTimer);
      _yugiTut.typeTimer = null;
      _yugiTut.typing = false;
      textEl.innerHTML = html;
      return;
    }
    if (html[i] === '<') {
      const close = html.indexOf('>', i);
      i = close === -1 ? html.length : close + 1;
    } else {
      i += 2;
    }
    textEl.innerHTML = html.slice(0, i);
  }, 16);
}

function finishYugiTypingInstant() {
  if (!_yugiTut.typing) return false;
  if (_yugiTut.typeTimer) {
    clearInterval(_yugiTut.typeTimer);
    _yugiTut.typeTimer = null;
  }
  _yugiTut.typing = false;
  const textEl = document.getElementById('yugi-tut-text');
  if (textEl) textEl.innerHTML = _yugiTut.fullHtml;
  return true;
}

function renderYugiTutorialStep() {
  const steps = YUGI_TUTORIAL_CHAPTERS[_yugiTut.chapter];
  if (!steps) return;
  const st = steps[_yugiTut.stepIdx];
  if (!st) return;

  const sceneChanged = st.scene ? syncTutorialScene(st.scene) : false;

  const tagEl = document.getElementById('yugi-tut-tag');
  const dotsEl = document.getElementById('yugi-tut-dots');
  const prevBtn = document.getElementById('yugi-tut-prev');
  const nextBtn = document.getElementById('yugi-tut-next');
  const anchor = document.getElementById('yugi-tut-anchor');
  const yugiImg = document.getElementById('yugi-tut-img');

  if (tagEl) tagEl.textContent = st.tag || 'GUIA';
  if (anchor) anchor.classList.toggle('top-pos', st.pos === 'top');

  if (_yugiTut.spotTimer) {
    clearTimeout(_yugiTut.spotTimer);
    _yugiTut.spotTimer = null;
  }
  if (sceneChanged) {
    positionYugiSpotlight(null);
    _yugiTut.spotTimer = setTimeout(() => {
      if (_yugiTut.open) positionYugiSpotlight(st.selector);
    }, 360);
  } else {
    positionYugiSpotlight(st.selector);
  }

  if (yugiImg) {
    yugiImg.classList.remove('bounce');
    void yugiImg.offsetWidth;
    yugiImg.classList.add('bounce');
    setTimeout(() => yugiImg.classList.remove('bounce'), 260);
  }

  typeYugiTutorialText(st.text);

  if (dotsEl) {
    if (steps.length > 8) {
      dotsEl.innerHTML = `<span class="tabular" style="font-size:10px; font-weight:800; color:#94a3b8;">${_yugiTut.stepIdx + 1} / ${steps.length}</span>`;
    } else {
      dotsEl.innerHTML = steps.map((_, idx) =>
        `<span class="yugi-tut-dot${idx === _yugiTut.stepIdx ? ' active' : ''}"></span>`
      ).join('');
    }
  }
  if (prevBtn) prevBtn.disabled = _yugiTut.stepIdx === 0;
  if (nextBtn) {
    if (st.nextLabel) {
      nextBtn.textContent = st.nextLabel;
    } else {
      nextBtn.textContent = _yugiTut.stepIdx === steps.length - 1 ? 'ENTENDI! ✓' : 'PRÓXIMO ›';
    }
  }
}

function initYugiTutorialUI() {
  const prevBtn = document.getElementById('yugi-tut-prev');
  const nextBtn = document.getElementById('yugi-tut-next');
  const skipBtn = document.getElementById('yugi-tut-skip');
  const dialog = document.getElementById('yugi-tut-dialog');

  if (prevBtn) {
    prevBtn.addEventListener('click', () => {
      if (_yugiTut.stepIdx > 0) {
        _yugiTut.stepIdx--;
        renderYugiTutorialStep();
      }
    });
  }

  if (nextBtn) {
    nextBtn.addEventListener('click', () => {
      if (finishYugiTypingInstant()) return;
      const steps = YUGI_TUTORIAL_CHAPTERS[_yugiTut.chapter] || [];
      const curStep = steps[_yugiTut.stepIdx];
      if (_yugiTut.stepIdx < steps.length - 1) {
        _yugiTut.stepIdx++;
        renderYugiTutorialStep();
      } else {
        closeYugiTutorial(Boolean(curStep && curStep.launchTutorialDuel));
      }
    });
  }

  if (skipBtn) {
    skipBtn.addEventListener('click', () => {
      closeYugiTutorial(false);
    });
  }

  if (dialog) {
    dialog.addEventListener('click', (e) => {
      if (e.target.closest('button')) return;
      finishYugiTypingInstant();
    });
  }

  window.addEventListener('resize', () => {
    if (_yugiTut.open) {
      const steps = YUGI_TUTORIAL_CHAPTERS[_yugiTut.chapter];
      if (steps && steps[_yugiTut.stepIdx]) {
        positionYugiSpotlight(steps[_yugiTut.stepIdx].selector);
      }
    }
  });

  const authModal = document.getElementById('modal-auth');
  if (authModal && typeof MutationObserver !== 'undefined') {
    let wasOpen = authModal.classList.contains('open');
    const obs = new MutationObserver(() => {
      const isOpen = authModal.classList.contains('open');
      if (wasOpen && !isOpen) {
        maybeStartYugiTutorial('city', 420);
      }
      wasOpen = isOpen;
    });
    obs.observe(authModal, { attributes: true, attributeFilter: ['class'] });
  }
}
