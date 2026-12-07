// Ly Chè Bản Mệnh: nghiêng máy cho hũ đất đổ topping vào ly 3D. Simple ballistic physics:
// toppings fall, bounce off the rim/walls, pile up layer by layer inside the cup; misses tumble off the table.
import * as THREE from './three.module.min.js';
import { labelTex } from './chars3d.js';

const lerp = (a, b, t) => a + (b - a) * t, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), rnd = (a, b) => a + Math.random() * (b - a);
export const POUR_SPECS = {
  kim: { layers: [{ n: 'Hạt đác', shape: 'ellip', colors: ['#f7efd8', '#eadbb4'] }, { n: 'Khúc bạch', shape: 'cube', colors: ['#ffffff', '#f3efe4'] }], liquid: '#fbf7ec', liq: 'nước cốt dừa' },
  moc: { layers: [{ n: 'Thạch lá dứa', shape: 'cube', colors: ['#5cc248', '#86d968'] }, { n: 'Thạch lá dứa', shape: 'cube', colors: ['#3aa13a', '#b3ea86'] }], liquid: '#f6f9ea', liq: 'nước cốt dừa' },
  thuy: { layers: [{ n: 'Đậu đen', shape: 'bean', colors: ['#2b2026', '#43303a'] }, { n: 'Sương sáo', shape: 'cube', colors: ['#1c2a22', '#30402f'] }], liquid: '#fbf7ec', liq: 'nước cốt dừa' },
  hoa: { layers: [{ n: 'Khúc bạch hồng', shape: 'cube', colors: ['#ff8fb3', '#ffb6cb'] }, { n: 'Khúc bạch cầu vồng', shape: 'cube', colors: ['#ffe27a', '#8fd8ff', '#b6f59a', '#ff9a8a'] }], liquid: '#e39a52', liq: 'me chua ngọt' },
  tho: { layers: [{ n: 'Sầu riêng', shape: 'blob', colors: ['#ffd84a', '#ffe58a'] }, { n: 'Sầu riêng', shape: 'blob', colors: ['#f2c430', '#fff0a8'] }], liquid: '#fbf7ec', liq: 'nước cốt dừa' },
};
const GEO = {
  ellip: () => new THREE.SphereGeometry(0.075, 14, 10).scale(0.85, 1.2, 0.85),
  bean: () => new THREE.SphereGeometry(0.06, 12, 8).scale(1.25, 0.85, 0.9),
  cube: () => new THREE.BoxGeometry(0.12, 0.12, 0.12),
  blob: () => new THREE.IcosahedronGeometry(0.085, 1),
};
const G = 9, PR = 0.07, TOTAL = 44, CAP = 72;

