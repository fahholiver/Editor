// Blocky 3D library: block-figure cast, the giant, a floor-by-floor tower, a low-poly toy town, props, fx.
// Everything is built once in story.js build(L) and posed every frame from frame(f) (pure function of f).
// Units: metres. A figure is 2.45 m tall, faces +z, stands on y = 0 of its root group.
import * as THREE from './three.module.js';

// ---------- helpers ----------
export const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
export const seg = (f, a, b) => clamp((f - a) / (b - a));
export const lerp = (a, b, t) => a + (b - a) * t;
export const L3 = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
export const ss = (t) => t * t * t * (t * (t * 6 - 15) + 10);
export const easeOut = (t) => 1 - (1 - t) ** 3;
export const easeIn = (t) => t * t * t;
export const back = (t, s = 1.8) => { const u = t - 1; return 1 + u * u * ((s + 1) * u + s); };
export const spring = (t) => (t >= 1 ? 1 : 1 - Math.exp(-6 * t) * Math.cos(t * 14));
export const rnd = (s) => { const x = Math.sin(s * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
export const E = { ss, out: easeOut, in: easeIn, lin: (t) => t, back };
const D = Math.PI / 180;

// camera keys: [f, pos, look, fov, roll?, ease?]; ease is for the move INTO that key. Holds creep.
export function camFromKeys(keys, f, creep = 0.03) {
  let k0 = keys[0], k1 = keys[0];
  for (let i = 0; i < keys.length; i++) if (keys[i][0] <= f) { k0 = keys[i]; k1 = keys[i + 1] || keys[i]; }
  if (f < keys[0][0]) k1 = k0;
  const t = k1 === k0 ? 0 : (E[k1[5] || 'ss'])(seg(f, k0[0], k1[0]));
  const pos = L3(k0[1], k1[1], t), look = L3(k0[2], k1[2], t);
  pos[0] += creep * Math.sin(f * 0.031); pos[1] += creep * 0.7 * Math.sin(f * 0.043 + 1); pos[2] += creep * Math.cos(f * 0.027);
  return { pos, look, fov: lerp(k0[3], k1[3], t), roll: lerp(k0[4] || 0, k1[4] || 0, t) };
}
export function shake(c, f, at, amp = 0.3, dur = 9) {
  if (f < at || f >= at + dur) return c;
  const k = (1 - (f - at) / dur) * amp * ((f - at) % 2 ? -1 : 1);
  c.pos[1] += k; c.look[1] += k * 0.6; c.pos[0] += k * 0.5; c.roll += k * 6;
  return c;
}

// merge many small meshes into one draw call (vertex colours, optional uv remap)
export class Batch {
  constructor() { this.p = []; this.n = []; this.u = []; this.c = []; this.i = []; this.v = 0; }
  add(g, m, color, uvf) {
    const pos = g.attributes.position, nor = g.attributes.normal, uv = g.attributes.uv;
    const nm = new THREE.Matrix3().getNormalMatrix(m), col = new THREE.Color(color), v = new THREE.Vector3();
    for (let k = 0; k < pos.count; k++) {
      v.fromBufferAttribute(pos, k).applyMatrix4(m); this.p.push(v.x, v.y, v.z);
      v.fromBufferAttribute(nor, k).applyMatrix3(nm).normalize(); this.n.push(v.x, v.y, v.z);
      let uu = uv ? uv.getX(k) : 0, vv = uv ? uv.getY(k) : 0;
      if (uvf) [uu, vv] = uvf(k, uu, vv);
      this.u.push(uu, vv); this.c.push(col.r, col.g, col.b);
    }
    if (g.index) for (let k = 0; k < g.index.count; k++) this.i.push(g.index.getX(k) + this.v);
    else for (let k = 0; k < pos.count; k++) this.i.push(k + this.v);
    this.v += pos.count;
  }
  box(w, h, d, x, y, z, color, ry = 0, uvf, rx = 0, rz = 0) {
    const m = new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(1, 1, 1));
    this.add(new THREE.BoxGeometry(w, h, d), m, color, uvf);
  }
  build(mat, shadows = true) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.u, 2));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3));
    g.setIndex(this.i);
    const m = new THREE.Mesh(g, mat);
    m.castShadow = shadows; m.receiveShadow = true;
    return m;
  }
}
export const mat = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.85, metalness: 0, flatShading: true, ...o });

