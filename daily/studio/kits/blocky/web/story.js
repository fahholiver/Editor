// Example story: "The Building That Got Shorter" (36.4 s). Every function is a pure function of the frame f (30 fps).
// build(L) makes the cast and sets once; frame(f, L, W) poses everything and returns { cam, light, shadowAt }.
export const N = 1091;
export const SHOTS = [
  { name: 'A hook giant over town', a: 0, b: 114 }, { name: 'B bite: one floor gone', a: 114, b: 180 },
  { name: 'C street, nobody saw', a: 180, b: 234 }, { name: 'D mayor: wind', a: 234, b: 280 },
  { name: 'E dad: builders', a: 280, b: 351 }, { name: 'F kid on roof, flashlight', a: 351, b: 474 },
  { name: 'G clouds move', a: 474, b: 575 }, { name: 'H giant leans down', a: 575, b: 651 },
  { name: 'I mouth of light, bite', a: 651, b: 734 }, { name: 'J kid: not angry', a: 734, b: 774 },
  { name: 'K giant: hungry', a: 774, b: 834 }, { name: 'L sandwich', a: 834, b: 923 },
  { name: 'M morning: floor back', a: 923, b: 1023 }, { name: 'N town cooks', a: 1023, b: 1091 },
];
export const shotAt = (f) => SHOTS.find((s) => f >= s.a && f < s.b) || SHOTS[SHOTS.length - 1];

const GIANT = [0, 0, -23.5], KID = [2, 33.4, 2], ROOF11 = 33.4, ROOF12 = 36.4;

export function build(L) {
  const { scene, THREE } = L;
  const W = {};
  W.town = L.makeTown({ size: 260, clear: 52 }); scene.add(W.town);
  scene.add(L.makeMountains());
  W.tower = L.makeTower({ floors: 12 }); scene.add(W.tower);
  W.giant = L.makeGiant(5.5); scene.add(W.giant);
  W.clouds = [];
  for (let i = 0; i < 7; i++) { const c = L.makeCloud(i * 9 + 2, 70 + L.rnd(i) * 40); scene.add(c); W.clouds.push(c); }
  W.kid = L.makeFigure({ shirt: '#2a9d8f', pants: '#2b3448', hair: '#1f1a17', hairStyle: 'spiky', skin: '#e3ae84' });
  W.mayor = L.makeFigure({ skin: '#f0c8a0', shirt: '#4a5568', pants: '#3a4252', hair: '#e8e8e8', hairStyle: 'white',
    extra: (f, { M }) => { const t = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.55, 0.03), M('#c0392b')); t.position.set(0, 0.5, 0.235); f.userData.torso.add(t); } });
  W.dad = L.makeFigure({ skin: '#c98e62', shirt: '#e07a3a', pants: '#3b4a6b', hair: '#3a2a1e', hairStyle: 'cap',
    extra: (f, { M }) => { const b = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.16, 0.06), M('#3a2a1e')); b.position.set(0, 0.1, 0.41); f.userData.head.add(b); } });
  const pal = [['#f2c14e', '#5a4a8a', '#8a5a3a'], ['#e76f51', '#264653', '#111111'], ['#8ab17d', '#3d405b', '#6b4226'], ['#f4a3c0', '#2b2d42', '#d9a441'], ['#9b5de5', '#33415c', '#222222'], ['#00b4d8', '#495057', '#5a3825']];
  W.crowd = pal.map(([shirt, pants, hair], i) => L.makeFigure({ shirt, pants, hair, hairStyle: i % 3 === 1 ? 'long' : 'cap', skin: ['#e8b48a', '#a86f4c', '#f1cfae', '#7a4b2f', '#d9a07a', '#f0c49a'][i] }));
  for (const f of [W.kid, W.mayor, W.dad, ...W.crowd]) scene.add(f);
  W.podium = L.makePodium(); scene.add(W.podium);
  W.flash = L.makeFlashlight(); W.flash.rotation.x = Math.PI / 2; W.kid.userData.arms[1].hand.add(W.flash);
  W.sandwich = L.makeSandwich(); scene.add(W.sandwich);
  W.plates = W.crowd.slice(0, 5).map((_, i) => { const p = L.makePlate(['#d9643f', '#8a5a3a', '#e9c27a', '#6fbf4a', '#c0392b'][i]); scene.add(p); return p; });
  W.debris = L.makeDebris(16); scene.add(W.debris);
  W.leaves = L.makeLeaves(50); scene.add(W.leaves);
  return W;
}

