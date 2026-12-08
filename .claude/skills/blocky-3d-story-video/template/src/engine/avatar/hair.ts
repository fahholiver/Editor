// Hair and hats: separate faceted low-poly meshes sitting on the head (head: radius 0.6, height 1.2, origin at the chin).
import * as THREE from "three";

export type HairStyle = "sidePart" | "bob" | "long" | "ponytail" | "tufts" | "bun" | "curly" | "spikyTop" | "bald" | "beanie" | "rainHat" | "cap"
  | "messy" | "fluffy" | "wavy" | "messyBun" | "longFringe";   // kit 2026-12-08

const cap = (r: number, h: number, seg = 9) => {
  // faceted dome covering the top of the head
  const g = new THREE.SphereGeometry(r, seg, 4, 0, Math.PI * 2, 0, Math.PI / 2);
  g.scale(1, h / r, 1);
  return g;
};
const add = (grp: THREE.Group, geo: THREE.BufferGeometry, mat: THREE.Material, p: [number, number, number], rot: [number, number, number] = [0, 0, 0], s: [number, number, number] = [1, 1, 1]) => {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(...p); m.rotation.set(...rot); m.scale.set(...s);
  m.castShadow = true;
  grp.add(m);
  return m;
};

export const buildHair = (style: HairStyle, color: string) => {
  const grp = new THREE.Group();
  if (style === "bald") return grp;
  const mat = new THREE.MeshStandardMaterial({ color, roughness: 0.75, flatShading: true });
  const R = 0.66;
  const spike = new THREE.ConeGeometry(0.16, 0.42, 4);
  const box = new THREE.BoxGeometry(1, 1, 1);
  switch (style) {
    case "sidePart": { // H01: smooth swept cap sitting low on the forehead, lower on one side, short pointed sideburns
      const smooth = new THREE.MeshStandardMaterial({ color, roughness: 0.75 });
      // hairline: high over the forehead (tilted back), lower at the back; tilted sideways so one side sits lower
      const dome = new THREE.SphereGeometry(0.71, 16, 8, 0, Math.PI * 2, 0, Math.PI * 0.5);
      add(grp, dome, smooth, [0, 0.8, -0.05], [-0.3, 0, -0.14], [1, 0.86, 1.03]);
      add(grp, new THREE.SphereGeometry(0.3, 10, 6), smooth, [0.22, 1.0, 0.34], [0, 0, -0.3], [1.25, 0.5, 1]); // the swept fringe bulge
      for (const sx of [-1, 1]) add(grp, spike, smooth, [sx * 0.59, 0.72, 0.1], [Math.PI, 0, 0], [0.3, 0.6, 0.8]);
      break;
    }
    case "bob": // H02: shoulder-length straight bob with a straight fringe
      add(grp, cap(R, 0.4), mat, [0, 0.9, 0]);
      add(grp, box, mat, [0, 0.42, -0.34], [0, 0, 0], [1.34, 1.05, 0.66]);
      for (const sx of [-1, 1]) add(grp, box, mat, [sx * 0.6, 0.45, 0], [0, 0, 0], [0.16, 1.0, 0.9]);
      add(grp, box, mat, [0, 0.98, 0.52], [0, 0, 0], [1.1, 0.2, 0.16]);
      break;
    case "long": // H03: long layered hair, one thick lock in front of the shoulder
      add(grp, cap(R + 0.04, 0.48), mat, [0, 0.9, 0]);
      add(grp, box, mat, [0, 0.1, -0.4], [0.08, 0, 0], [1.4, 1.9, 0.6]);
      add(grp, box, mat, [0.62, 0.0, 0.2], [0, 0, 0.08], [0.34, 1.8, 0.4]);
      add(grp, box, mat, [-0.62, 0.45, 0.05], [0, 0, 0], [0.18, 1.0, 0.8]);
      add(grp, spike, mat, [0.2, 0.98, 0.5], [1.75, 0, 0.9], [1.1, 1.1, 0.6]);
      break;
    case "ponytail": // H04
      add(grp, cap(R + 0.02, 0.46), mat, [0, 0.9, 0]);
      add(grp, box, mat, [0, 0.65, -0.3], [0, 0, 0], [1.3, 0.6, 0.7]);
      add(grp, box, mat, [0.5, -0.1, -0.2], [0, 0, 0.12], [0.36, 1.7, 0.36]);
      break;
    case "tufts": // H05
      add(grp, cap(R, 0.36), mat, [0, 0.92, 0]);
      for (let i = 0; i < 6; i++) add(grp, spike, mat, [Math.cos(i * 1.05) * 0.36, 1.2, Math.sin(i * 1.05) * 0.36], [Math.sin(i) * 0.5, 0, Math.cos(i * 2) * 0.5], [0.8, 0.7, 0.8]);
      break;
    case "bun": // H06
      add(grp, cap(R, 0.4), mat, [0, 0.9, 0]);
      add(grp, new THREE.IcosahedronGeometry(0.26, 0), mat, [0, 1.42, -0.1]);
      break;
    case "curly": // H07
      for (let i = 0; i < 9; i++) add(grp, new THREE.IcosahedronGeometry(0.3, 0), mat, [Math.cos(i * 0.7) * 0.42 * (i < 8 ? 1 : 0), 0.95 + (i % 3) * 0.13, Math.sin(i * 0.7) * 0.42 * (i < 8 ? 1 : 0) - 0.05]);
      break;
    case "spikyTop": // H08
      add(grp, cap(R, 0.3), mat, [0, 0.92, 0]);
      for (let i = 0; i < 7; i++) add(grp, spike, mat, [Math.cos(i * 0.9) * 0.3, 1.32, Math.sin(i * 0.9) * 0.3], [0, i, 0], [0.9, 1.3, 0.9]);
      break;
    case "rainHat": // a domed hat with a wide brim, lower at the back
      mat.flatShading = false;
      add(grp, cap(R + 0.04, 0.6, 20), mat, [0, 0.8, 0]);
      add(grp, new THREE.CylinderGeometry(R + 0.42, R + 0.5, 0.09, 24), mat, [0, 0.82, -0.06], [-0.12, 0, 0]);
      break;
    case "cap": // a work cap: smooth crown, flat bill to the front, a short tuft of hair at the back (no logo)
      mat.flatShading = false;
      add(grp, cap(R + 0.04, 0.5, 20), mat, [0, 0.86, 0]);
      add(grp, new THREE.BoxGeometry(0.95, 0.05, 0.5), mat, [0, 0.9, 0.72], [-0.12, 0, 0]);
      add(grp, new THREE.CylinderGeometry(R + 0.05, R + 0.05, 0.12, 20), mat, [0, 0.88, 0]);
      break;
    // ---- kit 2026-12-08: chunky, layered styles. Fringes stop above the eyes (y 0.66) so faces stay readable.
    case "messy": { // swept spiky chunks pointing up and back, a few strands falling over the forehead
      add(grp, cap(R + 0.03, 0.42, 12), mat, [0, 0.88, -0.02]);
      const chunk = new THREE.ConeGeometry(0.2, 0.62, 4);
      for (let i = 0; i < 11; i++) {
        const a = (i / 11) * Math.PI * 2, r = 0.34 + (i % 3) * 0.07;
        add(grp, chunk, mat, [Math.sin(a) * r, 1.18 + (i % 2) * 0.08, Math.cos(a) * r - 0.05], [-0.55 - Math.cos(a) * 0.5, a * 0.3, Math.sin(a) * 0.7], [1, 1 + (i % 3) * 0.15, 0.8]);
      }
      for (const [x, rz] of [[-0.26, 0.5], [0.04, -0.2], [0.3, -0.6]]) add(grp, chunk, mat, [x, 1.02, 0.5], [2.1, 0, rz], [0.9, 0.75, 0.7]);
      for (const sx of [-1, 1]) add(grp, box, mat, [sx * 0.6, 0.78, -0.02], [0, 0, 0], [0.14, 0.42, 0.7]);
      break;
    }
    case "fluffy": { // a soft layered mop: rounded chunks on top, at the sides and the back, a heavy fringe swept to one side
      add(grp, cap(R + 0.07, 0.5, 12), mat, [0, 0.84, -0.03]);
      const puff = new THREE.IcosahedronGeometry(0.26, 0);
      for (let i = 0; i < 14; i++) {
        const a = (i / 14) * Math.PI * 2; if (Math.cos(a) > 0.55) continue;   // nothing over the face: the fringe goes there
        add(grp, puff, mat, [Math.sin(a) * 0.6, Math.cos(a) < 0 ? 0.7 + (i % 3) * 0.12 : 0.95, Math.cos(a) * 0.58 - 0.05], [i, i * 2, 0], [1.05, 1.25, 1]);
      }
      for (let i = 0; i < 6; i++) add(grp, puff, mat, [(i - 2.5) * 0.2, 1.3 + (i % 2) * 0.07, -0.12 + (i % 3) * 0.1], [i, i, 0], [1.1, 0.9, 1.1]);
      const lock = new THREE.ConeGeometry(0.17, 0.62, 4);   // fringe locks sweeping down and across the forehead, stopping above the eyes
      for (let i = 0; i < 6; i++) add(grp, lock, mat, [-0.42 + i * 0.17, 0.98 - i * 0.02, 0.56], [2.75, 0, 0.55 + i * 0.05], [1.1, 1, 0.55]);
      add(grp, box, mat, [0, 1.12, 0.48], [0.2, 0, 0], [1.2, 0.26, 0.3]);
      for (const sx of [-1, 1]) add(grp, lock, mat, [sx * 0.62, 0.62, 0.15], [Math.PI, 0, 0], [1, 1.1, 1.2]);
      break;
    }
    case "wavy": { // chunky wavy strands in rows from the front to the back, sides down to the ears, back to the neck
      add(grp, cap(R + 0.04, 0.44, 12), mat, [0, 0.88, 0]);
      const bump = new THREE.IcosahedronGeometry(0.2, 0);
      for (let row = 0; row < 4; row++) for (let i = 0; i < 5; i++) {
        const x = (i - 2) * 0.24, z = 0.42 - row * 0.32;
        add(grp, bump, mat, [x, 1.22 + Math.sin(i * 1.7 + row) * 0.05 - Math.abs(x) * 0.2, z], [row, i, 0], [1.1, 0.8, 1.5]);
      }
      add(grp, box, mat, [0, 0.62, -0.42], [0, 0, 0], [1.3, 0.85, 0.5]);
      for (const sx of [-1, 1]) add(grp, box, mat, [sx * 0.61, 0.78, -0.05], [0, 0, 0], [0.16, 0.55, 0.8]);
      add(grp, box, mat, [0.12, 1.02, 0.52], [0.3, 0, -0.15], [0.9, 0.22, 0.2]);
      break;
    }
    case "messyBun": { // hair pulled up into a big loose bun on top, loose strands at the temples
      add(grp, cap(R + 0.03, 0.46, 12), mat, [0, 0.86, 0]);
      const lump = new THREE.IcosahedronGeometry(0.24, 0);
      for (let i = 0; i < 6; i++) add(grp, lump, mat, [Math.cos(i * 1.05) * 0.2, 1.5 + (i % 2) * 0.14, Math.sin(i * 1.05) * 0.2 - 0.08], [i, i * 2, 0], [1.1, 1, 1.1]);
      add(grp, lump, mat, [0, 1.78, -0.08], [0, 0, 0], [0.9, 0.9, 0.9]);
      for (const sx of [-1, 1]) add(grp, box, mat, [sx * 0.5, 0.62, 0.42], [0, 0, sx * -0.12], [0.13, 0.7, 0.13]);
      add(grp, box, mat, [0, 1.04, 0.5], [0.35, 0, 0], [1.0, 0.18, 0.16]);
      break;
    }
    case "longFringe": { // long straight hair down the back with a blunt fringe and thin locks framing the face
      add(grp, cap(R + 0.03, 0.46, 14), mat, [0, 0.88, -0.02]);
      add(grp, box, mat, [0, 1.06, 0.5], [0.18, 0, 0], [1.1, 0.16, 0.14]);
      add(grp, box, mat, [0, 0.05, -0.5], [0.06, 0, 0], [1.25, 2.1, 0.26]);
      for (const sx of [-1, 1]) add(grp, box, mat, [sx * 0.63, 0.25, 0.22], [0, 0, sx * 0.03], [0.12, 1.6, 0.36]);
      break;
    }
    case "beanie": // H11
      mat.flatShading = false;
      add(grp, cap(R + 0.03, 0.62, 20), mat, [0, 0.78, 0]);
      add(grp, new THREE.CylinderGeometry(R + 0.06, R + 0.06, 0.2, 20), mat, [0, 0.82, 0]);
      break;
  }
  return grp;
};

