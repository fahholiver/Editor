// Blocky 3D engine: renderer, sky, light presets, shadow follow. The video itself lives in story.js:
//   build(L)      -> creates the cast/sets once (L = everything exported by blocks.js + scene/sky/lights)
//   frame(f, L)   -> poses everything for frame f and returns { cam:{pos,look,fov,roll}, light, shadowAt }
//   light = preset name ('day'|'dusk'|'night'|'warm') or [nameA, nameB, t] to blend.
import * as L from './blocks.js';
import * as S from './story.js';
const { THREE } = L;
const W = 1080, H = 1920;

const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
renderer.setSize(W, H); renderer.setPixelRatio(1);
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
document.body.appendChild(renderer.domElement);

const scene = new THREE.Scene();
scene.fog = new THREE.Fog('#cfe1f0', 150, 1100);
const camera = new THREE.PerspectiveCamera(40, W / H, 0.1, 4000);

// sky dome: vertical gradient + stars + moon
const skyM = new THREE.ShaderMaterial({
  side: THREE.BackSide, depthWrite: false, fog: false,
  uniforms: { top: { value: new THREE.Color() }, hor: { value: new THREE.Color() } },
  vertexShader: 'varying vec3 vp; void main(){ vp = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
  fragmentShader: 'uniform vec3 top; uniform vec3 hor; varying vec3 vp; void main(){ float t = clamp(vp.y * 2.2, 0.0, 1.0); t = pow(t, 0.75); gl_FragColor = vec4(mix(hor, top, t), 1.0);\n#include <colorspace_fragment>\n}',
});
const sky = new THREE.Mesh(new THREE.SphereGeometry(3000, 32, 16), skyM);
scene.add(sky);
const starG = new THREE.BufferGeometry(), sp = [];
for (let i = 0; i < 900; i++) { const a = L.rnd(i) * Math.PI * 2, e = 0.08 + L.rnd(i + 0.5) * 1.4, r = 2900; sp.push(Math.cos(a) * Math.cos(e) * r, Math.sin(e) * r, Math.sin(a) * Math.cos(e) * r); }
starG.setAttribute('position', new THREE.Float32BufferAttribute(sp, 3));
const starM = new THREE.PointsMaterial({ color: '#ffffff', size: 3, sizeAttenuation: false, transparent: true, opacity: 0, fog: false, depthWrite: false });
scene.add(new THREE.Points(starG, starM));
const moon = new THREE.Mesh(new THREE.SphereGeometry(70, 24, 16), new THREE.MeshBasicMaterial({ color: '#f3f0e0', fog: false, transparent: true }));
scene.add(moon);

const hemi = new THREE.HemisphereLight('#cfe6ff', '#7a9a5a', 1.1); scene.add(hemi);
const amb = new THREE.AmbientLight('#ffffff', 0); scene.add(amb);
const sun = new THREE.DirectionalLight('#fff3e0', 2.6);
sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.04;
scene.add(sun); scene.add(sun.target);

export const PRESETS = {
  day: { top: '#4f8fda', hor: '#d4e6f6', fog: '#cfe1f0', near: 160, far: 1150, sun: '#fff1dc', si: 2.7, az: 35, el: 48, hs: '#d6e9ff', hg: '#7d9b60', hi: 1.25, amb: 0.15, win: 0, stars: 0, moon: 0, exp: 1.0 },
  dusk: { top: '#2f3b72', hor: '#f2a17a', fog: '#d89c88', near: 120, far: 950, sun: '#ffb07a', si: 1.9, az: -65, el: 12, hs: '#a9b0e0', hg: '#5a4a52', hi: 1.0, amb: 0.35, win: 0.7, stars: 0.15, moon: 0, exp: 1.0 },
  night: { top: '#050a1c', hor: '#1c2a55', fog: '#16224a', near: 70, far: 700, sun: '#9db2ff', si: 1.5, az: 160, el: 30, hs: '#6f86d6', hg: '#2a2f52', hi: 1.15, amb: 0.45, win: 1.5, stars: 1, moon: 1, exp: 1.25 },
  warm: { top: '#3b2a24', hor: '#8a5a3a', fog: '#4a3226', near: 40, far: 300, sun: '#ffc98a', si: 1.6, az: 20, el: 40, hs: '#ffd7a8', hg: '#5a3a28', hi: 0.9, amb: 0.3, win: 1, stars: 0, moon: 0, exp: 1.05 },
};
const ca = new THREE.Color(), cb = new THREE.Color();
const mix = (a, b, t) => ca.set(a).lerp(cb.set(b), t).clone();
function applyLight(light, at) {
  const [A, B, t] = Array.isArray(light) ? [PRESETS[light[0]], PRESETS[light[1]], light[2]] : [PRESETS[light], PRESETS[light], 0];
  const n = (k) => L.lerp(A[k], B[k], t);
  skyM.uniforms.top.value.copy(mix(A.top, B.top, t)); skyM.uniforms.hor.value.copy(mix(A.hor, B.hor, t));
  scene.fog.color.copy(mix(A.fog, B.fog, t)); scene.fog.near = n('near'); scene.fog.far = n('far');
  sun.color.copy(mix(A.sun, B.sun, t)); sun.intensity = n('si');
  hemi.color.copy(mix(A.hs, B.hs, t)); hemi.groundColor.copy(mix(A.hg, B.hg, t)); hemi.intensity = n('hi'); amb.intensity = n('amb');
  const az = n('az') * Math.PI / 180, el = n('el') * Math.PI / 180;
  const dir = new THREE.Vector3(Math.cos(el) * Math.sin(az), Math.sin(el), Math.cos(el) * Math.cos(az));
  sun.target.position.set(...at); sun.position.set(at[0] + dir.x * 150, at[1] + dir.y * 150, at[2] + dir.z * 150);
  const sc = sun.shadow.camera; sc.left = sc.bottom = -70; sc.right = sc.top = 70; sc.near = 1; sc.far = 400; sc.updateProjectionMatrix();
  starM.opacity = n('stars');
  moon.material.opacity = n('moon'); moon.visible = n('moon') > 0.01;
  moon.position.set(dir.x * 2600, Math.max(0.25, dir.y) * 2600, dir.z * 2600);
  renderer.toneMappingExposure = n('exp');
  for (const m of winMats) m.emissiveIntensity = n('win');
}
const winMats = [];

const ctx = { ...L, scene, camera, renderer, PRESETS, winMats };
const world = S.build(ctx);
scene.traverse((o) => { if (o.material && o.material.emissiveMap) winMats.push(o.material); });

window.renderFrame = (f) => {
  const r = S.frame(f, ctx, world);
  const c = r.cam;
  camera.position.set(...c.pos); camera.up.set(0, 1, 0); camera.lookAt(...c.look);
  if (c.roll) camera.rotateZ(c.roll * Math.PI / 180);
  camera.fov = c.fov; camera.updateProjectionMatrix();
  sky.position.copy(camera.position);
  applyLight(r.light || 'day', r.shadowAt || c.look);
  renderer.render(scene, camera);
};
window.W = world; window.L = ctx; window.N = S.N; window.SHOTS = S.SHOTS;
window.ready = true;
