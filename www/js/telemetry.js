'use strict';

/* ============================================================================
   TELEMETRY.JS — LOGS PERSISTENTES DE USUÁRIO & REPLAY DE DUELOS POR DUEL_ID
   Salva localmente em chaves separadas do SAVE_KEY (nunca apaga no Reset!)
   e envia 1 registro completo por duelo para `user_logs` no Supabase.
   ============================================================================ */
const TELEMETRY_LOG_KEY = 'ygo_tcg_telemetry_logs_v1';
const TELEMETRY_DUELS_KEY = 'ygo_tcg_duel_replays_v1';
const TELEMETRY_DEVICE_KEY = 'ygo_tcg_device_id_v1';
const TELEMETRY_MAX_LOCAL = 300;
const TELEMETRY_MAX_DUELS = 40;

let _activeDuelReplay = null;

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

function getTelemetryUserTag() {
  try {
    if (typeof state !== 'undefined' && state && state.userTag) return String(state.userTag).slice(0, 60);
    if (typeof authSession !== 'undefined' && authSession && authSession.user) return String(authSession.user.email || 'Jogador').slice(0, 60);
  } catch (e) {}
  return 'Visitante';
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

function getDuelReplays() {
  try {
    const raw = localStorage.getItem(TELEMETRY_DUELS_KEY);
    const arr = raw ? JSON.parse(raw) : [];
    return Array.isArray(arr) ? arr : [];
  } catch (e) {
    return [];
  }
}

function _saveDuelReplayLocal(replay) {
  try {
    const list = getDuelReplays();
    const idx = list.findIndex(r => r && r.duel_id === replay.duel_id);
    if (idx !== -1) list[idx] = replay;
    else list.push(replay);
    if (list.length > TELEMETRY_MAX_DUELS) {
      list.splice(0, list.length - TELEMETRY_MAX_DUELS);
    }
    localStorage.setItem(TELEMETRY_DUELS_KEY, JSON.stringify(list));
  } catch (e) {}
}

function _pushToSupabaseLogs(eventType, payload) {
  try {
    if (typeof getSupabaseClient !== 'function') return;
    const sb = getSupabaseClient();
    if (!sb || typeof sb.from !== 'function') return;
    sb.from('user_logs').insert({
      device_id: getTelemetryDeviceId(),
      user_tag: getTelemetryUserTag(),
      event_type: String(eventType || 'unknown').slice(0, 48),
      payload: payload || {}
    }).then(() => {}).catch(() => {});
  } catch (e) {}
}

function logUserEvent(eventType, data = {}) {
  try {
    const entry = {
      ts: new Date().toISOString(),
      device_id: getTelemetryDeviceId(),
      user_tag: getTelemetryUserTag(),
      event_type: String(eventType || 'unknown').slice(0, 48),
      payload: data || {}
    };

    const logs = getUserLogs();
    logs.push(entry);
    if (logs.length > TELEMETRY_MAX_LOCAL) {
      logs.splice(0, logs.length - TELEMETRY_MAX_LOCAL);
    }
    localStorage.setItem(TELEMETRY_LOG_KEY, JSON.stringify(logs));
    _pushToSupabaseLogs(entry.event_type, entry.payload);
  } catch (e) {}
}

function startDuelTelemetry(meta = {}) {
  try {
    const duelId = 'duel_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 6);
    _activeDuelReplay = {
      duel_id: duelId,
      started_at: new Date().toISOString(),
      ended_at: null,
      device_id: getTelemetryDeviceId(),
      user_tag: getTelemetryUserTag(),
      mode: meta.mode || 'campaign',
      opp: meta.opp || 'Oponente',
      boss_id: meta.bossId !== undefined ? meta.bossId : null,
      deck_power: Number(meta.deckPower) || 0,
      start_lp: { plr: Number(meta.plrStartLP) || 8000, opp: Number(meta.oppStartLP) || 8000 },
      final_lp: { plr: Number(meta.plrStartLP) || 8000, opp: Number(meta.oppStartLP) || 8000 },
      turns: 1,
      result: 'in_progress',
      actions: []
    };
    _saveDuelReplayLocal(_activeDuelReplay);
    return duelId;
  } catch (e) {
    return null;
  }
}

function recordDuelAction(side, act, detail = {}) {
  try {
    if (!_activeDuelReplay) return;
    const turnNum = (typeof duel !== 'undefined' && duel && duel.turn) ? duel.turn : _activeDuelReplay.turns;
    const plrLP = (typeof duel !== 'undefined' && duel) ? duel.plrLP : _activeDuelReplay.final_lp.plr;
    const oppLP = (typeof duel !== 'undefined' && duel) ? duel.oppLP : _activeDuelReplay.final_lp.opp;
    _activeDuelReplay.turns = turnNum;
    _activeDuelReplay.final_lp = { plr: plrLP, opp: oppLP };

    const entry = {
      seq: _activeDuelReplay.actions.length + 1,
      t: turnNum,
      s: side || 'sys',
      act: String(act || 'event'),
      lp: [plrLP, oppLP],
      ...detail
    };
    // Cap at 220 actions per duel to keep JSON lean
    if (_activeDuelReplay.actions.length < 220) {
      _activeDuelReplay.actions.push(entry);
    }
    _saveDuelReplayLocal(_activeDuelReplay);
  } catch (e) {}
}

function finishDuelTelemetry(result, extra = {}) {
  try {
    if (!_activeDuelReplay) return;
    _activeDuelReplay.ended_at = new Date().toISOString();
    _activeDuelReplay.result = result || 'unknown';
    if (typeof duel !== 'undefined' && duel) {
      _activeDuelReplay.turns = duel.turn || _activeDuelReplay.turns;
      _activeDuelReplay.final_lp = { plr: duel.plrLP, opp: duel.oppLP };
    }
    if (extra && extra.endReason) _activeDuelReplay.end_reason = extra.endReason;
    _saveDuelReplayLocal(_activeDuelReplay);

    // Send 1 complete replay row to Supabase `user_logs`
    _pushToSupabaseLogs('duel_replay', {
      ..._activeDuelReplay,
      action_count: _activeDuelReplay.actions.length
    });
    _activeDuelReplay = null;
  } catch (e) {}
}

function exportUserLogs() {
  try {
    const bundle = {
      exported_at: new Date().toISOString(),
      device_id: getTelemetryDeviceId(),
      events: getUserLogs(),
      duel_replays: getDuelReplays()
    };
    const blob = new Blob([JSON.stringify(bundle, null, 2)], { type: 'application/json' });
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

// Automatic capture of uncaught JS errors & Promise rejections (with active duel_id + last 8 actions!)
window.addEventListener('error', (ev) => {
  const duelSnap = _activeDuelReplay
    ? {
        duel_id: _activeDuelReplay.duel_id,
        mode: _activeDuelReplay.mode,
        opp: _activeDuelReplay.opp,
        turn: _activeDuelReplay.turns,
        lp: _activeDuelReplay.final_lp,
        last_actions: _activeDuelReplay.actions.slice(-8)
      }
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
  logUserEvent('js_rejection', {
    message: String(reason).slice(0, 240),
    duel_id: _activeDuelReplay ? _activeDuelReplay.duel_id : null
  });
});
