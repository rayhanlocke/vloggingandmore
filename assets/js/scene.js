// Vlogging & More 3D scenes: hero phone + floating objects, one object per service chapter, closing chat bubble.
// Everything is procedural (built from shapes in code); no model files to load.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

const REDUCE = matchMedia('(prefers-reduced-motion: reduce)').matches;
// red = lime accent and navy = charcoal since the black/lime rebrand (names kept)
const COL = { red: 0xbeff3c, navy: 0x2a2e36, cream: 0xf2f2ec, white: 0xffffff, ink: 0x14161a };
const TAU = Math.PI * 2;

/* ---------------- materials ---------------- */
const glossy = (color, extra = {}) => new THREE.MeshPhysicalMaterial({ color, roughness: 0.28, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.12, ...extra });
const chrome = (color = 0xe8e8e8) => new THREE.MeshPhysicalMaterial({ color, metalness: 1, roughness: 0.16 });
const glass = (tint = 0xffffff) => new THREE.MeshPhysicalMaterial({ color: tint, transmission: 1, thickness: 0.8, roughness: 0.06, ior: 1.45, clearcoat: 1, transparent: true });

/* ---------------- shapes ---------------- */
function extrude(shape, depth = 0.35, bevel = 0.07) {
  const g = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel * 0.8, bevelSegments: 8, curveSegments: 32 });
  g.center();
  return g;
}
function heartShape() {
  const s = new THREE.Shape();
  s.moveTo(0, 0.55);
  s.bezierCurveTo(0, 0.9, -0.5, 1.15, -0.82, 0.9);
  s.bezierCurveTo(-1.15, 0.62, -1.05, 0.12, -0.7, -0.25);
  s.lineTo(0, -0.98);
  s.lineTo(0.7, -0.25);
  s.bezierCurveTo(1.05, 0.12, 1.15, 0.62, 0.82, 0.9);
  s.bezierCurveTo(0.5, 1.15, 0, 0.9, 0, 0.55);
  return s;
}
function playShape(size = 1) {
  const s = new THREE.Shape(), r = 0.12 * size;
  // softly rounded triangle
  const a = [-0.42 * size, -0.52 * size], b = [0.58 * size, 0], c = [-0.42 * size, 0.52 * size];
  s.moveTo(a[0], a[1] + r);
  s.quadraticCurveTo(a[0], a[1], a[0] + r, a[1] + r * 0.5);
  s.lineTo(b[0] - r, b[1] - r * 0.5);
  s.quadraticCurveTo(b[0], b[1], b[0] - r, b[1] + r * 0.5);
  s.lineTo(c[0] + r, c[1] - r * 0.5);
  s.quadraticCurveTo(c[0], c[1], c[0], c[1] - r);
  s.closePath();
  return s;
}
function gearShape(n = 10, ro = 1, ri = 0.8, hole = 0.32) {
  const s = new THREE.Shape(), step = TAU / n;
  for (let i = 0; i < n; i++) {
    const a = i * step;
    [[ri, a], [ro, a + step * 0.2], [ro, a + step * 0.48], [ri, a + step * 0.68]].forEach(([r, t], k) => {
      const x = Math.cos(t) * r, y = Math.sin(t) * r;
      i === 0 && k === 0 ? s.moveTo(x, y) : s.lineTo(x, y);
    });
  }
  s.closePath();
  const h = new THREE.Path(); h.absarc(0, 0, hole, 0, TAU, true); s.holes.push(h);
  return s;
}
function bubbleShape(w = 1.7, h = 1.15, r = 0.38) {
  const s = new THREE.Shape(), x = -w / 2, y = -h / 2;
  s.moveTo(x + r, y);
  s.lineTo(x + w * 0.28, y);
  s.lineTo(x + w * 0.12, y - 0.38);
  s.lineTo(x + w * 0.46, y);
  s.lineTo(x + w - r, y);
  s.quadraticCurveTo(x + w, y, x + w, y + r);
  s.lineTo(x + w, y + h - r);
  s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  s.lineTo(x + r, y + h);
  s.quadraticCurveTo(x, y + h, x, y + h - r);
  s.lineTo(x, y + r);
  s.quadraticCurveTo(x, y, x + r, y);
  return s;
}

