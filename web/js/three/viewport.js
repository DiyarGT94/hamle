/*
 * 3D viewport — a Blender-like studio: neutral gradient backdrop, infinite
 * grid floor with red/green axis lines, navigation gizmo and camera
 * presets. Only the board and pieces in the middle change with the
 * user's customisation; the environment always stays the same.
 */
import { THREE } from './kit.js';
import { OrbitControls, RoomEnvironment, RoundedBoxGeometry } from '../../vendor/three.bundle.min.js';
import { Chess } from '../../vendor/chess.min.js';
import { SET_BUILDERS, SET_SCALE } from './sets.js';
import { boardSurfaceCanvas } from '../ui/textures.js';
import { drawBand, drawCorner, PALETTES } from '../ui/cini.js';
import { CLASS_META } from '../analysis/classify.js';
import { pieceImage } from '../ui/board2d.js';
import { t } from '../core/i18n.js';

export { SET_BUILDERS };
const SURF = 0.34;
const FILES = 'abcdefgh';
const sqPos = (sq, y = SURF) => new THREE.Vector3(FILES.indexOf(sq[0]) - 3.5, y, 3.5 - (+sq[1] - 1));
const easeInOut = (x) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);

function parseFen(fen) {
  const out = []; const rows = fen.split(' ')[0].split('/');
  for (let r = 0; r < 8; r++) { let f = 0; for (const ch of rows[r]) { if (/\d/.test(ch)) { f += +ch; continue; } out.push({ sq: FILES[f] + (8 - r), code: (ch === ch.toUpperCase() ? 'w' : 'b') + ch.toUpperCase() }); f++; } }
  return out;
}

/* Camera presets are directions (polar angle from vertical, azimuth around the
   board); the distance is fitted to the canvas so the board always fills it. */
export const CAMERA_PRESETS = {
  top: { polar: 0.0015, az: 0, ty: 0, margin: 0.97 },
  diagonal: { polar: 0.5, az: 0, ty: 0, margin: 0.96 },
  corner: { polar: 0.84, az: Math.PI / 4, ty: 0, margin: 0.93 },
  side: { polar: 1.2, az: Math.PI / 2, ty: 0.25, margin: 0.93 },
  player: { polar: 0.98, az: 0, ty: 0, margin: 0.95 }
};
const GIZMO_VIEWS = { 'x+': { polar: 1.2, az: Math.PI / 2, ty: 0.25 }, 'x-': { polar: 1.2, az: -Math.PI / 2, ty: 0.25 }, 'y+': { polar: 0.98, az: Math.PI, ty: 0 }, 'y-': { polar: 0.98, az: 0, ty: 0 }, 'z+': { polar: 0.0015, az: 0, ty: 0 }, 'z-': { polar: 0.0015, az: 0, ty: 0 } };

const GRID_VS = `varying vec3 vW; void main(){ vec4 w = modelMatrix * vec4(position,1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`;
const GRID_FS = `
varying vec3 vW; uniform vec3 uCam; uniform vec3 uMinor; uniform vec3 uMajor; uniform vec3 uX; uniform vec3 uY; uniform float uFade;
float line(vec2 p, float s){ vec2 q = p / s; vec2 g = abs(fract(q - 0.5) - 0.5) / fwidth(q); return 1.0 - min(min(g.x, g.y), 1.0); }
void main(){
  vec2 p = vW.xz;
  float minor = line(p, 1.0), major = line(p, 8.0);
  float d = length(vW.xz - uCam.xz);
  float fade = 1.0 - smoothstep(uFade * 0.25, uFade, d);
  vec3 col = uMinor; float a = minor * 0.42;
  col = mix(col, uMajor, major); a = max(a, major * 0.7);
  float ax = 1.0 - min(abs(p.y) / (fwidth(p.y) * 1.4), 1.0);
  float ay = 1.0 - min(abs(p.x) / (fwidth(p.x) * 1.4), 1.0);
  col = mix(col, uX, ax); a = max(a, ax * 0.95);
  col = mix(col, uY, ay); a = max(a, ay * 0.95);
  gl_FragColor = vec4(col, a * fade);
  if (gl_FragColor.a < 0.01) discard;
}`;

export function createViewport(app) { return new Viewport(app); }

