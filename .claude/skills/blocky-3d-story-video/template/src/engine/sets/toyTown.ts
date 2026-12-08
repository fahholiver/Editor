// @ts-nocheck
// SET toyTown + the pieces the "giant over the toy town" style needs (ported from the owner's daily/studio/kits/blocky):
//   buildToyTown  - white cube city on a grass plain, park plaza in the middle, low-poly mountains, flat clouds
//   makeTower     - a floor-by-floor tower (2 x 2 blocks a floor) whose top floor can be bitten and can grow back
//   makeGiant     - a shaggy black block creature, glowing eyes, a jaw that opens on a mouth full of light
// Built in metres (a block figure of the kit was 2.45 m) and scaled by M = 5.2 / 2.45 to studs.
// `y` moves everything down so a shot can stand its actors on the tower roof (actors always stand on y = 0).
// Pure functions of the frame: no Math.random, no state between frames.
import * as THREE from "three";
import { landmark } from "./places";

export const M = 5.2 / 2.45;
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
export const rnd = (s) => { const x = Math.sin(s * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
const back = (t, s = 1.8) => { const u = t - 1; return 1 + u * u * ((s + 1) * u + s); };
export const mat = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.85, metalness: 0, flatShading: true, ...o });

export class Batch {
  p = []; n = []; u = []; c = []; i = []; v = 0;
  add(g, m, color, uvf?) {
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
  /** append an already coloured, already placed geometry (keeps its per-vertex colours) */
  addColored(geo, col) {
    const pos = geo.attributes.position, nor = geo.attributes.normal, uv = geo.attributes.uv;
    for (let k = 0; k < pos.count; k++) {
      this.p.push(pos.getX(k), pos.getY(k), pos.getZ(k)); this.n.push(nor.getX(k), nor.getY(k), nor.getZ(k));
      this.u.push(uv ? uv.getX(k) : 0, uv ? uv.getY(k) : 0); this.c.push(col.getX(k), col.getY(k), col.getZ(k));
    }
    for (let k = 0; k < geo.index.count; k++) this.i.push(geo.index.getX(k) + this.v);
    this.v += pos.count;
  }
  box(w, h, d, x, y, z, color, ry = 0, uvf = null, rx = 0, rz = 0) {
    const m = new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(1, 1, 1));
    this.add(new THREE.BoxGeometry(w, h, d), m, color, uvf);
  }
  build(material, shadows = true) {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute("normal", new THREE.Float32BufferAttribute(this.n, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(this.u, 2));
    g.setAttribute("color", new THREE.Float32BufferAttribute(this.c, 3));
    g.setIndex(this.i);
    const m = new THREE.Mesh(g, material);
    m.castShadow = shadows; m.receiveShadow = true;
    return m;
  }
}

export function canvasTex(w, h, draw) {
  const c = document.createElement("canvas"); c.width = w; c.height = h;
  draw(c.getContext("2d"));
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4;
  return t;
}
let WIN = null;
const win = () => WIN ?? (WIN = {
  map: canvasTex(64, 64, (g) => {
    g.fillStyle = "#ffffff"; g.fillRect(0, 0, 64, 64);
    g.fillStyle = "#8aa4bf"; g.fillRect(16, 14, 32, 30); g.fillStyle = "#b9cde0"; g.fillRect(16, 14, 32, 6);
    g.fillStyle = "#dfe6ee"; g.fillRect(12, 44, 40, 4);
  }),
  lit: canvasTex(256, 256, (g) => {
    g.fillStyle = "#000"; g.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 16; i++) if (rnd(i * 3.7 + 1) > 0.45) { g.fillStyle = rnd(i) > 0.5 ? "#ffd58a" : "#ffe9b8"; g.fillRect((i % 4) * 64 + 16, Math.floor(i / 4) * 64 + 14, 32, 30); }
  }),
});
const facadeUV = (w, h, d, tile = 3) => (k, u, v) => {
  const face = Math.floor(k / 4);
  if (face === 2 || face === 3) return [0.95, 0.95];
  return [u * (face < 2 ? d : w) / tile, v * h / tile];
};
const facadeMat = (lit) => mat("#ffffff", { vertexColors: true, map: win().map, emissive: "#ffd58a", emissiveMap: win().lit, emissiveIntensity: lit });