/* ---------------- objects ---------------- */
// A glossy phone whose screen plays a little "reel" (drawn on a canvas texture).
function makePhone() {
  const g = new THREE.Group();
  const body = new THREE.Mesh(new RoundedBoxGeometry(1.55, 3.1, 0.2, 8, 0.24), glossy(COL.cream));
  g.add(body);
  const cv = document.createElement('canvas'); cv.width = 360; cv.height = 720;
  const ctx = cv.getContext('2d');
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 2.95), new THREE.MeshBasicMaterial({ map: tex, toneMapped: false }));
  screen.position.z = 0.101; g.add(screen);
  const cam = new THREE.Mesh(new RoundedBoxGeometry(0.5, 0.5, 0.08, 4, 0.1), glossy(COL.navy));
  cam.position.set(-0.4, 1.0, -0.12); g.add(cam);
  let t0 = performance.now();
  let lastDraw = 0;
  g.userData.tick = (now) => {
    if (now - lastDraw < 33) return; lastDraw = now; // ~30fps is plenty for the screen
    const t = ((now - t0) / 4000) % 1;
    ctx.fillStyle = '#14161a'; ctx.fillRect(0, 0, 360, 720);
    // video frame: stripes moving like footage
    for (let i = 0; i < 7; i++) {
      ctx.fillStyle = i % 2 ? '#1f2228' : '#191b20';
      const y = ((i * 110 + t * 220) % 770) - 50; ctx.fillRect(0, y, 360, 55);
    }
    // big red play disc, pulsing
    const pr = 62 + Math.sin(now / 300) * 4;
    ctx.fillStyle = '#beff3c'; ctx.beginPath(); ctx.arc(180, 330, pr, 0, TAU); ctx.fill();
    ctx.fillStyle = '#14161a'; ctx.beginPath(); ctx.moveTo(160, 300); ctx.lineTo(208, 330); ctx.lineTo(160, 360); ctx.closePath(); ctx.fill();
    // REC dot + handle
    ctx.fillStyle = Math.sin(now / 400) > 0 ? '#beff3c' : '#3a4a12'; ctx.beginPath(); ctx.arc(34, 44, 9, 0, TAU); ctx.fill();
    ctx.fillStyle = '#f2f2ec'; ctx.font = '700 22px Archivo, sans-serif'; ctx.fillText('REC', 52, 52);
    ctx.font = '800 26px Archivo, sans-serif'; ctx.fillText('@vlogandmore', 28, 600);
    ctx.font = '400 20px Archivo, sans-serif'; ctx.fillStyle = '#a9adb6'; ctx.fillText('New reel · edited by us', 28, 632);
    // side action stack
    ctx.fillStyle = '#f2f2ec';
    [470, 520, 570].forEach(y => { ctx.beginPath(); ctx.arc(318, y - 40, 16, 0, TAU); ctx.fill(); });
    // progress bar
    ctx.fillStyle = 'rgba(255,255,255,.25)'; ctx.fillRect(28, 670, 304, 6);
    ctx.fillStyle = '#beff3c'; ctx.fillRect(28, 670, 304 * t, 6);
    tex.needsUpdate = true;
  };
  return g;
}
function makePlayChip() {
  const g = new THREE.Group();
  g.add(new THREE.Mesh(new RoundedBoxGeometry(1.5, 1.5, 0.4, 6, 0.3), glossy(COL.navy)));
  const tri = new THREE.Mesh(extrude(playShape(0.9), 0.2, 0.05), glossy(COL.red));
  tri.position.z = 0.28; g.add(tri);
  return g;
}
const makeHeart = (color = COL.red) => new THREE.Mesh(extrude(heartShape(), 0.45, 0.12), glossy(color));
const makeGear = (mat = chrome(), n = 10) => new THREE.Mesh(extrude(gearShape(n), 0.32, 0.05), mat);
function makeBubble(color = COL.cream, dots = COL.navy) {
  const g = new THREE.Group();
  g.add(new THREE.Mesh(extrude(bubbleShape(), 0.4, 0.1), glossy(color)));
  const dg = new THREE.SphereGeometry(0.11, 24, 16), dm = glossy(dots);
  [-0.4, 0, 0.4].forEach((x, i) => { const d = new THREE.Mesh(dg, dm); d.position.set(x, 0.05, 0.3); d.userData.i = i; g.add(d); });
  g.userData.tick = (now) => g.children.slice(1).forEach(d => { d.position.y = 0.05 + Math.max(0, Math.sin(now / 220 - d.userData.i * 0.9)) * 0.12; });
  return g;
}
function makeBrowser() {
  const g = new THREE.Group();
  const frame = new THREE.Mesh(new RoundedBoxGeometry(3.2, 2.3, 0.16, 6, 0.12), glossy(COL.cream));
  g.add(frame);
  const bar = new THREE.Mesh(new RoundedBoxGeometry(3.0, 0.3, 0.06, 4, 0.05), glossy(COL.navy)); bar.position.set(0, 0.88, 0.1); g.add(bar);
  [COL.red, COL.cream, COL.cream].forEach((c, i) => { const d = new THREE.Mesh(new THREE.SphereGeometry(0.06, 16, 12), glossy(c)); d.position.set(-1.3 + i * 0.18, 0.88, 0.15); g.add(d); });
  const hero = new THREE.Mesh(new RoundedBoxGeometry(1.45, 1.1, 0.08, 4, 0.06), glossy(COL.red)); hero.position.set(0.62, 0.05, 0.12); hero.userData.layer = 0.5; g.add(hero);
  const lines = [[0.55, 0.35], [0.9, 0.12], [0.75, -0.08], [0.5, -0.5]];
  lines.forEach(([w, y], i) => { const l = new THREE.Mesh(new RoundedBoxGeometry(w, 0.12, 0.05, 2, 0.03), glossy(i === 3 ? COL.red : COL.navy)); l.position.set(-1.35 + w / 2, y, 0.11); l.userData.layer = 0.25 + i * 0.06; g.add(l); });
  const sun = new THREE.Mesh(new THREE.SphereGeometry(0.14, 24, 16), glossy(COL.cream)); sun.position.set(0.95, 0.32, 0.2); sun.userData.layer = 0.8; g.add(sun);
  // layers float apart and back, like an exploded view
  g.userData.tick = (now) => { const k = (Math.sin(now / 900) + 1) / 2; g.children.forEach(m => { if (m.userData.layer) m.position.z = 0.12 + m.userData.layer * k * 0.9; }); };
  return g;
}
function makeBrandKit() {
  const g = new THREE.Group();
  const sphere = new THREE.Mesh(new THREE.SphereGeometry(0.75, 48, 32), glossy(COL.red)); sphere.position.set(-0.9, 0.35, 0);
  const cone = new THREE.Mesh(new THREE.ConeGeometry(0.7, 1.4, 48), glossy(COL.navy)); cone.position.set(0.9, 0.45, -0.2);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.22, 32, 64), chrome()); ring.position.set(0.1, -0.85, 0.3);
  const cube = new THREE.Mesh(new RoundedBoxGeometry(0.7, 0.7, 0.7, 4, 0.12), glossy(COL.cream)); cube.position.set(-0.2, 1.25, -0.4);
  [sphere, cone, ring, cube].forEach((m, i) => { m.userData.base = m.position.clone(); m.userData.i = i; g.add(m); });
  g.userData.tick = (now) => g.children.forEach(m => { const i = m.userData.i; m.position.y = m.userData.base.y + Math.sin(now / 700 + i * 1.4) * 0.12; m.rotation.x = now / (1800 + i * 300); m.rotation.y = now / (1500 + i * 400); });
  return g;
}
function makeGears() {
  const g = new THREE.Group();
  const a = makeGear(chrome(), 12), b = makeGear(glossy(COL.red), 8);
  a.scale.setScalar(1.15); b.scale.setScalar(0.78);
  a.position.set(-0.6, 0.25, 0); b.position.set(0.98, -0.55, 0.05);
  const c = makeGear(glossy(COL.cream), 8); c.scale.setScalar(0.5); c.position.set(0.6, 1.25, -0.1);
  g.add(a, b, c);
  g.children.forEach(m => m.position.x += 0.45);
  g.userData.tick = (now) => { const t = now / 1000; a.rotation.z = t * 0.6; b.rotation.z = -t * 0.6 * (12 / 8) + 0.2; c.rotation.z = -t * 0.6 * (12 / 8) * 1.2; };
  return g;
}
function makeVideoScreen() {
  const g = new THREE.Group();
  g.add(new THREE.Mesh(new RoundedBoxGeometry(3.0, 2.0, 0.22, 6, 0.18), glossy(COL.navy)));
  const tri = new THREE.Mesh(extrude(playShape(1.1), 0.25, 0.06), glossy(COL.red)); tri.position.z = 0.3; g.add(tri);
  const bar = new THREE.Mesh(new RoundedBoxGeometry(2.4, 0.07, 0.05, 2, 0.02), glossy(COL.cream)); bar.position.set(0, -0.75, 0.14); g.add(bar);
  const knob = new THREE.Mesh(new THREE.SphereGeometry(0.1, 24, 16), glossy(COL.red)); knob.position.set(-1.2, -0.75, 0.18); g.add(knob);
  const mic = new THREE.Group();
  const head = new THREE.Mesh(new THREE.CapsuleGeometry(0.28, 0.35, 8, 24), chrome()); mic.add(head);
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.7, 16), glossy(COL.ink)); stem.position.y = -0.6; mic.add(stem);
  mic.position.set(1.55, 0.95, 0.5); mic.rotation.z = -0.4; g.add(mic);
  g.userData.tick = (now) => { const t = ((now / 5000) % 1); knob.position.x = -1.2 + 2.4 * t; tri.scale.setScalar(1 + Math.sin(now / 350) * 0.04); };
  return g;
}