// ---------- textures ----------
function canvasTex(w, h, draw, repeat = true) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 4;
  return t;
}
// one tile = 3 m x 3 m of facade with one window; the corner (0.95, 0.95) is plain wall (roofs use it)
export const WIN = {
  map: canvasTex(64, 64, (g) => {
    g.fillStyle = '#ffffff'; g.fillRect(0, 0, 64, 64);
    g.fillStyle = '#8aa4bf'; g.fillRect(16, 14, 32, 30);
    g.fillStyle = '#b9cde0'; g.fillRect(16, 14, 32, 6);
    g.fillStyle = '#dfe6ee'; g.fillRect(12, 44, 40, 4);
  }),
  lit: canvasTex(256, 256, (g) => {   // emissive: random lit windows (4x4 tiles per texture repeat)
    g.fillStyle = '#000'; g.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 16; i++) if (rnd(i * 3.7 + 1) > 0.45) { g.fillStyle = rnd(i) > 0.5 ? '#ffd58a' : '#ffe9b8'; g.fillRect((i % 4) * 64 + 16, Math.floor(i / 4) * 64 + 14, 32, 30); }
  }),
};
// uv for a BoxGeometry so the window tiles keep 3 m everywhere; top/bottom = plain wall
export function facadeUV(w, h, d, tile = 3) {
  return (k, u, v) => {
    const face = Math.floor(k / 4);   // px nx py ny pz nz
    if (face === 2 || face === 3) return [0.95, 0.95];
    const across = face < 2 ? d : w;
    return [u * across / tile, v * h / tile];
  };
}

// ---------- faces ----------
const faceCache = {};
export function faceTex(skin, expr = 'neutral', blink = false) {
  const key = skin + expr + blink;
  if (faceCache[key]) return faceCache[key];
  const t = canvasTex(256, 256, (g) => {
    g.fillStyle = skin; g.fillRect(0, 0, 256, 256);
    g.lineCap = 'round'; g.strokeStyle = '#1b1414'; g.fillStyle = '#1b1414';
    const ex = [88, 168], ey = 128;
    const big = expr === 'scared' || expr === 'awe';
    // brows
    g.lineWidth = 9;
    const brow = { neutral: [0, 0], worried: [10, -6], scared: [12, -14], determined: [-10, 2], smile: [0, -4], awe: [6, -16], angry: [-14, 4], sad: [12, -2] }[expr] || [0, 0];
    ex.forEach((cx, i) => {
      const dir = i === 0 ? 1 : -1, y = ey - 44 + brow[1];
      g.beginPath(); g.moveTo(cx - 22 * dir, y); g.lineTo(cx + 22 * dir, y - brow[0]); g.stroke();
    });
    // eyes
    for (const cx of ex) {
      if (blink) { g.lineWidth = 8; g.beginPath(); g.moveTo(cx - 16, ey + 2); g.lineTo(cx + 16, ey + 2); g.stroke(); continue; }
      if (expr === 'smile') { g.lineWidth = 9; g.beginPath(); g.arc(cx, ey + 10, 16, Math.PI * 1.1, Math.PI * 1.9); g.stroke(); continue; }
      if (big) { g.fillStyle = '#ffffff'; g.beginPath(); g.ellipse(cx, ey, 24, 28, 0, 0, 7); g.fill(); g.lineWidth = 4; g.stroke(); g.fillStyle = '#1b1414'; g.beginPath(); g.ellipse(cx, ey + 2, 10, 12, 0, 0, 7); g.fill(); continue; }
      g.fillStyle = '#1b1414'; g.beginPath(); g.ellipse(cx, ey, 15, 21, 0, 0, 7); g.fill();
      g.fillStyle = '#ffffff'; g.beginPath(); g.arc(cx + 5, ey - 8, 6, 0, 7); g.fill();
    }
    g.fillStyle = '#1b1414'; g.lineWidth = 7;
    // mouth
    const my = 196;
    if (expr === 'scared' || expr === 'awe') { g.beginPath(); g.ellipse(128, my, 16, expr === 'awe' ? 20 : 14, 0, 0, 7); g.fill(); }
    else if (expr === 'smile') { g.beginPath(); g.moveTo(98, my - 8); g.quadraticCurveTo(128, my + 26, 158, my - 8); g.closePath(); g.fill(); }
    else if (expr === 'worried' || expr === 'sad') { g.beginPath(); g.moveTo(108, my + 6); g.quadraticCurveTo(128, my - 8, 148, my + 6); g.stroke(); }
    else if (expr === 'determined' || expr === 'angry') { g.beginPath(); g.moveTo(108, my); g.lineTo(148, my); g.stroke(); }
    else { g.beginPath(); g.moveTo(110, my - 4); g.quadraticCurveTo(128, my + 8, 146, my - 4); g.stroke(); }
    g.fillStyle = 'rgba(230,110,110,0.25)'; g.beginPath(); g.arc(60, 172, 16, 0, 7); g.arc(196, 172, 16, 0, 7); g.fill();
  }, false);
  faceCache[key] = t;
  return t;
}

