/*
 * Character sets built from primitives:
 *  - Soldiers  : spearman, siege tower, cavalry, archer, general, sultan
 *  - Landmarks : Giza pyramid, Pisa, Big Ben, Galata Tower, Eiffel Tower, Hagia Sophia
 *  - Animals   : penguin, horse, elephant (fil!), bear, eagle, lion
 * Model space: base at y=0, front faces +z.
 */
import { G, Builder, mat, base } from './kit.js';

const PI = Math.PI;

// ================================================================= SOLDIERS
function soldierMats(c) {
  const w = c === 'w';
  return {
    base: w ? mat('#EFEAE0', { rough: 0.5 }) : mat('#24262E', { rough: 0.45 }),
    ring: w ? mat('#2C64C8', { rough: 0.35, coat: 0.6 }) : mat('#B8322A', { rough: 0.35, coat: 0.6 }),
    cloth: w ? mat('#E8E1D0', { rough: 0.8, sheen: 0.5 }) : mat('#2B2F40', { rough: 0.8, sheen: 0.4, sheenColor: '#7080b0' }),
    team: w ? mat('#2C64C8', { rough: 0.7, sheen: 0.4 }) : mat('#B8322A', { rough: 0.7, sheen: 0.4 }),
    steel: w ? mat('#D3D8E0', { rough: 0.28, metal: 0.9 }) : mat('#5D626E', { rough: 0.3, metal: 0.85 }),
    gold: w ? mat('#D9A62B', { rough: 0.3, metal: 0.85 }) : mat('#B07A3A', { rough: 0.35, metal: 0.8 }),
    skin: mat('#E2B48E', { rough: 0.6 }),
    wood: mat('#7A5233', { rough: 0.7 }),
    dark: mat('#1A1A1F', { rough: 0.5 }),
    hair: w ? mat('#6B4A2E', { rough: 0.8 }) : mat('#1C1612', { rough: 0.8 }),
    horse: w ? mat('#EDE6DA', { rough: 0.6 }) : mat('#3A2A22', { rough: 0.6 }),
    turban: w ? mat('#FAF8F2', { rough: 0.75, sheen: 0.6 }) : mat('#3B3F55', { rough: 0.75, sheen: 0.5 })
  };
}

function figure(b, M, { y0, bodyH = 0.26, bodyR = 0.12, skirt = 0.16, headY, cape = null }) {
  // legs + tunic + torso + head
  b.pair(G.cyl(0.04, 0.045, 0.14, 12), M.cloth, [0.05, y0 + 0.07, 0]);
  b.pair(G.rbox(0.07, 0.04, 0.1, 0.015), M.dark, [0.05, y0 + 0.02, 0.015]);
  b.add(G.cyl(bodyR * 0.8, skirt, 0.18, 20), M.cloth, [0, y0 + 0.21, 0]);
  b.add(G.cyl(bodyR * 0.82, bodyR, bodyH * 0.55, 20), M.cloth, [0, y0 + 0.3 + bodyH * 0.27, 0]);
  b.add(G.tor(bodyR * 0.95, 0.016, 8, 28), M.gold, [0, y0 + 0.3, 0], [PI / 2, 0, 0]);
  if (cape) b.add(G.cyl(bodyR * 0.9, cape, bodyH + 0.12, 22, true), M.team, [0, y0 + 0.36, -0.03]);
  b.add(G.sph(0.072, 20, 16), M.skin, [0, headY, 0]);
  return b;
}