/* rising bar chart with an arrow: ads & growth */
function makeGrowth() {
  const g = new THREE.Group();
  const H = [0.8, 1.3, 1.85, 2.6], bars = [];
  H.forEach((h, i) => {
    const b = new THREE.Mesh(new RoundedBoxGeometry(0.55, 1, 0.55, 4, 0.1), glossy(i === 3 ? COL.red : COL.cream));
    b.geometry.translate(0, 0.5, 0); b.position.set(-1.15 + i * 0.77, -1.3, 0); b.userData.h = h; b.userData.i = i;
    g.add(b); bars.push(b);
  });
  const a = new THREE.Shape();
  a.moveTo(-0.14, -0.9); a.lineTo(0.14, -0.9); a.lineTo(0.14, 0.2); a.lineTo(0.42, 0.2); a.lineTo(0, 0.75); a.lineTo(-0.42, 0.2); a.lineTo(-0.14, 0.2); a.closePath();
  const arrow = new THREE.Mesh(extrude(a, 0.22, 0.05), chrome()); arrow.rotation.z = -0.75; arrow.position.set(0.35, 1.0, 0.5); g.add(arrow);
  const coin = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.12, 48), chrome(0xf3d27a)); coin.rotation.x = Math.PI / 2; coin.position.set(-1.25, 0.6, 0.3); g.add(coin);
  g.userData.tick = (now) => {
    bars.forEach(b => { b.scale.y = b.userData.h * (0.9 + 0.1 * Math.sin(now / 700 + b.userData.i * 0.9)); });
    coin.rotation.z = now / 600; coin.position.y = 0.6 + Math.sin(now / 800) * 0.12;
  };
  return g;
}

