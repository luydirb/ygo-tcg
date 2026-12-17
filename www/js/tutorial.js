'use strict';

/* ==================== YUGI MUTO INTERACTIVE TUTORIAL ENGINE ==================== */
const YUGI_TUTORIAL_CHAPTERS = {
  map: [
    {
      tag: 'BOAS-VINDAS',
      selector: '#top-hud',
      pos: 'bottom',
      text: 'Ei, ouvi dizer que você é novo aqui e quer se tornar um duelista? Eu sou o <b>Yugi</b> e vou te mostrar o caminho para isso! Ali em cima ficam suas <b>Moedas</b>, seu <b>Nível</b> e sua conta.'
    },
    {
      tag: 'LOJA DE CARTAS',
      selector: '[data-modern-bldg="shop"]',
      pos: 'bottom',
      text: 'Logo ali é a <b>Loja de Cartas</b>! Todo grande baralho começa lá dentro: você abre <b>Boosters</b>, negocia cartas e ainda pode fundir cartas repetidas usando <b>Fragmentos do Milênio</b>!'
    },
    {
      tag: 'CAFÉ DOS DUELISTAS',
      selector: '[data-modern-bldg="club"]',
      pos: 'bottom',
      text: 'Atravessando a praça fica o <b>Café dos Duelistas</b>. É onde o pessoal se reúne pra <b>treinar</b>, duelar e <b>trocar cartas</b> com amigos, arrumar os <b>Decks</b> e encarar o <b>Quiz do Faraó</b>!'
    },
    {
      tag: 'ARENA',
      selector: '[data-modern-bldg="stadium"]',
      pos: 'top',
      text: 'Olha o tamanho dessa <b>Arena</b>! Quando seu deck estiver pronto, é lá que acontecem o <b>Torneio Mundial</b> contra rivais lendários e as batalhas da <b>Ranqueada</b>!'
    },
    {
      tag: 'MUSEU DO MILÊNIO',
      selector: '[data-modern-bldg="museum"]',
      pos: 'bottom',
      text: 'E lá em cima brilha o <b>Museu do Milênio</b>, onde ficam sua <b>Coleção</b>, seus <b>Troféus</b> e o seu <b>Perfil</b>. Pode explorar no seu ritmo — assim que entrar em cada lugar, eu apareço pra te dar uma força!'
    }
  ],
  shop: [
    {
      tag: 'BOOSTERS',
      selector: '#mscene-shop [data-city-action="shrine:temple"]',
      pos: 'bottom',
      text: 'Sente o cheiro de carta nova? Aqui nos <b>Boosters</b> você abre pacotes das coleções torcendo pra tirar aquela carta rara pro seu deck!'
    },
    {
      tag: 'COMPRA & VENDA',
      selector: '#mscene-shop [data-city-action="bazar:shop"]',
      pos: 'bottom',
      text: 'No balcão de <b>Compra &amp; Venda</b> você garante cartas Comuns que faltam no seu baralho ou vende cópias repetidas pra juntar Ouro!'
    },
    {
      tag: 'LABORATÓRIO DE FUSÃO',
      selector: '#mscene-shop [data-city-action="bazar:fusion"]',
      pos: 'top',
      text: 'Juntou muitas cartas parecidas? No <b>Laboratório de Fusão</b> você combina <b>5 cartas</b> + <b>Fragmentos do Milênio</b> pra forjar uma carta de raridade maior!'
    },
    {
      tag: 'COLEÇÃO',
      selector: '#mscene-shop [data-city-action="bazar:collection"]',
      pos: 'top',
      text: 'E ali no <b>Computador</b> você abre toda a sua <b>Coleção</b> rapidinho sem precisar sair da loja!'
    }
  ],
  club: [
    {
      tag: 'DUELOS DO CAFÉ',
      selector: '#mscene-club [data-city-action="cafe:training"]',
      pos: 'top',
      text: 'Esse é o meu lugar favorito pra testar combos! Aqui na <b>Mesa</b> você faz <b>Treinos</b> contra a IA e <b>Duelos Privados</b> por código com seus amigos.'
    },
    {
      tag: 'QUIZ DO FARAÓ',
      selector: '#mscene-club [data-city-action="bazar:quiz"]',
      pos: 'bottom',
      text: 'No <b>Balcão</b> rola o <b>Quiz do Faraó</b> — testar seu conhecimento sobre Yu-Gi-Oh! rende ótimas Moedas e <b>Fragmentos do Milênio</b>!'
    },
    {
      tag: 'TROCA & DECKS',
      selector: '#mscene-club [data-city-action="cafe:trade"]',
      pos: 'top',
      text: 'E aqui no <b>Sofá com Fichário</b> você pode <b>trocar cartas</b> ao vivo com um amigo usando código (e Fragmentos do Milênio), montar seus <b>Decks</b> e ver sua <b>Coleção</b>!'
    }
  ],
  stadium: [
    {
      tag: 'TORNEIO MUNDIAL',
      selector: '#mscene-stadium [data-city-action="arena:campaign"]',
      pos: 'bottom',
      text: 'Dá até um frio na barriga entrar aqui, né? No <b>Torneio Mundial</b> você enfrenta o Joey, o Kaiba, o Pegasus e vários outros em <b>3 dificuldades</b> — sempre com <b>8.000 LP</b>!'
    },
    {
      tag: 'ARENA PVP',
      selector: '#mscene-stadium [data-city-action="arena:ranked"]',
      pos: 'top',
      text: 'Quer provar que é o Rei dos Jogos? Na <b>Arena PvP (Ranqueada)</b> cada vitória rende Ouro e <b>Fragmentos do Milênio</b>, e sequências de vitórias te fazem subir de liga!'
    },
    {
      tag: 'MEUS DECKS',
      selector: '#mscene-stadium [data-city-action="arena:deck"]',
      pos: 'top',
      text: 'Precisou ajustar uma carta antes de subir no palco? Aqui no cantinho você acessa seus <b>Decks</b> direto da Arena!'
    }
  ],
  museum: [
    {
      tag: 'PERFIL & RELÍQUIAS',
      selector: '#mscene-museum [data-city-action="palace:profile"]',
      pos: 'bottom',
      text: 'Esse lugar guarda a história de cada duelista! No seu <b>Perfil</b> você escolhe suas <b>3 cartas favoritas</b>, exibe <b>3 troféus</b> e consulta todos os <b>Bônus</b> que o seu Nível desbloqueou.'
    },
    {
      tag: 'COLEÇÃO',
      selector: '#mscene-museum [data-city-action="palace:collection"]',
      pos: 'top',
      text: 'Aqui na vitrine fica a sua <b>Coleção</b> completa: filtre por raridade, tipo ou coleção e veja quais cartas ainda faltam pra completar o álbum!'
    },
    {
      tag: 'TROFÉUS',
      selector: '#mscene-museum [data-city-action="trophies:main"]',
      pos: 'top',
      text: 'E aqui brilham os seus <b>Troféus</b>! Cada duelo vencido, booster aberto e tipo de monstro usado faz eles evoluírem de Bronze até Platina — resgate todos pra ganhar muito <b>XP e Ouro</b>!'
    }
  ],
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
      text: 'Você pode fazer <b>1 Invocação Normal por turno</b>. Monstros de <b>★1 a ★4</b> entram direto em campo! Já os mais poderosos (<b>★5 ou mais</b>) pedem <b>1 Tributo</b>: basta sacrificar um monstro seu já em campo.'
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
      text: 'Cada turno tem <b>30 segundos</b>: terminou sua jogada, toque em <b>PASSAR TURNO</b>! Ali na lateral ficam seu <b>DECK</b> e o <b>Cemitério (GY)</b>, e no <b>☰</b> você ajusta o som ou a velocidade 2x. Agora é com você — boa sorte, duelista!'
    }
  ]
};

