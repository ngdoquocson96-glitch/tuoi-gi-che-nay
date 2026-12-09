// TUỔI GÌ CHÈ NẤY — HAMICHEE Tết Đinh Mùi 2027.
// Backdrop/props art is Gemini-generated (assets/*.webp); the cast is real-time 3D (chars3d.js); voices = Gemini TTS; SFX = real samples.
import * as THREE from './three.module.min.js';
import { createVfxDirector, VfxPreset, ParticleBlending, ParticleAppearance, EmitterShape } from './VfxKit.js';
import { createRadialGradientTexture } from './VisualKit.js';
import { SafeAudioKit } from './SafeAudioKit.js';
import * as L from './logic.js';
import { createPour } from './pour3d.js';
import { createPost } from './post.js';
import { makeLantern3D, makeMaiBranch, makeFallingMai } from './props3d.js';
import { upgradeToon } from './glbtoon.js';
import { makeChongDac, makeVoChe, makeChuaTe, makeTube, makeSlingshot, makeSeed, makeShards } from './chars3d.js';
import C from './content.js';

// ---------------------------------------------------------------- config
const CFG = {
  dailyLimit: true,            // one fortune per person per day (?debug=1 bypasses)
  bossCapPerDay: 20,           // max % HP a single day's attack can remove
  goldChance: 1,               // % chance of the cosmetic "Quẻ Hoàng Kim"
  prayMs: 2200,
  offerEnabled: false,         // voucher wiring stays off until the cashier backend is ready
  publicUrl: 'https://ngdoquocson96-glitch.github.io/tuoi-gi-che-nay/',
};
const IN_APP = /FBAN|FBAV|FB_IAB|Zalo|Instagram|Messenger|Line\//i.test(navigator.userAgent);
const PUBLIC_URL = /^https?:$/.test(location.protocol) && !location.pathname.includes('/api/games/') ? location.origin + location.pathname : CFG.publicUrl;
const Q = new URLSearchParams(location.search);
const DEBUG = Q.has('debug');
const $ = id => document.getElementById(id);
const GIAP = ['ty', 'suu', 'dan', 'mao', 'thin', 'ty2', 'ngo', 'mui', 'than', 'dau', 'tuat', 'hoi'];
const GIAP_EMOJI = ['🐭', '🐮', '🐯', '🐱', '🐲', '🐍', '🐴', '🐐', '🐵', '🐓', '🐶', '🐷'];
const EL = ['Kim', 'Hỏa', 'Mộc', 'Thổ', 'Kim', 'Hỏa', 'Thủy', 'Thổ', 'Kim', 'Mộc', 'Thủy', 'Thổ', 'Hỏa', 'Mộc', 'Thủy', 'Kim', 'Hỏa', 'Mộc', 'Thổ', 'Kim', 'Hỏa', 'Thủy', 'Thổ', 'Kim', 'Mộc', 'Thủy', 'Thổ', 'Hỏa', 'Mộc', 'Thủy'];
const NAP = ['Hải Trung Kim', 'Lư Trung Hỏa', 'Đại Lâm Mộc', 'Lộ Bàng Thổ', 'Kiếm Phong Kim', 'Sơn Đầu Hỏa', 'Giản Hạ Thủy', 'Thành Đầu Thổ', 'Bạch Lạp Kim', 'Dương Liễu Mộc', 'Tuyền Trung Thủy', 'Ốc Thượng Thổ', 'Tích Lịch Hỏa', 'Tùng Bách Mộc', 'Trường Lưu Thủy', 'Sa Trung Kim', 'Sơn Hạ Hỏa', 'Bình Địa Mộc', 'Bích Thượng Thổ', 'Kim Bạch Kim', 'Phú Đăng Hỏa', 'Thiên Hà Thủy', 'Đại Trạch Thổ', 'Thoa Xuyến Kim', 'Tang Đố Mộc', 'Đại Khê Thủy', 'Sa Trung Thổ', 'Thiên Thượng Hỏa', 'Thạch Lựu Mộc', 'Đại Hải Thủy'];
const EL_KEY = { 'Kim': 'kim', 'Mộc': 'moc', 'Thủy': 'thuy', 'Hỏa': 'hoa', 'Thổ': 'tho' };
const TOPICS = [['tailoc', '💰'], ['tinhduyen', '💘'], ['congviec', '💼'], ['suckhoe', '💪'], ['hochanh', '📚']];
const MENH_COLORS = { kim: ['#fff6d6', '#ffd56b'], moc: ['#b8ff9a', '#3fd14a'], thuy: ['#9fd8ff', '#3a7bff'], hoa: ['#ffb08a', '#ff3b2a'], tho: ['#ffe08a', '#d08a1c'] };

const mod = (a, n) => ((a % n) + n) % n;
const lerp = (a, b, t) => a + (b - a) * t;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const rnd = (a, b) => a + Math.random() * (b - a);
const pick = arr => arr[Math.floor(Math.random() * arr.length)];
function hash(str) { let h = 2166136261; for (const ch of String(str)) { h ^= ch.codePointAt(0); h = Math.imul(h, 16777619); } return h >>> 0; }
function today() { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; }
const norm = s => String(s || '').trim().toLowerCase().normalize('NFC').replace(/\s+/g, ' ');
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const fill = (tpl, vars) => String(tpl).replace(/\{(\w+)\}/g, (_, k) => vars[k] ?? '');
const memStore = new Map(); // fallback when storage is blocked (sandboxed previews, private mode)
const store = {
  get(k, d) { if (memStore.has(k)) return JSON.parse(memStore.get(k)); try { const v = localStorage.getItem('tgcn:' + k); if (v != null) { memStore.set(k, v); return JSON.parse(v); } } catch {} return d; },
  set(k, v) { const j = JSON.stringify(v); memStore.set(k, j); try { localStorage.setItem('tgcn:' + k, j); } catch {} },
};
function giapOf(year) { const i = mod(year - 4, 12); return { i, key: GIAP[i], emoji: GIAP_EMOJI[i], ...C.tuoi[GIAP[i]] }; }
function menhOf(year) { const i = Math.floor(mod(year - 1984, 60) / 2); const key = EL_KEY[EL[i]]; return { key, el: EL[i], nap: NAP[i], ...C.menh[key] }; }
function profileOf(name, birthYear, early) { const year = early ? birthYear - 1 : birthYear; return { name: String(name).trim().slice(0, 24), birthYear, early: !!early, year, giap: giapOf(year), menh: menhOf(year) }; }

// ---------------------------------------------------------------- audio (SafeAudioKit buses + a small ngũ cung band)
const kit = new SafeAudioKit({ masterVolume: 0.8, bgmVolume: 0.34, sfxVolume: 0.75 });
kit.setMuted(store.get('muted', false));
const A = {
  noiseBuf: null,
  ctx() { return kit.ctx; },
  ok() { return kit.ctx && kit.unlocked && !kit.muted && !kit.paused; },
  noise() {
    const c = kit.ctx; if (this.noiseBuf) return this.noiseBuf;
    const b = c.createBuffer(1, c.sampleRate * 1.2, c.sampleRate), d = b.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    return (this.noiseBuf = b);
  },
  tone(f, t, dur, { type = 'triangle', gain = 0.2, bus = 'sfx', slide = 0, attack = 0.005, vib = 0 } = {}) {
    const c = kit.ctx, o = c.createOscillator(), g = c.createGain();
    o.type = type; o.frequency.setValueAtTime(f, t);
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, f * slide), t + dur);
    if (vib) { const l = c.createOscillator(), lg = c.createGain(); l.frequency.value = 5.5; lg.gain.value = vib; l.connect(lg).connect(o.frequency); l.start(t); l.stop(t + dur); }
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(gain, t + attack); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(bus === 'bgm' ? kit.bgmGain : kit.sfxGain); o.start(t); o.stop(t + dur + 0.05);
  },
  hiss(t, dur, { gain = 0.2, freq = 2000, q = 1, type = 'bandpass', sweep = 0, bus = 'sfx' } = {}) {
    const c = kit.ctx, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
    s.buffer = this.noise(); f.type = type; f.frequency.setValueAtTime(freq, t); f.Q.value = q;
    if (sweep) f.frequency.exponentialRampToValueAtTime(sweep, t + dur);
    g.gain.setValueAtTime(gain, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f).connect(g).connect(bus === 'bgm' ? kit.bgmGain : kit.sfxGain); s.start(t, Math.random() * 0.5); s.stop(t + dur + 0.05);
  },
  buf: {}, loading: {}, active: {}, voiceSrc: null, voiceUntil: 0,
  load(key, url) {
    if (this.buf[key] || !kit.ctx) return Promise.resolve(this.buf[key]);
    return (this.loading[key] ||= fetch(url).then(r => r.ok ? r.arrayBuffer() : Promise.reject(r.status)).then(b => kit.ctx.decodeAudioData(b)).then(b => (this.buf[key] = b)).catch(() => null));
  },
  preload() {
    const sfx = ['fw-big', 'fw-small', 'fw-launch', 'shoot', 'squeak', 'glass', 'wood', 'coin', 'sparkle', 'win', 'cheer', 'drumroll', 'boss-laugh', 'pour', 'shutter', 'bubble'];
    const voices = ['cd-moi', 'cd-giuc1', 'cd-giuc2', 'cd-roi', 'cd-sau', 'cd-danh', 'cd-chuc', 'cd-vang', 'vc-ly', 'vc-ly2', 'vc-co', 'vc-trung', 'vc-thang', 'vc-chuc', ...GIAP.map(k => 'cd-tuoi-' + k), ...Array.from({ length: 10 }, (_, i) => 'ct-' + (i + 1)), ...Array.from({ length: 12 }, (_, i) => 'hh-' + (i + 1))];
    let chain = Promise.resolve();
    for (const n of sfx) chain = chain.then(() => this.load(n, `./sfx-${n}.mp3`));
    for (const v of voices) chain = chain.then(() => this.load('v:' + v, `./v-${v}.mp3`));
  },
  // real recorded sample; returns false when not decoded yet so callers can fall back to synth
  sample(name, { rate = 1, gain = 1, delay = 0, group = null, max = 3 } = {}) {
    const b = this.buf[name]; if (!b) { this.load(name, `./sfx-${name}.mp3`); return false; }
    if (group && (this.active[group] || 0) >= max) return true;
    const c = kit.ctx, s = c.createBufferSource(), g = c.createGain(); s.buffer = b; s.playbackRate.value = rate; g.gain.value = gain;
    s.connect(g).connect(kit.sfxGain); s.start(c.currentTime + delay);
    if (group) { this.active[group] = (this.active[group] || 0) + 1; s.onended = () => { this.active[group]--; }; }
    return true;
  },
  // character voice line (Gemini TTS). One at a time; music ducks; the speaker's mouth flaps.
  voice(key, who = 'auto', { force = false, gain = 1.25, delay = 0 } = {}) {
    if (who === 'auto') who = key.startsWith('cd') ? 'cd' : key.startsWith('vc') ? 'vc' : key.startsWith('ct') ? 'boss' : null;
    if (!this.ok()) return 0; const c = kit.ctx, now = c.currentTime + delay;
    if (!force && c.currentTime < this.voiceUntil) return 0;
    const b = this.buf['v:' + key]; if (!b) { this.load('v:' + key, `./v-${key}.mp3`); return 0; }
    try { this.voiceSrc?.stop(); } catch {}
    const s = c.createBufferSource(), g = c.createGain(); s.buffer = b; g.gain.value = gain; s.connect(g).connect(kit.sfxGain); s.start(now);
    this.voiceSrc = s; this.voiceUntil = now + b.duration;
    const bg = kit.bgmGain.gain, base = kit.bgmVolume ?? 0.34; bg.cancelScheduledValues(c.currentTime); bg.setValueAtTime(bg.value, c.currentTime);
    bg.linearRampToValueAtTime(base * 0.4, now + 0.12); bg.setValueAtTime(base * 0.4, now + b.duration); bg.linearRampToValueAtTime(base, now + b.duration + 0.5);
    if (who) setTimeout(() => actors[who]?.userData.toon?.talk(b.duration), delay * 1000);
    return b.duration;
  },
  sfx(name, opt = {}) {
    if (!this.ok()) return; const t = kit.ctx.currentTime + (opt.delay || 0), d = opt.delay || 0;
    switch (name) {
      case 'launch': this.sample('fw-launch', { gain: 0.22 * (opt.v ?? 1), rate: rnd(0.9, 1.15), group: 'launch', max: 2 }); return;
      case 'glass': this.sample('glass', { gain: 0.5, rate: rnd(1, 1.25), delay: d }); return;
      case 'squeak': this.sample('squeak', { gain: 0.55, rate: rnd(0.9, 1.2), delay: d }); return;
      case 'bubble': this.sample('bubble', { gain: 0.5, rate: rnd(0.9, 1.1), delay: d }); return;
      case 'drumroll': this.sample('drumroll', { gain: 0.45, delay: d }); return;
      case 'laugh': this.sample('boss-laugh', { gain: 0.6, rate: rnd(0.95, 1.08), delay: d }); return;
      case 'cheer': this.sample('cheer', { gain: 0.5, delay: d }); return;
      case 'pour': this.sample('pour', { gain: 0.45, delay: d }); return;
    }
    switch (name) {
      case 'tap': this.tone(880, t, 0.07, { gain: 0.12 }); break;
      case 'clack': { const p = opt.p || 0; for (let i = 0; i < 3; i++) this.hiss(t + i * rnd(0.025, 0.05), 0.05, { gain: 0.28 + p * 0.2, freq: rnd(1600, 2600) * (1 + p * 0.6), q: 6 }); this.tone(rnd(650, 800) * (1 + p * 0.7), t, 0.05, { type: 'square', gain: 0.035 + p * 0.03 }); break; }
      case 'woodDrop': if (this.sample('wood', { gain: 0.6 })) { this.sample('wood', { gain: 0.3, rate: 1.2, delay: 0.17 }); break; } [0, 0.16, 0.27, 0.34].forEach((d, i) => { this.tone(420 - i * 30, t + d, 0.09, { type: 'triangle', gain: 0.22 / (i + 1) }); this.hiss(t + d, 0.04, { gain: 0.18 / (i + 1), freq: 900, q: 4 }); }); break;
      case 'tick': this.tone(880 + (opt.n || 0) * 220, t, 0.08, { type: 'square', gain: 0.06 }); break;
      case 'whoosh': this.hiss(t, 0.5, { gain: 0.3, freq: 400, sweep: 4000, q: 0.8 }); break;
      case 'pop': if (this.sample(Math.random() < 0.55 ? 'fw-big' : 'fw-small', { gain: 0.5 * (opt.v ?? 1), rate: rnd(0.82, 1.18), delay: d, group: 'fw', max: 3 })) break; this.hiss(t, 0.35, { gain: 0.32 * (opt.v ?? 1), freq: 900, type: 'lowpass', sweep: 120 }); for (let i = 0; i < 7; i++) this.hiss(t + 0.15 + Math.random() * 0.5, 0.03, { gain: 0.1 * (opt.v ?? 1), freq: 5000, q: 3 }); break;
      case 'gong': [110, 220.5, 331, 445].forEach((f, i) => this.tone(f, t, 3.2 - i * 0.5, { type: 'sine', gain: 0.22 / (i + 1), attack: 0.01 })); this.hiss(t, 0.4, { gain: 0.1, freq: 600 }); break;
      case 'chime': if (this.sample('sparkle', { gain: 0.45, delay: d })) break; [1046.5, 1318.5, 1568, 2093].forEach((f, i) => this.tone(f, t + i * 0.07, 0.9, { type: 'sine', gain: 0.1 })); break;
      case 'hit': if (this.sample('squeak', { gain: 0.5, rate: rnd(0.9, 1.25) })) { this.sample('wood', { gain: 0.35, rate: rnd(0.9, 1.2) }); break; } this.tone(160, t, 0.18, { type: 'sine', gain: 0.45, slide: 0.4 }); this.hiss(t, 0.12, { gain: 0.3, freq: 1500, q: 0.7 }); this.tone(520 + (opt.combo || 0) * 30, t, 0.09, { gain: 0.08 }); break;
      case 'throw': if (this.sample('shoot', { gain: 0.55, rate: rnd(0.95, 1.15) })) break; this.hiss(t, 0.16, { gain: 0.12, freq: 1200, sweep: 3500, q: 1.5 }); break;
      case 'shimmer': this.tone(660 + (opt.p || 0) * 660, t, 0.25, { type: 'sine', gain: 0.06, vib: 6 }); break;
      case 'coin': if (this.sample('coin', { gain: 0.4, delay: d })) break; this.tone(1318.5, t, 0.12, { type: 'square', gain: 0.05 }); this.tone(1975.5, t + 0.08, 0.3, { type: 'square', gain: 0.05 }); break;
      case 'boss': this.tone(140, t, 0.5, { type: 'sawtooth', gain: 0.1, slide: 0.6, vib: 8 }); break;
      case 'win': if (this.sample('win', { gain: 0.55 })) { this.sample('cheer', { gain: 0.45, delay: 0.3 }); break; } [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((f, i) => this.tone(f, t + i * 0.09, 0.6, { gain: 0.12 })); break;
      case 'shutter': if (this.sample('shutter', { gain: 0.6 })) break; this.hiss(t, 0.08, { gain: 0.4, freq: 3000, q: 2 }); this.hiss(t + 0.09, 0.06, { gain: 0.3, freq: 2000, q: 2 }); break;
      default: this.tone(660, t, 0.1);
    }
  },
  // nhạc nền thật (Gemini/Lyria): bài hát Tết cho màn chính, trống lân không lời cho lúc lắc quẻ + đánh boss
  music: { on: false, tracks: {}, cur: null, want: 'song' },
  startMusic() {
    if (this.music.on || !kit.ctx) return; this.music.on = true; kit.bgmRunning = true;
    for (const [k, src, vol] of [['song', './bgm-song.mp3', 1], ['battle', './bgm-battle.mp3', 0.8]]) {
      const el = new Audio(); el.crossOrigin = 'anonymous'; el.src = src; el.loop = true; el.preload = 'auto'; el.playsInline = true;
      const g = kit.ctx.createGain(); g.gain.value = 0; let routed = false;
      try { kit.ctx.createMediaElementSource(el).connect(g).connect(kit.bgmGain); routed = true; } catch { el.volume = 0.3 * vol; }
      this.music.tracks[k] = { el, g, vol, routed };
    }
    this.setTrack(this.music.want); this.syncMuted();
  },
  setTrack(k) {
    this.music.want = k; if (!this.music.on || this.music.cur === k) return;
    const t = kit.ctx.currentTime;
    for (const [name, tr] of Object.entries(this.music.tracks)) {
      const on = name === k; tr.g.gain.cancelScheduledValues(t); tr.g.gain.setValueAtTime(tr.g.gain.value, t); tr.g.gain.linearRampToValueAtTime(on ? tr.vol : 0, t + 0.8);
      if (on) { if (name === 'battle') tr.el.currentTime = 0; if (!document.hidden) tr.el.play().catch(() => {}); }
      else setTimeout(() => { if (this.music.cur !== name) tr.el.pause(); }, 900);
    }
    this.music.cur = k;
  },
  syncMuted() { for (const tr of Object.values(this.music.tracks)) if (!tr.routed) tr.el.muted = kit.muted; },
  pauseMusic(p) { const tr = this.music.tracks[this.music.cur]; if (!tr) return; if (p) tr.el.pause(); else tr.el.play().catch(() => {}); },
};
function unlockAudio() { if (kit.unlock()) { A.startMusic(); if (!A.preloaded) { A.preloaded = true; A.preload(); } } }
addEventListener('pointerdown', unlockAudio, { capture: true });
addEventListener('keydown', unlockAudio, { capture: true });
document.addEventListener('visibilitychange', () => { kit.setPaused(document.hidden); A.pauseMusic(document.hidden); });
function syncMute() { $('mute').textContent = kit.muted ? '🔇' : '🔊'; }
$('mute').addEventListener('click', e => { e.stopPropagation(); kit.toggleMute(); store.set('muted', kit.muted); syncMute(); A.syncMuted(); });
syncMute();
const buzz = ms => { try { navigator.vibrate?.(ms); } catch {} };