export type ToyTownParams = { y: number; size: number; block: number; clear: number; seed: number; lit: number; grass: string; mountains: boolean; clouds: number; landmarks: boolean | string[] };
export const TOY_TOWN_DEFAULTS: ToyTownParams = { y: 0, size: 260, block: 14, clear: 52, seed: 7, lit: 0, grass: "#8fbf6a", mountains: true, clouds: 7, landmarks: true };
// the ring of landmarks around the plaza (owner 2026-12-08), clockwise from the right of the camera's default view (+X):
// angle in degrees around the plaza centre (0 = +X, 90 = +Z toward the camera); every front faces the plaza
export const LANDMARKS: [string, number][] = [["supermarket", 22], ["school", 67], ["hospital", 112], ["police", 157], ["fireStation", 202],
  ["bank", 247], ["cafe", 292], ["gasStation", 337]];

export const buildToyTown = (scene: THREE.Scene, p: ToyTownParams) => {
  const grp = new THREE.Group(); grp.scale.setScalar(M); grp.position.y = p.y; scene.add(grp);
  const facade = new Batch(), plain = new Batch(), trees = new Batch();
  const cols = ["#f4f1ea", "#e9eef4", "#dfe8f0", "#f2e6dc", "#e6e9ee", "#f6efe1", "#dde6e9", "#efe4e8"];
  const houseCols = ["#f0d9c4", "#d7e4f0", "#f3e5b5", "#e4d0e0", "#d5e8d4"], roofCols = ["#c9604f", "#7d8ea8", "#a35d4a", "#5f6f8a"];
  const lmR = p.clear + 19, lms = !p.landmarks ? [] : LANDMARKS.filter(([k]) => p.landmarks === true || (p.landmarks as string[]).includes(k))
    .map(([k, a]) => ({ k, x: Math.cos((a * Math.PI) / 180) * lmR, z: Math.sin((a * Math.PI) / 180) * lmR }));
  for (const l of lms) {   // built in studs, scaled to about 78 % in this town's metres; front toward the plaza
    const m = landmark(l.k as any, p.seed); m.scale.setScalar(0.78 / M); m.position.set(l.x, 0, l.z); m.rotation.y = Math.atan2(-l.x, -l.z);
    m.userData.glass.material.emissiveIntensity = p.lit * 0.6; grp.add(m);
  }
  for (let gx = -p.size; gx <= p.size; gx += p.block) for (let gz = -p.size; gz <= p.size; gz += p.block) {
    const r = Math.hypot(gx, gz), s = gx * 13.1 + gz * 7.7 + p.seed;
    if (r < p.clear || r > p.size) continue;
    if (lms.some((l) => Math.hypot(gx - l.x, gz - l.z) < 21)) continue;
    const inner = r < p.size * 0.55;
    for (let k = 0; k < (inner ? 1 : 2); k++) {
      const ox = inner ? 0 : (k ? 3 : -3), oz = inner ? 0 : (k ? -2.5 : 2.5);
      if (inner) {
        const w = 6 + rnd(s) * 4, d = 6 + rnd(s + 1) * 4;
        const hh = (2 + Math.floor(rnd(s + 2) * 3.99 * (1.15 - r / p.size)) + (rnd(s + 9) > 0.88 ? 2 : 0)) * 3;
        facade.box(w, hh, d, gx, hh / 2, gz, cols[Math.floor(rnd(s + 3) * cols.length)], 0, facadeUV(w, hh, d));
        plain.box(w + 0.3, 0.3, d + 0.3, gx, hh + 0.15, gz, "#c3ccd6");
        if (rnd(s + 4) > 0.6) plain.box(1.4, 1, 1.4, gx + (rnd(s + 5) - 0.5) * (w - 2), hh + 0.8, gz + (rnd(s + 6) - 0.5) * (d - 2), "#a9b4c0");
      } else {
        if (rnd(s + k * 5) > 0.82) continue;
        const w = 4 + rnd(s + k) * 1.5, d = 4 + rnd(s + k + 1) * 1.5, h = 3;
        facade.box(w, h, d, gx + ox, h / 2, gz + oz, houseCols[Math.floor(rnd(s + k + 2) * houseCols.length)], 0, facadeUV(w, h, d));
        const roof = new THREE.CylinderGeometry(0.01, w * 0.75, 2, 4, 1); roof.rotateY(Math.PI / 4);
        plain.add(roof, new THREE.Matrix4().compose(new THREE.Vector3(gx + ox, h + 1, gz + oz), new THREE.Quaternion(), new THREE.Vector3(1, 1, d / w)), roofCols[Math.floor(rnd(s + k + 3) * roofCols.length)]);
      }
    }
    if (rnd(s + 7) > 0.35) for (let k = 0; k < 2; k++) {
      const tx = gx + p.block / 2 - 0.2 + (k ? 0 : -4), tz = gz + (rnd(s + k) - 0.5) * 8;
      trees.box(0.4, 1.4, 0.4, tx, 0.7, tz, "#7a5a3a"); trees.box(2, 2, 2, tx, 2.2, tz, rnd(s + k + 8) > 0.5 ? "#5f9e4f" : "#76b35a");
    }
  }
  for (let i = 0; i < 26; i++) {   // park trees around the plaza
    const a = rnd(i * 4.1 + p.seed) * Math.PI * 2, rr = 19 + rnd(i * 2.3) * (p.clear - 24), x = Math.cos(a) * rr, z = Math.sin(a) * rr;
    if (Math.abs(x) < 6 || Math.abs(z) < 6) continue;
    trees.box(0.5, 1.6, 0.5, x, 0.8, z, "#7a5a3a"); trees.box(2.6, 2.6, 2.6, x, 2.8, z, rnd(i) > 0.5 ? "#5f9e4f" : "#76b35a");
  }
  grp.add(facade.build(facadeMat(p.lit)));
  grp.add(plain.build(mat("#ffffff", { vertexColors: true })));
  grp.add(trees.build(mat("#ffffff", { vertexColors: true })));
  const gb = new Batch();
  gb.box(3000, 0.2, 3000, 0, -0.1, 0, p.grass);
  for (let x = -p.size - p.block / 2; x <= p.size + p.block; x += p.block) { gb.box(4, 0.04, p.size * 2 + p.block, x, 0.02, 0, "#9aa1aa"); gb.box(p.size * 2 + p.block, 0.04, 4, 0, 0.021, x, "#9aa1aa"); }
  gb.box(30, 0.06, 30, 0, 0.03, 0, "#d9d4c8"); gb.box(4, 0.06, p.clear * 2, 0, 0.03, 0, "#d9d4c8"); gb.box(p.clear * 2, 0.06, 4, 0, 0.03, 0, "#d9d4c8");
  grp.add(gb.build(mat("#ffffff", { vertexColors: true }), false));
  if (p.mountains) {
    const b = new Batch();
    for (let i = 0; i < 22; i++) {
      const a = (i / 22) * Math.PI * 2 + rnd(3 + i) * 0.2, rr = 750 + rnd(4 + i) * 200, h = 120 + rnd(5 + i) * 160, w = 120 + rnd(6 + i) * 120;
      b.add(new THREE.ConeGeometry(w, h, 5, 1), new THREE.Matrix4().makeTranslation(Math.cos(a) * rr, h / 2 - 5, Math.sin(a) * rr), rnd(7 + i) > 0.5 ? "#9aa9bd" : "#8c9cb3");
      b.add(new THREE.ConeGeometry(w * 0.28, h * 0.28, 5, 1), new THREE.Matrix4().makeTranslation(Math.cos(a) * rr, h - 5 - h * 0.14 + 0.5, Math.sin(a) * rr), "#eef2f7");
    }
    grp.add(b.build(mat("#ffffff", { vertexColors: true }), false));
  }
  for (let c = 0; c < p.clouds; c++) {
    const b = new Batch(), w = 70 + rnd(c) * 40;
    for (let i = 0; i < 6; i++) {
      const s = w * (0.25 + rnd(c * 9 + i) * 0.25);
      b.add(new THREE.IcosahedronGeometry(s, 0), new THREE.Matrix4().compose(new THREE.Vector3((i - 2.5) * w * 0.18, rnd(c * 9 + i + 2) * s * 0.3, rnd(c * 9 + i + 3) * w * 0.2), new THREE.Quaternion(), new THREE.Vector3(1, 0.6, 0.8)), "#ffffff");
    }
    const m = b.build(mat("#ffffff", { vertexColors: true, roughness: 1 }), false); m.castShadow = false;
    m.position.set(-500 + c * 170, 230 + (c % 3) * 30, -700 - (c % 2) * 150); grp.add(m);
  }
};

