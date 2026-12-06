// HAMICHEE 3D cast, built from primitives as glossy vinyl toys (bám theo ảnh turnaround trong Brand kit).
// Each model is ~1 unit tall with feet at y=0, facing +z. Poses are procedural so limbs wave, throw, dance.
import * as THREE from './three.module.min.js';

const lerp = (a, b, t) => a + (b - a) * t;
const vinyl = (color, o = {}) => new THREE.MeshPhysicalMaterial({ color, roughness: 0.38, clearcoat: 0.9, clearcoatRoughness: 0.18, sheen: 0.4, sheenRoughness: 0.5, sheenColor: new THREE.Color('#ffffff'), ...o });
const matte = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.75, ...o });
const SPH = new THREE.SphereGeometry(1, 28, 20);
function mesh(geo, mat, x = 0, y = 0, z = 0, sx = 1, sy = sx, sz = sx) { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.scale.set(sx, sy, sz); return m; }
const ball = (mat, r, x, y, z, sx = 1, sy = 1, sz = 1) => mesh(SPH, mat, x, y, z, r * sx, r * sy, r * sz);
const cap = (r, len, mat) => new THREE.Mesh(new THREE.CapsuleGeometry(r, len, 6, 14), mat);
// point on an ellipsoid's front surface (for eyes/cheeks)
const onFace = (rx, ry, rz, x, y, lift = 0) => (rz + lift) * Math.sqrt(Math.max(0, 1 - (x / rx) ** 2 - (y / ry) ** 2));

function eye(group, x, y, z, r, white = true) {
  const e = new THREE.Group(); e.position.set(x, y, z); group.add(e);
  e.add(ball(vinyl('#1a1410', { roughness: 0.15, clearcoat: 1 }), r, 0, 0, 0, 1, 1.15, 0.55));
  if (white) { e.add(ball(new THREE.MeshBasicMaterial({ color: '#ffffff' }), r * 0.32, r * 0.3, r * 0.4, r * 0.45)); e.add(ball(new THREE.MeshBasicMaterial({ color: '#ffffff' }), r * 0.15, -r * 0.3, -r * 0.3, r * 0.5)); }
  return e;
}
function limb(parent, x, y, z) { const g = new THREE.Group(); g.position.set(x, y, z); parent.add(g); return g; }

