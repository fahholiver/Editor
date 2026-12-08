// @ts-nocheck
// SETS added 2026-12-08 (owner: "more places in the town"). Place types picked from the most played town / life roleplay
// experiences on Roblox that week (games + explore APIs: houses, police, school, shops, hospital, bank, daycare, pets, beach,
// park, cafe, fire station, gas station): place TYPES only, never any game's map, building, logo or sign.
//   townPlace - one place at street level: the building's front at z = -14 facing the camera (+Z), a pavement from z = -14 to 6,
//               a road at z 6..18, neighbours either side and the white toy town behind. Actors stand near the origin.
//   shop      - inside the supermarket: a checkout at the front (the hero's till), aisles of shelves behind, fridges on the left.
//   landmark  - (exported) the same buildings for buildToyTown's ring around the plaza.
// No text, no logos, no real store or chain anywhere: signs are plain colour bands. Units are studs (an avatar is 5.2 tall).
// Pure functions: no Math.random, no state between frames.
import * as THREE from "three";
import { Batch, canvasTex, mat, rnd } from "./toyTown";

export const PLACES = ["supermarket", "school", "hospital", "police", "fireStation", "bank", "cafe", "gasStation", "house",
  "mansion", "playground", "beach", "petShop", "daycare"] as const;
export type Place = (typeof PLACES)[number];
export type TownPlaceParams = { place: Place; lit: number; seed: number; neighbours: boolean; town: boolean; road: boolean; grass: string };
export const TOWN_PLACE_DEFAULTS: TownPlaceParams = { place: "supermarket", lit: 0, seed: 3, neighbours: true, town: true, road: true, grass: "#8fbf6a" };

const vc = () => mat("#ffffff", { vertexColors: true });
const glassMat = (lit) => mat("#ffffff", { vertexColors: true, roughness: 0.25, emissive: "#ffd58a", emissiveIntensity: lit * 0.6, flatShading: false });