// ---------------------------------------------------------------- tower
export function makeTower(o = {}) {
  const c = { floors: 12, h: 3, w: 9, color: "#dfe7ef", base: "#c7d2de", lit: 0, ...o };
  const t = new THREE.Group(), floors = [];
  const fm = mat(c.color, { map: win().map, emissive: "#ffd58a", emissiveMap: win().lit, emissiveIntensity: c.lit });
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
  for (let k = 0; k < 4; k++) {
    const sx = k % 2 ? 1 : -1, sz = k < 2 ? 1 : -1, rb = new Batch();
    rb.box(hw, 0.4, hw, sx * hw / 2, 0.2, sz * hw / 2, "#c7d2de");
    rb.box(hw, 0.5, 0.15, sx * hw / 2, 0.65, sz * (hw - 0.075), "#b8c4d2");
    rb.box(0.15, 0.5, hw, sx * (hw - 0.075), 0.65, sz * hw / 2, "#b8c4d2");
    if (k === 2) rb.box(1.6, 1.2, 1.6, -2.6, 1.0, -2.6, "#9aa8b8");
    const m = rb.build(mat("#ffffff", { vertexColors: true })); roof.add(m); rq.push(m);
  }
  t.userData = { floors, roof, rq, h: c.h };
  return t;
}
/** floors: visible floors (a fraction = the top one growing back); bitten: quarters missing from the top floor */
export function setTower(t, floors, bitten = 0, order = [2, 0, 1, 3]) {
  const u = t.userData, n = Math.ceil(floors - 1e-6), frac = floors - Math.floor(floors);
  u.floors.forEach((fl, i) => { fl.g.visible = i < n; fl.g.scale.y = i === n - 1 && frac > 1e-6 ? Math.max(0.001, back(frac, 2.2)) : 1; fl.quads.forEach((q) => { q.visible = true; }); });
  u.rq.forEach((q) => { q.visible = true; });
  const top = u.floors[n - 1];
  if (top) for (let k = 0; k < Math.min(4, bitten); k++) { top.quads[order[k]].visible = false; u.rq[order[k]].visible = false; }
  u.roof.position.y = (Math.floor(floors) + (frac > 1e-6 ? back(frac, 2.2) : 0)) * u.h;
}