// ------------------------------------------------------------------ pose engine shared by cast
class Toon {
  constructor(root, rig, kind) {
    this.root = root; this.rig = rig; this.kind = kind; this.pose = 'idle'; this.t = Math.random() * 6;
    this.actT = 0; this.act = null; this.talkT = 0; this.flinch = 0; this.hopT = 0; this.shake = 0;
    this.cur = { aLx: 0, aLz: -0.3, aRx: 0, aRz: 0.3, hx: 0, hz: 0, by: 0, bry: 0, lL: 0, lR: 0, sq: 1 };
  }
  setPose(p) { this.pose = p; }
  play(a) { this.act = a; this.actT = 0; if (a === 'hop') this.hopT = 1; }
  talk(sec) { this.talkT = Math.max(this.talkT, sec); }
  hit() { this.flinch = 1; }
  target(t) {
    const s = Math.sin, T = { aLx: 0, aLz: -0.32 - s(t * 2) * 0.05, aRx: 0, aRz: 0.32 + s(t * 2) * 0.05, hx: 0, hz: s(t * 1.3) * 0.06, by: Math.abs(s(t * 2.2)) * 0.008, bry: 0, lL: 0, lR: 0, sq: 1 + s(t * 2.2) * 0.012 };
    switch (this.pose) {
      case 'wave': T.aRz = 2.55 + s(t * 8) * 0.4; T.hz = 0.12; break;
      case 'cheer': T.aRz = 2.6 + s(t * 11) * 0.3; T.aLz = -2.6 - s(t * 11 + 1) * 0.3; T.by = Math.abs(s(t * 5.5)) * 0.05; T.sq = 1 + s(t * 11) * 0.03; break;
      case 'pray': T.aLx = -1.25; T.aRx = -1.25; T.aLz = 0.42; T.aRz = -0.42; T.hx = 0.12 + s(t * 1.5) * 0.04; T.hz = 0; break;
      case 'hold': { const e = this.shake; T.aLx = -1.5 + s(t * 32) * 0.35 * e; T.aRx = -1.5 + s(t * 32 + 0.5) * 0.35 * e; T.aLz = 0.35; T.aRz = -0.35; T.by = Math.abs(s(t * 16)) * 0.04 * e; T.hz = s(t * 20) * 0.08 * e; break; }
      case 'dance': T.aRz = 1.4 + s(t * 6) * 1.1; T.aLz = -1.4 + s(t * 6) * 1.1; T.bry = s(t * 3) * 0.35; T.by = Math.abs(s(t * 6)) * 0.05; T.lL = s(t * 6) * 0.4; T.lR = -s(t * 6) * 0.4; T.hz = s(t * 6) * 0.12; break;
      case 'explain': T.aRx = -0.9 + s(t * 3) * 0.25; T.aRz = 0.5; T.hx = s(t * 2.5) * 0.06; T.hz = 0.08; break;
      case 'menace': T.aRz = 1.1 + s(t * 2.4) * 0.35; T.aLz = -2.2 + s(t * 3.1) * 0.25; T.aLx = -0.3; T.hz = s(t * 1.7) * 0.08; T.bry = s(t * 0.9) * 0.15; break;
      case 'laugh': T.aRz = 1.6 + s(t * 14) * 0.2; T.aLz = -2.3; T.by = Math.abs(s(t * 14)) * 0.03; T.hx = -0.15; T.sq = 1 + s(t * 14) * 0.04; break;
      case 'dizzy': T.aRz = 0.6 + s(t * 4) * 0.5; T.aLz = -0.6 + s(t * 4 + 2) * 0.5; T.bry = s(t * 4) * 0.4; T.hz = s(t * 4) * 0.25; break;
    }
    if (this.act === 'throw') { const e = this.actT / 0.42; if (e < 0.4) { T.aRx = 1.4; T.aRz = 0.6; } else { T.aRx = -2.2; T.aRz = 0.3; } if (e >= 1) this.act = null; }
    if (this.act === 'nod') { T.hx = Math.sin(this.actT * 14) * 0.25; if (this.actT > 0.6) this.act = null; }
    return T;
  }
  update(dt) {
    this.t += dt; this.actT += dt; const T = this.target(this.t), c = this.cur, k = 1 - Math.exp(-dt * (this.pose === 'hold' || this.pose === 'cheer' || this.act ? 22 : 9));
    for (const key in T) c[key] = lerp(c[key], T[key], k);
    const r = this.rig; this.flinch = Math.max(0, this.flinch - dt * 3.5); this.hopT = Math.max(0, this.hopT - dt * 2.8);
    const hop = Math.sin(this.hopT * Math.PI) * 0.16, fl = this.flinch;
    r.armL.rotation.set(c.aLx, 0, c.aLz); r.armR.rotation.set(c.aRx, 0, c.aRz);
    if (r.legL) { r.legL.rotation.x = c.lL; r.legR.rotation.x = c.lR; }
    r.head.rotation.set(c.hx - fl * 0.25, 0, c.hz + Math.sin(this.t * 40) * fl * 0.2);
    r.body.position.y = c.by + hop; r.body.rotation.y = c.bry;
    const sq = c.sq * (1 - fl * 0.12); r.body.scale.set(1 / Math.sqrt(sq) * (1 + fl * 0.1), sq, 1 / Math.sqrt(sq) * (1 + fl * 0.1));
    this.talkT = Math.max(0, this.talkT - dt);
    if (r.mouth) { const open = this.talkT > 0 ? 0.35 + Math.abs(Math.sin(this.t * 17)) * 0.9 + Math.abs(Math.sin(this.t * 7)) * 0.3 : 0.35; r.mouth.scale.y = lerp(r.mouth.scale.y, r.mouthBase * open / 0.35 * 0.35, 1 - Math.exp(-dt * 25)); }
    // blink
    if (r.eyes) { const b = (this.t % 3.7) < 0.12 ? 0.1 : 1; for (const e of r.eyes) e.scale.y = lerp(e.scale.y, b, 0.6); }
  }
}

