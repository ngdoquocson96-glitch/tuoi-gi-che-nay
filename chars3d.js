// HAMICHEE 3D cast, built from primitives as glossy vinyl toys (bám theo ảnh turnaround trong Brand kit).
// Each model is ~1 unit tall with feet at y=0, facing +z. Poses are procedural so limbs wave, throw, dance.
import * as THREE from './three.module.min.js';

const lerp = (a, b, t) => a + (b - a) * t;
// ánh sáng viền ấm kiểu phim hoạt hình (fresnel cộng vào emissive)
const RIM = new THREE.Color('#ffc890').multiplyScalar(0.2);
function rimLight(m) {
  m.onBeforeCompile = sh => { sh.uniforms.rimCol = { value: RIM }; sh.fragmentShader = 'uniform vec3 rimCol;\n' + sh.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n  totalEmissiveRadiance += rimCol * pow(1.0 - saturate(dot(normal, normalize(vViewPosition))), 3.0);'); };
  m.customProgramCacheKey = () => 'rim1'; return m;
}
const vinyl = (color, o = {}) => rimLight(new THREE.MeshPhysicalMaterial({ color, roughness: 0.38, clearcoat: 0.9, clearcoatRoughness: 0.18, sheen: 0.4, sheenRoughness: 0.5, sheenColor: new THREE.Color('#ffffff'), ...o }));
const OUTLINE = new THREE.MeshBasicMaterial({ color: '#2a0c0e', side: THREE.BackSide });
function outline(m, k = 0.035, ky = k) { const o = new THREE.Mesh(m.geometry, OUTLINE); o.scale.set(1 + k, 1 + ky, 1 + k); o.raycast = () => {}; m.add(o); return m; }
let SHADOW_TEX = null;
function footShadow(r, op = 0.5) {
  if (!SHADOW_TEX) { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'); const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64); gr.addColorStop(0, 'rgba(20,4,6,1)'); gr.addColorStop(0.55, 'rgba(20,4,6,0.55)'); gr.addColorStop(1, 'rgba(20,4,6,0)'); g.fillStyle = gr; g.fillRect(0, 0, 128, 128); SHADOW_TEX = new THREE.CanvasTexture(c); }
  const m = new THREE.Mesh(new THREE.PlaneGeometry(r * 2, r * 2), new THREE.MeshBasicMaterial({ map: SHADOW_TEX, transparent: true, opacity: op, depthWrite: false })); m.rotation.x = -Math.PI / 2; m.position.y = 0.004; m.renderOrder = -1; return m;
}
const matte = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.75, ...o });
const SPH = new THREE.SphereGeometry(1, 28, 20);
function mesh(geo, mat, x = 0, y = 0, z = 0, sx = 1, sy = sx, sz = sx) { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.scale.set(sx, sy, sz); return m; }
const SPH_LO = new THREE.SphereGeometry(1, 14, 10);
const ball = (mat, r, x, y, z, sx = 1, sy = 1, sz = 1) => mesh(r * Math.max(sx, sy, sz) < 0.04 ? SPH_LO : SPH, mat, x, y, z, r * sx, r * sy, r * sz);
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
    dt = Math.max(0, Math.min(0.1, dt || 0)); this.t += dt; this.actT += dt; const T = this.target(this.t), c = this.cur, k = 1 - Math.exp(-dt * (this.pose === 'hold' || this.pose === 'cheer' || this.act ? 22 : 9));
    for (const key in T) c[key] = lerp(c[key], T[key], k);
    const r = this.rig; this.flinch = Math.max(0, this.flinch - dt * 3.5); this.hopT = Math.max(0, this.hopT - dt * 2.8);
    const hop = Math.sin(this.hopT * Math.PI) * 0.16, fl = this.flinch;
    r.armL.rotation.set(c.aLx, 0, c.aLz); r.armR.rotation.set(c.aRx, 0, c.aRz);
    if (r.legL) { r.legL.rotation.x = c.lL; r.legR.rotation.x = c.lR; }
    r.head.rotation.set(c.hx - fl * 0.25, 0, c.hz + Math.sin(this.t * 40) * fl * 0.2);
    r.body.position.y = c.by + hop; r.body.rotation.y = c.bry;
    const sq = c.sq * (1 - fl * 0.12); r.body.scale.set(1 / Math.sqrt(sq) * (1 + fl * 0.1), sq, 1 / Math.sqrt(sq) * (1 + fl * 0.1));
    this.talkT = Math.max(0, this.talkT - dt);
    if (r.mouth) { const open = this.talkT > 0 ? 0.55 + Math.abs(Math.sin(this.t * 17)) * 0.65 + Math.abs(Math.sin(this.t * 7)) * 0.2 : 1; r.mouth.scale.y = lerp(r.mouth.scale.y, r.mouthBase * open, 1 - Math.exp(-dt * 25)); }
    // blink
    if (r.eyes) { const b = (this.t % 3.7) < 0.12 ? 0.1 : 1; for (const e of r.eyes) e.scale.y = lerp(e.scale.y, b, 0.6); }
  }
}