/** a row of n windows centred on x, bottom at y, on the face at z (frames in `frame`, panes in the glass batch) */
const windows = (b, g, cx, span, y, z, n, w, h, frame = "#ffffff", pane = "#8fb4d6") => {
  for (let i = 0; i < n; i++) {
    const x = cx - span / 2 + (i + 0.5) * (span / n);
    b.box(w + 0.5, h + 0.5, 0.3, x, y + h / 2, z + 0.1, frame);
    g.box(w, h, 0.3, x, y + h / 2, z + 0.2, pane);
    b.box(w + 0.9, 0.35, 0.7, x, y - 0.1, z + 0.3, frame);
  }
};
const door = (b, g, x, z, w = 4, h = 7.5, color = "#6b4a32", glass = false) => {
  b.box(w + 0.8, h + 0.5, 0.4, x, (h + 0.5) / 2, z + 0.1, "#f4f1ea");
  (glass ? g : b).box(w, h, 0.4, x, h / 2, z + 0.25, glass ? "#9cc0de" : color);
  if (!glass) b.box(0.25, 0.25, 0.3, x + w * 0.35, h * 0.48, z + 0.5, "#e2c26a");
};
const pyramidRoof = (b, w, d, h, x, y, z, color) => {
  const r = new THREE.CylinderGeometry(0.01, w * 0.72, h, 4, 1); r.rotateY(Math.PI / 4);
  b.add(r, new THREE.Matrix4().compose(new THREE.Vector3(x, y + h / 2, z), new THREE.Quaternion(), new THREE.Vector3(1, 1, d / w)), color);
};
const gable = (b, w, d, h, x, y, z, color) => {   // a ridge roof running along x: a triangular prism, base at y, apex h above it
  const r = h / 1.5, c = new THREE.CylinderGeometry(r, r, w, 3, 1); c.rotateZ(Math.PI / 2); c.rotateX(-Math.PI / 2);
  b.add(c, new THREE.Matrix4().compose(new THREE.Vector3(x, y + r / 2, z), new THREE.Quaternion(), new THREE.Vector3(1, 1, d / (1.732 * r))), color);
};
const cyl = (b, r, h, x, y, z, color, seg = 12, rx = 0) => {
  const c = new THREE.CylinderGeometry(r, r, h, seg); if (rx) c.rotateX(rx);
  b.add(c, new THREE.Matrix4().makeTranslation(x, y, z), color);
};
export const tree = (b, x, z, s = 1, seed = 0) => {
  b.box(0.9 * s, 4 * s, 0.9 * s, x, 2 * s, z, "#7a5a3a");
  b.box(4.6 * s, 4.2 * s, 4.6 * s, x, 5.6 * s, z, rnd(seed) > 0.5 ? "#5f9e4f" : "#76b35a");
  b.box(3 * s, 2.4 * s, 3 * s, x, 8.4 * s, z, rnd(seed + 1) > 0.5 ? "#6aa955" : "#5f9e4f");
};
/** toy cars: car | police | ambulance | fireTruck | bus | van; yaw in radians, front toward +Z before yaw */
export const vehicle = (b, g, kind, x, z, yaw = 0, color = "#d8443c") => {
  const v = new Batch(), gl = new Batch();
  const L = { car: 8.4, police: 8.4, van: 9.5, ambulance: 10.5, fireTruck: 17, bus: 18 }[kind] ?? 8.4;
  const H = { car: 1.6, police: 1.6, van: 3.2, ambulance: 3.6, fireTruck: 3.4, bus: 4.6 }[kind] ?? 1.6;
  const W = kind === "bus" || kind === "fireTruck" ? 5 : 4.4;
  const body = kind === "police" ? "#f4f4f6" : kind === "ambulance" ? "#f6f6f2" : kind === "fireTruck" ? "#cc2f28" : kind === "bus" ? "#f2bf1d" : color;
  v.box(W, H, L, 0, 0.9 + H / 2, 0, body);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) v.box(0.8, 1.5, 1.5, sx * (W / 2 - 0.2), 0.75, sz * (L / 2 - 1.8), "#1c1c22");
  if (kind === "car" || kind === "police") {
    v.box(W - 0.4, 1.4, L * 0.5, 0, 0.9 + H + 0.7, -0.4, body);
    gl.box(W - 0.3, 1.0, L * 0.5 - 0.6, 0, 0.9 + H + 0.75, -0.4, "#7fa3c4");
    gl.box(W - 0.6, 1.1, 0.2, 0, 0.9 + H + 0.7, -0.4 + L * 0.25, "#9cc0de");
    v.box(W + 0.05, 0.3, L, 0, 1.4, 0, "#2a2a30");
    if (kind === "police") {
      for (const sx of [-1, 1]) v.box(W + 0.1, H * 0.7, L * 0.35, 0, 0.9 + H / 2, sx * 0.2, "#1d3a7a");
      v.box(1.2, 0.5, 0.8, -0.7, 0.9 + H + 1.65, -0.4, "#e3342f"); v.box(1.2, 0.5, 0.8, 0.7, 0.9 + H + 1.65, -0.4, "#2f6fe3");
    }
  } else {
    gl.box(W - 0.6, H * 0.35, 0.2, 0, 0.9 + H * 0.72, L / 2 + 0.05, "#9cc0de");
    for (let i = 0; i < Math.floor(L / 3.2); i++) for (const sx of [-1, 1]) gl.box(0.2, H * 0.32, 2.2, sx * (W / 2 + 0.05), 0.9 + H * 0.72, L / 2 - 3 - i * 3.2, "#9cc0de");
    if (kind === "ambulance") { for (const sx of [-1, 1]) v.box(W + 0.1, 0.5, L, 0, 0.9 + H * 0.38, 0, "#f08a24"); v.box(1.4, 0.45, 0.8, 0, 0.9 + H + 0.22, L / 2 - 1.5, "#2f6fe3"); }
    if (kind === "fireTruck") { v.box(W - 1, 0.4, L * 0.7, 0, 0.9 + H + 0.2, -1.5, "#d8d8dc"); for (let i = 0; i < 8; i++) v.box(W - 1.2, 0.2, 0.25, 0, 0.9 + H + 0.5, -L * 0.3 + i * 1.4, "#bfc3c8"); }
    if (kind === "bus") v.box(W + 0.1, 0.4, L, 0, 0.9 + H * 0.38, 0, "#2a2a30");
  }
  const m = new THREE.Matrix4().compose(new THREE.Vector3(x, 0, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, yaw, 0)), new THREE.Vector3(1, 1, 1));
  const merge = (src, dst) => { const geo = src.build(null).geometry; const col = geo.getAttribute("color"); geo.applyMatrix4(m); dst.addColored(geo, col); };
  merge(v, b); merge(gl, g);
};
/** the building of a place, centred on x = 0 with its front face at z = 0 facing +Z (props in front up to z ~ 14). Returns its width. */
export function facade(kind: Place, b, g, seed = 3) {
  switch (kind) {
    case "supermarket": {   // a wide low hall, a plain green band where a sign would be, a glass front, carts and fruit stands
      const W = 64, H = 13, D = 26;
      b.box(W, H, D, 0, H / 2, -D / 2, "#f1ece0");
      b.box(W + 0.6, 2.6, D + 0.6, 0, H + 1.2, -D / 2, "#2f9e5a");
      b.box(W + 0.8, 0.5, D + 0.8, 0, H + 2.6, -D / 2, "#f4f1ea");
      g.box(44, 7.4, 0.4, 0, 4.3, 0.15, "#a9cbe6");
      for (let i = 0; i <= 11; i++) b.box(0.5, 7.6, 0.6, -22 + i * 4, 4.3, 0.3, "#d9d6cc");
      b.box(45, 0.6, 0.8, 0, 8.2, 0.3, "#d9d6cc");
      b.box(16, 0.7, 7, 0, 9.6, 3.2, "#2f9e5a"); for (const sx of [-1, 1]) b.box(0.6, 9.4, 0.6, sx * 7.6, 4.7, 6.3, "#d9d6cc");
      for (let i = 0; i < 6; i++) {   // a row of carts: frame, basket, wheels
        const x = 24 + (i % 3) * 0.9, z = 4 + Math.floor(i / 3) * 4.2;
        b.box(2.2, 1.6, 3, x, 2.3, z, "#b9c0c8"); b.box(2.4, 0.2, 3.2, x, 1.5, z, "#8a9099"); b.box(0.25, 1.6, 0.25, x, 1.5, z - 1.4, "#8a9099");
      }
      for (const [x, c] of [[-27, "#e0493c"], [-23.5, "#f2b62a"], [-20, "#6cbf4a"]]) {   // fruit and veg stands
        b.box(3, 2.6, 3, x, 1.3, 4, "#9b6b43"); for (let k = 0; k < 6; k++) b.box(0.8, 0.8, 0.8, x - 1 + (k % 3), 2.9, 3.4 + Math.floor(k / 3) * 1.1, c);
      }
      return W;
    }
    case "school": {   // two floors of brick, white trim, steps up to the door, a clock, a flag, the yellow bus
      const W = 58, H = 19, D = 22;
      b.box(W, H, D, 0, H / 2, -D / 2, "#b5533c");
      b.box(W + 0.6, 0.8, D + 0.6, 0, H + 0.4, -D / 2, "#f4f1ea"); b.box(W + 0.4, 0.5, 0.4, 0, 9.4, 0.15, "#f4f1ea");
      for (const y of [1.8, 11]) { windows(b, g, -17, 22, y, 0, 4, 3.4, 5.2); windows(b, g, 17, 22, y, 0, 4, 3.4, 5.2); }
      b.box(14, H + 3, 2, 0, (H + 3) / 2, 0.6, "#c4644c"); pyramidRoof(b, 14, 3, 3, 0, H + 3, 0.6, "#f4f1ea");
      door(b, g, 0, 1.6, 6, 7.6, "#3d5a8a");
      for (let i = 0; i < 3; i++) b.box(12 - i * 1.6, 0.6, 2.4, 0, 0.3 + i * 0.6, 3.2 - i * 0.8, "#d9d4c8");
      cyl(b, 2.1, 0.4, 0, 16.5, 1.7, "#f4f1ea", 24, Math.PI / 2); b.box(0.25, 1.6, 0.2, 0, 17.1, 2.0, "#1c1c22"); b.box(1.2, 0.25, 0.2, 0.5, 16.5, 2.0, "#1c1c22");
      cyl(b, 0.25, 20, -25, 10, 8, "#d9d9de"); b.box(0.2, 3, 5, -25, 18, 10.6, "#3a7bd5");
      vehicle(b, g, "bus", 16, 12, Math.PI / 2);
      return W;
    }
    case "hospital": {   // a tall white block, blue window bands, a green plus (no red cross: that emblem is protected), canopy, ambulance
      const W = 46, H = 31, D = 24;
      b.box(W, H, D, 0, H / 2, -D / 2, "#f4f6f8");
      for (let r = 0; r < 4; r++) g.box(W - 4, 3.2, 0.3, 0, 10 + r * 5.4, 0.15, "#7fb0d8");
      for (let r = 0; r < 4; r++) b.box(W - 3.6, 0.5, 0.6, 0, 8.3 + r * 5.4, 0.3, "#dfe6ee");
      b.box(6, 1.8, 0.6, 0, H - 4, 0.4, "#2fb36a"); b.box(1.8, 6, 0.6, 0, H - 4, 0.4, "#2fb36a");
      g.box(14, 7, 0.4, 0, 3.6, 0.2, "#9cc0de");
      b.box(20, 0.8, 9, 0, 8.2, 4.3, "#e6ebf0"); for (const sx of [-1, 1]) b.box(0.7, 7.8, 0.7, sx * 9.4, 3.9, 8.2, "#c9d1da");
      vehicle(b, g, "ambulance", 15, 11, -Math.PI / 2);
      return W;
    }
    case "police": {   // white walls, a navy band, blue glass, two patrol cars
      const W = 46, H = 13, D = 22;
      b.box(W, H, D, 0, H / 2, -D / 2, "#f3f4f6");
      b.box(W + 0.6, 2.4, D + 0.6, 0, H + 0.6, -D / 2, "#1d3a7a");
      windows(b, g, -14, 20, 2.6, 0, 3, 4, 5, "#1d3a7a", "#7f9fd0"); windows(b, g, 14, 20, 2.6, 0, 3, 4, 5, "#1d3a7a", "#7f9fd0");
      door(b, g, 0, 0, 5, 8, "#1d3a7a", true);
      b.box(10, 0.6, 5, 0, 9, 2.5, "#1d3a7a"); b.box(1, 1, 1, -1.5, 10, 0.4, "#e3342f"); b.box(1, 1, 1, 1.5, 10, 0.4, "#2f6fe3");
      cyl(b, 0.25, 18, 21, 9, 6, "#d9d9de"); b.box(0.2, 2.6, 4.4, 21, 16.4, 8.3, "#1d3a7a");
      vehicle(b, g, "police", -14, 11, Math.PI / 2); vehicle(b, g, "police", 12, 11, -Math.PI / 2);
      return W;
    }
    case "fireStation": {   // red brick, three big doors (the middle one open with the truck nosing out), a hose tower
      const W = 48, H = 15, D = 26;
      b.box(W, H, D, 0, H / 2, -D / 2, "#b23a2e");
      b.box(W + 0.6, 0.8, D + 0.6, 0, H + 0.4, -D / 2, "#f4f1ea");
      for (const x of [-14, 0, 14]) {
        b.box(11.5, 11.4, 0.4, x, 5.7, 0.15, "#f4f1ea");
        if (x) { b.box(10.5, 10.6, 0.5, x, 5.3, 0.25, "#e8e4dc"); for (let i = 0; i < 6; i++) b.box(10.4, 0.15, 0.6, x, 1.6 + i * 1.7, 0.3, "#c9c4ba"); }
        else b.box(10.5, 10.6, 0.5, x, 5.3, 0.05, "#2a2426");
      }
      b.box(9, 31, 9, -28, 15.5, -6, "#a8352a"); g.box(3, 4, 0.3, -28, 26, -1.4, "#8fb4d6"); pyramidRoof(b, 9, 9, 3, -28, 31, -6, "#5b5f66");
      vehicle(b, g, "fireTruck", 0, 4, 0);
      return W;
    }
    case "bank": {   // pale stone, steps, six columns and a pediment, heavy doors
      const W = 42, H = 17, D = 22;
      b.box(W, H, D, 0, H / 2, -D / 2, "#d8d2c4");
      for (let i = 0; i < 3; i++) b.box(W - i * 2, 0.7, 6 - i * 1.6, 0, 0.35 + i * 0.7, 3 - i * 0.8, "#cdc6b6");
      for (let i = 0; i < 6; i++) cyl(b, 1, 13, -15 + i * 6, 8.6, 2.6, "#efeae0", 14);
      b.box(36, 1.4, 5, 0, 15.6, 2.4, "#e6e0d3");
      const ped = new THREE.CylinderGeometry(3, 3, 5, 3, 1); ped.rotateX(-Math.PI / 2);   // the pediment: a triangle facing the street
      b.add(ped, new THREE.Matrix4().compose(new THREE.Vector3(0, 17.8, 2.4), new THREE.Quaternion(), new THREE.Vector3(37 / 5.2, 1, 1)), "#e6e0d3");
      door(b, g, 0, 0.1, 6, 9, "#4a3a2c");
      return W;
    }
    case "cafe": {   // a small pastel shop with a striped awning, a big window, tables and parasols outside
      const W = 24, H = 10, D = 16;
      b.box(W, H, D, 0, H / 2, -D / 2, "#f3c1c6"); b.box(W + 0.6, 1, D + 0.6, 0, H + 0.5, -D / 2, "#f4f1ea");
      g.box(12, 5, 0.3, -4, 4, 0.15, "#a9cbe6"); door(b, g, 7, 0, 3.6, 7, "#7a4a3a", true);
      for (let i = 0; i < 8; i++) b.box(3, 0.4, 4.6, -10.5 + i * 3, 7.8, 2.2, i % 2 ? "#f4f1ea" : "#d9475a", 0, null, 0.45);
      for (const [x, z] of [[-6, 7], [4, 8]]) {
        cyl(b, 1.6, 0.25, x, 2.4, z, "#f4f1ea", 16); cyl(b, 0.2, 2.4, x, 1.2, z, "#5b5f66");
        cyl(b, 0.15, 6, x, 3, z, "#5b5f66", 6); const um = new THREE.ConeGeometry(3.4, 1.3, 8); b.add(um, new THREE.Matrix4().makeTranslation(x, 6.4, z), x < 0 ? "#2f9e8f" : "#f2b62a");
        for (const sx of [-1, 1]) b.box(1.2, 1.6, 1.2, x + sx * 2.2, 0.8, z, "#7a5a3a");
      }
      return W;
    }
    case "gasStation": {   // a canopy on four posts over two pump islands, a small shop behind
      b.box(22, 8, 12, 0, 4, -14, "#f1ece0"); g.box(12, 4.6, 0.3, -2, 3.4, -7.85, "#a9cbe6"); door(b, g, 7, -8, 3.4, 6.6, "#4a5560", true);
      b.box(32, 1.3, 16, 0, 9, 3, "#f4f4f6"); b.box(32.2, 0.7, 16.2, 0, 8.3, 3, "#d8443c");
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) b.box(0.9, 8.3, 0.9, sx * 12, 4.15, 3 + sz * 5.5, "#d9d9de");
      for (const x of [-6, 6]) { b.box(3, 0.5, 9, x, 0.25, 3, "#c9c4ba"); for (const z of [0.5, 5.5]) { b.box(1.6, 3.6, 1, x, 2.3, z, "#d8443c"); g.box(1.2, 0.9, 0.2, x, 3.3, z + 0.55, "#2a2a30"); } }
      vehicle(b, g, "car", 0, 3, 0, "#3a7bd5");
      return 32;
    }
    case "house":
    case "daycare":
    case "petShop": {   // a family house with a fence and a driveway car; daycare = bright colours + toy blocks and a slide; petShop = a shop front, pet beds outside
      const W = kind === "house" ? 22 : 26, H = kind === "house" ? 9 : 10, D = 16;
      const wall = kind === "daycare" ? "#f6d86b" : kind === "petShop" ? "#cfe8f2" : ["#f0d9c4", "#d7e4f0", "#e4d0e0", "#d5e8d4"][Math.floor(rnd(seed) * 4)];
      b.box(W, H, D, 0, H / 2, -D / 2, wall);
      if (kind === "house") { pyramidRoof(b, W + 2, D + 2, 6, 0, H, -D / 2, ["#c9604f", "#7d8ea8", "#a35d4a"][Math.floor(rnd(seed + 1) * 3)]); windows(b, g, 0, W - 4, 2.6, 0, 3, 3.2, 3.6); b.box(3, 5, 3, 6, H + 3, -10, "#9a8f84"); }
      else { b.box(W + 0.6, 2.2, D + 0.6, 0, H + 1.1, -D / 2, kind === "daycare" ? "#3fa7d6" : "#f2b62a"); g.box(14, 5, 0.3, -4, 4, 0.15, "#a9cbe6"); }
      door(b, g, kind === "house" ? -1.5 : 8, 0, 3.6, 7.2, kind === "daycare" ? "#e8505b" : "#6b4a32", kind !== "house");
      for (let i = 0; i < 13; i++) { const x = -W / 2 - 2 + i * ((W + 4) / 12); if (Math.abs(x + 1.5) > 2.2) b.box(0.4, 2.6, 0.4, x, 1.3, 9, "#f4f1ea"); }
      b.box(W + 4, 0.35, 0.25, 0, 1.9, 9, "#f4f1ea"); b.box(W + 4, 0.35, 0.25, 0, 0.9, 9, "#f4f1ea");
      if (kind === "house") { b.box(1, 1.1, 1.6, 13, 3.4, 10, "#3a7bd5"); b.box(0.3, 3, 0.3, 13, 1.5, 10, "#5b5f66"); vehicle(b, g, "car", 16, 0, 0, ["#d8443c", "#3a7bd5", "#f2b62a"][Math.floor(rnd(seed + 2) * 3)]); }
      if (kind === "daycare") { for (const [x, c] of [[-8, "#e8505b"], [-5, "#6cbf4a"], [-2, "#3fa7d6"]]) b.box(2, 2, 2, x, 1, 5, c); b.box(3, 0.4, 7, 6, 2, 5, "#f2b62a", 0, null, 0.3); b.box(3, 3.5, 3, 6, 1.75, 1.2, "#e8505b"); }
      if (kind === "petShop") for (const x of [-9, -5, -1]) { cyl(b, 1.3, 0.6, x, 1.1, 1.2, "#8b5a3c", 12); b.box(1.6, 1.2, 1.6, x, 1.9, 1.2, ["#f2f2f2", "#e8a35c", "#3a3a3e"][(x + 9) / 4]); }
      tree(b, -W / 2 - 6, 4, 1, seed);
      return W;
    }
    case "mansion": {   // a big white house: columns, a gabled centre, hedges, a fountain
      const W = 54, H = 17, D = 26;
      b.box(W, H, D, 0, H / 2, -D / 2, "#f6f3ec"); gable(b, W + 2, D + 2, 7, 0, H, -D / 2, "#6f7684");
      for (const y of [1.8, 10]) windows(b, g, 0, W - 6, y, 0, 8, 3, 5);
      b.box(16, 1, 6, 0, 13.5, 3, "#f6f3ec"); for (let i = 0; i < 4; i++) cyl(b, 0.8, 13, -6 + i * 4, 6.5, 5.5, "#ffffff", 12);
      door(b, g, 0, 0.2, 5, 8.5, "#3b2b22");
      for (const sx of [-1, 1]) b.box(16, 2.4, 2.4, sx * 18, 1.2, 9, "#3f7f3a");
      cyl(b, 4, 1.2, 0, 0.6, 12, "#d9d4c8", 20); cyl(b, 3.4, 0.3, 0, 1.15, 12, "#5fa9d8", 20); cyl(b, 0.5, 3, 0, 2.2, 12, "#d9d4c8"); cyl(b, 1.4, 0.4, 0, 3.6, 12, "#d9d4c8", 16);
      return W;
    }
    case "playground": {   // no building: slide, swings, sandbox, benches, trees
      b.box(30, 0.2, 18, 0, 0.1, -4, "#e2c98f");
      b.box(5, 0.5, 5, -8, 6, -6, "#e8505b"); for (const sx of [-1, 1]) for (const sz of [-1, 1]) b.box(0.5, 6, 0.5, -8 + sx * 2.2, 3, -6 + sz * 2.2, "#3fa7d6");
      b.box(3, 0.4, 10, -8, 3.2, 1.4, "#f2b62a", 0, null, 0.62); b.box(3.2, 7, 0.4, -8, 3.5, -8.6, "#6cbf4a", 0, null, 0.0);
      for (let k = 0; k < 4; k++) b.box(3, 0.3, 0.6, -8, 1 + k * 1.4, -9.2, "#d9d9de");
      b.box(14, 0.6, 0.6, 7, 9, -6, "#3fa7d6"); for (const sx of [-1, 1]) b.box(0.6, 9.5, 0.6, 7 + sx * 7, 4.6, -6, "#3fa7d6");
      for (const x of [4, 10]) { b.box(0.12, 5.5, 0.12, x - 0.8, 6.2, -6, "#5b5f66"); b.box(0.12, 5.5, 0.12, x + 0.8, 6.2, -6, "#5b5f66"); b.box(2, 0.3, 1, x, 3.4, -6, "#e8505b"); }
      b.box(8, 0.8, 8, 9, 0.4, 5, "#9b6b43"); b.box(7, 0.3, 7, 9, 0.75, 5, "#efd9a0");
      for (const x of [-18, 18]) { b.box(6, 0.4, 1.6, x, 1.6, 6, "#9b6b43"); b.box(6, 1.4, 0.3, x, 2.6, 5.3, "#9b6b43"); for (const s of [-1, 1]) b.box(0.4, 1.6, 1.4, x + s * 2.6, 0.8, 6, "#5b5f66"); }
      for (let i = 0; i < 4; i++) tree(b, -22 + i * 14, -16 - (i % 2) * 4, 1.1, seed + i);
      return 30;
    }
    case "beach": {   // sand, the sea behind (from z = -6), a wooden pier, a lifeguard tower, parasols and towels
      b.box(400, 0.3, 60, 0, 0.12, 12, "#ecd9a6");
      b.box(1200, 0.2, 900, 0, 0.02, -460, "#3f9fd0"); b.box(400, 0.12, 4, 0, 0.18, -7, "#f4f8fb");
      b.box(6, 0.6, 46, 16, 1.6, -26, "#9b6b43"); for (let i = 0; i < 8; i++) for (const sx of [-1, 1]) b.box(0.6, 3, 0.6, 16 + sx * 2.6, 0.5, -6 - i * 5.8, "#6e4a2e");
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) b.box(0.4, 7, 0.4, -14 + sx * 1.8, 3.5, 2 + sz * 1.8, "#f4f1ea");
      b.box(5, 3, 5, -14, 8.5, 2, "#e8505b"); pyramidRoof(b, 6, 6, 2, -14, 10, 2, "#f4f1ea"); b.box(2, 0.3, 6, -14, 3, 5.6, "#f4f1ea", 0, null, 0.7);
      for (const [x, z, c] of [[-4, 6, "#f2b62a"], [6, 8, "#3fa7d6"], [-24, 9, "#e8505b"]]) {
        cyl(b, 0.15, 6, x, 3, z, "#f4f1ea", 6); b.add(new THREE.ConeGeometry(3.6, 1.4, 8), new THREE.Matrix4().makeTranslation(x, 6.4, z), c);
        b.box(2.4, 0.1, 5, x + 2.6, 0.32, z + 1, c === "#f2b62a" ? "#e8505b" : "#f4f1ea");
      }
      return 60;
    }
  }
  return 40;
}

