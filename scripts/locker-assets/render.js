/**
 * Builds the locker's art: one three.js scene of the inside of the locker (painted metal box, lamp, shelf)
 * with every object modelled and lit, rendered with one camera that matches the CSS locker (880 × 1280 px
 * opening). Each object is rendered on its own, with its shadows, as a transparent layer cropped to its
 * bounds, so the page can stack them as buttons. Stickers are made here too, from the official logo files.
 */
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { RectAreaLightUniformsLib } from 'three/examples/jsm/lights/RectAreaLightUniformsLib.js';

const W = 880, H = 1280, K = 2; // CSS px of the opening, render scale
const DEP = 2.6; // depth of the locker, in world units (1 unit = 100 px at the opening)
const YS = -4.75; // shelf top
const FOV = 40;
const DIST = 6.4 / Math.tan(THREE.MathUtils.degToRad(FOV / 2));

RectAreaLightUniformsLib.init();
const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(1);
renderer.setSize(W * K, H * K);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.0;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
document.body.appendChild(renderer.domElement);

const scene = new THREE.Scene();
const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
scene.environmentIntensity = 0.42;

const camera = new THREE.PerspectiveCamera(FOV, W / H, 0.1, 100);
camera.position.set(0, 0, DIST);
camera.lookAt(0, 0, 0);

// ---------- textures ----------
function canvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
function tex(c, { repeat, srgb = true } = {}) {
  const t = new THREE.CanvasTexture(c);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...repeat); }
  return t;
}
function rand(seed) { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let r = Math.imul(a ^ (a >>> 15), 1 | a); r = (r + Math.imul(r ^ (r >>> 7), 61 | r)) ^ r; return ((r ^ (r >>> 14)) >>> 0) / 4294967296; }; }
function noiseTex(size, seed, amp = 40, base = 128) {
  const c = canvas(size, size), g = c.getContext('2d'), d = g.createImageData(size, size), r = rand(seed);
  for (let i = 0; i < d.data.length; i += 4) { const v = base + (r() - 0.5) * amp; d.data[i] = d.data[i + 1] = d.data[i + 2] = v; d.data[i + 3] = 255; }
  g.putImageData(d, 0, 0);
  g.filter = 'blur(1px)'; g.drawImage(c, 0, 0);
  return tex(c, { repeat: [6, 6], srgb: false });
}
const paintBump = noiseTex(512, 3, 60);
const clothBump = (() => {
  const c = canvas(256, 256), g = c.getContext('2d');
  g.fillStyle = '#808080'; g.fillRect(0, 0, 256, 256);
  const r = rand(9);
  for (let i = 0; i < 256; i += 2) { g.fillStyle = `rgba(255,255,255,${0.08 + r() * 0.1})`; g.fillRect(0, i, 256, 1); g.fillStyle = `rgba(0,0,0,${0.08 + r() * 0.1})`; g.fillRect(i, 0, 1, 256); }
  return tex(c, { repeat: [4, 4], srgb: false });
})();
const pagesTex = (() => {
  const c = canvas(64, 512), g = c.getContext('2d'), r = rand(5);
  g.fillStyle = '#efe7d4'; g.fillRect(0, 0, 64, 512);
  for (let y = 0; y < 512; y += 2) { g.fillStyle = `rgba(120,100,70,${0.05 + r() * 0.12})`; g.fillRect(0, y, 64, 1); }
  return tex(c, { repeat: [1, 1] });
})();

/** A spine label: title in foil between two bands. */
function spineTex(w, t, { bg, ink, text, font = '700', bands = true, sub }) {
  const cw = 1400, ch = Math.max(64, Math.round((cw * t) / w));
  const c = canvas(cw, ch), g = c.getContext('2d');
  g.fillStyle = bg; g.fillRect(0, 0, cw, ch);
  // cloth weave
  const r = rand(text.length * 13);
  for (let i = 0; i < 2600; i++) { g.fillStyle = `rgba(${r() < 0.5 ? '0,0,0' : '255,255,255'},${r() * 0.06})`; g.fillRect(r() * cw, r() * ch, 2 + r() * 6, 1); }
  // shading toward the edges of the rounded spine
  const sh = g.createLinearGradient(0, 0, 0, ch);
  sh.addColorStop(0, 'rgba(0,0,0,.35)'); sh.addColorStop(0.18, 'rgba(255,255,255,.06)'); sh.addColorStop(0.5, 'rgba(255,255,255,.1)'); sh.addColorStop(0.82, 'rgba(0,0,0,.05)'); sh.addColorStop(1, 'rgba(0,0,0,.4)');
  g.fillStyle = sh; g.fillRect(0, 0, cw, ch);
  g.fillStyle = ink;
  if (bands) { g.fillRect(70, ch * 0.18, 14, ch * 0.64); g.fillRect(cw - 84, ch * 0.18, 14, ch * 0.64); g.fillRect(100, ch * 0.18, 4, ch * 0.64); g.fillRect(cw - 104, ch * 0.18, 4, ch * 0.64); }
  g.font = `${font} ${Math.round(ch * 0.4)}px "Helvetica Neue", Arial, sans-serif`;
  g.textAlign = 'center'; g.textBaseline = 'middle';
  if (g.letterSpacing !== undefined) g.letterSpacing = `${Math.round(ch * 0.08)}px`;
  g.fillText(text, cw / 2, ch * (sub ? 0.42 : 0.53));
  if (sub) { g.font = `600 ${Math.round(ch * 0.2)}px "Helvetica Neue", Arial, sans-serif`; g.globalAlpha = 0.85; g.fillText(sub, cw / 2, ch * 0.76); g.globalAlpha = 1; }
  return tex(c);
}

// ---------- materials ----------
const paint = (color, rough = 0.62) => new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: 0.22, bumpMap: paintBump, bumpScale: 0.35 });
const wallMat = paint('#625b80');
const backMat = paint('#5a5478');
const shelfMat = paint('#7a7398', 0.5);
const chrome = new THREE.MeshStandardMaterial({ color: '#e8e8ee', metalness: 1, roughness: 0.16 });
const gold = new THREE.MeshPhysicalMaterial({ color: '#e2b24a', metalness: 1, roughness: 0.26, clearcoat: 0.3 });
const silver = new THREE.MeshPhysicalMaterial({ color: '#d9dde3', metalness: 1, roughness: 0.22, clearcoat: 0.3 });

