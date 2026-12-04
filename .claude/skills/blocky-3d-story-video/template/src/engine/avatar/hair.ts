// Hair and hats: separate faceted low-poly meshes sitting on the head (head: radius 0.6, height 1.2, origin at the chin).
import * as THREE from "three";

export type HairStyle = "sidePart" | "bob" | "long" | "ponytail" | "tufts" | "bun" | "curly" | "spikyTop" | "bald" | "beanie" | "rainHat" | "cap";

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