export function soldiers(type, color) {
  const M = soldierMats(color);
  const b = new Builder();
  const h = base(b, M.base, M.ring, 0.32, 0.06);
  switch (type) {
    case 'p': { // spearman with round shield
      figure(b, M, { y0: h, headY: h + 0.53 });
      b.add(G.dome(0.083, 20, 10), M.steel, [0, h + 0.545, 0]);
      b.add(G.box(0.02, 0.06, 0.13), M.team, [0, h + 0.62, -0.01]);
      b.pair(G.cyl(0.026, 0.026, 0.17, 10), M.cloth, [0.115, h + 0.4, 0.02], [0.25, 0, 0.25]);
      b.add(G.cyl(0.11, 0.11, 0.022, 26), M.team, [-0.14, h + 0.36, 0.06], [0, 0, PI / 2]);
      b.add(G.sph(0.03, 12, 8), M.gold, [-0.155, h + 0.36, 0.06]);
      b.add(G.tor(0.11, 0.008, 6, 30), M.gold, [-0.152, h + 0.36, 0.06], [0, PI / 2, 0]);
      b.add(G.cyl(0.011, 0.011, 0.78, 8), M.wood, [0.15, h + 0.39, 0.06]);
      b.add(G.cone(0.025, 0.08, 10), M.steel, [0.15, h + 0.82, 0.06]);
      break;
    }
    case 'b': { // archer: hooded, bow
      b.add(G.cyl(0.08, 0.19, 0.44, 22), M.cloth, [0, h + 0.22, 0]);
      b.add(G.cyl(0.085, 0.2, 0.4, 22, true), M.team, [0, h + 0.24, -0.02]);
      b.add(G.tor(0.15, 0.012, 6, 28), M.gold, [0, h + 0.03, 0], [PI / 2, 0, 0]);
      b.add(G.sph(0.07, 20, 16), M.skin, [0, h + 0.52, 0.01]);
      b.add(G.cone(0.1, 0.22, 20), M.team, [0, h + 0.6, -0.015]);
      b.add(G.tor(0.17, 0.011, 6, 26, PI * 0.9), M.wood, [0.17, h + 0.36, 0.02], [0, PI / 2, PI / 2 + 0.15]);
      b.add(G.cyl(0.002, 0.002, 0.33, 4), M.dark, [0.17, h + 0.36, -0.015]);
      b.add(G.cyl(0.04, 0.035, 0.24, 12), M.wood, [-0.06, h + 0.4, -0.13], [0.3, 0, 0.3]);
      for (let i = 0; i < 3; i++) b.add(G.cone(0.016, 0.05, 6), M.ring, [-0.1 + i * 0.022, h + 0.54, -0.17]);
      break;
    }
    case 'n': { // cavalry
      b.add(G.sph(0.16, 22, 16), M.horse, [0, h + 0.3, 0], [0, 0, 0], [0.8, 0.72, 1.45]);
      for (const [x, z] of [[0.07, 0.13], [-0.07, 0.13], [0.07, -0.13], [-0.07, -0.13]]) b.add(G.cyl(0.026, 0.022, 0.22, 10), M.horse, [x, h + 0.12, z]);
      b.add(G.cyl(0.06, 0.08, 0.24, 14), M.horse, [0, h + 0.46, 0.18], [0.65, 0, 0]);
      b.add(G.rbox(0.09, 0.09, 0.2, 0.04), M.horse, [0, h + 0.56, 0.28], [0.35, 0, 0]);
      b.pair(G.cone(0.02, 0.06, 8), M.horse, [0.03, h + 0.63, 0.22]);
      b.add(G.box(0.025, 0.2, 0.1), M.hair, [0, h + 0.52, 0.12], [0.6, 0, 0]);
      b.add(G.cyl(0.015, 0.03, 0.18, 8), M.hair, [0, h + 0.3, -0.25], [-0.6, 0, 0]);
      b.pair(G.sph(0.015, 8, 6), M.dark, [0.045, h + 0.58, 0.31]);
      b.add(G.rbox(0.22, 0.05, 0.22, 0.02), M.team, [0, h + 0.39, -0.02]);
      // rider
      b.add(G.cyl(0.06, 0.08, 0.18, 16), M.steel, [0, h + 0.5, -0.03]);
      b.add(G.sph(0.06, 16, 12), M.skin, [0, h + 0.64, -0.03]);
      b.add(G.dome(0.07, 16, 8), M.steel, [0, h + 0.65, -0.03]);
      b.add(G.box(0.015, 0.05, 0.1), M.team, [0, h + 0.73, -0.04]);
      b.add(G.cyl(0.01, 0.014, 0.62, 8), M.wood, [0.1, h + 0.62, 0.12], [1.05, 0, 0]);
      b.add(G.cone(0.02, 0.07, 8), M.steel, [0.1, h + 0.78, 0.4], [1.05, 0, 0]);
      b.add(G.box(0.05, 0.035, 0.002), M.team, [0.1, h + 0.73, 0.33], [1.05, 0, 0]);
      break;
    }
    case 'r': { // siege tower on wheels
      b.add(G.cyl(0.17, 0.22, 0.56, 4), M.wood, [0, h + 0.33, 0], [0, PI / 4, 0]);
      for (let i = 0; i < 4; i++) b.add(G.box(0.36, 0.018, 0.36), M.dark, [0, h + 0.14 + i * 0.13, 0], [0, 0, 0], [1 - i * 0.07, 1, 1 - i * 0.07]);
      for (const [x, z] of [[0.15, 0.15], [-0.15, 0.15], [0.15, -0.15], [-0.15, -0.15]]) b.add(G.rbox(0.09, 0.09, 0.09, 0.012), M.wood, [x * 0.86, h + 0.65, z * 0.86]);
      b.add(G.rbox(0.3, 0.03, 0.3, 0.01), M.wood, [0, h + 0.6, 0]);
      for (const x of [0.2, -0.2]) for (const z of [0.12, -0.12]) b.add(G.cyl(0.065, 0.065, 0.04, 16), M.dark, [x, h + 0.08, z], [0, 0, PI / 2]);
      b.add(G.box(0.12, 0.16, 0.02), M.dark, [0, h + 0.17, 0.205]);
      b.add(G.cyl(0.007, 0.007, 0.3, 6), M.wood, [0, h + 0.8, 0]);
      b.add(G.box(0.002, 0.08, 0.13), M.team, [0, h + 0.9, 0.065]);
      break;
    }
    case 'q': { // general: cape, plumed helmet, raised sword
      figure(b, M, { y0: h, headY: h + 0.6, bodyH: 0.32, cape: 0.2 });
      b.add(G.cyl(0.11, 0.12, 0.16, 20), M.steel, [0, h + 0.44, 0.005]);
      b.add(G.dome(0.08, 20, 10), M.steel, [0, h + 0.615, 0]);
      b.add(G.tor(0.05, 0.022, 8, 20, PI), M.ring, [0, h + 0.68, 0], [0, PI / 2, 0]);
      b.add(G.cyl(0.025, 0.025, 0.2, 10), M.cloth, [0.13, h + 0.53, 0.03], [0, 0, -0.7]);
      b.add(G.box(0.022, 0.34, 0.008), M.steel, [0.21, h + 0.8, 0.03], [0, 0, -0.15]);
      b.add(G.box(0.1, 0.018, 0.02), M.gold, [0.19, h + 0.63, 0.03], [0, 0, -0.15]);
      break;
    }
    case 'k': { // sultan: robe, turban with jewel & plume, sceptre
      b.add(G.cyl(0.1, 0.22, 0.48, 26), M.team, [0, h + 0.24, 0]);
      b.add(G.tor(0.215, 0.018, 8, 36), M.gold, [0, h + 0.03, 0], [PI / 2, 0, 0]);
      b.add(G.box(0.03, 0.46, 0.012), M.gold, [0, h + 0.25, 0.155], [-0.21, 0, 0]);
      b.add(G.sph(0.14, 22, 16), M.team, [0, h + 0.52, 0], [0, 0, 0], [1.05, 0.6, 0.9]);
      b.add(G.sph(0.075, 20, 16), M.skin, [0, h + 0.64, 0.01]);
      b.add(G.cone(0.05, 0.08, 12), M.hair, [0, h + 0.575, 0.06], [PI + 0.4, 0, 0]);
      b.add(G.sph(0.115, 24, 18), M.turban, [0, h + 0.74, 0], [0, 0, 0], [1, 0.82, 1]);
      b.add(G.tor(0.1, 0.022, 8, 28), M.turban, [0, h + 0.7, 0], [PI / 2, 0, 0]);
      b.add(G.sph(0.03, 12, 8), mat('#C0392B', { rough: 0.15, coat: 1 }), [0, h + 0.76, 0.105]);
      b.add(G.cone(0.018, 0.16, 8), M.gold, [0, h + 0.86, 0.08], [-0.25, 0, 0]);
      b.add(G.cyl(0.012, 0.012, 0.42, 8), M.gold, [0.17, h + 0.36, 0.08]);
      b.add(G.sph(0.03, 12, 8), M.gold, [0.17, h + 0.58, 0.08]);
      break;
    }
    default: break;
  }
  return b.build();
}