class Viewport {
  constructor(app) {
    this.app = app;
    this.o = { interactive: false, movable: 'both', orientation: 'w', onMove: null };
    this.owner = null;
    this.fen = null; this.lastMove = null;
    this.pieces = new Map(); this.uid = 0;
    this.templates = {};
    this.tweens = [];
    this.dirty = true;
    this.el = document.createElement('div');
    this.el.className = 'stage-3d';
    const r = this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance', preserveDrawingBuffer: false });
    r.outputColorSpace = THREE.SRGBColorSpace;
    r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1.05;
    r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap;
    r.setClearColor(0x000000, 0);
    this.el.appendChild(r.domElement);
    this._buildOverlay();
    const scene = this.scene = new THREE.Scene();
    const pm = new THREE.PMREMGenerator(r);
    scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environmentIntensity = 0.5;
    // lights
    this.hemi = new THREE.HemisphereLight('#e2eaff', '#3b3631', 0.42); scene.add(this.hemi);
    const key = this.key = new THREE.DirectionalLight('#fff0da', 2.7);
    key.position.set(5.5, 11, 6.5); key.castShadow = true;
    key.shadow.mapSize.set(2048, 2048); key.shadow.bias = -0.0004; key.shadow.normalBias = 0.025; key.shadow.radius = 3;
    Object.assign(key.shadow.camera, { left: -7.5, right: 7.5, top: 7.5, bottom: -7.5, near: 1, far: 40 });
    scene.add(key);
    const rim = new THREE.DirectionalLight('#a9c4ff', 0.75); rim.position.set(-7, 6, -8); scene.add(rim);
    // Blender-like infinite grid with X (red) / Y (green) axes
    this.gridMat = new THREE.ShaderMaterial({ vertexShader: GRID_VS, fragmentShader: GRID_FS, transparent: true, depthWrite: false, uniforms: { uCam: { value: new THREE.Vector3() }, uMinor: { value: new THREE.Color('#57575d') }, uMajor: { value: new THREE.Color('#6b6b72') }, uX: { value: new THREE.Color('#ff3352') }, uY: { value: new THREE.Color('#8bdc00') }, uFade: { value: 60 } } });
    const grid = new THREE.Mesh(new THREE.PlaneGeometry(400, 400), this.gridMat);
    grid.rotation.x = -Math.PI / 2; grid.renderOrder = -2; scene.add(grid);
    const shadowFloor = new THREE.Mesh(new THREE.PlaneGeometry(40, 40), new THREE.ShadowMaterial({ opacity: 0.32 }));
    shadowFloor.rotation.x = -Math.PI / 2; shadowFloor.position.y = 0.002; shadowFloor.receiveShadow = true; scene.add(shadowFloor);
    // groups
    this.boardGroup = new THREE.Group(); scene.add(this.boardGroup);
    this.markGroup = new THREE.Group(); scene.add(this.markGroup);
    this.arrowGroup = new THREE.Group(); scene.add(this.arrowGroup);
    this.pieceGroup = new THREE.Group(); scene.add(this.pieceGroup);
    // camera & controls
    this.camera = new THREE.PerspectiveCamera(30, 1, 0.1, 300);
    this.camera.position.set(0, 14, 9);
    const c = this.controls = new OrbitControls(this.camera, r.domElement);
    c.target.set(0, 0, 0); c.enableDamping = true; c.dampingFactor = 0.08; c.minDistance = 4; c.maxDistance = 70; c.maxPolarAngle = Math.PI * 0.495; c.autoRotateSpeed = 0.7;
    c.addEventListener('start', () => { this.camTween = null; this.userOrbit = true; });
    c.addEventListener('change', () => { this.dirty = true; });
    c.update();
    this.raycaster = new THREE.Raycaster();
    this.plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -SURF);
    this._bindPointer();
    this.ro = new ResizeObserver(() => this._resize());
    this.ro.observe(this.el);
    this.unsub = app.store.on((e) => { if (e.type === 'settings') this._onSetting(e.key); });
    this._applyQuality();
    this._buildBoard();
    this._loop = this._loop.bind(this);
    this.running = false;
  }

  // ------------------------------------------------------------ attach / api
  attach(container, owner, opts) {
    if (this.owner && this.owner !== owner && this.owner._lostViewport) this.owner._lostViewport();
    this.owner = owner;
    Object.assign(this.o, opts);
    container.appendChild(this.el);
    this.el.classList.toggle('show-stats', !!(owner && owner.opts && owner.opts.force3d));
    this.userOrbit = false; this.view = null;
    this._clearPieces();
    this.setArrows([]); this.setMarks([]); this.setBadge(null);
    this.fen = null;
    this._applyCamera(true);
    this._resize();
    this._updateStats();
    if (!this.running) { this.running = true; requestAnimationFrame(this._loop); }
    return this;
  }
  detach(owner) {
    if (owner && this.owner !== owner) return;
    this.owner = null;
    this.el.remove();
    this.running = false;
    this.sel = null; this.drag = null;
  }
  destroy() { this.detach(this.owner); }

  setAppearance(o) {
    const reorient = o.orientation && o.orientation !== this.o.orientation;
    Object.assign(this.o, o);
    if (reorient) { this._applyCamera(false); this._orientPieces(); }
    this.dirty = true;
  }

  _onSetting(key) {
    const s = this.app.store.settings;
    if (key === 'pieceSet') { const fen = this.fen; this._clearPieces(); this.fen = null; if (fen) this.setPosition(fen, { lastMove: this.lastMove, animate: false }); this._updateStats(); }
    if (['boardTheme', 'frame', 'coords', 'customLight', 'customDark'].includes(key)) { this._buildBoard(); this._updateStats(); }
    if (key === 'quality' || key === 'shadows') { this._applyQuality(); this._buildBoard(); }
    if (key === 'camera') { this.userOrbit = false; this._applyCamera(false); }
    if (key === 'autoRotate') { this.controls.autoRotate = !!s.autoRotate; }
    if (key === 'lang') this._buildOverlayLabels();
    this.dirty = true;
  }

  _applyQuality() {
    const s = this.app.store.settings;
    const low = s.quality === 'low';
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, low ? 1.25 : 2));
    this.renderer.shadowMap.enabled = !!s.shadows;
    this.key.castShadow = !!s.shadows;
    this.key.shadow.mapSize.set(low ? 1024 : 2048, low ? 1024 : 2048);
    if (this.key.shadow.map) { this.key.shadow.map.dispose(); this.key.shadow.map = null; }
    this.controls.autoRotate = !!s.autoRotate;
    this.dirty = true;
  }

  _resize() {
    const w = this.el.clientWidth, h = this.el.clientHeight;
    if (!w || !h) return;
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.camera.fov = 30;
    this.camera.updateProjectionMatrix();
    this.el.classList.toggle('compact', w < 430);
    // keep the board filling the canvas unless the user has orbited by hand
    if (!this.userOrbit && !this.camTween) this._applyCamera(true);
    this.dirty = true;
  }

  // ------------------------------------------------------------ camera
  /** Distance at which every corner of the board (and the height of the pieces) fits the canvas. */
  _fitDistance(dir, target, margin = 0.95) {
    const h = (this.boardW || 9.2) / 2;
    const pts = [];
    for (const x of [-h, h]) for (const z of [-h, h]) { pts.push(new THREE.Vector3(x, 0, z)); pts.push(new THREE.Vector3(x * 0.9, 1.0, z * 0.9)); }
    const cam = this._fitCam || (this._fitCam = new THREE.PerspectiveCamera());
    cam.fov = this.camera.fov; cam.aspect = this.camera.aspect || 1; cam.near = 0.1; cam.far = 400; cam.updateProjectionMatrix();
    const v = new THREE.Vector3();
    let lo = 3, hi = 120;
    for (let i = 0; i < 28; i++) {
      const d = (lo + hi) / 2;
      cam.position.copy(target).addScaledVector(dir, d); cam.lookAt(target); cam.updateMatrixWorld(true);
      let ok = true;
      for (const p of pts) { v.copy(p).project(cam); if (v.z > 1 || Math.abs(v.x) > margin || Math.abs(v.y) > margin) { ok = false; break; } }
      if (ok) hi = d; else lo = d;
    }
    return hi;
  }
  _presetFor(key, custom) {
    const p = custom || CAMERA_PRESETS[key] || CAMERA_PRESETS.diagonal;
    const az = p.az + (this.o.orientation === 'b' ? Math.PI : 0);
    const dir = new THREE.Vector3(Math.sin(p.polar) * Math.sin(az), Math.cos(p.polar), Math.sin(p.polar) * Math.cos(az)).normalize();
    const target = new THREE.Vector3(0, p.ty || 0, 0);
    const d = this._fitDistance(dir, target, p.margin || 0.95);
    return { pos: target.clone().addScaledVector(dir, d), target };
  }
  _applyCamera(instant, custom) {
    const key = this.app.store.settings.camera;
    if (custom !== undefined) this.view = custom; else if (!instant) this.view = null;
    const p = this._presetFor(key, this.view);
    this.overlay.querySelectorAll('[data-cam]').forEach((b) => b.classList.toggle('on', !this.view && b.dataset.cam === key));
    if (instant) { this.camTween = null; this.camera.position.copy(p.pos); this.controls.target.copy(p.target); this.controls.update(); this.dirty = true; return; }
    this.camTween = { p0: this.camera.position.clone(), t0: this.controls.target.clone(), p1: p.pos, t1: p.target, start: performance.now(), dur: 800 };
  }

  // ------------------------------------------------------------ board
  _buildBoard() {
    const s = this.app.store.settings;
    for (const ch of [...this.boardGroup.children]) { this.boardGroup.remove(ch); ch.geometry && ch.geometry.dispose(); }
    const frame = s.frame || 'kutahya';
    const hasBand = frame !== 'none';
    const M = hasBand ? 0.6 : 0.16;
    const W = 8 + 2 * M;
    const refit = this.boardW && Math.abs(this.boardW - W) > 1e-3;
    this.boardW = W;
    const S = s.quality === 'low' ? 1024 : 2048;
    const k = S / W;
    const cv = document.createElement('canvas'); cv.width = cv.height = S;
    const g = cv.getContext('2d');
    const ivory = frame === 'wood' ? '#5B3A22' : frame === 'none' ? '#2A2B31' : '#F7F1E3';
    g.fillStyle = ivory; g.fillRect(0, 0, S, S);
    if (frame === 'wood') {
      const wood = boardSurfaceCanvas('walnut', s, 256);
      g.save(); g.globalAlpha = 0.9; for (let i = 0; i < 4; i++) g.drawImage(wood, 0, 0, 256, 256, i % 2 ? S - M * k : 0, 0, M * k, S); g.restore();
      g.drawImage(wood, 0, 0, 256, 64, 0, 0, S, M * k); g.drawImage(wood, 0, 192, 256, 64, 0, S - M * k, S, M * k);
      g.strokeStyle = '#D9A62B'; g.lineWidth = k * 0.025; g.strokeRect(k * 0.1, k * 0.1, S - k * 0.2, S - k * 0.2);
    }
    if (frame === 'kutahya' || frame === 'iznik') {
      const rim = 0.05, band = 0.3;
      const P = PALETTES[frame];
      g.fillStyle = P.cob; g.fillRect(0, 0, S, S);
      g.fillStyle = ivory; g.fillRect(rim * k, rim * k, S - 2 * rim * k, S - 2 * rim * k);
      const bx = rim * k, bw = band * k, inner = S - 2 * bx;
      drawBand(g, bx + bw, bx, inner - 2 * bw, bw, frame, false);
      drawBand(g, bx + bw, S - bx - bw, inner - 2 * bw, bw, frame, false);
      drawBand(g, bx, bx + bw, inner - 2 * bw, bw, frame, true);
      drawBand(g, S - bx - bw, bx + bw, inner - 2 * bw, bw, frame, true);
      for (const [x, y] of [[bx, bx], [S - bx - bw, bx], [bx, S - bx - bw], [S - bx - bw, S - bx - bw]]) drawCorner(g, x, y, bw, frame);
      g.strokeStyle = P.cob; g.lineWidth = k * 0.012; g.strokeRect((rim + band) * k, (rim + band) * k, S - 2 * (rim + band) * k, S - 2 * (rim + band) * k);
    }
    // squares
    const surf = boardSurfaceCanvas(s.boardTheme, s, Math.round(8 * k));
    g.drawImage(surf, M * k, M * k, 8 * k, 8 * k);
    const lineCol = frame === 'kutahya' || frame === 'iznik' ? PALETTES[frame].cob : frame === 'wood' ? '#D9A62B' : '#111';
    g.strokeStyle = lineCol; g.lineWidth = k * 0.018; g.strokeRect(M * k, M * k, 8 * k, 8 * k);
    // coordinates in the strip next to the squares
    if (s.coords) {
      const strip = hasBand ? 0.22 : 0.14;
      g.fillStyle = frame === 'wood' ? '#F0D9B5' : frame === 'none' ? '#C8C8CE' : PALETTES[frame].cob;
      g.font = `600 ${Math.round(k * (hasBand ? 0.15 : 0.1))}px Georgia, 'Times New Roman', serif`;
      g.textAlign = 'center'; g.textBaseline = 'middle';
      const c0 = (M - strip / 2) * k, c1 = S - c0;
      for (let i = 0; i < 8; i++) {
        const x = (M + i + 0.5) * k, y = (M + 7 - i + 0.5) * k;
        g.fillText(FILES[i], x, c1); g.save(); g.translate(x, c0); g.rotate(Math.PI); g.fillText(FILES[i], 0, 0); g.restore();
        g.fillText(String(i + 1), c0, y); g.save(); g.translate(c1, y); g.rotate(Math.PI); g.fillText(String(i + 1), 0, 0); g.restore();
      }
    }
    const tex = new THREE.CanvasTexture(cv);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = this.renderer.capabilities.getMaxAnisotropy();
    if (this.boardTex) this.boardTex.dispose();
    this.boardTex = tex;
    const glaze = frame === 'kutahya' || frame === 'iznik';
    const topMat = new THREE.MeshPhysicalMaterial({ map: tex, roughness: 0.62, clearcoat: glaze ? 0.18 : 0.08, clearcoatRoughness: 0.45, envMapIntensity: 0.55 });
    const sideMat = new THREE.MeshPhysicalMaterial({ color: glaze ? '#F3ECDD' : frame === 'wood' ? '#4A2F1B' : '#26272C', roughness: 0.35, clearcoat: 0.6 });
    const plinthMat = new THREE.MeshPhysicalMaterial({ color: glaze ? (frame === 'iznik' ? '#163574' : '#1B4596') : frame === 'wood' ? '#3A2414' : '#1C1D22', roughness: 0.28, clearcoat: 1, clearcoatRoughness: 0.15 });
    const top = new THREE.Mesh(new THREE.BoxGeometry(W, 0.1, W), [sideMat, sideMat, topMat, sideMat, sideMat, sideMat]);
    top.position.y = SURF - 0.05; top.receiveShadow = true; top.castShadow = true;
    const plinth = new THREE.Mesh(new RoundedBoxGeometry(W + 0.3, SURF - 0.08, W + 0.3, 4, 0.09), plinthMat);
    plinth.position.y = (SURF - 0.08) / 2; plinth.receiveShadow = true; plinth.castShadow = true;
    this.boardGroup.add(plinth, top);
    this.dirty = true;
    if (refit && !this.userOrbit) this._applyCamera(true);
  }

  // ------------------------------------------------------------ pieces
  _template(set, code) {
    const key = set + code;
    if (!this.templates[key]) {
      const fn = SET_BUILDERS[set] || SET_BUILDERS.classic;
      this.templates[key] = fn(code[1].toLowerCase(), code[0]);
    }
    return this.templates[key];
  }
  _yaw(code) {
    const set = this.app.store.settings.pieceSet;
    const white = code[0] === 'w';
    const knight = code[1] === 'N';
    // knights are turned to show their profile (like a 2D diagram), slightly towards the opponent
    if (knight && (set === 'classic' || set === 'royal' || set === 'mascot' || set === 'animals')) return white ? -1.92 : -1.22;
    return white ? Math.PI : 0;
  }
  _orientPieces() { for (const p of this.pieces.values()) p.obj.rotation.y = this._yaw(p.code); this.dirty = true; }
  _clearPieces() { for (const p of this.pieces.values()) this.pieceGroup.remove(p.obj); this.pieces.clear(); this.tweens = []; this.dirty = true; }
  _addPiece(code, sq) {
    const set = this.app.store.settings.pieceSet;
    const obj = this._template(set, code).clone();
    obj.scale.setScalar(SET_SCALE[set] || 1);
    obj.userData.baseScale = SET_SCALE[set] || 1;
    obj.position.copy(sqPos(sq));
    obj.rotation.y = this._yaw(code);
    obj.userData.sq = sq;
    const p = { id: ++this.uid, code, sq, obj };
    obj.userData.pid = p.id;
    this.pieceGroup.add(obj);
    this.pieces.set(p.id, p);
    return p;
  }

  setPosition(fen, { lastMove = null, animate = true } = {}) {
    const next = parseFen(fen);
    const old = [...this.pieces.values()];
    const used = new Set(); const assigned = new Map();
    for (const n of next) { const o = old.find((p) => !used.has(p.id) && p.sq === n.sq && p.code === n.code); if (o) { used.add(o.id); assigned.set(n, o); } }
    if (lastMove) {
      const n = next.find((x) => !assigned.has(x) && x.sq === lastMove.to);
      const o = old.find((p) => !used.has(p.id) && p.sq === lastMove.from);
      if (n && o) { used.add(o.id); assigned.set(n, o); if (o.code !== n.code) { this.pieceGroup.remove(o.obj); const np = this._addPiece(n.code, o.sq); this.pieces.delete(np.id); o.obj = np.obj; o.code = n.code; o.obj.userData.pid = o.id; } }
    }
    for (const n of next) {
      if (assigned.has(n)) continue;
      let best = null, bd = 99;
      for (const p of old) { if (used.has(p.id) || p.code !== n.code) continue; const a = sqPos(p.sq), b = sqPos(n.sq); const d = Math.abs(a.x - b.x) + Math.abs(a.z - b.z); if (d < bd) { bd = d; best = p; } }
      if (best) { used.add(best.id); assigned.set(n, best); }
    }
    const speed = this.app.store.settings.animSpeed || 1;
    for (const p of old) if (!used.has(p.id)) {
      this.pieces.delete(p.id);
      if (animate) this.tweens.push({ obj: p.obj, kind: 'out', start: performance.now(), dur: 280 / speed, onDone: () => this.pieceGroup.remove(p.obj) });
      else this.pieceGroup.remove(p.obj);
    }
    for (const n of next) {
      const p = assigned.get(n);
      if (p) {
        const from = p.obj.position.clone(), to = sqPos(n.sq);
        p.sq = n.sq; p.obj.userData.sq = n.sq;
        if (from.distanceTo(to) > 0.01) {
          if (animate && !(this.dragged === n.sq)) {
            const arc = p.code[1] === 'N' ? 0.75 : 0.18 + from.distanceTo(to) * 0.03;
            this.tweens.push({ obj: p.obj, kind: 'move', from, to, arc, start: performance.now(), dur: (300 + from.distanceTo(to) * 22) / speed });
          } else p.obj.position.copy(to);
        }
      } else {
        const np = this._addPiece(n.code, n.sq);
        if (animate) { np.obj.scale.setScalar(0.01); this.tweens.push({ obj: np.obj, kind: 'in', start: performance.now(), dur: 260 / speed }); }
      }
    }
    this.dragged = null;
    this.fen = fen; this.lastMove = lastMove;
    try { this.chess = new Chess(fen); } catch (e) { this.chess = null; }
    this.checkSq = null;
    if (this.chess && this.chess.inCheck()) { const turn = this.chess.turn(); const kk = this.chess.board().flat().find((x) => x && x.type === 'k' && x.color === turn); if (kk) this.checkSq = kk.square; }
    this.sel = null; this.targets = [];
    this._renderMarks();
    this.dirty = true;
  }

  // ------------------------------------------------------------ marks / arrows / badge
  setMarks(marks) { this.marks = marks || []; this._renderMarks(); }
  _markMesh(sq, color, opacity, kind = 'square') {
    let geo;
    if (kind === 'dot') geo = new THREE.CircleGeometry(0.15, 28);
    else if (kind === 'ring') geo = new THREE.RingGeometry(0.39, 0.47, 40);
    else geo = new THREE.PlaneGeometry(1, 1);
    const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false }));
    m.rotation.x = -Math.PI / 2;
    m.position.copy(sqPos(sq, SURF + 0.003 + (kind !== 'square' ? 0.002 : 0)));
    m.renderOrder = 1;
    this.markGroup.add(m);
    return m;
  }
  _renderMarks() {
    for (const m of [...this.markGroup.children]) { this.markGroup.remove(m); m.geometry.dispose(); m.material.dispose(); }
    if (this.lastMove) { this._markMesh(this.lastMove.from, '#FFD640', 0.4); this._markMesh(this.lastMove.to, '#FFD640', 0.48); }
    if (this.checkSq) { const m = this._markMesh(this.checkSq, '#FF2A2A', 0.62); m.material.map = this._glowTex(); m.material.needsUpdate = true; }
    for (const mk of this.marks || []) {
      const col = { hint: '#14A39A', good: '#2FA84F', wrong: '#E0352B', sel: '#1F56C3', last: '#FFD640' }[mk.kind] || '#14A39A';
      this._markMesh(mk.sq, col, mk.kind === 'hint' ? 0.55 : 0.5);
    }
    if (this.sel) {
      this._markMesh(this.sel, '#1F56C3', 0.45);
      for (const tg of this.targets || []) this._markMesh(tg.to, '#0F1A33', 0.3, tg.captured ? 'ring' : 'dot');
    }
    this.dirty = true;
  }
  _glowTex() {
    if (this._glow) return this._glow;
    const c = document.createElement('canvas'); c.width = c.height = 128;
    const g = c.getContext('2d'); const gr = g.createRadialGradient(64, 64, 4, 64, 64, 64);
    gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.45, 'rgba(255,255,255,.6)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
    this._glow = new THREE.CanvasTexture(c);
    return this._glow;
  }
  flash(sq, kind = 'good', ms = 700) {
    const m = this._markMesh(sq, kind === 'wrong' ? '#E0352B' : kind === 'hint' ? '#14A39A' : '#2FA84F', 0.55);
    setTimeout(() => { this.markGroup.remove(m); m.geometry.dispose(); m.material.dispose(); this.dirty = true; }, ms);
  }

  setArrows(arrows) {
    for (const a of [...this.arrowGroup.children]) { this.arrowGroup.remove(a); a.geometry.dispose(); a.material.dispose(); }
    for (const a of arrows || []) {
      if (!a.from || !a.to || a.from === a.to) continue;
      const A = sqPos(a.from), B = sqPos(a.to);
      const dx = Math.abs(A.x - B.x), dz = Math.abs(A.z - B.z);
      const knight = (dx === 1 && dz === 2) || (dx === 2 && dz === 1);
      const pts = knight ? [A, dz > dx ? new THREE.Vector3(A.x, SURF, B.z) : new THREE.Vector3(B.x, SURF, A.z), B] : [A, B];
      const shape = this._arrowShape(pts.map((p) => [p.x, p.z]));
      const geo = new THREE.ShapeGeometry(shape);
      geo.rotateX(Math.PI / 2);
      const mesh = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: a.color || '#3DAA55', transparent: true, opacity: a.opacity ?? 0.82, depthWrite: false, side: THREE.DoubleSide }));
      mesh.position.y = SURF + 0.012; mesh.renderOrder = 3;
      this.arrowGroup.add(mesh);
    }
    this.dirty = true;
  }
  _arrowShape(P) {
    const w = 0.085, hw = 0.24, hl = 0.36;
    const n = P.length;
    const dir = (a, b) => { const x = b[0] - a[0], z = b[1] - a[1], l = Math.hypot(x, z); return [x / l, z / l]; };
    const d0 = dir(P[0], P[1]);
    const start = [P[0][0] + d0[0] * 0.28, P[0][1] + d0[1] * 0.28];
    const dl = dir(P[n - 2], P[n - 1]);
    const tip = P[n - 1];
    const neck = [tip[0] - dl[0] * hl, tip[1] - dl[1] * hl];
    const pts = [start].concat(P.slice(1, -1)).concat([neck]);
    const left = [], right = [];
    for (let i = 0; i < pts.length; i++) {
      const d = i < pts.length - 1 ? dir(pts[i], pts[i + 1]) : dir(pts[i - 1], pts[i]);
      let nx = -d[1], nz = d[0];
      if (i > 0 && i < pts.length - 1) { const dp = dir(pts[i - 1], pts[i]); nx = -(dp[1] + d[1]); nz = dp[0] + d[0]; const l = Math.hypot(nx, nz); nx /= l; nz /= l; const cos = nx * -dp[1] + nz * dp[0]; nx /= cos; nz /= cos; }
      left.push([pts[i][0] + nx * w, pts[i][1] + nz * w]); right.push([pts[i][0] - nx * w, pts[i][1] - nz * w]);
    }
    const nx = -dl[1], nz = dl[0];
    const outline = left.concat([[neck[0] + nx * hw, neck[1] + nz * hw], tip, [neck[0] - nx * hw, neck[1] - nz * hw]]).concat(right.reverse());
    const sh = new THREE.Shape();
    outline.forEach((p, i) => (i ? sh.lineTo(p[0], p[1]) : sh.moveTo(p[0], p[1])));
    sh.closePath();
    return sh;
  }

  setBadge(b) {
    if (this.badge) { this.scene.remove(this.badge); this.badge.material.map.dispose(); this.badge.material.dispose(); this.badge = null; }
    if (!b || !b.sq || !CLASS_META[b.cls]) { this.dirty = true; return; }
    const meta = CLASS_META[b.cls];
    const c = document.createElement('canvas'); c.width = c.height = 128;
    const g = c.getContext('2d');
    g.fillStyle = 'rgba(0,0,0,.25)'; g.beginPath(); g.arc(64, 68, 56, 0, 7); g.fill();
    g.fillStyle = meta.color; g.beginPath(); g.arc(64, 62, 56, 0, 7); g.fill();
    g.strokeStyle = 'rgba(255,255,255,.9)'; g.lineWidth = 6; g.stroke();
    g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle';
    const sym = { brilliant: '!!', great: '!', best: '★', excellent: '✓', good: '✓', book: '▤', forced: '→', inaccuracy: '?!', mistake: '?', miss: '✕', blunder: '??' }[b.cls] || '';
    g.font = `900 ${sym.length > 1 ? 54 : 66}px system-ui, -apple-system, sans-serif`;
    g.fillText(sym, 64, 66);
    const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, depthTest: false, transparent: true }));
    sp.scale.setScalar(0.5);
    const p = sqPos(b.sq);
    sp.position.set(p.x + 0.3, SURF + 1.28, p.z - 0.3);
    sp.renderOrder = 10;
    this.badge = sp; this.scene.add(sp);
    this.dirty = true;
  }

  // ------------------------------------------------------------ interaction
  _ndc(e) { const r = this.renderer.domElement.getBoundingClientRect(); return new THREE.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1); }
  _boardPoint(e, y = SURF) {
    this.raycaster.setFromCamera(this._ndc(e), this.camera);
    this.plane.constant = -y;
    const pt = new THREE.Vector3();
    return this.raycaster.ray.intersectPlane(this.plane, pt) ? pt : null;
  }
  _sqFromPoint(pt) { if (!pt) return null; const f = Math.floor(pt.x + 4), r = Math.floor(4 - pt.z); if (f < 0 || f > 7 || r < 0 || r > 7) return null; return FILES[f] + (r + 1); }
  _pick(e) {
    this.raycaster.setFromCamera(this._ndc(e), this.camera);
    const hits = this.raycaster.intersectObjects(this.pieceGroup.children, true);
    for (const h of hits) { let o = h.object; while (o && o.parent !== this.pieceGroup) o = o.parent; if (o && o.userData.sq) return o.userData.sq; }
    return this._sqFromPoint(this._boardPoint(e));
  }
  _canMove(sq) {
    if (!this.o.interactive || !this.chess) return false;
    const p = this.chess.get(sq); if (!p) return false;
    if (this.o.movable === 'both') return p.color === this.chess.turn();
    return p.color === this.o.movable && p.color === this.chess.turn();
  }
  _pieceAt(sq) { for (const p of this.pieces.values()) if (p.sq === sq) return p; return null; }
  _select(sq) { this.sel = sq; this.targets = sq && this.chess ? this.chess.moves({ square: sq, verbose: true }) : []; this._renderMarks(); }

  _bindPointer() {
    const el = this.renderer.domElement;
    el.addEventListener('pointerdown', (e) => {
      if (!this.o.interactive || e.button > 0) return;
      const sq = this._pick(e);
      if (!sq) return;
      if (this.sel && this.sel !== sq && this.targets.some((m) => m.to === sq)) { this.controls.enabled = false; this._pendingClickMove = [this.sel, sq]; return; }
      if (this._canMove(sq)) {
        this.controls.enabled = false;
        this._select(sq);
        const p = this._pieceAt(sq);
        if (p) this.drag = { p, sq, x0: e.clientX, y0: e.clientY, moved: false };
      } else if (this.sel) { this._select(null); }
    }, true);
    el.addEventListener('pointermove', (e) => {
      if (!this.drag) {
        if (this.o.interactive) { const sq = this._pick(e); el.style.cursor = sq && this._canMove(sq) ? 'grab' : ''; }
        return;
      }
      if (!this.drag.moved && Math.hypot(e.clientX - this.drag.x0, e.clientY - this.drag.y0) < 5) return;
      this.drag.moved = true;
      el.style.cursor = 'grabbing';
      const pt = this._boardPoint(e, SURF + 0.3);
      if (pt) { this.drag.p.obj.position.set(pt.x, SURF + 0.3, pt.z); this.dirty = true; }
    });
    const up = async (e) => {
      this.controls.enabled = true;
      el.style.cursor = '';
      if (this._pendingClickMove) { const [f, t2] = this._pendingClickMove; this._pendingClickMove = null; await this._tryMove(f, t2); return; }
      if (!this.drag) return;
      const d = this.drag; this.drag = null;
      if (!d.moved) return;
      const to = this._sqFromPoint(this._boardPoint(e));
      if (to && to !== d.sq && this.targets.some((m) => m.to === to)) {
        d.p.obj.position.copy(sqPos(to));
        this.dragged = to;
        const ok = await this._tryMove(d.sq, to);
        if (!ok) this._tweenBack(d.p);
      } else this._tweenBack(d.p);
    };
    el.addEventListener('pointerup', up);
    el.addEventListener('pointercancel', up);
  }
  _tweenBack(p) { this.tweens.push({ obj: p.obj, kind: 'move', from: p.obj.position.clone(), to: sqPos(p.sq), arc: 0.05, start: performance.now(), dur: 200 }); this.dirty = true; }

  async _tryMove(from, to) {
    const cand = (this.targets || []).filter((m) => m.to === to);
    if (!cand.length) return false;
    let promotion;
    if (cand.some((m) => m.promotion)) { promotion = await this._askPromotion(this.chess.turn()); if (!promotion) { const p = this._pieceAt(from); if (p) this._tweenBack(p); return false; } }
    this.sel = null; this.targets = [];
    this._renderMarks();
    if (this.o.onMove) { const ok = await this.o.onMove({ from, to, promotion }); if (!ok) { const p = this._pieceAt(from); if (p) this._tweenBack(p); return false; } }
    return true;
  }
  _askPromotion(color) {
    return new Promise((res) => {
      const box = document.createElement('div');
      box.className = 'vp-pill'; box.style.cssText = 'position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);padding:6px;gap:6px;z-index:5';
      for (const tp of ['Q', 'N', 'R', 'B']) {
        const b = document.createElement('button');
        b.style.cssText = `width:54px;height:54px;background:${pieceImage('classic', color + tp)} center/80% no-repeat;border-radius:10px`;
        b.onclick = (e) => { e.stopPropagation(); box.remove(); res(tp.toLowerCase()); };
        box.appendChild(b);
      }
      this.overlay.appendChild(box);
    });
  }

  // ------------------------------------------------------------ overlay (Blender-like)
  _buildOverlay() {
    const ov = this.overlay = document.createElement('div');
    ov.className = 'vp-overlay';
    ov.innerHTML = `<div class="vp-gizmo" title="View"><svg viewBox="-50 -50 100 100"></svg></div>
      <div class="vp-cams"><div class="vp-pill" data-vp="cams"></div></div>
      <div class="vp-stats"></div>`;
    this.el.appendChild(ov);
    this._buildGizmo();
    this._buildOverlayLabels();
    ov.querySelector('[data-vp=cams]').addEventListener('click', (e) => {
      const b = e.target.closest('[data-cam]'); if (!b) return;
      e.stopPropagation();
      this.userOrbit = false;
      if (this.app.store.settings.camera === b.dataset.cam) this._applyCamera(false, null);
      else this.app.store.set('camera', b.dataset.cam);
    });
    // The gizmo is redrawn while the camera moves, so a click could land on an
    // element that no longer exists. Pick the nearest axis on pointer-down instead.
    const gz = ov.querySelector('.vp-gizmo');
    gz.addEventListener('pointerdown', (e) => {
      e.preventDefault(); e.stopPropagation();
      const r = gz.getBoundingClientRect();
      const x = ((e.clientX - r.left) / r.width) * 100 - 50, y = ((e.clientY - r.top) / r.height) * 100 - 50;
      let best = null, bd = 1e9;
      for (const it of this.gz) { const d = Math.hypot(it.x - x, it.y - y) - (it.pos ? 2 : 0); if (d < bd) { bd = d; best = it; } }
      if (best && bd < 16) { this.userOrbit = false; this._applyCamera(false, GIZMO_VIEWS[best.key]); }
    });
  }
  _buildGizmo() {
    const NS = 'http://www.w3.org/2000/svg';
    const svg = this.overlay.querySelector('.vp-gizmo svg');
    svg.innerHTML = '';
    const axes = [
      { v: new THREE.Vector3(1, 0, 0), c: '#ff3352', l: 'X', k: 'x' },
      { v: new THREE.Vector3(0, 0, -1), c: '#8bdc00', l: 'Y', k: 'y' },
      { v: new THREE.Vector3(0, 1, 0), c: '#2890ff', l: 'Z', k: 'z' }
    ];
    this.gz = [];
    for (const a of axes) {
      for (const pos of [true, false]) {
        const g = document.createElementNS(NS, 'g');
        let line = null;
        if (pos) { line = document.createElementNS(NS, 'line'); line.setAttribute('x1', '0'); line.setAttribute('y1', '0'); line.setAttribute('stroke', a.c); line.setAttribute('stroke-width', '2.4'); line.setAttribute('stroke-linecap', 'round'); g.appendChild(line); }
        const c = document.createElementNS(NS, 'circle');
        c.setAttribute('r', pos ? '9' : '6.5');
        c.setAttribute('fill', pos ? a.c : 'rgba(0,0,0,.28)');
        c.setAttribute('stroke', a.c); c.setAttribute('stroke-width', pos ? '0' : '1.6');
        g.appendChild(c);
        let tx = null;
        if (pos) { tx = document.createElementNS(NS, 'text'); tx.setAttribute('text-anchor', 'middle'); tx.setAttribute('font-size', '11'); tx.setAttribute('font-weight', '800'); tx.setAttribute('fill', '#16161a'); tx.setAttribute('font-family', 'system-ui,-apple-system,sans-serif'); tx.textContent = a.l; g.appendChild(tx); }
        svg.appendChild(g);
        this.gz.push({ v: pos ? a.v.clone() : a.v.clone().negate(), pos, key: a.k + (pos ? '+' : '-'), g, c, line, tx, x: 0, y: 0, z: 0 });
      }
    }
    this._gzOrder = '';
  }
  _buildOverlayLabels() {
    const cams = ['top', 'diagonal', 'corner', 'side', 'player'];
    const cur = this.app.store.settings.camera;
    this.overlay.querySelector('[data-vp=cams]').innerHTML = cams.map((k) => `<button data-cam="${k}" class="${!this.view && cur === k ? 'on' : ''}" title="${t('cam_' + k)}"><span class="cam-ic cam-${k}"></span><span class="cam-l">${t('cam_' + k)}</span></button>`).join('');
    this._updateStats();
  }
  _updateStats() {
    const s = this.app.store.settings;
    const el = this.overlay && this.overlay.querySelector('.vp-stats');
    if (el) el.innerHTML = `Hamle 3D<br>${t('set_' + s.pieceSet)} · ${t('b_' + s.boardTheme)} · ${t('fr_' + s.frame)}`;
  }
  _updateGizmo() {
    if (!this.gz) return;
    const m = new THREE.Matrix4().extractRotation(this.camera.matrixWorldInverse);
    const p = new THREE.Vector3();
    for (const it of this.gz) {
      p.copy(it.v).applyMatrix4(m);
      it.x = p.x * 34; it.y = -p.y * 34; it.z = p.z;
      it.c.setAttribute('cx', it.x.toFixed(1)); it.c.setAttribute('cy', it.y.toFixed(1));
      if (it.line) { it.line.setAttribute('x2', it.x.toFixed(1)); it.line.setAttribute('y2', it.y.toFixed(1)); }
      if (it.tx) { it.tx.setAttribute('x', it.x.toFixed(1)); it.tx.setAttribute('y', (it.y + 4).toFixed(1)); }
    }
    const order = [...this.gz].sort((a, b) => a.z - b.z);
    const key = order.map((o) => o.key).join();
    if (key !== this._gzOrder) { this._gzOrder = key; const svg = this.overlay.querySelector('.vp-gizmo svg'); for (const o of order) svg.appendChild(o.g); }
  }

  // ------------------------------------------------------------ loop
  _loop(now) {
    if (!this.running) return;
    requestAnimationFrame(this._loop);
    let active = false;
    if (this.camTween) {
      const k = Math.min(1, (now - this.camTween.start) / this.camTween.dur), e = easeInOut(k);
      this.camera.position.lerpVectors(this.camTween.p0, this.camTween.p1, e);
      this.controls.target.lerpVectors(this.camTween.t0, this.camTween.t1, e);
      if (k >= 1) this.camTween = null;
      active = true;
    }
    if (this.tweens.length) {
      active = true;
      this.tweens = this.tweens.filter((tw) => {
        const k = Math.min(1, (now - tw.start) / tw.dur), e = easeInOut(k);
        if (tw.kind === 'move') { tw.obj.position.lerpVectors(tw.from, tw.to, e); tw.obj.position.y = tw.to.y + Math.sin(Math.PI * e) * tw.arc; }
        else if (tw.kind === 'out') { const s = 1 - e; tw.obj.scale.setScalar(Math.max(0.001, s) * (tw.obj.userData.baseScale || 1)); tw.obj.position.y = SURF - e * 0.2; }
        else if (tw.kind === 'in') { tw.obj.scale.setScalar(Math.max(0.001, 0.2 + 0.8 * (1 - Math.pow(1 - e, 3)) + Math.sin(e * Math.PI) * 0.12) * (tw.obj.userData.baseScale || 1)); }
        if (k >= 1) { if (tw.kind === 'in') tw.obj.scale.setScalar(tw.obj.userData.baseScale || 1); if (tw.onDone) tw.onDone(); return false; }
        return true;
      });
    }
    const changed = this.controls.update();
    if (changed || this.controls.autoRotate) active = true;
    if (active || this.dirty) {
      this.gridMat.uniforms.uCam.value.copy(this.camera.position);
      this.renderer.render(this.scene, this.camera);
      this._updateGizmo();
      this.dirty = false;
    }
  }

  /** Render a single frame immediately (used for screenshots/tests). */
  renderNow() { this.controls.update(); this.gridMat.uniforms.uCam.value.copy(this.camera.position); this.renderer.render(this.scene, this.camera); this._updateGizmo(); }
}