// ---------------------------------------------------------------- three.js stage
const canvas = $('game');
const DPR_MAX = Math.min(1.5, devicePixelRatio || 1);
const renderer = new THREE.WebGLRenderer({ canvas, antialias: DPR_MAX < 1.5, alpha: false, powerPreference: 'high-performance' });
const quality = { dpr: DPR_MAX, fx: 1, lowT: 0 };
const post = createPost(renderer, { samples: DPR_MAX < 1.5 ? 4 : 2 });
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.setClearColor(0x12040a, 1);
const scene = new THREE.Scene();
scene.fog = null;
const camera = new THREE.PerspectiveCamera(40, 9 / 16, 0.1, 100);
const CAM_Z = 10; camera.position.set(0, 0, CAM_Z);
const view = { halfH: Math.tan(THREE.MathUtils.degToRad(20)) * CAM_Z, halfW: 1, aspect: 0.5 };
const vfx = createVfxDirector({ seed: 2027 });
scene.add(vfx.container);
const glowTex = createRadialGradientTexture({ resolution: 128, color: '#ffffff' });
const loader = new THREE.TextureLoader();
const TEX = {};
const ASSETS = ['bg', 'que', 'cuon', 'lixi', 'longden', 'noi', 'ly-kim', 'ly-moc', 'ly-thuy', 'ly-hoa', 'ly-tho'];
function loadTex(name) {
  return new Promise(res => loader.load(`./${name}.webp`, t => { t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; TEX[name] = t; res(t); }, undefined, () => res(null)));
}

function plane(tex, h, { anchor = 'bottom', z = 0, additive = false, order = 0 } = {}) {
  const img = tex?.image, aspect = img ? img.width / img.height : 1;
  const geo = new THREE.PlaneGeometry(aspect, 1);
  if (anchor === 'bottom') geo.translate(0, 0.5, 0); if (anchor === 'top') geo.translate(0, -0.5, 0);
  const mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, alphaTest: additive ? 0 : 0.02, blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending, color: 0xffffff });
  const m = new THREE.Mesh(geo, mat); m.scale.setScalar(h); m.position.z = z; m.renderOrder = order; m.userData.aspect = aspect;
  return m;
}
const GLOW_GEO = new THREE.PlaneGeometry(1, 1);
function glow(color, size, opacity = 0.6) {
  const mat = new THREE.MeshBasicMaterial({ map: glowTex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, color, opacity });
  const m = new THREE.Mesh(GLOW_GEO, mat); m.scale.setScalar(size); m.userData.aspect = 1; return m;
}
function dropGlow(m) { scene.remove(m); m.material.dispose(); }

let pour = null;
let bg, actors = {}, lanterns = [], rockets = [], quePool = [], flyers = [], lixiRain = [], sling = null, shards = null;
const seedPool = [], plaques = [], shots = [];
const stage = { name: 'loading', pray: 0, shakeEnergy: 0, camShake: 0, camPush: 0, glowBoost: 0, t: 0, tilt: { x: 0, y: 0 }, tiltRaw: { x: 0, y: 0 } };

function makeActor(key, tex, z, order) {
  const m = plane(tex, 1, { anchor: 'bottom', z, order });
  m.userData = { ...m.userData, key, cur: { fx: 0, fy: -2, fh: 0.3, o: 0 }, tgt: { fx: 0, fy: -2, fh: 0.3, o: 0 }, phase: Math.random() * 6, flinch: 0, bob: 1, hop: 0 };
  m.visible = false; scene.add(m); actors[key] = m; return m;
}

function addToon(key, toon, z) {
  const m = toon.root; m.position.z = z;
  m.userData = { key, toon, cur: { fx: 0, fy: -2, fh: 0.3, o: 0 }, tgt: { fx: 0, fy: -2, fh: 0.3, o: 0 }, phase: Math.random() * 6 };
  m.visible = false; scene.add(m); actors[key] = m; return m;
}
const prop = (root, update) => ({ root, update, play() {}, hit() {}, setPose() {}, talk() {} });
// warm studio env (lanterns + soft key) so clearcoat/gold read as real materials without an HDR file
function makeEnv() {
  const pm = new THREE.PMREMGenerator(renderer), es = new THREE.Scene();
  const geo = new THREE.SphereGeometry(10, 32, 16), cols = [], pos = geo.attributes.position, c = new THREE.Color();
  for (let i = 0; i < pos.count; i++) { const y = pos.getY(i) / 10; c.set(y > 0.2 ? '#fff1d8' : y > -0.2 ? '#ff7a3a' : '#3a0a12').multiplyScalar(y > 0.2 ? 1.2 : 0.8); cols.push(c.r, c.g, c.b); }
  geo.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3));
  es.add(new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ side: THREE.BackSide, vertexColors: true })));
  for (const [x, y, z, w, h, col, k] of [[0, 6, 6, 8, 3, '#ffffff', 3], [-7, 1, 2, 2, 5, '#ffb050', 2.5], [7, 2, -2, 2, 5, '#ff4a3a', 2], [0, 3, -8, 10, 2, '#ffd56b', 1.5]]) {
    const p = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(col).multiplyScalar(k), side: THREE.DoubleSide })); p.position.set(x, y, z); p.lookAt(0, 0, 0); es.add(p);
  }
  scene.environment = pm.fromScene(es, 0.03).texture; scene.environmentIntensity = 0.9; pm.dispose();
}
function addLights() {
  scene.add(new THREE.HemisphereLight('#fff1d6', '#4a1020', 0.9));
  const key = new THREE.DirectionalLight('#fff0d4', 2.2); key.position.set(-3, 5, 9); scene.add(key);
  const rim = new THREE.DirectionalLight('#ffb04a', 2.6); rim.position.set(4, 4, -6); scene.add(rim);
  const rim2 = new THREE.DirectionalLight('#ff5a6a', 1.4); rim2.position.set(-5, 1, -4); scene.add(rim2);
}

function buildScene() {
  bg = plane(TEX.bg, 1, { anchor: 'center', z: -9, order: -10 }); scene.add(bg);
  // drifting warm haze and sky glow over the backdrop
  const sky = glow('#ff7a2a', 9, 0.16); sky.position.set(0, 3.6, -8.5); sky.renderOrder = -9; scene.add(sky); stage.sky = sky;
  // hanging lanterns (Gemini art) with additive halos
  const L0 = [[-0.25, 1.06, -5, 0.8], [0.4, 1.08, -6, 0.75]];
  // tiền cảnh 3D: lồng đèn chữ Phúc, cành mai, hoa mai rơi
  stage.fore = [];
  for (const [fx, fy, z, s, ph] of [[-0.78, 0.86, 3, 0.62, 0], [0.8, 0.7, 2.4, 0.5, 2]]) { const m = makeLantern3D(s); scene.add(m); stage.fore.push({ m, fx, fy, z, ph, lantern: true }); }
  { const m = makeMaiBranch(); m.scale.setScalar(0.95); scene.add(m); stage.fore.push({ m, fx: 1.06, fy: 0.84, z: 2.6, ph: 1 }); }
  stage.fallMai = makeFallingMai(scene, 14);
  for (const [fx, fy, z, s] of L0) {
    const halo = glow('#ff9a3a', s * 2.6, 0.45); halo.position.z = z - 0.01; halo.renderOrder = -6; scene.add(halo);
    const m = plane(TEX.longden, s, { anchor: 'top', z, order: -5 }); scene.add(m);
    lanterns.push({ m, halo, fx, fy, z, phase: Math.random() * 6 });
  }
  makeEnv(); addLights();
  makeActor('noi', TEX.noi, 0.2, 4);
  addToon('cd', makeChongDac(), 0.6);
  addToon('vc', makeVoChe(), 0.5);
  addToon('boss', makeChuaTe(), -0.6);
  // model AI 3D (Hunyuan3D-2) thay cho bản dựng khối khi tải xong; lỗi thì giữ bản cũ
  if (!/[?&]classic/.test(location.search)) {
    const RIM = ['#ffc890', 0.12];
    upgradeToon(actors.cd.userData.toon, './chong-dac.glb?v=1', { rim: RIM, decal: { cx: 0, cy: 0.41, w: 0.24, h: 0.13, lines: ['VỊ NHÀ', 'MÁT LÀNH'] } }).catch(e => console.warn('glb cd', e));
    upgradeToon(actors.vc.userData.toon, './vo-che.glb?v=1', { rim: RIM, neck: 0.53, armX: 0.265, armBot: 0.47, armTop: 0.95, sh: 0.52, armK: 0.3 }).catch(e => console.warn('glb vc', e));
  }
  const tb = makeTube(); addToon('tube', prop(tb.root, dt => tb.update(dt, stage.t, stage.shakeEnergy)), 1.2);
  sling = makeSlingshot(); addToon('sling', prop(sling.root, dt => sling.update(dt)), 3);
  shards = makeShards(scene); pour = createPour(scene); wirePour();
  for (let i = 0; i < 5; i++) { const s = makeSeed(); s.visible = false; s.userData.base = s.scale.clone(); scene.add(s); seedPool.push(s); }
  stage.bossAura = glow('#9a4dff', 5, 0); stage.bossAura.position.z = -0.9; stage.bossAura.renderOrder = 2; scene.add(stage.bossAura);
  stage.tubeGlow = glow('#ffcf5a', 3.2, 0); stage.tubeGlow.position.z = 1.1; stage.tubeGlow.renderOrder = 7; scene.add(stage.tubeGlow);
  for (let i = 0; i < 10; i++) { const q = plane(TEX.que, 1, { anchor: 'center', z: 2, order: 20 }); q.visible = false; scene.add(q); quePool.push(q); }
  for (let i = 0; i < 14; i++) { const l = plane(TEX.lixi, 0.42, { anchor: 'center', z: rnd(-1, 1.5), order: 15 }); l.visible = false; scene.add(l); lixiRain.push({ m: l, on: false }); }

  // particle systems (VfxKit)
  vfx.register('fw', { maxParticles: 900, lifetime: [1.1, 1.9], size: [0.07, 0.15], sizeOverLife: [1, 0.2], opacityOverLife: [1, 0], speed: [2.2, 3.4], spread: 1, gravity: [0, -1.6, 0], drag: 1.3, emitterShape: EmitterShape.POINT, blending: ParticleBlending.ADDITIVE, appearance: ParticleAppearance.GRADIENT, intensity: 2.4, stretchBySpeed: { factor: 0.05, maxStretch: 3 }, renderMode: 'stretched' });
  vfx.register('glitter', { maxParticles: 500, lifetime: [0.8, 1.6], size: [0.03, 0.06], opacityOverLife: [1, 0], speed: [0.6, 2.2], spread: 1, gravity: [0, -0.9, 0], drag: 1.6, blending: ParticleBlending.ADDITIVE, intensity: 3, colorStart: ['#fffbe0', '#ffe27a'], colorEnd: ['#ff8a1c'], turbulence: { intensity: 0.5, frequency: 2, speed: 1 } });
  vfx.register('trail', { maxParticles: 400, lifetime: [0.25, 0.6], size: [0.05, 0.11], sizeOverLife: [1, 0], opacityOverLife: [0.9, 0], speed: [0.05, 0.3], spread: 1, blending: ParticleBlending.ADDITIVE, intensity: 2.2, colorStart: ['#fff3c4', '#ffcf6a'], colorEnd: ['#ff5a1f'] });
  vfx.register('sparkle', { ...VfxPreset.PICKUP_SPARKLE, maxParticles: 300, colorStart: ['#fff7d0', '#ffd56b'], colorEnd: ['#ff8a1c'] });
  vfx.register('impact', { ...VfxPreset.MELEE_IMPACT, maxParticles: 260, size: [0.1, 0.3], colorStart: ['#ffffff', '#fff1b0'], colorEnd: ['#ff7a1c'] });
  vfx.register('ring', { ...VfxPreset.SHOCK_RING, maxParticles: 16, size: [0.7, 1], colorStart: ['#fff4c0'], colorEnd: ['#ff9a2a'] });
  vfx.register('goo', { maxParticles: 200, lifetime: [0.4, 0.9], size: [0.08, 0.2], opacityOverLife: [1, 0], speed: [1.5, 4], spread: 1, gravity: [0, -6, 0], drag: 1.2, blending: ParticleBlending.NORMAL, appearance: ParticleAppearance.CIRCULAR, colorStart: ['#8dff4a', '#b6ff6a', '#4fd12a'], colorEnd: ['#1f6a0a'] });
  vfx.register('confetti', { maxParticles: 400, lifetime: [2.2, 3.4], size: [0.06, 0.12], opacityOverLife: [1, 0.8], speed: [2.5, 5.5], spread: 0.6, gravity: [0, -3.2, 0], drag: 1.8, blending: ParticleBlending.NORMAL, appearance: ParticleAppearance.DEFAULT, colorStart: ['#ffd56b', '#ff3b2a', '#ffffff', '#ff8ac8', '#7ad7ff'], turbulence: { intensity: 1.2, frequency: 1.5, speed: 1 }, rotationSpeed: [-6, 6] });
  vfx.register('petal', { maxParticles: 220, lifetime: [7, 10], size: [0.06, 0.12], sizeOverLife: [1, 0.8], opacityOverLife: [0.95, 0], speed: [0.25, 0.55], direction: [[-0.4, 0.4], [-1, -0.7], [-0.2, 0.2]], gravity: [0, -0.06, 0], turbulence: { intensity: 0.5, frequency: 0.8, speed: 0.6 }, emitterShape: EmitterShape.BOX, emitterSize: [8, 0.3, 4], position: [0, 4.6, -1.5], emissionOverTime: 3, autoStart: true, looping: true, blending: ParticleBlending.NORMAL, appearance: ParticleAppearance.CIRCULAR, colorStart: ['#ffd23a', '#ffe36b', '#ffb3c8', '#ffc61a'], colorEnd: ['#f0a020'] });
  vfx.register('smoke', { maxParticles: 140, lifetime: [1.2, 2.2], size: [0.12, 0.3], sizeOverLife: [0.5, 1.8], opacityOverLife: [0.55, 0], speed: [0.25, 0.6], direction: [[-0.35, 0.35], [0.7, 1], [-0.2, 0.2]], gravity: [0, 0.4, 0], drag: 0.6, blending: ParticleBlending.NORMAL, appearance: ParticleAppearance.CIRCULAR, colorStart: ['#8dff4a', '#5fe02a', '#b6ff6a'], colorEnd: ['#1f6a0a'] });
  vfx.register('motes', { maxParticles: 160, lifetime: [4, 7], size: [0.02, 0.05], opacityOverLife: [0.9, 0], speed: [0.08, 0.25], direction: [[-0.3, 0.3], [0.5, 1], [-0.2, 0.2]], turbulence: { intensity: 0.3, frequency: 1, speed: 0.5 }, emitterShape: EmitterShape.BOX, emitterSize: [6, 7, 3], position: [0, -0.5, -0.5], emissionOverTime: 10, autoStart: true, looping: true, blending: ParticleBlending.ADDITIVE, intensity: 2.6, colorStart: ['#ffe9a3', '#fff6d0'], colorEnd: ['#ff9a2a'] });
}