/* ---------------- scene runner ---------------- */
function mount(canvas, { camZ = 10, fov = 32 } = {}) {
  let renderer;
  try { renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' }); }
  catch (e) { canvas.style.display = 'none'; return null; }
  renderer.setPixelRatio(Math.min(devicePixelRatio, innerWidth < 700 ? 1.5 : 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
  const scene = new THREE.Scene();
  scene.environment = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.04).texture;
  const key = new THREE.DirectionalLight(0xffffff, 1.6); key.position.set(3, 5, 6); scene.add(key);
  const camera = new THREE.PerspectiveCamera(fov, 1, 0.1, 100); camera.position.z = camZ;
  const pointer = { x: 0, y: 0, tx: 0, ty: 0 };
  let visible = false, raf = null, onFrame = () => {};
  function resize() {
    const w = canvas.clientWidth, h = canvas.clientHeight; if (!w || !h) return;
    renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix();
  }
  new ResizeObserver(resize).observe(canvas); resize();
  addEventListener('pointermove', e => { pointer.tx = (e.clientX / innerWidth) * 2 - 1; pointer.ty = (e.clientY / innerHeight) * 2 - 1; }, { passive: true });
  function loop(now) {
    pointer.x += (pointer.tx - pointer.x) * 0.06; pointer.y += (pointer.ty - pointer.y) * 0.06;
    onFrame(now, pointer);
    scene.traverse(o => o.userData.tick && o.userData.tick(now));
    renderer.render(scene, camera);
    raf = visible && !REDUCE ? requestAnimationFrame(loop) : null;
  }
  new IntersectionObserver(([en]) => { visible = en.isIntersecting; if (visible && !raf) raf = requestAnimationFrame(loop); }, { rootMargin: '100px' }).observe(canvas);
  return { scene, camera, renderer, set frame(fn) { onFrame = fn; }, kick: () => { if (!raf) raf = requestAnimationFrame(loop); } };
}
const easeOutBack = t => { const c = 1.6; return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); };
const easeOut = t => 1 - Math.pow(1 - t, 4);

/* ---------------- hero ---------------- */
function hero() {
  const canvas = document.getElementById('hero-3d'); if (!canvas) return;
  const m = mount(canvas, { camZ: 12, fov: 30 }); if (!m) return;
  const phone = makePhone();
  const items = [
    { o: phone, d: 0 },
    { o: makeHeart(), d: 0.15 },
    { o: makePlayChip(), d: 0.3 },
    { o: makeGear(chrome(), 10), d: 0.45 },
    { o: makeBubble(), d: 0.6 },
    { o: new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.16, 32, 64), glossy(COL.cream)), d: 0.75 },
  ];
  items.forEach((it, i) => { it.o.userData.seed = i * 1.7; m.scene.add(it.o); });
  const hero = canvas.closest('.hero');
  const label = hero.querySelector('.hero-top .label'), word = hero.querySelector('.wordmark'), h1 = hero.querySelector('h1');
  const SIZE = [3.1, 2.2, 1.5, 2.0, 1.7, 1.16]; // rough height of each object at scale 1
  function layout() {
    const W = canvas.clientWidth, H = canvas.clientHeight; if (!W || !H) return;
    if (W >= 700) {
      // [x, y, z, scale] in world units
      const P = [[3.0, 1.0, 0, 0.8], [-4.8, 2.3, -1, 0.55], [5.4, 0.9, -2, 0.6], [5.1, -1.9, -1, 0.62], [0.9, 2.55, -2.5, 0.45], [-5.6, -2.4, -1.5, 0.4]];
      items.forEach((it, i) => { const [x, y, z, s] = P[i]; it.base = new THREE.Vector3(x, y, z); it.scale = s; it.o.visible = true; });
      return;
    }
    // Phones: place objects in the free space between the label and the headline, measured in pixels
    const k = 2 * 12 * Math.tan(THREE.MathUtils.degToRad(15)) / H; // world units per pixel at z = 0
    const top = canvas.getBoundingClientRect().top, rel = el => el.getBoundingClientRect();
    const zt = rel(label).bottom - top + 8, wt = rel(word).top - top, zb = rel(h1).top - top - 8;
    const band = Math.max(wt - zt, 36), zone = zb - zt;
    const phone = Math.min(band * 0.86, zone * 0.9, W * 0.9);
    // Phones stay minimal: just the phone and one heart; the other objects are hidden.
    // [x as share of width, y in px, height in px]
    const P = [
      [0.7, zt + phone / 2, phone],
      [0.2, zt + band * 0.5, Math.min(band * 0.42, 72)],
      [0.38, zt + band * 0.3, Math.min(band * 0.5, 74)],
      [0.47, zt + band * 0.78, Math.min(band * 0.5, 70)],
      [0.24, zt + band * 0.82, Math.min(band * 0.5, 76)],
      [0.96, zt + 10, Math.min(band * 0.32, 44)],
    ];
    items.forEach((it, i) => {
      const [fx, py, h] = P[i];
      it.base = new THREE.Vector3((fx * W - W / 2) * k, -(py - H / 2) * k, i === 0 ? 0 : -0.3);
      it.scale = (h * k) / SIZE[i];
      it.o.visible = i < 2;
    });
  }
  layout(); new ResizeObserver(layout).observe(canvas); addEventListener('load', layout);
  const start = performance.now();
  m.frame = (now, p) => {
    if (!items[0].base) { layout(); if (!items[0].base) return; } // not sized yet (e.g. hidden tab)
    const r = hero.getBoundingClientRect();
    const scroll = Math.min(Math.max(-r.top / r.height, 0), 1); // 0 at top, 1 when hero has scrolled away
    items.forEach((it, i) => {
      const t = REDUCE ? 1 : Math.min(Math.max((now - start) / 1000 - it.d, 0) / 1.1, 1);
      const s = it.scale * easeOutBack(t);
      it.o.scale.setScalar(Math.max(s, 0.0001));
      const sd = it.o.userData.seed;
      it.o.position.set(
        it.base.x + p.x * (0.25 + i * 0.06),
        it.base.y + Math.sin(now / 1100 + sd) * 0.14 - p.y * (0.2 + i * 0.05) + scroll * (2 + i * 0.6),
        it.base.z
      );
      if (i === 0) { // the phone tilts toward the cursor
        it.o.rotation.set(0.12 + p.y * 0.25 + scroll * 0.6, -0.45 + p.x * 0.45 + (1 - easeOut(t)) * -2.4, 0.1 - scroll * 0.4);
      } else {
        it.o.rotation.set(Math.sin(now / 1600 + sd) * 0.4 + p.y * 0.3, now / (2400 + i * 300) + sd + p.x * 0.4 + scroll * 3, Math.cos(now / 2000 + sd) * 0.2);
      }
    });
  };
  m.kick();
}