// ------------------------------------------------------------------ shared Tết wardrobe textures (vẽ canvas 1 lần, dùng chung)
const TEX = {};
function canvasTex(key, W, H, draw, rep) {
  if (TEX[key]) return TEX[key];
  const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d'); draw(g, W, H);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  if (rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep[0], rep[1]); }
  return (TEX[key] = t);
}
function maiFlower(g, x, y, r, col, core) {
  g.fillStyle = col; for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2 - Math.PI / 2; g.beginPath(); g.ellipse(x + Math.cos(a) * r * 0.62, y + Math.sin(a) * r * 0.62, r * 0.5, r * 0.36, a, 0, Math.PI * 2); g.fill(); }
  g.fillStyle = core; g.beginPath(); g.arc(x, y, r * 0.26, 0, Math.PI * 2); g.fill();
}
function cloud(g, x, y, s, col) {
  g.strokeStyle = col; g.lineWidth = s * 0.13; g.lineCap = 'round';
  g.beginPath(); g.arc(x, y, s * 0.42, Math.PI * 0.9, Math.PI * 2.15); g.stroke();
  g.beginPath(); g.arc(x + s * 0.55, y + s * 0.08, s * 0.3, Math.PI * 1.05, Math.PI * 2.3); g.stroke();
  g.beginPath(); g.arc(x - s * 0.5, y + s * 0.12, s * 0.24, Math.PI * 0.7, Math.PI * 1.9); g.stroke();
  g.beginPath(); g.moveTo(x - s * 0.75, y + s * 0.32); g.quadraticCurveTo(x, y + s * 0.5, x + s * 0.85, y + s * 0.3); g.stroke();
}
// áo dài đỏ: hoa mai + mây vàng kim
const aoTex = () => canvasTex('ao', 512, 512, (g, W, H) => {
  const gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, '#d81e24'); gr.addColorStop(1, '#b8121b'); g.fillStyle = gr; g.fillRect(0, 0, W, H);
  for (let i = 0; i < 2200; i++) { g.fillStyle = `rgba(${Math.random() < 0.5 ? '255,200,180' : '90,0,10'},0.05)`; g.fillRect(Math.random() * W, Math.random() * H, 2, 2); }
  for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) {
    const x = c * 128 + (r % 2 ? 64 : 0) + 32, y = r * 128 + 40;
    if ((r + c) % 2) maiFlower(g, x % W, y, 26, '#f6c752', '#c8161d'); else cloud(g, x % W, y, 46, '#eab345');
    g.fillStyle = '#f6c752'; g.beginPath(); g.arc((x + 60) % W, y + 52, 4, 0, Math.PI * 2); g.fill();
  }
}, [4, 2]);
// viền gấu áo: sóng nước vàng
const hemTex = () => canvasTex('hem', 512, 96, (g, W, H) => {
  g.fillStyle = '#a80f18'; g.fillRect(0, 0, W, H); g.strokeStyle = '#f6c752'; g.lineWidth = 5;
  for (const y of [8, H - 8]) { g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke(); }
  g.lineWidth = 4; for (let i = 0; i < 9; i++) for (let k = 0; k < 3; k++) { g.beginPath(); g.arc(i * 60 + 30, H - 14, 26 - k * 8, Math.PI, Math.PI * 2); g.stroke(); }
}, [3, 1]);
function apronTex(key, lines, bolt) {
  return canvasTex(key, 512, 512, (g, W, H) => {
    g.clearRect(0, 0, W, H);
    // dáng tạp dề: yếm hẹp phía trên, thân rộng phía dưới
    const path = () => { g.beginPath(); g.moveTo(W * 0.27, 0); g.lineTo(W * 0.73, 0); g.lineTo(W * 0.75, H * 0.2); g.quadraticCurveTo(W * 0.98, H * 0.24, W, H * 0.3); g.lineTo(W, H); g.lineTo(0, H); g.lineTo(0, H * 0.3); g.quadraticCurveTo(W * 0.02, H * 0.24, W * 0.25, H * 0.2); g.closePath(); };
    path(); const gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, '#3b6b47'); gr.addColorStop(1, '#2c5537'); g.fillStyle = gr; g.fill();
    g.save(); path(); g.clip(); for (let i = 0; i < 2600; i++) { g.fillStyle = `rgba(${Math.random() < 0.5 ? '255,255,255' : '0,20,0'},0.05)`; g.fillRect(Math.random() * W, Math.random() * H, 2, 2); } g.restore();
    g.setLineDash([10, 8]); g.strokeStyle = '#a8c98a'; g.lineWidth = 3; g.save(); g.translate(W / 2, H / 2); g.scale(0.95, 0.96); g.translate(-W / 2, -H / 2); path(); g.stroke(); g.restore();
    for (const x of [0.1, 0.56]) { g.beginPath(); g.roundRect(W * x, H * 0.66, W * 0.34, H * 0.26, 14); g.stroke(); }
    g.setLineDash([]);
    g.fillStyle = '#ffd23a'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.shadowColor = '#0006'; g.shadowBlur = 4;
    if (lines) lines.forEach((l, i) => { g.font = `italic 900 ${i ? 64 : 70}px "Be Vietnam Pro", sans-serif`; g.fillText(l, W / 2, H * (0.37 + i * 0.15)); });
    if (bolt) { g.beginPath(); const s = 1.4, x = W / 2, y = H * 0.4; g.moveTo(x + 14 * s, y - 52 * s); g.lineTo(x - 26 * s, y + 6 * s); g.lineTo(x - 2 * s, y + 6 * s); g.lineTo(x - 14 * s, y + 52 * s); g.lineTo(x + 28 * s, y - 10 * s); g.lineTo(x + 4 * s, y - 10 * s); g.closePath(); g.fill(); }
  });
}
const flaskLabelTex = () => canvasTex('flabel', 512, 300, (g, W, H) => {
  const gr = g.createRadialGradient(W / 2, H / 2, 40, W / 2, H / 2, W * 0.6); gr.addColorStop(0, '#f3e2b8'); gr.addColorStop(1, '#c79a5c'); g.fillStyle = gr; g.fillRect(0, 0, W, H);
  for (let i = 0; i < 1800; i++) { g.fillStyle = 'rgba(90,50,10,0.07)'; g.fillRect(Math.random() * W, Math.random() * H, 2, 2); }
  g.strokeStyle = '#7a4a1e'; g.lineWidth = 5; g.strokeRect(8, 8, W - 16, H - 16);
  g.fillStyle = '#4a2810'; g.font = '900 40px "Courier New", monospace'; g.textBaseline = 'top';
  [['E211', 'E202'], ['E211', 'E202'], ['E202', 'E220'], ['E350', 'E330']].forEach((r, i) => { g.fillText(r[0], 26, 26 + i * 64); g.fillText(r[1], 146, 26 + i * 64); });
  g.strokeStyle = '#5a3414'; g.lineWidth = 3;
  const hex = (x, y, r) => { g.beginPath(); for (let k = 0; k <= 6; k++) { const a = k / 6 * Math.PI * 2 + Math.PI / 6; g[k ? 'lineTo' : 'moveTo'](x + Math.cos(a) * r, y + Math.sin(a) * r); } g.stroke(); };
  hex(330, 90, 30); hex(382, 120, 30); hex(330, 200, 26); g.beginPath(); g.moveTo(408, 105); g.lineTo(460, 80); g.moveTo(356, 210); g.lineTo(420, 236); g.stroke();
  g.font = '700 22px "Courier New", monospace'; g.fillText('C7H5NaO2', 300, 20); g.fillText('HẠN: MÃI MÃI', 300, 250);
});

