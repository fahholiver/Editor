// Clothing is flat print on the boxes: canvas textures for the torso front, torso sides/back, sleeves and legs.
import * as THREE from "three";
import { drawFace, EXPRESSIONS, faceKey, type FaceOpts } from "./faces";

export type TorsoPrint =
  | { kind: "plain"; color: string }
  | { kind: "varsity"; color: string; strip: string; trim?: string } // open jacket over a tee: strip = tee colour
  | { kind: "stripes"; color: string; color2: string; bands?: number }
  | { kind: "plaid"; color: string; color2: string }
  | { kind: "coat"; color: string; trim: string } // buttoned, belted coat with a collar and pockets: trim = buttons, belt, seams
  // kit 2026-12-08
  | { kind: "hoodie"; color: string; strings?: string }                                   // hood opening, drawstrings, kangaroo pocket, ribbed hem
  | { kind: "jacket"; color: string; shirt: string; shirt2?: string; bands?: number }     // open jacket with a collar over a tee (shirt2 = stripes)
  | { kind: "blazer"; color: string; shirt: string; tie: string }                         // blazer over a shirt, loose tie
  | { kind: "laced"; color: string; lace: string };                                       // fitted top, laced front

export type Outfit = {
  torso: TorsoPrint;
  sleeves?: { color: string; length?: number; cuff?: string }; // length 0..1 of the arm covered (default 1); cuff = varsity-style striped cuff colour
  legs: { color: string; length?: number; shoes?: string; wash?: string; sole?: string; boots?: string; bootTop?: string }; // length < 1 = shorts (rest is skin); wash = faded denim; sole = sneaker sole; boots + bootTop = tall boots with a cuff
};

const cache = new Map<string, THREE.Texture>();
const tex = (key: string, w: number, h: number, draw: (g: CanvasRenderingContext2D) => void) => {
  let t = cache.get(key);
  if (!t) {
    const c = document.createElement("canvas");
    c.width = w; c.height = h;
    draw(c.getContext("2d")!);
    t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    cache.set(key, t);
  }
  return t;
};

const hem = (g: CanvasRenderingContext2D, S: number, trim: string, u0 = 0, u1 = 1) => {
  g.fillStyle = trim;
  g.fillRect(u0 * S, 0.935 * S, (u1 - u0) * S, 0.012 * S);
  g.fillRect(u0 * S, 0.968 * S, (u1 - u0) * S, 0.012 * S);
};

const body = (g: CanvasRenderingContext2D, S: number, p: TorsoPrint) => {
  g.fillStyle = p.color; g.fillRect(0, 0, S, S);
  if (p.kind === "stripes") {
    const n = p.bands ?? 7; g.fillStyle = p.color2;
    for (let i = 0; i < n; i++) g.fillRect(0, ((i * 2 + 1) / (n * 2)) * S, S, S / (n * 2));
  }
  if (p.kind === "plaid") {
    g.fillStyle = p.color2; g.globalAlpha = 0.55;
    for (let i = 0; i < 4; i++) { g.fillRect(((i * 2 + 1) / 8) * S, 0, S / 8, S); g.fillRect(0, ((i * 2 + 1) / 8) * S, S, S / 8); }
    g.globalAlpha = 1;
  }
};