// ---------- block figure ----------
// o: { skin, shirt, pants, shoes, hair, hairStyle: 'cap'|'long'|'bald'|'spiky', extra: fn(fig) }
export function makeFigure(o = {}) {
  const c = { skin: '#e8b48a', shirt: '#2a9d8f', pants: '#2b3448', shoes: '#22252b', hair: '#2a1d16', hairStyle: 'cap', ...o };
  const fig = new THREE.Group(), parts = {};
  const M = (col) => mat(col);
  const add = (parent, w, h, d, x, y, z, m) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y, z); b.castShadow = b.receiveShadow = true; parent.add(b); return b; };
  const hips = new THREE.Group(); hips.position.y = 0.8; fig.add(hips);
  const torso = new THREE.Group(); hips.add(torso);
  add(torso, 0.9, 0.85, 0.45, 0, 0.425, 0, M(c.shirt));
  const head = new THREE.Group(); head.position.y = 0.85; torso.add(head);
  const skinM = M(c.skin), faceM = mat('#ffffff', { map: faceTex(c.skin) });
  const hb = new THREE.Mesh(new THREE.BoxGeometry(0.78, 0.78, 0.78), [skinM, skinM, skinM, skinM, faceM, skinM]);
  hb.position.y = 0.41; hb.castShadow = hb.receiveShadow = true; head.add(hb);
  const hairM = M(c.hair);
  if (c.hairStyle === 'cap' || c.hairStyle === 'spiky') {
    add(head, 0.84, 0.2, 0.84, 0, 0.84, 0, hairM); add(head, 0.84, 0.48, 0.16, 0, 0.6, -0.34, hairM);
    add(head, 0.84, 0.12, 0.12, 0, 0.7, 0.36, hairM);
    if (c.hairStyle === 'spiky') for (let i = 0; i < 4; i++) add(head, 0.18, 0.16, 0.5, -0.27 + i * 0.18, 0.98, 0.05 - (i % 2) * 0.12, hairM).rotation.x = -0.3;
  } else if (c.hairStyle === 'long') {
    add(head, 0.86, 0.2, 0.86, 0, 0.84, 0, hairM); add(head, 0.86, 0.85, 0.2, 0, 0.42, -0.35, hairM);
    add(head, 0.12, 0.7, 0.7, -0.42, 0.47, -0.04, hairM); add(head, 0.12, 0.7, 0.7, 0.42, 0.47, -0.04, hairM);
  } else if (c.hairStyle === 'white') {
    add(head, 0.12, 0.3, 0.6, -0.42, 0.55, -0.08, hairM); add(head, 0.12, 0.3, 0.6, 0.42, 0.55, -0.08, hairM); add(head, 0.84, 0.35, 0.14, 0, 0.55, -0.36, hairM);
  }
  const arms = [];
  for (const s of [-1, 1]) {
    const sh = new THREE.Group(); sh.position.set(s * 0.62, 0.78, 0); torso.add(sh);
    add(sh, 0.34, 0.6, 0.36, 0, -0.26, 0, M(c.sleeve || c.shirt));
    add(sh, 0.32, 0.24, 0.34, 0, -0.68, 0, skinM);
    const hand = new THREE.Group(); hand.position.set(0, -0.78, 0); sh.add(hand);
    arms.push({ sh, hand });
  }
  const legs = [];
  for (const s of [-1, 1]) {
    const hp = new THREE.Group(); hp.position.set(s * 0.23, 0, 0); hips.add(hp);
    add(hp, 0.42, 0.66, 0.42, 0, -0.33, 0, M(c.pants));
    add(hp, 0.44, 0.15, 0.52, 0, -0.725, 0.04, M(c.shoes));
    legs.push(hp);
  }
  Object.assign(parts, { hips, torso, head, faceM, arms, legs, skin: c.skin });
  fig.userData = parts;
  if (c.extra) c.extra(fig, { add, M });
  return fig;
}
// p: { pos, ry, armL:[x,z], armR:[x,z], legL, legR, head:[yaw,pitch], lean, expr, blink, scale, bob }
export function poseFigure(fig, p = {}) {
  const u = fig.userData;
  if (p.pos) fig.position.set(...p.pos);
  fig.rotation.y = p.ry || 0;
  fig.visible = p.visible !== false;
  fig.scale.setScalar(p.scale || 1);
  const aL = p.armL || [0, 0], aR = p.armR || [0, 0];
  u.arms[0].sh.rotation.set(-aL[0], 0, -(0.06 + aL[1]));
  u.arms[1].sh.rotation.set(-aR[0], 0, 0.06 + aR[1]);
  u.legs[0].rotation.x = -(p.legL || 0); u.legs[1].rotation.x = -(p.legR || 0);
  u.hips.position.y = 0.8 + (p.bob || 0);
  u.torso.rotation.set(p.lean || 0, p.twist || 0, 0);
  const h = p.head || [0, 0];
  u.head.rotation.set(-h[1], h[0], h[2] || 0);
  u.faceM.map = faceTex(u.skin, p.expr || 'neutral', !!p.blink);
}
// standard life: breathing bob, blink every ~3 s (seeded), walk cycle
export const blinkAt = (f, seed = 0) => ((f + Math.floor(rnd(seed) * 90)) % 97) < 4;
export const idle = (f, seed = 0) => ({ bob: 0.015 * Math.sin(f * 0.09 + seed), armL: [0.03 * Math.sin(f * 0.07 + seed), 0], armR: [0.03 * Math.sin(f * 0.07 + seed + 1), 0], head: [0.06 * Math.sin(f * 0.023 + seed), 0.03 * Math.sin(f * 0.05 + seed)] });
export function walk(f, speed = 0.22, seed = 0) {
  const s = Math.sin(f * speed + seed);
  return { legL: 0.6 * s, legR: -0.6 * s, armL: [-0.5 * s, 0], armR: [0.5 * s, 0], bob: 0.05 * Math.abs(Math.cos(f * speed + seed)) };
}