const FW_COLORS = [['#ffd56b', '#fff3c4'], ['#ff3b2a', '#ffb08a'], ['#ff7ad0', '#ffd0f0'], ['#7ad7ff', '#e0f6ff'], ['#9dff7a', '#e6ffd6'], ['#ffffff', '#ffe9a3']];
function launchRocket(x, y, z = -6.5, big = 1) {
  const m = glow('#ffe9a3', 0.35, 0.9); m.position.set(x + rnd(-0.6, 0.6), y - 5.5, z); m.renderOrder = -7; scene.add(m); if (Math.random() < 0.45) A.sfx('launch', { v: big });
  rockets.push({ m, from: m.position.clone(), to: new THREE.Vector3(x, y, z), t: 0, dur: rnd(0.8, 1.15), big, col: pick(FW_COLORS) });
}
function burstFirework(p, col, big = 1) {
  vfx.play('fw', { position: p, count: Math.round(110 * big * quality.fx), colorStart: col, colorEnd: ['#ff5a1f'], scale: big });
  vfx.play('glitter', { position: p, count: Math.round(50 * big * quality.fx) });
  const fl = glow(col[0], 3.2 * big, 0.45); fl.position.copy(p); fl.renderOrder = -7; scene.add(fl);
  flyers.push({ kind: 'flash', m: fl, t: 0, dur: 0.55 });
  const dist = clamp((10 - p.z) / 20, 0.2, 1); A.sfx('pop', { delay: 0.05 + dist * 0.25, v: 0.6 * big });
}
function fireworkShow(n = 3, big = 1) {
  for (let i = 0; i < n; i++) setTimeout(() => launchRocket(rnd(-2.6, 2.6), rnd(2.2, 5.2), rnd(-7.5, -5), big), i * rnd(120, 260));
}

function resize() {
  if (screen === 'reveal') fitTho();
  const w = innerWidth, h = innerHeight; const cw = Math.min(w, Math.round(h * 0.66));
  canvas.style.width = cw + 'px'; canvas.style.height = h + 'px'; canvas.style.left = Math.round((w - cw) / 2) + 'px';
  renderer.setPixelRatio(quality.dpr); renderer.setSize(cw, h, false); post.setSize(Math.round(cw * quality.dpr), Math.round(h * quality.dpr));
  view.aspect = cw / h; camera.aspect = view.aspect; camera.updateProjectionMatrix(); view.halfW = view.halfH * view.aspect;
  if (bg) { const d = CAM_Z - bg.position.z, hh = Math.tan(THREE.MathUtils.degToRad(20)) * d * 1.12, ww = hh * view.aspect; const a = bg.userData.aspect; const s = Math.max(hh * 2, (ww * 2) / a); bg.scale.setScalar(s); }
}
addEventListener('resize', resize);

// stage layouts per screen: fx/fy are fractions of the visible half-extent at z=0, fh is fraction of full height
const OFF = { o: 0 };
const LAYOUT = {
  title: { cd: { fx: -0.5, fy: -0.7, fh: 0.29, o: 1, pose: 'wave' }, vc: { fx: 0.52, fy: -0.7, fh: 0.27, o: 1, pose: 'wave' } },
  form: { cd: { fx: -0.64, fy: -1.0, fh: 0.24, o: 1, pose: 'idle' }, vc: { fx: 0.66, fy: -1.0, fh: 0.23, o: 1, pose: 'idle' } },
  pray: { cd: { fx: 0, fy: -0.66, fh: 0.4, o: 1, pose: 'pray' } },
  shake: { tube: { fx: 0, fy: -0.46, fh: 0.36, o: 1 }, cd: { fx: -0.72, fy: -0.98, fh: 0.27, o: 1, pose: 'cheer' }, vc: { fx: 0.74, fy: -0.98, fh: 0.25, o: 1, pose: 'cheer' } },
  reveal: { cd: { fx: -0.8, fy: -1.16, fh: 0.25, o: 1, pose: 'explain' } },
  pour: { vc: { fx: 0.8, fy: -1.08, fh: 0.24, o: 1, pose: 'cheer' } },
  ly: { vc: { fx: 0.7, fy: -1.04, fh: 0.27, o: 1, pose: 'dance' } },
  attack: { boss: { fx: 0, fy: -0.32, fh: 0.3, o: 1, pose: 'menace' }, sling: { fx: 0, fy: -0.66, fh: 0.2, o: 1 }, cd: { fx: -0.82, fy: -1.06, fh: 0.24, o: 1, pose: 'cheer' }, vc: { fx: 0.84, fy: -1.06, fh: 0.23, o: 1, pose: 'cheer' } },
  hub: { cd: { fx: -0.64, fy: -1.02, fh: 0.27, o: 1, pose: 'dance' }, vc: { fx: 0.66, fy: -1.02, fh: 0.26, o: 1, pose: 'dance' } },
  ending: { noi: { fx: 0, fy: -0.25, fh: 0.24, o: 1 }, cd: { fx: -0.64, fy: -1.02, fh: 0.27, o: 1, pose: 'dance' }, vc: { fx: 0.66, fy: -1.02, fh: 0.26, o: 1, pose: 'dance' } },
};
LAYOUT.loading = LAYOUT.title; LAYOUT.topic = LAYOUT.form; LAYOUT.book = LAYOUT.form; LAYOUT.ss = LAYOUT.form; LAYOUT.ssres = LAYOUT.hub; LAYOUT.share = LAYOUT.form; LAYOUT.cam = {};
function setStage(name) {
  stage.name = name; const lay = LAYOUT[name] || {};
  for (const [k, a] of Object.entries(actors)) {
    const t = lay[k];
    if (t) { if (a.userData.tgt.o === 0 && a.userData.cur.o < 0.05) { a.userData.cur = { ...t, fy: t.fy - 0.5, o: 0 }; } a.userData.tgt = { ...t }; if (t.pose) a.userData.toon?.setPose(t.pose); }
    else a.userData.tgt = { ...a.userData.cur, fy: a.userData.cur.fy - 0.35, o: 0 };
  }
}

const TMPV = new THREE.Vector3();
function toWorld(fx, fy, z = 0) { const k = (CAM_Z - z) / CAM_Z; return new THREE.Vector3(fx * view.halfW * k, fy * view.halfH * k, z); }
function screenOf(v) { const p = v.clone().project(camera); const r = canvas.getBoundingClientRect(); return { x: r.left + (p.x + 1) / 2 * r.width, y: r.top + (1 - p.y) / 2 * r.height }; }

function updateStage(dt) {
  stage.t += dt; const t = stage.t, k = 1 - Math.exp(-dt * 6);
  // camera: gentle parallax from pointer/tilt + push-in + shake
  const still = screen === 'pour' || screen === 'shake', ks = 1 - Math.exp(-dt * 1.8);
  stage.tilt.x = lerp(stage.tilt.x, still ? 0 : stage.tiltRaw.x, ks); stage.tilt.y = lerp(stage.tilt.y, still ? 0 : stage.tiltRaw.y, ks);
  const tx = stage.tilt.x * 0.08, ty = stage.tilt.y * 0.05;
  stage.camShake *= Math.exp(-dt * 9);
  const sh = stage.camShake * stage.camShake, ns = (a, b) => Math.sin(t * a) * 0.6 + Math.sin(t * b) * 0.4;
  const pushTarget = stage.name === 'pray' ? 0.9 * stage.pray : stage.name === 'shake' ? 0.6 : 0;
  stage.camPush = lerp(stage.camPush, pushTarget, k * 0.5);
  camera.position.set(lerp(camera.position.x, tx, k) + ns(11, 17) * sh * 0.03, lerp(camera.position.y, ty, k) + ns(13, 19) * sh * 0.03, CAM_Z - stage.camPush);
  camera.lookAt(camera.position.x * 0.4, camera.position.y * 0.4, 0);
  camera.rotation.z = 0;
  if (bg) { bg.position.x = -tx * 0.6; bg.position.y = -ty * 0.6; }
  stage.sky.material.opacity = 0.14 + Math.sin(t * 0.7) * 0.04 + stage.glowBoost * 0.2;
  stage.glowBoost *= Math.exp(-dt * 2);

  for (const f of stage.fore || []) {
    const k2 = (CAM_Z - f.z) / CAM_Z; f.m.position.set(f.fx * view.halfW * k2, f.fy * view.halfH * k2, f.z);
    f.m.rotation.z = Math.sin(t * 0.7 + f.ph) * (f.lantern ? 0.035 : 0.012); if (f.lantern) f.m.userData.body.rotation.y = Math.sin(t * 0.4 + f.ph) * 0.35;
  }
  stage.fallMai?.update(dt, t, view.halfW, view.halfH);
  for (const ln of lanterns) {
    const k2 = (CAM_Z - ln.z) / CAM_Z;
    ln.m.position.set(ln.fx * view.halfW * k2, ln.fy * view.halfH * k2, ln.z);
    ln.m.rotation.z = Math.sin(t * 1.1 + ln.phase) * 0.06;
    const pulse = 0.38 + Math.sin(t * 2.3 + ln.phase) * 0.08 + stage.pray * 0.5 + stage.glowBoost * 0.4;
    ln.halo.material.opacity = clamp(pulse, 0, 1);
    ln.halo.position.set(ln.m.position.x - Math.sin(ln.m.rotation.z) * ln.m.scale.y * 0.55, ln.m.position.y - ln.m.scale.y * 0.55, ln.z - 0.01);
    ln.halo.scale.setScalar(ln.m.scale.y * (2.4 + stage.pray * 1.6));
  }

  for (const a of Object.values(actors)) {
    const u = a.userData, c = u.cur, g = u.tgt;
    c.fx = lerp(c.fx, g.fx, k); c.fy = lerp(c.fy, g.fy, k); c.fh = lerp(c.fh, g.fh, k); c.o = lerp(c.o, g.o, k * 1.4);
    a.visible = c.o > 0.01; if (!a.visible) continue;
    const p = toWorld(c.fx, c.fy, a.position.z), H = c.fh * view.halfH * 2 * ((CAM_Z - a.position.z) / CAM_Z);
    if (u.toon) {
      const o = clamp(c.o, 0, 1), pop = 1 + 2.70158 * Math.pow(o - 1, 3) + 1.70158 * Math.pow(o - 1, 2);
      const isBoss = u.key === 'boss';
      a.position.x = p.x + (isBoss ? Math.sin(t * 0.9) * 0.12 : 0); a.position.y = p.y + (isBoss ? Math.sin(t * 1.6) * 0.07 : 0);
      a.scale.setScalar(Math.max(0.001, H * pop)); a.rotation.y = u.key === 'sling' ? 0 : -c.fx * 0.55 + (u.turn || 0);
      u.toon.update(dt); continue;
    }
    const bob = Math.sin(t * 1.6 + u.phase) * 0.02 * H, br = 1 + Math.sin(t * 2.1 + u.phase) * 0.012;
    u.hop = Math.max(0, u.hop - dt * 3); const hop = Math.sin(u.hop * Math.PI) * 0.12 * H;
    u.flinch = Math.max(0, u.flinch - dt * 4);
    a.position.x = p.x + (u.key === 'boss' ? Math.sin(t * 0.9) * 0.15 + (Math.random() - 0.5) * u.flinch * 0.2 : 0);
    a.position.y = p.y + bob + hop + (u.key === 'boss' ? Math.sin(t * 1.1) * 0.05 : 0);
    a.scale.set(H * (1 + u.flinch * 0.12) / br, H * br * (1 - u.flinch * 0.08), 1);
    a.rotation.z = Math.sin(t * 1.3 + u.phase) * 0.02 + (u.key === 'boss' ? (Math.random() - 0.5) * u.flinch * 0.2 : 0);
    a.material.opacity = c.o;
    if (u.key === 'boss') { if (u.flinch > 0.82) a.material.color.setScalar(2.6); else a.material.color.setRGB(1, 1 - u.flinch * 0.45, 1 - u.flinch * 0.5); }
  }
  // tube glow follows shake energy; boss aura + fuse sparks + smoke
  const tube = actors.tube; stage.shakeEnergy *= Math.exp(-dt * 4); actors.cd.userData.toon.shake = stage.shakeEnergy;
  if (tube.visible) {
    stage.tubeGlow.position.set(tube.position.x, tube.position.y + tube.scale.y * 0.8, 1.1);
    stage.tubeGlow.material.opacity = clamp(0.15 + (stateMeter() / 100) * 0.75, 0, 0.95) * clamp(tube.userData.cur.o, 0, 1);
    stage.tubeGlow.scale.setScalar(tube.scale.y * (1.4 + stateMeter() / 100));
  } else stage.tubeGlow.material.opacity = 0;
  const boss = actors.boss;
  stage.bossAura.material.opacity = boss.visible ? (0.24 + Math.sin(t * 3) * 0.08) * clamp(boss.userData.cur.o, 0, 1) : 0;
  stage.bossAura.position.set(boss.position.x, boss.position.y + boss.scale.y * 0.45, -0.9); stage.bossAura.scale.setScalar(boss.scale.y * 1.7);
  if (boss.visible && boss.userData.cur.o > 0.6) {
    const bt = boss.userData.toon; bt.spark.getWorldPosition(TMPV);
    if (Math.random() < dt * 30) vfx.play('trail', { position: TMPV, count: 1 });
    if (Math.random() < dt * 4) vfx.play('smoke', { position: [boss.position.x + rnd(-0.3, 0.3), boss.position.y + boss.scale.y * 0.85, boss.position.z], count: 1 });
  }
  shards.update(dt); updateFight(dt);

  // rockets → fireworks
  for (let i = rockets.length - 1; i >= 0; i--) {
    const r = rockets[i]; r.t += dt; const e = Math.min(1, r.t / r.dur), ee = 1 - Math.pow(1 - e, 3);
    r.m.position.lerpVectors(r.from, r.to, ee); r.m.position.x += Math.sin(r.t * 18) * 0.02;
    vfx.play('trail', { position: r.m.position, count: 2 });
    if (e >= 1) { burstFirework(r.to, r.col, r.big); dropGlow(r.m); rockets.splice(i, 1); }
  }
  // flyers: projectiles, flashes, the drawn stick
  for (let i = flyers.length - 1; i >= 0; i--) {
    const f = flyers[i]; f.t += dt; const e = Math.min(1, f.t / f.dur);
    if (f.kind === 'flash') { f.m.material.opacity = 0.45 * (1 - e) * (1 - e); f.m.scale.setScalar(f.m.scale.x * (1 + dt * 1.5)); if (e >= 1) { dropGlow(f.m); flyers.splice(i, 1); } continue; }
    if (f.kind === 'que') {
      const ee = e * e; f.m.position.lerpVectors(f.from, f.to, ee); f.m.position.y += Math.sin(e * Math.PI) * 0.6;
      f.m.rotation.z = f.spin * e * 6; f.m.scale.setScalar(f.size);
      vfx.play('trail', { position: f.m.position, count: 3 });
      if (e >= 1) { f.m.visible = false; flyers.splice(i, 1); f.done?.(); }
      continue;
    }
    if (f.kind === 'drawn') {
      const ee = 1 - Math.pow(1 - e, 2); f.m.position.lerpVectors(f.from, f.to, ee);
      f.m.rotation.z = e * Math.PI * 5; f.m.scale.setScalar(lerp(0.9, 3.2, ee));
      vfx.play('trail', { position: f.m.position, count: 5 }); vfx.play('glitter', { position: f.m.position, count: 2 });
      if (e >= 1) { f.m.visible = false; flyers.splice(i, 1); f.done?.(); }
    }
  }
  // lì xì rain
  for (const l of lixiRain) {
    if (!l.on) continue; const m = l.m; l.vy -= 2.2 * dt; m.position.x += l.vx * dt; m.position.y += l.vy * dt; m.rotation.z += l.vr * dt; m.rotation.y += l.vr * 0.7 * dt;
    if (m.position.y < -view.halfH - 1.5) { l.on = false; m.visible = false; }
  }
  vfx.update(dt, camera);
}
function lixiShower(n = 10) {
  let c = 0;
  for (const l of lixiRain) { if (l.on || c >= n) continue; c++; l.on = true; l.m.visible = true; l.m.position.set(rnd(-view.halfW, view.halfW), view.halfH + rnd(0.2, 2.5), rnd(-1, 1.5)); l.vx = rnd(-0.4, 0.4); l.vy = rnd(-1, 0.5); l.vr = rnd(-3, 3); l.m.rotation.set(0, 0, rnd(-1, 1)); }
}
function flash(strength = 0.9) { const f = $('flash'); f.style.transition = 'opacity .12s ease-out'; f.style.opacity = Math.min(0.3, strength * 0.35); setTimeout(() => { f.style.transition = 'opacity .7s ease-out'; f.style.opacity = 0; }, 130); }