/** torso front (2x2 studs). Varsity layout measured on the reference hero (report B 1.6). */
export const torsoFront = (p: TorsoPrint) =>
  tex("tf" + JSON.stringify(p), 512, 512, (g) => {
    const S = 512;
    body(g, S, p);
    if (p.kind === "varsity") {
      const trim = p.trim ?? "#f2efec";
      g.fillStyle = p.strip; g.fillRect(0.38 * S, 0, 0.205 * S, S);
      g.fillStyle = trim;
      for (const v of [0.09, 0.27, 0.45, 0.62, 0.79, 0.96]) { g.beginPath(); g.arc(0.36 * S, v * S, 0.015 * S, 0, Math.PI * 2); g.fill(); }
      for (const [u, lean] of [[0.17, 1], [0.87, -1]] as const) {
        g.save(); g.translate(u * S, 0.72 * S); g.rotate((lean * 6 * Math.PI) / 180); g.fillRect(-0.01 * S, -0.15 * S, 0.02 * S, 0.3 * S); g.restore();
      }
      hem(g, S, trim, 0, 0.33); hem(g, S, trim, 0.64, 1);
    }
    if (p.kind === "coat") {
      const dark = "rgba(0,0,0,0.28)", light = "rgba(255,255,255,0.16)";
      g.fillStyle = light; g.beginPath(); g.moveTo(0.5 * S, 0.3 * S); g.lineTo(0.2 * S, 0); g.lineTo(0.5 * S, 0); g.closePath(); g.fill();        // collar, two lapels
      g.beginPath(); g.moveTo(0.5 * S, 0.3 * S); g.lineTo(0.8 * S, 0); g.lineTo(0.5 * S, 0); g.closePath(); g.fill();
      g.strokeStyle = dark; g.lineWidth = 0.014 * S; g.beginPath(); g.moveTo(0.2 * S, 0); g.lineTo(0.5 * S, 0.3 * S); g.lineTo(0.8 * S, 0); g.stroke();
      g.beginPath(); g.moveTo(0.5 * S, 0.3 * S); g.lineTo(0.5 * S, S); g.stroke();                                                                   // front seam
      g.fillStyle = p.trim; for (const v of [0.4, 0.52, 0.76, 0.88]) { g.beginPath(); g.arc(0.56 * S, v * S, 0.024 * S, 0, Math.PI * 2); g.fill(); } // buttons
      g.fillStyle = dark; g.fillRect(0, 0.6 * S, S, 0.085 * S);                                                                                       // belt
      g.fillStyle = p.trim; g.fillRect(0.44 * S, 0.59 * S, 0.12 * S, 0.105 * S); g.fillStyle = p.color; g.fillRect(0.465 * S, 0.615 * S, 0.07 * S, 0.055 * S);
      g.strokeStyle = dark; for (const u of [0.1, 0.68]) g.strokeRect(u * S, 0.76 * S, 0.22 * S, 0.16 * S);                                           // pockets
      g.fillStyle = light; for (const u of [0.1, 0.68]) g.fillRect(u * S, 0.76 * S, 0.22 * S, 0.045 * S);
    }
    if (p.kind === "hoodie") {   // on a near-black hoodie the seams are drawn lighter, otherwise they would not show
      const c = new THREE.Color(p.color), lum = 0.3 * c.r + 0.59 * c.g + 0.11 * c.b;
      const dark = lum < 0.08 ? "rgba(255,255,255,0.16)" : "rgba(0,0,0,0.3)", light = "rgba(255,255,255,0.12)";
      g.fillStyle = dark; g.beginPath(); g.ellipse(0.5 * S, 0, 0.3 * S, 0.17 * S, 0, 0, Math.PI); g.fill();               // the hood's opening at the neck
      g.fillStyle = light; g.fillRect(0.18 * S, 0.0, 0.64 * S, 0.035 * S);
      g.strokeStyle = p.strings ?? "#f2f2f2"; g.lineWidth = 0.018 * S; g.lineCap = "round";
      for (const [u, d] of [[0.42, 0.02], [0.58, -0.02]] as const) { g.beginPath(); g.moveTo(u * S, 0.14 * S); g.lineTo((u + d) * S, 0.42 * S); g.stroke(); }
      g.fillStyle = p.strings ?? "#f2f2f2"; for (const u of [0.44, 0.56]) g.fillRect((u - 0.012) * S, 0.42 * S, 0.024 * S, 0.04 * S);
      g.fillStyle = dark; g.beginPath(); g.moveTo(0.26 * S, 0.62 * S); g.lineTo(0.74 * S, 0.62 * S); g.lineTo(0.82 * S, 0.9 * S); g.lineTo(0.18 * S, 0.9 * S); g.closePath(); g.fill();   // kangaroo pocket
      g.fillStyle = p.color; g.beginPath(); g.moveTo(0.28 * S, 0.645 * S); g.lineTo(0.72 * S, 0.645 * S); g.lineTo(0.79 * S, 0.88 * S); g.lineTo(0.21 * S, 0.88 * S); g.closePath(); g.fill();
      g.fillStyle = dark; for (let i = 0; i < 24; i++) g.fillRect((i / 24) * S, 0.93 * S, 0.012 * S, 0.07 * S);              // ribbed hem
    }
    if (p.kind === "jacket") {
      g.fillStyle = p.shirt; g.fillRect(0.3 * S, 0, 0.4 * S, S);
      if (p.shirt2) { const n = p.bands ?? 6; g.fillStyle = p.shirt2; for (let i = 0; i < n; i++) g.fillRect(0.3 * S, ((i * 2 + 1) / (n * 2)) * S, 0.4 * S, S / (n * 2)); }
      g.fillStyle = p.color;                                                                                                // lapels folding over the tee
      g.beginPath(); g.moveTo(0.3 * S, 0); g.lineTo(0.42 * S, 0); g.lineTo(0.3 * S, 0.34 * S); g.closePath(); g.fill();
      g.beginPath(); g.moveTo(0.7 * S, 0); g.lineTo(0.58 * S, 0); g.lineTo(0.7 * S, 0.34 * S); g.closePath(); g.fill();
      g.strokeStyle = "rgba(0,0,0,0.35)"; g.lineWidth = 0.012 * S;
      for (const u of [0.3, 0.7]) { g.beginPath(); g.moveTo(u * S, 0); g.lineTo(u * S, S); g.stroke(); }
      g.strokeStyle = "rgba(255,255,255,0.22)"; for (const [a, b] of [[0.42, 0.3], [0.58, 0.7]]) { g.beginPath(); g.moveTo(a * S, 0); g.lineTo(b * S, 0.34 * S); g.stroke(); }
      g.fillStyle = "rgba(0,0,0,0.25)"; for (const u of [0.08, 0.76]) g.fillRect(u * S, 0.66 * S, 0.16 * S, 0.02 * S);           // pocket slits
    }
    if (p.kind === "blazer") {
      g.fillStyle = p.shirt; g.beginPath(); g.moveTo(0.33 * S, 0); g.lineTo(0.67 * S, 0); g.lineTo(0.5 * S, 0.5 * S); g.closePath(); g.fill();
      g.fillStyle = "rgba(0,0,0,0.18)"; g.beginPath(); g.moveTo(0.4 * S, 0); g.lineTo(0.5 * S, 0.08 * S); g.lineTo(0.6 * S, 0); g.closePath(); g.fill();  // shirt collar
      g.save(); g.translate(0.5 * S, 0.05 * S); g.rotate(0.06); g.fillStyle = p.tie;                                     // a loose tie
      g.beginPath(); g.moveTo(-0.035 * S, 0); g.lineTo(0.035 * S, 0); g.lineTo(0.05 * S, 0.4 * S); g.lineTo(0, 0.47 * S); g.lineTo(-0.05 * S, 0.4 * S); g.closePath(); g.fill();
      g.fillRect(-0.045 * S, -0.01 * S, 0.09 * S, 0.05 * S); g.restore();
      g.strokeStyle = "rgba(255,255,255,0.2)"; g.lineWidth = 0.014 * S;
      g.beginPath(); g.moveTo(0.2 * S, 0); g.lineTo(0.5 * S, 0.5 * S); g.lineTo(0.8 * S, 0); g.stroke();
      g.strokeStyle = "rgba(0,0,0,0.35)"; g.beginPath(); g.moveTo(0.5 * S, 0.5 * S); g.lineTo(0.5 * S, S); g.stroke();
      g.fillStyle = "#c9c9cf"; for (const v of [0.62, 0.78]) { g.beginPath(); g.arc(0.55 * S, v * S, 0.022 * S, 0, Math.PI * 2); g.fill(); }
      g.fillStyle = "rgba(255,255,255,0.18)"; g.fillRect(0.1 * S, 0.3 * S, 0.17 * S, 0.02 * S);                                // breast pocket
    }
    if (p.kind === "laced") {
      g.fillStyle = "rgba(255,255,255,0.1)"; g.fillRect(0.38 * S, 0.1 * S, 0.24 * S, 0.8 * S);
      g.strokeStyle = p.lace; g.lineWidth = 0.014 * S;
      for (let i = 0; i < 6; i++) { const v0 = 0.14 + i * 0.12; g.beginPath(); g.moveTo(0.43 * S, v0 * S); g.lineTo(0.57 * S, (v0 + 0.1) * S); g.moveTo(0.57 * S, v0 * S); g.lineTo(0.43 * S, (v0 + 0.1) * S); g.stroke(); }
      g.fillStyle = p.lace; g.fillRect(0, 0, S, 0.04 * S); g.fillRect(0, 0.93 * S, S, 0.025 * S);                               // collar line + hem
    }
  });

