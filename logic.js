// Tuổi Gì Chè Nấy — deterministic core: shake the fortune cylinder until a stick falls, then a timed
// attack burst on Chúa Tể Chất Bảo Quản. Runs in the browser and in the studio simulator.
// Contract: six exports + referenceRoute + summarize; state.players[selfId] has x/z/connected.
export const meta = { minPlayers: 1, maxPlayers: 1, tickRate: 30, serverTick: true };

export const config = {
  W: 9, H: 16,
  shakeTarget: 100,          // meter to fill before a stick drops
  shakeDecay: 0.45,          // meter lost per idle tick (idle never fills it)
  shakeMaxPower: 14,         // biggest single shake impulse
  shakeTimeout: 30 * 30,     // 30 s of no stick → loss (idle must lose)
  attackTicks: 30 * 15,      // 15 s slingshot fight
  hitBase: 0.22,             // % boss HP per hit (slingshot shots are slower than taps)
  comboStep: 0.02,           // extra % per combo level
  comboMax: 24,
  comboGap: 40,              // ticks between hits before combo breaks
  hitCooldown: 2,            // ticks between counted hits (anti-autoclicker)
  targetHits: 5,             // minimum hits for a "win"; idle in attack never reaches it
};

function newPlayer(id) { return { id, x: config.W / 2, z: config.H / 2, connected: true }; }

export function setup(ctx, players) {
  const id = players[0] ?? 'player-1';
  return { selfId: id, players: { [id]: newPlayer(id) }, events: [], serial: 0, phase: 'shake', result: null,
    meter: 0, shakes: 0, hits: 0, combo: 0, maxCombo: 0, damage: 0, lastHit: -99, score: 0, best: 0,
    tick: ctx.tick, startTick: ctx.tick, attackStart: 0, objects: [] };
}

export function validateAction(state, playerId, action, ctx) {
  if (!action || typeof action !== 'object' || !state.players[playerId]) return false;
  if (action.type === 'restart') return !!state.result;
  if (state.result) return false;
  if (action.type === 'shake') return state.phase === 'shake' && Number.isFinite(action.power) && action.power >= 0 && action.power <= config.shakeMaxPower;
  if (action.type === 'hit') return state.phase === 'attack' && ctx.tick - state.lastHit >= config.hitCooldown;
  return false;
}

function event(state, kind, extra = {}) { state.events.push({ id: ++state.serial, kind, tick: state.tick, ...extra }); if (state.events.length > 40) state.events.shift(); }

export function applyAction(state, playerId, action, ctx) {
  if (playerId === null && action.type === 'membership') { const p = state.players[action.player]; if (p) p.connected = action.connected; return state; }
  if (playerId !== null) {
    if (!validateAction(state, playerId, action, ctx)) return state;
    if (action.type === 'restart') { const s = setup(ctx, [playerId]); s.best = Math.max(state.best, state.score); return s; }
    if (action.type === 'shake') {
      state.meter = Math.min(config.shakeTarget, state.meter + action.power); state.shakes++;
      event(state, 'rattle', { power: action.power, meter: state.meter });
      if (state.meter >= config.shakeTarget) { state.phase = 'attack'; state.attackStart = ctx.tick; event(state, 'drawn'); }
    }
    if (action.type === 'hit') {
      state.combo = ctx.tick - state.lastHit <= config.comboGap ? Math.min(config.comboMax, state.combo + 1) : 1;
      state.maxCombo = Math.max(state.maxCombo, state.combo); state.lastHit = ctx.tick; state.hits++;
      const dmg = config.hitBase + state.combo * config.comboStep; state.damage += dmg; state.score = state.hits;
      event(state, 'hit', { dmg, combo: state.combo, x: Number(action.x) || 0.5, y: Number(action.y) || 0.4 });
    }
    return state;
  }
  if (action.type !== 'tick' || state.result) return state;
  state.tick = ctx.tick;
  if (state.phase === 'shake') {
    state.meter = Math.max(0, state.meter - config.shakeDecay);
    if (ctx.tick - state.startTick >= config.shakeTimeout) { state.result = 'loss'; state.phase = 'loss'; event(state, 'timeout'); }
  } else if (state.phase === 'attack') {
    if (state.combo && ctx.tick - state.lastHit > config.comboGap) { state.combo = 0; event(state, 'comboBreak'); }
    if (ctx.tick - state.attackStart >= config.attackTicks) {
      const ok = state.hits >= config.targetHits; state.result = ok ? 'win' : 'loss'; state.phase = state.result;
      event(state, ok ? 'win' : 'loss', { damage: state.damage, hits: state.hits });
    }
  }
  return state;
}

export function isGameOver(state) { return { over: !!state.result, winners: state.result === 'win' ? [state.selfId] : [] }; }
export function viewFor(state) { return { ...state, rules: config, tickRate: meta.tickRate }; }

// Competent player: shakes hard every few ticks, then taps steadily to keep the combo alive.
export function pilot(state, tick) {
  if (state.phase === 'shake') return tick % 3 === 0 ? { type: 'shake', power: 12 } : null;
  if (state.phase === 'attack') return tick % 4 === 0 ? { type: 'hit', x: 0.5, y: 0.35 } : null;
  return null;
}
export function referenceRoute() {
  const ctx = { tick: 0, now: 0 }; let s = setup(ctx, ['player-1']); const route = [];
  for (let tick = 1; tick <= 3000 && !s.result; tick++) {
    ctx.tick = tick; const a = pilot(s, tick);
    if (a) { route.push({ fromTick: tick, toTick: tick, action: a }); s = applyAction(s, s.selfId, a, ctx); }
    s = applyAction(s, null, { type: 'tick' }, ctx);
  }
  return route.slice(0, 1000);
}
export function summarize(state) {
  return { phase: state.result ?? state.phase, score: state.score, meter: Math.round(state.meter), hits: state.hits, maxCombo: state.maxCombo, damage: +state.damage.toFixed(2), tick: state.tick };
}