// ---------------------------------------------------------------- game state & logic ticking
const ctx = { tick: 0, now: 0 };
let gs = L.setup(ctx, ['player-1']); let lastEvent = 0, ticking = false, acc = 0;
function stateMeter() { return gs.phase === 'shake' ? gs.meter : 100; }
function send(action) { if (L.validateAction(gs, gs.selfId, action, ctx)) { gs = L.applyAction(gs, gs.selfId, action, ctx); drainEvents(); return true; } return false; }
function drainEvents() { for (const e of gs.events) if (e.id > lastEvent) { lastEvent = e.id; onLogicEvent(e); } }
function stepLogic(dtMs) {
  if (!ticking) return; acc += dtMs; const step = 1000 / L.meta.tickRate;
  while (acc >= step) { acc -= step; ctx.tick++; ctx.now = ctx.tick * step; gs = L.applyAction(gs, null, { type: 'tick' }, ctx); drainEvents(); }
}
function resetLogic() { gs = L.setup(ctx, ['player-1']); lastEvent = 0; acc = 0; }

// ---------------------------------------------------------------- session/profile
let me = null;            // current profile
let current = null;       // current fortune record
const book = () => store.get('book', []);
function saveRecord(rec) { const b = book().filter(r => r.id !== rec.id); b.unshift(rec); store.set('book', b.slice(0, 80)); }
function fortuneFor(p, topic) {
  const date = today(), id = `${norm(p.name)}|${p.year}|${date}`;
  const prev = book().find(r => r.id === id);
  if (prev && CFG.dailyLimit && !DEBUG) return { rec: prev, repeat: true };
  const h = hash(`${id}|${topic}`), list = C.tuoi[p.giap.key].que[topic];
  const rec = { id, date, name: p.name, year: p.year, birthYear: p.birthYear, early: p.early, giap: p.giap.key, menh: p.menh.key, nap: p.menh.nap, topic, v: h % list.length, num: (h >>> 8) % 99 + 1, gold: ((h >>> 16) % 100) < CFG.goldChance, attacked: false, dmg: 0 };
  return { rec, repeat: false };
}
function boss() { return store.get('boss', { hp: 100, round: 1, defeated: 0 }); }

// ---------------------------------------------------------------- screens
const SCREENS = ['loading', 'title', 'form', 'topic', 'pray', 'shake', 'reveal', 'pour', 'ly', 'attack', 'hub', 'book', 'ss', 'ssres', 'cam', 'share'];
let screen = 'loading', shownAt = 0;
// swallow the second half of a double-tap that lands on the next screen's buttons
document.getElementById('ui').addEventListener('click', e => { if (performance.now() - shownAt < 380 && !e.target.closest('#mute')) { e.stopPropagation(); e.preventDefault(); } }, true);
function show(name) {
  for (const s of SCREENS) $('s-' + s)?.classList.toggle('show', s === name);
  if (name !== 'pour') pour?.hide();
  screen = name; shownAt = performance.now(); A.setTrack(['pray', 'shake', 'attack'].includes(name) ? 'battle' : 'song'); setStage(name === 'hub' && stage.ending ? 'ending' : name);
  canvas.style.visibility = name === 'cam' ? 'hidden' : 'visible';
  ENTER[name]?.();
}
function toast(msg, ms = 2600) { const t = $('toast'); t.textContent = msg; t.classList.add('show'); clearTimeout(toast.h); toast.h = setTimeout(() => t.classList.remove('show'), ms); }
document.querySelectorAll('[data-back]').forEach(b => b.addEventListener('click', () => { A.sfx('tap'); const to = b.dataset.back; show(to === 'hub' && !current ? (ssResult ? 'ssres' : 'title') : to); }));
const ENTER = {};

// title
$('story').textContent = C.ui.cauchuyen;
$('fine-title').textContent = 'Quẻ vui đầu năm, không phải dự đoán. Đúng thì nhớ quay lại khao chè nha!';
$('btn-start').addEventListener('click', () => { A.sfx('chime'); show('form'); });
$('btn-book').addEventListener('click', () => { A.sfx('tap'); show('book'); });
ENTER.title = () => {
  stage.ending = false;
  const d = Math.ceil((new Date(2027, 1, 6) - new Date(new Date().toDateString())) / 864e5);
  $('title-eyebrow').textContent = d > 0 ? `Tết Đinh Mùi 2027 · còn ${d} ngày` : d > -15 ? 'Xuân Đinh Mùi 2027 · Năm mới hên ghê' : 'Tết Đinh Mùi 2027';
};

// form
const yearSel = $('in-year'), ssYear = $('ss-year');
for (const sel of [yearSel, ssYear]) for (let y = 2020; y >= 1950; y--) { const o = document.createElement('option'); o.value = y; o.textContent = y; sel.appendChild(o); }
const last = store.get('profile', null);
yearSel.value = last?.birthYear ?? 2000; ssYear.value = 2000;
$('in-name').value = last?.name ?? ''; $('in-early').checked = !!last?.early;
$('lbl-name').textContent = C.ui.nhap.ten_nhan; $('lbl-year').textContent = C.ui.nhap.nam_nhan; $('in-name').placeholder = C.ui.nhap.ten_goiy;
function previewZodiac() {
  const p = profileOf($('in-name').value || 'bạn', +yearSel.value, $('in-early').checked);
  $('zodiac-preview').innerHTML = `<img class="gz" src="./giap-${p.giap.key}.webp" alt="">Tuổi <b>${esc(p.giap.ten)}</b> (${esc(p.giap.con)}) · Mệnh <b>${esc(p.menh.el)}</b> <small>(${esc(p.menh.nap)})</small><br><small>${esc(p.giap.tagline)}</small>`;
}
for (const el of [yearSel, $('in-early'), $('in-name')]) el.addEventListener('input', previewZodiac);
previewZodiac();
$('btn-form').addEventListener('click', () => {
  const name = $('in-name').value.trim(), y = +yearSel.value;
  if (!name) { $('form-err').textContent = C.ui.nhap.loi_ten; A.sfx('boss'); return; }
  if (!(y >= 1950 && y <= 2020)) { $('form-err').textContent = C.ui.nhap.loi_nam; return; }
  $('form-err').textContent = ''; me = profileOf(name, y, $('in-early').checked);
  store.set('profile', { name, birthYear: y, early: me.early }); A.sfx('tap'); show('topic');
});
$('in-name').addEventListener('keydown', e => { if (e.key === 'Enter') $('btn-form').click(); });

// topic
$('topic-title').textContent = C.ui.chude.tieude;
$('topics').innerHTML = TOPICS.map(([k, em]) => `<button class="topic" data-topic="${k}"><span class="em">${em}</span><b>${esc(C.ui.chude[k].ten)}</b><small>${esc(C.ui.chude[k].mota)}</small></button>`).join('');
$('topics').addEventListener('click', e => {
  const b = e.target.closest('.topic'); if (!b) return; A.sfx('tap');
  const { rec, repeat } = fortuneFor(me, b.dataset.topic); current = rec;
  if (repeat) { toast('Mỗi ngày một quẻ thôi nha! Quẻ hôm nay của bạn đây, mai quay lại xin quẻ mới.', 3800); revealFortune(true); return; }
  askMotion(); show('pray');
});

// pray: hold to light the lanterns
let prayHold = false, prayT = 0;
const prayBtn = $('btn-pray');
prayBtn.addEventListener('pointerdown', e => { e.preventDefault(); prayHold = true; askMotion(); prayBtn.setPointerCapture?.(e.pointerId); });
for (const ev of ['pointerup', 'pointercancel', 'pointerleave']) prayBtn.addEventListener(ev, () => { prayHold = false; });
ENTER.pray = () => { prayT = 0; stage.pray = 0; $('pray-hint').textContent = 'Giữ nút để thành tâm, đèn lồng sẽ sáng dần'; };
function updatePray(dt) {
  if (screen !== 'pray') return;
  prayT = clamp(prayT + (prayHold ? dt * 1000 : -dt * 1400), 0, CFG.prayMs); stage.pray = prayT / CFG.prayMs;
  $('pray-bar').style.strokeDashoffset = 276.5 * (1 - stage.pray);
  if (prayHold && Math.random() < dt * 8) { A.sfx('shimmer', { p: stage.pray }); vfx.play('sparkle', { position: toWorld(rnd(-0.6, 0.6), rnd(-0.2, 0.5), 0.5), count: 6 }); }
  if (prayT >= CFG.prayMs) { prayHold = false; A.sfx('gong'); flash(0.5); stage.glowBoost = 1; fireworkShow(2); buzz(40); show('shake'); }
}

// shake: device motion or taps fill the meter
let motionAsked = false, lastMag = 9.8, lastShakeAt = 0;
function askMotion() {
  if (motionAsked) return; motionAsked = true;
  try { if (typeof DeviceMotionEvent !== 'undefined' && typeof DeviceMotionEvent.requestPermission === 'function') DeviceMotionEvent.requestPermission().catch(() => {}); } catch {}
  try { if (typeof DeviceOrientationEvent !== 'undefined' && typeof DeviceOrientationEvent.requestPermission === 'function') DeviceOrientationEvent.requestPermission().catch(() => {}); } catch {}
}
addEventListener('devicemotion', e => {
  if (screen !== 'shake') return; const a = e.accelerationIncludingGravity || e.acceleration; if (!a) return;
  const mag = Math.hypot(a.x || 0, a.y || 0, a.z || 0), d = Math.abs(mag - lastMag); lastMag = mag;
  const now = performance.now(); if (d > 6 && now - lastShakeAt > 70) { lastShakeAt = now; shakeInput(clamp(d * 0.7, 4, L.config.shakeMaxPower)); }
});
const dz = (v, d) => Math.abs(v) < d ? 0 : v - Math.sign(v) * d;
addEventListener('deviceorientation', e => { if (e.gamma == null) return; stage.tiltRaw.x = clamp(dz(e.gamma, 4) / 35, -1, 1); stage.tiltRaw.y = clamp(dz((e.beta ?? 60) - 60, 6) / 45, -1, 1); });

let swipeLast = null;
$('shake-zone').addEventListener('pointerdown', e => { swipeLast = { x: e.clientX, y: e.clientY, d: 0 }; shakeInput(10); });
$('shake-zone').addEventListener('pointermove', e => { if (!swipeLast) return; swipeLast.d += Math.hypot(e.clientX - swipeLast.x, e.clientY - swipeLast.y); swipeLast.x = e.clientX; swipeLast.y = e.clientY; if (swipeLast.d > 60) { swipeLast.d = 0; shakeInput(6); } });
addEventListener('pointerup', () => { swipeLast = null; });
function shakeInput(power) {
  if (screen !== 'shake' || gs.phase !== 'shake') return;
  send({ type: 'shake', power: clamp(power, 0, L.config.shakeMaxPower) });
}
ENTER.shake = () => {
  resetLogic(); ticking = true; $('shake-bar').style.width = '0%'; stage.giuc1 = stage.giuc2 = 0;
  setTimeout(() => { if (screen === 'shake') A.voice('cd-moi', 'auto', { force: true }); }, 350);
  $('shake-hint').textContent = pick(C.thoai.chongdac.filter(s => /lắc/i.test(s))) || C.ui.nut.lac;
};
function onLogicEvent(e) {
  if (e.kind === 'rattle') {
    stage.shakeEnergy = clamp(stage.shakeEnergy + e.power / 12, 0, 1.4); stage.camShake = Math.max(stage.camShake, Math.min(0.5, e.power / 90));
    $('shake-bar').style.width = e.meter + '%'; A.sfx('clack', { p: e.meter / 100 }); buzz(15);
    const tube = actors.tube; vfx.play('sparkle', { position: [tube.position.x, tube.position.y + tube.scale.y * 0.85, 1.4], count: 5 });
    if (e.meter > 40 && !stage.giuc1) { stage.giuc1 = 1; A.voice('cd-giuc1'); }
    if (e.meter > 75 && !stage.giuc2) { stage.giuc2 = 1; A.voice('cd-giuc2'); }
  }
  if (e.kind === 'drawn') { ticking = false; drawStick(); }
  if (e.kind === 'hit') onHit(e);
  if (e.kind === 'comboBreak') $('combo').textContent = '';
  if (e.kind === 'win' || e.kind === 'loss') endAttack();
  if (e.kind === 'timeout') { ticking = false; if (screen !== 'shake') return; toast('Ống xăm buồn ngủ rồi, lắc lại nào!'); setTimeout(() => show('shake'), 600); }
}
function drawStick() {
  saveRecord(current); store.set('last', current.id);
  { const st = store.get('streak', { last: '', n: 0 }), y = new Date(Date.now() - 864e5), yd = `${y.getFullYear()}-${String(y.getMonth() + 1).padStart(2, '0')}-${String(y.getDate()).padStart(2, '0')}`; if (st.last !== today()) store.set('streak', { last: today(), n: st.last === yd ? st.n + 1 : 1 }); }
  const tube = actors.tube, q = quePool[0];
  q.visible = true; q.material.opacity = 1;
  const from = new THREE.Vector3(tube.position.x, tube.position.y + tube.scale.y * 0.9, 1.6);
  stage.camShake = 0.7; buzz([30, 40, 80]); A.sfx('whoosh'); flash(0.35); A.voice('cd-roi', 'auto', { force: true });
  vfx.play('ring', { position: from, count: 2 }); vfx.play('glitter', { position: from, count: 80 });
  const muc = current.gold ? 'gold' : C.tuoi[current.giap].que[current.topic][current.v].muc;
  flyers.push({ kind: 'drawn', m: q, from, to: new THREE.Vector3(0, 0.3, 6.2), t: 0, dur: 1.15, done: () => {
    A.sfx('woodDrop'); flash(muc === 'gold' ? 1 : 0.85); A.sfx('gong'); stage.glowBoost = muc === 'gold' ? 2.5 : 1.5;
    if (muc === 'gold') { fireworkShow(9, 1.4); lixiShower(14); vfx.play('confetti', { position: [0, -1.5, 1], count: 260 }); document.body.classList.add('goldrush'); setTimeout(() => document.body.classList.remove('goldrush'), 2600); }
    else if (muc === 'Đại Cát') { fireworkShow(6, 1.25); vfx.play('confetti', { position: [0, -1.5, 1], count: 140 }); }
    else fireworkShow(3, 1.1);
    revealFortune(false);
  } });
  actors.tube.userData.tgt.o = 0.0;
}

