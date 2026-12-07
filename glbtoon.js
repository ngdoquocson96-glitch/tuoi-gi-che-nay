// Thay thân nhân vật dựng khối bằng model AI 3D (GLB từ Hunyuan3D-2 chạy trên Kaggle).
// Tự gắn 4 xương (thân, đầu, 2 tay) theo vị trí đỉnh, nên vẫn dùng chung bộ dáng (vẫy, reo, gật, ném...) của Toon.
// Model chưa tải xong hoặc lỗi thì giữ nguyên bản dựng khối.
import * as THREE from './three.module.min.js';
import { GLTFLoader } from './GLTFLoader.js';

const sm = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

// o: { neck, sh, armX, armBot, armK, rest: [aLz, aRz], flip, debug }
//  neck/sh/armBot: tỉ lệ theo chiều cao (0 = chân, 1 = đỉnh đầu); armX: nửa bề ngang thân tính từ giữa.
export async function upgradeToon(toon, url, o = {}) {
  const P = { neck: 0.52, sh: 0.47, armX: 0.17, armBot: 0.26, armK: 0.7, rest: [-0.32, 0.32], ...o };
  const gl = await new GLTFLoader().loadAsync(url);
  gl.scene.updateMatrixWorld(true);
  let src = null; gl.scene.traverse(m => { if (m.isMesh && !src) src = m; });
  if (!src) throw new Error('glb rỗng');
  const geo = src.geometry.clone(); geo.applyMatrix4(src.matrixWorld);
  if (P.flip) geo.rotateY(Math.PI);
  geo.computeBoundingBox();
  const bb = geo.boundingBox, size = bb.getSize(new THREE.Vector3()), c = bb.getCenter(new THREE.Vector3());
  // cao bằng bản dựng khối để khỏi chỉnh lại bố cục màn hình
  const body = toon.rig.body;
  const pb = new THREE.Box3(); body.updateMatrixWorld(true);
  const inv = new THREE.Matrix4().copy(toon.root.matrixWorld).invert();
  body.traverse(m => { if (m.isMesh && m.visible && m.geometry && !m.material?.side) { m.geometry.computeBoundingBox(); pb.union(m.geometry.boundingBox.clone().applyMatrix4(new THREE.Matrix4().multiplyMatrices(inv, m.matrixWorld))); } });
  const Ht = (P.height || (pb.isEmpty() ? 1 : pb.max.y)) * (P.scale || 1);
  const s = Ht / size.y;
  geo.translate(-c.x, -bb.min.y, -c.z); geo.scale(s, s, s);
  if (!geo.attributes.normal) geo.computeVertexNormals();

  // trọng số xương: 0 thân, 1 đầu, 2 tay trái, 3 tay phải
  const pos = geo.attributes.position, n = pos.count;
  const si = new Uint16Array(n * 4), sw = new Float32Array(n * 4), dbg = P.debug ? new Float32Array(n * 3) : null;
  for (let i = 0; i < n; i++) {
    const x = pos.getX(i) / Ht, y = pos.getY(i) / Ht;
    const top = P.armTop ?? P.neck;
    const a = sm(P.armX, P.armX + 0.04, Math.abs(x)) * sm(P.armBot - 0.03, P.armBot + 0.02, y) * (1 - sm(top - 0.02, top + 0.03, y));
    const h = (1 - a) * sm(P.neck - 0.025, P.neck + 0.03, y);
    const b = Math.max(0, 1 - h - a);
    si.set([0, 1, 2, 3], i * 4);
    sw.set([b, h, x < 0 ? a : 0, x >= 0 ? a : 0], i * 4);
    if (dbg) dbg.set([a, b, h], i * 3);
  }
  geo.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4));
  geo.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4));

  const bodyB = new THREE.Bone(), headB = new THREE.Bone(), armLB = new THREE.Bone(), armRB = new THREE.Bone();
  headB.position.set(0, P.neck * Ht, 0); armLB.position.set(-P.armX * Ht, P.sh * Ht, 0); armRB.position.set(P.armX * Ht, P.sh * Ht, 0);
  bodyB.add(headB, armLB, armRB);

  let mat = src.material;
  if (dbg) { geo.setAttribute('color', new THREE.BufferAttribute(dbg, 3)); mat = new THREE.MeshBasicMaterial({ vertexColors: true }); }
  else {
    const m0 = mat; mat = new THREE.MeshPhysicalMaterial({ map: m0.map, roughness: P.roughness ?? 0.62, metalness: 0, clearcoat: P.clearcoat ?? 0.25, clearcoatRoughness: 0.35, sheen: 0.15, sheenColor: new THREE.Color('#ffffff') });
    mat.color.setScalar(P.bright ?? 0.86);
    if (P.rim) { // viền sáng ấm như các nhân vật khác
      const RIM = new THREE.Color(P.rim[0]).multiplyScalar(P.rim[1]);
      mat.onBeforeCompile = sh => { sh.uniforms.rimCol = { value: RIM }; sh.fragmentShader = 'uniform vec3 rimCol;\n' + sh.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n  totalEmissiveRadiance += rimCol * pow(1.0 - saturate(dot(normal, normalize(vViewPosition))), 3.0);'); };
      mat.customProgramCacheKey = () => 'rimglb';
    }
  }
  const mesh = new THREE.SkinnedMesh(geo, mat); mesh.frustumCulled = false;
  const holder = new THREE.Group(); holder.add(mesh); mesh.add(bodyB);
  holder.updateMatrixWorld(true); mesh.bind(new THREE.Skeleton([bodyB, headB, armLB, armRB]));

  if (P.decal && !dbg) { try { holder.add(makeDecal(geo, Ht, P.decal, src.material.map)); } catch (e) { console.warn('decal', e); } }
  // giấu bản dựng khối, gắn bản AI vào cùng nhóm thân (giữ bóng chân ở root)
  for (const ch of body.children) ch.visible = false;
  body.add(holder);
  const dHead = new THREE.Object3D(), dL = new THREE.Object3D(), dR = new THREE.Object3D();
  toon.rig = { body, head: dHead, armL: dL, armR: dR, mouth: null, eyes: null };
  toon.glb = { mesh, headB, armLB, armRB };
  const base = toon.update.bind(toon), k = P.armK;
  toon.update = dt => {
    base(dt);
    headB.rotation.set(dHead.rotation.x * 0.8, 0, dHead.rotation.z * 0.8);
    const talk = toon.talkT > 0 ? Math.abs(Math.sin(toon.t * 17)) * 0.035 + Math.abs(Math.sin(toon.t * 7)) * 0.01 : 0;
    headB.scale.set(1 + talk * 0.4, 1 - talk, 1 + talk * 0.4); // nói thì đầu nhún nhẹ thay cho miệng
    armLB.rotation.set(clamp(dL.rotation.x * k, -1.6, 1.6), 0, clamp((dL.rotation.z - P.rest[0]) * k, -1.8, 1.8));
    armRB.rotation.set(clamp(dR.rotation.x * k, -1.6, 1.6), 0, clamp((dR.rotation.z - P.rest[1]) * k, -1.8, 1.8));
  };
  return toon;
}