// ------------------------------------------------------------------ Chồng Đác (hạt đác, nón xanh, tạp dề)
export function makeChongDac() {
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body);
  const cream = vinyl('#f7eed6', { roughness: 0.28, clearcoat: 1, sheenColor: new THREE.Color('#fff8e0') });
  const shirt = vinyl('#a8dc8e'), apron = vinyl('#1d6b3f', { roughness: 0.55, clearcoat: 0.4 }), shorts = matte('#33403a'), shoe = vinyl('#7a4a28'), green = vinyl('#1f8f4d'), pink = vinyl('#ff9eb0', { roughness: 0.6, clearcoat: 0.2 });
  const legL = limb(body, -0.075, 0.2, 0), legR = limb(body, 0.075, 0.2, 0);
  for (const lg of [legL, legR]) { const th = cap(0.055, 0.07, shorts); th.position.y = -0.07; lg.add(th); lg.add(ball(shoe, 0.065, 0, -0.165, 0.025, 1, 0.6, 1.45)); }
  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.175, 0.26, 28), shirt); torso.position.y = 0.33; body.add(torso);
  body.add(ball(shirt, 0.15, 0, 0.45, 0, 1, 0.35, 1));
  const ap = new THREE.Mesh(new THREE.CylinderGeometry(0.157, 0.183, 0.22, 24, 1, true, -1.0, 2.0), apron); ap.material.side = THREE.DoubleSide; ap.position.y = 0.31; body.add(ap);
  { const tex = labelTex(['VỊ NHÀ', 'MÁT LÀNH'], '#1d6b3f', '#ffe27a', 256, 128); const lb = new THREE.Mesh(new THREE.CylinderGeometry(0.186, 0.19, 0.1, 24, 1, true, -0.7, 1.4), new THREE.MeshStandardMaterial({ map: tex, transparent: true, roughness: 0.6 })); lb.position.y = 0.3; body.add(lb); }
  const armL = limb(body, -0.165, 0.43, 0), armR = limb(body, 0.165, 0.43, 0);
  for (const a of [armL, armR]) { const u = cap(0.042, 0.11, shirt); u.position.y = -0.08; a.add(u); a.add(ball(cream, 0.055, 0, -0.19, 0)); }
  const head = limb(body, 0, 0.44, 0);
  const rx = 0.27, ry = 0.3, rz = 0.25, hy = 0.25;
  head.add(ball(cream, 1, 0, hy, 0, rx, ry, rz));
  const eyes = [eye(head, -0.09, hy + 0.02, onFace(rx, ry, rz, 0.09, 0.02, -0.005), 0.042), eye(head, 0.09, hy + 0.02, onFace(rx, ry, rz, 0.09, 0.02, -0.005), 0.042)];
  for (const s of [-1, 1]) head.add(ball(pink, 0.05, s * 0.16, hy - 0.06, onFace(rx, ry, rz, 0.16, -0.06, -0.012), 1, 0.62, 0.3));
  const mouth = ball(vinyl('#8a2433', { roughness: 0.4 }), 0.048, 0, hy - 0.09, onFace(rx, ry, rz, 0, -0.09, -0.012), 1, 0.35, 0.35); head.add(mouth);
  const capTop = new THREE.Mesh(new THREE.SphereGeometry(0.262, 28, 14, 0, Math.PI * 2, 0, Math.PI / 2), green); capTop.position.set(0, hy + 0.08, -0.01); capTop.scale.set(1.04, 0.78, 1.02); capTop.rotation.x = -0.18; head.add(capTop);
  const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.2, 0.022, 28, 1, false, -Math.PI / 2, Math.PI), green); brim.position.set(0, hy + 0.1, 0.12); brim.rotation.x = 0.22; brim.scale.z = 1.25; head.add(brim);
  head.add(ball(vinyl('#ffd23a'), 0.03, 0, hy + 0.28, -0.03));
  const rig = { body, head, armL, armR, legL, legR, mouth, mouthBase: mouth.scale.y, eyes };
  return new Toon(root, rig, 'cd');
}

