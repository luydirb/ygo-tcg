'use strict';

/* ==================== AUDIO & BGM ENGINE (READY FOR CUSTOM TRACKS) ==================== */
/**
 * Para adicionar músicas ao jogo, basta colocar os arquivos .mp3 (ou .ogg) em:
 *   www/assets/audio/
 * com os nomes abaixo (ou alterar os caminhos em BGM_TRACKS).
 * Se um arquivo ainda não existir, o motor ignora silenciosamente sem erro.
 */
const BGM_TRACKS = {
  title:    'assets/audio/bgm-title.mp3',
  city:     'assets/audio/bgm-city.mp3',
  shop:     'assets/audio/bgm-shop.mp3',
  club:     'assets/audio/bgm-cafe.mp3',
  stadium:  'assets/audio/bgm-arena.mp3',
  museum:   'assets/audio/bgm-museum.mp3',
  duel:     'assets/audio/bgm-duel.mp3',
  duelBoss: 'assets/audio/bgm-duel-boss.mp3'
};

const AudioEngine = (() => {
  let currentTrackKey = null;
  let bgmEl = null;
  let unlocked = false;
  const missingTracks = new Set();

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
    if (!bgmEl) return;
    const { musicVol } = getSettings();
    bgmEl.volume = Math.max(0, Math.min(1, musicVol / 100));
    if (musicVol <= 0) {
      try { bgmEl.pause(); } catch (e) {}
    } else if (unlocked && currentTrackKey && !missingTracks.has(currentTrackKey) && bgmEl.paused) {
      bgmEl.play().catch(() => {});
    }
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

  function stopMusic() {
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

  // Unlock Web Audio / HTML5 Audio on first user gesture
  ['pointerdown', 'keydown', 'touchstart'].forEach(ev => {
    window.addEventListener(ev, unlock, { once: true, passive: true });
  });

  // Pause music cleanly when tab/app goes to background
  document.addEventListener('visibilitychange', () => {
    if (!bgmEl) return;
    if (document.hidden) {
      try { bgmEl.pause(); } catch (e) {}
    } else {
      applyMusicVolume();
    }
  });

  return {
    playTrack,
    stopMusic,
    applyMusicVolume,
    vibrate,
    getSfxGain,
    getSettings,
    tracks: BGM_TRACKS
  };
})();