export function frame(f, L, W) {
  const { camFromKeys, shake, seg, lerp, ss, easeOut, idle, walk, blinkAt, poseFigure, poseGiant, setTower, setDebris } = L;
  const s = shotAt(f).name[0];
  let cam, light = 'night', floors = 11, bitten = 0;
  // defaults: everything off-stage, then each shot puts its cast in place
  const off = [0, -100, 0];
  for (const p of [W.kid, W.mayor, W.dad, ...W.crowd]) poseFigure(p, { pos: off, visible: false });
  poseGiant(W.giant, { visible: false });
  W.podium.visible = false; W.sandwich.visible = false; W.flash.visible = false; W.leaves.visible = false;
  W.plates.forEach((p) => { p.visible = false; });
  setDebris(W.debris, [0, 0, 0], -1);
  W.clouds.forEach((c, i) => { c.position.set(-500 + i * 170, 230 + (i % 3) * 30, -700 - (i % 2) * 150); });
  const life = (fig, seed, extra = {}) => poseFigure(fig, { ...idle(f, seed), blink: blinkAt(f, seed), ...extra });

  if (s === 'A' || s === 'B') {
    floors = f < 125 ? 12 : 11;
    const lean = s === 'A' ? lerp(0.55, 0.78, ss(seg(f, 0, 114))) : (f < 125 ? lerp(0.78, 0.98, easeOut(seg(f, 114, 123))) : lerp(0.98, 0.7, ss(seg(f, 126, 170))));
    const jaw = s === 'A' ? lerp(0.15, 0.85, ss(seg(f, 20, 110))) : (f < 121 ? 0.9 : f < 126 ? lerp(0.9, 0, seg(f, 121, 125)) : 0.12 + 0.1 * Math.abs(Math.sin(f * 0.35)));
    poseGiant(W.giant, { pos: GIANT, lean, head: [0.06 * Math.sin(f * 0.04), lean * 0.75], jaw, armL: [lean + 0.25, -0.1], armR: [lean + 0.55, 0.05] });
    setDebris(W.debris, [0, 34.5, -2], f - 125, 1.3);
    cam = s === 'A' ? camFromKeys([[0, [-52, 14, 44], [-2, 30, -10], 46], [114, [-42, 17, 36], [-1, 31, -9], 44]], f)
      : shake(camFromKeys([[114, [13, 30, 24], [0, 36, -6], 42], [180, [11, 31, 21], [0, 34, -6], 42]], f), f, 125, 0.6, 10);
  } else if (s === 'C') {
    light = 'day';
    W.crowd.slice(0, 4).forEach((p, i) => {
      const dir = i % 2 ? -1 : 1, x = dir * (-9 + (f - 180) * 0.09 + i * 3.2);
      poseFigure(p, { ...walk(f, 0.24, i), blink: blinkAt(f, i), pos: [x, 0, 23 - i * 1.6], ry: dir * Math.PI / 2, expr: 'neutral' });
    });
    cam = camFromKeys([[180, [4, 1.4, 34], [0, 12, 0], 50], [234, [3, 1.5, 33], [0, 15, 0], 48]], f);
  } else if (s === 'D') {
    light = 'day';
    W.podium.visible = true; W.podium.position.set(-6, 0, 17.4);
    const g = seg(f, 254, 264);
    life(W.mayor, 3, { pos: [-6, 0, 16.6], expr: f > 258 ? 'determined' : 'neutral', armR: [lerp(0, 1.6, easeOut(g)), lerp(0, 0.9, easeOut(g))], head: [lerp(0, 0.35, easeOut(g)), 0.05] });
    W.leaves.visible = f > 250; L.setLeaves(W.leaves, [-6, 1.2, 19], f, 14);
    cam = camFromKeys([[234, [-5.2, 2.7, 22], [-6, 2.5, 16.6], 34], [280, [-5.6, 2.6, 21], [-6, 2.55, 16.6], 32]], f);
  } else if (s === 'E') {
    light = 'day';
    const g = seg(f, 300, 310);
    life(W.dad, 5, { pos: [6, 0, 18], ry: -0.3, expr: 'angry', armR: [lerp(0, 1.5, easeOut(g)), lerp(0, -0.5, easeOut(g))], head: [lerp(0, -0.5, easeOut(g)), 0.15 * easeOut(g)] });
    cam = camFromKeys([[280, [5.2, 2.6, 23], [6, 2.6, 18], 34], [351, [4.6, 2.7, 22.2], [6, 2.6, 18], 32]], f);
  } else if (s === 'F' || s === 'G' || s === 'H' || s === 'I' || s === 'J' || s === 'K' || s === 'L') {
    bitten = f >= 711 ? 1 : 0;
    const raise = s === 'F' ? easeOut(seg(f, 388, 398)) : 1;
    let kp = { pos: KID, ry: Math.PI, expr: 'determined', armR: [lerp(0, 1.25, raise), 0], head: [0, 0] };
    if (s === 'G') kp = { ...kp, head: [0, lerp(0.1, 0.6, ss(seg(f, 474, 520)))], expr: 'worried', armR: [1.7, 0] };
    if (s === 'H') kp = { ...kp, head: [0, lerp(0.75, 0.45, ss(seg(f, 600, 645)))], expr: 'scared', armR: [lerp(1.9, 2.4, ss(seg(f, 575, 640))), 0] };
    if (s === 'I') kp = { ...kp, head: [0, 0.35], expr: 'scared', armR: [2.1, 0], armL: [0.9, 0.4], lean: f > 711 ? -0.12 : 0 };
    if (s === 'J') kp = { ...kp, head: [0.05, 0.32], expr: 'awe', armR: [lerp(2.1, 0.6, ss(seg(f, 736, 760))), 0] };
    if (s === 'K') kp = { ...kp, head: [0, 0.35], expr: 'sad', armR: [0.6, 0] };
    if (s === 'L') {
      const put = ss(seg(f, 846, 878));
      kp = { pos: [1.5, ROOF11, -2.4], ry: Math.PI, expr: 'smile', lean: lerp(0, 0.45, put) * (1 - seg(f, 892, 910)), armR: [lerp(0.6, 1.5, put), 0], armL: [lerp(0, 1.2, put), 0], head: [0, -0.2] };
      W.sandwich.visible = true;
      W.sandwich.position.set(1.5, lerp(35.1, 34.02, put), lerp(-3.1, -4.55, put));
    }
    life(W.kid, 1, kp);
    W.flash.visible = s !== 'L' && f >= 393;
    // the giant: hidden until H, then rises behind the roof and leans down
    if (s === 'H' || s === 'I' || s === 'J' || s === 'K') {
      const lean = s === 'H' ? lerp(-0.08, 0.86, ss(seg(f, 590, 645))) : s === 'I' ? (f < 704 ? 0.86 : f < 712 ? lerp(0.86, 0.98, easeOut(seg(f, 704, 710))) : lerp(0.98, 0.84, ss(seg(f, 712, 734)))) : 0.84;
      const jaw = s === 'I' ? (f < 704 ? ss(seg(f, 653, 690)) : f < 711 ? lerp(1, 0, seg(f, 705, 710)) : 0.15 + 0.1 * Math.abs(Math.sin(f * 0.4))) : s === 'K' ? 0.18 : 0;
      const eyes = s === 'K' ? lerp(1, 0.45, ss(seg(f, 782, 795))) : 1;
      poseGiant(W.giant, { pos: [0.5, s === 'H' ? lerp(-14, 0, easeOut(seg(f, 575, 610))) : 0, -24], lean, head: [s === 'K' ? 0.1 * Math.sin(f * 0.05) : 0, lean * 0.8, s === 'K' ? 0.18 : 0], jaw, eyes, armL: [lean + 0.3, -0.1], armR: [lean + 0.3, 0.1] });
    }
    setDebris(W.debris, [-2.3, 32.5, -3], f - 711, 1);
    if (s === 'G') W.clouds.forEach((c, i) => {   // a cloud bank in front of the moon slides apart on "moved"
      const k = ss(seg(f, 515, 570)), side = i % 2 ? 1 : -1;
      c.position.set(80 + (i - 3) * 55 + side * k * 260, 300 + (i % 3) * 25, -820 + (i % 2) * 40);
    });
    if (s === 'F') cam = camFromKeys([[351, [6.5, 36.5, -7], [1.8, 34.6, 2], 42], [474, [4.6, 35.6, -4.6], [2, 34.9, 2], 38]], f);
    if (s === 'G') cam = camFromKeys([[474, [3, 34.4, 5.2], [40, 160, -400], 46], [575, [2.8, 34.3, 5.6], [30, 175, -400], 50]], f);
    if (s === 'H') cam = camFromKeys([[575, [3.6, 34.2, 8.5], [0, 46, -20], 52], [651, [3.4, 34.4, 7.8], [0, 40, -12], 50]], f);
    if (s === 'I') cam = shake(camFromKeys([[651, [5.2, 34.6, 11], [0.3, 38.2, -5], 56], [700, [4.6, 34.8, 9.6], [0.3, 37.6, -5], 54], [734, [4.9, 34.9, 10.2], [-0.8, 35.8, -4], 55]], f), f, 711, 0.5, 10);
    if (s === 'J') cam = camFromKeys([[734, [2.15, 35.75, -1.2], [2, 35.5, 2], 36], [774, [2.1, 35.7, -0.9], [2, 35.5, 2], 34]], f);
    if (s === 'K') cam = camFromKeys([[774, [15, 36.5, 9], [0, 37.5, -5], 46], [834, [13.5, 36.8, 8], [0, 37.8, -5], 44]], f);
    if (s === 'L') cam = camFromKeys([[834, [4.2, 35.3, -3.4], [1.5, 34.3, -4.3], 34], [923, [4.0, 35.6, -2.6], [1.5, 34.4, -4.3], 32]], f);
  } else if (s === 'M') {
    light = 'day';
    bitten = f < 962 ? 1 : 0;
    floors = 11 + ss(seg(f, 970, 990)) * 0.999 + (f >= 990 ? 0.001 : 0);
    W.crowd.forEach((p, i) => life(p, i + 7, { pos: [-9 + i * 3.6, 0, 13 + (i % 2) * 2.5], ry: Math.PI + (i - 2.5) * 0.15, head: [0, 0.6], expr: f > 985 ? 'awe' : 'worried', armL: f > 985 && i % 2 ? [2.6, 0.2] : [0, 0], armR: f > 985 ? [2.6, -0.2] : [0, 0] }));
    cam = camFromKeys([[923, [22, 5, 40], [0, 18, 0], 50], [1023, [20, 5.5, 36], [0, 27, 0], 50]], f);
  } else {
    light = 'dusk'; floors = 12;
    const ppl = [[W.kid, [1.5, ROOF12, -1]], [W.dad, [-1.5, ROOF12, 0]], [W.mayor, [3.4, ROOF12, 0.8]], [W.crowd[0], [-3.3, ROOF12, 1.2]], [W.crowd[1], [0, ROOF12, 2.4]], [W.crowd[3], [-0.2, ROOF12, -2.7]]];
    ppl.forEach(([p, pos], i) => {
      const up = easeOut(seg(f, 1030 + i * 3, 1048 + i * 3));
      life(p, i + 11, { pos, ry: Math.PI, expr: 'smile', head: [0, 0.4], armL: [lerp(0, 2.9, up), 0.1], armR: [lerp(0, 2.9, up), -0.1] });
      if (i < 5) { const pl = W.plates[i]; pl.visible = true; pl.position.set(pos[0], pos[1] + lerp(1.4, 2.55, up), pos[2] - lerp(0.6, 0.1, up)); }
    });
    poseGiant(W.giant, { pos: [0, 0, -25], lean: lerp(0.7, 0.8, ss(seg(f, 1023, 1091))), head: [0.05 * Math.sin(f * 0.05), 0.62, 0.08], jaw: lerp(0, 0.45, ss(seg(f, 1050, 1075))), eyes: 0.4, glow: 0.8, armL: [1.2, -0.1], armR: [1.2, 0.1] });
    cam = camFromKeys([[1023, [6, 38.4, 10], [0, 40, -6], 56], [1091, [5, 38.8, 8.5], [0, 41, -6], 56]], f);
  }
  setTower(W.tower, floors, bitten, [2, 0, 1, 3]);
  return { cam, light, shadowAt: [cam.look[0], Math.min(cam.look[1], 40), cam.look[2]] };
}
