/*
 * Epic piece sets (v2).
 *
 *  - "classic": tournament Staunton turned in boxwood and ebony (procedural
 *    wood grain, lacquer, green baize underneath).
 *  - "royal": the same refined Staunton silhouettes in polished gold against
 *    obsidian with gold collars.
 *  - statueize(): turns the figure sets (soldiers, landmarks, animals) into
 *    museum statues — white marble against dark bronze, gold leaf accents —
 *    instead of multi-coloured toys.
 *
 * Model space: base at y = 0, front faces +z, one square = 1 unit.
 */
import { THREE, G, Builder } from './kit.js';

const PI = Math.PI;
const V2 = (x, y) => new THREE.Vector2(x, y);

/** Smooth lathe: control points [r, y] → Catmull-Rom curve, sharp where a point is repeated. */
function smoothLathe(ctrl, seg = 64, samples = 6) {
  const pts = [];
  for (let i = 0; i < ctrl.length - 1; i++) {
    const p0 = ctrl[Math.max(0, i - 1)], p1 = ctrl[i], p2 = ctrl[i + 1], p3 = ctrl[Math.min(ctrl.length - 1, i + 2)];
    const sharp = p1[2] === 1 || p2[2] === 1;
    for (let k = 0; k < samples; k++) {
      const t = k / samples;
      if (sharp) { pts.push(V2(p1[0] + (p2[0] - p1[0]) * t, p1[1] + (p2[1] - p1[1]) * t)); continue; }
      const t2 = t * t, t3 = t2 * t;
      const f = (a, b, c, d) => 0.5 * (2 * b + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t2 + (-a + 3 * b - 3 * c + d) * t3);
      pts.push(V2(Math.max(0, f(p0[0], p1[0], p2[0], p3[0])), f(p0[1], p1[1], p2[1], p3[1])));
    }
  }
  const last = ctrl[ctrl.length - 1];
  pts.push(V2(Math.max(0, last[0]), last[1]));
  return new THREE.LatheGeometry(pts, seg);
}

// ------------------------------------------------------------------ materials
const texCache = {};
function woodTexture(kind) {
  if (texCache[kind]) return texCache[kind];
  const c = document.createElement('canvas'); c.width = 256; c.height = 512;
  const g = c.getContext('2d');
  const light = kind === 'box';
  g.fillStyle = light ? '#E8D3AE' : '#2A1C15'; g.fillRect(0, 0, 256, 512);
  // long vertical grain with gentle waves and a few darker growth lines
  let seed = light ? 7 : 13; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < 90; i++) {
    const x0 = rnd() * 256, w = 0.6 + rnd() * (light ? 2.2 : 1.6), amp = 2 + rnd() * 6, fr = 0.004 + rnd() * 0.01, ph = rnd() * 6;
    const a = light ? 0.05 + rnd() * 0.12 : 0.06 + rnd() * 0.16;
    g.strokeStyle = light ? `rgba(150,105,55,${a})` : `rgba(${rnd() < 0.5 ? '90,60,40' : '10,6,4'},${a})`;
    g.lineWidth = w; g.beginPath();
    for (let y = 0; y <= 512; y += 8) { const x = x0 + Math.sin(y * fr + ph) * amp; if (y === 0) g.moveTo(x, y); else g.lineTo(x, y); }
    g.stroke();
  }
  const tx = new THREE.CanvasTexture(c);
  tx.colorSpace = THREE.SRGBColorSpace; tx.wrapS = tx.wrapT = THREE.RepeatWrapping; tx.repeat.set(2, 1); tx.anisotropy = 4;
  return (texCache[kind] = tx);
}
const matCache = {};
function M(key, make) { return matCache[key] || (matCache[key] = make()); }
const phys = (o) => new THREE.MeshPhysicalMaterial(o);

