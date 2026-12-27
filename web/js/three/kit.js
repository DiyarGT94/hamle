/*
 * Tiny modelling kit: primitives → transformed parts → merged meshes per
 * material. Every chess piece in every set is built procedurally with it
 * (no external 3D files), so the whole app stays small and offline.
 */
import * as THREE from '../../vendor/three.bundle.min.js';
import { mergeGeometries, RoundedBoxGeometry } from '../../vendor/three.bundle.min.js';

export { THREE };
const V2 = (x, y) => new THREE.Vector2(x, y);
const TAU = Math.PI * 2;

export const G = {
  lathe: (pts, seg = 44) => new THREE.LatheGeometry(pts.map(([r, y]) => V2(Math.max(0, r), y)), seg),
  cyl: (rt, rb, h, seg = 28, open = false) => new THREE.CylinderGeometry(rt, rb, h, seg, 1, open),
  sph: (r, ws = 28, hs = 18) => new THREE.SphereGeometry(r, ws, hs),
  dome: (r, ws = 28, hs = 12) => new THREE.SphereGeometry(r, ws, hs, 0, TAU, 0, Math.PI / 2),
  cone: (r, h, seg = 28) => new THREE.ConeGeometry(r, h, seg),
  box: (w, h, d) => new THREE.BoxGeometry(w, h, d),
  rbox: (w, h, d, r = 0.02) => new RoundedBoxGeometry(w, h, d, 3, Math.min(r, w / 2 - 1e-4, h / 2 - 1e-4, d / 2 - 1e-4)),
  tor: (R, r, rs = 12, ts = 40, arc = TAU) => new THREE.TorusGeometry(R, r, rs, ts, arc),
  tube: (pts, r, seg = 28, rs = 10) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p))), seg, r, rs, false),
  shape: (pts, depth, bevel = 0.02, curve = 10) => {
    const s = new THREE.Shape();
    pts.forEach((p, i) => {
      if (i === 0) s.moveTo(p[0], p[1]);
      else if (p.length === 4) s.quadraticCurveTo(p[0], p[1], p[2], p[3]);
      else s.lineTo(p[0], p[1]);
    });
    const g = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: bevel > 0, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 3, curveSegments: curve });
    g.translate(0, 0, -depth / 2);
    return g;
  }
};

const tmpM = new THREE.Matrix4();
const tmpQ = new THREE.Quaternion();
const tmpE = new THREE.Euler();

/** Collects transformed geometry parts and merges them by material. */
export class Builder {
  constructor() { this.parts = []; }
  add(geo, mat, p = [0, 0, 0], r = [0, 0, 0], s = [1, 1, 1]) {
    tmpE.set(r[0], r[1], r[2]);
    tmpQ.setFromEuler(tmpE);
    tmpM.compose(new THREE.Vector3(p[0], p[1], p[2]), tmpQ, new THREE.Vector3(s[0], s[1], s[2]));
    const g = geo.clone();
    g.applyMatrix4(tmpM);
    this.parts.push({ g, mat });
    return this;
  }
  /** mirror-add a part on +x and −x */
  pair(geo, mat, p, r = [0, 0, 0], s = [1, 1, 1]) {
    this.add(geo, mat, p, r, s);
    this.add(geo, mat, [-p[0], p[1], p[2]], [r[0], -r[1], -r[2]], s);
    return this;
  }
  build() {
    const byMat = new Map();
    for (const { g, mat } of this.parts) {
      const ng = g.index ? g.toNonIndexed() : g;
      for (const k of Object.keys(ng.attributes)) if (!['position', 'normal', 'uv'].includes(k)) ng.deleteAttribute(k);
      if (!ng.attributes.uv) ng.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array((ng.attributes.position.count) * 2), 2));
      if (!byMat.has(mat)) byMat.set(mat, []);
      byMat.get(mat).push(ng);
    }
    const group = new THREE.Group();
    for (const [mat, list] of byMat) {
      const merged = list.length === 1 ? list[0] : mergeGeometries(list, false);
      merged.computeBoundingSphere();
      const mesh = new THREE.Mesh(merged, mat);
      mesh.castShadow = true; mesh.receiveShadow = true;
      group.add(mesh);
    }
    return group;
  }
}

const matCache = new Map();
/** Shared material factory: mat('#hex', {rough, metal, coat, ...}) */
export function mat(color, o = {}) {
  const key = color + JSON.stringify(o);
  if (matCache.has(key)) return matCache.get(key);
  const m = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(color),
    roughness: o.rough ?? 0.45,
    metalness: o.metal ?? 0,
    clearcoat: o.coat ?? 0,
    clearcoatRoughness: o.coatRough ?? 0.25,
    sheen: o.sheen ?? 0,
    sheenColor: new THREE.Color(o.sheenColor || '#ffffff'),
    emissive: new THREE.Color(o.emissive || '#000000'),
    emissiveIntensity: o.emissiveIntensity ?? 0,
    transparent: o.opacity != null,
    opacity: o.opacity ?? 1,
    envMapIntensity: o.env ?? 1
  });
  matCache.set(key, m);
  return m;
}

/** Common round base with a coloured ring (used by figurine sets). */
export function base(b, bodyMat, ringMat, r = 0.33, h = 0.07) {
  b.add(G.lathe([[0, 0], [r, 0], [r + 0.012, 0.012], [r + 0.012, h - 0.018], [r, h], [r - 0.03, h + 0.006], [0, h + 0.006]], 48), bodyMat);
  if (ringMat) b.add(G.tor(r + 0.004, 0.012, 8, 56), ringMat, [0, h * 0.55, 0], [Math.PI / 2, 0, 0]);
  return h;
}
