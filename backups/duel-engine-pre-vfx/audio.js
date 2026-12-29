'use strict';

/* ==================== AUDIO & BGM ENGINE (READY FOR CUSTOM TRACKS) ==================== */
/**
 * Para adicionar músicas e efeitos sonoros ao jogo, basta colocar os arquivos .mp3 em:
 *   www/assets/audio/
 * com os nomes abaixo (BGM_TRACKS e SFX_TRACKS).
 * - Se um arquivo de música (BGM) não existir, ignora silenciosamente sem erro.
 * - Se um arquivo de SFX não existir, cai automaticamente no som sintetizado via Web Audio.
 */
const BGM_TRACKS = {
  title:    'assets/audio/bgm-title.mp3',
  city:     'assets/audio/bgm-city.mp3',
  shop:     'assets/audio/bgm-shop.mp3',
  club:     'assets/audio/bgm-cafe.mp3',
  stadium:  'assets/audio/bgm-arena.mp3',
  museum:     'assets/audio/bgm-museum.mp3',
  deck:       'assets/audio/bgm-deck.mp3',
  duel:       'assets/audio/bgm-duel.mp3',
  duelBoss:   'assets/audio/bgm-duel-boss.mp3',
  resultWin:  'assets/audio/bgm-victory.mp3',
  resultLoss: 'assets/audio/bgm-defeat.mp3'
};

const SFX_TRACKS = {
  turn:    'assets/audio/sfx-turn.mp3',
  draw:    'assets/audio/sfx-draw.mp3',
  summon:  'assets/audio/sfx-summon.mp3',
  set:     'assets/audio/sfx-set.mp3',
  flip:    'assets/audio/sfx-flip.mp3',
  attack:  'assets/audio/sfx-attack.mp3',
  direct:  'assets/audio/sfx-direct.mp3',
  destroy: 'assets/audio/sfx-destroy.mp3',
  spell:   'assets/audio/sfx-spell.mp3',
  equip:   'assets/audio/sfx-equip.mp3',
  trap:    'assets/audio/sfx-trap.mp3',
  coin:    'assets/audio/sfx-coin.mp3',
  lp:      'assets/audio/sfx-lp.mp3',
  victory:   'assets/audio/sfx-victory.mp3',
  defeat:    'assets/audio/sfx-defeat.mp3',
  rankStamp: 'assets/audio/sfx-rank-stamp.mp3',
  cardDrop:  'assets/audio/sfx-card-drop.mp3'
};