// ------------------------------------------------------------------ face kit
const ZV = new THREE.Vector3(0, 0, 1);
function onHead(head, obj, rx, ry, rz, cy, x, y, lift = 0) {
  const z = onFace(rx, ry, rz, x, y, 0) + lift;
  obj.position.set(x, cy + y, z);
  const n = new THREE.Vector3(x / (rx * rx), y / (ry * ry), Math.max(0.001, z) / (rz * rz)).normalize();
  obj.quaternion.setFromUnitVectors(ZV, n); head.add(obj); return obj;
}
function bigEye(r, iris = '#4a2a18') {
  const e = new THREE.Group();
  e.add(ball(vinyl('#1b120d', { roughness: 0.12, clearcoat: 1 }), r, 0, 0, 0, 0.92, 1.12, 0.42));
  e.add(ball(vinyl(iris, { roughness: 0.2, clearcoat: 1 }), r * 0.62, 0, -r * 0.32, r * 0.18, 1, 0.55, 0.3));
  const hl = new THREE.MeshBasicMaterial({ color: '#ffffff' });
  e.add(ball(hl, r * 0.34, r * 0.3, r * 0.42, r * 0.36, 1, 1.1, 0.4)); e.add(ball(hl, r * 0.16, -r * 0.34, -r * 0.2, r * 0.38, 1, 1, 0.4));
  return e;
}
function happyEye(r) { // mắt cười ^^
  const e = new THREE.Group(); const m = new THREE.Mesh(new THREE.TorusGeometry(r, r * 0.26, 8, 18, Math.PI), vinyl('#2a1710', { roughness: 0.3 }));
  m.scale.z = 0.5; e.add(m); return e;
}
function brow(r, rot, col = '#4a2a18', thick = 0.22) { const b = new THREE.Group(); const m = new THREE.Mesh(new THREE.TorusGeometry(r, r * thick, 6, 14, Math.PI * 0.62), vinyl(col, { roughness: 0.5 })); m.rotation.z = Math.PI * 0.19 + rot; m.scale.z = 0.5; b.add(m); return b; }
function smile(w, h, lip = '#7a1a22') { // miệng cười há: nửa đĩa + lưỡi + răng
  const g = new THREE.Group();
  const shape = new THREE.Shape(); shape.moveTo(-w, 0); shape.quadraticCurveTo(0, h * 0.25, w, 0); shape.bezierCurveTo(w * 0.8, -h * 1.15, -w * 0.8, -h * 1.15, -w, 0);
  g.add(new THREE.Mesh(new THREE.ShapeGeometry(shape, 16), new THREE.MeshStandardMaterial({ color: lip, roughness: 0.5 })));
  const tg = new THREE.Shape(); tg.moveTo(-w * 0.55, -h * 0.62); tg.bezierCurveTo(-w * 0.4, -h * 0.2, w * 0.4, -h * 0.2, w * 0.55, -h * 0.62); tg.bezierCurveTo(w * 0.4, -h * 0.9, -w * 0.4, -h * 0.9, -w * 0.55, -h * 0.62);
  const t = new THREE.Mesh(new THREE.ShapeGeometry(tg, 12), new THREE.MeshStandardMaterial({ color: '#ff7a8a', roughness: 0.5 })); t.position.z = 0.002; g.add(t);
  const tt = new THREE.Shape(); tt.moveTo(-w * 0.78, -h * 0.02); tt.quadraticCurveTo(0, h * 0.2, w * 0.78, -h * 0.02); tt.lineTo(w * 0.7, -h * 0.2); tt.quadraticCurveTo(0, -h * 0.05, -w * 0.7, -h * 0.2); tt.closePath();
  const te = new THREE.Mesh(new THREE.ShapeGeometry(tt, 12), new THREE.MeshBasicMaterial({ color: '#fffaf2' })); te.position.z = 0.003; g.add(te);
  return g;
}
function blush(r) { return ball(new THREE.MeshStandardMaterial({ color: '#ff8fa0', roughness: 0.8, transparent: true, opacity: 0.55, depthWrite: false }), r, 0, 0, 0, 1.3, 0.75, 0.25); }
function hand(mat, r) { const h = new THREE.Group(); h.add(ball(mat, r, 0, 0, 0, 1, 1.05, 0.85)); h.add(ball(mat, r * 0.45, r * 0.75, r * 0.35, r * 0.25, 0.9, 1.2, 0.8)); return h; }
function sleeve(arm, len, r, cuffY) {
  const s = new THREE.Mesh(new THREE.CapsuleGeometry(r, len, 6, 16), vinyl('#ffffff', { map: aoTex(), bumpMap: aoTex(), bumpScale: 2.2, roughness: 0.45, clearcoat: 0.5 })); s.position.y = -len / 2 - r * 0.2; arm.add(s);
  const cuff = new THREE.Mesh(new THREE.TorusGeometry(r * 1.02, r * 0.26, 8, 20), new THREE.MeshStandardMaterial({ color: '#f2b93b', metalness: 0.7, roughness: 0.3 })); cuff.rotation.x = Math.PI / 2; cuff.position.y = cuffY; arm.add(cuff);
}
const goldTrim = () => new THREE.MeshStandardMaterial({ color: '#f2b93b', metalness: 0.75, roughness: 0.28, emissive: '#3a2200', emissiveIntensity: 0.3 });