// ================================================================ LANDMARKS
function landMats(c) {
  const w = c === 'w';
  return {
    base: w ? mat('#E8E1D3', { rough: 0.7 }) : mat('#2B2D34', { rough: 0.6 }),
    ring: mat('#C9A227', { rough: 0.3, metal: 0.85 }),
    stone: w ? mat('#EFE6D5', { rough: 0.78 }) : mat('#3A3C45', { rough: 0.7 }),
    stone2: w ? mat('#D9CDB6', { rough: 0.8 }) : mat('#2C2E36', { rough: 0.75 }),
    roof: w ? mat('#8FA2B8', { rough: 0.45, metal: 0.4 }) : mat('#6E5A45', { rough: 0.4, metal: 0.55 }),
    gold: w ? mat('#D9A62B', { rough: 0.3, metal: 0.85 }) : mat('#B87333', { rough: 0.35, metal: 0.85 }),
    iron: w ? mat('#C8AE86', { rough: 0.45, metal: 0.6 }) : mat('#4A3F36', { rough: 0.45, metal: 0.6 }),
    win: mat('#1D2130', { rough: 0.3 }),
    clock: mat('#F7F3E8', { rough: 0.4, emissive: '#fff6d0', emissiveIntensity: 0.15 })
  };
}

export function landmarks(type, color) {
  const M = landMats(color);
  const b = new Builder();
  const h = base(b, M.base, M.ring, 0.32, 0.055);
  switch (type) {
    case 'p': { // Great Pyramid of Giza
      b.add(G.box(0.48, 0.03, 0.48), M.stone2, [0, h + 0.015, 0]);
      b.add(G.cone(0.3, 0.4, 4), M.stone, [0, h + 0.23, 0], [0, PI / 4, 0]);
      for (let i = 1; i < 6; i++) b.add(G.cone(0.3 * (1 - i / 6) + 0.004, 0.006, 4), M.stone2, [0, h + 0.03 + i * 0.066, 0], [0, PI / 4, 0]);
      b.add(G.cone(0.035, 0.05, 4), M.gold, [0, h + 0.415, 0], [0, PI / 4, 0]);
      break;
    }
    case 'n': { // Leaning Tower of Pisa (tilted group via rotation of each part around base)
      const tilt = 0.09;
      const T = (y) => [Math.sin(tilt) * y, h + Math.cos(tilt) * y, 0];
      b.add(G.cyl(0.125, 0.135, 0.1, 28), M.stone, T(0.05), [0, 0, -tilt]);
      for (let i = 0; i < 6; i++) {
        const y = 0.1 + i * 0.1;
        b.add(G.cyl(0.115, 0.115, 0.09, 28), M.stone, T(y + 0.045), [0, 0, -tilt]);
        b.add(G.cyl(0.128, 0.128, 0.012, 28), M.stone2, T(y + 0.003), [0, 0, -tilt]);
        for (let k = 0; k < 10; k++) { const a = (k / 10) * PI * 2; const p = T(y + 0.045); b.add(G.box(0.012, 0.06, 0.012), M.win, [p[0] + Math.cos(a) * 0.112, p[1], p[2] + Math.sin(a) * 0.112], [0, 0, -tilt]); }
      }
      b.add(G.cyl(0.085, 0.085, 0.08, 24), M.stone, T(0.74), [0, 0, -tilt]);
      b.add(G.cyl(0.1, 0.1, 0.012, 24), M.stone2, T(0.7), [0, 0, -tilt]);
      b.add(G.dome(0.06, 16, 8), M.roof, T(0.78), [0, 0, -tilt]);
      break;
    }
    case 'b': { // Big Ben / Elizabeth Tower
      b.add(G.box(0.2, 0.06, 0.2), M.stone2, [0, h + 0.03, 0]);
      b.add(G.box(0.15, 0.46, 0.15), M.stone, [0, h + 0.29, 0]);
      for (let i = 0; i < 5; i++) b.add(G.box(0.155, 0.008, 0.155), M.stone2, [0, h + 0.1 + i * 0.09, 0]);
      b.add(G.box(0.19, 0.17, 0.19), M.stone, [0, h + 0.6, 0]);
      for (let k = 0; k < 4; k++) {
        const a = (k * PI) / 2;
        b.add(G.cyl(0.065, 0.065, 0.012, 24), M.clock, [Math.sin(a) * 0.097, h + 0.6, Math.cos(a) * 0.097], [PI / 2, 0, -a], [1, 1, 1]);
        b.add(G.tor(0.066, 0.008, 6, 24), M.gold, [Math.sin(a) * 0.1, h + 0.6, Math.cos(a) * 0.1], [0, a, 0]);
      }
      b.add(G.box(0.16, 0.08, 0.16), M.stone2, [0, h + 0.725, 0]);
      b.add(G.cone(0.12, 0.26, 4), M.roof, [0, h + 0.895, 0], [0, PI / 4, 0]);
      for (const [x, z] of [[0.075, 0.075], [-0.075, 0.075], [0.075, -0.075], [-0.075, -0.075]]) b.add(G.cone(0.015, 0.09, 6), M.gold, [x, h + 0.81, z]);
      b.add(G.cyl(0.006, 0.006, 0.08, 6), M.gold, [0, h + 1.05, 0]);
      break;
    }
    case 'r': { // Galata Tower
      b.add(G.cyl(0.2, 0.22, 0.1, 32), M.stone2, [0, h + 0.05, 0]);
      b.add(G.cyl(0.18, 0.2, 0.42, 32), M.stone, [0, h + 0.31, 0]);
      for (let ring = 0; ring < 3; ring++) for (let k = 0; k < 8; k++) { const a = (k / 8) * PI * 2 + ring * 0.2; b.add(G.box(0.025, 0.045, 0.02), M.win, [Math.cos(a) * 0.188, h + 0.2 + ring * 0.11, Math.sin(a) * 0.188], [0, -a + PI / 2, 0]); }
      b.add(G.cyl(0.225, 0.2, 0.03, 32), M.stone2, [0, h + 0.535, 0]);
      b.add(G.tor(0.222, 0.008, 6, 40), M.iron, [0, h + 0.565, 0], [PI / 2, 0, 0]);
      b.add(G.cyl(0.165, 0.165, 0.1, 32), M.stone, [0, h + 0.6, 0]);
      for (let k = 0; k < 12; k++) { const a = (k / 12) * PI * 2; b.add(G.box(0.02, 0.06, 0.02), M.win, [Math.cos(a) * 0.162, h + 0.6, Math.sin(a) * 0.162], [0, -a + PI / 2, 0]); }
      b.add(G.cone(0.19, 0.3, 32), M.roof, [0, h + 0.8, 0]);
      b.add(G.sph(0.02, 10, 8), M.gold, [0, h + 0.96, 0]);
      b.add(G.cyl(0.005, 0.005, 0.07, 6), M.gold, [0, h + 1.0, 0]);
      break;
    }
    case 'q': { // Eiffel Tower
      for (const [x, z] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) {
        const p0 = [x * 0.2, h, z * 0.2], p1 = [x * 0.1, h + 0.25, z * 0.1], p2 = [x * 0.045, h + 0.48, z * 0.045];
        b.add(G.tube([p0, [x * 0.15, h + 0.13, z * 0.15], p1, [x * 0.07, h + 0.37, z * 0.07], p2], 0.022, 18, 6), M.iron);
      }
      for (const [x, z, ry] of [[0, 0.17, 0], [0, -0.17, 0], [0.17, 0, PI / 2], [-0.17, 0, PI / 2]]) b.add(G.tor(0.12, 0.011, 6, 20, PI), M.iron, [x, h + 0.015, z], [0, ry, 0]);
      b.add(G.box(0.33, 0.028, 0.33), M.iron, [0, h + 0.15, 0]);
      b.add(G.box(0.2, 0.024, 0.2), M.iron, [0, h + 0.36, 0]);
      b.add(G.cyl(0.025, 0.065, 0.42, 4), M.iron, [0, h + 0.68, 0], [0, PI / 4, 0]);
      b.add(G.box(0.08, 0.03, 0.08), M.iron, [0, h + 0.86, 0]);
      b.add(G.cyl(0.008, 0.012, 0.14, 8), M.gold, [0, h + 0.95, 0]);
      break;
    }
    case 'k': { // Hagia Sophia
      b.add(G.box(0.4, 0.17, 0.36), M.stone, [0, h + 0.085, 0]);
      b.add(G.box(0.3, 0.06, 0.28), M.stone2, [0, h + 0.2, 0]);
      b.add(G.cyl(0.13, 0.135, 0.07, 32), M.stone, [0, h + 0.265, 0]);
      for (let k = 0; k < 16; k++) { const a = (k / 16) * PI * 2; b.add(G.box(0.015, 0.035, 0.012), M.win, [Math.cos(a) * 0.132, h + 0.265, Math.sin(a) * 0.132], [0, -a + PI / 2, 0]); }
      b.add(G.dome(0.14, 32, 14), M.roof, [0, h + 0.3, 0]);
      b.add(G.cyl(0.004, 0.004, 0.06, 6), M.gold, [0, h + 0.47, 0]);
      b.add(G.sph(0.012, 8, 6), M.gold, [0, h + 0.5, 0]);
      for (const z of [0.16, -0.16]) b.add(G.dome(0.1, 24, 10), M.roof, [0, h + 0.17, z], [0, 0, 0], [1, 0.8, 0.7]);
      for (const [x, z] of [[0.2, 0.18], [-0.2, 0.18], [0.2, -0.18], [-0.2, -0.18]]) {
        b.add(G.cyl(0.022, 0.028, 0.6, 12), M.stone, [x * 1.05, h + 0.3, z * 1.05]);
        b.add(G.cyl(0.036, 0.036, 0.015, 12), M.stone2, [x * 1.05, h + 0.46, z * 1.05]);
        b.add(G.cone(0.03, 0.12, 12), M.roof, [x * 1.05, h + 0.66, z * 1.05]);
      }
      break;
    }
    default: break;
  }
  return b.build();
}

