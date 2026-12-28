'use strict';

/* ==================== DUEL VFX ENGINE (WEBGL SHADERS + FMR CLASH + SFX) ==================== */
const DuelVFX = (() => {
  let gl = null;
  let prog = null;
  let uRect, uTime, uProgress, uMode, uReverse, uSeed;
  let dummyTex = null;
  const texCache = new Map();
  const imgCache = new Map();
  const activeJobs = [];
  let rafId = null;

  let audioCtx = null;
  let sfxEnabled = true;
  let speedMult = 1;

  const wait = (ms) => new Promise(r => setTimeout(r, Math.max(16, Math.round(ms / speedMult))));

  /* ---------- WEB AUDIO SFX ---------- */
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

  function routeSfx(key, fallbackFn) {
    if (!sfxEnabled) return;
    if (typeof AudioEngine !== 'undefined' && typeof AudioEngine.playSfx === 'function') {
      AudioEngine.playSfx(key, fallbackFn);
    } else if (typeof fallbackFn === 'function') {
      fallbackFn();
    }
  }

  const synth = {
    slash()    { playTone(1400, 0.16, 'sawtooth', 0.09, 0, 180); playNoise(0.2, 0.13, 0, 1800); },
    direct()   { playTone(980, 0.18, 'sawtooth', 0.11, 0, 95); playNoise(0.26, 0.15, 0, 1200); },
    destroy()  { playNoise(0.45, 0.13, 0, 420); playTone(140, 0.38, 'sawtooth', 0.08, 0.02, 38); },
    fire()     { playNoise(0.9, 0.1, 0, 240); playTone(90, 0.52, 'sawtooth', 0.06, 0.04, 40); },
    thunder()  { playNoise(0.55, 0.14, 0, 950); playTone(125, 0.45, 'sawtooth', 0.09, 0.03, 34); playNoise(0.38, 0.11, 0.2, 1500); },
    darkhole() { playTone(105, 1.0, 'sawtooth', 0.08, 0, 26); playTone(55, 1.05, 'sine', 0.12, 0, 20); },
    summon()   { playTone(130, 0.34, 'sawtooth', 0.09, 0, 52); playTone(587, 0.2, 'triangle', 0.07, 0.05, 880); },
    set()      { playTone(320, 0.09, 'triangle', 0.07, 0, 140); playNoise(0.06, 0.06, 0, 2200); },
    flip()     { playTone(460, 0.12, 'triangle', 0.07, 0, 920); playNoise(0.08, 0.05, 0.02, 2600); },
    draw()     { playNoise(0.09, 0.06, 0, 3200); playTone(520, 0.07, 'sine', 0.04, 0.02, 760); },
    turn()     { playTone(440, 0.12, 'triangle', 0.06, 0); playTone(660, 0.18, 'triangle', 0.07, 0.08); },
    equip()    { playTone(440, 0.1, 'triangle', 0.06, 0); playTone(659, 0.12, 'triangle', 0.07, 0.08); playTone(880, 0.2, 'sine', 0.08, 0.16); },
    trap()     { playTone(740, 0.14, 'square', 0.07, 0, 370); playTone(554, 0.24, 'sawtooth', 0.08, 0.12, 220); },
    coin()     { playTone(1680, 0.12, 'sine', 0.08, 0, 2200); playTone(2340, 0.18, 'triangle', 0.06, 0.09, 1980); playTone(2960, 0.25, 'sine', 0.05, 0.18, 2600); },
    lpTick()   { playTone(1180, 0.028, 'square', 0.028); },
    victory()   { playTone(523, 0.14, 'triangle', 0.08, 0); playTone(659, 0.14, 'triangle', 0.08, 0.12); playTone(784, 0.16, 'triangle', 0.08, 0.24); playTone(1046, 0.36, 'sine', 0.09, 0.38); },
    defeat()    { playTone(392, 0.22, 'sawtooth', 0.06, 0, 349); playTone(311, 0.24, 'sawtooth', 0.06, 0.2, 261); playTone(220, 0.48, 'sawtooth', 0.07, 0.42, 110); },
    rankStamp() { playNoise(0.18, 0.14, 0, 520); playTone(185, 0.24, 'sawtooth', 0.1, 0, 46); playTone(740, 0.12, 'triangle', 0.06, 0.03, 520); },
    cardDrop()  { playTone(880, 0.12, 'sine', 0.07, 0); playTone(1174, 0.14, 'sine', 0.07, 0.08); playTone(1568, 0.18, 'triangle', 0.07, 0.16); playTone(2093, 0.32, 'sine', 0.08, 0.24); }
  };

  const sfx = {
    slash()    { routeSfx('attack',  synth.slash); },
    direct()   { routeSfx('direct',  synth.direct); },
    destroy()  { routeSfx('destroy', synth.destroy); },
    fire()     { routeSfx('spell',   synth.fire); },
    thunder()  { routeSfx('destroy', synth.thunder); },
    darkhole() { routeSfx('destroy', synth.darkhole); },
    summon()   { routeSfx('summon',  synth.summon); },
    set()      { routeSfx('set',     synth.set); },
    flip()     { routeSfx('flip',    synth.flip); },
    draw()     { routeSfx('draw',    synth.draw); },
    turn()     { routeSfx('turn',    synth.turn); },
    equip()    { routeSfx('equip',   synth.equip); },
    trap()     { routeSfx('trap',    synth.trap); },
    coin()     { routeSfx('coin',    synth.coin); },
    lpTick()   { routeSfx('lp',      synth.lpTick); },
    victory()   { routeSfx('victory',   synth.victory); },
    defeat()    { routeSfx('defeat',    synth.defeat); },
    rankStamp() { routeSfx('rankStamp', synth.rankStamp); },
    cardDrop()  { routeSfx('cardDrop',  synth.cardDrop); }
  };

  /* ---------- SINGLE-CONTEXT WEBGL SHADER ENGINE ---------- */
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
      void main() {
        vUv = aUv;
        vec2 pos = vec2(uRect.x + aPos.x * uRect.z, uRect.y + aPos.y * uRect.w);
        gl_Position = vec4(pos, 0.0, 1.0);
      }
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

        if (uMode == 2) {
          vec2 su = uReverse > 0.5 ? vec2(1.0 - uv.x, uv.y) : uv;
          float diag = abs((su.x + su.y) - 1.0);
          float slashWave = smoothstep(0.0, 0.14, p) * (1.0 - smoothstep(0.45, 1.0, p));
          float along = (su.x - su.y + 1.0) * 0.5;
          float sweep = smoothstep(p * 1.45, p * 1.45 - 0.36, along);
          float core = (1.0 - smoothstep(0.0, 0.03 * (1.0 - p * 0.4), diag)) * slashWave * sweep;
          float darkHalo = (1.0 - smoothstep(0.0, 0.075, diag)) * slashWave * sweep;
          vec3 col = mix(vec3(0.04, 0.01, 0.02), vec3(0.92, 0.14, 0.12), core) + vec3(1.0, 0.92, 0.9) * pow(core, 3.0) * 1.8;
          gl_FragColor = vec4(col, clamp(darkHalo * 0.85 + core, 0.0, 1.0));
          return;
        }

        if (uMode == 4) {
          float shock = sin(p * 3.14159);
          vec2 jitter = vec2((hash(vec2(floor(uTime * 48.0) + uSeed, uv.y * 12.0)) - 0.5) * 0.055 * shock, 0.0);
          vec2 u = uv + jitter;
          bool inJ = u.x >= 0.0 && u.x <= 1.0 && u.y >= 0.0 && u.y <= 1.0;
          float split = 0.022 * shock;
          vec3 cardRgb = vec3(0.0);
          float cardA = 0.0;
          if (inJ) {
            cardRgb.r = texture2D(uTex, clamp(u + vec2(split, 0.0), 0.0, 1.0)).r;
            cardRgb.g = texture2D(uTex, clamp(u, 0.0, 1.0)).g;
            cardRgb.b = texture2D(uTex, clamp(u - vec2(split, 0.0), 0.0, 1.0)).b;
            cardA = 1.0;
          }
          float n1 = fbm(vec2(vUv.x * 5.0 + uSeed, vUv.y * 3.6 - uTime * 8.0));
          float b1 = 1.0 - smoothstep(0.0, 0.036, abs(vUv.x - 0.5 + (n1 - 0.5) * 0.58));
          float n2 = fbm(vec2(vUv.x * 7.5 - uSeed, vUv.y * 5.2 - uTime * 10.5));
          float b2 = 1.0 - smoothstep(0.0, 0.024, abs(vUv.x - 0.32 + (n2 - 0.5) * 0.65));
          float n3 = fbm(vec2(vUv.x * 6.5 + uSeed * 2.0, vUv.y * 4.5 - uTime * 9.0));
          float b3 = 1.0 - smoothstep(0.0, 0.024, abs(vUv.x - 0.68 + (n3 - 0.5) * 0.65));
          float flk = step(0.22, hash(vec2(floor(uTime * 36.0), uSeed)));
          float elec = (b1 + b2 * 0.8 + b3 * 0.8) * shock * (0.55 + 0.45 * flk);

          float dNoise = fbm(uv * 13.0 + uSeed);
          cardA *= smoothstep(p * 1.25 - 0.25, p * 1.25 - 0.10, dNoise);
          cardRgb = mix(cardRgb, vec3(0.85, 0.96, 1.0) * 1.8, shock * 0.35);

          vec3 arcCol = vec3(0.32, 0.78, 1.0) * elec * 1.45 + vec3(1.0) * pow(clamp(elec, 0.0, 1.0), 3.0) * 1.7;
          gl_FragColor = vec4(cardRgb * cardA + arcCol, clamp(cardA + elec * 0.9, 0.0, 1.0));
          return;
        }

        float hasSlash = (uMode == 1) ? 1.0 : 0.0;
        vec2 su = uReverse > 0.5 ? vec2(1.0 - uv.x, uv.y) : uv;
        float diag = abs((su.x + su.y) - 1.0);
        float slashP = clamp(p / 0.26, 0.0, 1.0);
        float slashWave = hasSlash * smoothstep(0.0, 0.14, slashP) * (1.0 - smoothstep(0.45, 1.0, slashP));
        float along = (su.x - su.y + 1.0) * 0.5;
        float slashMask = smoothstep(slashP * 1.45, slashP * 1.45 - 0.36, along);
        float slashLine = (1.0 - smoothstep(0.0, 0.03 * (1.0 - slashP * 0.4), diag)) * slashWave * slashMask;

        float burnP = hasSlash > 0.5 ? clamp((p - 0.12) / 0.88, 0.0, 1.0) : p;
        float n = fbm(uv * 5.2 + vec2(uSeed, -uTime * 0.55));
        float nDetail = fbm(uv * 16.0 + vec2(uTime * 0.2 + uSeed, -uTime * 1.2));
        float burnField = n * 0.54 + (1.0 - uv.y) * 0.30 + hasSlash * (1.0 - clamp(diag * 1.8, 0.0, 1.0)) * 0.22;
        float thresh = burnP * 1.38 - 0.12;
        float diff = burnField - thresh;

        float nearFire = exp(-pow(diff * 11.0, 2.0)) * step(0.01, burnP);
        vec2 heatUv = uv + vec2((nDetail - 0.5) * 0.022 * nearFire, -0.015 * nearFire);
        float kick = slashWave * 0.015;
        bool inH = heatUv.x >= 0.0 && heatUv.x <= 1.0 && heatUv.y >= 0.0 && heatUv.y <= 1.0;

        vec3 col = vec3(0.0);
        float alpha = 0.0;
        if (inH) {
          col.r = texture2D(uTex, clamp(heatUv + vec2(kick, 0.0), 0.0, 1.0)).r;
          col.g = texture2D(uTex, clamp(heatUv, 0.0, 1.0)).g;
          col.b = texture2D(uTex, clamp(heatUv - vec2(kick, 0.0), 0.0, 1.0)).b;
          alpha = 1.0;
        }
        if (burnP > 0.001 && inH) {
          float charBand = 1.0 - smoothstep(0.02, 0.13, diff);
          col = mix(col, col * vec3(0.14, 0.08, 0.06), charBand * 0.92);
          float outerGlow = 1.0 - smoothstep(0.0, 0.072, abs(diff - 0.025));
          float hotCore = 1.0 - smoothstep(0.0, 0.025, abs(diff - 0.008));
          float emberNoise = 0.65 + 0.55 * nDetail;
          col += vec3(0.92, 0.18, 0.02) * outerGlow * 1.9 * emberNoise
               + vec3(1.0, 0.62, 0.12) * pow(outerGlow, 2.0) * 1.7
               + vec3(1.0, 0.96, 0.82) * hotCore * 1.8;
          alpha *= smoothstep(-0.015, 0.015, diff);
        }

        float darkHalo = (1.0 - smoothstep(0.0, 0.07, diag)) * slashWave * slashMask;
        col = mix(col, vec3(0.04, 0.01, 0.02), darkHalo * 0.78);
        col += vec3(0.95, 0.15, 0.12) * slashLine * 2.0 + vec3(1.0, 0.92, 0.9) * pow(slashLine, 3.0) * 2.2;
        gl_FragColor = vec4(col, clamp(alpha + slashLine * 0.92, 0.0, 1.0));
      }
    `;

    const compile = (t, s) => {
      const sh = gl.createShader(t);
      gl.shaderSource(sh, s);
      gl.compileShader(sh);
      return sh;
    };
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

  function loadImage(src) {
    if (!src) return Promise.resolve(null);
    if (imgCache.has(src)) return Promise.resolve(imgCache.get(src));
    return new Promise(resolve => {
      const img = new Image();
      img.onload = () => { imgCache.set(src, img); resolve(img); };
      img.onerror = () => resolve(null);
      img.src = src;
    });
  }

  async function getAnimeCardTexture({ card, atkVal, defVal, isDef = false, isClash = false }) {
    if (!card || !gl) return dummyTex;
    const key = `${card.id}_${atkVal}_${defVal}_${isDef ? 1 : 0}_${isClash ? 1 : 0}`;
    if (texCache.has(key)) return texCache.get(key);

    const artImg = await loadImage(getCardArtUrl(card.id));
    const cw = isClash ? 256 : 180;
    const ch = isClash ? 352 : 245;
    const off = document.createElement('canvas');
    off.width = cw; off.height = ch;
    const c = off.getContext('2d');

    const grad = c.createLinearGradient(0, 0, 0, ch);
    grad.addColorStop(0, isClash ? '#c49643' : '#b68a3e');
    grad.addColorStop(1, '#694919');
    c.fillStyle = grad;
    c.fillRect(0, 0, cw, ch);

    c.strokeStyle = isDef && isClash ? '#38bdf8' : (isClash ? '#fde047' : '#eab308');
    c.lineWidth = isClash ? 6 : 5;
    c.strokeRect(2.5, 2.5, cw - 5, ch - 5);

    const artH = Math.round(ch * (isClash ? 0.70 : 0.67));
    if (artImg) c.drawImage(artImg, 4, 4, cw - 8, artH - 4);
    c.fillStyle = '#2b1d09';
    c.fillRect(4, artH, cw - 8, 4);

    const trayY = artH + 4;
    const trayH = ch - trayY - 4;
    c.fillStyle = '#1a1106';
    c.fillRect(4, trayY, cw - 8, trayH);

    if (isClash) {
      c.fillStyle = '#fef08a';
      c.font = '800 18px "Segoe UI", sans-serif';
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      const nm = String(card.name || '').length > 20 ? String(card.name).slice(0, 19) + '…' : String(card.name || '');
      c.fillText(nm, cw / 2, trayY + trayH * 0.28);

      const pillY = trayY + trayH * 0.50;
      const pillH = trayH * 0.42;
      const pGrad = c.createLinearGradient(0, pillY, 0, pillY + pillH);
      if (isDef) { pGrad.addColorStop(0, '#bae6fd'); pGrad.addColorStop(1, '#38bdf8'); }
      else { pGrad.addColorStop(0, '#f8edd2'); pGrad.addColorStop(1, '#d4bc84'); }
      c.fillStyle = pGrad;
      c.fillRect(12, pillY, cw - 24, pillH);
      c.fillStyle = isDef ? '#082f49' : '#120b03';
      c.font = '900 26px "Segoe UI", sans-serif';
      c.fillText(`${isDef ? 'DEF' : 'ATK'} ${isDef ? defVal : atkVal}`, cw / 2, pillY + pillH / 2 + 1);
    } else {
      const boxW = (cw - 16) / 2;
      const boxY = trayY + 4;
      const boxH = trayH - 8;
      const drawBox = (bx, lbl, val) => {
        const bg = c.createLinearGradient(0, boxY, 0, boxY + boxH);
        bg.addColorStop(0, '#f7ecd0'); bg.addColorStop(1, '#d8c28c');
        c.fillStyle = bg;
        c.fillRect(bx, boxY, boxW, boxH);
        c.fillStyle = '#4a3518';
        c.font = '900 13px "Segoe UI", sans-serif';
        c.textAlign = 'center';
        c.fillText(lbl, bx + boxW / 2, boxY + boxH * 0.30);
        c.fillStyle = '#140c04';
        c.font = '900 22px "Segoe UI", sans-serif';
        c.fillText(String(val), bx + boxW / 2, boxY + boxH * 0.72);
      };
      drawBox(6, 'ATK', atkVal);
      drawBox(10 + boxW, 'DEF', defVal);
    }

    let finalCanvas = off;
    if (!isClash && isDef) {
      const rot = document.createElement('canvas');
      rot.width = ch; rot.height = cw;
      const rc = rot.getContext('2d');
      rc.translate(ch / 2, cw / 2);
      rc.rotate(Math.PI / 2);
      rc.drawImage(off, -cw / 2, -ch / 2);
      finalCanvas = rot;
    }

    const tex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, finalCanvas);
    if (texCache.size > 48) {
      const firstKey = texCache.keys().next().value;
      gl.deleteTexture(texCache.get(firstKey));
      texCache.delete(firstKey);
    }
    texCache.set(key, tex);
    return tex;
  }

  function renderLoop(now) {
    const board = document.getElementById('duel-board-grid');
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
      if (p >= 1) {
        activeJobs.splice(i, 1);
        job.resolve();
        continue;
      }
      const r = job.rect;
      const padX = r.width * 0.125;
      const padY = r.height * 0.095;
      const xPx = (r.left - bRect.left) - padX;
      const yPx = (r.top - bRect.top) - padY;
      const wPx = r.width + padX * 2;
      const hPx = r.height + padY * 2;

      const ndcX = (xPx / Math.max(1, bRect.width)) * 2 - 1;
      const ndcY = 1 - ((yPx + hPx) / Math.max(1, bRect.height)) * 2;
      const ndcW = (wPx / Math.max(1, bRect.width)) * 2;
      const ndcH = (hPx / Math.max(1, bRect.height)) * 2;

      gl.bindTexture(gl.TEXTURE_2D, job.tex);
      gl.uniform4f(uRect, ndcX, ndcY, ndcW, ndcH);
      gl.uniform1f(uTime, now * 0.001);
      gl.uniform1f(uProgress, Math.max(0, Math.min(1, p)));
      gl.uniform1i(uMode, job.mode);
      gl.uniform1f(uReverse, job.reverse ? 1.0 : 0.0);
      gl.uniform1f(uSeed, job.seed);
      gl.drawArrays(gl.TRIANGLES, 0, 6);
    }

    if (activeJobs.length > 0) {
      rafId = requestAnimationFrame(renderLoop);
    } else {
      gl.clear(gl.COLOR_BUFFER_BIT);
      rafId = null;
    }
  }

  async function spawn({ targetEl, cardSpec = null, mode = 1, dur = 1200, reverse = false, hideOriginal = false }) {
    if (!targetEl || !initGL()) return;
    const tex = cardSpec ? await getAnimeCardTexture(cardSpec) : dummyTex;
    const rect = targetEl.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    if (hideOriginal) targetEl.style.visibility = 'hidden';
    return new Promise(resolve => {
      activeJobs.push({
        rect, tex, mode,
        dur: Math.max(120, Math.round(dur / speedMult)),
        reverse,
        seed: Math.random() * 40,
        startT: performance.now(),
        resolve
      });
      if (!rafId) rafId = requestAnimationFrame(renderLoop);
    });
  }

  /* ---------- FORBIDDEN MEMORIES CLASH OVERLAY (PRESERVES HOLO / FOIL / GOLD 24K!) ---------- */
  function buildClashCardHtml(card, statVal, isDef, sideTag) {
    const v = card && card._variant ? card._variant : 'normal';
    const finishCls = v !== 'normal' ? `finish-${v} v-${v}` : '';
    let outerFx = '';
    let innerFx = '';
    let imgCls = '';
    if (v === 'holo') {
      innerFx = `<div class="holo-surface-sheen"></div><span class="holo-sparkle" style="top:18%; left:18%;"></span><span class="holo-sparkle" style="top:42%; right:18%; animation-delay:0.6s;"></span>`;
    } else if (v === 'foil') {
      outerFx = `<div class="foil-border-shatter"></div><div class="foil-border-glint"></div>`;
      innerFx = `<div class="foil-full-prism"></div><div class="foil-diagonal-beam"></div><span class="holo-sparkle" style="top:16%; left:18%;"></span><span class="holo-sparkle" style="bottom:32%; right:18%; animation-delay:0.6s;"></span>`;
    } else if (v === 'gold') {
      outerFx = `<div class="gold-border-shatter"></div><div class="gold-border-glint"></div>`;
      innerFx = `<div class="gold-metal-wash"></div><div class="gold-inner-frame"></div><div class="gold-radial-sheen"></div><span class="gold-sparkle" style="top:14%; left:14%;"></span><span class="gold-sparkle" style="top:32%; right:16%; animation-delay:0.45s;"></span><span class="gold-sparkle" style="bottom:28%; left:22%; animation-delay:0.9s;"></span>`;
      imgCls = 'gold-art-grade';
    }
    return `
      <div class="clash-card-wrap">
        <div class="clash-card ${isDef ? 'is-def-mode' : ''} ${finishCls}" style="--mx:50%; --my:42%; --px:50%; --py:50%; --hue:0deg;">
          ${outerFx}
          <div style="position:relative; z-index:5; width:100%; height:100%; display:flex; flex-direction:column; overflow:hidden; border-radius:3px;">
            <img src="${getCardArtUrl(card.id)}" alt="${escapeHtml(card.name)}" class="${imgCls}" />
            <div class="clash-card-info">
              <div class="clash-card-name">${escapeHtml(card.name)}</div>
              <div class="clash-stat-pill ${isDef ? 'def-pill' : ''}">${isDef ? 'DEF' : 'ATK'} ${statVal}</div>
            </div>
            ${innerFx}
          </div>
        </div>
      </div>
      <div style="font-size:8.5px; font-weight:800; letter-spacing:0.08em; color:#cbd5e1;">${sideTag}</div>
    `;
  }

  async function playClash({ attacker, atkVal, defender = null, defVal = 0, defPos = 'ATK', attackerSide = 'plr' }) {
    const overlay = document.getElementById('fm-clash-overlay');
    const stage = document.getElementById('clash-stage');
    const dmgEl = document.getElementById('clash-dmg');
    const subEl = document.getElementById('clash-sub');
    if (!overlay || !stage) return;
    dmgEl.textContent = '';
    dmgEl.style.color = '#f87171';

    if (!defender) {
      subEl.textContent = '⚡ ATAQUE DIRETO!';
      const targetTag = attackerSide === 'plr' ? 'LP DO RIVAL (ABERTO)' : 'SEU LP (ABERTO)';
      stage.innerHTML = `
        <div class="clash-slot enter-left" id="clash-a">${buildClashCardHtml(attacker, atkVal, false, attackerSide === 'plr' ? 'ATACANTE (VOCÊ)' : 'ATACANTE (RIVAL)')}</div>
        <div class="clash-vs">VS</div>
        <div class="clash-slot enter-right" id="clash-d">
          <div class="clash-card-wrap"></div>
          <div style="font-size:8.5px; font-weight:800; letter-spacing:0.08em; color:#fca5a5;">${targetTag}</div>
        </div>
      `;
      overlay.classList.add('open');
      await wait(340);
      sfx.direct();
      if (typeof duelFxShake === 'function') duelFxShake();
      dmgEl.textContent = `-${atkVal} LP`;
      await spawn({ targetEl: document.querySelector('#clash-d .clash-card-wrap'), mode: 2, dur: 440 });
      await wait(300);
      overlay.classList.remove('open');
      return;
    }

    const isDef = defPos === 'DEF';
    subEl.textContent = isDef ? '🛡️ COMBATE CONTRA DEFESA' : '⚔️ CONFRONTO DE MONSTROS';
    stage.innerHTML = `
      <div class="clash-slot enter-left" id="clash-a">${buildClashCardHtml(attacker, atkVal, false, attackerSide === 'plr' ? 'ATACANTE (VOCÊ)' : 'ATACANTE (RIVAL)')}</div>
      <div class="clash-vs">VS</div>
      <div class="clash-slot enter-right" id="clash-d">${buildClashCardHtml(defender, defVal, isDef, attackerSide === 'plr' ? 'DEFENSOR (RIVAL)' : 'DEFENSOR (VOCÊ)')}</div>
    `;
    overlay.classList.add('open');
    await wait(380);

    const aWrap = document.querySelector('#clash-a .clash-card-wrap');
    const dWrap = document.querySelector('#clash-d .clash-card-wrap');

    if (atkVal > defVal) {
      sfx.slash();
      setTimeout(() => sfx.destroy(), Math.round(130 / speedMult));
      if (typeof duelFxShake === 'function') duelFxShake();
      const dmg = isDef ? 0 : (atkVal - defVal);
      if (dmg > 0) {
        dmgEl.textContent = `-${dmg} LP`;
      } else {
        dmgEl.style.color = '#fde047';
        dmgEl.textContent = 'DEFESA QUEBRADA!';
      }
      await spawn({ targetEl: dWrap, cardSpec: { card: defender, atkVal: defVal, defVal, isDef, isClash: true }, mode: 1, dur: 1180, hideOriginal: true });
    } else if (atkVal < defVal) {
      const recoil = defVal - atkVal;
      if (isDef) {
        sfx.slash();
        await spawn({ targetEl: dWrap, mode: 2, dur: 290, reverse: false });
        sfx.slash();
        if (typeof duelFxShake === 'function') duelFxShake();
        const aCard = aWrap.querySelector('.clash-card');
        if (aCard) aCard.classList.add('clash-recoil');
        dmgEl.textContent = `RICOCHETE -${recoil} LP`;
        await spawn({ targetEl: aWrap, mode: 2, dur: 380, reverse: true });
        await wait(260);
      } else {
        sfx.slash();
        setTimeout(() => sfx.destroy(), Math.round(130 / speedMult));
        if (typeof duelFxShake === 'function') duelFxShake();
        dmgEl.textContent = `-${recoil} LP`;
        await spawn({ targetEl: aWrap, cardSpec: { card: attacker, atkVal, defVal: Number(attacker.def) || 0, isDef: false, isClash: true }, mode: 1, dur: 1180, reverse: true, hideOriginal: true });
      }
    } else {
      if (isDef) {
        sfx.slash();
        await spawn({ targetEl: dWrap, mode: 2, dur: 320, reverse: false });
        dmgEl.style.color = '#fde047';
        dmgEl.textContent = 'EMPATE NA DEFESA!';
        await wait(320);
      } else {
        sfx.slash();
        setTimeout(() => sfx.destroy(), Math.round(130 / speedMult));
        if (typeof duelFxShake === 'function') duelFxShake();
        dmgEl.textContent = 'EMPATE! AMBOS DESTRUÍDOS!';
        await Promise.all([
          spawn({ targetEl: aWrap, cardSpec: { card: attacker, atkVal, defVal: Number(attacker.def) || 0, isDef: false, isClash: true }, mode: 1, dur: 1180, reverse: true, hideOriginal: true }),
          spawn({ targetEl: dWrap, cardSpec: { card: defender, atkVal: defVal, defVal, isDef: false, isClash: true }, mode: 1, dur: 1180, hideOriginal: true })
        ]);
      }
    }
    overlay.classList.remove('open');
  }

  /* ---------- BOARD SPELL EFFECTS (DARK HOLE / RAIGEKI / FIRE BURN / STAT ROLL) ---------- */
  async function playDarkHole(card) {
    const board = document.getElementById('duel-board-grid');
    const layer = document.getElementById('duel-fx-layer');
    if (!board || !layer) return;
    const cx = board.clientWidth * 0.5;
    const cy = board.clientHeight * 0.5;
    const artUrl = getCardArtUrl(card ? card.id : 53129443);

    const cardPop = document.createElement('div');
    cardPop.style.cssText = `
      position:absolute; left:50%; top:50%; width:136px; padding:6px; border-radius:7px;
      transform:translate(-50%,-50%) scale(0.35); opacity:0; z-index:75;
      background:linear-gradient(180deg, #065f46, #022c22);
      border:2px solid #34d399; box-shadow:0 0 32px rgba(52,211,153,0.55), 0 16px 36px #000;
      text-align:center;
      transition:transform ${Math.round(300 / speedMult)}ms cubic-bezier(0.18,0.89,0.32,1.15), opacity ${Math.round(260 / speedMult)}ms ease-out;
    `;
    cardPop.innerHTML = `
      <div style="font-size:8.5px; font-weight:900; letter-spacing:0.12em; color:#a7f3d0; margin-bottom:4px;">MAGIA</div>
      <img src="${artUrl}" style="width:100%; aspect-ratio:1/1; object-fit:cover; border:1.5px solid rgba(255,255,255,0.7); display:block;" />
      <div style="font-size:10px; font-weight:900; margin-top:4px; color:#fff;">${escapeHtml(card ? card.name : 'Buraco Negro')}</div>
    `;
    layer.appendChild(cardPop);
    sfx.equip();
    await wait(30);
    cardPop.style.transform = 'translate(-50%,-50%) scale(1.1)';
    cardPop.style.opacity = '1';
    await wait(480);

    const bgArt = document.createElement('div');
    bgArt.style.cssText = `
      position:absolute; inset:0; z-index:1; pointer-events:none;
      background: radial-gradient(circle at 50% 50%, rgba(0,0,0,0.12) 0%, rgba(0,0,0,0.72) 85%),
                  url('${artUrl}') center/cover no-repeat;
      opacity:0; transform:scale(1.18);
      transition:opacity ${Math.round(380 / speedMult)}ms ease-in-out, transform ${Math.round(1200 / speedMult)}ms ease-out;
    `;
    board.insertBefore(bgArt, board.firstChild);

    cardPop.style.transition = `transform ${Math.round(320 / speedMult)}ms ease-in, opacity ${Math.round(280 / speedMult)}ms ease-in`;
    cardPop.style.transform = 'translate(-50%,-50%) scale(1.8)';
    cardPop.style.opacity = '0';
    await wait(40);
    bgArt.style.opacity = '0.92';
    bgArt.style.transform = 'scale(1.0)';
    await wait(300);
    cardPop.remove();

    sfx.darkhole();
    if (typeof duelFxShake === 'function') duelFxShake();

    const bRect = board.getBoundingClientRect();
    const sucked = [];
    ['row-opp-mon', 'row-plr-mon', 'row-opp-st', 'row-plr-st'].forEach(rowId => {
      const row = document.getElementById(rowId);
      if (!row) return;
      Array.from(row.children).forEach(slot => {
        const cEl = slot.querySelector('.ygo-anime-card, .ygo-facedown-back, .field-card-box');
        if (cEl) {
          const r = slot.getBoundingClientRect();
          const dx = cx - (r.left + r.width / 2 - bRect.left);
          const dy = cy - (r.top + r.height / 2 - bRect.top);
          sucked.push({ cEl, dx, dy });
        }
      });
    });
    const fieldEl = document.getElementById('duel-shared-field');
    const fieldImg = fieldEl ? fieldEl.querySelector('img') : null;
    if (fieldImg) {
      const r = fieldEl.getBoundingClientRect();
      sucked.push({ cEl: fieldImg, dx: cx - (r.left + r.width / 2 - bRect.left), dy: cy - (r.top + r.height / 2 - bRect.top) });
    }

    const suckMs = Math.round(720 / speedMult);
    sucked.forEach(({ cEl, dx, dy }) => {
      cEl.style.zIndex = '45';
      cEl.style.transition = `transform ${suckMs}ms cubic-bezier(0.55,0.05,0.85,0.25), opacity ${suckMs}ms ease-in, filter ${suckMs}ms ease-in`;
      cEl.style.transform = `translate(${dx.toFixed(1)}px, ${dy.toFixed(1)}px) rotate(420deg) scale(0.04)`;
      cEl.style.opacity = '0';
      cEl.style.filter = 'brightness(0.25) contrast(1.6)';
    });

    await wait(760);
    bgArt.style.transition = `opacity ${Math.round(340 / speedMult)}ms ease-out`;
    bgArt.style.opacity = '0';
    await wait(360);
    bgArt.remove();
  }

  async function destroyRowSlots(rowId, slotsData, mode = 3, dur = 1050) {
    const row = document.getElementById(rowId);
    if (!row) return;
    const jobs = [];
    slotsData.forEach(({ idx, mon }) => {
      const slotEl = row.children[idx];
      const cEl = slotEl && slotEl.querySelector('.ygo-anime-card');
      if (cEl && mon && mon.card) {
        const side = rowId === 'row-plr-mon' ? 'plr' : 'opp';
        const atkVal = typeof getDynamicAtk === 'function' ? getDynamicAtk(mon, side) : (Number(mon.card.atk) || 0);
        const defVal = typeof getDynamicDef === 'function' ? getDynamicDef(mon) : (Number(mon.card.def) || 0);
        jobs.push(spawn({
          targetEl: cEl,
          cardSpec: { card: mon.card, atkVal, defVal, isDef: mon.pos === 'DEF', isClash: false },
          mode, dur, hideOriginal: true
        }));
      }
    });
    if (jobs.length) {
      if (mode === 4) sfx.thunder();
      else sfx.fire();
      if (typeof duelFxShake === 'function') duelFxShake();
      await Promise.all(jobs);
    }
  }

  async function animateStatCount(rowId, slotIdx, fromAtk, toAtk, fromDef = null, toDef = null) {
    const row = document.getElementById(rowId);
    if (!row || !row.children[slotIdx]) return;
    const vals = row.children[slotIdx].querySelectorAll('.ygo-stat-box, .ygo-stat-val');
    const atkEl = vals[0];
    const defEl = vals[1];
    const steps = 14;
    const stepMs = Math.max(16, Math.round(30 / speedMult));
    for (let i = 1; i <= steps; i++) {
      const p = i / steps;
      if (atkEl && fromAtk !== toAtk) {
        atkEl.textContent = Math.round(fromAtk + (toAtk - fromAtk) * p);
        atkEl.style.color = toAtk > fromAtk ? '#15803d' : '#b91c1c';
        atkEl.style.transform = i < steps ? 'scale(1.22)' : 'scale(1)';
      }
      if (defEl && fromDef !== null && toDef !== null && fromDef !== toDef) {
        defEl.textContent = Math.round(fromDef + (toDef - fromDef) * p);
        defEl.style.color = toDef > fromDef ? '#15803d' : '#b91c1c';
      }
      if (i % 3 === 1) sfx.lpTick();
      await new Promise(r => setTimeout(r, stepMs));
    }
  }

  return {
    wait,
    sfx,
    spawn,
    playClash,
    playDarkHole,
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