// ------------------------------------------------------------------ Vợ Chè (thân ly chè, tóc búi, hoa trắng)
export function makeVoChe() {
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body);
  const skin = vinyl('#ffe2cc', { roughness: 0.35 }), hair = vinyl('#5b3420', { roughness: 0.45 }), green = vinyl('#1f8f4d'), white = vinyl('#ffffff', { roughness: 0.3 }), pink = vinyl('#ff9eb0', { roughness: 0.6, clearcoat: 0.2 });
  const legL = limb(body, -0.06, 0.13, 0), legR = limb(body, 0.06, 0.13, 0);
  for (const lg of [legL, legR]) { const th = cap(0.035, 0.06, skin); th.position.y = -0.05; lg.add(th); lg.add(ball(green, 0.05, 0, -0.115, 0.02, 1, 0.6, 1.35)); }
  // the cup: glass shell + layered chè (thạch xanh, đác rim, nước cốt dừa)
  const layers = [['#69c25a', 0.12, 0.2, 0.152, 0.163], ['#b9783a', 0.2, 0.31, 0.163, 0.18], ['#fff3d8', 0.31, 0.43, 0.18, 0.196]];
  for (const [c, y0, y1, rb, rt] of layers) { const m = new THREE.Mesh(new THREE.CylinderGeometry(rt - 0.012, rb - 0.012, y1 - y0, 28), vinyl(c, { roughness: 0.3 })); m.position.y = (y0 + y1) / 2; body.add(m); }
  for (let i = 0; i < 9; i++) { const a = i / 9 * Math.PI * 2 + 0.3; body.add(ball(vinyl('#fff6dc', { roughness: 0.15 }), 0.03, Math.sin(a) * 0.15, 0.24 + (i % 3) * 0.022, Math.cos(a) * 0.15, 0.8, 1.1, 0.8)); }
  const glass = new THREE.Mesh(new THREE.CylinderGeometry(0.205, 0.158, 0.35, 32, 1, true), new THREE.MeshPhysicalMaterial({ color: '#eaf8ff', transparent: true, opacity: 0.3, roughness: 0.05, clearcoat: 1, side: THREE.DoubleSide, depthWrite: false }));
  glass.position.y = 0.285; glass.renderOrder = 2; body.add(glass);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.205, 0.016, 10, 36), white); rim.rotation.x = Math.PI / 2; rim.position.y = 0.46; body.add(rim);
  const straw = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.42, 10), vinyl('#ff4a5a')); straw.position.set(0.12, 0.62, -0.06); straw.rotation.z = -0.35; body.add(straw);
  const armL = limb(body, -0.2, 0.42, 0), armR = limb(body, 0.2, 0.42, 0);
  for (const a of [armL, armR]) { const u = cap(0.03, 0.12, skin); u.position.y = -0.08; a.add(u); a.add(ball(skin, 0.042, 0, -0.18, 0)); }
  const head = limb(body, 0, 0.45, 0);
  const rx = 0.23, ry = 0.235, rz = 0.215, hy = 0.21;
  head.add(ball(skin, 1, 0, hy, 0, rx, ry, rz));
  const hairCap = new THREE.Mesh(new THREE.SphereGeometry(0.245, 28, 16, 0, Math.PI * 2, 0, Math.PI * 0.52), hair); hairCap.position.set(0, hy + 0.02, -0.02); hairCap.rotation.x = -0.42; head.add(hairCap);
  head.add(ball(hair, 0.11, 0, hy + 0.2, -0.13));
  const band = new THREE.Mesh(new THREE.TorusGeometry(0.232, 0.022, 10, 40), green); band.position.set(0, hy + 0.06, -0.02); band.rotation.x = Math.PI / 2 - 0.55; head.add(band);
  for (const [fx, fy, fz] of [[0.12, hy + 0.2, -0.04], [0.06, hy + 0.27, -0.1], [-0.1, hy + 0.23, -0.05]]) {
    const f = new THREE.Group(); f.position.set(fx, fy, fz); head.add(f);
    for (let p = 0; p < 5; p++) { const a = p / 5 * Math.PI * 2; f.add(ball(white, 0.028, Math.cos(a) * 0.03, Math.sin(a) * 0.03, 0, 1, 1, 0.5)); }
    f.add(ball(vinyl('#ffcf3a'), 0.017, 0, 0, 0.01));
  }
  const eyes = [eye(head, -0.08, hy + 0.0, onFace(rx, ry, rz, 0.08, 0, -0.004), 0.038), eye(head, 0.08, hy + 0.0, onFace(rx, ry, rz, 0.08, 0, -0.004), 0.038)];
  for (const s of [-1, 1]) head.add(ball(pink, 0.04, s * 0.135, hy - 0.06, onFace(rx, ry, rz, 0.135, -0.06, -0.01), 1, 0.6, 0.3));
  const mouth = ball(vinyl('#c2384a', { roughness: 0.4 }), 0.038, 0, hy - 0.085, onFace(rx, ry, rz, 0, -0.085, -0.01), 1, 0.35, 0.35); head.add(mouth);
  const rig = { body, head, armL, armR, legL, legR, mouth, mouthBase: mouth.scale.y, eyes };
  return new Toon(root, rig, 'vc');
}