// ================================================================== ANIMALS
function animalMats(c, type) {
  const w = c === 'w';
  const palette = {
    p: w ? ['#F4F4F2', '#7B8794'] : ['#F4F4F2', '#1E2026'],
    n: w ? ['#ECE6DC', '#B9AFA2'] : ['#3B2A20', '#16100C'],
    b: w ? ['#C9CCD1', '#AEB2B9'] : ['#5A5F69', '#43474F'],
    r: w ? ['#F3EEE2', '#DCD3C0'] : ['#3A2C24', '#22180F'],
    q: w ? ['#4A3426', '#F7F5EE'] : ['#5B3B22', '#C99A4B'],
    k: w ? ['#F0E3C6', '#E5D3AA'] : ['#C9944E', '#3A2416']
  }[type];
  return {
    base: w ? mat('#F1ECE2', { rough: 0.5 }) : mat('#23252C', { rough: 0.45 }),
    ring: mat('#C9A227', { rough: 0.3, metal: 0.85 }),
    a: mat(palette[0], { rough: 0.7, sheen: 0.6, sheenColor: '#ffffff' }),
    bb: mat(palette[1], { rough: 0.75, sheen: 0.5 }),
    eye: mat('#0E0F14', { rough: 0.1, coat: 1 }),
    beak: mat('#E3A21A', { rough: 0.4 }),
    nose: mat('#22211F', { rough: 0.35 }),
    ivory: mat('#F5EFDF', { rough: 0.35, coat: 0.5 }),
    scarf: w ? mat('#2C64C8', { rough: 0.6, sheen: 0.4 }) : mat('#B8322A', { rough: 0.6, sheen: 0.4 }),
    gold: mat('#E2B13C', { rough: 0.25, metal: 0.8 }),
    branch: mat('#6B4A2E', { rough: 0.8 })
  };
}