// reveal
function revealFortune(repeat) {
  if (!current) { show('form'); return; }
  const r = current, g = C.tuoi[r.giap], list = g?.que?.[r.topic]; if (!list) { show('title'); return; }
  const q = list[r.v % list.length];
  $('que-num').textContent = `Quẻ số ${String(r.num).padStart(2, '0')}`;
  const muc = $('que-muc'); muc.textContent = r.gold ? 'Hoàng Kim ✦' : q.muc; muc.classList.toggle('gold', r.gold || q.muc === 'Đại Cát');
  $('que-chu').textContent = g.chu; $('que-giap').src = `./giap-${r.giap}.webp`; $('que-giap').alt = g.con;
  $('que-who').textContent = `${r.name} · tuổi ${g.ten} (${g.con}) · ${C.ui.chude[r.topic].ten}`;
  $('que-tho').innerHTML = q.tho.map(l => `<p>${esc(l)}</p>`).join('');
  $('que-giai').textContent = q.giai;
  const mv = C.muivi[r.giap]; $('que-mui').textContent = mv.vi; $('que-muicau').textContent = mv.cau;
  if (!repeat) { const vk = r.gold ? 'cd-vang' : 'cd-tuoi-' + r.giap; setTimeout(() => { if (screen === 'reveal') A.voice(vk, 'auto', { force: true }); }, 1300); setTimeout(() => { if (screen === 'reveal') A.voice('cd-sau'); }, 8000); }
  const sc = $('scroll'); sc.classList.remove('unroll'); void sc.offsetWidth; sc.classList.add('unroll');
  // restart line animations
  for (const el of [$('que-chu'), ...$('que-tho').children]) { el.style.animation = 'none'; void el.offsetWidth; el.style.animation = ''; }
  if (!me || norm(me.name) !== norm(r.name) || me.year !== r.year) me = profileOf(r.name, r.birthYear ?? r.year, r.early);
  if (repeat) fireworkShow(2);
  show('reveal');
  fitTho();
}
// câu thơ luôn nằm gọn 1 dòng: chữ to quá thì thu nhỏ vừa khung
function fitTho() {
  const box = $('que-tho'); box.style.fontSize = '';
  requestAnimationFrame(() => { const w = box.clientWidth; if (!w) return; const k = Math.min(1, ...[...box.children].map(p => w / p.scrollWidth)); if (k < 1) box.style.fontSize = (parseFloat(getComputedStyle(box).fontSize) * k * 0.97).toFixed(1) + 'px'; });
}
let hhIdx = 0;
function showHH() { const h = C.hoihh[hhIdx % C.hoihh.length]; $('hh-q').textContent = `“${h.hoi}”`; $('hh-a').textContent = h.dap; }
$('hh-next').addEventListener('click', () => { A.sfx('tap'); hhIdx = (hhIdx + 1 + (Math.random() * 3 | 0)) % C.hoihh.length; showHH(); });
$('hh-copy').addEventListener('click', async () => {
  const h = C.hoihh[hhIdx % C.hoihh.length], txt = `– ${h.hoi}\n– ${h.dap} 🧧\n(Chồng Đác HAMICHEE đáp hộ) ${PUBLIC_URL}`;
  let ok = false; try { await navigator.clipboard.writeText(txt); ok = true; } catch {}
  if (!ok) { const t = document.createElement('textarea'); t.value = txt; t.style.cssText = 'position:fixed;opacity:0'; document.body.appendChild(t); t.select(); try { ok = document.execCommand('copy'); } catch {} t.remove(); }
  A.sfx('coin'); toast(ok ? 'Đã copy! Dán vào nhóm gia đình thôi 😆' : 'Máy chưa cho copy, nhấn giữ câu đáp để copy nha');
});
$('btn-ly').addEventListener('click', () => { A.sfx('chime'); show('pour'); });

// ly chè bản mệnh: nghiêng máy (hoặc kéo ngang) cho hũ đất đổ topping vào ly 3D
let pourTilt = 0, pourDrag = null, pourKey = 0, gammaNow = null, gamma0 = null, gyroLive = false, landSfxAt = 0, pourEndAt = 0;
addEventListener('deviceorientation', e => { if (e.gamma == null) return; if (gammaNow != null && Math.abs(e.gamma - gammaNow) > 0.5) gyroLive = true; gammaNow = e.gamma; });
function wirePour() {
  pour.onLand = () => { const n = performance.now(); if (n - landSfxAt > 60) { landSfxAt = n; A.sfx('bubble'); } $('pour-bar').style.width = Math.round(pour.state().progress * 100) + '%'; };
  pour.onLayer = () => { A.sfx('chime'); vfx.play('sparkle', { position: [0.5, -1, 1], count: 30 }); $('pour-hint').textContent = `Lớp 2: ${pour.layerName()}!`; actors.vc.userData.toon.play('hop'); };
  pour.onMiss = n => { if (n === 3 || n % 12 === 0) { $('pour-sub').textContent = pick(['Ui rớt rồi! Nghiêng nhẹ tay lại chút nha', 'Nhìn chấm xanh lá là trúng ly đó!', 'Nghiêng ít thôi, topping bay quá ly rồi!']); actors.vc.userData.toon.play('nod'); } };
  pour.onDone = () => {
    A.sfx('win'); flash(0.4); vfx.play('confetti', { position: [0.4, -1, 1], count: 140 }); vfx.play('glitter', { position: [0.4, -0.8, 1], count: 60 });
    $('pour-hint').textContent = 'Ly chè bản mệnh xong rồi! 🎉'; actors.vc.userData.toon.setPose('dance');
    pourEndAt = performance.now(); setTimeout(() => { if (screen === 'pour') show('ly'); }, 1300);
  };
  const z = $('pour-zone');
  z.addEventListener('pointerdown', e => { e.preventDefault(); pourDrag = { x0: e.clientX, t0: pourTilt }; z.setPointerCapture?.(e.pointerId); });
  z.addEventListener('pointermove', e => { if (pourDrag) pourDrag.t = clamp(pourDrag.t0 + (e.clientX - pourDrag.x0) / (innerWidth * 0.5), 0, 1); });
  for (const ev of ['pointerup', 'pointercancel']) z.addEventListener(ev, () => { pourDrag = null; });
  $('pour-skip').addEventListener('click', () => { A.sfx('tap'); show('ly'); });
}
ENTER.pour = () => {
  if (!current) { show('title'); return; }
  pour.begin(current.menh, toWorld(0.3, -0.62, 0.4), toWorld(-0.42, 0.18, 0.4));
  pourTilt = 0; pourDrag = null; pourKey = 0; gamma0 = gammaNow; $('pour-bar').style.width = '0%';
  $('pour-hint').textContent = `Lớp 1: ${pour.layerName()}`;
  $('pour-sub').textContent = gyroLive ? 'Nghiêng điện thoại sang phải để đổ topping vào ly' : 'Giữ và kéo sang phải để nghiêng hũ (hoặc nghiêng máy)';
  setTimeout(() => { if (screen === 'pour') A.voice('vc-ly2', 'auto', { force: true }); }, 500);
};
function updatePour(dt) {
  if (screen !== 'pour') return;
  let target;
  if (pourDrag) target = pourDrag.t ?? pourDrag.t0;
  else if (gyroLive && gammaNow != null) target = clamp(dz(gammaNow - (gamma0 ?? 0), 3) / 40, 0, 1);
  else target = pourKey;
  pourTilt = lerp(pourTilt, target, 1 - Math.exp(-dt * (pourDrag ? 12 : 6)));
  pour.update(dt, pourTilt);
}
ENTER.reveal = () => { vfx.play('sparkle', { position: [0, 1, 1], count: 60 }); };

// ly bản mệnh
ENTER.ly = () => {
  if (!current) { show('title'); return; }
  const m = C.menh[current.menh], el = Object.keys(EL_KEY).find(k => EL_KEY[k] === current.menh);
  $('ly-menh').textContent = `Mệnh ${el} · ${current.nap}`; $('ly-ten').textContent = m.ten;
  const img = $('ly-img'); img.src = `./ly-${current.menh}.webp`; img.alt = m.ten; img.style.animation = 'none'; void img.offsetWidth; img.style.animation = '';
  $('ly-topping').textContent = `${C.ui.nhan.topping}: ${m.topping}`; $('ly-voi').textContent = `🍧 Vợ Chè: “${m.voi}”`; $('ly-chuc').textContent = m.chuc;
  const col = MENH_COLORS[current.menh]; vfx.play('confetti', { position: [0, -1.5, 1], count: 120 });
  setTimeout(() => { launchRocket(-1.6, 3.4, -6, 1); launchRocket(1.6, 3.8, -6, 1); }, 200);
  vfx.play('glitter', { position: [0, 0.5, 1], count: 60, colorStart: col });
  A.sfx('coin'); A.sfx('pour', { delay: 0.2 }); actors.vc.userData.toon.play('hop'); lixiShower(6);
  setTimeout(() => { if (screen === 'ly') A.voice('vc-ly', 'auto', { force: true }); }, 600);
  $('btn-attack').textContent = current.attacked ? '🏮 Về sảnh quẻ' : '⚔️ Đánh Chúa Tể!';
};
$('btn-attack').addEventListener('click', () => { A.sfx('tap'); if (current.attacked && !DEBUG) show('hub'); else show('attack'); });

// attack
let attackStartHp = 100, bossLineAt = 0, pendingImpact = null, lastTickSec = 99;
function capLeft() { if (DEBUG) return CFG.bossCapPerDay; const b = boss(); return b.day === today() ? Math.max(0, CFG.bossCapPerDay - (b.dealtToday || 0)) : CFG.bossCapPerDay; }
let hhAnswered = 0, hhLast = null, plaqueT = 0, hhVoiceAt = 0, jarHits = 0, aim = null, hhDeck = [];
ENTER.attack = () => {
  const b = boss(); attackStartHp = b.hp; updateHp(b.hp); $('atk-end').classList.remove('show'); $('atk-timer').style.width = '100%'; $('atk-timer').classList.remove('hot'); lastTickSec = 99;
  if (capLeft() <= 0) toast('Hôm nay Chúa Tể mệt rồi, đòn này là đánh tập nha. Mai đánh tiếp!', 3200);
  $('boss-say').textContent = 'Ta bảo quản cả thế giới! Họ hàng đâu, hỏi tụi nó đi!'; $('combo').textContent = '';
  if (gs.phase !== 'attack') { resetLogic(); gs.phase = 'attack'; }
  gs.attackStart = ctx.tick; gs.hits = 0; gs.damage = 0; gs.combo = 0; gs.lastHit = -99; ticking = true; bossLineAt = 0;
  hhAnswered = 0; jarHits = 0; plaqueT = 1.2; hhDeck = []; hhLast = null; aim = null; sling.pull.set(0, 0, 0); sling.seedShown = true;
  for (const p of [...plaques]) dropPlaque(p, true);
  const bt = actors.boss.userData.toon; bt.setCracks(0); bt.setPose('laugh'); setTimeout(() => bt.setPose('menace'), 1600);
  A.sfx('laugh', { delay: 0.15 }); A.voice(pick(['ct-1', 'ct-2', 'ct-3']), 'auto', { force: true, delay: 0.6 });
  setTimeout(() => { if (screen === 'attack' && gs.phase === 'attack') A.voice('vc-co'); }, 4200);
  $('attack-hint').textContent = 'Kéo ná xuống rồi thả · hoặc chạm thẳng vào câu hỏi';
};
function updateHp(hp) { const v = clamp(hp, 0, 100); $('hp-bar').style.width = v + '%'; $('hp-text').textContent = `${Math.ceil(v * 100).toLocaleString('vi-VN')} / 10.000 HP`; }
function sessionHp() { return attackStartHp - Math.min(capLeft(), gs.damage); }

