// Hậu kỳ nhẹ cho mobile: bloom 2 tầng (1/2 + 1/4 độ phân giải), chỉnh màu ấm Tết, tối 4 góc.
import * as THREE from './three.module.min.js';

const VS = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';
const mat = (frag, uniforms) => new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: frag, uniforms, depthTest: false, depthWrite: false });

export function createPost(renderer, { samples = 4 } = {}) {
  const qs = new THREE.Scene(), qc = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); quad.frustumCulled = false; qs.add(quad);
  const o = { type: THREE.HalfFloatType, depthBuffer: false };
  const rt = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples });
  const A = [new THREE.WebGLRenderTarget(2, 2, o), new THREE.WebGLRenderTarget(2, 2, o)];
  const B = [new THREE.WebGLRenderTarget(1, 1, o), new THREE.WebGLRenderTarget(1, 1, o)];
  const bright = mat(`uniform sampler2D tex; uniform float thr; varying vec2 vUv;
    void main(){ vec3 c = texture2D(tex, vUv).rgb; float l = max(c.r, max(c.g, c.b)); float k = smoothstep(thr, thr + 0.6, l); gl_FragColor = vec4(c * k, 1.0); }`, { tex: { value: null }, thr: { value: 1.2 } });
  const blur = mat(`uniform sampler2D tex; uniform vec2 dir; varying vec2 vUv;
    void main(){ vec3 s = texture2D(tex, vUv).rgb * 0.227;
      s += (texture2D(tex, vUv + dir * 1.385).rgb + texture2D(tex, vUv - dir * 1.385).rgb) * 0.316;
      s += (texture2D(tex, vUv + dir * 3.231).rgb + texture2D(tex, vUv - dir * 3.231).rgb) * 0.070;
      gl_FragColor = vec4(s, 1.0); }`, { tex: { value: null }, dir: { value: new THREE.Vector2() } });
  const comp = mat(`uniform sampler2D tScene; uniform sampler2D tB1; uniform sampler2D tB2; uniform float strength; uniform float vig; varying vec2 vUv;
    void main(){
      vec3 c = texture2D(tScene, vUv).rgb;
      c += (texture2D(tB1, vUv).rgb * 0.7 + texture2D(tB2, vUv).rgb * 1.0) * strength;
      float l = dot(c, vec3(0.2126, 0.7152, 0.0722));
      c = mix(vec3(l), c, 1.1);                       // đậm màu hơn chút
      c *= vec3(1.04, 1.0, 0.94);                      // ấm kiểu Tết
      c = c / (1.0 + max(c - 1.0, 0.0) * 0.6);         // nén vùng cháy sáng cho mềm
      float d = distance(vUv, vec2(0.5, 0.54));
      c *= mix(1.0, 0.62, smoothstep(0.36, 0.86, d) * vig);
      gl_FragColor = vec4(c, 1.0);
      #include <colorspace_fragment>
    }`, { tScene: { value: rt.texture }, tB1: { value: A[0].texture }, tB2: { value: B[0].texture }, strength: { value: 0.6 }, vig: { value: 1 } });
  const pass = (m, target) => { quad.material = m; renderer.setRenderTarget(target); renderer.render(qs, qc); };
  const post = {
    enabled: true, sceneCalls: 0, sceneTris: 0, bright, comp,
    setSize(w, h) { rt.setSize(w, h); for (const t of A) t.setSize(Math.max(1, w >> 1), Math.max(1, h >> 1)); for (const t of B) t.setSize(Math.max(1, w >> 2), Math.max(1, h >> 2)); },
    render(scene, camera) {
      if (!post.enabled) { renderer.setRenderTarget(null); renderer.render(scene, camera); post.sceneCalls = renderer.info.render.calls; post.sceneTris = renderer.info.render.triangles; return; }
      renderer.setRenderTarget(rt); renderer.render(scene, camera); post.sceneCalls = renderer.info.render.calls; post.sceneTris = renderer.info.render.triangles;
      bright.uniforms.tex.value = rt.texture; pass(bright, A[0]);
      blur.uniforms.tex.value = A[0].texture; blur.uniforms.dir.value.set(1 / A[0].width, 0); pass(blur, A[1]);
      blur.uniforms.tex.value = A[1].texture; blur.uniforms.dir.value.set(0, 1 / A[0].height); pass(blur, A[0]);
      blur.uniforms.tex.value = A[0].texture; blur.uniforms.dir.value.set(1.5 / A[0].width, 0); pass(blur, B[1]);
      blur.uniforms.tex.value = B[1].texture; blur.uniforms.dir.value.set(0, 1 / B[0].height); pass(blur, B[0]);
      blur.uniforms.tex.value = B[0].texture; blur.uniforms.dir.value.set(1 / B[0].width, 0); pass(blur, B[1]);
      blur.uniforms.tex.value = B[1].texture; blur.uniforms.dir.value.set(0, 1 / B[0].height); pass(blur, B[0]);
      pass(comp, null);
    },
  };
  return post;
}