export function animals(type, color) {
  const M = animalMats(color, type);
  const b = new Builder();
  const h = base(b, M.base, M.ring, 0.32, 0.055);
  switch (type) {
    case 'p': { // penguin with team scarf
      b.add(G.sph(0.16, 26, 20), M.bb, [0, h + 0.22, -0.01], [0, 0, 0], [0.92, 1.28, 0.88]);
      b.add(G.sph(0.14, 24, 18), M.a, [0, h + 0.21, 0.035], [0, 0, 0], [0.82, 1.18, 0.75]);
      b.add(G.sph(0.105, 24, 18), M.bb, [0, h + 0.45, 0]);
      b.add(G.sph(0.08, 20, 14), M.a, [0, h + 0.435, 0.04], [0, 0, 0], [0.9, 0.85, 0.7]);
      b.add(G.cone(0.03, 0.08, 12), M.beak, [0, h + 0.44, 0.13], [PI / 2, 0, 0]);
      b.pair(G.sph(0.016, 10, 8), M.eye, [0.04, h + 0.48, 0.09]);
      b.pair(G.sph(0.06, 16, 12), M.bb, [0.135, h + 0.24, 0], [0, 0, 0.25], [0.32, 1.25, 0.7]);
      b.pair(G.sph(0.045, 12, 8), M.beak, [0.05, h + 0.012, 0.06], [0, 0, 0], [1, 0.35, 1.4]);
      b.add(G.tor(0.092, 0.024, 8, 28), M.scarf, [0, h + 0.36, 0], [PI / 2 + 0.12, 0, 0]);
      b.add(G.box(0.05, 0.12, 0.02), M.scarf, [0.07, h + 0.3, 0.09], [0.15, 0, -0.2]);
      break;
    }
    case 'n': { // horse head bust
      b.add(G.cyl(0.11, 0.15, 0.32, 20), M.a, [0, h + 0.17, -0.03], [0.22, 0, 0]);
      b.add(G.cyl(0.085, 0.11, 0.28, 20), M.a, [0, h + 0.4, 0.03], [-0.55, 0, 0]);
      b.add(G.rbox(0.13, 0.15, 0.3, 0.06), M.a, [0, h + 0.55, 0.15], [0.5, 0, 0]);
      b.add(G.rbox(0.11, 0.1, 0.12, 0.045), M.bb, [0, h + 0.47, 0.3], [0.5, 0, 0]);
      b.pair(G.cone(0.03, 0.1, 10), M.a, [0.045, h + 0.7, 0.04], [-0.2, 0, 0.15]);
      b.pair(G.sph(0.022, 12, 8), M.eye, [0.065, h + 0.6, 0.12]);
      b.pair(G.sph(0.012, 8, 6), M.eye, [0.03, h + 0.45, 0.36]);
      for (let i = 0; i < 6; i++) b.add(G.box(0.035, 0.08, 0.05), M.bb, [0, h + 0.66 - i * 0.075, 0.0 - i * 0.04], [0.6 - i * 0.05, 0, 0]);
      break;
    }
    case 'b': { // elephant (fil)
      b.add(G.sph(0.17, 24, 18), M.a, [0, h + 0.3, -0.03], [0, 0, 0], [1, 0.9, 1.2]);
      for (const [x, z] of [[0.09, 0.09], [-0.09, 0.09], [0.09, -0.13], [-0.09, -0.13]]) b.add(G.cyl(0.05, 0.055, 0.2, 14), M.a, [x, h + 0.1, z]);
      b.add(G.sph(0.115, 22, 18), M.a, [0, h + 0.44, 0.15]);
      b.pair(G.sph(0.1, 18, 14), M.bb, [0.12, h + 0.45, 0.1], [0, -0.5, 0], [0.18, 0.95, 0.85]);
      b.add(G.tube([[0, h + 0.42, 0.25], [0, h + 0.32, 0.3], [0, h + 0.2, 0.29], [0, h + 0.13, 0.32], [0, h + 0.14, 0.36]], 0.03, 24, 10), M.a);
      b.pair(G.cone(0.016, 0.11, 10), M.ivory, [0.05, h + 0.33, 0.28], [1.2, 0, 0]);
      b.pair(G.sph(0.016, 10, 8), M.eye, [0.075, h + 0.48, 0.24]);
      b.add(G.cyl(0.012, 0.008, 0.12, 6), M.a, [0, h + 0.3, -0.24], [-0.5, 0, 0]);
      b.add(G.rbox(0.18, 0.025, 0.2, 0.01), M.scarf, [0, h + 0.46, -0.04]);
      break;
    }
    case 'r': { // bear
      b.add(G.sph(0.2, 24, 18), M.a, [0, h + 0.28, -0.02], [0, 0, 0], [1, 0.95, 1.05]);
      for (const [x, z] of [[0.11, 0.1], [-0.11, 0.1]]) b.add(G.cyl(0.06, 0.065, 0.16, 14), M.a, [x, h + 0.08, z]);
      b.add(G.sph(0.13, 22, 18), M.a, [0, h + 0.53, 0.05]);
      b.add(G.sph(0.065, 16, 12), M.bb, [0, h + 0.5, 0.16], [0, 0, 0], [1, 0.8, 1]);
      b.add(G.sph(0.022, 10, 8), M.nose, [0, h + 0.52, 0.215]);
      b.pair(G.sph(0.04, 12, 10), M.a, [0.09, h + 0.64, 0.02]);
      b.pair(G.sph(0.02, 10, 8), M.bb, [0.09, h + 0.645, 0.035]);
      b.pair(G.sph(0.016, 10, 8), M.eye, [0.05, h + 0.57, 0.155]);
      b.pair(G.sph(0.06, 14, 10), M.a, [0.16, h + 0.27, 0.1], [0, 0, 0], [0.8, 1.3, 0.8]);
      b.add(G.tor(0.12, 0.022, 8, 28), M.scarf, [0, h + 0.43, 0.04], [PI / 2 + 0.1, 0, 0]);
      break;
    }
    case 'q': { // eagle on a branch, with tiara
      b.add(G.cyl(0.035, 0.035, 0.36, 10), M.branch, [0, h + 0.08, 0], [0, 0, PI / 2]);
      b.add(G.cyl(0.03, 0.04, 0.12, 10), M.branch, [0, h + 0.03, 0]);
      b.add(G.sph(0.13, 22, 18), M.a, [0, h + 0.38, -0.02], [0.25, 0, 0], [0.9, 1.45, 0.85]);
      b.pair(G.sph(0.12, 18, 14), M.a, [0.1, h + 0.38, -0.05], [0.3, 0, 0.12], [0.35, 1.4, 0.95]);
      b.add(G.box(0.14, 0.03, 0.18), M.bb, [0, h + 0.17, -0.15], [-0.7, 0, 0]);
      b.add(G.sph(0.085, 20, 16), M.bb, [0, h + 0.62, 0.03]);
      b.add(G.cone(0.035, 0.1, 12), M.beak, [0, h + 0.6, 0.12], [1.85, 0, 0]);
      b.pair(G.sph(0.014, 10, 8), M.eye, [0.045, h + 0.64, 0.085]);
      b.pair(G.cyl(0.012, 0.012, 0.08, 6), M.beak, [0.04, h + 0.12, 0.03]);
      for (let i = 0; i < 5; i++) { const a = (i / 4 - 0.5) * 1.6; b.add(G.cone(0.014, 0.05, 6), M.gold, [Math.sin(a) * 0.06, h + 0.72, Math.cos(a) * 0.06 - 0.01]); }
      b.add(G.tor(0.062, 0.008, 6, 24), M.gold, [0, h + 0.695, -0.005], [PI / 2, 0, 0]);
      break;
    }
    case 'k': { // seated lion with crown
      b.add(G.sph(0.18, 24, 18), M.a, [0, h + 0.22, -0.06], [0, 0, 0], [1, 0.95, 1.25]);
      b.pair(G.cyl(0.04, 0.045, 0.26, 12), M.a, [0.075, h + 0.15, 0.12]);
      b.pair(G.sph(0.05, 12, 10), M.a, [0.075, h + 0.025, 0.15], [0, 0, 0], [1, 0.6, 1.3]);
      b.add(G.sph(0.17, 24, 18), M.bb, [0, h + 0.46, 0.02], [0, 0, 0], [1.05, 1, 0.8]);
      b.add(G.sph(0.115, 22, 18), M.a, [0, h + 0.47, 0.1]);
      b.add(G.sph(0.06, 16, 12), M.a, [0, h + 0.43, 0.19], [0, 0, 0], [1.1, 0.8, 1]);
      b.add(G.sph(0.022, 10, 8), M.nose, [0, h + 0.455, 0.245]);
      b.pair(G.sph(0.016, 10, 8), M.eye, [0.045, h + 0.5, 0.19]);
      b.pair(G.sph(0.035, 10, 8), M.a, [0.09, h + 0.58, 0.06]);
      b.add(G.tube([[0, h + 0.12, -0.26], [0.06, h + 0.08, -0.32], [0.14, h + 0.1, -0.3], [0.18, h + 0.18, -0.24]], 0.015, 16, 6), M.a);
      b.add(G.sph(0.03, 10, 8), M.bb, [0.18, h + 0.2, -0.23]);
      b.add(G.lathe([[0.075, 0], [0.09, 0.015], [0.095, 0.07], [0.075, 0.07], [0.075, 0]], 28), M.gold, [0, h + 0.6, 0.06]);
      for (let k = 0; k < 6; k++) { const a = (k / 6) * PI * 2; b.add(G.cone(0.014, 0.04, 6), M.gold, [Math.cos(a) * 0.09, h + 0.685, 0.06 + Math.sin(a) * 0.09]); }
      b.add(G.box(0.022, 0.07, 0.022), M.gold, [0, h + 0.72, 0.06]);
      b.add(G.box(0.055, 0.02, 0.022), M.gold, [0, h + 0.73, 0.06]);
      break;
    }
    default: break;
  }
  return b.build();
}