// câu hỏi họ hàng: biển chữ 3D bay quanh lọ, bắn trúng là bể + hiện câu đáp
const PLAQUE_GEO = new THREE.PlaneGeometry(1.3, 0.52), plaqueTexCache = {}, TMPV2 = new THREE.Vector3();
function plaqueTex(text) {
  if (plaqueTexCache[text]) return plaqueTexCache[text];
  const c = document.createElement('canvas'); c.width = 640; c.height = 256; const g = c.getContext('2d');
  g.fillStyle = 'rgba(40,0,0,.45)'; rr(g, 20, 26, 604, 204, 56); g.fill();
  const gr = g.createLinearGradient(0, 8, 0, 220); gr.addColorStop(0, '#ff5a3c'); gr.addColorStop(1, '#b3121c'); g.fillStyle = gr; rr(g, 12, 10, 604, 204, 56); g.fill();
  g.lineWidth = 9; g.strokeStyle = '#ffd56b'; g.stroke();
  g.beginPath(); g.moveTo(96, 210); g.lineTo(66, 252); g.lineTo(152, 210); g.closePath(); g.fillStyle = '#b3121c'; g.fill();
  g.fillStyle = 'rgba(255,255,255,.16)'; rr(g, 44, 22, 540, 56, 28); g.fill();
  g.fillStyle = '#fff6d6'; g.textAlign = 'center'; g.textBaseline = 'middle'; let fs = 76;
  do { g.font = `900 ${fs}px "Be Vietnam Pro", sans-serif`; fs -= 4; } while (g.measureText(text).width > 540 && fs > 36);
  g.shadowColor = 'rgba(80,0,0,.6)'; g.shadowBlur = 8; g.shadowOffsetY = 4; g.fillText(text, 314, 114);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return (plaqueTexCache[text] = t);
}
function nextHH() { if (!hhDeck.length) hhDeck = C.hoihh.map((_, i) => i).sort(() => Math.random() - 0.5); return hhDeck.pop(); }
function spawnPlaque() {
  const b = actors.boss, i = nextHH(), q = C.hoihh[i];
  const m = new THREE.Mesh(PLAQUE_GEO, new THREE.MeshBasicMaterial({ map: plaqueTex(q.hoi), transparent: true, alphaTest: 0.05, side: THREE.DoubleSide, depthWrite: false }));
  m.renderOrder = 8; scene.add(m);
  const p = { m, q, i, th: rnd(0, Math.PI * 2), sp: rnd(0.5, 0.8) * (Math.random() < 0.5 ? 1 : -1), ph: rnd(0, 6), t: 0, alive: true, from: new THREE.Vector3(b.position.x, b.position.y + b.scale.y * 0.95, b.position.z) };
  plaques.push(p); b.userData.toon.play('nod'); A.sfx('bubble'); vfx.play('smoke', { position: p.from, count: 6 });
  if (performance.now() > hhVoiceAt) { const d = A.voice('hh-' + (i + 1), null, { gain: 1.35 }); if (d) hhVoiceAt = performance.now() + d * 1000 + 1200; }
}
function plaquePos(p, out) {
  const b = actors.boss, H = b.scale.y, rx = Math.min(view.halfW * 0.58, 1.05);
  return out.set(b.position.x + Math.cos(p.th) * rx, b.position.y + H * 0.62 + Math.sin(p.th * 1.7 + p.ph) * H * 0.3, b.position.z + 0.7 + Math.sin(p.th) * 1.3);
}
function dropPlaque(p, instant) {
  p.alive = false; p.dying = p.dying ?? 0;
  if (instant) { scene.remove(p.m); p.m.material.dispose(); plaques.splice(plaques.indexOf(p), 1); }
}
function updateFight(dt) {
  const fighting = screen === 'attack' && gs.phase === 'attack';
  if (fighting) { plaqueT -= dt; if (plaqueT <= 0 && plaques.filter(p => p.alive).length < 3) { spawnPlaque(); plaqueT = rnd(0.8, 1.4); } }
  for (let k = plaques.length - 1; k >= 0; k--) {
    const p = plaques[k]; p.t += dt; p.th += p.sp * dt;
    const e = Math.min(1, p.t / 0.45), ee = 1 - Math.pow(1 - e, 3);
    p.m.position.lerpVectors(p.from, plaquePos(p, TMPV2), ee);
    p.m.quaternion.copy(camera.quaternion); p.m.rotateZ(Math.sin(stage.t * 2.2 + p.ph) * 0.08);
    let sc = ee * (0.92 + Math.sin(stage.t * 3 + p.ph) * 0.04) * (p === stage.aimTarget ? 1.15 : 1);
    p.m.material.color.setScalar(p === stage.aimTarget ? 1.4 : 1);
    if (p.alive && !fighting) dropPlaque(p, false);
    if (!p.alive) { p.dying += dt * 3.2; sc *= Math.max(0, 1 - p.dying); p.m.rotateZ(p.dying * 3); if (p.dying >= 1) { scene.remove(p.m); p.m.material.dispose(); plaques.splice(k, 1); continue; } }
    p.m.scale.setScalar(Math.max(0.001, sc));
  }
  for (let k = shots.length - 1; k >= 0; k--) {
    const s = shots[k]; s.t += dt; const e = Math.min(1, s.t / s.dur);
    const to = s.plaque?.alive ? s.plaque.m.position : s.to;
    s.m.position.lerpVectors(s.from, to, e); s.m.position.y += Math.sin(e * Math.PI) * s.arc;
    s.m.rotation.x += dt * 18; s.m.rotation.z += dt * 11; s.m.scale.copy(s.m.userData.base).multiplyScalar(lerp(2.6, 1.7, e));
    vfx.play('trail', { position: s.m.position, count: 2 });
    if (e >= 1) { s.m.visible = false; shots.splice(k, 1); impact(s); }
  }
}
const slingWorld = () => sling.pouch.getWorldPosition(new THREE.Vector3());
function screenToWorld(x, y, z) {
  const r = canvas.getBoundingClientRect(), v = new THREE.Vector3((x - r.left) / r.width * 2 - 1, -(y - r.top) / r.height * 2 + 1, 0.5).unproject(camera);
  const d = v.sub(camera.position).normalize(); return camera.position.clone().addScaledVector(d, (z - camera.position.z) / d.z);
}
function jarPoint() { const b = actors.boss, H = b.scale.y; return new THREE.Vector3(b.position.x + rnd(-0.12, 0.12) * H, b.position.y + (0.45 + rnd(-0.1, 0.15)) * H, b.position.z + 0.3 * H); }
// aim assist: plaque nearest the aimed direction (or tap point), else the jar, else a miss
function pickTarget(sx, sy, dir) {
  const o = screenOf(slingWorld()); let best = null, bestScore = Infinity;
  const angTo = q => { const vx = q.x - o.x, vy = q.y - o.y, l = Math.hypot(vx, vy) || 1; return Math.acos(clamp((vx * dir.x + vy * dir.y) / l, -1, 1)); };
  for (const p of plaques) {
    if (!p.alive || p.t < 0.3 || shots.some(s => s.plaque === p)) continue;
    const q = screenOf(p.m.position), score = dir ? (angTo(q) < 0.36 ? angTo(q) : Infinity) : (Math.hypot(q.x - sx, q.y - sy) < 115 ? Math.hypot(q.x - sx, q.y - sy) / 300 : Infinity);
    if (score < bestScore) { bestScore = score; best = p; }
  }
  if (best) return { plaque: best };
  const b = actors.boss, bc = new THREE.Vector3(b.position.x, b.position.y + b.scale.y * 0.45, b.position.z), bq = screenOf(bc);
  const rad = Math.abs(screenOf(bc.clone().setX(bc.x + 0.34 * b.scale.y)).x - bq.x);
  if (dir ? angTo(bq) < Math.atan2(rad, Math.hypot(bq.x - o.x, bq.y - o.y)) + 0.1 : Math.hypot(sx - bq.x, sy - bq.y) < rad * 1.35) return { jar: true, to: jarPoint() };
  const far = dir ? { x: o.x + dir.x * 700, y: o.y + dir.y * 700 } : { x: sx, y: sy };
  return { miss: true, to: screenToWorld(far.x, far.y, -4) };
}
function fire(tg) {
  if (screen !== 'attack' || gs.phase !== 'attack' || !sling.seedShown) return false;
  const m = seedPool.find(x => !x.visible); if (!m) return false;
  m.visible = true; const from = slingWorld(); m.position.copy(from);
  shots.push({ m, from, to: tg.to || tg.plaque.m.position.clone(), plaque: tg.plaque, jar: tg.jar, miss: tg.miss, t: 0, dur: tg.miss ? 0.5 : 0.3, arc: tg.miss ? 0.5 : 0.3 });
  sling.seedShown = false; setTimeout(() => { sling.seedShown = true; }, 240);
  sling.pull.set(0, 0, 0); stage.aimTarget = null; stage.camShake = Math.max(stage.camShake, 0.22);
  A.sfx('throw'); actors.cd.userData.toon.play('throw'); buzz(8); return true;
}
function autoFire() {
  const p = plaques.find(x => x.alive && x.t > 0.3 && !shots.some(s => s.plaque === x));
  return fire(p ? { plaque: p } : { jar: true, to: jarPoint() });
}
function showAnswer(q) {
  const el = $('hh-bubble'); $('hhb-q').textContent = `“${q.hoi}”`; $('hhb-a').textContent = q.dap;
  el.classList.remove('show'); void el.offsetWidth; el.classList.add('show'); clearTimeout(showAnswer.h); showAnswer.h = setTimeout(() => el.classList.remove('show'), 2800);
  actors.cd.userData.toon.play('nod');
}
function impact(s) {
  const pos = s.m.position.clone(), b = actors.boss;
  if (s.miss || (s.plaque && !s.plaque.alive)) { vfx.play('impact', { position: pos, count: 6 }); A.sfx('tap'); return; }
  if (s.plaque) {
    const p = s.plaque; dropPlaque(p, false); hhAnswered++; hhLast = p.q;
    shards.spawn(p.m.position, 16, ['#ff4a3a', '#ffd56b', '#fff6d6', '#b3121c'], 3.4);
    vfx.play('glitter', { position: p.m.position, count: 30 }); A.sfx('glass'); A.sfx('coin', { delay: 0.06 }); showAnswer(p.q);
    pendingImpact = p.m.position.clone(); actors.vc.userData.toon.play('hop');
    if (hhAnswered % 3 === 2) A.voice('vc-trung');
  } else {
    jarHits++; pendingImpact = pos;
    shards.spawn(pos, 7, ['#dff4ff', '#ffffff', '#b98bff'], 2.8); A.sfx('glass');
    if (jarHits % 3 === 1) A.voice(pick(['ct-4', 'ct-5', 'ct-6', 'ct-7']));
  }
  if (!send({ type: 'hit', x: 0.5, y: 0.4 })) { pendingImpact = null; vfx.play('impact', { position: pos, count: 8 }); }
}
{
  const zone = $('attack-zone');
  zone.addEventListener('pointerdown', e => { e.preventDefault(); if (screen !== 'attack') return; aim = { id: e.pointerId, x0: e.clientX, y0: e.clientY, x: e.clientX, y: e.clientY }; zone.setPointerCapture?.(e.pointerId); });
  zone.addEventListener('pointermove', e => {
    if (!aim || e.pointerId !== aim.id) return; aim.x = e.clientX; aim.y = e.clientY;
    const dx = aim.x - aim.x0, dy = aim.y - aim.y0, l = Math.hypot(dx, dy), p = Math.min(1, l / 150), k = p * 0.55 / Math.max(l, 1);
    sling.pull.set(dx * k, -dy * k, p * 0.3);
    stage.aimTarget = l > 24 ? pickTarget(0, 0, { x: -dx / l, y: -dy / l }).plaque || null : null;
  });
  const release = e => {
    if (!aim || e.pointerId !== aim.id) return; const a = aim; aim = null; sling.pull.set(0, 0, 0); stage.aimTarget = null;
    const dx = a.x0 - a.x, dy = a.y0 - a.y, l = Math.hypot(dx, dy);
    fire(l < 24 ? pickTarget(a.x, a.y) : pickTarget(0, 0, { x: dx / l, y: dy / l }));
  };
  zone.addEventListener('pointerup', release);
  zone.addEventListener('pointercancel', () => { aim = null; sling.pull.set(0, 0, 0); stage.aimTarget = null; });
}
function onHit(e) {
  const b = actors.boss, bt = b.userData.toon, p = pendingImpact ? pendingImpact.clone() : new THREE.Vector3(b.position.x, b.position.y + b.scale.y * 0.5, 0); pendingImpact = null;
  bt.hit(); bt.setCracks(Math.min(5, Math.floor(gs.hits / 3))); stage.camShake = Math.min(0.6, 0.25 + e.combo * 0.02);
  vfx.play('impact', { position: p, count: 30 }); vfx.play('ring', { position: p, count: 1 }); vfx.play('goo', { position: p, count: 10 });
  if (e.combo % 5 === 0) { vfx.play('glitter', { position: p, count: 50 }); A.sfx('coin'); }
  A.sfx('hit', { combo: e.combo }); buzz(12);
  const pt = screenOf(p), d = document.createElement('div'); d.className = 'dmg'; d.textContent = `-${Math.round(e.dmg * 100)}`; d.style.fontSize = (26 + Math.min(e.combo, 24) * 1.4) + 'px';
  d.style.left = pt.x + rnd(-45, 45) + 'px'; d.style.top = pt.y + rnd(-30, 10) + 'px'; if (e.combo >= 6) d.style.color = '#ffb3f0';
  document.body.appendChild(d); setTimeout(() => d.remove(), 1000);
  $('combo').textContent = e.combo >= 3 ? `Combo x${e.combo}${e.combo >= 10 ? ' 🔥' : ''}` : '';
  updateHp(sessionHp());
  if (gs.hits - bossLineAt >= 5) { bossLineAt = gs.hits; $('boss-say').textContent = pick(C.thoai.chuate); }
}
function updateAttackHud() {
  if (screen !== 'attack' || gs.phase !== 'attack') return;
  const remain = Math.max(0, L.config.attackTicks - (ctx.tick - gs.attackStart)), left = Math.ceil(remain / L.meta.tickRate);
  $('atk-timer').style.width = (remain / L.config.attackTicks * 100) + '%';
  if (left <= 3 && left !== lastTickSec && left > 0) { lastTickSec = left; $('atk-timer').classList.add('hot'); A.sfx('tick', { n: 3 - left }); buzz(20); const cd = $('atk-count'); cd.textContent = left; cd.classList.remove('pop'); void cd.offsetWidth; cd.classList.add('pop'); }
  $('attack-hint').textContent = gs.hits ? `Còn ${left}s · ${gs.hits} đòn · đáp ${hhAnswered} câu` : `Kéo ná xuống rồi thả · hoặc chạm vào câu hỏi · ${left}s`;
}
function endAttack() {
  ticking = false; const dealt = Math.min(capLeft(), gs.damage);
  const b = boss(); b.hp = Math.max(0, +(b.hp - dealt).toFixed(2));
  if (b.day !== today()) { b.day = today(); b.dealtToday = 0; } b.dealtToday = +((b.dealtToday || 0) + dealt).toFixed(2);
  current.attacked = true; current.dmg = +dealt.toFixed(1); current.hits = gs.hits; current.hh = hhAnswered; saveRecord(current);
  let ending = false;
  if (b.hp <= 0) { ending = true; b.defeated++; b.round++; b.hp = 100; }
  store.set('boss', b);
  stage.ending = ending; stage.endingHp = ending ? 0 : b.hp;
  A.sfx(ending ? 'win' : 'chime'); fireworkShow(ending ? 8 : 3, ending ? 1.3 : 1); lixiShower(ending ? 14 : 8); vfx.play('confetti', { position: [0, -1.5, 1], count: ending ? 300 : 120 });
  // short results beat before the hub
  const end = $('atk-end'); $('atk-end-title').textContent = ending ? 'HẠ GỤC!' : 'HẾT GIỜ!';
  $('atk-end-sub').textContent = (hhAnswered ? `Họ hàng hỏi ${hhAnswered} câu, mình đáp hết! · ` : '') + (dealt > 0 ? `${gs.hits} đòn · combo x${gs.maxCombo}` : 'Đánh tập vui thôi, mai đánh thật nha!');
  const bt = actors.boss.userData.toon; bt.setPose('dizzy'); if (ending) A.voice('ct-9', 'auto', { force: true }); else if (gs.hits) A.voice('ct-8', 'auto', { force: true });
  end.classList.add('show'); stage.freeze = 0.12; $('boss-say').textContent = pick(C.thoai.chuate.slice(-5)); $('combo').textContent = ''; $('atk-count').classList.remove('pop');
  const num = $('atk-end-num'), t0 = performance.now(), from = attackStartHp, to = ending ? 0 : b.hp;
  (function count(now) { const e = Math.min(1, (now - t0) / 1200), ee = 1 - Math.pow(1 - e, 3); num.textContent = `-${Math.round(dealt * 100 * ee).toLocaleString('vi-VN')} HP`; updateHp(lerp(from, to, ee)); if (e < 1) requestAnimationFrame(count); })(t0);
  setTimeout(() => {
    const ba = actors.boss;
    if (ending) { const c = new THREE.Vector3(ba.position.x, ba.position.y + ba.scale.y * 0.45, ba.position.z + 0.3); shards.spawn(c, 46, ['#dff4ff', '#ffffff', '#b98bff', '#8dff4a'], 5.5); vfx.play('goo', { position: c, count: 40 }); A.sfx('glass'); A.sfx('glass', { delay: 0.12 }); flash(0.7); stage.camShake = 0.8; ba.userData.tgt = { ...ba.userData.cur, o: 0 }; }
    else { ba.userData.tgt = { ...ba.userData.cur, fy: 1.6, fh: 0.2, o: 0 }; A.sfx('whoosh'); }
  }, 1300);
  setTimeout(() => { end.classList.remove('show'); if (screen === 'attack') show('hub'); }, 2400);
}

// hub
ENTER.hub = () => {
  const r = current, b = boss();
  $('btn-review').disabled = !r; $('btn-card').disabled = !r;
  const st = store.get('streak', { last: '', n: 0 }), streakTxt = st.n > 1 ? ` 🔥 ${st.n} ngày liên tiếp!` : '';
  if (stage.ending) { $('hub-title').textContent = 'Nồi Chè Tết đã về! 🎉'; $('hub-sub').textContent = C.ui.chuthich_ketthuc + ` Chúa Tể bản ${b.round} sắp quay lại, mạnh hơn.`; }
  else if (r?.attacked) {
    $('hub-title').textContent = !r.hits ? 'Quẻ đã vào túi!' : r.dmg > 0 ? `Trúng ${r.hits} đòn, Chúa Tể mất ${r.dmg}% máu!` : `Trúng ${r.hits} đòn tập! Chúa Tể mệt rồi, mai đánh thật.`;
    const lines = C.thoai.thanhmau.filter(s => !/cộng đồng/.test(s));
    const daysLeft = Math.ceil(b.hp / CFG.bossCapPerDay);
    $('hub-sub').textContent = fill(pick(lines), { pct: Math.ceil(b.hp) }) + ` Cỡ ${daysLeft} ngày xin quẻ nữa là hạ được hắn.` + streakTxt;
  } else { $('hub-title').textContent = 'Quẻ đã vào túi!'; $('hub-sub').textContent = `Chúa Tể còn ${Math.ceil(b.hp)}% máu. Xin quẻ là có đòn để đánh.`; }
  $('hub-fine').textContent = `🍧 Vợ Chè: “${pick(C.thoai.voche)}” · Đưa thẻ quẻ cho thu ngân HAMICHEE để gọi đúng ly bản mệnh.`;
  actors.cd.userData.toon.play('hop'); actors.vc.userData.toon.play('hop');
  hhIdx = hhLast ? C.hoihh.indexOf(hhLast) : hash((r?.id || '') + '|hh') % C.hoihh.length; showHH();
  if (!stage.chucDone && r?.attacked) { stage.chucDone = true; setTimeout(() => { if (screen === 'hub') A.voice(stage.ending ? 'vc-thang' : pick(['cd-chuc', 'vc-chuc']), 'auto', { force: true }); }, 700); }
};
$('btn-card').addEventListener('click', () => { A.sfx('tap'); makeFortuneCard(); });
$('btn-cam').addEventListener('click', () => { A.sfx('tap'); openCam(); });
$('btn-ss').addEventListener('click', () => { A.sfx('tap'); ssFrom = null; show('ss'); });
$('btn-review').addEventListener('click', () => { A.sfx('tap'); revealFortune(true); });
$('btn-again').addEventListener('click', () => { A.sfx('tap'); $('in-name').value = ''; show('form'); });