// ---------- the giant (shaggy black block creature, glowing eyes, mouth full of light) ----------
// built 10 m tall, then scaled. Faces +z. Hip pivot at y = 4.
export function makeGiant(scale = 5.5) {
  const g = new THREE.Group(), u = {};
  const furM = mat('#ffffff', { vertexColors: true, roughness: 1 });
  const fur = (w, h, d, x, y, z, seed, dens = 1) => {   // a box with strands sticking out of it
    const b = new Batch();
    b.box(w, h, d, x, y, z, '#15151b');
    const n = Math.floor((w * h + h * d + w * d) * 14 * dens);
    for (let i = 0; i < n; i++) {
      const r1 = rnd(seed + i * 1.3), r2 = rnd(seed + i * 2.1), r3 = rnd(seed + i * 3.7), side = Math.floor(rnd(seed + i * 5.3) * 4);
      const yy = y - h / 2 + r1 * h, L = 0.25 + r2 * 0.45, col = r3 > 0.5 ? '#1d1d25' : '#0e0e12';
      let px = x, pz = z, ry = 0;
      if (side === 0) { px = x + w / 2; pz = z + (r2 - 0.5) * d; ry = 0; }
      if (side === 1) { px = x - w / 2; pz = z + (r2 - 0.5) * d; ry = Math.PI; }
      if (side === 2) { pz = z + d / 2; px = x + (r2 - 0.5) * w; ry = -Math.PI / 2; }
      if (side === 3) { pz = z - d / 2; px = x + (r2 - 0.5) * w; ry = Math.PI / 2; }
      const m = new THREE.Matrix4().compose(new THREE.Vector3(px, yy, pz),
        new THREE.Quaternion().setFromEuler(new THREE.Euler(0, ry, -0.9 - r3 * 0.5, 'YXZ')), new THREE.Vector3(1, 1, 1));
      b.add(new THREE.BoxGeometry(L, 0.08, 0.08).translate(L / 2, 0, 0), m, col);
    }
    return b.build(furM);
  };
  const hips = new THREE.Group(); hips.position.y = 4; g.add(hips);
  const legs = [];
  for (const s of [-1, 1]) { const l = new THREE.Group(); l.position.set(s * 0.7, 0, 0); l.add(fur(1.0, 4, 1.0, 0, -2, 0, 11 + s)); hips.add(l); legs.push(l); }
  const torso = new THREE.Group(); hips.add(torso);
  torso.add(fur(2.2, 3.4, 1.3, 0, 1.7, 0, 21, 1.2));
  const arms = [];
  for (const s of [-1, 1]) {
    const sh = new THREE.Group(); sh.position.set(s * 1.5, 3.1, 0); torso.add(sh);
    sh.add(fur(0.7, 5.2, 0.7, 0, -2.5, 0, 31 + s));
    const fingers = new Batch();
    for (let i = 0; i < 4; i++) fingers.box(0.12, 0.9, 0.12, (i - 1.5) * 0.16, -5.5, 0.05 * (i % 2), '#101014', 0, null, 0.15 * (i - 1.5) * 0.3);
    sh.add(fingers.build(furM));
    arms.push(sh);
  }
  const head = new THREE.Group(); head.position.y = 3.4; torso.add(head);
  head.add(fur(1.7, 1.1, 1.5, 0, 1.25, 0, 41, 0.5));
  // horns
  const hb = new Batch(); hb.box(0.18, 0.7, 0.18, -0.6, 2.0, 0, '#0c0c10', 0, null, 0, 0.35); hb.box(0.18, 0.7, 0.18, 0.6, 2.0, 0, '#0c0c10', 0, null, 0, -0.35);
  head.add(hb.build(furM));
  const eyeM = new THREE.MeshBasicMaterial({ color: '#eaf6ff', fog: false });
  const eyes = [];
  for (const s of [-1, 1]) { const e = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.22, 0.1), eyeM); e.position.set(s * 0.4, 1.36, 0.95); head.add(e); eyes.push(e); }
  const glow = new THREE.MeshBasicMaterial({ color: '#ffcf7a', fog: false });
  const inner = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.62, 0.5), glow); inner.position.set(0, 0.42, 0.42); head.add(inner);
  const teeth = new Batch();
  for (let i = 0; i < 9; i++) teeth.box(0.1, 0.16, 0.08, -0.6 + i * 0.15, 0.62, 0.74, '#f4efe2', 0, null, 0, 0, Math.PI / 4);
  head.add(teeth.build(mat('#ffffff', { vertexColors: true }), false));
  const jaw = new THREE.Group(); jaw.position.set(0, 0.7, -0.6); head.add(jaw);
  jaw.add(fur(1.6, 0.6, 1.45, 0, -0.32, 0.62, 51, 0.4));
  const jt = new Batch(); for (let i = 0; i < 8; i++) jt.box(0.1, 0.14, 0.08, -0.52 + i * 0.15, -0.01, 1.3, '#f4efe2', 0, null, 0, 0, Math.PI / 4);
  jaw.add(jt.build(mat('#ffffff', { vertexColors: true }), false));
  const light = new THREE.PointLight('#ffb35c', 0, 45, 1.2); light.position.set(0, 0.5, 1.6); head.add(light);
  g.scale.setScalar(scale);
  g.traverse((o) => { if (o.isMesh) { o.castShadow = true; } });
  Object.assign(u, { hips, torso, head, jaw, arms, legs, eyes, inner, light, scale });
  g.userData = u;
  return g;
}
// p: { pos, ry, lean (rad, forward), head:[yaw,pitch], jaw 0..1, armL:[x,z], armR, eyes: 1 normal | <1 squint (happy/sad), glow }
export function poseGiant(g, p = {}) {
  const u = g.userData;
  if (p.pos) g.position.set(...p.pos);
  g.rotation.y = p.ry || 0; g.visible = p.visible !== false;
  u.torso.rotation.set(p.lean || 0, p.twist || 0, 0);
  const h = p.head || [0, 0]; u.head.rotation.set(-h[1], h[0], h[2] || 0);
  u.jaw.rotation.x = (p.jaw || 0) * 0.55;
  const aL = p.armL || [0, 0], aR = p.armR || [0, 0];
  u.arms[0].rotation.set(-aL[0], 0, -(0.08 + aL[1])); u.arms[1].rotation.set(-aR[0], 0, 0.08 + aR[1]);
  u.legs[0].rotation.x = -(p.legL || 0); u.legs[1].rotation.x = -(p.legR || 0);
  const e = p.eyes ?? 1;
  for (const eye of u.eyes) { eye.scale.set(1, Math.max(0.15, e), 1); eye.position.y = 1.36; }
  u.inner.visible = (p.jaw || 0) > 0.02;
  u.light.intensity = (p.jaw || 0) * (p.glow ?? 1) * 60;
}