const AudioEngine = (() => {
  let currentTrackKey = null;
  let bgmEl = null;
  let jingleEl = null;
  let unlocked = false;
  let sfxMuted = false;
  const missingTracks = new Set();
  const missingSfx = new Set();
  const sfxTemplates = new Map();

  function getSettings() {
    const s = (typeof state !== 'undefined' && state && state.settings) ? state.settings : null;
    return {
      musicVol: s && Number.isFinite(Number(s.musicVol)) ? Math.max(0, Math.min(100, Number(s.musicVol))) : 65,
      sfxVol: s && Number.isFinite(Number(s.sfxVol)) ? Math.max(0, Math.min(100, Number(s.sfxVol))) : 80,
      vibration: s ? Boolean(s.vibration !== false) : true,
      lang: (s && s.lang) ? String(s.lang) : 'pt-BR'
    };
  }

  function applyMusicVolume() {
    const { musicVol } = getSettings();
    const vol = Math.max(0, Math.min(1, musicVol / 100));
    if (jingleEl) {
      jingleEl.volume = vol;
      if (musicVol <= 0) {
        try { jingleEl.pause(); } catch (e) {}
      }
    }
    if (!bgmEl) return;
    bgmEl.volume = vol;
    if (musicVol <= 0) {
      try { bgmEl.pause(); } catch (e) {}
    } else if (unlocked && !jingleEl && currentTrackKey && !missingTracks.has(currentTrackKey) && bgmEl.paused) {
      bgmEl.play().catch(() => {});
    }
  }

  function stopJingle() {
    if (!jingleEl) return;
    try {
      jingleEl.onended = null;
      jingleEl.onerror = null;
      jingleEl.pause();
      jingleEl.currentTime = 0;
    } catch (e) {}
    jingleEl = null;
  }

  function ensureBgmElement() {
    if (bgmEl) return bgmEl;
    bgmEl = new Audio();
    bgmEl.loop = true;
    bgmEl.preload = 'none';
    bgmEl.addEventListener('error', () => {
      if (currentTrackKey) missingTracks.add(currentTrackKey);
    });
    return bgmEl;
  }

  function playTrack(trackKey) {
    if (!trackKey || !BGM_TRACKS[trackKey]) return;
    stopJingle();
    if (currentTrackKey === trackKey && bgmEl && !bgmEl.paused) return;
    currentTrackKey = trackKey;
    if (missingTracks.has(trackKey)) return;

    const { musicVol } = getSettings();
    const el = ensureBgmElement();
    const src = BGM_TRACKS[trackKey];
    if (!el.src || !el.src.endsWith(src)) {
      el.src = src;
    }
    el.volume = Math.max(0, Math.min(1, musicVol / 100));
    if (unlocked && musicVol > 0) {
      el.play().catch(() => {});
    }
  }

  function playResultAudio(didWin, fallbackFn) {
    stopJingle();
    stopMusic();
    currentTrackKey = null;

    const { musicVol } = getSettings();
    if (!unlocked || musicVol <= 0) return;

    const jingleKey = didWin ? 'victory' : 'defeat';
    const src = SFX_TRACKS[jingleKey];
    const startLoopIfOpen = () => {
      if (!didWin) return;
      const ov = document.getElementById('duel-result-overlay');
      if (ov && ov.classList.contains('open')) {
        playTrack('resultWin');
      }
    };

    if (!src || missingSfx.has(jingleKey)) {
      if (typeof fallbackFn === 'function') fallbackFn();
      startLoopIfOpen();
      return;
    }

    let handled = false;
    const onFail = () => {
      if (handled) return;
      handled = true;
      missingSfx.add(jingleKey);
      stopJingle();
      if (typeof fallbackFn === 'function') fallbackFn();
      startLoopIfOpen();
    };

    const el = new Audio(src);
    el.loop = false;
    el.volume = Math.max(0, Math.min(1, musicVol / 100));
    el.onended = () => {
      if (jingleEl === el) jingleEl = null;
      startLoopIfOpen();
    };
    el.onerror = onFail;
    jingleEl = el;
    el.play().catch((err) => {
      if (err && err.name === 'AbortError') return;
      if (el.error) onFail();
    });
  }

  function resumeContextTrack() {
    const interior = (typeof activeModernInterior !== 'undefined' && activeModernInterior && BGM_TRACKS[activeModernInterior])
      ? activeModernInterior
      : 'city';
    playTrack(interior);
  }

  function stopMusic() {
    stopJingle();
    if (bgmEl) {
      try { bgmEl.pause(); } catch (e) {}
    }
  }

  function unlock() {
    if (unlocked) return;
    unlocked = true;
    applyMusicVolume();
    if (currentTrackKey && !missingTracks.has(currentTrackKey)) {
      playTrack(currentTrackKey);
    }
  }

  function vibrate(pattern = 20) {
    const { vibration } = getSettings();
    if (!vibration) return;
    if (navigator && typeof navigator.vibrate === 'function') {
      try { navigator.vibrate(pattern); } catch (e) {}
    }
  }

  function getSfxGain() {
    return getSettings().sfxVol / 100;
  }

  function setSfxMuted(flag) {
    sfxMuted = Boolean(flag);
  }

  function isSfxMuted() {
    return sfxMuted;
  }

  function playSfx(key, fallbackFn) {
    const vol = Math.max(0, Math.min(1, getSfxGain()));
    if (sfxMuted || vol <= 0) return;

    const src = key && SFX_TRACKS[key];
    if (!src || missingSfx.has(key)) {
      if (typeof fallbackFn === 'function') fallbackFn();
      return;
    }

    let fellBack = false;
    const triggerFallback = () => {
      if (fellBack) return;
      fellBack = true;
      missingSfx.add(key);
      sfxTemplates.delete(key);
      if (typeof fallbackFn === 'function') fallbackFn();
    };

    try {
      let tpl = sfxTemplates.get(key);
      let el;
      if (tpl && tpl.readyState >= 2) {
        el = tpl.cloneNode();
      } else {
        tpl = new Audio(src);
        tpl.preload = 'auto';
        tpl.addEventListener('error', triggerFallback, { once: true });
        sfxTemplates.set(key, tpl);
        el = tpl;
      }
      el.volume = vol;
      el.addEventListener('error', triggerFallback, { once: true });
      const p = el.play();
      if (p && typeof p.catch === 'function') {
        p.catch((err) => {
          if (err && err.name === 'AbortError') return;
          if (el.error) triggerFallback();
        });
      }
    } catch (e) {
      triggerFallback();
    }
  }

  // Unlock Web Audio / HTML5 Audio on first user gesture
  ['pointerdown', 'keydown', 'touchstart'].forEach(ev => {
    window.addEventListener(ev, unlock, { once: true, passive: true });
  });

  // Pause music cleanly when tab/app goes to background
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      if (bgmEl) { try { bgmEl.pause(); } catch (e) {} }
      if (jingleEl) { try { jingleEl.pause(); } catch (e) {} }
    } else {
      if (jingleEl && getSettings().musicVol > 0 && unlocked) {
        jingleEl.play().catch(() => {});
      }
      applyMusicVolume();
    }
  });

  return {
    playTrack,
    playResultAudio,
    stopJingle,
    resumeContextTrack,
    stopMusic,
    applyMusicVolume,
    vibrate,
    getSfxGain,
    setSfxMuted,
    isSfxMuted,
    playSfx,
    getSettings,
    tracks: BGM_TRACKS,
    sfxTracks: SFX_TRACKS
  };
})();