// book
ENTER.book = () => {
  const b = book().filter(r => C.tuoi[r.giap]?.que?.[r.topic]), seen = new Set([...b.map(r => r.giap), ...store.get('seen', [])]), bs = boss();
  const grid = `<div class="gzgrid">${GIAP.map(k => `<img src="./giap-${k}.webp" alt="${esc(C.tuoi[k].ten)}" title="${esc(C.tuoi[k].ten)}" class="${seen.has(k) ? 'got' : ''}">`).join('')}</div><small>${seen.size < 12 ? 'Rủ bạn khác tuổi xem Quẻ Song Sinh để mở thêm con giáp!' : 'Đủ 12 con giáp rồi, chụp màn hình khoe ngay!'}</small>`;
  $('book-list').innerHTML = `<div class="zodiac">Đã sưu tầm <b>${seen.size}/12</b> con giáp · Chúa Tể còn <b>${Math.ceil(bs.hp)}%</b> máu${bs.defeated ? ` · đã hạ ${bs.defeated} lần` : ''}<br>${grid}</div>` +
    (b.length ? b.map((r, i) => `<button class="item" data-i="${i}"><b>${esc(r.date.split('-').reverse().join('/'))}</b> · ${esc(r.name)} · tuổi ${esc(C.tuoi[r.giap].ten)} · ${esc(C.ui.chude[r.topic].ten)} · ${r.gold ? 'Hoàng Kim' : esc(C.tuoi[r.giap].que[r.topic][r.v % C.tuoi[r.giap].que[r.topic].length].muc)}${r.dmg ? ` · ⚔️ ${r.dmg}%` : ''}</button>`).join('')
      : '<p class="sub">Chưa có quẻ nào. Xin quẻ đầu năm đi nào!</p>');
};
$('book-list').addEventListener('click', e => { const it = e.target.closest('.item'); if (!it) return; current = book().filter(r => C.tuoi[r.giap]?.que?.[r.topic])[+it.dataset.i]; A.sfx('tap'); revealFortune(true); });

// ---------------------------------------------------------------- Quẻ Song Sinh
const TAMHOP = [[8, 0, 4], [5, 9, 1], [2, 6, 10], [11, 3, 7]], LUCHOP = [[0, 1], [2, 11], [3, 10], [4, 9], [5, 8], [6, 7]];
function compat(p1, p2) {
  const a = p1.giap.i, b = p2.giap.i, h = hash([norm(p1.name) + p1.year, norm(p2.name) + p2.year].sort().join('+'));
  let score, kind;
  if (a === b) { score = 85 + h % 6; kind = 'Cùng tuổi, hiểu nhau như một'; }
  else if (TAMHOP.some(g => g.includes(a) && g.includes(b))) { score = 95 + h % 6; kind = 'Tam hợp'; }
  else if (LUCHOP.some(([x, y]) => (x === a && y === b) || (x === b && y === a))) { score = 90 + h % 10; kind = 'Lục hợp'; }
  else if (Math.abs(a - b) === 6) { score = 60 + h % 8; kind = 'Khác vị, bù trừ cho nhau'; }
  else { score = 70 + h % 15; kind = 'Hợp vừa miệng'; }
  const tier = C.songsinh.muc.slice().sort((x, y) => y.min - x.min).find(m => score >= m.min) || C.songsinh.muc.at(-1);
  return { score: Math.min(100, score), kind, text: tier.cau[h % tier.cau.length] };
}
let ssFrom = null; // profile of the friend who sent a link
function ssLink(p) { const data = btoa(unescape(encodeURIComponent(JSON.stringify({ n: p.name, y: p.birthYear, e: p.early ? 1 : 0 })))); return `${PUBLIC_URL}?ss=${encodeURIComponent(data)}`; }
ENTER.ss = () => {
  if (ssFrom) { $('ss-title').textContent = `${ssFrom.name} rủ bạn xem hợp vị!`; $('ss-sub').textContent = `${ssFrom.name} tuổi ${ssFrom.giap.ten}. Nhập tên và năm sinh của bạn để xem hai người hợp vị bao nhiêu phần trăm.`; document.querySelector('label[for=ss-name]').textContent = 'Tên của bạn'; document.querySelector('label[for=ss-year]').textContent = 'Năm sinh của bạn'; $('btn-ss-link').style.display = 'none'; }
  else { $('ss-title').textContent = 'Xem hai tuổi hợp vị bao nhiêu'; $('ss-sub').textContent = C.ui.huongdan.songsinh; document.querySelector('label[for=ss-name]').textContent = 'Tên bạn kia'; document.querySelector('label[for=ss-year]').textContent = 'Năm sinh bạn kia'; $('btn-ss-link').style.display = ''; }
};
let ssResult = null;
$('btn-ss-go').addEventListener('click', () => {
  const n = $('ss-name').value.trim(); if (!n) { toast('Nhập tên trước đã nha!'); return; }
  const other = profileOf(n, +ssYear.value, $('ss-early').checked), p1 = ssFrom || me; if (!p1) { show('form'); return; }
  store.set('seen', [...new Set([...store.get('seen', []), other.giap.key, p1.giap.key])]);
  const r = compat(p1, other); ssResult = { p1, p2: other, ...r };
  if (ssFrom) { store.set('profile', { name: other.name, birthYear: other.birthYear, early: other.early }); me = other; }
  A.sfx('chime'); show('ssres');
});
$('btn-ss-link').addEventListener('click', async () => {
  if (!me) { show('form'); return; }
  const url = ssLink(me), text = `${fill(C.ui.chiase.ru_mau, { ten: $('ss-name').value.trim() || 'Bạn' })} ${C.ui.chiase.hashtag}`;
  try { if (navigator.share) { await navigator.share({ title: 'Quẻ Song Sinh – Tuổi Gì Chè Nấy', text, url }); return; } } catch (e) { if (e?.name === 'AbortError') return; }
  try { await navigator.clipboard.writeText(`${text}\n${url}`); toast('Đã chép link, dán gửi bạn nhé!'); } catch { prompt('Chép link này gửi bạn:', url); }
});
ENTER.ssres = () => {
  const r = ssResult; if (!r) return;
  $('ssr-names').textContent = `${r.p1.name} 💞 ${r.p2.name}`; $('ssr-text').textContent = r.text; $('ssr-kind').textContent = `Quẻ Song Sinh · ${r.kind}`;
  $('ssr-ly1').src = `./ly-${r.p1.menh.key}.webp`; $('ssr-ly2').src = `./ly-${r.p2.menh.key}.webp`;
  $('ssr-ly').textContent = `${r.p1.menh.ten} + ${r.p2.menh.ten}`;
  $('btn-ss-mine').style.display = ssFrom ? '' : 'none';
  const el = $('ssr-score'), t0 = performance.now();
  (function count(now) { const e = Math.min(1, (now - t0) / 1400); el.textContent = Math.round(r.score * (1 - Math.pow(1 - e, 3))); if (e < 1) requestAnimationFrame(count); else { fireworkShow(r.score >= 90 ? 5 : 2); A.sfx('win'); } })(t0);
  vfx.play('confetti', { position: [0, -1.5, 1], count: 140 });
};
$('btn-ss-share').addEventListener('click', () => { A.sfx('tap'); makeSongSinhCard(); });
$('btn-ss-mine').addEventListener('click', () => { ssFrom = null; const p = store.get('profile', null); if (p) { $('in-name').value = p.name; yearSel.value = p.birthYear; previewZodiac(); } show('form'); });