// ---------- tower: floors x 2x2 blocks; floors can be bitten (quarters) and grow back ----------
export function makeTower(o = {}) {
  const c = { floors: 12, h: 3, w: 9, color: '#dfe7ef', base: '#c7d2de', ...o };
  const t = new THREE.Group(), floors = [];
  const fm = mat(c.color, { map: WIN.map, emissive: '#ffd58a', emissiveMap: WIN.lit, emissiveIntensity: 0 });
  const q = c.w / 2;
  for (let i = 0; i < c.floors; i++) {
    const fl = new THREE.Group(); fl.position.y = i * c.h; t.add(fl);
    const quads = [];
    for (let k = 0; k < 4; k++) {
      const g = new THREE.BoxGeometry(q, c.h, q), uv = facadeUV(q, c.h, q), a = g.attributes.uv;
      for (let j = 0; j < a.count; j++) { const [uu, vv] = uv(j, a.getX(j), a.getY(j)); a.setXY(j, uu + (k % 2) * 1.5, vv); }
      const m = new THREE.Mesh(g, fm); m.position.set((k % 2 ? 1 : -1) * q / 2, c.h / 2, (k < 2 ? 1 : -1) * q / 2);
      m.castShadow = m.receiveShadow = true; fl.add(m); quads.push(m);
    }
    const ledge = new THREE.Mesh(new THREE.BoxGeometry(c.w + 0.3, 0.25, c.w + 0.3), mat(c.base)); ledge.position.y = 0.12; ledge.receiveShadow = true; fl.add(ledge);
    floors.push({ g: fl, quads });
  }
  const roof = new THREE.Group(); t.add(roof);
  const rq = [], hw = (c.w + 0.4) / 2;
  for (let k = 0; k < 4; k++) {   // one roof corner per floor quarter, so a bite takes the roof corner too
    const sx = k % 2 ? 1 : -1, sz = k < 2 ? 1 : -1, rb = new Batch();
    rb.box(hw, 0.4, hw, sx * hw / 2, 0.2, sz * hw / 2, '#c7d2de');
    rb.box(hw, 0.6, 0.2, sx * hw / 2, 0.7, sz * (hw - 0.1), '#b8c4d2');
    rb.box(0.2, 0.6, hw, sx * (hw - 0.1), 0.7, sz * hw / 2, '#b8c4d2');
    if (k === 2) rb.box(1.6, 1.2, 1.6, -2.4, 1.0, -2.4, '#9aa8b8');
    if (k === 3) rb.box(1.2, 0.8, 2.4, 2.6, 0.8, -2.2, '#a9b4c0');
    const m = rb.build(mat('#ffffff', { vertexColors: true })); roof.add(m); rq.push(m);
  }
  t.userData = { floors, roof, rq, fm, h: c.h, w: c.w };
  return t;
}
// floors: visible floor count (fractional = the top one growing); bitten: quarters missing from the top floor (0..4)
export function setTower(t, floors, bitten = 0, biteOrder = [0, 2, 1, 3]) {
  const u = t.userData, n = Math.ceil(floors), frac = floors - Math.floor(floors);
  u.floors.forEach((fl, i) => {
    fl.g.visible = i < n;
    fl.g.scale.y = i === n - 1 && frac > 0 ? back(frac, 2.2) : 1;
    fl.quads.forEach((q) => { q.visible = true; });
  });
  const top = u.floors[n - 1];
  u.rq.forEach((q) => { q.visible = true; });
  if (top) for (let k = 0; k < Math.min(4, bitten); k++) { top.quads[biteOrder[k]].visible = false; u.rq[biteOrder[k]].visible = false; }
  u.roof.position.y = (Math.floor(floors) + (frac > 0 ? back(frac, 2.2) : 0)) * u.h;
  return u.roof.position.y;   // roof surface: + 0.4
}