// ---------- groups ----------
const G = { interior: new THREE.Group(), catch: new THREE.Group(), books: new THREE.Group(), career: new THREE.Group(), medals: new THREE.Group() };
Object.values(G).forEach((g) => scene.add(g));
const cast = (o) => { o.traverse((m) => { if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; } }); return o; };

// ---------- the inside of the locker ----------
{
  const back = new THREE.Mesh(new THREE.PlaneGeometry(8.8, 12.8), backMat); back.position.z = -DEP;
  const l = new THREE.Mesh(new THREE.PlaneGeometry(DEP, 12.8), wallMat); l.rotation.y = Math.PI / 2; l.position.set(-4.4, 0, -DEP / 2);
  const r = new THREE.Mesh(new THREE.PlaneGeometry(DEP, 12.8), wallMat); r.rotation.y = -Math.PI / 2; r.position.set(4.4, 0, -DEP / 2);
  const top = new THREE.Mesh(new THREE.PlaneGeometry(8.8, DEP), wallMat); top.rotation.x = Math.PI / 2; top.position.set(0, 6.4, -DEP / 2);
  const bot = new THREE.Mesh(new THREE.PlaneGeometry(8.8, DEP), wallMat); bot.rotation.x = -Math.PI / 2; bot.position.set(0, -6.4, -DEP / 2);
  // shelf with a folded front lip
  const shelf = new THREE.Mesh(new THREE.BoxGeometry(8.8, 0.06, DEP - 0.08), shelfMat); shelf.position.set(0, YS - 0.03, -DEP / 2 - 0.04);
  const lip = new THREE.Mesh(new RoundedBoxGeometry(8.8, 0.34, 0.07, 3, 0.03), shelfMat); lip.position.set(0, YS - 0.15, -0.06);
  // vent slots on the back wall, under the shelf
  const slotMat = new THREE.MeshStandardMaterial({ color: '#1d1830', roughness: 0.9 });
  for (let i = 0; i < 9; i++) {
    const s = new THREE.Mesh(new RoundedBoxGeometry(0.55, 0.12, 0.04, 2, 0.05), slotMat);
    s.position.set(-2.4 + (i % 3) * 2.4 + (Math.floor(i / 3) % 2) * 0.3 - 0.15, YS - 0.55 - Math.floor(i / 3) * 0.32, -DEP + 0.005);
    G.interior.add(s);
  }
  // the lamp: a bar under the top, glowing downward
  const fix = new THREE.Mesh(new RoundedBoxGeometry(6.2, 0.16, 0.36, 3, 0.05), new THREE.MeshStandardMaterial({ color: '#d8d4e6', roughness: 0.4, metalness: 0.3 }));
  fix.position.set(0, 6.3, -0.62);
  const glow = new THREE.Mesh(new THREE.PlaneGeometry(5.9, 0.22), new THREE.MeshStandardMaterial({ color: '#fff', emissive: '#fff4dc', emissiveIntensity: 2.4 }));
  glow.rotation.x = Math.PI / 2; glow.position.set(0, 6.215, -0.62);
  G.interior.add(back, l, r, top, bot, shelf, lip, fix, glow);
  [back, l, r, top, bot, shelf, lip].forEach((m) => { m.receiveShadow = true; });
  shelf.castShadow = lip.castShadow = true;
}

// ---------- light ----------
{
  const area = new THREE.RectAreaLight('#fff1d8', 7, 5.9, 0.4);
  area.position.set(0, 6.18, -0.62); area.lookAt(0, -10, -1.2);
  scene.add(area);
  const spot = new THREE.SpotLight('#fff0d4', 2.4, 0, 1.15, 0.95, 0);
  spot.position.set(0, 6.05, -0.5); spot.target.position.set(0, -5, -1.7);
  spot.castShadow = true; spot.shadow.mapSize.set(4096, 4096); spot.shadow.bias = -0.0003; spot.shadow.normalBias = 0.02; spot.shadow.radius = 5;
  spot.shadow.camera.near = 0.5; spot.shadow.camera.far = 20;
  scene.add(spot, spot.target);
  const front = new THREE.DirectionalLight('#ece6ff', 0.75); front.position.set(1.5, 2.5, 20); scene.add(front);
  scene.add(new THREE.HemisphereLight('#d7cff5', '#2a2440', 0.32));
}

// ---------- shadow catchers: the shelf and the back wall, for the object layers ----------
{
  const m = new THREE.ShadowMaterial({ opacity: 0.55 });
  const s = new THREE.Mesh(new THREE.PlaneGeometry(8.8, DEP), m); s.rotation.x = -Math.PI / 2; s.position.set(0, YS + 0.001, -DEP / 2);
  // the back wall only above the shelf: below it the shelf itself would block the light
  const bh = 6.4 - YS;
  const b = new THREE.Mesh(new THREE.PlaneGeometry(8.8, bh), m); b.position.set(0, YS + bh / 2, -DEP + 0.001);
  s.receiveShadow = b.receiveShadow = true;
  G.catch.add(s, b);
}

