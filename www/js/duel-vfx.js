'use strict';

/* ==================== DUEL VFX ENGINE v2 (SPRITE SHEETS + WEBGL FIRE + FMR CLASH + SFX) ==================== */
const DuelVFX = (() => {
  let gl = null;
  let prog = null;
  let uRect, uTime, uProgress, uMode, uReverse, uSeed;
  let dummyTex = null;
  const texCache = new Map();
  const imgCache = new Map();
  const activeJobs = [];
  let rafId = null;

  let clashGL = null;
  const spriteCache = {};
  let preloadStarted = false;
  let pendingTrapFxQueue = [];

  let audioCtx = null;
  let sfxEnabled = true;
  let speedMult = 1;

  const wait = (ms) => new Promise(r => setTimeout(r, Math.max(16, Math.round(ms / speedMult))));

  /* ---------- FIELD TERRAINS (TOP-DOWN 600×840) ---------- */
  const FIELD_TERRAIN_MAP = {
    59197169: 'assets/playmat/fields/field-yami.jpg?v=1',
    18161786: 'assets/playmat/fields/field-yami.jpg?v=1',
    22702055: 'assets/playmat/fields/field-umi.jpg?v=1',
    82999629: 'assets/playmat/fields/field-umi.jpg?v=1',
    87430998: 'assets/playmat/fields/field-forest.jpg?v=1',
    50913601: 'assets/playmat/fields/field-mountain.jpg?v=1',
    45778932: 'assets/playmat/fields/field-mountain.jpg?v=1',
    86318356: 'assets/playmat/fields/field-sogen.jpg?v=1',
    56594520: 'assets/playmat/fields/field-sogen.jpg?v=1',
    23424603: 'assets/playmat/fields/field-wasteland.jpg?v=1',
    19384334: 'assets/playmat/fields/field-wasteland.jpg?v=1'
  };

  function getFieldArtUrl(card) {
    if (!card) return '';
    const mapped = FIELD_TERRAIN_MAP[Number(card.id)];
    if (mapped) return mapped;
    return typeof getCardArtUrl === 'function' ? getCardArtUrl(card.id) : `assets/cards/${card.id}.jpg`;
  }

  /* ---------- SPRITE SHEET CATALOG ---------- */
  const SPRITES = {
    raigeki2:      { src: 'assets/vfx/raigeki2.png?v=1',       cols: 8, fw: 288, fh: 384, frames: 18, fps: 18, ax: 0.42,  ay: 0.922 },
    destruirCarta: { src: 'assets/vfx/destruir-carta.png?v=1', cols: 8, fw: 192, fh: 192, frames: 19, fps: 15, ax: 0.367, ay: 0.96  },
    darkhole:      { src: 'assets/vfx/darkhole.png?v=1',       cols: 8, fw: 336, fh: 300, frames: 24, fps: 15, ax: 0.5,   ay: 0.5   },
    swords:        { src: 'assets/vfx/swords.png?v=1',         cols: 8, fw: 312, fh: 336, frames: 14, fps: 16, ax: 0.5,   ay: 0.5   },
    wind:          { src: 'assets/vfx/wind.png?v=1',           cols: 8, fw: 384, fh: 144, frames: 24, fps: 17, ax: 0.5,   ay: 0.5   },
    damage:        { src: 'assets/vfx/damage.png?v=1',         cols: 8, fw: 288, fh: 276, frames: 16, fps: 20, ax: 0.62,  ay: 0.58  },
    explosion:     { src: 'assets/vfx/explosion.png?v=1',      cols: 8, fw: 192, fh: 192, frames: 14, fps: 16, ax: 0.52,  ay: 0.63  },
    heal:          { src: 'assets/vfx/heal.png?v=1',           cols: 8, fw: 192, fh: 192, frames: 24, fps: 14, ax: 0.49,  ay: 0.56  },
    miniexplosion: { src: 'assets/vfx/miniexplosion.png?v=1',  cols: 8, fw: 144, fh: 156, frames: 16, fps: 15, ax: 0.53,  ay: 0.45  },
    directDamage:  { src: 'assets/vfx/direct-damage.png?v=1',  cols: 8, fw: 384, fh: 168, frames: 18, fps: 16, ax: 0.473, ay: 0.857 }
  };

  function loadSprite(key) {
    if (spriteCache[key]) return spriteCache[key];
    const def = SPRITES[key];
    if (!def) return Promise.resolve(null);
    const p = new Promise((resolve) => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = () => resolve(null);
      img.src = def.src;
    });
    spriteCache[key] = p;
    return p;
  }

  function preload() {
    if (!preloadStarted) {
      preloadStarted = true;
      Object.keys(SPRITES).forEach(k => loadSprite(k));
    }
    if (typeof AudioEngine !== 'undefined' && typeof AudioEngine.preloadSfx === 'function') {
      AudioEngine.preloadSfx();
    }
  }

  /* ---------- WEB AUDIO FALLBACK SYNTH + ROUTED SFX ---------- */
  function ensureAudio() {
    if (!audioCtx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) audioCtx = new AC();
    }
    if (audioCtx && audioCtx.state === 'suspended') {
      try { audioCtx.resume(); } catch (e) {}
    }
  }
  function canPlaySynth() {
    if (!sfxEnabled) return false;
    if (typeof AudioEngine !== 'undefined') {
      if (typeof AudioEngine.isSfxMuted === 'function' && AudioEngine.isSfxMuted()) return false;
      if (typeof AudioEngine.getSfxGain === 'function' && AudioEngine.getSfxGain() <= 0) return false;
    }
    return true;
  }
  function getSynthMasterGain() {
    if (typeof AudioEngine !== 'undefined' && typeof AudioEngine.getSfxGain === 'function') {
      return Math.max(0, Math.min(1, AudioEngine.getSfxGain()));
    }
    return 1;
  }
  function playTone(freq, dur, type = 'sawtooth', vol = 0.08, delay = 0, slideTo = null) {
    if (!canPlaySynth()) return;
    ensureAudio();
    if (!audioCtx) return;
    const scaledVol = Math.max(0.0002, vol * getSynthMasterGain());
    const now = audioCtx.currentTime + delay;
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), now + dur);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(scaledVol, now + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start(now);
    osc.stop(now + dur + 0.02);
  }
  function playNoise(dur, vol = 0.12, delay = 0, highpass = 800) {
    if (!canPlaySynth()) return;
    ensureAudio();
    if (!audioCtx) return;
    const scaledVol = Math.max(0.0002, vol * getSynthMasterGain());
    const now = audioCtx.currentTime + delay;
    const len = Math.floor(audioCtx.sampleRate * dur);
    const buf = audioCtx.createBuffer(1, len, audioCtx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    const src = audioCtx.createBufferSource();
    src.buffer = buf;
    const flt = audioCtx.createBiquadFilter();
    flt.type = 'highpass';
    flt.frequency.value = highpass;
    const gain = audioCtx.createGain();
    gain.gain.setValueAtTime(scaledVol, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    src.connect(flt);
    flt.connect(gain);
    gain.connect(audioCtx.destination);
    src.start(now);
  }

  function routeSfx(key, fallbackFn, volScale = 1) {
    if (!sfxEnabled) return;
    if (typeof AudioEngine !== 'undefined' && typeof AudioEngine.playSfx === 'function') {
      AudioEngine.playSfx(key, fallbackFn, volScale);
    } else if (typeof fallbackFn === 'function') {
      fallbackFn();
    }
  }

  const synth = {
    slash()         { playTone(1400, 0.16, 'sawtooth', 0.09, 0, 180); playNoise(0.2, 0.13, 0, 1800); },
    direct()        { playTone(980, 0.18, 'sawtooth', 0.11, 0, 95); playNoise(0.26, 0.15, 0, 1200); },
    destroy()       { playNoise(0.45, 0.13, 0, 420); playTone(140, 0.38, 'sawtooth', 0.08, 0.02, 38); },
    shield()        { playTone(620, 0.16, 'triangle', 0.08, 0, 1180); },
    raigeki()       { playNoise(0.42, 0.13, 0, 1100); playTone(150, 0.32, 'sawtooth', 0.08, 0.02, 42); },
    darkhole()      { playTone(105, 1.0, 'sawtooth', 0.08, 0, 26); playTone(55, 1.05, 'sine', 0.12, 0, 20); },
    swords()        { playTone(780, 0.24, 'triangle', 0.07, 0, 1380); },
    swordsEnd()     { playTone(1320, 0.22, 'sine', 0.06, 0, 660); },
    wind()          { playNoise(0.65, 0.11, 0, 1400); },
    explosion()     { playNoise(0.6, 0.14, 0, 260); playTone(96, 0.45, 'sawtooth', 0.09, 0, 32); },
    miniexplosion() { playNoise(0.3, 0.1, 0, 480); playTone(150, 0.22, 'sawtooth', 0.06, 0, 48); },
    directDamage()  { playNoise(0.32, 0.11, 0, 650); playTone(210, 0.26, 'sawtooth', 0.07, 0, 58); },
    heal()          { playTone(523, 0.2, 'sine', 0.06, 0, 784); playTone(784, 0.28, 'triangle', 0.05, 0.08, 1046); },
    fire()          { playNoise(0.4, 0.08, 0, 420); playTone(180, 0.24, 'triangle', 0.05, 0, 80); },
    summon()        { playTone(660, 0.14, 'triangle', 0.05, 0, 990); },
    set()           { playTone(260, 0.07, 'triangle', 0.05, 0, 110); },
    flip()          { playTone(460, 0.12, 'triangle', 0.07, 0, 920); playNoise(0.08, 0.05, 0.02, 2600); },
    draw()          { playNoise(0.09, 0.06, 0, 3200); playTone(520, 0.07, 'sine', 0.04, 0.02, 760); },
    turn()          { playTone(440, 0.12, 'triangle', 0.05, 0); playTone(660, 0.16, 'triangle', 0.05, 0.07); },
    equip()         { playTone(440, 0.1, 'triangle', 0.06, 0); playTone(659, 0.12, 'triangle', 0.07, 0.08); playTone(880, 0.2, 'sine', 0.08, 0.16); },
    trap()          { playTone(740, 0.12, 'triangle', 0.05, 0, 980); },
    field()         { playTone(440, 0.3, 'sine', 0.05, 0, 660); },
    coin()          { playTone(1680, 0.12, 'sine', 0.08, 0, 2200); playTone(2340, 0.18, 'triangle', 0.06, 0.09, 1980); },
    lpTick()        { playTone(1180, 0.028, 'square', 0.028); },
    victory()       { playTone(523, 0.14, 'triangle', 0.08, 0); playTone(659, 0.14, 'triangle', 0.08, 0.12); playTone(784, 0.16, 'triangle', 0.08, 0.24); playTone(1046, 0.36, 'sine', 0.09, 0.38); },
    defeat()        { playTone(392, 0.22, 'sawtooth', 0.06, 0, 349); playTone(311, 0.24, 'sawtooth', 0.06, 0.2, 261); playTone(220, 0.48, 'sawtooth', 0.07, 0.42, 110); },
    rankStamp()     { playNoise(0.18, 0.14, 0, 520); playTone(185, 0.24, 'sawtooth', 0.1, 0, 46); },
    cardDrop()      { playTone(880, 0.12, 'sine', 0.07, 0); playTone(1174, 0.14, 'sine', 0.07, 0.08); playTone(1568, 0.18, 'triangle', 0.07, 0.16); }
  };

  const sfx = {
    slash()         { routeSfx('attack',        synth.slash,         0.86); },
    direct()        { routeSfx('direct',        synth.direct,        0.88); },
    destroy()       { routeSfx('destroy',       synth.destroy,       0.84); },
    shield()        { routeSfx('shield',        synth.shield,        0.80); },
    raigeki()       { routeSfx('raigeki',       synth.raigeki,       0.82); },
    thunder()       { routeSfx('raigeki',       synth.raigeki,       0.82); },
    darkhole()      { routeSfx('darkhole',      synth.darkhole,      0.86); },
    swords()        { routeSfx('swords',        synth.swords,        0.78); },
    swordsEnd()     { routeSfx('swordsEnd',     synth.swordsEnd,     0.76); },
    wind()          { routeSfx('wind',          synth.wind,          0.82); },
    explosion()     { routeSfx('explosion',     synth.explosion,     0.85); },
    miniexplosion() { routeSfx('miniexplosion', synth.miniexplosion, 0.76); },
    directDamage()  { routeSfx('directDamage',  synth.directDamage,  0.84); },
    heal()          { routeSfx('heal',          synth.heal,          0.78); },
    fire()          { routeSfx('spell',         synth.summon,        0.52); },
    spell()         { routeSfx('spell',         synth.summon,        0.52); },
    summon()        { routeSfx('summon',        synth.summon,        0.52); },
    set()           { routeSfx('set',           synth.set,           0.58); },
    flip()          { routeSfx('flip',          synth.flip,          0.68); },
    draw()          { routeSfx('draw',          synth.draw,          0.72); },
    turn()          { routeSfx('turn',          synth.turn,          0.55); },
    equip()         { routeSfx('equip',         synth.equip,         0.74); },
    trap()          { routeSfx('trap',          synth.trap,          0.52); },
    field()         { routeSfx('field',         synth.field,         0.70); },
    coin()          { routeSfx('coin',          synth.coin,          0.82); },
    lpTick()        { routeSfx('lp',            synth.lpTick,        0.42); },
    victory()       { routeSfx('victory',       synth.victory,       0.92); },
    defeat()        { routeSfx('defeat',        synth.defeat,        0.92); },
    rankStamp()     { routeSfx('rankStamp',     synth.rankStamp,     0.88); },
    cardDrop()      { routeSfx('cardDrop',      synth.cardDrop,      0.86); }
  };

  /* ---------- DOM & CANVAS HELPERS ---------- */
  function getBoard() { return document.getElementById('duel-board-grid'); }
  function getFlyingLayer() { return document.getElementById('duel-flying-layer') || document.getElementById('duel-fx-layer'); }

  function fitCanvas(canvas, container) {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const w = Math.max(1, container.clientWidth || 390);
    const h = Math.max(1, container.clientHeight || 680);
    if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
    }
    const ctx = canvas.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    return { ctx, w, h };
  }

  function relRect(el, container = getBoard()) {
    if (!el || !container) return { x: 0, y: 0, w: 72, h: 102, cx: 36, cy: 51 };
    const b = container.getBoundingClientRect();
    const r = el.getBoundingClientRect();
    return {
      x: r.left - b.left,
      y: r.top - b.top,
      w: r.width || 72,
      h: r.height || 102,
      cx: r.left - b.left + (r.width || 72) / 2,
      cy: r.top - b.top + (r.height || 102) / 2
    };
  }

  function shakeBoard(cls = 'duel-shake-soft') {
    const b = getBoard();
    if (!b) return;
    b.classList.remove('duel-shake-soft', 'duel-shake-hard', 'duel-anim-shake');
    void b.offsetWidth;
    b.classList.add(cls);
    if (typeof AudioEngine !== 'undefined' && typeof AudioEngine.vibrate === 'function') {
      AudioEngine.vibrate(cls === 'duel-shake-hard' ? 28 : 14);
    }
  }

  function flashBoard(cls = 'go-blue') {
    const fl = document.getElementById('duel-flash-layer');
    if (!fl) return;
    fl.className = '';
    void fl.offsetWidth;
    fl.className = cls;
  }

  function setAtmo(cls = '') {
    const el = document.getElementById('duel-atmo-overlay');
    if (el) el.className = cls;
  }

  function spawnFlying(html, startRect) {
    const layer = getFlyingLayer();
    if (!layer || !startRect) return null;
    const el = document.createElement('div');
    el.className = 'duel-flying-card';
    el.style.left = `${startRect.x}px`;
    el.style.top = `${startRect.y}px`;
    el.style.width = `${startRect.w}px`;
    el.style.height = `${startRect.h}px`;
    el.innerHTML = html;
    layer.appendChild(el);
    return el;
  }

  function spawnSeal(cx, cy, color = '#fde047') {
    const layer = getFlyingLayer();
    if (!layer) return;
    const r = document.createElement('div');
    r.className = 'duel-seal-ring';
    r.style.left = `${cx}px`;
    r.style.top = `${cy}px`;
    r.style.setProperty('--rc', color);
    layer.appendChild(r);
    setTimeout(() => r.remove(), 580);
  }

  function spawnStatPop(cx, cy, text, isDmg = false) {
    const layer = getFlyingLayer();
    if (!layer) return;
    const pop = document.createElement('div');
    pop.className = `duel-stat-pop tabular${isDmg ? ' is-dmg' : ''}`;
    pop.style.left = `${cx}px`;
    pop.style.top = `${cy}px`;
    pop.textContent = text;
    layer.appendChild(pop);
    setTimeout(() => pop.remove(), 1180);
  }

  function cardHtml(card, opts = {}) {
    if (!card) return '';
    if (typeof buildAnimeCardHtml === 'function') {
      return buildAnimeCardHtml(card, { mode: opts.mode || 'battle', atkOverride: opts.atkOverride, defOverride: opts.defOverride, isDef: Boolean(opts.isDef) });
    }
    return `<img src="${typeof getCardArtUrl === 'function' ? getCardArtUrl(card.id) : `assets/cards/${card.id}.jpg`}" style="width:100%;height:100%;object-fit:cover;border-radius:3px;" />`;
  }

  function cardBackHtml() {
    return `<img src="assets/card-back.jpg?v=3" alt="" style="width:100%;height:100%;object-fit:cover;display:block;border-radius:4px;border:1px solid #d4a338;" draggable="false" />`;
  }

  function getCardFrameKey(card) {
    if (!card) return 'normal';
    const t = String(card.type || '');
    if (t.includes('Trap')) return 'trap';
    if (t.includes('Spell')) return 'spell';
    if (t.includes('Fusion')) return 'fusion';
    if (t.includes('Ritual')) return 'ritual';
    if (t.includes('Effect') || t.includes('Flip') || t.includes('Toon')) return 'effect';
    return 'normal';
  }

  function getHandCardRect(side, handIdx) {
    const board = getBoard();
    if (!board) return null;
    if (side === 'plr') {
      const handBar = document.getElementById('duel-hand-bar');
      const el = (handIdx !== null && handIdx !== undefined && handBar)
        ? handBar.querySelector(`.hand-card-item[data-hand-idx="${handIdx}"]`)
        : null;
      if (el) return relRect(el, board);
      if (handBar) {
        const r = relRect(handBar, board);
        return { x: r.cx - 36, y: r.cy - 51, w: 72, h: 102, cx: r.cx, cy: r.cy };
      }
    } else {
      const strip = document.getElementById('duel-opp-hand-strip');
      if (strip) {
        const r = relRect(strip, board);
        return { x: r.cx - 32, y: Math.max(4, r.cy - 44), w: 64, h: 90, cx: r.cx, cy: Math.max(49, r.cy) };
      }
    }
    const br = board.getBoundingClientRect();
    const cy = side === 'plr' ? br.height - 90 : 30;
    return { x: br.width / 2 - 36, y: cy - 51, w: 72, h: 102, cx: br.width / 2, cy };
  }

  function getSlotEl(rowId, idx) {
    const row = document.getElementById(rowId);
    if (!row) return null;
    return row.children[idx] || null;
  }

  function playSpriteScene(canvas, container, items) {
    if (!canvas || !container || !items || !items.length) return Promise.resolve();
    return new Promise(async (resolve) => {
      const keys = [...new Set(items.map(it => it.key))];
      const imgs = {};
      const loaded = await Promise.all(keys.map(k => loadSprite(k).then(img => [k, img])));
      loaded.forEach(([k, img]) => { if (img) imgs[k] = img; });

      const { ctx, w, h } = fitCanvas(canvas, container);
      const prepared = items
        .filter(it => SPRITES[it.key] && imgs[it.key])
        .map(it => {
          const def = SPRITES[it.key];
          const loops = it.loops || 1;
          const fps = it.fps || def.fps;
          const startFrame = Number.isInteger(it.startFrame) ? it.startFrame : 0;
          const endFrame = Number.isInteger(it.endFrame) ? it.endFrame : def.frames - 1;
          const frameCount = Math.max(1, endFrame - startFrame + 1);
          const singleDurMs = (frameCount / fps) * 1000;
          const durMs = Math.max(60, Math.round((singleDurMs * loops) / speedMult));
          const delayMs = Math.max(0, Math.round((it.delayMs || 0) / speedMult));
          return { ...it, def, startFrame, endFrame, frameCount, loops, durMs, delayMs, endMs: delayMs + durMs, started: false };
        });

      if (!prepared.length) { resolve(); return; }
      const totalMs = Math.max(...prepared.map(p => p.endMs), 100);
      const start = performance.now();

      function tick(now) {
        const elapsed = now - start;
        ctx.clearRect(0, 0, w, h);
        ctx.imageSmoothingEnabled = false;

        for (const it of prepared) {
          if (elapsed < it.delayMs || elapsed > it.endMs) continue;
          if (!it.started) {
            it.started = true;
            if (typeof it.onStart === 'function') it.onStart();
          }
          const p = Math.min(1, Math.max(0, (elapsed - it.delayMs) / it.durMs));
          let localIdx = Math.floor(p * it.loops * it.frameCount) % it.frameCount;
          if (it.loopMode === 'clamp' || (it.loops === 1 && p >= 0.999)) {
            localIdx = Math.min(it.frameCount - 1, Math.floor(p * it.frameCount));
          }
          const frameIdx = it.startFrame + localIdx;
          const col = frameIdx % it.def.cols;
          const row = Math.floor(frameIdx / it.def.cols);

          const pos = typeof it.posFn === 'function' ? it.posFn(p, w, h) : { x: it.x, y: it.y };
          const sc = typeof it.scaleFn === 'function' ? it.scaleFn(p) : 1;
          const al = typeof it.alphaFn === 'function' ? it.alphaFn(p) : 1;
          if (sc <= 0.01 || al <= 0.01) continue;

          const dw = it.drawW * sc;
          const dh = it.drawH * sc;
          const ax = typeof it.anchorX === 'number' ? it.anchorX : it.def.ax;
          const ay = typeof it.anchorY === 'number' ? it.anchorY : it.def.ay;

          ctx.save();
          ctx.globalAlpha = al;
          ctx.translate(pos.x, pos.y);
          if (it.flipX) ctx.scale(-1, 1);
          if (it.glowColor) {
            ctx.shadowColor = it.glowColor;
            ctx.shadowBlur = it.glowBlur || 16;
          }
          ctx.drawImage(
            imgs[it.key],
            col * it.def.fw, row * it.def.fh, it.def.fw, it.def.fh,
            -dw * ax, -dh * ay, dw, dh
          );
          ctx.restore();
        }

        if (elapsed < totalMs) {
          requestAnimationFrame(tick);
        } else {
          ctx.clearRect(0, 0, w, h);
          resolve();
        }
      }
      requestAnimationFrame(tick);
    });
  }

  /* ---------- IMAGE CACHE & 4KIDS WEBGL FIRE DISSOLVE ---------- */
  function loadImage(src) {
    if (!src) return Promise.resolve(null);
    if (imgCache.has(src)) return imgCache.get(src);
    const p = new Promise(resolve => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = () => resolve(null);
      img.src = src;
    });
    imgCache.set(src, p);
    return p;
  }

  async function build4KidsCardCanvas(card, atkVal = null, defVal = null) {
    const cw = 256;
    const ch = Math.round(256 * (609 / 420));
    const off = document.createElement('canvas');
    off.width = cw;
    off.height = ch;
    const ctx = off.getContext('2d');
    const isMon = card && String(card.type || '').includes('Monster');
    const frameKey = getCardFrameKey(card);
    const artSrc = typeof getCardArtUrl === 'function' ? getCardArtUrl(card.id) : `assets/cards/${card.id}.jpg`;

    const [artImg, frameImg] = await Promise.all([
      loadImage(artSrc),
      loadImage(`assets/frames/frame-${frameKey}.png?v=1`)
    ]);

    const ax = cw * 0.021, ay = ch * 0.014, aw = cw * 0.958, ah = ch * 0.712;
    ctx.fillStyle = '#0a0b0e';
    ctx.fillRect(ax, ay, aw, ah);
    if (artImg) ctx.drawImage(artImg, ax, ay, aw, ah);
    if (frameImg) ctx.drawImage(frameImg, 0, 0, cw, ch);

    if (isMon) {
      const a = atkVal !== null ? atkVal : (Number(card.atk) || 0);
      const d = defVal !== null ? defVal : (Number(card.def) || 0);
      const bx = cw * 0.0816, by = ch * 0.847, bw = cw * (1 - 0.0816 - 0.0838), bh = ch * 0.1072;
      const gap = bw * 0.062;
      const boxW = (bw - gap) / 2;
      ctx.fillStyle = '#181006';
      ctx.font = '900 26px "Exo 2", system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(String(a), bx + boxW / 2, by + bh / 2 + 1);
      ctx.fillText(String(d), bx + boxW + gap + boxW / 2, by + bh / 2 + 1);
    }
    return off;
  }

  function ensureClashGL(canvas) {
    if (!canvas) return null;
    if (clashGL && clashGL.canvas === canvas) return clashGL;
    const context = canvas.getContext('webgl', { alpha: true, premultipliedAlpha: false, antialias: true });
    if (!context) return null;
    const VS = `
      attribute vec2 aPos;
      attribute vec2 aUv;
      uniform vec4 uRect;
      varying vec2 vUv;
      void main() {
        vUv = aUv;
        gl_Position = vec4(uRect.x + aPos.x * uRect.z, uRect.y + aPos.y * uRect.w, 0.0, 1.0);
      }
    `;
    const FS = `
      precision highp float;
      varying vec2 vUv;
      uniform sampler2D uTex;
      uniform float uTime;
      uniform float uProgress;
      uniform float uSeed;
      float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123); }
      float noise(vec2 p) {
        vec2 i = floor(p), f = fract(p), u = f * f * (3.0 - 2.0 * f);
        return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x),
                   mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x), u.y);
      }
      float fbm(vec2 p) {
        float v = 0.0, a = 0.5;
        mat2 rot = mat2(0.8, 0.6, -0.6, 0.8);
        for (int i = 0; i < 5; i++) { v += a * noise(p); p = rot * p * 2.05; a *= 0.5; }
        return v;
      }
      void main() {
        float p = clamp(uProgress, 0.0, 1.0);
        vec2 uv = (vUv - vec2(0.10, 0.08)) / vec2(0.80, 0.84);
        float n = fbm(uv * 5.4 + vec2(uSeed, -uTime * 0.65));
        float nDetail = fbm(uv * 16.0 + vec2(uTime * 0.25 + uSeed, -uTime * 1.4));
        float burnField = n * 0.52 + (1.0 - uv.y) * 0.36;
        float thresh = p * 1.38 - 0.14;
        float diff = burnField - thresh;
        float nearFire = exp(-pow(diff * 10.5, 2.0)) * step(0.01, p);
        vec2 heatUv = uv + vec2((nDetail - 0.5) * 0.025 * nearFire, -0.018 * nearFire);
        bool inH = heatUv.x >= 0.0 && heatUv.x <= 1.0 && heatUv.y >= 0.0 && heatUv.y <= 1.0;
        vec3 col = vec3(0.0);
        float alpha = 0.0;
        if (inH) {
          col = texture2D(uTex, clamp(heatUv, 0.0, 1.0)).rgb;
          alpha = 1.0;
        }
        if (p > 0.001 && inH) {
          float charBand = 1.0 - smoothstep(0.02, 0.15, diff);
          col = mix(col, col * vec3(0.14, 0.07, 0.05), charBand * 0.94);
          float outerGlow = 1.0 - smoothstep(0.0, 0.085, abs(diff - 0.025));
          float hotCore = 1.0 - smoothstep(0.0, 0.028, abs(diff - 0.008));
          float emberNoise = 0.65 + 0.55 * nDetail;
          col += vec3(0.96, 0.22, 0.02) * outerGlow * 2.1 * emberNoise
               + vec3(1.0, 0.65, 0.12) * pow(outerGlow, 2.0) * 1.85
               + vec3(1.0, 0.96, 0.82) * hotCore * 1.9;
          alpha *= smoothstep(-0.018, 0.018, diff);
        }
        gl_FragColor = vec4(col, clamp(alpha, 0.0, 1.0));
      }
    `;
    const compile = (type, src) => {
      const sh = context.createShader(type);
      context.shaderSource(sh, src);
      context.compileShader(sh);
      return sh;
    };
    const pr = context.createProgram();
    context.attachShader(pr, compile(context.VERTEX_SHADER, VS));
    context.attachShader(pr, compile(context.FRAGMENT_SHADER, FS));
    context.linkProgram(pr);
    context.useProgram(pr);

    const quad = new Float32Array([0,0, 0,1, 1,0, 1,1, 0,1, 0,0, 0,1, 0,0, 1,0, 1,1, 1,1, 1,0]);
    const vbo = context.createBuffer();
    context.bindBuffer(context.ARRAY_BUFFER, vbo);
    context.bufferData(context.ARRAY_BUFFER, quad, context.STATIC_DRAW);
    const aPos = context.getAttribLocation(pr, 'aPos');
    const aUv  = context.getAttribLocation(pr, 'aUv');
    context.enableVertexAttribArray(aPos); context.vertexAttribPointer(aPos, 2, context.FLOAT, false, 16, 0);
    context.enableVertexAttribArray(aUv);  context.vertexAttribPointer(aUv,  2, context.FLOAT, false, 16, 8);

    clashGL = {
      canvas,
      gl: context,
      prog: pr,
      uRect: context.getUniformLocation(pr, 'uRect'),
      uTime: context.getUniformLocation(pr, 'uTime'),
      uProgress: context.getUniformLocation(pr, 'uProgress'),
      uSeed: context.getUniformLocation(pr, 'uSeed')
    };
    return clashGL;
  }

  async function playCardFireBurnGL(glCanvas, container, targetEl, card, atkVal, defVal, durMs = 1020) {
    if (!targetEl) return;
    const ctx = ensureClashGL(glCanvas);
    if (!ctx) {
      await targetEl.animate([
        { opacity: 1, filter: 'brightness(1.6) saturate(1.8)' },
        { opacity: 0, filter: 'brightness(0.1)' }
      ], { duration: Math.max(180, Math.round(durMs / speedMult)), easing: 'ease-in', fill: 'forwards' }).finished;
      targetEl.style.visibility = 'hidden';
      return;
    }

    const cardCanvas = await build4KidsCardCanvas(card, atkVal, defVal);
    const { gl: cGl, uRect: ur, uTime: ut, uProgress: up, uSeed: us } = ctx;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const cw = Math.round((container.clientWidth || 390) * dpr);
    const ch = Math.round((container.clientHeight || 680) * dpr);
    if (glCanvas.width !== cw || glCanvas.height !== ch) { glCanvas.width = cw; glCanvas.height = ch; }

    const tex = cGl.createTexture();
    cGl.bindTexture(cGl.TEXTURE_2D, tex);
    cGl.texParameteri(cGl.TEXTURE_2D, cGl.TEXTURE_WRAP_S, cGl.CLAMP_TO_EDGE);
    cGl.texParameteri(cGl.TEXTURE_2D, cGl.TEXTURE_WRAP_T, cGl.CLAMP_TO_EDGE);
    cGl.texParameteri(cGl.TEXTURE_2D, cGl.TEXTURE_MIN_FILTER, cGl.LINEAR);
    cGl.texParameteri(cGl.TEXTURE_2D, cGl.TEXTURE_MAG_FILTER, cGl.LINEAR);
    cGl.texImage2D(cGl.TEXTURE_2D, 0, cGl.RGBA, cGl.RGBA, cGl.UNSIGNED_BYTE, cardCanvas);

    const r = relRect(targetEl, container);
    const padX = r.w * 0.125, padY = r.h * 0.095;
    const viewW = Math.max(1, container.clientWidth), viewH = Math.max(1, container.clientHeight);
    const ndcX = ((r.x - padX) / viewW) * 2 - 1;
    const ndcY = 1 - ((r.y - padY + r.h + padY * 2) / viewH) * 2;
    const ndcW = ((r.w + padX * 2) / viewW) * 2;
    const ndcH = ((r.h + padY * 2) / viewH) * 2;

    targetEl.style.visibility = 'hidden';
    const dur = Math.max(220, Math.round(durMs / speedMult));
    const seed = Math.random() * 100;
    const start = performance.now();

    await new Promise(resolve => {
      function tick(now) {
        const p = Math.min(1, (now - start) / dur);
        cGl.viewport(0, 0, glCanvas.width, glCanvas.height);
        cGl.clearColor(0, 0, 0, 0);
        cGl.clear(cGl.COLOR_BUFFER_BIT);
        cGl.enable(cGl.BLEND);
        cGl.blendFunc(cGl.SRC_ALPHA, cGl.ONE_MINUS_SRC_ALPHA);
        cGl.useProgram(ctx.prog);
        cGl.bindTexture(cGl.TEXTURE_2D, tex);
        cGl.uniform4f(ur, ndcX, ndcY, ndcW, ndcH);
        cGl.uniform1f(ut, now * 0.001);
        cGl.uniform1f(up, p);
        cGl.uniform1f(us, seed);
        cGl.drawArrays(cGl.TRIANGLES, 0, 6);
        if (p < 1) requestAnimationFrame(tick);
        else {
          cGl.clear(cGl.COLOR_BUFFER_BIT);
          cGl.deleteTexture(tex);
          resolve();
        }
      }
      requestAnimationFrame(tick);
    });
  }

  /* ---------- LEGACY SINGLE-CONTEXT WEBGL SHADER (KEEP COMPAT FOR spawn / destroyRowSlots) ---------- */
  function initGL() {
    if (gl) return true;
    const canvas = document.getElementById('duel-webgl-vfx');
    if (!canvas) return false;
    gl = canvas.getContext('webgl', { alpha: true, premultipliedAlpha: false, antialias: true });
    if (!gl) return false;
    const VS = `
      attribute vec2 aPos;
      attribute vec2 aUv;
      uniform vec4 uRect;
      varying vec2 vUv;
      void main() { vUv = aUv; gl_Position = vec4(uRect.x + aPos.x * uRect.z, uRect.y + aPos.y * uRect.w, 0.0, 1.0); }
    `;
    const FS = `
      precision highp float;
      varying vec2 vUv;
      uniform sampler2D uTex;
      uniform float uTime;
      uniform float uProgress;
      uniform int uMode;
      uniform float uReverse;
      uniform float uSeed;
      float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123); }
      float noise(vec2 p) {
        vec2 i = floor(p), f = fract(p), u = f * f * (3.0 - 2.0 * f);
        return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x),
                   mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x), u.y);
      }
      float fbm(vec2 p) {
        float v = 0.0, a = 0.5;
        mat2 rot = mat2(0.8, 0.6, -0.6, 0.8);
        for (int i = 0; i < 5; i++) { v += a * noise(p); p = rot * p * 2.05; a *= 0.5; }
        return v;
      }
      void main() {
        float p = clamp(uProgress, 0.0, 1.0);
        vec2 uv = (vUv - vec2(0.10, 0.08)) / vec2(0.80, 0.84);
        vec2 su = uReverse > 0.5 ? vec2(1.0 - uv.x, uv.y) : uv;
        float diag = abs((su.x + su.y) - 1.0);
        if (uMode == 2) {
          float slashWave = smoothstep(0.0, 0.14, p) * (1.0 - smoothstep(0.45, 1.0, p));
          float along = (su.x - su.y + 1.0) * 0.5;
          float sweep = smoothstep(p * 1.45, p * 1.45 - 0.36, along);
          float core = (1.0 - smoothstep(0.0, 0.03 * (1.0 - p * 0.4), diag)) * slashWave * sweep;
          gl_FragColor = vec4(vec3(0.95, 0.15, 0.12) * core * 2.0 + vec3(1.0) * pow(core, 3.0), clamp(core, 0.0, 1.0));
          return;
        }
        float n = fbm(uv * 5.2 + vec2(uSeed, -uTime * 0.55));
        float burnField = n * 0.54 + (1.0 - uv.y) * 0.30;
        float diff = burnField - (p * 1.38 - 0.12);
        vec3 col = texture2D(uTex, clamp(uv, 0.0, 1.0)).rgb;
        float glow = 1.0 - smoothstep(0.0, 0.072, abs(diff - 0.025));
        col += vec3(0.96, 0.25, 0.04) * glow * 2.0;
        float alpha = smoothstep(-0.015, 0.015, diff) * step(0.0, uv.x) * step(uv.x, 1.0) * step(0.0, uv.y) * step(uv.y, 1.0);
        gl_FragColor = vec4(col, clamp(alpha, 0.0, 1.0));
      }
    `;
    const compile = (t, s) => { const sh = gl.createShader(t); gl.shaderSource(sh, s); gl.compileShader(sh); return sh; };
    prog = gl.createProgram();
    gl.attachShader(prog, compile(gl.VERTEX_SHADER, VS));
    gl.attachShader(prog, compile(gl.FRAGMENT_SHADER, FS));
    gl.linkProgram(prog);
    gl.useProgram(prog);
    const quad = new Float32Array([0,0, 0,1, 1,0, 1,1, 0,1, 0,0, 0,1, 0,0, 1,0, 1,1, 1,1, 1,0]);
    const vbo = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, vbo);
    gl.bufferData(gl.ARRAY_BUFFER, quad, gl.STATIC_DRAW);
    const aPos = gl.getAttribLocation(prog, 'aPos');
    const aUv  = gl.getAttribLocation(prog, 'aUv');
    gl.enableVertexAttribArray(aPos); gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 16, 0);
    gl.enableVertexAttribArray(aUv);  gl.vertexAttribPointer(aUv,  2, gl.FLOAT, false, 16, 8);
    uRect = gl.getUniformLocation(prog, 'uRect');
    uTime = gl.getUniformLocation(prog, 'uTime');
    uProgress = gl.getUniformLocation(prog, 'uProgress');
    uMode = gl.getUniformLocation(prog, 'uMode');
    uReverse = gl.getUniformLocation(prog, 'uReverse');
    uSeed = gl.getUniformLocation(prog, 'uSeed');
    dummyTex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, dummyTex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([0,0,0,0]));
    return true;
  }

  function renderLoop(now) {
    const board = getBoard();
    const canvas = document.getElementById('duel-webgl-vfx');
    if (!gl || !board || !canvas) { rafId = null; return; }
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const w = Math.round(board.clientWidth * dpr);
    const h = Math.round(board.clientHeight * dpr);
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
    const bRect = board.getBoundingClientRect();
    for (let i = activeJobs.length - 1; i >= 0; i--) {
      const job = activeJobs[i];
      const p = (now - job.startT) / job.dur;
      if (p >= 1) { activeJobs.splice(i, 1); job.resolve(); continue; }
      const r = job.rect;
      const padX = r.width * 0.125, padY = r.height * 0.095;
      gl.bindTexture(gl.TEXTURE_2D, job.tex);
      gl.uniform4f(uRect, ((r.left - bRect.left - padX) / Math.max(1, bRect.width)) * 2 - 1, 1 - ((r.top - bRect.top + r.height + padY) / Math.max(1, bRect.height)) * 2, ((r.width + padX * 2) / Math.max(1, bRect.width)) * 2, ((r.height + padY * 2) / Math.max(1, bRect.height)) * 2);
      gl.uniform1f(uTime, now * 0.001);
      gl.uniform1f(uProgress, Math.max(0, Math.min(1, p)));
      gl.uniform1i(uMode, job.mode);
      gl.uniform1f(uReverse, job.reverse ? 1.0 : 0.0);
      gl.uniform1f(uSeed, job.seed);
      gl.drawArrays(gl.TRIANGLES, 0, 6);
    }
    if (activeJobs.length > 0) rafId = requestAnimationFrame(renderLoop);
    else { gl.clear(gl.COLOR_BUFFER_BIT); rafId = null; }
  }

  async function spawn({ targetEl, cardSpec = null, mode = 1, dur = 980, reverse = false, hideOriginal = false }) {
    if (!targetEl || !initGL()) return;
    let tex = dummyTex;
    if (cardSpec && cardSpec.card) {
      const key = `${cardSpec.card.id}_${cardSpec.atkVal}_${cardSpec.defVal}`;
      if (texCache.has(key)) tex = texCache.get(key);
      else {
        const cv = await build4KidsCardCanvas(cardSpec.card, cardSpec.atkVal, cardSpec.defVal);
        tex = gl.createTexture();
        gl.bindTexture(gl.TEXTURE_2D, tex);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, cv);
        texCache.set(key, tex);
      }
    }
    const rect = targetEl.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    if (hideOriginal) targetEl.style.visibility = 'hidden';
    return new Promise(resolve => {
      activeJobs.push({ rect, tex, mode, dur: Math.max(120, Math.round(dur / speedMult)), reverse, seed: Math.random() * 40, startT: performance.now(), resolve });
      if (!rafId) rafId = requestAnimationFrame(renderLoop);
    });
  }

  /* ---------- FORBIDDEN MEMORIES CLASH (FIXED CARDS, NO COLLISION, BLACK DIRECT) ---------- */
  async function pulseAttackerInPlace(el, color = '#fde047') {
    if (!el) return;
    await el.animate([
      { transform: 'scale(1)', filter: 'brightness(1)' },
      { transform: 'scale(1.05)', filter: `brightness(1.38) drop-shadow(0 0 22px ${color})` },
      { transform: 'scale(1)', filter: 'brightness(1)' }
    ], { duration: Math.max(100, Math.round(250 / speedMult)), easing: 'ease-out' }).finished;
  }

  function clearClashCanvases() {
    const cCanvas = document.getElementById('clash-sprite-canvas');
    if (cCanvas) cCanvas.getContext('2d').clearRect(0, 0, cCanvas.width, cCanvas.height);
    if (clashGL) {
      clashGL.gl.clearColor(0, 0, 0, 0);
      clashGL.gl.clear(clashGL.gl.COLOR_BUFFER_BIT);
    }
  }

  function resetVisuals() {
    pendingTrapFxQueue = [];
    activeJobs.length = 0;
    if (rafId) {
      cancelAnimationFrame(rafId);
      rafId = null;
    }
    const fly = document.getElementById('duel-flying-layer');
    if (fly) fly.innerHTML = '';
    const atmo = document.getElementById('duel-atmo-overlay');
    if (atmo) atmo.className = '';
    const flash = document.getElementById('duel-flash-layer');
    if (flash) flash.className = '';
    const ov = document.getElementById('fm-clash-overlay');
    if (ov) ov.classList.remove('open', 'is-direct');
    clearClashCanvases();
    ['duel-sprite-vfx', 'duel-bg-vfx-canvas'].forEach(id => {
      const cv = document.getElementById(id);
      if (cv) {
        const ctx = cv.getContext && cv.getContext('2d');
        if (ctx) ctx.clearRect(0, 0, cv.width, cv.height);
      }
    });
    if (gl) {
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
    }
    ['row-opp-mon', 'row-plr-mon'].forEach(rowId => {
      const row = document.getElementById(rowId);
      if (row) {
        row.querySelectorAll('.swords-hold-canvas').forEach(el => el.remove());
      }
    });
  }

  async function playClash({ attacker, atkVal, defender = null, defVal = 0, defPos = 'ATK', attackerSide = 'plr' }) {
    const ov = document.getElementById('fm-clash-overlay');
    const banner = document.getElementById('clash-sub');
    const stage = document.getElementById('clash-stage');
    const dmgEl = document.getElementById('clash-dmg');
    const cCanvas = document.getElementById('clash-sprite-canvas');
    const glCanvas = document.getElementById('clash-gl-canvas');
    if (!ov || !stage) return;

    clearClashCanvases();
    ov.classList.remove('is-direct');
    dmgEl.style.color = '#fef08a';
    dmgEl.textContent = '';

    const atkTag = `${attackerSide === 'plr' ? 'VOCÊ' : 'RIVAL'} • ${atkVal} ATK`;
    const atkDefVal = Number(attacker.def) || 0;

    if (!defender) {
      ov.classList.add('is-direct');
      banner.textContent = 'ATAQUE DIRETO';
      stage.innerHTML = `
        <div class="clash-unit">
          <div id="cl-a" class="clash-card-box">${cardHtml(attacker, { atkOverride: atkVal, defOverride: atkDefVal })}</div>
          <div class="clash-tag" style="color:#fde047;">${atkTag}</div>
        </div>
        <div class="clash-vs" style="visibility:hidden;">VS</div>
        <div class="clash-unit">
          <div id="cl-empty" class="clash-empty-target">
            <div id="direct-dmg-pop" class="clash-direct-dmg tabular">-${atkVal} LP</div>
          </div>
          <div class="clash-tag" style="visibility:hidden;">&nbsp;</div>
        </div>`;
      ov.classList.add('open');
      const aEl = document.getElementById('cl-a');
      const emptyEl = document.getElementById('cl-empty');
      const dmgPop = document.getElementById('direct-dmg-pop');
      await wait(200);
      await pulseAttackerInPlace(aEl, '#fde047');

      const eRect = relRect(emptyEl, ov);
      await playSpriteScene(cCanvas, ov, [{
        key: 'damage',
        x: eRect.cx,
        y: eRect.cy,
        drawW: 215,
        drawH: 206,
        fps: 22,
        loops: 1,
        loopMode: 'clamp',
        glowColor: '#ef4444',
        glowBlur: 22,
        onStart: () => {
          sfx.direct();
          shakeBoard('duel-shake-hard');
          dmgPop.animate([
            { opacity: 0, transform: 'scale(0.5) translateY(10px)' },
            { opacity: 1, transform: 'scale(1.18) translateY(-6px)' },
            { opacity: 1, transform: 'scale(1) translateY(0)' }
          ], { duration: Math.max(160, Math.round(360 / speedMult)), easing: 'cubic-bezier(0.2, 1.3, 0.35, 1)', fill: 'forwards' });
        }
      }]);
      await wait(620);
      ov.classList.remove('open', 'is-direct');
      return;
    }

    const isDef = defPos === 'DEF';
    const defAtkVal = isDef ? (Number(defender.atk) || 0) : defVal;
    const defDefVal = isDef ? defVal : (Number(defender.def) || 0);
    const defTag = `${attackerSide === 'plr' ? 'RIVAL' : 'VOCÊ'} • ${defVal} ${isDef ? 'DEF' : 'ATK'}`;

    banner.textContent = isDef ? 'COMBATE • DEFESA' : 'COMBATE • ATAQUE';
    stage.innerHTML = `
      <div class="clash-unit">
        <div id="cl-a" class="clash-card-box">${cardHtml(attacker, { atkOverride: atkVal, defOverride: atkDefVal })}</div>
        <div class="clash-tag" style="color:${attackerSide === 'plr' ? '#86efac' : '#fca5a5'};">${atkTag}</div>
      </div>
      <div class="clash-vs">VS</div>
      <div class="clash-unit">
        <div id="cl-d" class="clash-card-box${isDef ? ' is-def-shield' : ''}">${cardHtml(defender, { atkOverride: defAtkVal, defOverride: defDefVal })}</div>
        <div class="clash-tag" style="color:${isDef ? '#7dd3fc' : (attackerSide === 'plr' ? '#fca5a5' : '#86efac')};">${defTag}</div>
      </div>`;
    ov.classList.add('open');

    const aEl = document.getElementById('cl-a');
    const dEl = document.getElementById('cl-d');
    await wait(220);
    await pulseAttackerInPlace(aEl, '#fde047');

    const aRect = relRect(aEl, ov);
    const dRect = relRect(dEl, ov);

    if (atkVal > defVal) {
      const dmg = isDef ? 0 : (atkVal - defVal);
      let burnPromise = null;
      await playSpriteScene(cCanvas, ov, [
        {
          key: 'damage', delayMs: 0, x: dRect.cx, y: dRect.cy, drawW: 192, drawH: 184, fps: 22, loops: 1, loopMode: 'clamp', glowColor: '#ef4444', glowBlur: 20,
          onStart: () => {
            sfx.slash();
            shakeBoard('duel-shake-hard');
            dmgEl.style.color = dmg > 0 ? '#fef08a' : '#7dd3fc';
            dmgEl.textContent = dmg > 0 ? `-${dmg} LP` : 'DEFESA QUEBRADA!';
            dEl.animate([{ filter: 'brightness(1)' }, { filter: 'brightness(2.2) drop-shadow(0 0 18px #ef4444)' }, { filter: 'brightness(1)' }], { duration: Math.max(120, Math.round(240 / speedMult)) });
          }
        },
        {
          key: 'destruirCarta', delayMs: 190, x: dRect.cx, y: dRect.y + dRect.h + 4, drawW: 280, drawH: 280, fps: 15, loops: 1, loopMode: 'clamp', glowColor: '#f97316', glowBlur: 16,
          onStart: () => {
            sfx.destroy();
            burnPromise = playCardFireBurnGL(glCanvas, ov, dEl, defender, defAtkVal, defDefVal, 980);
          }
        }
      ]);
      if (burnPromise) await burnPromise;
      await wait(200);
    } else if (atkVal < defVal) {
      const recoil = defVal - atkVal;
      if (isDef) {
        sfx.shield();
        await dEl.animate([
          { filter: 'brightness(1)' },
          { filter: 'brightness(2.2) drop-shadow(0 0 26px #38bdf8)' },
          { filter: 'brightness(1)' }
        ], { duration: Math.max(130, Math.round(280 / speedMult)) }).finished;
        await playSpriteScene(cCanvas, ov, [{
          key: 'damage', x: aRect.cx, y: aRect.cy, drawW: 192, drawH: 184, fps: 22, loops: 1, loopMode: 'clamp', flipX: true, glowColor: '#ef4444', glowBlur: 20,
          onStart: () => {
            sfx.slash();
            shakeBoard('duel-shake-hard');
            dmgEl.style.color = '#f87171';
            dmgEl.textContent = `REBOTE -${recoil} LP`;
            aEl.animate([{ filter: 'brightness(1)' }, { filter: 'brightness(2.1) drop-shadow(0 0 18px #ef4444)' }, { filter: 'brightness(1)' }], { duration: Math.max(120, Math.round(240 / speedMult)) });
          }
        }]);
        await wait(560);
      } else {
        let burnPromise = null;
        await playSpriteScene(cCanvas, ov, [
          {
            key: 'damage', delayMs: 0, x: aRect.cx, y: aRect.cy, drawW: 192, drawH: 184, fps: 22, loops: 1, loopMode: 'clamp', flipX: true, glowColor: '#ef4444', glowBlur: 20,
            onStart: () => {
              sfx.slash();
              shakeBoard('duel-shake-hard');
              dmgEl.style.color = '#f87171';
              dmgEl.textContent = `-${recoil} LP`;
              aEl.animate([{ filter: 'brightness(1)' }, { filter: 'brightness(2.2) drop-shadow(0 0 18px #ef4444)' }, { filter: 'brightness(1)' }], { duration: Math.max(120, Math.round(240 / speedMult)) });
            }
          },
          {
            key: 'destruirCarta', delayMs: 190, x: aRect.cx, y: aRect.y + aRect.h + 4, drawW: 280, drawH: 280, fps: 15, loops: 1, loopMode: 'clamp', glowColor: '#f97316', glowBlur: 16,
            onStart: () => {
              sfx.destroy();
              burnPromise = playCardFireBurnGL(glCanvas, ov, aEl, attacker, atkVal, atkDefVal, 980);
            }
          }
        ]);
        if (burnPromise) await burnPromise;
        await wait(200);
      }
    } else {
      if (isDef) {
        sfx.shield();
        dmgEl.style.color = '#fde047';
        dmgEl.textContent = 'EMPATE NA DEFESA!';
        await wait(520);
      } else {
        let b1 = null, b2 = null;
        await playSpriteScene(cCanvas, ov, [
          {
            key: 'damage', delayMs: 0, x: dRect.cx, y: dRect.cy, drawW: 186, drawH: 178, fps: 22, loops: 1, loopMode: 'clamp', glowColor: '#ef4444', glowBlur: 18,
            onStart: () => { sfx.slash(); shakeBoard('duel-shake-hard'); dmgEl.style.color = '#fde047'; dmgEl.textContent = 'EMPATE!'; }
          },
          { key: 'damage', delayMs: 0, x: aRect.cx, y: aRect.cy, drawW: 186, drawH: 178, fps: 22, loops: 1, loopMode: 'clamp', flipX: true, glowColor: '#ef4444', glowBlur: 18 },
          {
            key: 'destruirCarta', delayMs: 180, x: dRect.cx, y: dRect.y + dRect.h + 4, drawW: 265, drawH: 265, fps: 15, loops: 1, loopMode: 'clamp', glowColor: '#f97316', glowBlur: 15,
            onStart: () => {
              sfx.destroy();
              b1 = playCardFireBurnGL(glCanvas, ov, dEl, defender, defAtkVal, defDefVal, 960);
              b2 = new Promise(r => {
                aEl.animate([{ opacity: 1, filter: 'brightness(1.8)' }, { opacity: 0, filter: 'brightness(0.1)' }], { duration: Math.max(200, Math.round(900 / speedMult)), fill: 'forwards' }).finished.then(r);
              });
            }
          }
        ]);
        if (b1) await b1;
        if (b2) await b2;
        await wait(180);
      }
    }

    ov.classList.remove('open', 'is-direct');
  }

  /* ---------- FIELD <-> CENTER <-> FIELD CHOREOGRAPHY ---------- */
  async function revealCardFromFieldToCenterAndReturn({ card, zoneEl = null, fromSet = false, startRect = null, holdMs = 560, keepOnField = false, badgeText = '⚠️ ARMADILHA!', onReturned = null }) {
    const board = getBoard();
    if (!board || !card) { if (typeof onReturned === 'function') await onReturned(); return; }
    const br = board.getBoundingClientRect();
    const fl = getFlyingLayer();
    const centerX = br.width / 2;
    const centerY = br.height * 0.43;

    if (fromSet && zoneEl) {
      const slotRect = relRect(zoneEl, board);
      const prevHtml = zoneEl.innerHTML;

      zoneEl.classList.add('is-trigger-origin');
      spawnSeal(slotRect.cx, slotRect.cy, '#f472b6');
      sfx.trap();
      if (fl) {
        const tag = document.createElement('div');
        tag.className = 'duel-trap-origin-tag';
        tag.style.left = `${slotRect.cx}px`;
        tag.style.top = `${slotRect.y - 2}px`;
        tag.textContent = badgeText;
        fl.appendChild(tag);
        setTimeout(() => tag.remove(), 920);
      }
      await wait(220);

      zoneEl.innerHTML = '';
      const ghost = spawnFlying(cardBackHtml(), slotRect);
      if (ghost) {
        const dx = centerX - slotRect.cx;
        const dy = centerY - slotRect.cy;
        await ghost.animate([
          { transform: 'translate(0, 0) scale(1) rotateY(0deg)' },
          { transform: `translate(${dx * 0.55}px, ${dy * 0.55 - 16}px) scale(1.65) rotateY(90deg)` }
        ], { duration: Math.max(90, Math.round(165 / speedMult)), easing: 'ease-in', fill: 'forwards' }).finished;

        ghost.innerHTML = cardHtml(card, { mode: 'battle' });
        await ghost.animate([
          { transform: `translate(${dx * 0.55}px, ${dy * 0.55 - 16}px) scale(1.65) rotateY(-90deg)`, filter: 'brightness(1.4)' },
          { transform: `translate(${dx}px, ${dy}px) scale(2.1) rotateY(0deg)`, filter: 'brightness(1) drop-shadow(0 0 18px rgba(250,204,21,0.72))' }
        ], { duration: Math.max(110, Math.round(215 / speedMult)), easing: 'cubic-bezier(0.2, 1.25, 0.35, 1)', fill: 'forwards' }).finished;

        await wait(holdMs);

        await ghost.animate([
          { transform: `translate(${dx}px, ${dy}px) scale(2.1)`, filter: 'brightness(1)' },
          { transform: 'translate(0, 0) scale(1)', filter: 'brightness(1)' }
        ], { duration: Math.max(130, Math.round(290 / speedMult)), easing: 'cubic-bezier(0.22, 1.1, 0.36, 1)', fill: 'forwards' }).finished;
        ghost.remove();
      }

      zoneEl.innerHTML = cardHtml(card, { mode: 'battle' });
      spawnSeal(slotRect.cx, slotRect.cy, '#fde047');
      sfx.set();
      zoneEl.classList.remove('is-trigger-origin');

      if (typeof onReturned === 'function') await onReturned();

      if (!keepOnField) {
        const placed = zoneEl.firstElementChild;
        if (placed) {
          await placed.animate([
            { opacity: 1, transform: 'scale(1)' },
            { opacity: 0, transform: 'scale(0.8) translateY(8px)' }
          ], { duration: Math.max(110, Math.round(230 / speedMult)), fill: 'forwards' }).finished;
        }
        zoneEl.innerHTML = '';
      }
      if (prevHtml === undefined) void 0;
      return;
    }

    // Played from Hand -> Center (no field placement) -> Fade -> Resolve
    const sRect = startRect || { x: br.width / 2 - 36, y: br.height - 110, w: 72, h: 102, cx: br.width / 2, cy: br.height - 59 };
    const ghost = spawnFlying(cardHtml(card, { mode: 'battle' }), sRect);
    sfx.spell();
    if (ghost) {
      const dx = centerX - sRect.cx;
      const dy = centerY - sRect.cy;
      await ghost.animate([
        { transform: 'translate(0, 0) scale(1)', opacity: 1 },
        { transform: `translate(${dx}px, ${dy}px) scale(1.75)`, opacity: 1, filter: 'drop-shadow(0 0 18px rgba(250,204,21,0.65))' }
      ], { duration: Math.max(140, Math.round(300 / speedMult)), easing: 'cubic-bezier(0.2, 1.2, 0.35, 1)', fill: 'forwards' }).finished;

      await wait(holdMs);

      await ghost.animate([
        { transform: `translate(${dx}px, ${dy}px) scale(1.75)`, opacity: 1 },
        { transform: `translate(${dx}px, ${dy}px) scale(1.88)`, opacity: 0 }
      ], { duration: Math.max(100, Math.round(200 / speedMult)), easing: 'ease-in', fill: 'forwards' }).finished;
      ghost.remove();
    }
    if (typeof onReturned === 'function') await onReturned();
  }

  /* ---------- MIRROR CLASH (FIELD REVEAL -> REVERSED BATTLE) ---------- */
  async function playMirrorClash({ trapCard, trapZoneEl = null, fromSet = true, attackerCard, atkVal, dmgText = '', burnAttacker = true, badgeText = '⚠️ ESPELHO!' }) {
    const ov = document.getElementById('fm-clash-overlay');
    const banner = document.getElementById('clash-sub');
    const stage = document.getElementById('clash-stage');
    const dmgEl = document.getElementById('clash-dmg');
    const cCanvas = document.getElementById('clash-sprite-canvas');
    const glCanvas = document.getElementById('clash-gl-canvas');

    await revealCardFromFieldToCenterAndReturn({
      card: trapCard,
      zoneEl: trapZoneEl,
      fromSet,
      holdMs: 460,
      keepOnField: false,
      badgeText,
      onReturned: async () => {
        if (!ov || !stage || !attackerCard) return;
        clearClashCanvases();
        ov.classList.remove('is-direct');
        banner.textContent = `${String(trapCard.name || 'ESPELHO').toUpperCase()} • REFLEXO`;
        dmgEl.style.color = '#fde047';
        dmgEl.textContent = '';

        const atkDef = Number(attackerCard.def) || 0;
        stage.innerHTML = `
          <div class="clash-unit">
            <div id="cl-a" class="clash-card-box">${cardHtml(attackerCard, { atkOverride: atkVal, defOverride: atkDef })}</div>
            <div class="clash-tag" style="color:#fca5a5;">ATACANTE • ${atkVal} ATK</div>
          </div>
          <div class="clash-vs">VS</div>
          <div class="clash-unit">
            <div id="cl-d" class="clash-card-box">${cardHtml(trapCard, { mode: 'battle' })}</div>
            <div class="clash-tag" style="color:#fde047;">REFLEXO</div>
          </div>`;
        ov.classList.add('open');

        const aEl = document.getElementById('cl-a');
        const dEl = document.getElementById('cl-d');
        await wait(220);
        await pulseAttackerInPlace(dEl, '#f472b6');

        const aRect = relRect(aEl, ov);
        let burnPromise = null;
        const items = [{
          key: 'damage', delayMs: 0, x: aRect.cx, y: aRect.cy, drawW: 192, drawH: 184, fps: 22, loops: 1, loopMode: 'clamp', flipX: true, glowColor: '#ef4444', glowBlur: 20,
          onStart: () => {
            sfx.slash();
            shakeBoard('duel-shake-hard');
            dmgEl.textContent = dmgText || `-${atkVal} LP`;
            aEl.animate([{ filter: 'brightness(1)' }, { filter: 'brightness(2.2) drop-shadow(0 0 18px #ef4444)' }, { filter: 'brightness(1)' }], { duration: Math.max(120, Math.round(240 / speedMult)) });
          }
        }];
        if (burnAttacker) {
          items.push({
            key: 'destruirCarta', delayMs: 190, x: aRect.cx, y: aRect.y + aRect.h + 4, drawW: 280, drawH: 280, fps: 15, loops: 1, loopMode: 'clamp', glowColor: '#f97316', glowBlur: 16,
            onStart: () => {
              sfx.destroy();
              burnPromise = playCardFireBurnGL(glCanvas, ov, aEl, attackerCard, atkVal, atkDef, 980);
            }
          });
        }
        await playSpriteScene(cCanvas, ov, items);
        if (burnPromise) await burnPromise;
        await wait(220);
        ov.classList.remove('open');
      }
    });
  }

  /* ---------- SPELL & TRAP VFX (SPRITE SHEETS) ---------- */
  async function playRaigeki(card, targetRowId = 'row-opp-mon', targetIndices = [], startRect = null) {
    const board = getBoard();
    const cv = document.getElementById('duel-sprite-vfx');
    if (!board || !cv) return;

    await revealCardFromFieldToCenterAndReturn({
      card, fromSet: false, startRect, holdMs: 420,
      onReturned: async () => {
        setAtmo('storm');
        const row = document.getElementById(targetRowId);
        const list = (targetIndices && targetIndices.length) ? targetIndices : [0, 1, 2];
        for (const idx of list) {
          const z = row && row.children[idx];
          if (!z) continue;
          const cardEl = z.querySelector('.ygo-anime-card, .ygo-facedown-back, .field-card-box');
          if (!cardEl) continue;
          const r = relRect(z, board);

          const tImpact = setTimeout(() => {
            if (cardEl) cardEl.classList.add('card-electrified');
            shakeBoard('duel-shake-hard');
            flashBoard('go-blue');
            sfx.raigeki();
          }, Math.max(40, Math.round(110 / speedMult)));

          const tDestroy = setTimeout(() => {
            if (cardEl) {
              cardEl.classList.remove('card-electrified');
              cardEl.animate([
                { opacity: 1, transform: 'scale(1)', filter: 'brightness(2.2)' },
                { opacity: 0, transform: 'scale(0.75)', filter: 'brightness(0.15)' }
              ], { duration: Math.max(120, Math.round(250 / speedMult)), easing: 'ease-in', fill: 'forwards' });
            }
          }, Math.max(100, Math.round(330 / speedMult)));

          await playSpriteScene(cv, board, [{
            key: 'raigeki2', startFrame: 0, endFrame: 13, fps: 18,
            x: r.cx, y: r.cy + r.h * 0.28, drawW: 150, drawH: 200,
            loops: 1, loopMode: 'clamp', glowColor: '#38bdf8', glowBlur: 18
          }]);
          clearTimeout(tImpact);
          clearTimeout(tDestroy);
        }
        setAtmo('');
      }
    });
  }

  async function playDarkHole(card, startRect = null) {
    const board = getBoard();
    const zonesEl = document.querySelector('.duel-field-zone-rect') || board;
    const bgCv = document.getElementById('duel-bg-vfx-canvas');
    if (!board || !zonesEl) return;

    await revealCardFromFieldToCenterAndReturn({
      card, fromSet: false, startRect, holdMs: 420,
      onReturned: async () => {
        const zr = relRect(zonesEl, board);
        const cx = zr.cx, cy = zr.cy;

        const allCards = [];
        ['row-opp-mon', 'row-plr-mon', 'row-opp-st', 'row-plr-st'].forEach(rowId => {
          const row = document.getElementById(rowId);
          if (!row) return;
          Array.from(row.children).forEach(slot => {
            const cEl = slot.querySelector('.ygo-anime-card, .ygo-facedown-back, .ygo-st-back, .field-card-box');
            if (cEl) allCards.push(cEl);
          });
        });

        setTimeout(() => {
          shakeBoard('duel-shake-hard');
          allCards.forEach(cEl => {
            const cr = relRect(cEl, board);
            const dx = cx - cr.cx, dy = cy - cr.cy;
            cEl.animate([
              { transform: 'translate(0,0) scale(1) rotate(0deg)', opacity: 1 },
              { transform: `translate(${dx * 0.52}px, ${dy * 0.52}px) scale(0.62) rotate(120deg)`, opacity: 0.85 },
              { transform: `translate(${dx}px, ${dy}px) scale(0.06) rotate(260deg)`, opacity: 0 }
            ], { duration: Math.max(300, Math.round(860 / speedMult)), easing: 'cubic-bezier(0.5, 0.04, 0.9, 0.2)', fill: 'forwards' });
          });
        }, Math.max(80, Math.round(220 / speedMult)));

        sfx.darkhole();
        if (bgCv) {
          await playSpriteScene(bgCv, zonesEl, [{
            key: 'darkhole',
            posFn: (_p, w, h) => ({ x: w / 2, y: h / 2 }),
            drawW: Math.min(320, zonesEl.clientWidth * 0.95),
            drawH: Math.min(286, zonesEl.clientWidth * 0.85),
            loops: 1.5,
            fps: 15,
            alphaFn: (p) => (p < 0.24 ? (p / 0.24) * 0.78 : (p > 0.74 ? Math.max(0, 0.78 * ((1 - p) / 0.26)) : 0.78)),
            scaleFn: (p) => (p < 0.24 ? 0.78 + (p / 0.24) * 0.27 : (p > 0.74 ? 1.05 - ((p - 0.74) / 0.26) * 0.2 : 1.05))
          }]);
        } else {
          await wait(900);
        }
      }
    });
  }

  async function mountHeldSwordsOnRow(rowId, turns) {
    const row = document.getElementById(rowId);
    if (!row || turns <= 0) return;
    const img = await loadSprite('swords');
    if (!img) return;
    const def = SPRITES.swords;
    const col = 8 % def.cols, rIdx = Math.floor(8 / def.cols);
    for (let i = 0; i < 3; i++) {
      const z = row.children[i];
      if (!z || z.querySelector('.swords-hold-canvas')) continue;
      const cv = document.createElement('canvas');
      cv.className = 'swords-hold-canvas';
      cv.width = def.fw;
      cv.height = def.fh;
      const ctx = cv.getContext('2d');
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(img, col * def.fw, rIdx * def.fh, def.fw, def.fh, 0, 0, def.fw, def.fh);
      z.appendChild(cv);
    }
  }

  async function playSwordsActivate(card, targetRowId = 'row-opp-mon', startRect = null) {
    const board = getBoard();
    const cv = document.getElementById('duel-sprite-vfx');
    const row = document.getElementById(targetRowId);
    if (!board || !cv || !row) return;

    await revealCardFromFieldToCenterAndReturn({
      card, fromSet: false, startRect, holdMs: 420,
      onReturned: async () => {
        setAtmo('holy');
        const items = [0, 1, 2].map(i => {
          const z = row.children[i];
          const r = z ? relRect(z, board) : { cx: board.clientWidth / 2, cy: board.clientHeight * 0.35 };
          return {
            key: 'swords', startFrame: 0, endFrame: 8, fps: 16, delayMs: i * 105,
            x: r.cx, y: r.cy - 18, drawW: 118, drawH: 128,
            loops: 1, loopMode: 'clamp', glowColor: '#fde047', glowBlur: 18,
            onStart: () => { shakeBoard('duel-shake-soft'); if (i === 0) sfx.swords(); }
          };
        });
        await playSpriteScene(cv, board, items);
        setAtmo('');
      }
    });
  }

  async function playSwordsDissolve(rowId = 'row-opp-mon') {
    const board = getBoard();
    const cv = document.getElementById('duel-sprite-vfx');
    const row = document.getElementById(rowId);
    if (!board || !cv || !row) return;
    Array.from(row.querySelectorAll('.swords-hold-canvas')).forEach(el => el.remove());
    sfx.swordsEnd();
    const items = [0, 1, 2].map(i => {
      const z = row.children[i];
      const r = z ? relRect(z, board) : { cx: board.clientWidth / 2, cy: board.clientHeight * 0.35 };
      return {
        key: 'swords', startFrame: 9, endFrame: 13, fps: 12, delayMs: i * 80,
        x: r.cx, y: r.cy - 18, drawW: 118, drawH: 128,
        loops: 1, loopMode: 'clamp', glowColor: '#fde047', glowBlur: 18
      };
    });
    await playSpriteScene(cv, board, items);
  }

  async function playWind(card, targetRowId = 'row-opp-st', targetIndices = [], startRect = null) {
    const board = getBoard();
    const cv = document.getElementById('duel-sprite-vfx');
    const row = document.getElementById(targetRowId);
    if (!board || !cv || !row) return;

    await revealCardFromFieldToCenterAndReturn({
      card, fromSet: false, startRect, holdMs: 420,
      onReturned: async () => {
        setAtmo('storm');
        const br = board.getBoundingClientRect();
        const midZ = row.children[1] || row;
        const rowCy = relRect(midZ, board).cy;
        const drawW = br.width + 24;
        const drawH = Math.round(drawW * (144 / 384));

        const list = (targetIndices && targetIndices.length) ? targetIndices : [0, 1, 2];
        list.forEach((idx, i) => {
          const z = row.children[idx];
          const cEl = z && z.querySelector('.ygo-anime-card, .ygo-st-back, .ygo-facedown-back');
          if (cEl) {
            setTimeout(() => {
              cEl.animate([
                { transform: 'translate(0,0) rotate(0deg) scale(1)', opacity: 1 },
                { transform: 'translate(180px, -20px) rotate(26deg) scale(0.65)', opacity: 0 }
              ], { duration: Math.max(200, Math.round(520 / speedMult)), easing: 'cubic-bezier(0.28,0,0.85,0.4)', fill: 'forwards' });
            }, Math.max(60, Math.round((180 + i * 160) / speedMult)));
          }
        });

        shakeBoard('duel-shake-soft');
        sfx.wind();
        await playSpriteScene(cv, board, [{
          key: 'wind', x: br.width / 2, y: rowCy, drawW, drawH, loops: 1.35, glowColor: '#7dd3fc', glowBlur: 10,
          alphaFn: (p) => (p < 0.16 ? (p / 0.16) * 0.95 : (p > 0.78 ? Math.max(0, 0.95 * ((1 - p) / 0.22)) : 0.95))
        }]);
        setAtmo('');
      }
    });
  }

  async function playExplosion({ card, trapZoneEl = null, fromSet = false, targetRowId = 'row-opp-mon', targetIndices = [1], startRect = null, badgeText = '⚠️ ARMADILHA!' }) {
    const board = getBoard();
    const cv = document.getElementById('duel-sprite-vfx');
    const row = document.getElementById(targetRowId);
    if (!board || !cv || !row) return;

    await revealCardFromFieldToCenterAndReturn({
      card, zoneEl: trapZoneEl, fromSet, startRect, holdMs: fromSet ? 560 : 480, badgeText,
      onReturned: async () => {
        const list = (targetIndices && targetIndices.length) ? targetIndices : [1];
        const items = list.map((idx, i) => {
          const z = row.children[idx];
          if (!z) return null;
          const r = relRect(z, board);
          const cEl = z.querySelector('.ygo-anime-card, .ygo-facedown-back, .ygo-st-back');
          if (cEl) {
            setTimeout(() => {
              cEl.animate([
                { opacity: 1, transform: 'scale(1)', filter: 'brightness(2.4) saturate(1.8)' },
                { opacity: 0, transform: 'scale(0.68)', filter: 'brightness(0.2)' }
              ], { duration: Math.max(120, Math.round(260 / speedMult)), easing: 'ease-in', fill: 'forwards' });
            }, Math.max(80, Math.round((200 + i * 90) / speedMult)));
          }
          return {
            key: 'explosion', delayMs: i * 90, x: r.cx, y: r.cy + 12,
            drawW: 186, drawH: 186, fps: 16, loops: 1, loopMode: 'clamp', glowColor: '#f97316', glowBlur: 18,
            onStart: () => { shakeBoard('duel-shake-hard'); if (i === 0) sfx.explosion(); }
          };
        }).filter(Boolean);
        await playSpriteScene(cv, board, items);
      }
    });
  }

  async function playMiniExplosion({ card, trapZoneEl = null, fromSet = false, targetRowId = 'row-opp-mon', targetIndices = [0], startRect = null, badgeText = '⚠️ ARMADILHA!' }) {
    const board = getBoard();
    const cv = document.getElementById('duel-sprite-vfx');
    const row = document.getElementById(targetRowId);
    if (!board || !cv || !row) return;

    await revealCardFromFieldToCenterAndReturn({
      card, zoneEl: trapZoneEl, fromSet, startRect, holdMs: fromSet ? 560 : 480, badgeText,
      onReturned: async () => {
        const list = (targetIndices && targetIndices.length) ? targetIndices : [0];
        const items = list.map((idx, i) => {
          const z = row.children[idx];
          if (!z) return null;
          const r = relRect(z, board);
          const cEl = z.querySelector('.ygo-anime-card, .ygo-facedown-back, .ygo-st-back');
          if (cEl) {
            setTimeout(() => {
              cEl.animate([
                { opacity: 1, transform: 'scale(1)' },
                { opacity: 0, transform: 'scale(0.6)' }
              ], { duration: Math.max(120, Math.round(250 / speedMult)), easing: 'ease-in', fill: 'forwards' });
            }, Math.max(80, Math.round((200 + i * 110) / speedMult)));
          }
          return {
            key: 'miniexplosion', delayMs: i * 110, x: r.cx, y: r.cy,
            drawW: 150, drawH: 162, fps: 15, loops: 1, loopMode: 'clamp', glowColor: '#fb923c', glowBlur: 10,
            onStart: () => { shakeBoard('duel-shake-soft'); sfx.miniexplosion(); }
          };
        }).filter(Boolean);
        await playSpriteScene(cv, board, items);
      }
    });
  }

  async function playHeal({ card, side = 'plr', amount = 1000, startRect = null, fromSet = false, trapZoneEl = null }) {
    const board = getBoard();
    const cv = document.getElementById('duel-sprite-vfx');
    const hudEl = document.querySelector(side === 'plr' ? '.hud-pill-plr' : '.hud-pill-opp');
    if (!board || !cv || !hudEl) return;

    await revealCardFromFieldToCenterAndReturn({
      card, zoneEl: trapZoneEl, fromSet, startRect, holdMs: 420,
      onReturned: async () => {
        setAtmo('holy');
        const r = relRect(hudEl, board);
        spawnStatPop(r.cx, r.cy - 18, `+${amount} LP`, false);
        hudEl.animate([
          { boxShadow: '0 0 0 rgba(74,222,128,0)' },
          { boxShadow: '0 0 22px rgba(253,224,71,0.85), inset 0 0 18px rgba(74,222,128,0.45)', borderColor: '#fde047' },
          { boxShadow: '0 0 0 rgba(74,222,128,0)' }
        ], { duration: Math.max(300, Math.round(760 / speedMult)), easing: 'ease-out' });

        sfx.heal();
        await playSpriteScene(cv, board, [
          { key: 'heal', x: r.x + r.w * 0.22, y: r.cy, drawW: 120, drawH: 120, loops: 1.15, glowColor: '#fde047', glowBlur: 12 },
          { key: 'heal', x: r.cx,               y: r.cy, drawW: 120, drawH: 120, delayMs: 60, loops: 1.15, glowColor: '#86efac', glowBlur: 12 },
          { key: 'heal', x: r.x + r.w * 0.78, y: r.cy, drawW: 120, drawH: 120, delayMs: 120, loops: 1.15, glowColor: '#fde047', glowBlur: 12 }
        ]);
        setAtmo('');
      }
    });
  }

  async function playDirectBurn({ card, targetSide = 'opp', amount = 500, startRect = null, fromSet = false, trapZoneEl = null }) {
    const board = getBoard();
    const cv = document.getElementById('duel-sprite-vfx');
    const hudEl = document.querySelector(targetSide === 'opp' ? '.hud-pill-opp' : '.hud-pill-plr');
    if (!board || !cv || !hudEl) return;

    await revealCardFromFieldToCenterAndReturn({
      card, zoneEl: trapZoneEl, fromSet, startRect, holdMs: 420,
      onReturned: async () => {
        const r = relRect(hudEl, board);
        spawnStatPop(r.cx, r.cy + 12, `-${amount} LP`, true);
        hudEl.animate([
          { boxShadow: '0 0 0 rgba(239,68,68,0)' },
          { boxShadow: '0 0 24px rgba(249,115,22,0.9), inset 0 0 18px rgba(239,68,68,0.5)', borderColor: '#f87171' },
          { boxShadow: '0 0 0 rgba(239,68,68,0)' }
        ], { duration: Math.max(300, Math.round(720 / speedMult)), easing: 'ease-out' });

        shakeBoard('duel-shake-hard');
        sfx.directDamage();
        const drawW = Math.round(Math.max(180, r.w / 0.82));
        const drawH = Math.round(Math.max(92, r.h * 2.1));
        await playSpriteScene(cv, board, [{
          key: 'directDamage', x: r.cx, y: r.y + r.h,
          drawW, drawH, fps: 16, loops: 1, loopMode: 'clamp', glowColor: '#f97316', glowBlur: 18
        }]);
      }
    });
  }

  async function playTrapBlock({ card, trapZoneEl = null, fromSet = true, badgeText = '⚠️ ARMADILHA!' }) {
    await revealCardFromFieldToCenterAndReturn({
      card, zoneEl: trapZoneEl, fromSet, holdMs: 560, keepOnField: false, badgeText,
      onReturned: async () => {
        sfx.shield();
        shakeBoard('duel-shake-soft');
        await wait(220);
      }
    });
  }

  /* ---------- CARD MOVEMENT ANIMATIONS ---------- */
  async function playSummonCard({ card, side = 'plr', slotIdx = 0, isSetDef = false, startRect = null }) {
    const board = getBoard();
    const rowId = side === 'plr' ? 'row-plr-mon' : 'row-opp-mon';
    const zone = getSlotEl(rowId, slotIdx);
    if (!board || !zone || !card) return;

    const sRect = startRect || getHandCardRect(side, null);
    const tRect = relRect(zone, board);
    zone.classList.add('duel-highlight-summon');

    const ghost = spawnFlying(isSetDef ? cardBackHtml() : cardHtml(card, { mode: 'battle' }), sRect);
    sfx.summon();
    if (ghost) {
      const dx = tRect.cx - sRect.cx;
      const dy = tRect.cy - sRect.cy;
      await ghost.animate([
        { transform: 'translate(0,0) scale(1)' },
        { transform: `translate(${dx * 0.5}px, ${dy * 0.55 - 24}px) scale(1.22)` },
        { transform: `translate(${dx}px, ${dy}px) scale(1.04)` }
      ], { duration: Math.max(180, Math.round(420 / speedMult)), easing: 'cubic-bezier(0.22, 1.12, 0.36, 1)', fill: 'forwards' }).finished;
      ghost.remove();
    }
    zone.classList.remove('duel-highlight-summon');
    spawnSeal(tRect.cx, tRect.cy, isSetDef ? '#94a3b8' : '#fde047');
    sfx.set();
    shakeBoard('duel-shake-soft');
  }

  async function playSetSpellTrap({ card, side = 'plr', slotIdx = 0, startRect = null }) {
    const board = getBoard();
    const rowId = side === 'plr' ? 'row-plr-st' : 'row-opp-st';
    const zone = getSlotEl(rowId, slotIdx);
    if (!board || !zone || !card) return;

    const sRect = startRect || getHandCardRect(side, null);
    const tRect = relRect(zone, board);
    zone.classList.add('duel-highlight-summon');

    const ghost = spawnFlying(side === 'plr' ? cardHtml(card, { mode: 'battle' }) : cardBackHtml(), sRect);
    sfx.summon();
    if (ghost) {
      const dx = tRect.cx - sRect.cx;
      const dy = tRect.cy - sRect.cy;
      await ghost.animate([
        { transform: 'translate(0,0) scale(1) rotateY(0deg)' },
        { transform: `translate(${dx * 0.5}px, ${dy * 0.55 - 18}px) scale(1.16) rotateY(90deg)` }
      ], { duration: Math.max(100, Math.round(190 / speedMult)), easing: 'ease-in', fill: 'forwards' }).finished;
      ghost.innerHTML = cardBackHtml();
      await ghost.animate([
        { transform: `translate(${dx * 0.5}px, ${dy * 0.55 - 18}px) scale(1.16) rotateY(-90deg)` },
        { transform: `translate(${dx}px, ${dy}px) scale(1) rotateY(0deg)` }
      ], { duration: Math.max(100, Math.round(190 / speedMult)), easing: 'cubic-bezier(0.22, 1.12, 0.36, 1)', fill: 'forwards' }).finished;
      ghost.remove();
    }
    zone.classList.remove('duel-highlight-summon');
    spawnSeal(tRect.cx, tRect.cy, '#94a3b8');
    sfx.set();
  }

  async function playEquipCard({ card, targetRowId = 'row-plr-mon', targetIdx = 0, startRect = null, side = 'plr', prevAtk = 0, newAtk = 0, prevDef = 0, newDef = 0 }) {
    const board = getBoard();
    const zone = getSlotEl(targetRowId, targetIdx);
    if (!board || !zone || !card) return;

    const sRect = startRect || getHandCardRect(side, null);
    const tRect = relRect(zone, board);
    zone.classList.add('duel-highlight-target');

    const ghost = spawnFlying(cardHtml(card, { mode: 'battle' }), sRect);
    sfx.spell();
    if (ghost) {
      const dx = tRect.cx - sRect.cx;
      const dy = tRect.cy - sRect.cy;
      await ghost.animate([
        { transform: 'translate(0,0) scale(1)', opacity: 1 },
        { transform: `translate(${dx * 0.4}px, ${dy * 0.6 - 26}px) scale(1.2) rotate(-10deg)`, opacity: 1 },
        { transform: `translate(${dx}px, ${dy - 10}px) scale(1.14) rotate(4deg)`, opacity: 1 }
      ], { duration: Math.max(190, Math.round(430 / speedMult)), easing: 'cubic-bezier(0.22, 1, 0.36, 1)', fill: 'forwards' }).finished;

      sfx.equip();
      await ghost.animate([
        { transform: `translate(${dx}px, ${dy - 10}px) scale(1.14)`, opacity: 1, filter: 'brightness(1.2)' },
        { transform: `translate(${dx}px, ${dy}px) scale(0.5)`, opacity: 0, filter: 'brightness(2.8)' }
      ], { duration: Math.max(110, Math.round(240 / speedMult)), easing: 'ease-in', fill: 'forwards' }).finished;
      ghost.remove();
    }

    spawnSeal(tRect.cx, tRect.cy, '#34d399');
    const fl = getFlyingLayer();
    if (fl) {
      for (let i = 0; i < 8; i++) {
        const m = document.createElement('div');
        m.className = 'duel-aura-mote';
        m.style.left = `${tRect.cx + (Math.random() - 0.5) * 44}px`;
        m.style.top = `${tRect.cy + 20}px`;
        m.style.setProperty('--dx', `${(Math.random() - 0.5) * 28}px`);
        m.style.setProperty('--mc', i % 2 === 0 ? '#6ee7b7' : '#fef08a');
        fl.appendChild(m);
        setTimeout(() => m.remove(), 840);
      }
    }
    const dA = newAtk - prevAtk;
    const dD = newDef - prevDef;
    const parts = [];
    if (dA !== 0) parts.push(`${dA > 0 ? '+' : ''}${dA} ATK`);
    if (dD !== 0) parts.push(`${dD > 0 ? '+' : ''}${dD} DEF`);
    if (parts.length) {
      spawnStatPop(tRect.cx, tRect.cy - 24, parts.join(' / '), dA < 0 && dD <= 0);
    }
    setTimeout(() => zone.classList.remove('duel-highlight-target'), 360);
  }

  function playDrawCard(side = 'plr', card = null) {
    sfx.draw();
    const board = getBoard();
    if (!board) return;
    const deckEl = document.querySelector(side === 'plr' ? '.pile-plr-deck' : '.pile-opp-deck');
    const destEl = document.getElementById(side === 'plr' ? 'duel-hand-bar' : 'duel-opp-hand-strip');
    if (!deckEl || !destEl) return;
    const sRect = relRect(deckEl, board);
    const tRect = relRect(destEl, board);
    const ghost = spawnFlying(cardBackHtml(), sRect);
    if (!ghost) return;
    const dx = tRect.cx - sRect.cx;
    const dy = tRect.cy - sRect.cy;
    ghost.animate([
      { transform: 'translate(0,0) scale(1) rotateY(0deg)', opacity: 1 },
      { transform: `translate(${dx * 0.5}px, ${dy * 0.5 - 16}px) scale(1.1) rotateY(90deg)`, opacity: 1 },
      { transform: `translate(${dx}px, ${dy}px) scale(0.95) rotateY(0deg)`, opacity: 0.2 }
    ], { duration: Math.max(160, Math.round(320 / speedMult)), easing: 'ease-out', fill: 'forwards' }).finished.then(() => {
      ghost.remove();
    });
    if (card && side === 'plr') { /* reserved for future reveal */ }
  }

  function playTogglePos(rowId, slotIdx) {
    sfx.flip();
    const z = getSlotEl(rowId, slotIdx);
    const c = z && z.querySelector('.ygo-anime-card, .ygo-facedown-back');
    if (!c) return;
    c.animate([
      { transform: 'scale(1)' },
      { transform: 'scale(1.14) translateY(-8px)' },
      { transform: 'scale(1)' }
    ], { duration: Math.max(120, Math.round(240 / speedMult)), easing: 'ease-out' });
  }

  /* ---------- TRAP QUEUE (KEEPS checkReactiveTraps SYNCHRONOUS!) ---------- */
  function queueTrapFx(meta) {
    if (meta) pendingTrapFxQueue.push(meta);
  }

  async function flushPendingTrapFx() {
    while (pendingTrapFxQueue.length > 0) {
      const meta = pendingTrapFxQueue.shift();
      const trapRowId = meta.trapSide === 'plr' ? 'row-plr-st' : 'row-opp-st';
      const trapZoneEl = Number.isInteger(meta.trapSlotIdx) ? getSlotEl(trapRowId, meta.trapSlotIdx) : null;
      const targetRowId = meta.targetSide === 'plr' ? 'row-plr-mon' : 'row-opp-mon';
      const badge = meta.badgeText || (meta.kind === 'mirror' ? '⚠️ ESPELHO!' : '⚠️ ARMADILHA!');

      if (meta.kind === 'mirror') {
        await playMirrorClash({
          trapCard: meta.card,
          trapZoneEl,
          fromSet: Boolean(trapZoneEl),
          attackerCard: meta.attackerCard,
          atkVal: meta.atkVal || 0,
          dmgText: meta.dmgText || '',
          burnAttacker: meta.burnAttacker !== false,
          badgeText: badge
        });
      } else if (meta.kind === 'explosion') {
        await playExplosion({
          card: meta.card,
          trapZoneEl,
          fromSet: Boolean(trapZoneEl),
          targetRowId: meta.targetRowId || targetRowId,
          targetIndices: meta.targetIndices || [1],
          badgeText: badge
        });
      } else if (meta.kind === 'miniexplosion') {
        await playMiniExplosion({
          card: meta.card,
          trapZoneEl,
          fromSet: Boolean(trapZoneEl),
          targetRowId: meta.targetRowId || targetRowId,
          targetIndices: meta.targetIndices || [0],
          badgeText: badge
        });
      } else if (meta.kind === 'heal') {
        await playHeal({
          card: meta.card,
          side: meta.trapSide || 'plr',
          amount: meta.amount || 0,
          fromSet: Boolean(trapZoneEl),
          trapZoneEl
        });
      } else {
        await playTrapBlock({
          card: meta.card,
          trapZoneEl,
          fromSet: Boolean(trapZoneEl),
          badgeText: badge
        });
      }
    }
  }

  /* ---------- LEGACY COMPAT HELPERS ---------- */
  async function destroyRowSlots(rowId, slotsData, mode = 3, dur = 980) {
    const row = document.getElementById(rowId);
    if (!row) return;
    const jobs = [];
    slotsData.forEach(({ idx, mon }) => {
      const slotEl = row.children[idx];
      const cEl = slotEl && slotEl.querySelector('.ygo-anime-card');
      if (cEl && mon && mon.card) {
        const side = rowId === 'row-plr-mon' ? 'plr' : 'opp';
        const atkVal = typeof getDynamicAtk === 'function' ? getDynamicAtk(mon, side) : (Number(mon.card.atk) || 0);
        const defVal = typeof getDynamicDef === 'function' ? getDynamicDef(mon, side) : (Number(mon.card.def) || 0);
        jobs.push(spawn({ targetEl: cEl, cardSpec: { card: mon.card, atkVal, defVal, isDef: mon.pos === 'DEF' }, mode, dur, hideOriginal: true }));
      }
    });
    if (jobs.length) {
      if (mode === 4) sfx.raigeki(); else sfx.destroy();
      shakeBoard('duel-shake-hard');
      await Promise.all(jobs);
    }
  }

  async function animateStatCount(rowId, slotIdx, fromAtk, toAtk, fromDef = null, toDef = null) {
    const row = document.getElementById(rowId);
    if (!row || !row.children[slotIdx]) return;
    const vals = row.children[slotIdx].querySelectorAll('.ygo-stat-box, .ygo-stat-val');
    const atkEl = vals[0];
    const defEl = vals[1];
    const steps = 12;
    const stepMs = Math.max(16, Math.round(24 / speedMult));
    if (atkEl && fromAtk !== toAtk) atkEl.classList.add('stat-box-glow');
    if (defEl && fromDef !== null && toDef !== null && fromDef !== toDef) defEl.classList.add('stat-box-glow');
    for (let i = 1; i <= steps; i++) {
      const p = i / steps;
      if (atkEl && fromAtk !== toAtk) atkEl.textContent = Math.round(fromAtk + (toAtk - fromAtk) * p);
      if (defEl && fromDef !== null && toDef !== null && fromDef !== toDef) defEl.textContent = Math.round(fromDef + (toDef - fromDef) * p);
      await new Promise(r => setTimeout(r, stepMs));
    }
    if (atkEl) atkEl.classList.remove('stat-box-glow');
    if (defEl) defEl.classList.remove('stat-box-glow');
  }

  return {
    wait,
    preload,
    sfx,
    getFieldArtUrl,
    getHandCardRect,
    spawn,
    playClash,
    playMirrorClash,
    revealCardFromFieldToCenterAndReturn,
    playRaigeki,
    playDarkHole,
    playSwordsActivate,
    playSwordsDissolve,
    mountHeldSwordsOnRow,
    playWind,
    playExplosion,
    playMiniExplosion,
    playHeal,
    playDirectBurn,
    playTrapBlock,
    playSummonCard,
    playSetSpellTrap,
    playEquipCard,
    playDrawCard,
    playTogglePos,
    queueTrapFx,
    flushPendingTrapFx,
    resetVisuals,
    hasPendingTrapFx: () => pendingTrapFxQueue.length > 0,
    destroyRowSlots,
    animateStatCount,
    get speedMult() { return speedMult; },
    toggleSpeed() { speedMult = speedMult === 1 ? 2 : 1; return speedMult; },
    get sfxEnabled() { return sfxEnabled; },
    toggleSfx() {
      sfxEnabled = !sfxEnabled;
      if (typeof AudioEngine !== 'undefined' && typeof AudioEngine.setSfxMuted === 'function') {
        AudioEngine.setSfxMuted(!sfxEnabled);
      }
      return sfxEnabled;
    }
  };
})();