// ---------- the toy town ----------
// returns a group; buildings within `clear` m of `centre` are skipped (plaza)
export function makeTown(o = {}) {
  const c = { size: 220, block: 14, clear: 20, seed: 7, ...o };
  const grp = new THREE.Group();
  const facade = new Batch(), plain = new Batch(), trees = new Batch();
  const cols = ['#f4f1ea', '#e9eef4', '#dfe8f0', '#f2e6dc', '#e6e9ee', '#f6efe1', '#dde6e9', '#efe4e8'];
  const houseCols = ['#f0d9c4', '#d7e4f0', '#f3e5b5', '#e4d0e0', '#d5e8d4'], roofCols = ['#c9604f', '#7d8ea8', '#a35d4a', '#5f6f8a'];
  for (let gx = -c.size; gx <= c.size; gx += c.block) for (let gz = -c.size; gz <= c.size; gz += c.block) {
    const r = Math.hypot(gx, gz), s = gx * 13.1 + gz * 7.7 + c.seed;
    if (r < c.clear || r > c.size) continue;
    const inner = r < c.size * 0.55;
    for (let k = 0; k < (inner ? 1 : 2); k++) {
      const ox = inner ? 0 : (k ? 3 : -3), oz = inner ? 0 : (k ? -2.5 : 2.5);
      if (inner) {
        const w = 6 + rnd(s) * 4, d = 6 + rnd(s + 1) * 4;
        const hh = (2 + Math.floor(rnd(s + 2) * 3.99 * (1.15 - r / c.size)) + (rnd(s + 9) > 0.88 ? 2 : 0)) * 3;
        facade.box(w, hh, d, gx, hh / 2, gz, cols[Math.floor(rnd(s + 3) * cols.length)], 0, facadeUV(w, hh, d));
        plain.box(w + 0.3, 0.3, d + 0.3, gx, hh + 0.15, gz, '#c3ccd6');
        if (rnd(s + 4) > 0.6) plain.box(1.4, 1, 1.4, gx + (rnd(s + 5) - 0.5) * (w - 2), hh + 0.8, gz + (rnd(s + 6) - 0.5) * (d - 2), '#a9b4c0');
      } else {
        if (rnd(s + k * 5) > 0.82) continue;
        const w = 4 + rnd(s + k) * 1.5, d = 4 + rnd(s + k + 1) * 1.5, h = 3, ry = 0;
        facade.box(w, h, d, gx + ox, h / 2, gz + oz, houseCols[Math.floor(rnd(s + k + 2) * houseCols.length)], ry, facadeUV(w, h, d));
        const roof = new THREE.CylinderGeometry(0.01, w * 0.75, 2, 4, 1); roof.rotateY(Math.PI / 4);
        const m = new THREE.Matrix4().compose(new THREE.Vector3(gx + ox, h + 1, gz + oz), new THREE.Quaternion(), new THREE.Vector3(1, 1, d / w));
        plain.add(roof, m, roofCols[Math.floor(rnd(s + k + 3) * roofCols.length)]);
      }
    }
    // trees along the streets
    if (rnd(s + 7) > 0.35) for (let k = 0; k < 2; k++) {
      const tx = gx + c.block / 2 - 0.2 + (k ? 0 : -4), tz = gz + (rnd(s + k) - 0.5) * 8;
      trees.box(0.4, 1.4, 0.4, tx, 0.7, tz, '#7a5a3a');
      trees.box(2, 2, 2, tx, 2.2, tz, rnd(s + k + 8) > 0.5 ? '#5f9e4f' : '#76b35a');
    }
  }
  grp.add(facade.build(mat('#ffffff', { vertexColors: true, map: WIN.map, emissive: '#ffd58a', emissiveMap: WIN.lit, emissiveIntensity: 0 })));
  grp.add(plain.build(mat('#ffffff', { vertexColors: true })));
  grp.add(trees.build(mat('#ffffff', { vertexColors: true })));
  grp.userData.facadeMat = grp.children[0].material;
  // ground: grass, a grid of roads, the plaza
  const gb = new Batch();
  gb.box(3000, 0.2, 3000, 0, -0.1, 0, '#8fbf6a');
  for (let x = -c.size - c.block / 2; x <= c.size + c.block; x += c.block) { gb.box(4, 0.04, c.size * 2 + c.block, x, 0.02, 0, '#9aa1aa'); gb.box(c.size * 2 + c.block, 0.04, 4, 0, 0.021, x, '#9aa1aa'); }
  gb.box(c.clear * 2 - 4, 0.05, c.clear * 2 - 4, 0, 0.025, 0, '#8fbf6a');
  gb.box(30, 0.06, 30, 0, 0.03, 0, '#d9d4c8');
  gb.box(4, 0.06, c.clear * 2, 0, 0.03, 0, '#d9d4c8'); gb.box(c.clear * 2, 0.06, 4, 0, 0.03, 0, '#d9d4c8');
  const pt = new Batch();   // park trees around the plaza
  for (let i = 0; i < 26; i++) {
    const a = rnd(i * 4.1 + c.seed) * Math.PI * 2, rr = 19 + rnd(i * 2.3) * (c.clear - 24), x = Math.cos(a) * rr, z = Math.sin(a) * rr;
    if (Math.abs(x) < 4 || Math.abs(z) < 4) continue;
    pt.box(0.5, 1.6, 0.5, x, 0.8, z, '#7a5a3a'); pt.box(2.6, 2.6, 2.6, x, 2.8, z, rnd(i) > 0.5 ? '#5f9e4f' : '#76b35a');
  }
  grp.add(pt.build(mat('#ffffff', { vertexColors: true })));
  const ground = gb.build(mat('#ffffff', { vertexColors: true }), false); grp.add(ground);
  return grp;
}