// ---------- books: education, with the certificates as a rolled diploma and a graduation cap ----------
function book({ w, t, d, color, label }) {
  const g = new THREE.Group();
  const cover = new THREE.MeshPhysicalMaterial({ color, roughness: 0.62, clearcoat: 0.12, bumpMap: clothBump, bumpScale: 0.5 });
  const ct = 0.035;
  const top = new THREE.Mesh(new RoundedBoxGeometry(w, ct, d, 2, 0.012), cover); top.position.y = t / 2 - ct / 2;
  const bot = top.clone(); bot.position.y = -t / 2 + ct / 2;
  const spineFace = new THREE.MeshPhysicalMaterial({ map: spineTex(w, t, label), roughness: 0.6, clearcoat: 0.12, bumpMap: clothBump, bumpScale: 0.4 });
  const spine = new THREE.Mesh(new RoundedBoxGeometry(w, t, 0.08, 3, 0.03), [cover, cover, cover, cover, spineFace, cover]);
  spine.position.z = d / 2 - 0.035;
  const pagesMat = new THREE.MeshStandardMaterial({ map: pagesTex, roughness: 0.9 });
  const pages = new THREE.Mesh(new THREE.BoxGeometry(w - 0.06, t - ct * 2, d - 0.08), pagesMat); pages.position.z = -0.03;
  g.add(top, bot, spine, pages);
  return cast(g);
}
{
  const specs = [
    { w: 3.1, t: 0.36, d: 2.15, color: '#1f3a68', label: { bg: '#1f3a68', ink: '#e9c869', text: 'MIAMI UNIVERSITY', sub: '2007 · 2008' }, x: 0.02, ry: -0.05 },
    { w: 3.12, t: 0.44, d: 2.1, color: '#7a1f2b', label: { bg: '#7a1f2b', ink: '#f1e4c4', text: 'PANAMERICANA', sub: 'DESIGN · 2011–2013' }, x: -0.08, ry: 0.06 },
    { w: 3.0, t: 0.42, d: 2.1, color: '#e7e1d1', label: { bg: '#e7e1d1', ink: '#3a2f5c', text: 'UNIMAIS', sub: 'PEDAGOGIA · 2022–2026' }, x: 0.1, ry: -0.03 },
    { w: 3.0, t: 0.38, d: 2.0, color: '#c8952c', label: { bg: '#c8952c', ink: '#2a1c06', text: 'CAMBRIDGE · C2' }, x: -0.04, ry: 0.07 },
  ];
  let y = YS;
  const stack = new THREE.Group();
  for (const s of specs) {
    const b = book(s);
    b.position.set(s.x, y + s.t / 2, 0); b.rotation.y = s.ry;
    y += s.t;
    stack.add(b);
  }
  // graduation cap on top
  const capMat = new THREE.MeshStandardMaterial({ color: '#17151d', roughness: 0.82, bumpMap: clothBump, bumpScale: 0.3 });
  const cap = new THREE.Group();
  const skull = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.56, 0.34, 48), capMat); skull.position.y = 0.17;
  const board = new THREE.Mesh(new RoundedBoxGeometry(1.5, 0.05, 1.5, 2, 0.015), capMat); board.position.y = 0.36;
  const btn = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.07, 0.04, 20), capMat); btn.position.y = 0.4;
  const lime = new THREE.MeshStandardMaterial({ color: '#c6ff1e', roughness: 0.55, emissive: '#3c5a00', emissiveIntensity: 0.25 });
  const cord = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[0, 0.41, 0], [0.32, 0.405, 0.24], [0.6, 0.39, 0.5], [0.73, 0.37, 0.66], [0.78, 0.2, 0.74], [0.8, 0.0, 0.76]].map((p) => new THREE.Vector3(...p))), 40, 0.014, 8), lime);
  const tassel = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.085, 0.3, 20), lime); tassel.position.set(0.8, -0.13, 0.76);
  cap.add(skull, board, btn, cord, tassel);
  cap.position.set(0.55, y, -0.1); cap.rotation.y = 0.42;
  stack.add(cast(cap));
  // rolled diploma with a red ribbon: the certificates
  const paper = new THREE.MeshStandardMaterial({ color: '#f3ecd9', roughness: 0.85 });
  const endC = canvas(256, 256), eg = endC.getContext('2d');
  eg.fillStyle = '#f3ecd9'; eg.fillRect(0, 0, 256, 256); eg.strokeStyle = 'rgba(120,100,70,.55)'; eg.lineWidth = 3;
  eg.beginPath(); for (let a = 0; a < Math.PI * 9; a += 0.05) { const rr = 10 + a * 4.2; eg.lineTo(128 + Math.cos(a) * rr, 128 + Math.sin(a) * rr); } eg.stroke();
  const endMat = new THREE.MeshStandardMaterial({ map: tex(endC), roughness: 0.85 });
  const dip = new THREE.Group();
  const roll = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 1.7, 40), [paper, endMat, endMat]);
  roll.rotation.z = Math.PI / 2;
  const red = new THREE.MeshStandardMaterial({ color: '#b3202e', roughness: 0.45 });
  const band = new THREE.Mesh(new THREE.TorusGeometry(0.135, 0.028, 12, 40), red); band.rotation.y = Math.PI / 2; band.position.x = 0.12;
  const tail1 = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.42, 0.012), red); tail1.position.set(0.18, -0.2, 0.14); tail1.rotation.z = 0.35;
  const tail2 = tail1.clone(); tail2.position.set(0.06, -0.21, 0.14); tail2.rotation.z = -0.3;
  dip.add(roll, band, tail1, tail2);
  dip.position.set(-0.75, y + 0.13, 0.35); dip.rotation.y = -0.35;
  stack.add(cast(dip));
  // pencils and a pen on the shelf, in front
  const pencil = (len, color, rot, x, z) => {
    const p = new THREE.Group();
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.052, len, 6), new THREE.MeshStandardMaterial({ color, roughness: 0.38 }));
    const wood = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.012, 0.18, 6), new THREE.MeshStandardMaterial({ color: '#e7c595', roughness: 0.7 })); wood.position.y = len / 2 + 0.09;
    const lead = new THREE.Mesh(new THREE.ConeGeometry(0.012, 0.04, 12), new THREE.MeshStandardMaterial({ color: '#2a2a2e', roughness: 0.4, metalness: 0.4 })); lead.position.y = len / 2 + 0.2;
    const fer = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.1, 24), chrome); fer.position.y = -len / 2 - 0.05;
    const eraser = new THREE.Mesh(new RoundedBoxGeometry(0.1, 0.1, 0.1, 2, 0.03), new THREE.MeshStandardMaterial({ color: '#f08a9a', roughness: 0.8 })); eraser.position.y = -len / 2 - 0.13; eraser.scale.set(1, 0.9, 1);
    p.add(body, wood, lead, fer, eraser);
    p.rotation.z = Math.PI / 2; p.rotation.y = rot;
    const o = new THREE.Group(); o.add(p); o.position.set(x, YS + 0.053, z);
    return cast(o);
  };
  stack.add(pencil(1.45, '#f2c230', 0.18, -0.25, 1.02));
  stack.add(pencil(1.3, '#2f6fd6', -0.12, 0.45, 1.12));
  const pen = new THREE.Group();
  const pb = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 1.25, 24), new THREE.MeshPhysicalMaterial({ color: '#d83a3a', roughness: 0.25, clearcoat: 1 }));
  const pc = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.4, 24), new THREE.MeshPhysicalMaterial({ color: '#1b1b20', roughness: 0.3, clearcoat: 1 })); pc.position.y = 0.6;
  const clip = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.32, 0.02), chrome); clip.position.set(0, 0.58, 0.06);
  pen.add(pb, pc, clip); pen.rotation.z = Math.PI / 2; pen.rotation.y = 0.32;
  const penO = new THREE.Group(); penO.add(pen); penO.position.set(-0.75, YS + 0.046, 0.86); stack.add(cast(penO));
  // bigger than life so the shelf reads full; depth (z) stays real so nothing pokes through the walls
  const SB = 1.32;
  stack.scale.set(SB, SB, 1);
  stack.position.set(-2.05, YS * (1 - SB), -1.3);
  G.books.add(stack);
}