let _yugiTut = {
  open: false,
  chapter: null,
  stepIdx: 0,
  typeTimer: null,
  fullHtml: '',
  typing: false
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
  if (!chapter) return;
  const seen = ensureTutorialState();
  if (!seen[chapter]) {
    seen[chapter] = true;
    if (typeof saveState === 'function') saveState();
  }
}

function maybeStartYugiTutorial(chapter, delayMs = 380) {
  if (!chapter || !YUGI_TUTORIAL_CHAPTERS[chapter]) return;
  if (_yugiTut.open) return;
  const seen = ensureTutorialState();
  if (seen[chapter]) return;

  // Don't start map tutorial while title splash or auth modal is still visible
  const splash = document.getElementById('title-splash-overlay');
  if (splash && !splash.classList.contains('gone')) return;
  const authModal = document.getElementById('modal-auth');
  if (authModal && authModal.classList.contains('open')) return;

  setTimeout(() => {
    if (_yugiTut.open) return;
    const seenNow = ensureTutorialState();
    if (seenNow[chapter]) return;
    const sp = document.getElementById('title-splash-overlay');
    if (sp && !sp.classList.contains('gone')) return;
    const am = document.getElementById('modal-auth');
    if (am && am.classList.contains('open')) return;
    startYugiTutorial(chapter, false);
  }, delayMs);
}