export const torsoSide = (p: TorsoPrint) =>
  tex("ts" + JSON.stringify(p), 256, 256, (g) => {
    body(g, 256, p);
    if (p.kind === "varsity") hem(g, 256, p.trim ?? "#f2efec");
    if (p.kind === "coat") { g.fillStyle = "rgba(0,0,0,0.28)"; g.fillRect(0, 0.6 * 256, 256, 0.085 * 256); }
    if (p.kind === "hoodie") { g.fillStyle = "rgba(0,0,0,0.3)"; for (let i = 0; i < 12; i++) g.fillRect((i / 12) * 256, 0.93 * 256, 3, 0.07 * 256); }
    if (p.kind === "laced") { g.fillStyle = p.lace; g.fillRect(0, 0, 256, 0.04 * 256); g.fillRect(0, 0.93 * 256, 256, 0.025 * 256); }
  });

/** one arm side face (1x2 studs, v = 0 at the shoulder) */
export const armSide = (o: Outfit, skin: string) => {
  const s = o.sleeves ?? { color: o.torso.color };
  return tex("as" + JSON.stringify(s) + skin, 128, 256, (g) => {
    const len = s.length ?? 1;
    g.fillStyle = skin; g.fillRect(0, 0, 128, 256);
    g.fillStyle = s.color; g.fillRect(0, 0, 128, 256 * len);
    if (s.cuff) {
      g.fillStyle = s.cuff; g.fillRect(0, 256 * 0.87, 128, 256 * 0.13);
      g.fillStyle = s.color; g.fillRect(0, 256 * 0.905, 128, 4); g.fillRect(0, 256 * 0.95, 128, 4);
    }
  });
};

