/*
 * Renders each 3D piece set into small transparent images, so the 2D board,
 * the promotion picker and the Studio thumbnails can show the same figures.
 */
import { THREE } from './kit.js';
import { RoomEnvironment } from '../../vendor/three.bundle.min.js';
import { SET_BUILDERS } from './viewport.js';
import { spriteRegistry } from '../ui/board2d.js';

const pending = {};

export function ensureSprites(app, set) {
  if (!SET_BUILDERS[set]) return Promise.resolve(null);
  if (spriteRegistry[set] && spriteRegistry[set].wK) return Promise.resolve(spriteRegistry[set]);
  if (!pending[set]) pending[set] = new Promise((resolve, reject) => {
    setTimeout(() => { try { resolve(renderSet(set)); } catch (e) { reject(e); } }, 30);
  });
  return pending[set];
}

function renderSet(set) {
  const S = 180;
  const r = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
  r.setPixelRatio(1); r.setSize(S, S, false);
  r.outputColorSpace = THREE.SRGBColorSpace; r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1.08;
  r.setClearColor(0x000000, 0);
  const scene = new THREE.Scene();
  const pm = new THREE.PMREMGenerator(r);
  scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.7;
  scene.add(new THREE.HemisphereLight('#e2eaff', '#3b3631', 0.7));
  const key = new THREE.DirectionalLight('#fff0da', 2.2); key.position.set(3, 6, 5); scene.add(key);
  const rim = new THREE.DirectionalLight('#a9c4ff', 0.9); rim.position.set(-4, 3, -4); scene.add(rim);
  const cam = new THREE.PerspectiveCamera(30, 1, 0.1, 20);
  cam.position.set(0, 1.0, 3.15); cam.lookAt(0, 0.56, 0);
  const out = {};
  for (const c of ['w', 'b']) for (const tp of ['K', 'Q', 'R', 'B', 'N', 'P']) {
    const m = SET_BUILDERS[set](tp.toLowerCase(), c);
    m.rotation.y = tp === 'N' ? -0.55 : 0.18;
    scene.add(m);
    r.render(scene, cam);
    out[c + tp] = r.domElement.toDataURL('image/png');
    scene.remove(m);
    m.traverse((o) => { if (o.geometry) o.geometry.dispose(); });
  }
  pm.dispose();
  r.dispose();
  if (r.forceContextLoss) r.forceContextLoss();
  spriteRegistry[set] = out;
  return out;
}