// ------------------------------------------------------------------ Chúa Tể Chất Bảo Quản (lọ thủy tinh, vương miện, bom)
export function makeChuaTe() {
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body);
  const black = vinyl('#141414', { roughness: 0.3 }), glove = vinyl('#ffffff', { roughness: 0.35 }), gold = new THREE.MeshStandardMaterial({ color: '#ffc93a', metalness: 1, roughness: 0.22, emissive: '#3a2400' });
  const legL = limb(body, -0.11, 0.17, 0), legR = limb(body, 0.11, 0.17, 0);
  for (const lg of [legL, legR]) { const th = cap(0.03, 0.12, black); th.position.y = -0.08; lg.add(th); lg.add(ball(glove, 0.06, 0, -0.165, 0.03, 1.2, 0.7, 1.5)); }
  const by = 0.45, R = 0.31;
  const liquidMat = new THREE.MeshPhysicalMaterial({ color: '#8b3dff', emissive: '#4a12a8', emissiveIntensity: 0.7, roughness: 0.2, clearcoat: 1 });
  const liquid = new THREE.Mesh(new THREE.SphereGeometry(R - 0.03, 32, 20, 0, Math.PI * 2, Math.PI * 0.33, Math.PI * 0.67), liquidMat); liquid.position.y = by; body.add(liquid);
  const surfR = (R - 0.03) * Math.sin(Math.PI * 0.33), surfY = (R - 0.03) * Math.cos(Math.PI * 0.33);
  const surfMat = new THREE.MeshStandardMaterial({ color: '#8dff4a', emissive: '#3fbf10', emissiveIntensity: 0.9, roughness: 0.3, side: THREE.DoubleSide });
  const surf = new THREE.Mesh(new THREE.CircleGeometry(surfR, 32), surfMat); surf.rotation.x = -Math.PI / 2; surf.position.y = by + surfY; body.add(surf);
  const bubbles = []; for (let i = 0; i < 7; i++) { const b = ball(new THREE.MeshBasicMaterial({ color: '#d8b8ff', transparent: true, opacity: 0.8 }), 0.018 + Math.random() * 0.02, (Math.random() - 0.5) * 0.3, by - 0.2, (Math.random() - 0.5) * 0.2); b.userData.sp = 0.08 + Math.random() * 0.1; b.userData.ph = Math.random(); body.add(b); bubbles.push(b); }
  const glassMat = new THREE.MeshPhysicalMaterial({ color: '#dff4ff', transparent: true, opacity: 0.26, roughness: 0.04, clearcoat: 1, clearcoatRoughness: 0.05, depthWrite: false, emissive: '#ffffff', emissiveIntensity: 0 });
  const glass = ball(glassMat, R, 0, by, 0); glass.renderOrder = 3; body.add(glass);
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.13, 0.12, 24, 1, true), glassMat); neck.position.y = by + R + 0.02; neck.renderOrder = 3; body.add(neck);
  const cork = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.083, 0.1, 20), vinyl('#a8743e', { roughness: 0.8, clearcoat: 0.1 })); cork.position.y = by + R + 0.1; body.add(cork);
  const crown = new THREE.Group(); crown.position.y = by + R + 0.16; crown.rotation.z = 0.12; body.add(crown);
  crown.add(new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.105, 0.06, 20, 1, true), gold));
  for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; const sp = new THREE.Mesh(new THREE.ConeGeometry(0.03, 0.08, 8), gold); sp.position.set(Math.sin(a) * 0.115, 0.06, Math.cos(a) * 0.115); crown.add(sp); crown.add(ball(vinyl('#ff2a3a', { roughness: 0.1 }), 0.016, Math.sin(a) * 0.12, 0.0, Math.cos(a) * 0.12)); }
  // angry face painted on the glass
  const glowEye = new THREE.MeshStandardMaterial({ color: '#fff27a', emissive: '#ffd21a', emissiveIntensity: 1.6 });
  const eyes = [];
  for (const s of [-1, 1]) {
    const e = new THREE.Group(); e.position.set(s * 0.1, by + 0.08, onFace(R, R, R, 0.1, 0.08, 0.006)); body.add(e); eyes.push(e);
    e.add(ball(glowEye, 0.05, 0, 0, 0, 1.25, 0.75, 0.35)); e.add(ball(new THREE.MeshBasicMaterial({ color: '#d0101a' }), 0.02, -s * 0.008, -0.005, 0.016));
    const brow = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.03, 0.02), black); brow.position.set(s * 0.1, by + 0.155, onFace(R, R, R, 0.1, 0.155, 0.012)); brow.rotation.z = s * 0.45; body.add(brow);
  }
  const mouth = new THREE.Mesh(new THREE.TorusGeometry(0.085, 0.017, 8, 24, Math.PI), black); mouth.rotation.z = Math.PI; mouth.position.set(0, by - 0.0, onFace(R, R, R, 0, -0.04, 0.008)); body.add(mouth);
  { const tex = labelTex(['CHẤT BẢO QUẢN', 'E-999 · HẠN: MÃI MÃI'], '#fff3d0', '#7a1020', 512, 160); const lb = new THREE.Mesh(new THREE.CylinderGeometry(R + 0.006, R + 0.006, 0.12, 32, 1, true, -0.85, 1.7), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.7 })); lb.position.y = by - 0.13; body.add(lb); }
  // crack overlay (drawn progressively as the jar takes hits)
  const crackCv = document.createElement('canvas'); crackCv.width = 1024; crackCv.height = 512; const crackTex = new THREE.CanvasTexture(crackCv); crackTex.colorSpace = THREE.SRGBColorSpace;
  const crack = ball(new THREE.MeshBasicMaterial({ map: crackTex, transparent: true, depthWrite: false, opacity: 0.95 }), R + 0.004, 0, by, 0); crack.renderOrder = 4; body.add(crack);
  // rubber-hose arms; left glove holds a cartoon bomb
  const armL = limb(body, -R + 0.02, by + 0.02, 0), armR = limb(body, R - 0.02, by + 0.02, 0);
  for (const a of [armL, armR]) { const u = cap(0.028, 0.2, black); u.position.y = -0.12; a.add(u); a.add(ball(glove, 0.065, 0, -0.26, 0, 1.1, 1, 0.9)); }
  const bomb = new THREE.Group(); bomb.position.set(0, -0.33, 0.04); armL.add(bomb);
  bomb.add(ball(vinyl('#1c1c26', { roughness: 0.2 }), 0.1, 0, 0, 0)); const fuse = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 0.08, 6), vinyl('#c8a070')); fuse.position.set(0.04, 0.1, 0); fuse.rotation.z = -0.5; bomb.add(fuse);
  const spark = new THREE.Object3D(); spark.position.set(0.065, 0.14, 0); bomb.add(spark);
  const head = limb(body, 0, by + R, 0); // face is part of the jar; 'head' rocks the cork+crown
  head.add(crown); head.add(cork); crown.position.y = 0.16; cork.position.y = 0.1;
  const rig = { body, head, armL, armR, legL, legR, eyes };
  const toon = new Toon(root, rig, 'boss'); toon.pose = 'menace';
  toon.glassMat = glassMat; toon.liquidMat = liquidMat; toon.spark = spark; toon.mouthMesh = mouth;
  toon.crackLevel = 0;
  toon.setCracks = n => {
    n = Math.max(0, Math.min(5, n)); if (n === toon.crackLevel) return; const g = crackCv.getContext('2d');
    if (n < toon.crackLevel) g.clearRect(0, 0, 1024, 512);
    for (let k = toon.crackLevel < n ? toon.crackLevel : 0; k < n; k++) {
      const cx = 256 + (Math.random() - 0.5) * 180, cy = 230 + (Math.random() - 0.5) * 150;
      g.lineCap = 'round';
      for (let b = 0; b < 6 + k; b++) {
        let x = cx, y = cy, a = Math.random() * Math.PI * 2; g.beginPath(); g.moveTo(x, y);
        const len = 40 + Math.random() * (60 + k * 25);
        for (let s = 0; s < 6; s++) { a += (Math.random() - 0.5) * 0.9; x += Math.cos(a) * len / 6; y += Math.sin(a) * len / 6 * 0.9; g.lineTo(x, y); }
        g.strokeStyle = 'rgba(255,255,255,0.95)'; g.lineWidth = 3.2; g.stroke(); g.strokeStyle = 'rgba(40,60,90,0.6)'; g.lineWidth = 1.2; g.stroke();
      }
    }
    crackTex.needsUpdate = true; toon.crackLevel = n;
  };
  const baseUpdate = toon.update.bind(toon);
  toon.update = dt => {
    baseUpdate(dt); const t = toon.t;
    for (const b of bubbles) { const p = (t * b.userData.sp + b.userData.ph) % 1; b.position.y = by - 0.22 + p * 0.33; b.material.opacity = 0.8 * Math.sin(p * Math.PI); }
    surf.position.y = by + surfY + Math.sin(t * 3) * 0.008; liquidMat.emissiveIntensity = 0.6 + Math.sin(t * 2.6) * 0.15;
    glassMat.emissiveIntensity = toon.flinch > 0.75 ? 1.4 : glassMat.emissiveIntensity * 0.8;
    for (const e of eyes) e.scale.y = toon.flinch > 0.3 ? 0.35 : lerp(e.scale.y, 1, 0.3);
    mouth.scale.y = toon.pose === 'laugh' ? 1.4 + Math.sin(t * 20) * 0.4 : toon.talkT > 0 ? 1 + Math.abs(Math.sin(t * 16)) * 0.9 : 1;
  };
  return toon;
}