// ------------------------------------------------------------------ Chồng Đác (hạt đác: đầu trắng ngọc, khăn đóng, áo dài đỏ, tạp dề xanh)
export function makeChongDac() {
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body); root.add(footShadow(0.3, 0.55));
  const pearl = new THREE.MeshPhysicalMaterial({ color: '#fff4ec', roughness: 0.26, clearcoat: 1, clearcoatRoughness: 0.12, sheen: 1, sheenRoughness: 0.4, sheenColor: new THREE.Color('#ffd2c8'), emissive: '#40201a', emissiveIntensity: 0.0 });
  const ao = vinyl('#ffffff', { map: aoTex(), bumpMap: aoTex(), bumpScale: 2.2, roughness: 0.45, clearcoat: 0.5 }), pants = vinyl('#3a2622', { roughness: 0.6, clearcoat: 0.2 }), shoe = vinyl('#7a4628', { roughness: 0.35 }), black = vinyl('#1c1716', { roughness: 0.42 }), hair = vinyl('#4a2c1c', { roughness: 0.42 });
  // chân
  const legL = limb(body, -0.08, 0.17, 0), legR = limb(body, 0.08, 0.17, 0);
  for (const lg of [legL, legR]) { const th = cap(0.05, 0.06, pants); th.position.y = -0.06; lg.add(th); lg.add(ball(shoe, 0.068, 0, -0.14, 0.028, 1, 0.62, 1.5)); lg.add(mesh(new THREE.CylinderGeometry(0.06, 0.066, 0.02, 16), vinyl('#4a2a18'), 0, -0.175, 0.03, 1, 1, 1.45)); }
  // áo dài (tiện tròn) + gấu áo + cổ áo
  const prof = [[0.001, 0.12], [0.212, 0.12], [0.205, 0.14], [0.19, 0.22], [0.175, 0.31], [0.166, 0.38], [0.156, 0.43], [0.125, 0.47], [0.07, 0.496], [0.001, 0.5]].map(([r, y]) => new THREE.Vector2(r, y));
  const aoM = new THREE.Mesh(new THREE.LatheGeometry(prof, 40), ao); body.add(aoM); outline(aoM, 0.04, 0.012);
  const hem = new THREE.Mesh(new THREE.CylinderGeometry(0.205, 0.213, 0.05, 40, 1, true), vinyl('#ffffff', { map: hemTex(), roughness: 0.45 })); hem.position.y = 0.145; body.add(hem);
  const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.078, 0.086, 0.05, 24), goldTrim()); collar.position.y = 0.5; body.add(collar);
  // tạp dề xanh có chữ
  const apronMat = new THREE.MeshStandardMaterial({ map: apronTex('apron-cd', ['VỊ NHÀ', 'MÁT LÀNH']), roughness: 0.75, alphaTest: 0.5, side: THREE.DoubleSide });
  const apron = new THREE.Mesh(new THREE.CylinderGeometry(0.163, 0.214, 0.31, 32, 1, true, -0.95, 1.9), apronMat); apron.position.y = 0.29; body.add(apron);
  const strap = new THREE.Mesh(new THREE.TorusGeometry(0.1, 0.011, 6, 24), vinyl('#2c5537', { roughness: 0.7 })); strap.position.set(0, 0.47, 0.005); strap.rotation.x = Math.PI / 2 - 0.35; body.add(strap);
  // tay áo + bàn tay
  const armL = limb(body, -0.165, 0.43, 0), armR = limb(body, 0.165, 0.43, 0);
  for (const a of [armL, armR]) { sleeve(a, 0.1, 0.05, -0.17); const h = hand(pearl, 0.052); h.position.y = -0.215; a.add(h); }
  // đầu hạt đác (bánh bao) + tóc + khăn đóng
  const head = limb(body, 0, 0.48, 0);
  const rx = 0.275, ry = 0.255, rz = 0.25, hy = 0.235;
  const hp = []; for (let i = 0; i <= 20; i++) { const a = -Math.PI / 2 + i / 20 * Math.PI, r = Math.cos(a) * (1 + (a < 0 ? 0.05 * Math.sin(-a * 2) : 0)); hp.push(new THREE.Vector2(Math.max(0.001, r), Math.sin(a))); }
  const skull = new THREE.Mesh(new THREE.LatheGeometry(hp, 40), pearl); skull.position.y = hy; skull.scale.set(rx, ry, rz); head.add(skull); outline(skull, 0.03);
  const hairCap = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 16, 0, Math.PI * 2, 0, Math.PI * 0.5), hair); hairCap.position.set(0, hy + 0.025, -0.012); hairCap.rotation.x = -0.5; hairCap.scale.set(rx * 1.035, ry * 0.97, rz * 1.04); head.add(hairCap);
  for (let i = 0; i < 7; i++) { const x = -0.2 + i * 0.066; const f = ball(hair, 0.06, 0, 0, 0, 1, 0.62, 0.55); onHead(head, f, rx, ry, rz, hy, x, 0.155 - Math.abs(x) * 0.25, -0.012); f.rotateZ(-x * 1.4); }
  for (const s of [-1, 1]) { const sb = ball(hair, 0.05, s * 0.255, hy + 0.06, 0.02, 0.6, 1.4, 0.9); head.add(sb); }
  const khan = new THREE.Group(); khan.position.set(0, hy + 0.17, -0.018); khan.rotation.x = -0.12; head.add(khan);
  khan.add(outline(mesh(new THREE.CylinderGeometry(0.232, 0.25, 0.11, 40), black, 0, 0.05, 0), 0.04, 0.05));
  for (let i = 0; i < 4; i++) { const t = new THREE.Mesh(new THREE.TorusGeometry(0.247 - i * 0.005, 0.03, 10, 44), black); t.rotation.x = Math.PI / 2; t.rotation.y = (i % 2 ? 1 : -1) * 0.06; t.position.y = i * 0.03; khan.add(t); }
  khan.add(mesh(new THREE.CylinderGeometry(0.222, 0.232, 0.02, 40), black, 0, 0.108, 0));
  for (const s of [-1, 1]) { const fold = new THREE.Mesh(new THREE.CapsuleGeometry(0.022, 0.11, 4, 10), vinyl('#2a2422', { roughness: 0.4 })); fold.position.set(s * 0.03, 0.05, 0.245); fold.rotation.z = s * 0.75; fold.scale.z = 0.5; khan.add(fold); }
  // mặt
  const eyes = [onHead(head, bigEye(0.048), rx, ry, rz, hy, -0.095, 0.02, -0.006), onHead(head, bigEye(0.048), rx, ry, rz, hy, 0.095, 0.02, -0.006)];
  for (const s of [-1, 1]) { const b = onHead(head, brow(0.04, 0), rx, ry, rz, hy, s * 0.1, 0.1, 0.004); if (s < 0) b.scale.x = -1; onHead(head, blush(0.045), rx, ry, rz, hy, s * 0.17, -0.055, 0.003); }
  onHead(head, ball(pearl, 0.022, 0, 0, 0, 1.1, 0.8, 0.8), rx, ry, rz, hy, 0, -0.035, -0.004);
  const mouth = onHead(head, smile(0.07, 0.07), rx, ry, rz, hy, 0, -0.09, 0.011);
  const rig = { body, head, armL, armR, legL, legR, mouth, mouthBase: 1, eyes };
  return new Toon(root, rig, 'cd');
}

