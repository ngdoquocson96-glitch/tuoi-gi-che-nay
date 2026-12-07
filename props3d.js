// Đồ trang trí Tết 3D ở tiền cảnh: lồng đèn đỏ chữ Phúc, cành mai vàng, hoa mai rơi chậm.
import * as THREE from './three.module.min.js';
import { mergeGeometries } from './BufferGeometryUtils.js';

const rnd = (a, b) => a + Math.random() * (b - a);

function phucTex() {
  const c = document.createElement('canvas'); c.width = 512; c.height = 256; const g = c.getContext('2d');
  const gr = g.createLinearGradient(0, 0, 512, 0); gr.addColorStop(0, '#8a0a10'); gr.addColorStop(0.5, '#ff3a2a'); gr.addColorStop(1, '#8a0a10'); g.fillStyle = gr; g.fillRect(0, 0, 512, 256);
  g.fillStyle = '#ffd56b'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '900 96px "Be Vietnam Pro", serif';
  g.beginPath(); g.arc(256, 128, 78, 0, Math.PI * 2); g.fillStyle = '#ffcf4a'; g.fill(); g.beginPath(); g.arc(256, 128, 68, 0, Math.PI * 2); g.fillStyle = '#c4141c'; g.fill();
  g.fillStyle = '#ffe27a'; g.font = '900 54px "Be Vietnam Pro", serif'; g.fillText('PHÚC', 256, 132);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}

export function makeLantern3D(scale = 1) {
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body);
  const tex = phucTex();
  const red = new THREE.MeshStandardMaterial({ color: '#ffffff', map: tex, emissive: '#ff4a1a', emissiveMap: tex, emissiveIntensity: 1.4, roughness: 0.55 });
  const gold = new THREE.MeshStandardMaterial({ color: '#f5c04a', metalness: 0.85, roughness: 0.3, emissive: '#5a3000', emissiveIntensity: 0.4 });
  const pts = []; for (let i = 0; i <= 24; i++) { const a = i / 24; pts.push(new THREE.Vector2(Math.max(0.12, Math.sin(a * Math.PI) * 0.5), -a * 0.62)); }
  const shell = new THREE.Mesh(new THREE.LatheGeometry(pts, 40, -Math.PI, Math.PI * 2), red); body.add(shell);
  { const ribs = []; for (let i = 0; i < 10; i++) { const g = new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(p.x + 0.006, p.y)), 3, i / 10 * Math.PI * 2, 0.035); ribs.push(g); } // gân dọc (gộp 1 lần vẽ)
    body.add(new THREE.Mesh(mergeGeometries(ribs), new THREE.MeshStandardMaterial({ color: '#a00c12', roughness: 0.6, emissive: '#5a0a08', emissiveIntensity: 0.6 }))); }
  for (const [y, r] of [[0.0, 0.13], [-0.62, 0.13]]) { const cap = new THREE.Mesh(new THREE.CylinderGeometry(r, r * 1.08, 0.06, 24), gold); cap.position.y = y; body.add(cap); const ring = new THREE.Mesh(new THREE.TorusGeometry(r * 1.04, 0.012, 8, 24), gold); ring.rotation.x = Math.PI / 2; ring.position.y = y + (y ? -0.03 : 0.03); body.add(ring); }
  const knot = new THREE.Mesh(new THREE.SphereGeometry(0.04, 16, 12), gold); knot.position.y = -0.7; body.add(knot);
  const tassel = new THREE.Group(); tassel.position.y = -0.72; body.add(tassel);
  const tm = new THREE.MeshStandardMaterial({ color: '#e0141c', roughness: 0.7, emissive: '#5a0000', emissiveIntensity: 0.5 });
  { const st = []; for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; const g = new THREE.CylinderGeometry(0.006, 0.004, 0.26, 4); g.rotateX(Math.sin(a) * 0.08); g.rotateZ(-Math.cos(a) * 0.08); g.translate(Math.cos(a) * 0.022, -0.14, Math.sin(a) * 0.022); st.push(g); } tassel.add(new THREE.Mesh(mergeGeometries(st), tm)); }
  const string = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 3, 4), new THREE.MeshBasicMaterial({ color: '#3a1a10' })); string.position.y = 1.5; root.add(string);
  root.scale.setScalar(scale); root.userData.body = body;
  return root;
}