// ------------------------------------------------------------------ props
export function makeTube() {
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body);
  const tex = labelTex(['XĂM', 'LỘC'], '#c4161c', '#ffd56b', 256, 512, true); tex.wrapS = THREE.RepeatWrapping; tex.repeat.set(3, 1);
  const red = new THREE.MeshPhysicalMaterial({ map: tex, roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.1 });
  const gold = new THREE.MeshStandardMaterial({ color: '#ffc93a', metalness: 1, roughness: 0.25 });
  const cyl = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.18, 0.62, 32, 1, true), red); cyl.position.y = 0.31; body.add(cyl);
  const inner = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.17, 0.6, 24, 1, true), matte('#3a0a0a', { side: THREE.BackSide })); inner.position.y = 0.31; body.add(inner);
  body.add(mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.02, 24), gold, 0, 0.01, 0));
  for (const y of [0.06, 0.6]) { const t = new THREE.Mesh(new THREE.TorusGeometry(y > 0.3 ? 0.2 : 0.183, 0.016, 10, 40), gold); t.rotation.x = Math.PI / 2; t.position.y = y; body.add(t); }
  const sticks = [], bamboo = vinyl('#e8c98a', { roughness: 0.55, clearcoat: 0.3 }), tip = vinyl('#d4141c');
  for (let i = 0; i < 18; i++) {
    const s = new THREE.Group(), a = i / 18 * Math.PI * 2 * 2.6, r = 0.04 + (i % 4) * 0.032;
    s.position.set(Math.cos(a) * r, 0.18, Math.sin(a) * r); s.rotation.set((Math.random() - 0.5) * 0.25, 0, (Math.random() - 0.5) * 0.25);
    const st = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.62, 0.008), bamboo); st.position.y = 0.31; s.add(st);
    const tp = new THREE.Mesh(new THREE.BoxGeometry(0.026, 0.06, 0.01), tip); tp.position.y = 0.6; s.add(tp);
    body.add(s); sticks.push({ s, base: s.rotation.clone(), ph: Math.random() * 6, h: 0.1 + Math.random() * 0.12 });
  }
  return { root, body, sticks, update(dt, t, energy) {
    body.rotation.z = Math.sin(t * 34) * energy * 0.22 + Math.sin(t * 1.7) * 0.04; body.rotation.y = t * 0.25;
    body.position.y = Math.abs(Math.sin(t * 28)) * energy * 0.06;
    for (const k of sticks) { k.s.position.y = k.h + Math.abs(Math.sin(t * 30 + k.ph)) * energy * 0.1; k.s.rotation.z = k.base.z + Math.sin(t * 25 + k.ph) * energy * 0.2; }
  } };
}