/** SET townPlace */
export const buildTownPlace = (scene: THREE.Scene, p: TownPlaceParams) => {
  const b = new Batch(), g = new Batch(), FZ = -14, beach = p.place === "beach";
  b.box(3000, 0.2, 3000, 0, -0.1, 0, beach ? "#ecd9a6" : p.grass);
  if (!beach) {
    b.box(200, 0.12, 20, 0, 0.06, FZ + 10, "#d9d4c8");                     // pavement
    for (let x = -100; x < 100; x += 4) b.box(0.08, 0.13, 20, x, 0.07, FZ + 10, "#c9c4ba");
    b.box(200, 0.4, 0.6, 0, 0.2, 6, "#bfb9ad");                             // kerb
    if (p.road) { b.box(400, 0.1, 12, 0, 0.05, 12, "#6f747c"); for (let x = -200; x < 200; x += 8) b.box(4, 0.11, 0.4, x, 0.06, 12, "#f4f1ea"); }
  }
  const grp = new THREE.Group(); grp.position.z = FZ;
  const fb = new Batch(), fg = new Batch();
  const W = facade(p.place, fb, fg, p.seed);
  grp.add(fb.build(vc())); grp.add(fg.build(glassMat(p.lit)));
  scene.add(grp);
  if (p.neighbours && !beach) {   // ordinary houses and trees either side
    for (const sx of [-1, 1]) for (let k = 0; k < 3; k++) {
      const x = sx * (W / 2 + 14 + k * 26), s = p.seed + k * 7 + (sx > 0 ? 3 : 0);
      const nb = new Batch(), ng = new Batch();
      facade("house", nb, ng, s);
      const n = new THREE.Group(); n.position.set(x, 0, FZ - 2); n.add(nb.build(vc())); n.add(ng.build(glassMat(p.lit))); scene.add(n);
      tree(b, x + sx * 12, FZ + 2, 0.9, s);
    }
  }
  if (p.town && !beach) {   // the white toy town on the horizon
    for (let i = 0; i < 60; i++) {
      const x = -260 + (i % 20) * 26 + rnd(i) * 8, z = -90 - Math.floor(i / 20) * 40 - rnd(i + 3) * 10;
      const h = 14 + Math.floor(rnd(i + 5) * 5) * 7, w = 14 + rnd(i + 7) * 8;
      b.box(w, h, w, x, h / 2, z, ["#f4f1ea", "#e9eef4", "#dfe8f0", "#f2e6dc"][i % 4]);
      for (let r = 0; r < h / 7 - 1; r++) g.box(w - 4, 2.2, 0.2, x, 4 + r * 7, z + w / 2 + 0.05, "#a9bfd6");
    }
  }
  scene.add(b.build(vc())); scene.add(g.build(glassMat(p.lit)));
};