/* ---------------- chapters: one object per service ---------------- */
function chapters() {
  const canvas = document.getElementById('chapter-3d'); if (!canvas) return;
  const m = mount(canvas, { camZ: 10, fov: 32 }); if (!m) return;
  const objs = [makeBrandKit(), makeVideoScreen(), (() => { const g = new THREE.Group(); const h = makeHeart(COL.cream); h.scale.setScalar(1.25); g.add(h); const b = makeBubble(COL.navy, COL.cream); b.scale.setScalar(0.7); b.position.set(1.5, 1.2, 0.4); g.add(b); const h2 = makeHeart(COL.navy); h2.scale.setScalar(0.35); h2.position.set(-1.6, -1.1, 0.6); g.add(h2); return g; })(), makeGrowth(), makeBrowser(), makeGears()];
  objs.forEach(o => { o.visible = false; m.scene.add(o); });
  let current = 0, prev = -1, changedAt = performance.now();
  objs[0].visible = true;
  const phoneQ = matchMedia('(max-width: 860px)');
  addEventListener('chapter', e => { if (e.detail === current) return; prev = phoneQ.matches ? -1 : current; current = e.detail; changedAt = performance.now(); objs[current].visible = true; m.kick(); });
  m.frame = (now, p) => {
    const t = REDUCE ? 1 : Math.min((now - changedAt) / 900, 1);
    objs.forEach((o, i) => {
      if (i === current) {
        const e = easeOutBack(t) * (phoneQ.matches ? 1.3 : 1);
        o.scale.setScalar(Math.max(e, 0.0001));
        o.rotation.set(0.15 + p.y * 0.3 + Math.sin(now / 1500) * 0.08, (1 - easeOut(t)) * -Math.PI * 1.5 - 0.35 + p.x * 0.5 + Math.sin(now / 2200) * 0.15, 0);
        o.position.set(0, Math.sin(now / 1200) * 0.15, 0);
      } else if (i === prev && t < 1) {
        const e = 1 - easeOut(t);
        o.scale.setScalar(Math.max(e, 0.0001)); o.rotation.y += 0.12; o.position.y = (1 - e) * 2;
      } else o.visible = false;
    });
  };
  m.kick();
}