export function makeSeed() {
  const m = ball(vinyl('#f8f0da', { roughness: 0.15, clearcoat: 1, emissive: '#3a2a08', emissiveIntensity: 0.25 }), 0.11, 0, 0, 0, 0.85, 1.2, 0.85);
  return m;
}

export function makeSlingshot() {
  const root = new THREE.Group(), wood = vinyl('#8a5a2e', { roughness: 0.6, clearcoat: 0.4 }), band = vinyl('#e0202c', { roughness: 0.4 });
  const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 0.5, 12), wood); handle.position.y = -0.25; root.add(handle);
  const tips = [];
  for (const s of [-1, 1]) {
    const p = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.048, 0.42, 12), wood); p.position.set(s * 0.12, 0.17, 0); p.rotation.z = -s * 0.55; root.add(p);
    root.add(ball(vinyl('#ffd23a', { metalness: 0.6 }), 0.05, s * 0.24, 0.35, 0)); tips.push(new THREE.Vector3(s * 0.24, 0.35, 0));
  }
  const bands = [0, 1].map(() => { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 1, 8), band); root.add(m); return m; });
  const pouch = ball(vinyl('#5a3418', { roughness: 0.7 }), 0.09, 0, 0.3, 0, 1.3, 0.8, 0.9); root.add(pouch);
  const seed = makeSeed(); root.add(seed);
  const tmp = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);
  function seg(m, a, b) { tmp.subVectors(b, a); const len = tmp.length(); m.position.copy(a).addScaledVector(tmp, 0.5); m.scale.set(1, len, 1); m.quaternion.setFromUnitVectors(up, tmp.normalize()); }
  const rest = new THREE.Vector3(0, 0.3, 0.02);
  const sl = { root, pouch, seed, seedShown: true, pull: new THREE.Vector3(), update(dt) {
    const target = rest.clone().add(sl.pull); pouch.position.lerp(target, 1 - Math.exp(-dt * (sl.pull.lengthSq() > 0 ? 30 : 14)));
    seg(bands[0], tips[0], pouch.position); seg(bands[1], tips[1], pouch.position); seed.visible = sl.seedShown; seed.position.copy(pouch.position); seed.position.z += 0.07; seed.position.y += 0.03;
  } };
  return sl;
}