/** SET shop: inside the supermarket. The checkout (counter, belt, till, card reader) runs along x at z = -2: the cashier
 *  stands behind it at about (0, -4.6) facing +Z, the customer in front at about (0, 1.5) facing -Z. Aisles from z = -10 back to
 *  -34 (x = -20, -8, 4, 16), fridges along the left wall (x = -29), the back wall at z = -38. Camera on +Z. */
export type ShopParams = { lit: number; floor: string; floor2: string; wall: string; band: string; checkout: boolean; seed: number };
export const SHOP_DEFAULTS: ShopParams = { lit: 1, floor: "#e9e6df", floor2: "#d6d2c8", wall: "#f1ece0", band: "#2f9e5a", checkout: true, seed: 5 };
export const buildShop = (scene: THREE.Scene, p: ShopParams) => {
  const b = new Batch(), g = new Batch();
  for (let x = -32; x < 32; x += 4) for (let z = -40; z < 16; z += 4) b.box(4, 0.1, 4, x + 2, 0.05, z + 2, ((x + z) / 4) % 2 ? p.floor : p.floor2);
  b.box(64, 20, 1, 0, 10, -38.5, p.wall); b.box(64, 2.4, 1.2, 0, 15, -37.9, p.band);
  b.box(1, 20, 56, -32.5, 10, -12, p.wall); b.box(1, 20, 56, 32.5, 10, -12, p.wall); b.box(1.2, 2.4, 56, -31.9, 15, -12, p.band);
  const prod = ["#e0493c", "#f2b62a", "#3fa7d6", "#6cbf4a", "#f2f2f2", "#e8505b", "#8e5bd0", "#f08a24"];
  for (const ax of [-20, -8, 4, 16]) {   // double-sided shelf units with rows of coloured products (no labels)
    b.box(3, 7.4, 22, ax, 3.7, -22, "#c9ced6");
    for (let lv = 0; lv < 4; lv++) {
      b.box(4, 0.25, 22, ax, 0.7 + lv * 1.8, -22, "#aeb4be");
      for (let k = 0; k < 18; k++) for (const sx of [-1, 1]) {
        const c = prod[Math.floor(rnd(ax * 3.1 + lv * 7 + k + (sx > 0 ? 50 : 0) + p.seed) * prod.length)];
        b.box(0.7, 1.1 + rnd(k + lv) * 0.3, 1.0, ax + sx * 1.6, 1.4 + lv * 1.8, -32.4 + k * 1.2, c);
      }
    }
    b.box(3.4, 1.4, 0.3, ax, 9.2, -10.6, p.band);   // aisle marker (blank)
  }
  for (let i = 0; i < 6; i++) {   // fridges on the left wall: glass doors, lit inside
    const z = -34 + i * 4.4; b.box(3, 8, 4.2, -30.4, 4, z, "#dfe3e8"); g.box(0.2, 6.6, 3.6, -28.85, 4.2, z, "#bfe0f2");
    for (let lv = 0; lv < 3; lv++) for (let k = 0; k < 3; k++) b.box(1.2, 1, 0.8, -30, 1.8 + lv * 2.2, z - 1.2 + k * 1.2, prod[(i + lv + k) % prod.length]);
  }
  if (p.checkout) {
    b.box(14, 3, 3, 0, 1.5, -2, "#5b6470"); b.box(14.2, 0.25, 3.2, 0, 3.1, -2, "#c9ced6");
    b.box(9, 0.18, 2.2, -2.4, 3.3, -2, "#1c1c22");                         // belt
    for (let k = 0; k < 4; k++) b.box(1.1, 1, 1.1, -5.5 + k * 1.8, 3.9, -2, prod[(k * 3 + p.seed) % prod.length]);
    b.box(0.3, 2.4, 0.3, 4.6, 4.4, -2.6, "#3a3f47"); b.box(2.2, 1.5, 0.3, 4.6, 6.1, -2.4, "#2a2f36", 0, null, -0.25);
    g.box(1.9, 1.2, 0.1, 4.6, 6.1, -2.22, "#7fd0f0");                      // the till screen (glows a little)
    b.box(1.4, 0.4, 1, 5.8, 3.4, -1.4, "#3a3f47"); b.box(0.9, 1.3, 0.25, 5.8, 4.1, -1.3, "#2a2f36", 0, null, -0.4);
    b.box(0.25, 6, 0.25, 7.6, 3, -2, "#c9ced6"); b.box(1.6, 1.6, 0.2, 7.6, 6.6, -2, p.band);   // the lane light (a blank lit number box)
    b.box(14, 3, 3, -20, 1.5, -2, "#5b6470"); b.box(14.2, 0.25, 3.2, -20, 3.1, -2, "#c9ced6"); b.box(9, 0.18, 2.2, -22.4, 3.3, -2, "#1c1c22");
    for (let i = 0; i < 3; i++) { const x = 18 + i * 1.1; b.box(2.2, 1.6, 3, x, 2.3, 4, "#b9c0c8"); b.box(2.4, 0.2, 3.2, x, 1.5, 4, "#8a9099"); }
  }
  for (let x = -24; x <= 24; x += 12) for (let z = -32; z <= 0; z += 10) b.box(6, 0.3, 1.2, x, 19.4, z, "#fffdf6");
  const solid = b.build(vc()); scene.add(solid);
  const lights = g.build(mat("#ffffff", { vertexColors: true, roughness: 0.2, emissive: "#bfe6ff", emissiveIntensity: 0.35 * p.lit, flatShading: false }));
  scene.add(lights);
};

/** a landmark for the toy town ring: the same buildings, built in studs (buildToyTown scales them back to its metres) */
export const landmark = (kind: Place, seed = 3) => {
  const b = new Batch(), g = new Batch();
  facade(kind, b, g, seed);
  const grp = new THREE.Group(); grp.add(b.build(vc())); grp.add(g.build(glassMat(0)));
  grp.userData.glass = grp.children[1];
  return grp;
};