/** one leg side face (1x2 studs, v = 0 at the hip) */
export const legSide = (o: Outfit, skin: string) =>
  tex("ls" + JSON.stringify(o.legs) + skin, 128, 256, (g) => {
    const len = o.legs.length ?? 1;
    g.fillStyle = skin; g.fillRect(0, 0, 128, 256);
    g.fillStyle = o.legs.color; g.fillRect(0, 0, 128, 256 * len);
    const L = o.legs;
    if (L.wash && len >= 1) {   // faded denim: a lighter streak down the middle of the thigh and the knee
      const gr = g.createLinearGradient(0, 0, 128, 0); gr.addColorStop(0, "rgba(0,0,0,0)"); gr.addColorStop(0.5, L.wash); gr.addColorStop(1, "rgba(0,0,0,0)");
      g.globalAlpha = 0.55; g.fillStyle = gr; g.fillRect(0, 256 * 0.12, 128, 256 * 0.55); g.globalAlpha = 1;
      g.fillStyle = "rgba(0,0,0,0.18)"; g.fillRect(0, 256 * 0.8, 128, 4); g.fillRect(0, 256 * 0.84, 128, 3);          // crumpled hem
    }
    if (L.boots) {
      g.fillStyle = L.boots; g.fillRect(0, 256 * 0.55, 128, 256 * 0.45);
      if (L.bootTop) { g.fillStyle = L.bootTop; for (let x = 0; x < 128; x += 8) g.fillRect(x, 256 * 0.5 + ((x / 8) % 2) * 6, 8, 256 * 0.09); }
    } else {
      g.fillStyle = L.shoes ?? "#0c0a0e"; g.fillRect(0, 256 * 0.9, 128, 256 * 0.1);
      if (L.sole) { g.fillStyle = L.sole; g.fillRect(0, 256 * 0.955, 128, 256 * 0.045); }
    }
  });

/**
 * Head texture: wraps the full 360 degrees (u = 0.5 is the front), skin colour with the face decal projected onto the
 * front half so that it looks like the flat drawing when seen from the front (x_projected = sin(angle)).
 */
export const headTexture = (skin: string, expression: string, opts?: FaceOpts) =>
  tex("hd" + skin + faceKey(expression, opts), 1024, 512, (g) => {
    const spec = EXPRESSIONS[expression];
    if (!spec) throw new Error(`unknown expression "${expression}". Known: ${Object.keys(EXPRESSIONS).join(", ")}`);
    g.fillStyle = skin; g.fillRect(0, 0, 1024, 512);
    // depth painted into the skin: darker toward the sides and back, a shadow under the hairline and under the chin
    for (let x = 0; x < 1024; x += 4) { const ang = Math.abs((x / 1024 - 0.5) * Math.PI * 2), k = Math.min(1, Math.max(0, (ang - 0.75) / 1.3)); g.fillStyle = `rgba(70,30,22,${(0.3 * k * k).toFixed(3)})`; g.fillRect(x, 0, 4, 512); }
    const top = g.createLinearGradient(0, 0, 0, 150); top.addColorStop(0, "rgba(60,25,18,0.34)"); top.addColorStop(1, "rgba(60,25,18,0)"); g.fillStyle = top; g.fillRect(0, 0, 1024, 150);
    const chin = g.createLinearGradient(0, 430, 0, 512); chin.addColorStop(0, "rgba(60,25,18,0)"); chin.addColorStop(1, "rgba(60,25,18,0.36)"); g.fillStyle = chin; g.fillRect(0, 430, 1024, 82);
    const F = 512, face = document.createElement("canvas");
    face.width = face.height = F;
    drawFace(face.getContext("2d")!, F, spec, opts);
    // columns covering angles -80..80 degrees around the front
    for (let x = 0; x < 1024; x++) {
      const ang = (x / 1024 - 0.5) * Math.PI * 2;
      if (Math.abs(ang) > 1.4) continue;
      const sx = (0.5 + Math.sin(ang) / 2) * F;
      g.drawImage(face, sx, 0, 1, F, x, 0, 1, 512);
    }
  });