function stauntonMats(style, color) {
  const w = color === 'w';
  if (style === 'royal') {
    return {
      body: w ? M('roy-gold', () => phys({ color: '#E3BC63', metalness: 1, roughness: 0.2, clearcoat: 0.4, clearcoatRoughness: 0.12, envMapIntensity: 1.15 }))
        : M('roy-obs', () => phys({ color: '#0D0D12', metalness: 0.15, roughness: 0.07, clearcoat: 1, clearcoatRoughness: 0.04, envMapIntensity: 1.2 })),
      accent: w ? M('roy-ruby', () => phys({ color: '#7E1424', metalness: 0.1, roughness: 0.12, clearcoat: 1, clearcoatRoughness: 0.05 }))
        : M('roy-gold2', () => phys({ color: '#D9AE52', metalness: 1, roughness: 0.24, envMapIntensity: 1.1 })),
      dark: M('roy-dark', () => phys({ color: '#14110D', roughness: 0.35, metalness: 0.3 })),
      felt: M('felt', () => phys({ color: '#1E4A2C', roughness: 1, sheen: 1, sheenColor: new THREE.Color('#3D7A50') }))
    };
  }
  return {
    body: w ? M('boxwood', () => phys({ color: '#FFFFFF', map: woodTexture('box'), roughness: 0.34, clearcoat: 0.7, clearcoatRoughness: 0.16, envMapIntensity: 0.9 }))
      : M('ebony', () => phys({ color: '#FFFFFF', map: woodTexture('ebony'), roughness: 0.26, clearcoat: 0.85, clearcoatRoughness: 0.1, envMapIntensity: 1 })),
    accent: w ? M('boxwood-d', () => phys({ color: '#C9A36A', roughness: 0.32, clearcoat: 0.7 })) : M('ebony-d', () => phys({ color: '#3A2618', roughness: 0.3, clearcoat: 0.8 })),
    dark: w ? M('box-dark', () => phys({ color: '#5A3E22', roughness: 0.45 })) : M('eb-dark', () => phys({ color: '#0A0705', roughness: 0.4 })),
    felt: M('felt', () => phys({ color: '#1E4A2C', roughness: 1, sheen: 1, sheenColor: new THREE.Color('#3D7A50') }))
  };
}

// ------------------------------------------------------------------ shared parts
// base: green baize, a stepped plinth with a bead, then the waist (sharp points marked with 1)
const BASE = [[0, 0.012, 1], [0.345, 0.012, 1], [0.362, 0.024], [0.366, 0.044], [0.358, 0.062], [0.338, 0.072, 1], [0.334, 0.08], [0.338, 0.09], [0.326, 0.102], [0.3, 0.112], [0.275, 0.126]];
function felt(b, mats, r = 0.345) { b.add(G.cyl(r, r, 0.012, 56), mats.felt, [0, 0.006, 0]); }
function collarRing(b, mats, r, y, style) { if (style === 'royal') b.add(G.tor(r, 0.013, 10, 56), mats.accent, [0, y, 0], [PI / 2, 0, 0]); }

/** Thinner muzzle and ears: scale the extrusion depth along the head. */
function taper(geo, fn) {
  const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) p.setZ(i, p.getZ(i) * fn(p.getX(i), p.getY(i)));
  geo.computeVertexNormals();
  return geo;
}

// Horse head silhouette: x forward (nose), y up. [x,y] = lineTo, [cx,cy,x,y] = quadratic curve.
const HORSE = [[-0.2, 0], [0.165, 0], [0.19, 0.1, 0.125, 0.2], [0.1, 0.265, 0.19, 0.305], [0.29, 0.325, 0.33, 0.375], [0.365, 0.425, 0.33, 0.47], [0.27, 0.505, 0.205, 0.535], [0.14, 0.575, 0.125, 0.64], [0.112, 0.7], [0.075, 0.79], [0.035, 0.705], [-0.05, 0.685, -0.105, 0.605], [-0.205, 0.485, -0.225, 0.3], [-0.245, 0.15, -0.2, 0]];
const MANE = [[-0.1, 0.63], [-0.16, 0.6], [-0.135, 0.56], [-0.2, 0.52], [-0.17, 0.48], [-0.235, 0.43], [-0.2, 0.39], [-0.255, 0.33], [-0.22, 0.3], [-0.265, 0.22], [-0.23, 0.2], [-0.25, 0.12], [-0.205, 0.12], [-0.185, 0.3], [-0.14, 0.48], [-0.08, 0.6]];