// distant low-poly mountains + flat-shaded clouds
export function makeMountains(r = 750, n = 22, seed = 3) {
  const b = new Batch();
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + rnd(seed + i) * 0.2, rr = r + rnd(seed + i + 1) * 200, h = 120 + rnd(seed + i + 2) * 160, w = 120 + rnd(seed + i + 3) * 120;
    const cone = new THREE.ConeGeometry(w, h, 5, 1);
    b.add(cone, new THREE.Matrix4().makeTranslation(Math.cos(a) * rr, h / 2 - 5, Math.sin(a) * rr), rnd(seed + i + 4) > 0.5 ? '#9aa9bd' : '#8c9cb3');
    const cap = new THREE.ConeGeometry(w * 0.28, h * 0.28, 5, 1);
    b.add(cap, new THREE.Matrix4().makeTranslation(Math.cos(a) * rr, h - 5 - h * 0.14 + 0.5, Math.sin(a) * rr), '#eef2f7');
  }
  return b.build(mat('#ffffff', { vertexColors: true }), false);
}
export function makeCloud(seed = 1, w = 30) {
  const b = new Batch();
  for (let i = 0; i < 6; i++) {
    const s = w * (0.25 + rnd(seed + i) * 0.25);
    const g = new THREE.IcosahedronGeometry(s, 0);
    b.add(g, new THREE.Matrix4().compose(new THREE.Vector3((i - 2.5) * w * 0.18, rnd(seed + i + 2) * s * 0.3, rnd(seed + i + 3) * w * 0.2), new THREE.Quaternion(), new THREE.Vector3(1, 0.6, 0.8)), '#ffffff');
  }
  const m = b.build(mat('#ffffff', { vertexColors: true, roughness: 1 }), false);
  m.castShadow = false;
  return m;
}