// ---------- career: a toolbox on the shelf, a tablet standing on it (portrait), earbuds case and cable ----------
function screenTex() {
  const cw = 940, ch = 1320, c = canvas(cw, ch), g = c.getContext('2d');
  const bg = g.createLinearGradient(0, 0, cw, ch); bg.addColorStop(0, '#17281e'); bg.addColorStop(1, '#060a08');
  g.fillStyle = bg; g.fillRect(0, 0, cw, ch);
  g.fillStyle = 'rgba(198,255,30,.09)'; g.beginPath(); g.arc(cw * 0.9, ch * 0.06, 380, 0, Math.PI * 2); g.fill();
  g.font = '700 30px "Helvetica Neue", Arial'; g.fillStyle = 'rgba(255,255,255,.6)';
  g.fillText('9:41', 44, 56); g.textAlign = 'right'; g.fillText('LM-OS', cw - 44, 56); g.textAlign = 'left';
  g.fillStyle = '#c6ff1e'; g.font = '800 34px "Helvetica Neue", Arial'; if (g.letterSpacing !== undefined) g.letterSpacing = '6px';
  g.fillText('2010 → 2026', 54, 140); if (g.letterSpacing !== undefined) g.letterSpacing = '0px';
  const rows = [['2024', 'Escola Lourenço', 'Castanho'], ['2022', 'HIFA Educação'], ['2020', 'Sejunta Tecnologia'], ['2019', 'Escola Móbile'], ['2017', 'NEXT Propaganda'], ['2016', 'Salsanova'], ['2010', 'Marcenaria Lecarmel']];
  let top = 180;
  rows.forEach(([y, org, org2], i) => {
    const hgt = org2 ? 170 : 136;
    g.fillStyle = 'rgba(255,255,255,.1)'; g.fillRect(54, top, cw - 108, 2);
    g.fillStyle = '#c6ff1e'; g.font = '700 34px "Helvetica Neue", Arial'; g.fillText(y, 54, top + 52);
    g.fillStyle = '#eaf6ee'; g.font = '600 50px "Helvetica Neue", Arial'; g.fillText(org, 54, top + 112); if (org2) g.fillText(org2, 54, top + 162);
    g.fillStyle = i < 4 ? '#c6ff1e' : i < 6 ? '#31a8ff' : '#ff9a3c'; g.beginPath(); g.arc(cw - 80, top + 44, 13, 0, Math.PI * 2); g.fill();
    top += hgt;
  });
  return tex(c);
}
function plateTex(text) {
  const c = canvas(512, 180), g = c.getContext('2d');
  g.fillStyle = '#efe9d9'; g.fillRect(0, 0, 512, 180);
  g.strokeStyle = '#8c2414'; g.lineWidth = 8; g.strokeRect(14, 14, 484, 152);
  g.fillStyle = '#8c2414'; g.font = '900 96px "Helvetica Neue", Arial'; g.textAlign = 'center'; g.textBaseline = 'middle';
  if (g.letterSpacing !== undefined) g.letterSpacing = '14px';
  g.fillText(text, 262, 96);
  return tex(c);
}
{
  const grp = new THREE.Group();
  // the toolbox: red painted steel, a lid, two latches, a folded handle and a label plate
  const tbx = 2.3, tbz = -1.93, bw = 1.96, bh = 0.55, lh = 0.2, bd = 1.24;
  const red = new THREE.MeshPhysicalMaterial({ color: '#cf3a22', metalness: 0.35, roughness: 0.38, clearcoat: 0.7, clearcoatRoughness: 0.2, bumpMap: paintBump, bumpScale: 0.15 });
  const redDark = new THREE.MeshPhysicalMaterial({ color: '#9e2a16', metalness: 0.35, roughness: 0.42, clearcoat: 0.5 });
  const box = new THREE.Group();
  const body = new THREE.Mesh(new RoundedBoxGeometry(bw, bh, bd, 4, 0.05), red); body.position.y = bh / 2;
  const seam = new THREE.Mesh(new THREE.BoxGeometry(bw - 0.04, 0.025, bd - 0.04), new THREE.MeshStandardMaterial({ color: '#2a0c06', roughness: 0.8 })); seam.position.y = bh + 0.006;
  const lid = new THREE.Mesh(new RoundedBoxGeometry(bw + 0.04, lh, bd + 0.04, 4, 0.06), red); lid.position.y = bh + 0.02 + lh / 2;
  const ridge = new THREE.Mesh(new RoundedBoxGeometry(bw - 0.3, 0.05, bd - 0.3, 3, 0.02), redDark); ridge.position.y = bh + 0.02 + lh + 0.02;
  box.add(body, seam, lid, ridge);
  for (const sx of [-0.6, 0.6]) {
    const latch = new THREE.Mesh(new RoundedBoxGeometry(0.26, 0.24, 0.05, 2, 0.02), chrome); latch.position.set(sx, bh - 0.02, bd / 2 + 0.02);
    const rivet = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.02, 12), chrome); rivet.rotation.x = Math.PI / 2; rivet.position.set(sx, bh - 0.14, bd / 2 + 0.035);
    box.add(latch, rivet);
  }
  for (const sx of [-1, 1]) { // end caps
    const cap = new THREE.Mesh(new RoundedBoxGeometry(0.06, bh - 0.08, bd - 0.1, 2, 0.02), redDark); cap.position.set(sx * (bw / 2 + 0.01), bh / 2, 0); box.add(cap);
  }
  const plate = new THREE.Mesh(new THREE.PlaneGeometry(0.8, 0.28), new THREE.MeshStandardMaterial({ map: plateTex('MAKE'), roughness: 0.6 })); plate.position.set(0, bh * 0.42, bd / 2 + 0.002);
  // handle folded flat toward the front
  const hc = new THREE.CatmullRomCurve3([[-0.5, 0, -0.05], [-0.5, 0.02, 0.28], [-0.4, 0.025, 0.4], [0.4, 0.025, 0.4], [0.5, 0.02, 0.28], [0.5, 0, -0.05]].map((p) => new THREE.Vector3(p[0], bh + 0.02 + lh + 0.03 + p[1], p[2])), false, 'catmullrom', 0.2);
  const handle = new THREE.Mesh(new THREE.TubeGeometry(hc, 80, 0.035, 12), chrome);
  for (const sx of [-0.5, 0.5]) { const piv = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.08, 16), chrome); piv.position.set(sx, bh + lh + 0.06, -0.05); box.add(piv); }
  box.add(plate, handle);
  box.position.set(tbx, YS, tbz);
  grp.add(cast(box));
  const topY = YS + bh + 0.02 + lh + 0.045;
  // the tablet, portrait, standing on the lid and leaning on the back wall
  const tw = 1.78, th = 2.46, td = 0.075;
  const bx = tbx, bz = -1.72;
  const tilt = Math.asin((bz + DEP - 0.06) / th);
  const tab = new THREE.Group();
  const alu = new THREE.MeshPhysicalMaterial({ color: '#8f939b', metalness: 1, roughness: 0.34, clearcoat: 0.2 });
  const tbody = new THREE.Mesh(new RoundedBoxGeometry(tw, th, td, 4, 0.034), alu);
  const bezel = new THREE.Mesh(new RoundedBoxGeometry(tw - 0.04, th - 0.04, 0.01, 4, 0.004), new THREE.MeshPhysicalMaterial({ color: '#08080a', roughness: 0.4, clearcoat: 0.6, clearcoatRoughness: 0.25, envMapIntensity: 0.3 }));
  bezel.position.z = td / 2;
  const display = new THREE.Mesh(new THREE.PlaneGeometry(tw - 0.22, th - 0.22), new THREE.MeshBasicMaterial({ map: screenTex(), toneMapped: false }));
  display.position.z = td / 2 + 0.0062;
  const glass = new THREE.Mesh(new THREE.PlaneGeometry(tw - 0.06, th - 0.06), new THREE.MeshPhysicalMaterial({ color: '#000', roughness: 0.04, transparent: true, opacity: 0.05, clearcoat: 1 }));
  glass.position.z = td / 2 + 0.008;
  const cam = new THREE.Mesh(new THREE.CircleGeometry(0.018, 20), new THREE.MeshStandardMaterial({ color: '#1a1a24', roughness: 0.2 })); cam.position.set(0, th / 2 - 0.06, td / 2 + 0.0065);
  tab.add(tbody, bezel, display, glass, cam);
  tab.rotation.x = -tilt;
  tab.position.set(bx, topY + (th / 2) * Math.cos(tilt) + (td / 2) * Math.sin(tilt), bz - (th / 2) * Math.sin(tilt) + (td / 2) * Math.cos(tilt));
  grp.add(cast(tab));
  // earbuds case on the shelf, left of the toolbox
  const white = new THREE.MeshPhysicalMaterial({ color: '#f6f6f8', roughness: 0.22, clearcoat: 1, clearcoatRoughness: 0.08 });
  const cs = new THREE.Group();
  const base = new THREE.Mesh(new RoundedBoxGeometry(0.62, 0.38, 0.26, 6, 0.11), white); base.position.y = 0.19;
  const clid = new THREE.Mesh(new RoundedBoxGeometry(0.62, 0.16, 0.26, 6, 0.075), white); clid.position.y = 0.38 + 0.009 + 0.08;
  const led = new THREE.Mesh(new THREE.SphereGeometry(0.014, 12, 12), new THREE.MeshStandardMaterial({ color: '#7bff6a', emissive: '#4cff3a', emissiveIntensity: 2 })); led.position.set(0, 0.29, 0.131);
  cs.add(base, clid, led);
  cs.position.set(3.0, YS, -0.48); cs.rotation.y = -0.4;
  grp.add(cast(cs));
  // a white cable from the tablet, over the lid's front edge, down to the shelf and curling to a plug
  const fz = tbz + bd / 2 + 0.02;
  const pts = [[bx + 0.05, topY + 0.02, bz + 0.05], [bx - 0.05, topY + 0.03, fz - 0.25], [bx - 0.15, topY - 0.02, fz + 0.03], [bx - 0.25, topY - 0.3, fz + 0.06], [bx - 0.35, YS + 0.12, fz + 0.1], [bx - 0.45, YS + 0.03, fz + 0.42], [bx - 0.15, YS + 0.03, fz + 0.72], [bx + 0.3, YS + 0.03, fz + 0.62], [bx + 0.18, YS + 0.03, fz + 0.38], [bx - 0.05, YS + 0.03, fz + 0.5], [bx + 0.35, YS + 0.03, fz + 0.86]];
  const curve = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)));
  const cableMat = new THREE.MeshStandardMaterial({ color: '#f1f1f4', roughness: 0.48 });
  const cable = new THREE.Mesh(new THREE.TubeGeometry(curve, 240, 0.026, 10), cableMat);
  const plug = new THREE.Mesh(new RoundedBoxGeometry(0.22, 0.07, 0.11, 2, 0.03), cableMat);
  const end = curve.getPoint(1), tan = curve.getTangent(1);
  plug.position.copy(end).add(tan.clone().multiplyScalar(0.1)); plug.lookAt(plug.position.clone().add(tan)); plug.rotateY(Math.PI / 2);
  const tip = new THREE.Mesh(new RoundedBoxGeometry(0.09, 0.035, 0.07, 2, 0.015), chrome);
  tip.position.copy(end).add(tan.clone().multiplyScalar(0.25)); tip.lookAt(tip.position.clone().add(tan)); tip.rotateY(Math.PI / 2);
  grp.add(cast(cable), cast(plug), cast(tip));
  const SC = 1.85, px = 2.418;
  grp.scale.set(SC, SC, 1);
  grp.position.set(px * (1 - SC), YS * (1 - SC), 0);
  G.career.add(grp);
}