// một bông mai 5 cánh (gộp 1 hình học để vẽ instanced)
function maiGeometry() {
  const parts = [];
  for (let p = 0; p < 5; p++) { const a = p / 5 * Math.PI * 2; const g = new THREE.SphereGeometry(1, 10, 6); g.scale(0.028, 0.02, 0.007); g.rotateZ(a); g.translate(Math.cos(a) * 0.03, Math.sin(a) * 0.03, 0); parts.push(g); }
  const core = new THREE.SphereGeometry(0.014, 8, 6); core.translate(0, 0, 0.006); parts.push(core);
  for (const g of parts) { const n = g.attributes.position.count, col = new Float32Array(n * 3); const isCore = g === core; for (let i = 0; i < n; i++) { col[i * 3] = 1; col[i * 3 + 1] = isCore ? 0.55 : 0.8; col[i * 3 + 2] = isCore ? 0.1 : 0.18; } g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.deleteAttribute('uv'); }
  return mergeGeometries(parts);
}
const MAI_MAT = () => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.45, emissive: '#ffb000', emissiveIntensity: 0.06, side: THREE.DoubleSide });

export function makeMaiBranch() {
  const root = new THREE.Group();
  const bark = new THREE.MeshStandardMaterial({ color: '#4a2a18', roughness: 0.85 });
  const flowersAt = [];
  function branch(pts, r0, depth) {
    const curve = new THREE.CatmullRomCurve3(pts);
    const geo = new THREE.TubeGeometry(curve, 16, r0, 6, false);
    // thuôn đầu cành
    const pos = geo.attributes.position, n = pos.count, ring = 7;
    for (let i = 0; i < n; i++) { const t = Math.floor(i / ring) / 16, p = curve.getPoint(t); const v = new THREE.Vector3().fromBufferAttribute(pos, i).sub(p).multiplyScalar(1 - t * 0.75); pos.setXYZ(i, p.x + v.x, p.y + v.y, p.z + v.z); }
    geo.computeVertexNormals(); root.add(new THREE.Mesh(geo, bark));
    for (let k = 0; k < 6 + depth * 2; k++) { const t = 0.25 + Math.random() * 0.75, p = curve.getPoint(t); flowersAt.push(p.add(new THREE.Vector3(rnd(-0.05, 0.05), rnd(-0.03, 0.06), rnd(-0.02, 0.05)))); }
    if (depth > 0) for (let k = 0; k < 2; k++) { const t = 0.35 + k * 0.3, p = curve.getPoint(t), d = curve.getTangent(t); const side = new THREE.Vector3(-d.y, d.x, 0).multiplyScalar(k ? 1 : -1);
      branch([p, p.clone().addScaledVector(d, 0.18).addScaledVector(side, 0.14), p.clone().addScaledVector(d, 0.32).addScaledVector(side, 0.3)], r0 * 0.55, depth - 1); }
  }
  branch([new THREE.Vector3(0, 0, 0), new THREE.Vector3(-0.35, -0.12, 0.05), new THREE.Vector3(-0.7, -0.08, 0), new THREE.Vector3(-1.05, -0.22, 0.04)], 0.035, 2);
  const geo = maiGeometry(), im = new THREE.InstancedMesh(geo, MAI_MAT(), flowersAt.length); const o = new THREE.Object3D();
  flowersAt.forEach((p, i) => { o.position.copy(p); o.rotation.set(rnd(-0.6, 0.6), rnd(-0.6, 0.6), rnd(0, 6)); o.scale.setScalar(rnd(0.75, 1.25)); o.updateMatrix(); im.setMatrixAt(i, o.matrix); });
  root.add(im);
  return root;
}

// hoa mai rơi chậm (instanced) — chậm, thưa để không rối mắt
export function makeFallingMai(scene, n = 16) {
  const geo = maiGeometry(), im = new THREE.InstancedMesh(geo, MAI_MAT(), n); im.instanceMatrix.setUsage(THREE.DynamicDrawUsage); im.frustumCulled = false; im.renderOrder = 8; scene.add(im);
  const P = Array.from({ length: n }, () => ({ p: new THREE.Vector3(rnd(-2.6, 2.6), rnd(-4, 4), rnd(-1, 3)), v: rnd(0.18, 0.32), r: new THREE.Euler(rnd(0, 6), rnd(0, 6), rnd(0, 6)), w: rnd(0.3, 0.9), ph: rnd(0, 6), s: rnd(0.9, 1.5) }));
  const o = new THREE.Object3D();
  return {
    mesh: im,
    update(dt, t, halfW, halfH) {
      for (const q of P) {
        q.p.y -= q.v * dt; q.p.x += Math.sin(t * 0.6 + q.ph) * 0.12 * dt;
        const k = (10 - q.p.z) / 10;
        if (q.p.y < -halfH * k - 0.3) { q.p.y = halfH * k + 0.3; q.p.x = rnd(-1, 1) * halfW * k; }
        q.r.x += q.w * dt * 0.7; q.r.z += q.w * dt;
        o.position.copy(q.p); o.rotation.copy(q.r); o.scale.setScalar(q.s); o.updateMatrix(); im.setMatrixAt(P.indexOf(q), o.matrix);
      }
      im.instanceMatrix.needsUpdate = true;
    },
  };
}