export function createPour(scene) {
  const root = new THREE.Group(); root.visible = false; scene.add(root);
  const CUP = { rb: 0.42, rt: 0.58, h: 1.4 };
  const rAt = y => CUP.rb + (CUP.rt - CUP.rb) * clamp(y / CUP.h, 0, 1);
  // cup
  const cup = new THREE.Group(); root.add(cup);
  const glassMat = new THREE.MeshPhysicalMaterial({ color: '#eef9ff', transparent: true, opacity: 0.26, roughness: 0.04, clearcoat: 1, side: THREE.DoubleSide, depthWrite: false });
  const glass = new THREE.Mesh(new THREE.CylinderGeometry(CUP.rt, CUP.rb, CUP.h, 40, 1, true), glassMat); glass.position.y = CUP.h / 2; glass.renderOrder = 9; cup.add(glass);
  const base = new THREE.Mesh(new THREE.CircleGeometry(CUP.rb, 32), new THREE.MeshPhysicalMaterial({ color: '#ffffff', transparent: true, opacity: 0.5, roughness: 0.1 })); base.rotation.x = -Math.PI / 2; base.position.y = 0.005; cup.add(base);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(CUP.rt, 0.022, 10, 48), new THREE.MeshPhysicalMaterial({ color: '#ffffff', roughness: 0.2, clearcoat: 1 })); rim.rotation.x = Math.PI / 2; rim.position.y = CUP.h; cup.add(rim);
  { const t = labelTex(['HAMICHEE · TẾT 2027'], '#00783E', '#ffd56b', 1024, 96); const band = new THREE.Mesh(new THREE.CylinderGeometry(CUP.rb + 0.035, CUP.rb + 0.012, 0.16, 40, 1, true, -1.2, 2.4), new THREE.MeshStandardMaterial({ map: t, roughness: 0.5, side: THREE.DoubleSide })); band.position.y = 0.16; cup.add(band); }
  const liqMat = new THREE.MeshPhysicalMaterial({ color: '#fbf7ec', transparent: true, opacity: 0.62, roughness: 0.15, clearcoat: 0.6, depthWrite: false });
  const liquid = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 1, 36), liqMat); liquid.renderOrder = 8; liquid.visible = false; cup.add(liquid);
  const stream = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.055, 1, 12), liqMat); stream.visible = false; root.add(stream);
  // terracotta pot that tips around its right base corner
  const jar = new THREE.Group(); root.add(jar);
  const pts = [[0, 0], [0.24, 0], [0.31, 0.12], [0.33, 0.32], [0.28, 0.55], [0.2, 0.66], [0.22, 0.72], [0.19, 0.74]].map(([x, y]) => new THREE.Vector2(x, y));
  const potMat = new THREE.MeshPhysicalMaterial({ color: '#b9562c', roughness: 0.55, clearcoat: 0.5 });
  const pot = new THREE.Mesh(new THREE.LatheGeometry(pts, 36), potMat); pot.material.side = THREE.DoubleSide; pot.position.x = -0.33; jar.add(pot);
  const band2 = new THREE.Mesh(new THREE.TorusGeometry(0.335, 0.018, 8, 40), new THREE.MeshStandardMaterial({ color: '#ffc93a', metalness: 1, roughness: 0.25 })); band2.rotation.x = Math.PI / 2; band2.position.set(-0.33, 0.32, 0); jar.add(band2);
  const heap = new THREE.Mesh(new THREE.SphereGeometry(0.18, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#f7efd8', roughness: 0.6 })); heap.position.set(-0.33, 0.66, 0); heap.scale.y = 0.5; jar.add(heap);
  const mouth = new THREE.Object3D(); mouth.position.set(-0.2, 0.74, 0); jar.add(mouth);
  // trajectory guide
  const dots = Array.from({ length: 14 }, () => { const m = new THREE.Mesh(new THREE.SphereGeometry(0.03, 8, 6), new THREE.MeshBasicMaterial({ color: '#ffe27a', transparent: true, opacity: 0.9, depthWrite: false })); m.renderOrder = 12; root.add(m); return m; });
  // topping instances (one InstancedMesh per layer)
  let meshes = [], P = [], spec = null, fill = 0, inCup = 0, missed = 0, emit = 0, phase = 'off', liqT = 0, cupPos = new THREE.Vector3(), floorY = 0;
  const o = new THREE.Object3D(), col = new THREE.Color(), W = new THREE.Vector3(), prev = new THREE.Vector3();
  const api = { onLand: null, onMiss: null, onLayer: null, onDone: null, TOTAL };
  api.begin = (menh, cupAt, jarAt) => {
    spec = POUR_SPECS[menh] || POUR_SPECS.kim;
    for (const m of meshes) { root.remove(m); m.geometry.dispose(); m.material.dispose(); }
    meshes = spec.layers.map(L => { const im = new THREE.InstancedMesh(GEO[L.shape](), new THREE.MeshPhysicalMaterial({ roughness: 0.3, clearcoat: 0.8, sheen: 0.3 }), CAP); im.frustumCulled = false; im.instanceMatrix.setUsage(THREE.DynamicDrawUsage); for (let i = 0; i < CAP; i++) { o.scale.setScalar(0); o.updateMatrix(); im.setMatrixAt(i, o.matrix); im.setColorAt(i, col.set(L.colors[i % L.colors.length])); } root.add(im); return im; });
    P = spec.layers.map(() => Array.from({ length: CAP }, () => ({ st: 'free', p: new THREE.Vector3(), v: new THREE.Vector3(), r: new THREE.Euler(), w: new THREE.Vector3(), life: 0 })));
    cupPos.copy(cupAt); cup.position.copy(cupAt); jar.position.copy(jarAt); jar.rotation.z = 0; floorY = cupAt.y;
    liqMat.color.set(spec.liquid); liquid.visible = false; stream.visible = false; heap.material.color.set(spec.layers[0].colors[0]);
    fill = 0.03; inCup = 0; missed = 0; emit = 0; phase = 'pour'; liqT = 0; root.visible = true;
  };
  api.hide = () => { root.visible = false; phase = 'off'; };
  api.layerName = () => spec ? (inCup < TOTAL / 2 ? spec.layers[0].n : spec.layers[1].n) : '';
  api.liqName = () => spec?.liq || '';
  api.state = () => ({ phase, inCup, missed, progress: Math.min(1, inCup / TOTAL) });
  function spawn(tilt) {
    const layer = inCup < TOTAL / 2 ? 0 : 1, arr = P[layer]; const s = arr.find(x => x.st === 'free'); if (!s) return;
    mouth.getWorldPosition(W); s.st = 'fly'; s.p.set(W.x + rnd(-0.04, 0.04), W.y, cupPos.z + rnd(-0.12, 0.12));
    s.v.set(tilt * 3.3 + rnd(-0.12, 0.12), rnd(0.05, 0.45), rnd(-0.05, 0.05)); s.r.set(rnd(0, 6), rnd(0, 6), rnd(0, 6)); s.w.set(rnd(-8, 8), rnd(-8, 8), rnd(-8, 8)); s.layer = layer;
  }
  api.update = (dt, tilt) => {
    if (phase === 'off') return;
    jar.rotation.z = lerp(jar.rotation.z, -tilt * 1.55, 1 - Math.exp(-dt * 10));
    heap.visible = phase === 'pour';
    // guide dots: ballistic arc from the pot mouth
    mouth.getWorldPosition(W); const vx = tilt * 3.3, vy = 0.25, topY = cupPos.y + CUP.h;
    let landX = null;
    for (let i = 0; i < dots.length; i++) {
      const t = i * 0.06, x = W.x + vx * t, y = W.y + vy * t - 0.5 * G * t * t; dots[i].position.set(x, y, cupPos.z + 0.2);
      dots[i].visible = phase === 'pour' && tilt > 0.08 && y > topY - 0.05; if (landX === null && y <= topY) landX = x;
    }
    if (landX === null) { const a = 0.5 * G, b = -vy, c = topY - W.y, t = (-b + Math.sqrt(Math.max(0, b * b - 4 * a * c))) / (2 * a); landX = W.x + vx * t; }
    const good = Math.abs(landX - cupPos.x) < CUP.rt - PR; for (const d of dots) d.material.color.set(good ? '#8dff6a' : '#ffb03a');
    // emit while the pot is tipped
    if (phase === 'pour' && tilt > 0.14) { emit += dt * (4 + tilt * 9); while (emit >= 1) { emit--; spawn(tilt); } } else emit = 0;
    // physics
    for (let L = 0; L < P.length; L++) for (let i = 0; i < CAP; i++) {
      const s = P[L][i]; if (s.st === 'free') continue;
      if (s.st === 'fly') {
        prev.copy(s.p); s.v.y -= G * dt; s.p.addScaledVector(s.v, dt); s.r.x += s.w.x * dt; s.r.y += s.w.y * dt; s.r.z += s.w.z * dt;
        const dx = s.p.x - cupPos.x, y = s.p.y - cupPos.y, py = prev.y - cupPos.y, r = rAt(y), adx = Math.abs(dx), sg = Math.sign(dx) || 1;
        if (py >= CUP.h && y < CUP.h && adx > CUP.rt - PR && adx < CUP.rt + PR) { s.v.y = Math.abs(s.v.y) * 0.35; s.v.x = sg * (Math.abs(s.v.x) * 0.5 + 0.7); s.p.y = cupPos.y + CUP.h + 0.01; }
        else if (y < CUP.h && y > 0) {
          const inside = Math.abs(prev.x - cupPos.x) < rAt(py);
          if (inside) {
            if (adx > r - PR) { s.v.x = -s.v.x * 0.3; s.p.x = cupPos.x + sg * (r - PR); }
            if (y <= fill + PR) {
              s.st = 'in'; s.p.y = cupPos.y + fill + rnd(0, PR * 0.6); s.p.x = cupPos.x + clamp(dx, -(rAt(fill) - PR), rAt(fill) - PR);
              const zr = Math.sqrt(Math.max(0, (rAt(fill) - PR) ** 2 - (s.p.x - cupPos.x) ** 2)); s.p.z = cupPos.z + rnd(-zr, zr) * 0.85;
              inCup++; fill = Math.min(CUP.h * 0.86, 0.03 + inCup / TOTAL * CUP.h * 0.8);
              api.onLand?.(L, inCup); if (inCup === Math.ceil(TOTAL / 2)) api.onLayer?.(1);
              if (inCup >= TOTAL && phase === 'pour') { phase = 'liquid'; liqT = 0; }
            }
          } else if (adx < r + PR) { s.v.x = sg * (Math.abs(s.v.x) * 0.4 + 0.3); s.p.x = cupPos.x + sg * (r + PR); }
        }
        if (s.st === 'fly' && s.p.y < floorY + PR) { s.st = 'out'; s.life = 0.9; s.p.y = floorY + PR; s.v.y = Math.abs(s.v.y) * 0.3; s.v.x *= 0.6; missed++; api.onMiss?.(missed); }
      } else if (s.st === 'out') {
        s.life -= dt; s.v.y -= G * dt; s.p.addScaledVector(s.v, dt); if (s.p.y < floorY + PR) { s.p.y = floorY + PR; s.v.y = Math.abs(s.v.y) * 0.25; s.v.x *= 0.8; }
        s.r.z += s.w.z * dt * 0.5; if (s.life <= 0) s.st = 'free';
      }
      const sc = s.st === 'free' ? 0 : s.st === 'out' ? Math.max(0, s.life / 0.9) : 1;
      o.position.copy(s.p); o.rotation.copy(s.r); o.scale.setScalar(sc); o.updateMatrix(); meshes[L].setMatrixAt(i, o.matrix);
    }
    for (const m of meshes) m.instanceMatrix.needsUpdate = true;
    // coconut milk / tamarind finish
    if (phase === 'liquid') {
      liqT += dt; const e = Math.min(1, liqT / 1.4), lh = lerp(0.02, fill + 0.08, e * e * (3 - 2 * e));
      liquid.visible = true; liquid.scale.set(rAt(lh / 2) - 0.015, lh, rAt(lh / 2) - 0.015); liquid.position.y = lh / 2;
      stream.visible = e < 0.92; const sy0 = cupPos.y + CUP.h + 1.6, sy1 = cupPos.y + lh; stream.scale.y = sy0 - sy1; stream.position.set(cupPos.x - 0.08, (sy0 + sy1) / 2, cupPos.z);
      if (e >= 1) { phase = 'done'; stream.visible = false; api.onDone?.(); }
    }
  };
  return api;
}