// ---------- medals on a hook, language pins on the ribbons ----------
function faceTex(lines, metal) {
  const c = canvas(512, 512), g = c.getContext('2d');
  g.fillStyle = '#c8c8c8'; g.fillRect(0, 0, 512, 512);
  g.strokeStyle = '#fff'; g.lineWidth = 10; g.beginPath(); g.arc(256, 256, 226, 0, Math.PI * 2); g.stroke();
  g.strokeStyle = '#8a8a8a'; g.lineWidth = 4; g.beginPath(); g.arc(256, 256, 206, 0, Math.PI * 2); g.stroke();
  // laurel dots around
  g.fillStyle = '#ececec';
  for (let i = 0; i < 26; i++) { const a = Math.PI * 0.62 + (i / 25) * Math.PI * 1.76; if (Math.abs(a - Math.PI * 1.5) < 0.5) continue; g.beginPath(); g.ellipse(256 + Math.cos(a) * 186, 256 + Math.sin(a) * 186, 12, 6, a + Math.PI / 2, 0, Math.PI * 2); g.fill(); }
  g.textAlign = 'center'; g.textBaseline = 'middle';
  const [top, mid, bot] = lines;
  g.fillStyle = '#f4f4f4';
  g.font = '800 46px "Helvetica Neue", Arial'; if (g.letterSpacing !== undefined) g.letterSpacing = '6px'; g.fillText(top, 256, 158);
  g.font = '900 150px "Helvetica Neue", Arial'; if (g.letterSpacing !== undefined) g.letterSpacing = '0px'; g.fillText(mid, 256, 270);
  g.font = '800 44px "Helvetica Neue", Arial'; if (g.letterSpacing !== undefined) g.letterSpacing = '6px'; g.fillText(bot, 256, 372);
  const t = tex(c, { srgb: false });
  return { map: t, bump: t };
}
function medal(lines, mat) {
  const m = new THREE.Group();
  const prof = [[0, -0.035], [0.47, -0.035], [0.5, -0.016], [0.505, 0.012], [0.48, 0.038], [0.445, 0.04], [0.43, 0.026], [0, 0.026]].map(([x, y]) => new THREE.Vector2(x, y));
  const rim = new THREE.Mesh(new THREE.LatheGeometry(prof, 96), mat); rim.rotation.x = Math.PI / 2;
  const f = faceTex(lines);
  const faceMat = mat.clone(); faceMat.map = f.map; faceMat.bumpMap = f.bump; faceMat.bumpScale = 2.2;
  const face = new THREE.Mesh(new THREE.CircleGeometry(0.432, 96), faceMat); face.position.z = 0.0262;
  const loop = new THREE.Mesh(new THREE.TorusGeometry(0.07, 0.02, 12, 32), mat); loop.position.y = 0.55; loop.rotation.y = Math.PI / 2;
  m.add(rim, face, loop);
  return cast(m);
}
function ribbonTex(stripes) {
  const c = canvas(256, 64), g = c.getContext('2d');
  let x = 0; const tot = stripes.reduce((a, s) => a + s[1], 0);
  for (const [col, w] of stripes) { g.fillStyle = col; g.fillRect((x / tot) * 256, 0, (w / tot) * 256 + 1, 64); x += w; }
  const r = rand(stripes.length * 7);
  for (let i = 0; i < 800; i++) { g.fillStyle = `rgba(${r() < 0.5 ? '0,0,0' : '255,255,255'},${r() * 0.08})`; g.fillRect(r() * 256, r() * 64, 1, 3); }
  const t = tex(c); t.wrapT = THREE.RepeatWrapping; return t;
}
function ribbon(a, b, w0, w1, map, sag = 0.06) {
  const N = 40, pos = [], uv = [], idx = [];
  const dir = new THREE.Vector3().subVectors(b, a);
  const len = dir.length();
  const across = new THREE.Vector3(-dir.y, dir.x, 0).normalize();
  for (let i = 0; i <= N; i++) {
    const t = i / N;
    const c = new THREE.Vector3().lerpVectors(a, b, t);
    c.z += Math.sin(t * Math.PI) * sag; // bellies out a little
    const w = (w0 + (w1 - w0) * Math.min(1, t * 1.6)) / 2;
    const twist = Math.sin(t * Math.PI) * 0.12;
    const ac = across.clone().applyAxisAngle(dir.clone().normalize(), twist);
    pos.push(...c.clone().addScaledVector(ac, -w).toArray(), ...c.clone().addScaledVector(ac, w).toArray());
    uv.push(0, t * len, 1, t * len);
    if (i < N) { const k = i * 2; idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(idx); geo.computeVertexNormals();
  const mat = new THREE.MeshStandardMaterial({ map, roughness: 0.55, side: THREE.DoubleSide });
  return cast(new THREE.Mesh(geo, mat));
}
function pin(code, c1, c2) {
  const c = canvas(256, 256), g = c.getContext('2d');
  g.fillStyle = c1; g.fillRect(0, 0, 256, 256); g.fillStyle = c2; g.fillRect(0, 150, 256, 106);
  g.fillStyle = '#fff'; g.font = '900 104px "Helvetica Neue", Arial'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(code, 128, 112);
  const enamel = new THREE.MeshPhysicalMaterial({ map: tex(c), roughness: 0.18, clearcoat: 1 });
  const p = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.045, 48), [gold, enamel, gold]);
  p.rotation.x = Math.PI / 2;
  const rimG = new THREE.Mesh(new THREE.TorusGeometry(0.17, 0.016, 12, 48), gold); rimG.position.z = 0.0;
  const o = new THREE.Group(); o.add(p, rimG); rimG.position.z = 0.022;
  return cast(o);
}
{
  const grp = new THREE.Group();
  const hx = 2.9, hy = 4.95, wz = -DEP;
  const plate = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.03, 32), chrome); plate.rotation.x = Math.PI / 2; plate.position.set(hx, hy, wz + 0.015);
  const hookC = new THREE.CatmullRomCurve3([[0, 0, 0.02], [0, 0, 0.24], [0, -0.06, 0.37], [0, 0.06, 0.44], [0, 0.16, 0.41]].map((p) => new THREE.Vector3(hx + p[0], hy + p[1], wz + p[2])));
  const hook = new THREE.Mesh(new THREE.TubeGeometry(hookC, 40, 0.034, 12), chrome);
  grp.add(cast(plate), cast(hook));
  const top = new THREE.Vector3(hx, hy - 0.04, wz + 0.36);
  const gm = medal(['CASACOR', '3º', '2013'], gold); gm.position.set(2.4, 2.55, wz + 0.05); gm.rotation.set(0.04, 0.12, 0.05);
  const sm = medal(['DISNEY', 'WDI', '2015'], silver); sm.position.set(3.38, 2.2, wz + 0.1); sm.rotation.set(0.05, -0.16, -0.06);
  const rg = ribbon(top.clone().add(new THREE.Vector3(-0.04, 0, 0)), new THREE.Vector3(2.42, 3.12, wz + 0.07), 0.16, 0.4, ribbonTex([['#13306a', 3], ['#e9c869', 1], ['#13306a', 1], ['#e9c869', 1], ['#13306a', 3]]));
  const rs = ribbon(top.clone().add(new THREE.Vector3(0.04, 0, 0.01)), new THREE.Vector3(3.36, 2.77, wz + 0.12), 0.16, 0.4, ribbonTex([['#0e2a6b', 2], ['#f2f4fb', 1.4], ['#c8283b', 0.6], ['#f2f4fb', 1.4], ['#0e2a6b', 2]]));
  const p1 = pin('PT', '#1f8a4c', '#f2c230'); p1.position.set(2.58, 3.72, wz + 0.3); p1.rotation.set(0.05, 0.25, 0.3);
  const p2 = pin('EN', '#22407a', '#c8283b'); p2.position.set(3.2, 3.55, wz + 0.34); p2.rotation.set(0.05, -0.25, -0.25);
  const p3 = pin('ES', '#c8283b', '#f2c230'); p3.position.set(3.1, 4.05, wz + 0.4); p3.rotation.set(0.05, -0.1, 0.12);
  grp.add(rg, rs, gm, sm, p1, p2, p3);
  const SM = 1.1;
  grp.scale.set(SM, SM, 1);
  grp.position.set(hx * (1 - SM), hy * (1 - SM) + 0.55, 0);
  G.medals.add(grp);
}