// ---------------------------------------------------------------- the giant (10 m tall before `scale`; hip pivot at y = 4)
export function makeGiant(o: any = {}) {
  const FUR = o.fur ?? "#15151b", FUR2 = o.fur2 ?? "#1d1d25", FUR3 = o.fur3 ?? "#0e0e12";
  const g = new THREE.Group(), u: any = {};
  const furM = mat("#ffffff", { vertexColors: true, roughness: 1 });
  const fur = (w, h, d, x, y, z, seed, dens = 1) => {
    const b = new Batch();
    b.box(w, h, d, x, y, z, FUR);
    const n = Math.floor((w * h + h * d + w * d) * 14 * dens);
    for (let i = 0; i < n; i++) {
      const r1 = rnd(seed + i * 1.3), r2 = rnd(seed + i * 2.1), r3 = rnd(seed + i * 3.7), side = Math.floor(rnd(seed + i * 5.3) * 4);
      const yy = y - h / 2 + r1 * h, L = 0.25 + r2 * 0.45, col = r3 > 0.5 ? FUR2 : FUR3;
      let px = x, pz = z, ry = 0;
      if (side === 0) { px = x + w / 2; pz = z + (r2 - 0.5) * d; ry = 0; }
      if (side === 1) { px = x - w / 2; pz = z + (r2 - 0.5) * d; ry = Math.PI; }
      if (side === 2) { pz = z + d / 2; px = x + (r2 - 0.5) * w; ry = -Math.PI / 2; }
      if (side === 3) { pz = z - d / 2; px = x + (r2 - 0.5) * w; ry = Math.PI / 2; }
      const m = new THREE.Matrix4().compose(new THREE.Vector3(px, yy, pz), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, ry, -0.9 - r3 * 0.5, "YXZ")), new THREE.Vector3(1, 1, 1));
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
    for (let i = 0; i < 4; i++) fingers.box(0.12, 0.9, 0.12, (i - 1.5) * 0.16, -5.5, 0.05 * (i % 2), FUR3, 0, null, 0.15 * (i - 1.5) * 0.3);
    sh.add(fingers.build(furM)); arms.push(sh);
  }
  const head = new THREE.Group(); head.position.y = 3.4; torso.add(head);
  head.add(fur(1.7, 1.1, 1.5, 0, 1.25, 0, 41, 0.5));
  const hb = new Batch(); const HORN = o.horns ?? "#0c0c10"; hb.box(0.18, 0.7, 0.18, -0.6, 2.0, 0, HORN, 0, null, 0, 0.35); hb.box(0.18, 0.7, 0.18, 0.6, 2.0, 0, HORN, 0, null, 0, -0.35);
  head.add(hb.build(furM));
  const eyeM = new THREE.MeshBasicMaterial({ color: o.eyes ?? "#eaf6ff", fog: false });
  const eyes = [];
  for (const s of [-1, 1]) { const e = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.22, 0.1), eyeM); e.position.set(s * 0.4, 1.36, 0.95); head.add(e); eyes.push(e); }
  const inner = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.62, 0.5), new THREE.MeshBasicMaterial({ color: o.mouth ?? "#ffcf7a", fog: false })); inner.position.set(0, 0.42, 0.42); head.add(inner);
  const teeth = new Batch();
  for (let i = 0; i < 9; i++) teeth.box(0.1, 0.16, 0.08, -0.6 + i * 0.15, 0.62, 0.74, "#f4efe2", 0, null, 0, 0, Math.PI / 4);
  head.add(teeth.build(mat("#ffffff", { vertexColors: true }), false));
  const jaw = new THREE.Group(); jaw.position.set(0, 0.7, -0.6); head.add(jaw);
  jaw.add(fur(1.6, 0.6, 1.45, 0, -0.32, 0.62, 51, 0.4));
  const jt = new Batch(); for (let i = 0; i < 8; i++) jt.box(0.1, 0.14, 0.08, -0.52 + i * 0.15, -0.01, 1.3, "#f4efe2", 0, null, 0, 0, Math.PI / 4);
  jaw.add(jt.build(mat("#ffffff", { vertexColors: true }), false));
  const light = new THREE.PointLight(o.mouth ?? "#ffb35c", 0, 45, 1.2); light.position.set(0, 0.5, 1.6); head.add(light);
  g.traverse((o) => { if (o.isMesh) o.castShadow = true; });
  Object.assign(u, { hips, torso, head, jaw, arms, legs, eyes, inner, light });
  g.userData = u;
  return g;
}
export function poseGiant(g, p: any = {}) {
  const u = g.userData;
  u.torso.rotation.set(p.lean || 0, 0, 0);
  const h = p.head || [0, 0, 0]; u.head.rotation.set(-h[1], h[0], h[2] || 0);
  u.jaw.rotation.x = (p.jaw || 0) * 0.55;
  const aL = p.armL || [0, 0], aR = p.armR || [0, 0];
  u.arms[0].rotation.set(-aL[0], 0, -(0.08 + aL[1])); u.arms[1].rotation.set(-aR[0], 0, 0.08 + aR[1]);
  const e = p.eyes ?? 1; for (const eye of u.eyes) eye.scale.set(1, Math.max(0.15, e), 1);
  u.inner.visible = (p.jaw || 0) > 0.02;
  u.light.intensity = (p.jaw || 0) * (p.glow ?? 1) * 60;
}

/** keyframes [{ f, ...values }] -> the values at frame f (smoothstep between keys; numbers and number arrays) */
export function keyed(keys, f) {
  if (!keys || !keys.length) return {};
  let a = keys[0], b = keys[0];
  for (let i = 0; i < keys.length; i++) if (keys[i].f <= f) { a = keys[i]; b = keys[i + 1] || keys[i]; }
  if (f < keys[0].f) b = a;
  let t = b === a ? 0 : clamp((f - a.f) / (b.f - a.f));
  const e = b.ease === "linear" ? t : b.ease === "out" ? 1 - (1 - t) ** 3 : b.ease === "snap" ? 1 - (1 - t) ** 5 : t * t * (3 - 2 * t);
  const out = {};
  for (const k of Object.keys(a)) {
    if (k === "f" || k === "ease") continue;
    const va = a[k], vb = b[k] ?? va;
    out[k] = Array.isArray(va) ? va.map((x, i) => x + ((vb[i] ?? x) - x) * e) : typeof va === "number" ? va + (vb - va) * e : va;
  }
  return out;
}