// ------------------------------------------------------------------ Vợ Chè (thân ly chè mặc áo đỏ, tóc búi cài hoa mai, mắt cười)
export function makeVoChe() {
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body); root.add(footShadow(0.26, 0.55));
  const skin = vinyl('#ffe6d6', { roughness: 0.32, sheen: 0.8, sheenColor: new THREE.Color('#ffc8b8') }), hair = vinyl('#5a3420', { roughness: 0.38 }), shoe = vinyl('#7a4628', { roughness: 0.35 });
  const legL = limb(body, -0.065, 0.12, 0), legR = limb(body, 0.065, 0.12, 0);
  for (const lg of [legL, legR]) { const th = cap(0.04, 0.05, skin); th.position.y = -0.045; lg.add(th); lg.add(ball(shoe, 0.055, 0, -0.1, 0.022, 1, 0.62, 1.45)); }
  // thân ly: tiện tròn, áo đỏ hoa mai
  const prof = [[0.001, 0.08], [0.135, 0.08], [0.15, 0.1], [0.172, 0.25], [0.198, 0.43], [0.2, 0.445]].map(([r, y]) => new THREE.Vector2(r, y));
  const cup = new THREE.Mesh(new THREE.LatheGeometry(prof, 40), vinyl('#ffffff', { map: aoTex(), bumpMap: aoTex(), bumpScale: 2.2, roughness: 0.42, clearcoat: 0.6 })); body.add(cup); outline(cup, 0.04, 0.012);
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.151, 0.14, 0.035, 40, 1, true), vinyl('#ffffff', { map: hemTex(), roughness: 0.45 })); base.position.y = 0.105; body.add(base);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.203, 0.024, 12, 48), vinyl('#fff8ee', { roughness: 0.25 })); rim.rotation.x = Math.PI / 2; rim.position.y = 0.45; body.add(rim);
  body.add(mesh(new THREE.CylinderGeometry(0.19, 0.19, 0.012, 40), vinyl('#c8161d', { roughness: 0.5 }), 0, 0.452, 0));
  const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.078, 0.05, 24), goldTrim()); collar.position.y = 0.475; body.add(collar);
  const apronMat = new THREE.MeshStandardMaterial({ map: apronTex('apron-vc', null, true), roughness: 0.75, alphaTest: 0.5, side: THREE.DoubleSide });
  const apron = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.163, 0.3, 32, 1, true, -0.85, 1.7), apronMat); apron.position.y = 0.27; body.add(apron);
  // tay
  const armL = limb(body, -0.2, 0.41, 0), armR = limb(body, 0.2, 0.41, 0);
  for (const a of [armL, armR]) { sleeve(a, 0.09, 0.042, -0.15); const h = hand(skin, 0.046); h.position.y = -0.195; a.add(h); }
  // đầu
  const head = limb(body, 0, 0.47, 0);
  const rx = 0.235, ry = 0.215, rz = 0.21, hy = 0.2;
  head.add(outline(ball(skin, 1, 0, hy, 0, rx, ry, rz), 0.03));
  const hairCap = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 18, 0, Math.PI * 2, 0, Math.PI * 0.58), hair); hairCap.position.set(0, hy + 0.012, -0.018); hairCap.rotation.x = -0.75; hairCap.scale.set(rx * 1.05, ry * 1.05, rz * 1.06); head.add(hairCap);
  // mái rẽ ngôi + 2 lọn mai
  for (const [x, y, s, r] of [[-0.06, 0.14, 1.25, 0.5], [0.07, 0.15, 1.1, -0.5], [-0.15, 0.08, 0.9, 0.9], [0.16, 0.08, 0.9, -0.9]]) { const f = ball(hair, 0.065, 0, 0, 0, s, 0.5, 0.5); onHead(head, f, rx, ry, rz, hy, x, y, -0.014); f.rotateZ(r); }
  const bun = new THREE.Group(); bun.position.set(0, hy + 0.215, -0.06); head.add(bun);
  bun.add(ball(hair, 0.1, 0, 0, 0, 1, 0.85, 1)); const bt = new THREE.Mesh(new THREE.TorusGeometry(0.075, 0.03, 8, 24), hair); bt.rotation.x = Math.PI / 2; bt.position.y = -0.04; bun.add(bt);
  const flower = new THREE.Group(); flower.position.set(0.085, 0.01, 0.05); flower.rotation.set(0.2, 0.7, 0.2); bun.add(flower);
  const petal = vinyl('#ffcc2e', { roughness: 0.3 });
  for (let p = 0; p < 5; p++) { const a = p / 5 * Math.PI * 2; flower.add(ball(petal, 0.034, Math.cos(a) * 0.036, Math.sin(a) * 0.036, 0, 1, 0.8, 0.32)); }
  flower.add(ball(vinyl('#ff8a1c'), 0.017, 0, 0, 0.012)); for (let k = 0; k < 6; k++) { const a = k / 6 * Math.PI * 2; flower.add(ball(vinyl('#c0501a'), 0.005, Math.cos(a) * 0.022, Math.sin(a) * 0.022, 0.016)); }
  // mặt cười
  const eyes = [onHead(head, happyEye(0.036), rx, ry, rz, hy, -0.085, 0.01, 0.002), onHead(head, happyEye(0.036), rx, ry, rz, hy, 0.085, 0.01, 0.002)];
  for (const s of [-1, 1]) { const b = onHead(head, brow(0.035, 0, '#5a3420', 0.18), rx, ry, rz, hy, s * 0.088, 0.075, 0.004); if (s < 0) b.scale.x = -1; onHead(head, blush(0.04), rx, ry, rz, hy, s * 0.145, -0.05, -0.003); }
  const mouth = onHead(head, smile(0.062, 0.068, '#8a1a26'), rx, ry, rz, hy, 0, -0.07, 0.002);
  const rig = { body, head, armL, armR, legL, legR, mouth, mouthBase: 1, eyes };
  return new Toon(root, rig, 'vc');
}