// ---------- rendering layers ----------
function show(...names) { for (const [k, g] of Object.entries(G)) g.visible = names.includes(k); }
function snapshot() { const src = renderer.domElement; const c = canvas(src.width, src.height); c.getContext('2d').drawImage(src, 0, 0); return c; }
/** Union bounds of the visible pixels of several same-size canvases, padded and snapped to K. */
function bounds(list) {
  const cw = list[0].width, ch = list[0].height;
  let x0 = cw, y0 = ch, x1 = 0, y1 = 0;
  for (const c of list) {
    const d = c.getContext('2d').getImageData(0, 0, cw, ch).data;
    for (let y = 0; y < ch; y++) for (let x = 0; x < cw; x++) if (d[(y * cw + x) * 4 + 3] > 8) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  }
  x0 = Math.max(0, x0 - 4); y0 = Math.max(0, y0 - 4); x1 = Math.min(cw - 1, x1 + 4); y1 = Math.min(ch - 1, y1 + 4);
  x0 -= x0 % K; y0 -= y0 % K;
  const w = Math.ceil((x1 - x0 + 1) / K) * K, h = Math.ceil((y1 - y0 + 1) / K) * K;
  return { x0, y0, w, h };
}
function cropTo(c, b) { const o = canvas(b.w, b.h); o.getContext('2d').drawImage(c, b.x0, b.y0, b.w, b.h, 0, 0, b.w, b.h); return o.toDataURL('image/png'); }
/** An object layer: the object alone (self-shadowed) and, separately, the shadows it casts on the shelf/wall. */
function renderLayer(name) {
  if (name === 'interior') {
    show('interior'); renderer.setClearColor('#000', 1); renderer.render(scene, camera);
    return { url: snapshot().toDataURL('image/jpeg', 0.86), x: 0, y: 0, w: W, h: H };
  }
  renderer.setClearColor('#000', 0);
  show(name); renderer.render(scene, camera);
  const obj = snapshot();
  // shadow pass: the object still casts (shadow maps use their own depth material) but draws nothing
  const saved = [];
  G[name].traverse((m) => { if (m.isMesh) for (const mt of [].concat(m.material)) { saved.push([mt, mt.colorWrite, mt.depthWrite]); mt.colorWrite = false; mt.depthWrite = false; } });
  show('catch', name); renderer.render(scene, camera);
  const sh = snapshot();
  for (const [mt, cw, dw] of saved) { mt.colorWrite = cw; mt.depthWrite = dw; }
  const b = bounds([obj, sh]);
  return { url: cropTo(obj, b), shadow: cropTo(sh, b), x: b.x0 / K, y: b.y0 / K, w: b.w / K, h: b.h / K };
}