function startYugiTutorial(chapter, force = true) {
  const steps = YUGI_TUTORIAL_CHAPTERS[chapter];
  if (!steps || !steps.length) return;
  const seen = ensureTutorialState();
  if (!force && seen[chapter]) return;

  const overlay = document.getElementById('yugi-tutorial-overlay');
  if (!overlay) return;

  _yugiTut.open = true;
  _yugiTut.chapter = chapter;
  _yugiTut.stepIdx = 0;

  overlay.classList.add('open');
  renderYugiTutorialStep();
}

function closeYugiTutorial() {
  if (_yugiTut.typeTimer) {
    clearInterval(_yugiTut.typeTimer);
    _yugiTut.typeTimer = null;
  }
  const ch = _yugiTut.chapter;
  _yugiTut.open = false;
  _yugiTut.chapter = null;
  _yugiTut.typing = false;

  const overlay = document.getElementById('yugi-tutorial-overlay');
  if (overlay) overlay.classList.remove('open');

  if (ch) markTutorialChapterSeen(ch);
}

function resetYugiTutorialProgress() {
  if (!state) return;
  state.tutorialSeen = {};
  if (typeof saveState === 'function') saveState();
}

function positionYugiSpotlight(selector) {
  const spot = document.getElementById('yugi-tut-spotlight');
  const overlay = document.getElementById('yugi-tutorial-overlay');
  if (!spot || !overlay) return;

  const oRect = overlay.getBoundingClientRect();
  let el = null;
  if (selector) {
    try { el = document.querySelector(selector); } catch (e) {}
  }

  let rect = null;
  if (el) {
    const r = el.getBoundingClientRect();
    if (r && r.width > 8 && r.height > 8) {
      rect = r;
    }
  }

  if (!rect) {
    // Soft centered frame if element is not measurable
    const w = Math.min(oRect.width * 0.86, 360);
    const h = Math.min(oRect.height * 0.44, 300);
    spot.style.left = `${(oRect.width - w) / 2}px`;
    spot.style.top = `${Math.max(58, (oRect.height - h) / 2 - 40)}px`;
    spot.style.width = `${w}px`;
    spot.style.height = `${h}px`;
    return;
  }

  const pad = 6;
  const appShell = document.getElementById('app-shell');
  const bounds = appShell ? appShell.getBoundingClientRect() : oRect;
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

  const tagEl = document.getElementById('yugi-tut-tag');
  const dotsEl = document.getElementById('yugi-tut-dots');
  const prevBtn = document.getElementById('yugi-tut-prev');
  const nextBtn = document.getElementById('yugi-tut-next');
  const anchor = document.getElementById('yugi-tut-anchor');
  const yugiImg = document.getElementById('yugi-tut-img');

  if (tagEl) tagEl.textContent = st.tag || 'GUIA';
  if (anchor) anchor.classList.toggle('top-pos', st.pos === 'top');

  positionYugiSpotlight(st.selector);

  if (yugiImg) {
    yugiImg.classList.remove('bounce');
    void yugiImg.offsetWidth;
    yugiImg.classList.add('bounce');
    setTimeout(() => yugiImg.classList.remove('bounce'), 260);
  }

  typeYugiTutorialText(st.text);

  if (dotsEl) {
    dotsEl.innerHTML = steps.map((_, idx) =>
      `<span class="yugi-tut-dot${idx === _yugiTut.stepIdx ? ' active' : ''}"></span>`
    ).join('');
  }
  if (prevBtn) prevBtn.disabled = _yugiTut.stepIdx === 0;
  if (nextBtn) {
    nextBtn.textContent = _yugiTut.stepIdx === steps.length - 1 ? 'ENTENDI! ✓' : 'PRÓXIMO ›';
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
      if (_yugiTut.stepIdx < steps.length - 1) {
        _yugiTut.stepIdx++;
        renderYugiTutorialStep();
      } else {
        closeYugiTutorial();
      }
    });
  }

  if (skipBtn) {
    skipBtn.addEventListener('click', () => {
      closeYugiTutorial();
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

  // Trigger map tutorial automatically right after #modal-auth closes (login, signup, or guest)
  const authModal = document.getElementById('modal-auth');
  if (authModal && typeof MutationObserver !== 'undefined') {
    let wasOpen = authModal.classList.contains('open');
    const obs = new MutationObserver(() => {
      const isOpen = authModal.classList.contains('open');
      if (wasOpen && !isOpen) {
        maybeStartYugiTutorial('map', 420);
      }
      wasOpen = isOpen;
    });
    obs.observe(authModal, { attributes: true, attributeFilter: ['class'] });
  }
}