// glass/paper shards: one InstancedMesh, simple ballistic motion
export function makeShards(scene, n = 72) {
  const geo = new THREE.TetrahedronGeometry(0.09); const mat = new THREE.MeshPhysicalMaterial({ color: '#ffffff', roughness: 0.1, clearcoat: 1, transparent: true, opacity: 0.85, vertexColors: false });
  const im = new THREE.InstancedMesh(geo, mat, n); im.instanceMatrix.setUsage(THREE.DynamicDrawUsage); im.frustumCulled = false; im.renderOrder = 6; scene.add(im);
  const P = Array.from({ length: n }, () => ({ life: 0, p: new THREE.Vector3(), v: new THREE.Vector3(), r: new THREE.Euler(), w: new THREE.Vector3(), s: 1 }));
  const o = new THREE.Object3D(), col = new THREE.Color(); let head = 0;
  for (let i = 0; i < n; i++) { o.scale.setScalar(0); o.updateMatrix(); im.setMatrixAt(i, o.matrix); im.setColorAt(i, col.set('#ffffff')); }
  return {
    spawn(pos, count, colors = ['#dff4ff'], speed = 3.5) {
      for (let k = 0; k < count; k++) {
        const i = head; head = (head + 1) % n; const s = P[i]; s.life = 1; s.p.copy(pos);
        s.v.set((Math.random() - 0.5) * 2, Math.random() * 1.2 + 0.2, (Math.random() - 0.2) * 1.5).normalize().multiplyScalar(speed * (0.5 + Math.random()));
        s.w.set(Math.random() * 14 - 7, Math.random() * 14 - 7, Math.random() * 14 - 7); s.s = 0.6 + Math.random() * 1.1;
        im.setColorAt(i, col.set(colors[k % colors.length]));
      }
      im.instanceColor.needsUpdate = true;
    },
    update(dt) {
      for (let i = 0; i < n; i++) {
        const s = P[i]; if (s.life <= 0) continue; s.life -= dt * 0.9; s.v.y -= 9 * dt; s.v.multiplyScalar(1 - dt * 0.6); s.p.addScaledVector(s.v, dt);
        s.r.x += s.w.x * dt; s.r.y += s.w.y * dt; s.r.z += s.w.z * dt;
        o.position.copy(s.p); o.rotation.copy(s.r); o.scale.setScalar(Math.max(0, s.life) * s.s); o.updateMatrix(); im.setMatrixAt(i, o.matrix);
      }
      im.instanceMatrix.needsUpdate = true;
    },
  };
}

// small canvas label (apron text, jar label, tube pattern)
export function labelTex(lines, bg, fg, W, H, vertical = false) {
  const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d');
  g.fillStyle = bg; g.fillRect(0, 0, W, H);
  if (vertical) { g.strokeStyle = fg; g.lineWidth = 6; for (const y of [24, H - 24]) { g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke(); } for (let i = 0; i < 8; i++) { g.beginPath(); g.arc(W * (i % 2 ? 0.2 : 0.8), 60 + i * 55, 10, 0, Math.PI * 2); g.fillStyle = fg; g.globalAlpha = 0.35; g.fill(); g.globalAlpha = 1; } }
  g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle';
  const fs = vertical ? W * 0.32 : H / (lines.length + 0.6);
  lines.forEach((l, i) => { g.font = `900 ${fs}px "Be Vietnam Pro", sans-serif`; let w = g.measureText(l).width; if (w > W * 0.92) g.font = `900 ${fs * W * 0.92 / w}px "Be Vietnam Pro", sans-serif`; g.fillText(l, W / 2, vertical ? H * (0.36 + i * 0.3) : H * ((i + 0.8) / (lines.length + 0.6))); });
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