export function staunton(type, color, style = 'classic') {
  const mats = stauntonMats(style, color);
  const B = mats.body;
  const b = new Builder();
  felt(b, mats);
  switch (type) {
    case 'p': {
      b.add(smoothLathe(BASE.concat([[0.235, 0.15], [0.19, 0.18], [0.155, 0.225], [0.132, 0.28], [0.12, 0.335], [0.15, 0.352], [0.176, 0.366, 1], [0.176, 0.38, 1], [0.16, 0.392], [0.11, 0.405], [0, 0.41, 1]])), B);
      b.add(G.sph(0.142, 40, 28), B, [0, 0.53, 0]);
      collarRing(b, mats, 0.168, 0.373, style);
      break;
    }
    case 'r': {
      b.add(smoothLathe(BASE.concat([[0.255, 0.152], [0.228, 0.19], [0.21, 0.26], [0.2, 0.36], [0.198, 0.42], [0.225, 0.445], [0.246, 0.462, 1], [0.246, 0.48, 1], [0.235, 0.49], [0.252, 0.51], [0.262, 0.53, 1], [0.262, 0.66, 1], [0.25, 0.672, 1], [0.205, 0.672, 1], [0.205, 0.62, 1], [0, 0.62, 1]])), B);
      for (let i = 0; i < 6; i++) { const a = (i / 6) * PI * 2 + PI / 6; b.add(G.rbox(0.13, 0.085, 0.06, 0.012), B, [Math.cos(a) * 0.232, 0.705, Math.sin(a) * 0.232], [0, -a + PI / 2, 0]); }
      collarRing(b, mats, 0.24, 0.47, style);
      break;
    }
    case 'n': {
      b.add(smoothLathe(BASE.concat([[0.26, 0.15], [0.245, 0.168, 1], [0.2, 0.175, 1], [0, 0.175, 1]])), B);
      const head = taper(G.shape(HORSE, 0.2, 0.032, 18), (x, y) => 1 - 0.32 * Math.min(1, Math.max(0, (x - 0.05) / 0.3)) - (y > 0.66 ? 0.25 : 0));
      b.add(head, B, [0, 0.15, -0.015], [0, -PI / 2, 0]);
      b.add(G.shape(MANE, 0.07, 0.014, 8), style === 'royal' ? mats.accent : mats.accent, [0, 0.15, -0.015], [0, -PI / 2, 0]);
      // eyes and nostrils (z after rotation = the shape's x)
      b.pair(G.sph(0.022, 14, 10), mats.dark, [0.112, 0.72, 0.125]);
      b.pair(G.sph(0.016, 10, 8), mats.dark, [0.088, 0.585, 0.3]);
      if (style === 'royal') b.add(G.tor(0.205, 0.011, 8, 48), mats.accent, [0, 0.163, 0], [PI / 2, 0, 0]);
      break;
    }
    case 'b': {
      b.add(smoothLathe(BASE.concat([[0.24, 0.15], [0.19, 0.18], [0.152, 0.235], [0.128, 0.31], [0.114, 0.4], [0.11, 0.45], [0.152, 0.462], [0.178, 0.474, 1], [0.178, 0.49, 1], [0.15, 0.5], [0.118, 0.508], [0.13, 0.53], [0.158, 0.575], [0.17, 0.63], [0.163, 0.69], [0.14, 0.75], [0.098, 0.805], [0.045, 0.838], [0, 0.846, 1]])), B);
      b.add(G.sph(0.022, 12, 8), B, [0, 0.852, 0]);
      b.add(G.sph(0.046, 20, 14), B, [0, 0.895, 0]);
      b.add(G.rbox(0.2, 0.024, 0.07, 0.008), mats.dark, [0.045, 0.71, 0.125], [0, 0.18, 0.72]);
      collarRing(b, mats, 0.168, 0.482, style);
      break;
    }
    case 'q': {
      b.add(smoothLathe(BASE.concat([[0.252, 0.15], [0.2, 0.18], [0.158, 0.25], [0.13, 0.36], [0.116, 0.48], [0.112, 0.55], [0.165, 0.572], [0.19, 0.588, 1], [0.19, 0.606, 1], [0.17, 0.618], [0.122, 0.632], [0.128, 0.66], [0.16, 0.72], [0.2, 0.795], [0.212, 0.815, 1], [0.206, 0.83, 1], [0.15, 0.838], [0.1, 0.858], [0, 0.866, 1]])), B);
      for (let i = 0; i < 10; i++) { const a = (i / 10) * PI * 2; b.add(G.sph(0.029, 12, 10), B, [Math.cos(a) * 0.2, 0.835, Math.sin(a) * 0.2]); }
      b.add(G.sph(0.058, 24, 16), B, [0, 0.918, 0]);
      b.add(G.sph(0.022, 12, 8), style === 'royal' ? mats.accent : B, [0, 0.985, 0]);
      collarRing(b, mats, 0.18, 0.597, style);
      break;
    }
    case 'k': {
      b.add(smoothLathe(BASE.concat([[0.258, 0.15], [0.205, 0.18], [0.162, 0.26], [0.134, 0.4], [0.12, 0.56], [0.118, 0.6], [0.172, 0.622], [0.198, 0.638, 1], [0.198, 0.656, 1], [0.178, 0.668], [0.126, 0.682], [0.132, 0.71], [0.168, 0.78], [0.2, 0.855], [0.204, 0.875, 1], [0.196, 0.89, 1], [0.15, 0.898], [0.1, 0.92], [0, 0.93, 1]])), B);
      b.add(G.sph(0.05, 20, 14), B, [0, 0.95, 0]);
      b.add(G.rbox(0.062, 0.215, 0.062, 0.012), B, [0, 1.06, 0]);
      b.add(G.rbox(0.17, 0.058, 0.062, 0.012), B, [0, 1.085, 0]);
      collarRing(b, mats, 0.19, 0.647, style);
      if (style === 'royal') b.add(G.sph(0.022, 12, 8), mats.accent, [0, 1.085, 0.033]);
      break;
    }
    default: break;
  }
  return b.build();
}
export const classic = (type, color) => staunton(type, color, 'classic');
export const royal = (type, color) => staunton(type, color, 'royal');

