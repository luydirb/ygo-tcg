'use strict';

/* ============================================================================
   TELEMETRY.JS — LOGS PERSISTENTES DE USUÁRIO & BATALHAS (PRESERVADOS NO RESET)
   Salva localmente em chave separada do SAVE_KEY e envia opcionalmente ao Supabase.
   ============================================================================ */
const TELEMETRY_LOG_KEY = 'ygo_tcg_telemetry_logs_v1';
const TELEMETRY_DEVICE_KEY = 'ygo_tcg_device_id_v1';
const TELEMETRY_MAX_LOCAL = 300;

function getTelemetryDeviceId() {
  try {
    let id = localStorage.getItem(TELEMETRY_DEVICE_KEY);
    if (!id) {
      id = 'dev_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 8);
      localStorage.setItem(TELEMETRY_DEVICE_KEY, id);
    }
    return id;
  } catch (e) {
    return 'dev_ephemeral';
  }
}

function getUserLogs() {
  try {
    const raw = localStorage.getItem(TELEMETRY_LOG_KEY);
    const arr = raw ? JSON.parse(raw) : [];
    return Array.isArray(arr) ? arr : [];
  } catch (e) {
    return [];
  }
}

function logUserEvent(eventType, data = {}) {
  try {
    const userTag = (typeof state !== 'undefined' && state && state.userTag)
      ? state.userTag
      : (typeof authSession !== 'undefined' && authSession && authSession.user ? authSession.user.email : 'Visitante');
    const entry = {
      ts: new Date().toISOString(),
      device_id: getTelemetryDeviceId(),
      user_tag: String(userTag || 'Visitante').slice(0, 60),
      event_type: String(eventType || 'unknown').slice(0, 48),
      payload: data || {}
    };

    // 1. Persist locally in dedicated key (NEVER wiped by Reset Progress!)
    const logs = getUserLogs();
    logs.push(entry);
    if (logs.length > TELEMETRY_MAX_LOCAL) {
      logs.splice(0, logs.length - TELEMETRY_MAX_LOCAL);
    }
    localStorage.setItem(TELEMETRY_LOG_KEY, JSON.stringify(logs));

    // 2. Best-effort async push to Supabase table `user_logs` (silent fallback if offline/no table)
    if (typeof getSupabaseClient === 'function') {
      const sb = getSupabaseClient();
      if (sb && typeof sb.from === 'function') {
        sb.from('user_logs').insert({
          device_id: entry.device_id,
          user_tag: entry.user_tag,
          event_type: entry.event_type,
          payload: entry.payload
        }).then(() => {}).catch(() => {});
      }
    }
  } catch (e) {
    // Telemetry must never break gameplay
  }
}

function exportUserLogs() {
  try {
    const logs = getUserLogs();
    const blob = new Blob([JSON.stringify(logs, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `ygo-tcg-logs-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  } catch (e) {}
}

// Automatic capture of uncaught JS errors & Promise rejections (with active duel snapshot!)
window.addEventListener('error', (ev) => {
  const duelSnap = (typeof duel !== 'undefined' && duel)
    ? { mode: duel.mode, opp: duel.oppName, turn: duel.turn, plrLP: duel.plrLP, oppLP: duel.oppLP }
    : null;
  logUserEvent('js_error', {
    message: String(ev.message || 'Error').slice(0, 240),
    file: String(ev.filename || '').split('/').pop(),
    line: ev.lineno || 0,
    duel: duelSnap
  });
});

window.addEventListener('unhandledrejection', (ev) => {
  const reason = ev && ev.reason ? (ev.reason.message || String(ev.reason)) : 'Promise rejected';
  logUserEvent('js_rejection', { message: String(reason).slice(0, 240) });
});
