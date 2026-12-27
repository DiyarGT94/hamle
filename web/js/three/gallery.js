/*
 * Piece gallery — the six pieces of a set on a lit shelf. Drag to turn them,
 * tap one (or tab to its label) to lift it out of the row.
 * Used by the app's gallery screen and by the stand-alone page pieces.html.
 */
import { THREE } from './kit.js';
import { RoomEnvironment, RoundedBoxGeometry } from '../../vendor/three.bundle.min.js';
import { SET_BUILDERS, SET_SCALE } from './sets.js';
import { ORDER, ROLE, CAST } from '../data/cast.js';

const GAP = 1.16;
// how each piece stands before anyone turns it; horses look better from the side
const FACE = { k: 0.32, q: 0.2, r: 0.2, b: -0.2, n: -0.3, p: 0.4 };
const FACE_SET = { royal: { n: -1.1 }, classic: { n: -1.1 }, animals: { n: -0.95, b: -0.55 }, soldiers: { n: -0.9 } };
const ease = (x) => 1 - Math.pow(1 - x, 3);
const back = (x) => { const c = 1.35; return 1 + (c + 1) * Math.pow(x - 1, 3) + c * Math.pow(x - 1, 2); };

export function createGallery(root, { set = 'landmarks', color = 'w', lang = 'en', onFocus = null } = {}) {
  root.classList.add('pg-stage');
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const r = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
  r.outputColorSpace = THREE.SRGBColorSpace;
  r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 0.98;
  r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap;
  r.setClearColor(0x000000, 0);
  root.appendChild(r.domElement);
  const labels = document.createElement('div'); labels.className = 'pg-labels'; root.appendChild(labels);

  const scene = new THREE.Scene();
  const pm = new THREE.PMREMGenerator(r);
  scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.4;
  scene.add(new THREE.HemisphereLight('#dfe8ff', '#2c2723', 0.35));
  const key = new THREE.DirectionalLight('#fff0da', 2.9);
  key.position.set(5.2, 6.4, 3.6); key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048); key.shadow.bias = -0.0004; key.shadow.normalBias = 0.02; key.shadow.radius = 4;
  Object.assign(key.shadow.camera, { left: -4.6, right: 4.6, top: 3.6, bottom: -3.6, near: 1, far: 20 });
  scene.add(key);
  const rim = new THREE.DirectionalLight('#a9c4ff', 1.5); rim.position.set(-6, 4, -4); scene.add(rim);
  const camera = new THREE.PerspectiveCamera(24, 1, 0.1, 80);

  const shelfMat = new THREE.MeshPhysicalMaterial({ color: '#3a3f47', roughness: 0.62, metalness: 0, envMapIntensity: 0.5 });
  const edgeMat = new THREE.MeshPhysicalMaterial({ color: '#c79a45', roughness: 0.3, metalness: 1 });
  const shelves = [0, 1].map(() => {
    const g = new THREE.Group();
    const top = new THREE.Mesh(new RoundedBoxGeometry(1, 0.1, 1.1, 3, 0.03), shelfMat); top.position.y = -0.05; top.receiveShadow = true;
    const line = new THREE.Mesh(new THREE.BoxGeometry(1, 0.012, 0.012), edgeMat); line.position.set(0, -0.05, 0.553);
    g.add(top, line); g.userData = { top, line }; scene.add(g); return g;
  });

  const slots = ORDER.map((k, i) => {
    const holder = new THREE.Group(); scene.add(holder);
    const btn = document.createElement('button');
    btn.type = 'button'; btn.className = 'pg-label'; btn.dataset.k = k;
    btn.addEventListener('focus', () => focus(i));
    btn.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') focus(i); });
    btn.addEventListener('click', () => focus(i));
    labels.appendChild(btn);
    return { k, holder, btn, piece: null, x: 0, y: 0, lift: 0, born: 0 };
  });

  let st = { set, color, lang }, focused = -1, spin = 0, drag = 0, dragV = 0, dirty = true, alive = true, visible = true, last = 0, cols = 6;
  const say = (k) => { const c = CAST[st.set][k]; return { role: ROLE[k][st.lang], name: c[st.lang], note: c.note[st.lang], key: k }; };

  function text() {
    slots.forEach((s) => {
      const c = say(s.k);
      s.btn.innerHTML = c.name === c.role ? `<b>${c.name}</b>` : `<small>${c.role}</small><b>${c.name}</b>`;
      s.btn.setAttribute('aria-label', `${c.role}: ${c.name}. ${c.note}`);
    });
  }
  function build() {
    const now = performance.now();
    slots.forEach((s, i) => {
      if (s.piece) { s.holder.remove(s.piece); s.piece.traverse((o) => o.geometry && o.geometry.dispose()); }
      const m = SET_BUILDERS[st.set](s.k, st.color);
      m.scale.setScalar(SET_SCALE[st.set] || 1);
      s.piece = m; s.holder.add(m); s.born = still ? -1e9 : now + i * 70;
    });
    dirty = true;
  }
  function focus(i) {
    if (focused === i) return;
    focused = i; dirty = true;
    slots.forEach((s, j) => s.btn.classList.toggle('on', j === i));
    if (onFocus) onFocus(i < 0 ? null : say(slots[i].k));
  }

  function layout() {
    const w = Math.max(1, root.clientWidth), h = Math.max(1, root.clientHeight);
    r.setPixelRatio(Math.min(2, Math.max(1.5, window.devicePixelRatio || 1))); r.setSize(w, h, false);
    const asp = w / h;
    cols = asp > 1.35 ? 6 : 3;
    const rows = 6 / cols, W = cols * GAP + 0.25, rowH = 2.08;
    slots.forEach((s, i) => { s.x = ((i % cols) - (cols - 1) / 2) * GAP; s.y = rows === 1 ? 0 : (Math.floor(i / cols) === 0 ? rowH / 2 : -rowH / 2); s.holder.position.x = s.x; });
    shelves.forEach((g, i) => { g.visible = i < rows; g.position.y = rows === 1 ? 0 : (i === 0 ? rowH / 2 : -rowH / 2); g.userData.top.scale.x = W; g.userData.line.scale.x = W - 0.06; });
    camera.aspect = asp;
    const H = rows === 1 ? 2.05 : rowH * 2 + 0.25, mid = rows === 1 ? 0.33 : 0.36;
    const half = Math.tan((camera.fov * Math.PI) / 360);
    const D = Math.max((W + 0.15) / 2 / (half * asp), H / 2 / half) + 0.6;
    camera.position.set(0, mid + D * 0.13, D); camera.lookAt(0, mid, 0); camera.updateProjectionMatrix(); camera.updateMatrixWorld();
    root.classList.toggle('two-rows', rows === 2);
    const v = new THREE.Vector3();
    slots.forEach((s) => {
      v.set(s.x, s.y - 0.13, 0.56).project(camera); s.btn.style.top = `${((1 - v.y) / 2) * 100}%`;
      v.set(s.x + GAP * 0.97, s.y, 0).project(camera); const a = v.x; v.set(s.x, s.y, 0).project(camera);
      s.btn.style.left = `${((v.x + 1) / 2) * 100}%`;
      s.btn.style.width = `${Math.round(((a - v.x) / 2) * w)}px`;
    });
    dirty = true;
  }

  function frame(t) {
    if (!alive) return;
    requestAnimationFrame(frame);
    if (!visible) { last = t; return; }
    const dt = Math.min(0.05, (t - last) / 1000 || 0); last = t;
    if (!still && !down) { spin += dt * 0.16; dirty = true; }
    if (Math.abs(dragV) > 1e-4 && !down) { drag += dragV; dragV *= 0.93; dirty = true; }
    let moving = false;
    slots.forEach((s, i) => {
      const goal = i === focused ? 1 : 0;
      if (Math.abs(goal - s.lift) > 0.002) { s.lift += (goal - s.lift) * (still ? 1 : 1 - Math.pow(0.0015, dt)); moving = true; } else s.lift = goal;
      const age = (t - s.born) / 520, b = age >= 1 ? 1 : age <= 0 ? 0.0001 : back(age);
      if (age < 1) moving = true;
      s.holder.position.y = s.y + ease(s.lift) * 0.1;
      s.holder.scale.setScalar(b * (1 + 0.12 * ease(s.lift)));
      s.holder.rotation.y = ((FACE_SET[st.set] || FACE)[s.k] ?? FACE[s.k]) + drag + Math.sin(spin + i * 0.55) * 0.42;
    });
    if (dirty || moving) { r.render(scene, camera); dirty = false; }
  }

  // drag to turn, tap to choose
  let down = null; const ray = new THREE.Raycaster(), p2 = new THREE.Vector2();
  const cv = r.domElement;
  const pick = (e) => {
    const q = cv.getBoundingClientRect(); p2.set(((e.clientX - q.left) / q.width) * 2 - 1, -((e.clientY - q.top) / q.height) * 2 + 1);
    ray.setFromCamera(p2, camera);
    const hit = ray.intersectObjects(slots.map((s) => s.holder), true)[0];
    return hit ? slots.findIndex((s) => { let o = hit.object; while (o && o !== s.holder) o = o.parent; return !!o; }) : -1;
  };
  const onDown = (e) => { down = { x: e.clientX, y: e.clientY, x0: e.clientX, moved: false }; dragV = 0; };
  const onMove = (e) => {
    if (!down) { if (e.pointerType === 'mouse') { const i = pick(e); cv.style.cursor = i >= 0 ? 'pointer' : 'grab'; if (i >= 0) focus(i); } return; }
    const dx = e.clientX - down.x; down.x = e.clientX;
    if (!down.moved && Math.abs(e.clientX - down.x0) > 5) { down.moved = true; try { cv.setPointerCapture(e.pointerId); } catch (x) { /* pointer already gone */ } }
    if (down.moved) { dragV = dx * 0.011; drag += dragV; dirty = true; cv.style.cursor = 'grabbing'; }
  };
  const onUp = (e) => { if (down && !down.moved && e.type === 'pointerup') { const i = pick(e); if (i >= 0) focus(i); } down = null; cv.style.cursor = ''; };
  cv.addEventListener('pointerdown', onDown); cv.addEventListener('pointermove', onMove);
  cv.addEventListener('pointerup', onUp); cv.addEventListener('pointercancel', onUp);

  const ro = new ResizeObserver(layout); ro.observe(root);
  const io = new IntersectionObserver((es) => { visible = es[es.length - 1].isIntersecting; if (visible) dirty = true; }); io.observe(root);
  layout(); text(); build(); requestAnimationFrame(frame);

  return {
    get state() { return { ...st, focused }; },
    setSet(s) { if (!CAST[s] || s === st.set) return; st.set = s; focused = -1; text(); build(); slots.forEach((x) => x.btn.classList.remove('on')); if (onFocus) onFocus(null); },
    setColor(c) { if (c === st.color) return; st.color = c; build(); },
    focus,
    destroy() {
      alive = false; ro.disconnect(); io.disconnect(); pm.dispose();
      slots.forEach((s) => s.piece && s.piece.traverse((o) => o.geometry && o.geometry.dispose()));
      r.dispose(); if (r.forceContextLoss) r.forceContextLoss(); root.innerHTML = '';
    }
  };
}