/** signature accessories (cast.json "extras"). Head parts in head space (origin at the chin, face toward +Z),
 *  body parts in avatar space (torso y 2..4, front at z = 0.5). */
export const buildExtras = (list: { kind: string; color: string; color2?: string }[]) => {
  const head = new THREE.Group(), body = new THREE.Group();
  for (const e of list) {
    const m = new THREE.MeshStandardMaterial({ color: e.color, roughness: 0.6 });
    const m2 = new THREE.MeshStandardMaterial({ color: e.color2 ?? e.color, roughness: 0.6 });
    if (e.kind === "glasses") {   // round frames over the painted eyes; clear lenses would hide the face, so frames only
      for (const sx of [-1, 1]) add(head, new THREE.TorusGeometry(0.15, 0.035, 8, 20), m, [sx * 0.21, 0.66, 0.6]);
      add(head, new THREE.BoxGeometry(0.14, 0.04, 0.04), m, [0, 0.69, 0.62]);
      for (const sx of [-1, 1]) add(head, new THREE.BoxGeometry(0.04, 0.04, 0.5), m, [sx * 0.37, 0.69, 0.36]);
    } else if (e.kind === "headphones") {   // band over the top, big cups over the ears (color2 = cups)
      add(head, new THREE.TorusGeometry(0.72, 0.06, 8, 24, Math.PI), m, [0, 0.66, -0.02]);
      for (const sx of [-1, 1]) add(head, new THREE.CylinderGeometry(0.24, 0.24, 0.2, 16), m2, [sx * 0.68, 0.62, 0], [0, 0, Math.PI / 2]);
    } else if (e.kind === "scarf") {   // a thick wrap where the head meets the torso, one tail down the front
      add(body, new THREE.BoxGeometry(2.08, 0.34, 1.12), m, [0, 3.96, 0]);
      add(body, new THREE.BoxGeometry(0.42, 1.05, 0.12), m2, [0.5, 3.35, 0.58], [0, 0, 0.06]);
    } else if (e.kind === "apron") {   // a bib apron over the shirt, down to the knees, pocket + waist ties in color2
      add(body, new THREE.BoxGeometry(1.5, 2.9, 0.06), m, [0, 2.45, 0.53]);
      add(body, new THREE.BoxGeometry(0.9, 0.45, 0.04), m2, [0, 2.3, 0.57]);
      add(body, new THREE.BoxGeometry(2.04, 0.12, 1.04), m2, [0, 2.9, 0]);
      for (const sx of [-1, 1]) add(body, new THREE.BoxGeometry(0.14, 0.06, 1.02), m, [sx * 0.6, 4.02, 0]);
    } else if (e.kind === "badge") {   // a plain name badge on the left chest (no text, no logo)
      add(body, new THREE.BoxGeometry(0.46, 0.26, 0.05), m, [0.52, 3.55, 0.58]);
      add(body, new THREE.BoxGeometry(0.46, 0.07, 0.06), m2, [0.52, 3.64, 0.585]);
    } else if (e.kind === "pendant" || e.kind === "chain") {   // a cord (pendant) or thin chain (chain) in a V, a stone (color2) at the bottom
      const t = e.kind === "chain" ? 0.04 : 0.06, len = 0.75;
      for (const sx of [-1, 1]) add(body, new THREE.BoxGeometry(t, len, t), m, [sx * 0.2, 3.7, 0.53], [0, 0, sx * -0.5]);
      if (e.kind === "chain") add(body, new THREE.BoxGeometry(0.17, 0.17, 0.05), m2, [0, 3.24, 0.55], [0, 0, Math.PI / 4]);   // a small diamond tag
      else add(body, new THREE.BoxGeometry(0.22, 0.3, 0.08), new THREE.MeshStandardMaterial({ color: e.color2 ?? e.color, roughness: 0.3, emissive: e.color2 ?? e.color, emissiveIntensity: 0.25 }), [0, 3.24, 0.56]);
    } else if (e.kind === "headband" || e.kind === "bow") {   // a band over the head from ear to ear (headband), and/or a bow at the top side (color2)
      if (e.kind === "headband") add(head, new THREE.TorusGeometry(0.69, 0.05, 8, 24, Math.PI), m, [0, 0.92, 0.12], [-0.25, 0, 0]);
      const bm = e.kind === "headband" ? m2 : m, bx = new THREE.BoxGeometry(0.2, 0.16, 0.07);
      for (const sx of [-1, 1]) add(head, bx, bm, [0.42 + sx * 0.14, 1.36, 0.28], [0, 0, sx * 0.5]);
      add(head, new THREE.BoxGeometry(0.1, 0.12, 0.1), bm, [0.42, 1.36, 0.3]);
    } else if (e.kind === "bandana") {   // a knotted neckerchief: a band at the neck and a triangle pointing down the chest
      add(body, new THREE.BoxGeometry(1.7, 0.18, 1.06), m, [0, 3.98, 0]);
      const tri = new THREE.CylinderGeometry(0.42, 0.01, 0.6, 3); tri.rotateY(Math.PI);
      add(body, tri, m, [0, 3.65, 0.54], [0, 0, 0], [1, 1, 0.12]);
    } else if (e.kind === "crossbag") {   // a small bag on a strap across the body (color2 = strap)
      add(body, new THREE.BoxGeometry(0.16, 2.6, 0.05), m2, [0, 3.0, 0.53], [0, 0, 0.72]);
      add(body, new THREE.BoxGeometry(0.62, 0.5, 0.3), m, [-1.0, 2.15, 0.25]);
    } else if (e.kind === "backpack") {   // a pack on the back, straps over the shoulders (color2 = straps)
      add(body, new THREE.BoxGeometry(1.5, 1.6, 0.62), m, [0, 3.0, -0.82]);
      add(body, new THREE.BoxGeometry(1.1, 0.5, 0.2), m2, [0, 2.6, -1.18]);
      for (const sx of [-1, 1]) {
        add(body, new THREE.BoxGeometry(0.22, 1.7, 0.05), m2, [sx * 0.55, 3.1, 0.52]);
        add(body, new THREE.BoxGeometry(0.22, 0.05, 1.05), m2, [sx * 0.55, 4.01, 0]);
      }
    }
  }
  return { head, body };
};