// dán chữ thật lên tạp dề (AI vẽ chữ bị nhòe): lấy các tam giác mặt trước trong khung, chiếu phẳng ra UV mới
function makeDecal(geo, Ht, D, srcMap) {
  const pos = geo.attributes.position, nor = geo.attributes.normal, idx = geo.index, uv0 = geo.attributes.uv;
  const x0 = (D.cx - D.w / 2) * Ht, y0 = (D.cy - D.h / 2) * Ht, W = D.w * Ht, H = D.h * Ht, lift = 0.004 * Ht;
  const P = [], U = [], N = [], src = [];
  const n = idx ? idx.count : pos.count, vi = k => idx ? idx.getX(k) : k;
  for (let t = 0; t < n; t += 3) {
    const v = [vi(t), vi(t + 1), vi(t + 2)]; let ok = true;
    for (const i of v) { const x = pos.getX(i), y = pos.getY(i); if (x < x0 - W * 0.05 || x > x0 + W * 1.05 || y < y0 - H * 0.05 || y > y0 + H * 1.05 || nor.getZ(i) < 0.25 || pos.getZ(i) < 0) { ok = false; break; } }
    if (!ok) continue;
    for (const i of v) { P.push(pos.getX(i) + nor.getX(i) * lift, pos.getY(i) + nor.getY(i) * lift, pos.getZ(i) + nor.getZ(i) * lift); N.push(nor.getX(i), nor.getY(i), nor.getZ(i)); U.push((pos.getX(i) - x0) / W, (pos.getY(i) - y0) / H); if (uv0) src.push(uv0.getX(i), uv0.getY(i)); }
  }
  // màu nền = màu vải tạp dề lấy từ texture gốc
  let bg = D.bg || '#34462f';
  try { const im = srcMap?.image; if (im && src.length) { const c = document.createElement('canvas'); c.width = im.width; c.height = im.height; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(im, 0, 0); let r = 0, gg = 0, b = 0, k = 0;
    for (let i = 0; i < src.length; i += 2 * 7) { const px = g.getImageData(Math.min(im.width - 1, src[i] * im.width | 0), Math.min(im.height - 1, (srcMap.flipY ? 1 - src[i + 1] : src[i + 1]) * im.height | 0), 1, 1).data; r += px[0]; gg += px[1]; b += px[2]; k++; }
    if (k) { const lum = (r + gg + b) / k / 3; if (lum > 20 && lum < 140) bg = `rgb(${r / k | 0},${gg / k | 0},${b / k | 0})`; } } } catch (e) {}
  const c = document.createElement('canvas'); c.width = 512; c.height = Math.round(512 * D.h / D.w); const g = c.getContext('2d'), CW = c.width, CH = c.height;
  g.clearRect(0, 0, CW, CH);
  const grad = g.createRadialGradient(CW / 2, CH / 2, Math.min(CW, CH) * 0.25, CW / 2, CH / 2, Math.max(CW, CH) * 0.55); grad.addColorStop(0, bg); grad.addColorStop(0.8, bg); grad.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = grad; g.beginPath(); g.roundRect(CW * 0.04, CH * 0.04, CW * 0.92, CH * 0.92, CH * 0.18); g.fill();
  g.fillStyle = '#ffd23a'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.shadowColor = 'rgba(0,0,0,0.45)'; g.shadowBlur = 6;
  D.lines.forEach((l, i) => { g.font = `italic 900 ${Math.round(CH * 0.33)}px "Be Vietnam Pro", sans-serif`; g.fillText(l, CW / 2, CH * (0.3 + i * 0.42), CW * 0.9); });
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
  const dg = new THREE.BufferGeometry(); dg.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); dg.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); dg.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2));
  const m = new THREE.Mesh(dg, new THREE.MeshStandardMaterial({ map: tex, color: 0xd0d0d0, transparent: true, alphaTest: 0.05, roughness: 0.7, polygonOffset: true, polygonOffsetFactor: -4, depthWrite: false }));
  m.renderOrder = 1; return m;
}