// ------------------------------------------------------------------ Chúa Tể Chất Bảo Quản (bình cầu hồng, nước tím xoáy xanh, nhãn E-codes, nút bần + vương miện)
export function makeChuaTe() {
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body);
  const rubber = vinyl('#1d1824', { roughness: 0.3 }), glove = vinyl('#ffffff', { roughness: 0.35 }), gold = new THREE.MeshStandardMaterial({ color: '#ffc93a', metalness: 1, roughness: 0.22, emissive: '#3a2400' });
  const legL = limb(body, -0.11, 0.22, 0), legR = limb(body, 0.11, 0.22, 0);
  for (const lg of [legL, legR]) {
    for (let k = 0; k < 4; k++) lg.add(ball(rubber, 0.034, 0, -0.03 - k * 0.042, 0, 1, 0.75, 1));
    lg.add(ball(vinyl('#121014', { roughness: 0.18, clearcoat: 1 }), 0.075, 0, -0.19, 0.035, 1.15, 0.62, 1.5));
  }
  const by = 0.5, R = 0.3;
  // nước tím + dải xanh xoáy + bọt
  const liquidMat = new THREE.MeshPhysicalMaterial({ color: '#c93cff', emissive: '#7a14c8', emissiveIntensity: 0.55, roughness: 0.15, clearcoat: 1 });
  const liquid = new THREE.Mesh(new THREE.SphereGeometry(R - 0.025, 36, 22, 0, Math.PI * 2, Math.PI * 0.26, Math.PI * 0.74), liquidMat); liquid.position.y = by; body.add(liquid);
  const surfR = (R - 0.025) * Math.sin(Math.PI * 0.26), surfY = (R - 0.025) * Math.cos(Math.PI * 0.26);
  const surfMat = new THREE.MeshStandardMaterial({ color: '#e07aff', emissive: '#8a2ad8', emissiveIntensity: 0.6, roughness: 0.3, side: THREE.DoubleSide });
  const surf = new THREE.Mesh(new THREE.CircleGeometry(surfR, 36), surfMat); surf.rotation.x = -Math.PI / 2; surf.position.y = by + surfY; body.add(surf);
  const swirlMat = new THREE.MeshStandardMaterial({ color: '#8dff4a', emissive: '#3fbf10', emissiveIntensity: 0.9, roughness: 0.3 });
  const swirl = new THREE.Group(); swirl.position.y = by + 0.02; body.add(swirl);
  for (const [r, tilt, y] of [[0.22, 0.35, 0.06], [0.17, -0.5, -0.05]]) { const t = new THREE.Mesh(new THREE.TorusGeometry(r, 0.028, 8, 48, Math.PI * 1.4), swirlMat); t.rotation.set(Math.PI / 2 + tilt, 0, 0); t.position.y = y; swirl.add(t); }
  const bubbleMat = new THREE.MeshPhysicalMaterial({ color: '#ffe6ff', roughness: 0.05, clearcoat: 1, transparent: true, opacity: 0.85 });
  const bubbles = []; for (let i = 0; i < 12; i++) { const b = ball(bubbleMat, 0.016 + Math.random() * 0.022, (Math.random() - 0.5) * 0.34, by - 0.2, (Math.random() - 0.5) * 0.24); b.userData.sp = 0.07 + Math.random() * 0.1; b.userData.ph = Math.random(); body.add(b); bubbles.push(b); }
  for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; body.add(ball(bubbleMat, 0.02 + (i % 3) * 0.008, Math.cos(a) * surfR * 0.8, by + surfY + 0.012, Math.sin(a) * surfR * 0.8)); }
  // bình thủy tinh hồng ánh cầu vồng
  const glassMat = new THREE.MeshPhysicalMaterial({ color: '#ffc8f4', transparent: true, opacity: 0.3, roughness: 0.03, clearcoat: 1, clearcoatRoughness: 0.04, iridescence: 0.7, iridescenceIOR: 1.4, depthWrite: false, emissive: '#ffffff', emissiveIntensity: 0, side: THREE.DoubleSide });
  const glass = ball(glassMat, R, 0, by, 0); glass.renderOrder = 3; body.add(glass);
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.11, 0.17, 28, 1, true), glassMat); neck.position.y = by + R + 0.04; neck.renderOrder = 3; body.add(neck);
  const lip = new THREE.Mesh(new THREE.TorusGeometry(0.095, 0.018, 10, 32), new THREE.MeshPhysicalMaterial({ color: '#ffe0fa', roughness: 0.05, clearcoat: 1, transparent: true, opacity: 0.7 })); lip.rotation.x = Math.PI / 2; lip.position.y = by + R + 0.125; body.add(lip);
  const hl = new THREE.Mesh(new THREE.SphereGeometry(R * 1.003, 24, 12, Math.PI * 0.55, 0.35, Math.PI * 0.18, Math.PI * 0.3), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.45, depthWrite: false })); hl.position.y = by; hl.renderOrder = 4; hl.visible = false;
  // nhãn giấy cũ E-codes
  const lab = new THREE.Mesh(new THREE.SphereGeometry(R + 0.005, 32, 12, Math.PI / 2 - 0.58, 1.16, Math.PI * 0.63, Math.PI * 0.21), new THREE.MeshStandardMaterial({ map: flaskLabelTex(), roughness: 0.85 })); lab.position.y = by; body.add(lab);
  // mặt ác: mắt vàng phát sáng, mày nhíu, cười nham hiểm
  const glowEye = new THREE.MeshStandardMaterial({ color: '#fff27a', emissive: '#ffd21a', emissiveIntensity: 1.7 });
  const eyes = [];
  for (const s of [-1, 1]) {
    const e = new THREE.Group(); onHead(body, e, R, R, R, by, s * 0.105, 0.09, 0.004); eyes.push(e);
    const ey = ball(glowEye, 0.055, 0, 0, 0, 1.3, 0.62, 0.3); ey.rotation.z = s * 0.38; e.add(ey);
    e.add(ball(new THREE.MeshBasicMaterial({ color: '#3a0a10' }), 0.018, -s * 0.012, -0.004, 0.014, 0.8, 1.3, 0.5));
    const bwg = onHead(body, new THREE.Group(), R, R, R, by, s * 0.1, 0.165, 0.012);
    const bw = new THREE.Mesh(new THREE.CapsuleGeometry(0.018, 0.11, 4, 8), vinyl('#3a1250', { roughness: 0.4 })); bw.rotation.z = Math.PI / 2 + s * 0.5; bwg.add(bw);
  }
  const mouth = new THREE.Group(); onHead(body, mouth, R, R, R, by, 0, -0.005, 0.006);
  const grin = new THREE.Mesh(new THREE.TorusGeometry(0.13, 0.017, 8, 32, Math.PI * 0.9), vinyl('#3a1250', { roughness: 0.4 })); grin.rotation.z = Math.PI + Math.PI * 0.05; mouth.add(grin);
  for (const s of [-1, 1]) { const c = ball(vinyl('#3a1250'), 0.02, s * 0.128, -0.012, 0, 1, 0.7, 0.5); mouth.add(c); }
  // vết nứt (vẽ dần khi trúng đòn)
  const crackCv = document.createElement('canvas'); crackCv.width = 1024; crackCv.height = 512; const crackTex = new THREE.CanvasTexture(crackCv); crackTex.colorSpace = THREE.SRGBColorSpace;
  const crack = ball(new THREE.MeshBasicMaterial({ map: crackTex, transparent: true, depthWrite: false, opacity: 0.95 }), R + 0.008, 0, by, 0); crack.renderOrder = 5; body.add(crack);
  // tay ống cao su + găng trắng, tay trái cầm bom
  const armL = limb(body, -R + 0.02, by + 0.02, 0), armR = limb(body, R - 0.02, by + 0.02, 0);
  for (const a of [armL, armR]) {
    for (let k = 0; k < 6; k++) a.add(ball(rubber, 0.03, 0, -0.03 - k * 0.042, 0, 1, 0.8, 1));
    const gl = new THREE.Group(); gl.position.y = -0.31; a.add(gl);
    gl.add(ball(glove, 0.065, 0, 0, 0, 1.1, 1, 0.9)); gl.add(ball(glove, 0.03, 0.06, 0.03, 0.02)); const cf = new THREE.Mesh(new THREE.TorusGeometry(0.045, 0.016, 8, 20), glove); cf.rotation.x = Math.PI / 2; cf.position.y = 0.06; gl.add(cf);
  }
  const bomb = new THREE.Group(); bomb.position.set(0, -0.37, 0.05); armL.add(bomb);
  bomb.add(ball(new THREE.MeshStandardMaterial({ color: '#b08040', metalness: 0.8, roughness: 0.3 }), 0.09, 0, 0, 0));
  { const nz = mesh(new THREE.CylinderGeometry(0.035, 0.04, 0.035, 12), new THREE.MeshStandardMaterial({ color: '#6a4a20', metalness: 0.7, roughness: 0.4 }), 0.03, 0.085, 0); nz.rotation.z = -0.4; bomb.add(nz); }
  const fuse = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.08, 6), vinyl('#c8a070')); fuse.position.set(0.055, 0.13, 0); fuse.rotation.z = -0.6; bomb.add(fuse);
  const spark = new THREE.Object3D(); spark.position.set(0.075, 0.165, 0); bomb.add(spark);
  // nút bần + vương miện (đầu lắc lư)
  const head = limb(body, 0, by + R + 0.1, 0);
  const cork = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.085, 0.11, 24), vinyl('#b07c44', { roughness: 0.85, clearcoat: 0.05 })); cork.position.y = 0.02; head.add(cork);
  for (let i = 0; i < 14; i++) { const a = Math.random() * Math.PI * 2; head.add(ball(vinyl('#7a5028', { roughness: 0.9 }), 0.007, Math.cos(a) * 0.095, -0.02 + Math.random() * 0.08, Math.sin(a) * 0.095)); }
  const crown = new THREE.Group(); crown.position.y = 0.085; crown.rotation.z = 0.1; head.add(crown);
  crown.add(new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.078, 0.045, 24, 1, true), gold));
  for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; const sp = new THREE.Mesh(new THREE.ConeGeometry(0.024, 0.065, 8), gold); sp.position.set(Math.sin(a) * 0.08, 0.05, Math.cos(a) * 0.08); crown.add(sp); crown.add(ball(gold, 0.011, Math.sin(a) * 0.08, 0.085, Math.cos(a) * 0.08)); crown.add(ball(vinyl(i % 2 ? '#ff2a3a' : '#2ad0ff', { roughness: 0.1 }), 0.012, Math.sin(a) * 0.087, 0.002, Math.cos(a) * 0.087)); }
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
    for (const b of bubbles) { const p = (t * b.userData.sp + b.userData.ph) % 1; b.position.y = by - 0.22 + p * 0.36; b.material.opacity = 0.85; }
    swirl.rotation.y = t * 0.6; surf.position.y = by + surfY + Math.sin(t * 2) * 0.005; liquidMat.emissiveIntensity = 0.5 + Math.sin(t * 1.8) * 0.1;
    glassMat.emissiveIntensity = toon.flinch > 0.75 ? 1.2 : glassMat.emissiveIntensity * 0.8;
    for (const e of eyes) e.scale.y = toon.flinch > 0.3 ? 0.35 : lerp(e.scale.y, 1, 0.3);
    mouth.scale.y = toon.pose === 'laugh' ? 1.3 + Math.sin(t * 12) * 0.25 : toon.talkT > 0 ? 1 + Math.abs(Math.sin(t * 12)) * 0.6 : 1;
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
    body.rotation.z = Math.sin(t * 15) * energy * 0.12 + Math.sin(t * 1.7) * 0.04; body.rotation.y = t * 0.25;
    body.position.y = Math.abs(Math.sin(t * 13)) * energy * 0.03;
    for (const k of sticks) { k.s.position.y = k.h + Math.abs(Math.sin(t * 15 + k.ph)) * energy * 0.06; k.s.rotation.z = k.base.z + Math.sin(t * 12 + k.ph) * energy * 0.1; }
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