// ---------- props ----------
export function makeSandwich() {
  const b = new Batch();
  b.box(0.5, 0.08, 0.5, 0, 0.04, 0, '#e9c27a'); b.box(0.54, 0.04, 0.54, 0, 0.1, 0, '#6fbf4a');
  b.box(0.5, 0.05, 0.5, 0, 0.145, 0, '#e58a8a'); b.box(0.52, 0.03, 0.52, 0, 0.185, 0, '#f2cf4a');
  b.box(0.5, 0.08, 0.5, 0, 0.24, 0, '#e9c27a');
  return b.build(mat('#ffffff', { vertexColors: true }));
}
export function makePlate(food = '#d9643f') {
  const b = new Batch();
  b.box(0.7, 0.05, 0.7, 0, 0.025, 0, '#f4f4f4'); b.box(0.45, 0.22, 0.45, 0, 0.16, 0, food); b.box(0.3, 0.1, 0.3, 0.05, 0.31, 0, '#f6e6a0');
  return b.build(mat('#ffffff', { vertexColors: true }));
}
export function makePodium() {
  const b = new Batch();
  b.box(1.3, 1.3, 0.8, 0, 0.65, 0, '#8a5a3a'); b.box(1.45, 0.1, 0.95, 0, 1.33, 0, '#6e4630'); b.box(0.7, 0.5, 0.05, 0, 0.8, 0.42, '#d9b45a');
  b.box(0.05, 0.4, 0.05, 0.5, 1.55, 0.25, '#333333', 0, null, -0.4); b.box(0.12, 0.12, 0.16, 0.5, 1.74, 0.34, '#222222');
  return b.build(mat('#ffffff', { vertexColors: true }));
}
// flashlight (in a hand group) with a soft additive beam and a real spot light
export function makeFlashlight() {
  const g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.14, 0.5), mat('#e3b23c')); body.position.z = 0.2; g.add(body);
  const beamM = new THREE.MeshBasicMaterial({ color: '#fff2b8', transparent: true, opacity: 0.16, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false });
  const beam = new THREE.Mesh(new THREE.ConeGeometry(2.2, 14, 16, 1, true), beamM); beam.rotation.x = -Math.PI / 2; beam.position.z = 0.45 + 7; g.add(beam);
  const spot = new THREE.SpotLight('#fff1c4', 60, 40, 0.32, 0.5, 1.2); spot.position.z = 0.45; const tgt = new THREE.Object3D(); tgt.position.z = 10; g.add(tgt); spot.target = tgt; g.add(spot);
  g.userData = { beam, spot };
  return g;
}
// falling chunks (bite debris): n blocks from `o`, t = frames since the bite
export function makeDebris(n = 14, color = '#dfe7ef') {
  const g = new THREE.Group();
  for (let i = 0; i < n; i++) { const m = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), mat(i % 3 ? color : '#b9c4d0')); m.castShadow = true; g.add(m); }
  return g;
}
export function setDebris(g, o, t, scale = 1) {
  g.visible = t >= 0 && t < 70;
  g.children.forEach((m, i) => {
    const v = [(rnd(i) - 0.5) * 0.4, 0.15 + rnd(i + 3) * 0.25, 0.1 + rnd(i + 7) * 0.4];
    m.position.set(o[0] + v[0] * t * scale, o[1] + (v[1] * t - 0.012 * t * t) * scale, o[2] + v[2] * t * scale);
    m.scale.setScalar((0.25 + rnd(i + 9) * 0.6) * scale);
    m.rotation.set(t * 0.2 * rnd(i), t * 0.15, 0);
  });
}
// wind leaves: a box of little green squares blowing past `o`
export function makeLeaves(n = 40) {
  const g = new THREE.Group();
  for (let i = 0; i < n; i++) { const m = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.02, 0.12), mat(i % 2 ? '#6fb04f' : '#c9b04a')); g.add(m); }
  return g;
}
export function setLeaves(g, o, f, span = 10) {
  g.children.forEach((m, i) => {
    const k = (f * (0.12 + rnd(i) * 0.08) + rnd(i + 1) * span) % span;
    m.position.set(o[0] - span / 2 + k, o[1] + rnd(i + 2) * 3 + 0.3 * Math.sin(f * 0.2 + i), o[2] + (rnd(i + 3) - 0.5) * 4);
    m.rotation.set(f * 0.3 + i, f * 0.2, i);
  });
}
export { THREE, D };