/* ---------------- closing: big chat bubble ---------------- */
function closing() {
  const canvas = document.getElementById('closing-3d'); if (!canvas) return;
  const m = mount(canvas, { camZ: 9, fov: 30 }); if (!m) return;
  const b = makeBubble(COL.cream, COL.red); b.scale.setScalar(1.45); b.position.x = 0.9; m.scene.add(b);
  const h = makeHeart(COL.red); h.scale.setScalar(0.5); h.position.set(1.7, 1.3, -0.5); m.scene.add(h);
  const phoneQ = matchMedia('(max-width: 860px)');
  m.frame = (now, p) => {
    const ph = phoneQ.matches;
    b.position.x = ph ? 0.2 : 0.9; b.scale.setScalar(ph ? 1.25 : 1.45);
    h.position.x = ph ? 1.2 : 1.7;
    b.rotation.set(0.1 + p.y * 0.3, -0.3 + p.x * 0.6 + Math.sin(now / 1800) * 0.2, Math.sin(now / 2200) * 0.06);
    b.position.y = -0.3 + Math.sin(now / 1100) * 0.12;
    h.rotation.set(now / 2000, now / 1400, 0); h.position.y = 1.3 + Math.sin(now / 900) * 0.15;
  };
  m.kick();
}

hero(); chapters(); closing();