// ------------------------------------------------------------------ statues
const STATUE = {
  w: { // white marble, gold leaf
    main: (L) => M('mar' + L, () => phys({ color: ['#C9C3B8', '#E2DDD3', '#F3F0E9'][L], roughness: 0.42, clearcoat: 0.35, clearcoatRoughness: 0.3, sheen: 0.25, sheenColor: new THREE.Color('#ffffff') })),
    accent: () => M('mar-gold', () => phys({ color: '#D8B25B', metalness: 1, roughness: 0.27 })),
    dark: () => M('mar-dark', () => phys({ color: '#3A342D', roughness: 0.5 }))
  },
  b: { // dark patinated bronze, bright gold
    main: (L) => M('brz' + L, () => phys({ color: ['#2A1C12', '#4A3221', '#6E4F33'][L], metalness: 0.88, roughness: 0.4, envMapIntensity: 1.1 })),
    accent: () => M('brz-gold', () => phys({ color: '#C99E46', metalness: 1, roughness: 0.25 })),
    dark: () => M('brz-dark', () => phys({ color: '#0D0907', roughness: 0.45, metalness: 0.4 }))
  }
};
const hsl = {};
function roleOf(m) {
  if (!m || !m.color) return { role: 'main', L: 1 };
  m.color.getHSL(hsl);
  const L = hsl.l, S = hsl.s;
  const goldish = m.metalness > 0.5 && hsl.h > 0.06 && hsl.h < 0.17 && S > 0.35;
  const team = S > 0.45 && L > 0.25 && L < 0.7 && m.metalness < 0.5; // the old blue/red team colours
  if (goldish || team) return { role: 'accent' };
  if (L < 0.12) return { role: 'dark' };
  return { role: 'main', L: L < 0.35 ? 0 : L < 0.7 ? 1 : 2 };
}
export function statueize(build) {
  return (type, color) => {
    const g = build(type, color);
    const P = STATUE[color === 'w' ? 'w' : 'b'];
    g.traverse((o) => {
      if (!o.isMesh) return;
      const r = roleOf(o.material);
      o.material = r.role === 'accent' ? P.accent() : r.role === 'dark' ? P.dark() : P.main(color === 'w' ? Math.max(1, r.L) : r.L);
    });
    return g;
  };
}