// ---------------------------------------------------------------- share cards (canvas composite of the Gemini art)
const imgCache = {};
function img(src) { return imgCache[src] ||= new Promise(res => { const i = new Image(); i.crossOrigin = 'anonymous'; i.onload = () => res(i); i.onerror = () => res(null); i.src = src; }); }
function cover(g, im, W, H) { if (!im) return; const s = Math.max(W / im.width, H / im.height); g.drawImage(im, (W - im.width * s) / 2, (H - im.height * s) / 2, im.width * s, im.height * s); }
function wrap(g, text, x, y, maxW, lh, maxLines = 6) {
  const words = String(text).split(' '); let line = '', n = 0;
  for (const w of words) { const t = line ? line + ' ' + w : w; if (g.measureText(t).width > maxW && line) { g.fillText(line, x, y); y += lh; line = w; if (++n >= maxLines - 1) { line = words.slice(words.indexOf(w)).join(' '); break; } } else line = t; }
  if (line) { while (g.measureText(line).width > maxW && line.length > 4) line = line.slice(0, -2); g.fillText(line, x, y); y += lh; }
  return y;
}
function rr(g, x, y, w, h, r) { g.beginPath(); g.roundRect(x, y, w, h, r); }
async function baseCard() {
  await Promise.all([document.fonts.load('700 80px Charm'), document.fonts.load('800 40px "Be Vietnam Pro"'), document.fonts.load('700 40px "Dancing Script"')]).catch(() => {});
  const c = document.createElement('canvas'); c.width = 1080; c.height = 1920; const g = c.getContext('2d');
  cover(g, await img('./bg.webp'), 1080, 1920);
  const sh = g.createLinearGradient(0, 0, 0, 1920); sh.addColorStop(0, '#1a0306dd'); sh.addColorStop(0.35, '#2a050955'); sh.addColorStop(1, '#1a0306ee'); g.fillStyle = sh; g.fillRect(0, 0, 1080, 1920);
  for (let x = 0; x < 1080; x += 54) { g.fillStyle = (x / 54) % 2 ? '#00783E' : '#00813E'; g.fillRect(x, 0, 54, 112); }
  g.fillStyle = '#FFCC4E'; g.fillRect(0, 112, 1080, 6); g.fillStyle = '#d8262c'; g.fillRect(0, 118, 1080, 4);
  const lg = await img('./logo-icon.webp'); if (lg) g.drawImage(lg, 36, 10, lg.width * 92 / lg.height, 92);
  g.textAlign = 'center'; g.fillStyle = '#FFCC4E'; g.font = '800 34px "Be Vietnam Pro"'; g.fillText('HAMICHEE · TẾT ĐINH MÙI 2027', 560, 70);
  g.font = '700 112px Charm'; g.shadowColor = '#FAA627'; g.shadowBlur = 30; g.fillText('Tuổi Gì Chè Nấy', 540, 240); g.shadowBlur = 0;
  return { c, g };
}
async function footer(g, ly) {
  const [cd, vc, cup] = await Promise.all([img('./cd-vui.webp'), img('./vc-mung.webp'), img(`./ly-${ly}.webp`)]);
  if (cd) g.drawImage(cd, 10, 1920 - 560, cd.width * 520 / cd.height, 520);
  if (vc) { const w = vc.width * 520 / vc.height; g.drawImage(vc, 1070 - w, 1920 - 560, w, 520); }
  if (cup) { const w = cup.width * 400 / cup.height; g.save(); g.shadowColor = '#ffcf5a'; g.shadowBlur = 50; g.drawImage(cup, 540 - w / 2, 1920 - 470, w, 400); g.restore(); }
  const fade = g.createLinearGradient(0, 1760, 0, 1920); fade.addColorStop(0, '#03401f00'); fade.addColorStop(0.45, '#03401fdd'); fade.addColorStop(1, '#022a15f8'); g.fillStyle = fade; g.fillRect(0, 1760, 1080, 160);
  g.fillStyle = '#ffd56b'; g.font = '800 34px "Be Vietnam Pro"'; g.fillText('🧧 Xin quẻ tại: ' + PUBLIC_URL.replace(/^https?:\/\//, '').replace(/\/$/, ''), 540, 1838);
  g.fillStyle = '#fff3d6'; g.font = '600 24px "Be Vietnam Pro"'; g.fillText(`Chè hạt đác HAMICHEE · Nha Trang  ${C.ui.chiase.hashtag}`, 540, 1886);
}
function lines(g, text, maxW, max = 5) {
  const out = []; let line = '';
  for (const w of String(text).split(' ')) { const t = line ? line + ' ' + w : w; if (g.measureText(t).width > maxW && line) { out.push(line); line = w; } else line = t; }
  if (line) out.push(line); return out.slice(0, max);
}
let cardBusy = false;
async function makeFortuneCard() {
  const r = current; if (!r || cardBusy) return; cardBusy = true; setTimeout(() => { cardBusy = false; }, 4000); toast('Ông đồ đang in thẻ quẻ…', 1500);
  const { c, g } = await baseCard(), tu = C.tuoi[r.giap], q = tu.que[r.topic][r.v], m = C.menh[r.menh];
  // measure first so the paper hugs its content
  g.font = '700 50px "Dancing Script"'; const tho = [...lines(g, q.tho[0], 800, 2), ...lines(g, q.tho[1], 800, 2)];
  g.font = '500 32px "Be Vietnam Pro"'; const giai = lines(g, q.giai, 800, 4);
  const mv = C.muivi[r.giap]; g.font = '600 31px "Be Vietnam Pro"'; const choc = lines(g, mv.cau, 740, 3);
  const top = 288, yTho = top + 470, yGiai = yTho + tho.length * 64 + 36, yBox = yGiai + giai.length * 44 + 4, boxH = 140 + choc.length * 42, bottom = yBox + boxH + 40;
  rr(g, 90, top, 900, bottom - top, 40); g.fillStyle = '#fff4dc'; g.fill(); g.lineWidth = 10; g.strokeStyle = '#e2a83c'; g.stroke();
  rr(g, 112, top + 22, 856, bottom - top - 44, 30); g.lineWidth = 3; g.strokeStyle = '#c9302a'; g.stroke();
  g.fillStyle = '#8a2a10'; g.font = '800 30px "Be Vietnam Pro"'; g.textAlign = 'left'; g.fillText(`QUẺ SỐ ${String(r.num).padStart(2, '0')}`, 150, top + 80);
  g.textAlign = 'right'; g.fillStyle = r.gold ? '#b8860b' : '#c4161c'; g.fillText((r.gold ? 'HOÀNG KIM' : q.muc).toUpperCase(), 930, top + 80);
  const gi = await img(`./giap-${r.giap}.webp`); if (gi) { const w = gi.width * 220 / gi.height; g.drawImage(gi, 130, top + 100, w, 220); g.drawImage(gi, 950 - w, top + 100, w, 220); }
  g.textAlign = 'center'; g.fillStyle = '#b3121a'; g.font = '700 200px Charm'; g.fillText(tu.chu, 540, top + 270);
  g.fillStyle = '#7a3a1a'; g.font = '700 32px "Be Vietnam Pro"'; g.fillText(`${r.name} · tuổi ${tu.ten} · ${C.ui.chude[r.topic].ten}`, 540, top + 380);
  g.fillStyle = '#5a1408'; g.font = '700 50px "Dancing Script"'; tho.forEach((l, i) => g.fillText(l, 540, yTho + i * 64));
  g.fillStyle = '#3a0d08'; g.font = '500 32px "Be Vietnam Pro"'; giai.forEach((l, i) => g.fillText(l, 540, yGiai + i * 44));
  rr(g, 140, yBox, 800, boxH, 22); g.fillStyle = '#ffe4b8'; g.fill(); g.setLineDash([12, 8]); g.strokeStyle = '#d0742a'; g.lineWidth = 3; g.stroke(); g.setLineDash([]);
  g.fillStyle = '#00783E'; g.font = '800 26px "Be Vietnam Pro"'; g.fillText('🌿 MÙI NĂM NAY CỦA BẠN', 540, yBox + 44);
  g.fillStyle = '#b3121a'; g.font = '700 58px Charm'; g.fillText(mv.vi, 540, yBox + 108);
  g.fillStyle = '#3a0d08'; g.font = '600 31px "Be Vietnam Pro"'; choc.forEach((l, i) => g.fillText(l, 540, yBox + 154 + i * 42));
  g.fillStyle = '#ffd56b'; g.font = '700 46px Charm'; g.fillText(`${m.ten} · mệnh ${Object.keys(EL_KEY).find(k => EL_KEY[k] === r.menh)}`, 540, Math.min(1420, bottom + 64));
  await footer(g, r.menh);
  openShare(c, fill(C.ui.chiase.khoe_mau, { muc: r.gold ? 'Hoàng Kim' : q.muc, tuoi: tu.ten }));
}
async function makeSongSinhCard() {
  const r = ssResult; if (!r || cardBusy) return; cardBusy = true; setTimeout(() => { cardBusy = false; }, 4000); const { c, g } = await baseCard();
  g.fillStyle = '#ffd56b'; g.font = '800 40px "Be Vietnam Pro"'; g.fillText('QUẺ SONG SINH', 540, 330);
  g.fillStyle = '#fff3d6'; g.font = '700 74px Charm'; wrap(g, `${r.p1.name} 💞 ${r.p2.name}`, 540, 440, 940, 84, 2);
  g.shadowColor = '#ff8a1c'; g.shadowBlur = 40; g.fillStyle = '#ffd56b'; g.font = '700 300px Charm'; g.fillText(`${r.score}%`, 540, 820); g.shadowBlur = 0;
  g.fillStyle = '#fff3d6'; g.font = '800 34px "Be Vietnam Pro"'; g.fillText('HỢP VỊ', 540, 880);
  rr(g, 110, 930, 860, 330, 30); g.fillStyle = '#2a0609cc'; g.fill(); g.strokeStyle = '#ffd56b88'; g.lineWidth = 3; g.stroke();
  g.fillStyle = '#fff3d6'; g.font = '600 34px "Be Vietnam Pro"'; g.fillStyle = '#ffd56b'; g.font = '800 30px "Be Vietnam Pro"'; g.fillText(r.kind.toUpperCase(), 540, 990); g.fillStyle = '#fff3d6'; g.font = '600 34px "Be Vietnam Pro"'; wrap(g, r.text, 540, 1045, 780, 48, 5);
  const [l1, l2] = await Promise.all([img(`./ly-${r.p1.menh.key}.webp`), img(`./ly-${r.p2.menh.key}.webp`)]);
  if (l1) g.drawImage(l1, 250 - l1.width * 300 / l1.height / 2, 1290, l1.width * 300 / l1.height, 300);
  if (l2) g.drawImage(l2, 830 - l2.width * 300 / l2.height / 2, 1290, l2.width * 300 / l2.height, 300);
  g.fillStyle = '#ffd56b'; g.font = '700 90px Charm'; g.fillText('+', 540, 1470);
  g.fillStyle = '#fff3d6'; g.font = '800 28px "Be Vietnam Pro"'; g.fillText('Chè hạt đác HAMICHEE · Nha Trang', 540, 1700); g.fillStyle = '#ffd56b'; g.font = '600 24px "Be Vietnam Pro"'; g.fillText(C.ui.chiase.hashtag, 540, 1740);
  openShare(c, `${r.p1.name} và ${r.p2.name} hợp vị ${r.score}% ở TUỔI GÌ CHÈ NẤY! Xem hai đứa mình bao nhiêu nè.`, ssLink(ssFrom ? r.p2 : r.p1));
}
let shareBlob = null, shareName = 'tuoi-gi-che-nay.png', shareText = '', shareUrl = '';
let shareObjUrl = null;
function setShareUrl(blob) { if (shareObjUrl) URL.revokeObjectURL(shareObjUrl); shareObjUrl = URL.createObjectURL(blob); return shareObjUrl; }
function stopShareVideo() { const v = $('share-vid'); v.pause(); v.removeAttribute('src'); v.load(); }
function openShare(c, text, url = PUBLIC_URL) {
  const from = screen; shareText = `${text} ${C.ui.chiase.hashtag}`; shareUrl = url;
  c.toBlob(b => { cardBusy = false; if (!b) { toast(C.ui.chuthich_loi); return; } if (screen !== from && from !== 'cam') return; shareBlob = b; shareName = 'tuoi-gi-che-nay.jpg'; stopShareVideo(); $('share-img').src = setShareUrl(b); $('share-img').style.display = ''; $('share-vid').style.display = 'none'; show('share'); if (IN_APP) toast('Nhấn giữ vào ảnh để lưu về máy nha!', 4000); }, 'image/jpeg', 0.9);
}
function openShareVideo(blob, ext) { shareBlob = blob; shareName = `tuoi-gi-che-nay.${ext}`; shareUrl = PUBLIC_URL; shareText = `Ly chè có Chồng Đác với Vợ Chè nhảy nè! ${C.ui.chiase.hashtag}`; const v = $('share-vid'); v.src = setShareUrl(blob); v.style.display = 'block'; $('share-img').style.display = 'none'; show('share'); v.play().catch(() => {}); }
$('share-go').addEventListener('click', async () => {
  if (!shareBlob) return; const file = new File([shareBlob], shareName, { type: shareBlob.type });
  try { if (navigator.canShare?.({ files: [file] })) { await navigator.share({ files: [file], text: `${shareText} ${shareUrl}`.trim() }); return; } } catch (e) { if (e?.name === 'AbortError') return; }
  if (IN_APP) { toast('Nhấn giữ vào ảnh để lưu, rồi đăng story nha! Mở bằng Chrome/Safari để chia sẻ nhanh hơn.', 4500); return; }
  try { if (navigator.share) { await navigator.share({ text: shareText, url: shareUrl }); saveBlob(); toast('Đã gửi link, ảnh cũng đã lưu về máy để bạn đăng kèm.'); return; } } catch (e) { if (e?.name === 'AbortError') return; }
  saveBlob(); toast('Đã lưu ảnh, mở Facebook/TikTok đăng lên nhé!');
});
function saveBlob() { if (!shareBlob) return; if (IN_APP) { toast('Nhấn giữ vào ảnh để lưu về máy nha!', 3500); return; } const a = document.createElement('a'), u = URL.createObjectURL(shareBlob); a.href = u; a.download = shareName; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 1500); }
$('share-save').addEventListener('click', () => { A.sfx('tap'); saveBlob(); });
ENTER.share = () => {};

// ---------------------------------------------------------------- camera: Chồng Đác & Vợ Chè dance on your real cup
let camStream = null, recording = false, recCancelled = false, camOpening = false;
async function openCam() {
  if (camStream || camOpening) return; camOpening = true;
  $('cam-cd').src = './cd-vui.webp'; $('cam-vc').src = './vc-mung.webp';
  try {
    const s = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: 'environment' }, width: { ideal: 1280 }, height: { ideal: 1920 } }, audio: false });
    if (screen !== 'hub') { s.getTracks().forEach(t => t.stop()); return; }
    camStream = s; $('cam-video').srcObject = s; show('cam'); await $('cam-video').play().catch(() => {});
  } catch { toast(IN_APP ? 'Trình duyệt trong app chưa cho mở camera, bạn mở link bằng Chrome/Safari nha!' : 'Không mở được camera. Bạn cho phép camera trong cài đặt trình duyệt nhé!', 4000); }
  finally { camOpening = false; }
}
function closeCam(cancelRec = true) { if (recording && cancelRec) recCancelled = true; camStream?.getTracks().forEach(t => t.stop()); camStream = null; recording = false; $('cam-rec').textContent = '⏺ Quay 6s'; }
addEventListener('pagehide', () => closeCam());
document.addEventListener('visibilitychange', () => { if (document.hidden && screen === 'cam') { closeCam(); show('hub'); } });
$('cam-close').addEventListener('click', () => { closeCam(); show('hub'); });
function drawCamFrame(g, W, H, t) {
  const v = $('cam-video'); if (v.videoWidth) { const s = Math.max(W / v.videoWidth, H / v.videoHeight); g.drawImage(v, (W - v.videoWidth * s) / 2, (H - v.videoHeight * s) / 2, v.videoWidth * s, v.videoHeight * s); }
  const h = H * 0.34, base = H * 0.84;
  for (const [el, left, period, amp, rot] of [[$('cam-cd'), true, 1.1, 16, 0.08], [$('cam-vc'), false, 1.3, 12, 0.08]]) {
    if (!el.naturalWidth) continue; const w = el.naturalWidth * h / el.naturalHeight, ph = (t / period) * Math.PI * 2;
    const x = left ? W * 0.02 : W * 0.98 - w, dy = Math.sin(ph) * amp * (H / 844), r = Math.sin(ph + (left ? 0 : 1)) * rot;
    g.save(); g.translate(x + w / 2, base - h / 2 - Math.abs(dy)); g.rotate(r); g.drawImage(el, -w / 2, -h / 2, w, h); g.restore();
  }
  g.fillStyle = '#ffd56b'; g.font = `700 ${Math.round(W * 0.07)}px Charm`; g.textAlign = 'center'; g.shadowColor = '#000'; g.shadowBlur = 12; g.fillText('Tuổi Gì Chè Nấy', W / 2, H * 0.08); g.font = `800 ${Math.round(W * 0.03)}px "Be Vietnam Pro"`; g.fillText('HAMICHEE · Tết Đinh Mùi 2027', W / 2, H * 0.115); g.shadowBlur = 0;
}
$('cam-shot').addEventListener('click', () => {
  const c = document.createElement('canvas'); c.width = 1080; c.height = 1920; A.sfx('shutter'); flash(0.9);
  drawCamFrame(c.getContext('2d'), 1080, 1920, performance.now() / 1000); closeCam();
  shareText = ''; openShare(c, 'Ly chè bản mệnh của mình có Chồng Đác với Vợ Chè nhảy múa nè!');
});
$('cam-rec').addEventListener('click', () => {
  if (recording || !window.MediaRecorder) { if (!window.MediaRecorder) toast('Máy này chưa quay được, chụp ảnh nhé!'); return; }
  const c = document.createElement('canvas'); c.width = 720; c.height = 1280; const g = c.getContext('2d');
  const stream = c.captureStream(30); const aud = kit.getMediaStream?.(); aud?.getAudioTracks().forEach(t => stream.addTrack(t));
  const mime = ['video/mp4;codecs=avc1', 'video/mp4', 'video/webm;codecs=vp9', 'video/webm'].find(m => MediaRecorder.isTypeSupported?.(m)) || '';
  let rec; try { rec = new MediaRecorder(stream, mime ? { mimeType: mime, videoBitsPerSecond: 4e6 } : undefined); } catch { toast('Máy này chưa quay được, chụp ảnh nhé!'); return; }
  const chunks = []; rec.ondataavailable = e => e.data.size && chunks.push(e.data);
  rec.onstop = () => { stream.getTracks().forEach(t => { if (t.kind === 'video') t.stop(); }); const type = rec.mimeType || mime || 'video/webm'; if (recCancelled) { recCancelled = false; return; } closeCam(false); openShareVideo(new Blob(chunks, { type }), type.includes('mp4') ? 'mp4' : 'webm'); };
  rec.onerror = () => { recording = false; toast('Quay bị lỗi, chụp ảnh nhé!'); };
  recCancelled = false; recording = true; try { rec.start(250); } catch { recording = false; toast('Máy này chưa quay được, chụp ảnh nhé!'); return; } const t0 = performance.now(); A.sfx('chime');
  (function loop(now) { if (!recording) { if (rec.state !== 'inactive') rec.stop(); return; } const el = (now - t0) / 1000; drawCamFrame(g, 720, 1280, now / 1000); $('cam-rec').textContent = `⏺ ${Math.max(0, 6 - el).toFixed(0)}s`; if (el >= 6) { recording = false; rec.stop(); return; } requestAnimationFrame(loop); })(t0);
});

// ---------------------------------------------------------------- keyboard (desktop)
addEventListener('keydown', e => {
  if (e.target.matches?.('input,select,textarea')) return;
  if (screen === 'pray' && (e.code === 'Space' || e.code === 'Enter')) { e.preventDefault(); prayHold = true; }
  if (screen === 'shake' && (e.code === 'Space' || e.code === 'Enter' || e.code.startsWith('Arrow'))) { e.preventDefault(); if (!e.repeat) shakeInput(10); }
  if (screen === 'attack' && (e.code === 'Space' || e.code === 'Enter')) { e.preventDefault(); if (!e.repeat) autoFire(); }
});
addEventListener('keyup', e => { if (e.code === 'Space' || e.code === 'Enter') prayHold = false; });
addEventListener('keydown', e => { if (screen !== 'pour') return; if (e.code === 'ArrowRight') pourKey = clamp(pourKey + 0.08, 0, 1); if (e.code === 'ArrowLeft') pourKey = clamp(pourKey - 0.08, 0, 1); });

// ---------------------------------------------------------------- main loop
let lastT = performance.now(), frames = 0, fps = 60, fpsT = lastT, ambientT = 2, halfFrame = false;
const PANEL_SCREENS = ['form', 'topic', 'book', 'ss', 'share'];
function adaptQuality() {
  if (screen === 'cam' || document.hidden) return;
  if (fps < 52) quality.lowT++; else quality.lowT = Math.max(0, quality.lowT - 1);
  if (quality.lowT >= 2 && quality.dpr > 1) { quality.dpr = Math.max(1, quality.dpr - 0.25); resize(); if (quality.dpr === 1) { quality.fx = 0.55; vfx.get('motes')?.stop(); post.comp.uniforms.strength.value = 0.5; if (stage.fallMai) stage.fallMai.mesh.visible = false; } quality.lowT = 0; }
}
function frame(now) {
  let dt = Math.min(0.05, (now - lastT) / 1000); lastT = now; frames++; if (now - fpsT > 1000) { fps = frames; frames = 0; fpsT = now; adaptQuality(); }
  if (stage.freeze > 0) { stage.freeze -= dt; dt *= 0.05; }
  const covered = PANEL_SCREENS.includes(screen); halfFrame = !halfFrame;
  if (screen !== 'cam' && !(covered && halfFrame && quality.fx < 1)) { if (covered && quality.fx < 1) dt *= 2;
    stepLogic(dt * 1000); updatePray(dt); updatePour(dt); updateAttackHud();
    ambientT -= dt;
    if (ambientT <= 0 && ['title', 'reveal', 'ly', 'hub', 'ssres'].includes(screen)) { launchRocket(rnd(-2.4, 2.4), rnd(2.6, 5), rnd(-7.5, -5.5), rnd(0.8, 1.1)); ambientT = rnd(2.4, 4.6); }
    updateStage(dt); post.render(scene, camera);
  }
  requestAnimationFrame(frame);
}

// ---------------------------------------------------------------- test hook + boot
window.__omGame = {
  getState: () => ({ screen, ...L.summarize(gs), step: gs.phase, phase: gs.result ?? (['shake', 'attack'].includes(screen) ? 'playing' : 'menu'), selfId: gs.selfId, players: gs.players, bossHp: boss().hp, profile: me && { name: me.name, year: me.year, giap: me.giap.key, menh: me.menh.key }, fortune: current && { topic: current.topic, num: current.num, muc: C.tuoi[current.giap].que[current.topic][current.v].muc } }),
  getPour: () => ({ ...pour.state(), tilt: +pourTilt.toFixed(2) }),
  setPourTilt: t => { pourKey = t; },
  getFight: () => ({ plaques: plaques.filter(p => p.alive).length, answered: hhAnswered, shots: shots.length, cracks: actors.boss?.userData.toon.crackLevel }),
  getCam: () => ({ x: +camera.position.x.toFixed(4), y: +camera.position.y.toFixed(4), z: +camera.position.z.toFixed(4), rz: +camera.rotation.z.toFixed(5), shake: +stage.camShake.toFixed(3), act: Object.fromEntries(Object.entries(actors).filter(([, v]) => v?.visible).map(([k, v]) => [k, [+v.position.x.toFixed(3), +v.position.y.toFixed(3), +v.rotation.z.toFixed(3)]])) }),
  getStats: () => ({ fps, tick: ctx.tick, drawCalls: post.sceneCalls, triangles: post.sceneTris, entities: scene.children.length }),
  sendAction(a) {
    unlockAudio();
    if (!me) { me = profileOf('Khách', 2000, false); current = fortuneFor(me, 'tailoc').rec; }
    if (a?.type === 'shake') { if (screen !== 'shake') show('shake'); return shakeInput(a.power ?? 10); }
    if (a?.type === 'hit') { if (screen !== 'attack') show('attack'); return autoFire(); }
    if (a?.type === 'pour') { show('pour'); return true; }
    if (a?.type === 'show' && Q.has('debug')) { show(a.name); return true; }
    if (a?.type === 'restart') { show('title'); return true; }
    return send(a);
  },
};

async function boot() {
  resize();
  let done = 0; const lt = $('load-text');
  await Promise.all(ASSETS.map(n => loadTex(n).then(() => { done++; lt.textContent = `Ông đồ đang mài mực… ${Math.round(done / ASSETS.length * 100)}%`; })));
  await document.fonts?.ready?.catch?.(() => {});
  buildScene(); resize(); for (const k of GIAP) img(`./giap-${k}.webp`);
  requestAnimationFrame(frame);
  const ss = Q.get('ss');
  if (ss) { try { const d = JSON.parse(decodeURIComponent(escape(atob(ss)))); ssFrom = profileOf(String(d.n ?? '').trim().slice(0, 24) || 'Bạn ấy', clamp(Math.round(+d.y) || 2000, 1950, 2020), !!d.e); } catch { ssFrom = null; } }
  if (Q.has('autostart')) { me = profileOf('Khách', 2000, false); current = fortuneFor(me, 'tailoc').rec; show('shake'); return; }
  if (ssFrom) { show('ss'); return; }
  show('title'); setTimeout(() => fireworkShow(3), 400);
}
boot().catch(err => { console.error(err); $('load-text').textContent = C.ui.chuthich_loi; });