// ---------- stickers from the official logos ----------
async function svgImage(url, size = 1200) {
  const txt = await (await fetch(url)).text();
  const doc = new DOMParser().parseFromString(txt, 'image/svg+xml');
  const svg = doc.documentElement;
  let vb = svg.getAttribute('viewBox');
  if (!vb) vb = `0 0 ${parseFloat(svg.getAttribute('width'))} ${parseFloat(svg.getAttribute('height'))}`;
  const [, , vw, vh] = vb.split(/[ ,]+/).map(Number);
  svg.setAttribute('viewBox', vb);
  svg.setAttribute('width', String(size)); svg.setAttribute('height', String((size * vh) / vw));
  const blob = new Blob([new XMLSerializer().serializeToString(svg)], { type: 'image/svg+xml' });
  return img(URL.createObjectURL(blob));
}
function img(src) { return new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = src; }); }
function rr(g, x, y, w, h, r) { g.beginPath(); g.roundRect(x, y, w, h, r); }
function fit(g, im, x, y, w, h, src) {
  const [sx, sy, sw, sh] = src || [0, 0, im.width, im.height];
  const k = Math.min(w / sw, h / sh);
  g.drawImage(im, sx, sy, sw, sh, x + (w - sw * k) / 2, y + (h - sh * k) / 2, sw * k, sh * k);
}
function tint(im, color) {
  const c = canvas(im.width, im.height), g = c.getContext('2d');
  g.drawImage(im, 0, 0); g.globalCompositeOperation = 'source-in'; g.fillStyle = color; g.fillRect(0, 0, c.width, c.height);
  return c;
}
/** Die-cut: white vinyl border around the art's silhouette, a soft gloss, cropped. */
function dieCut(art, border = 22) {
  const P = border + 6;
  const c = canvas(art.width + P * 2, art.height + P * 2), g = c.getContext('2d');
  const sil = canvas(c.width, c.height), sg = sil.getContext('2d');
  for (let a = 0; a < Math.PI * 2; a += Math.PI / 36) for (const k of [1, 0.66, 0.33]) sg.drawImage(art, P + Math.cos(a) * border * k, P + Math.sin(a) * border * k);
  sg.globalCompositeOperation = 'source-in'; sg.fillStyle = '#ffffff'; sg.fillRect(0, 0, c.width, c.height);
  g.drawImage(sil, 0, 0);
  // the vinyl edge catches a little shade
  g.globalCompositeOperation = 'source-atop';
  const e = g.createLinearGradient(0, 0, 0, c.height); e.addColorStop(0, 'rgba(255,255,255,0)'); e.addColorStop(1, 'rgba(70,60,110,.14)');
  g.fillStyle = e; g.fillRect(0, 0, c.width, c.height);
  g.globalCompositeOperation = 'source-over';
  g.drawImage(art, P, P);
  // gloss: one diagonal sheen over everything
  g.globalCompositeOperation = 'source-atop';
  const s = g.createLinearGradient(0, 0, c.width, c.height);
  s.addColorStop(0, 'rgba(255,255,255,.34)'); s.addColorStop(0.36, 'rgba(255,255,255,.08)'); s.addColorStop(0.37, 'rgba(255,255,255,0)'); s.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = s; g.fillRect(0, 0, c.width, c.height);
  return c;
}
function badge(w, h, r, bg, draw) {
  const c = canvas(w, h), g = c.getContext('2d');
  rr(g, 0, 0, w, h, r); g.fillStyle = bg; g.fill();
  g.save(); rr(g, 0, 0, w, h, r); g.clip(); draw(g); g.restore();
  return c;
}
async function stickers() {
  const L = (f) => `./logos/${f}`;
  const out = {};
  const ai = await svgImage(L('ai.svg'), 560), ps = await svgImage(L('ps.svg'), 560);
  out.ai = dieCut(ai); out.ps = dieCut(ps);
  out.python = dieCut(await svgImage(L('python.svg'), 560));
  out.csharp = dieCut(await svgImage(L('csharp.svg'), 560));
  const tk = await svgImage(L('tinkercad.svg'), 1820); // icon is the left square of a 1820 × 480 artwork
  const tkc = canvas(480, 480); tkc.getContext('2d').drawImage(tk, 0, 0, 480, 480, 0, 0, 480, 480);
  out.tinkercad = dieCut(tkc);
  const espm = await img(L('espm.png'));
  const ec = canvas(640, Math.round((640 * espm.height) / espm.width)); ec.getContext('2d').drawImage(espm, 0, 0, ec.width, ec.height);
  out.espm = dieCut(ec);
  const mit = await svgImage(L('mit.svg'), 900);
  out.mit = dieCut(badge(720, 420, 46, '#ffffff', (g) => fit(g, mit, 90, 80, 540, 260)));
  const ard = await svgImage(L('arduino.svg'), 900);
  out.arduino = dieCut(badge(600, 460, 60, '#ffffff', (g) => fit(g, ard, 60, 50, 480, 360)));
  const wdi = await svgImage(L('wdi.svg'), 1200);
  out.disney = dieCut(badge(760, 420, 210, '#0e2a6b', (g) => {
    const grad = g.createRadialGradient(380, 120, 40, 380, 210, 460); grad.addColorStop(0, '#2350a8'); grad.addColorStop(1, '#0b1f52'); g.fillStyle = grad; g.fillRect(0, 0, 760, 420);
    fit(g, tint(wdi, '#ffffff'), 90, 80, 580, 260);
  }));
  const apple = await svgImage(L('apple.svg'), 600);
  out.apple = dieCut(badge(460, 460, 230, '#ffffff', (g) => fit(g, apple, 120, 96, 220, 260)));
  const shield = await svgImage(L('harvard-shield.svg'), 600);
  out.harvardx = dieCut(badge(820, 330, 40, '#ffffff', (g) => {
    fit(g, shield, 46, 40, 210, 250);
    g.fillStyle = '#a51c30'; g.font = '700 118px Georgia, "Times New Roman", serif'; g.textBaseline = 'middle'; g.fillText('HarvardX', 270, 172);
  }));
  const res = {};
  for (const [k, c] of Object.entries(out)) res[k] = { url: c.toDataURL('image/png'), w: c.width, h: c.height };
  return res;
}

window.buildAll = async (opts = {}) => {
  const layers = {};
  for (const n of opts.layers || ['interior', 'books', 'career', 'medals']) layers[n] = renderLayer(n);
  const stk = opts.stickers === false ? {} : await stickers();
  return { layers, stickers: stk };
};
window.preview = (name) => { const r = renderLayer(name); return r; };
window.ready = true;
