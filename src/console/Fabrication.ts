import * as THREE from 'three';
import { LineSegments2 } from 'three/addons/lines/LineSegments2.js';
import { LineSegmentsGeometry } from 'three/addons/lines/LineSegmentsGeometry.js';
import { LineMaterial } from 'three/addons/lines/LineMaterial.js';
import { faceHoles, outlinePts, shapeOf } from './ConsoleModel';
import { MODE_CONFIG } from './RenderModes';

/**
 * Chapter 03 props: an FDM print head that prints the back shell and a laser cutter that
 * cuts the front shell out of plywood, at the same time. Everything here is scrubbed by
 * scroll (progress in, pose out); only sparks and smoke are simulated over time.
 */

type V2 = THREE.Vector2;

export function glowTexture(stops: [number, string][], size = 64) {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const g = c.getContext('2d')!;
  const grad = g.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  for (const [k, col] of stops) grad.addColorStop(k, col);
  g.fillStyle = grad;
  g.fillRect(0, 0, size, size);
  return new THREE.CanvasTexture(c);
}
const additive = (map: THREE.Texture) => new THREE.SpriteMaterial({ map, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, transparent: true });
const metal = (color: string, rough = 0.32) => new THREE.MeshStandardMaterial({ color, metalness: 1, roughness: rough });
const plastic = (color: string, rough = 0.5) => new THREE.MeshStandardMaterial({ color, metalness: 0.05, roughness: rough });

// ---------- wood ----------
let woodTex: THREE.CanvasTexture | null = null;
function woodTexture() {
  if (woodTex) return woodTex;
  const S = 512;
  const c = document.createElement('canvas');
  c.width = c.height = S;
  const g = c.getContext('2d')!;
  let seed = 7;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  g.fillStyle = '#dcbd8f';
  g.fillRect(0, 0, S, S);
  // broad soft bands, then fine wavy grain, running along the long axis (y)
  for (let i = 0; i < 30; i++) {
    g.fillStyle = `rgba(${(150 + rnd() * 40) | 0},${(104 + rnd() * 30) | 0},${(58 + rnd() * 20) | 0},${(0.04 + rnd() * 0.08).toFixed(3)})`;
    g.fillRect(rnd() * S, 0, 4 + rnd() * 26, S);
  }
  for (let i = 0; i < 170; i++) {
    const x0 = rnd() * S, amp = 1.5 + rnd() * 5, k = (1 + Math.floor(rnd() * 3)) * (Math.PI * 2) / S, ph = rnd() * 6.28;
    g.strokeStyle = `rgba(118,78,40,${(0.05 + rnd() * 0.15).toFixed(3)})`;
    g.lineWidth = 0.6 + rnd() * 1.1;
    g.beginPath();
    for (let y = 0; y <= S; y += 8) {
      const x = x0 + Math.sin(y * k + ph) * amp;
      if (y) g.lineTo(x, y); else g.moveTo(x, y);
    }
    g.stroke();
  }
  woodTex = new THREE.CanvasTexture(c);
  woodTex.colorSpace = THREE.SRGBColorSpace;
  woodTex.wrapS = woodTex.wrapT = THREE.RepeatWrapping;
  woodTex.repeat.set(1 / 20, 1 / 20); // UVs are console units: one tile covers 200 mm, no seam on the part
  woodTex.offset.set(0.5, 0.5);
  woodTex.anisotropy = 8;
  return woodTex;
}

/** Birch plywood; faces whose object-space normal is not ±Z are laser-charred. */
export function woodMaterial(clip: THREE.Plane[] | null = null) {
  const m = new THREE.MeshStandardMaterial({ map: woodTexture(), roughness: 0.78, metalness: 0, clippingPlanes: clip });
  m.onBeforeCompile = (sh) => {
    sh.vertexShader = 'varying vec3 vObjN;\n' + sh.vertexShader.replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\n  vObjN = objectNormal;');
    sh.fragmentShader = 'varying vec3 vObjN;\n' + sh.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
      float lmSide = 1.0 - smoothstep(0.5, 0.8, abs(normalize(vObjN).z));
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.13, 0.075, 0.04), lmSide * 0.92);`);
  };
  m.customProgramCacheKey = () => 'lm-wood';
  return m;
}

// ---------- particles (sparks, smoke): per-particle size, alpha, colour ----------
const partVert = /* glsl */ `
attribute float aSize; attribute float aAlpha; attribute vec3 aColor;
uniform float uScale;
varying float vA; varying vec3 vC;
void main() {
  vec4 mv = modelViewMatrix * vec4(position, 1.0);
  gl_Position = projectionMatrix * mv;
  gl_PointSize = aSize * uScale / max(0.001, -mv.z);
  vA = aAlpha; vC = aColor;
}`;
const partFrag = /* glsl */ `
uniform float uSoft;
varying float vA; varying vec3 vC;
void main() {
  float r = length(gl_PointCoord - 0.5) * 2.0;
  float a = pow(clamp(1.0 - r, 0.0, 1.0), uSoft) * vA;
  if (a < 0.003) discard;
  gl_FragColor = vec4(vC, a);
}`;
class Particles {
  points: THREE.Points;
  pos: Float32Array; vel: Float32Array; size: Float32Array; alpha: Float32Array; color: Float32Array;
  age: Float32Array; life: Float32Array; base: Float32Array;
  next = 0;
  mat: THREE.ShaderMaterial;
  constructor(public n: number, blending: THREE.Blending, soft: number) {
    const geo = new THREE.BufferGeometry();
    this.pos = new Float32Array(n * 3); this.vel = new Float32Array(n * 3); this.color = new Float32Array(n * 3);
    this.size = new Float32Array(n); this.alpha = new Float32Array(n); this.age = new Float32Array(n).fill(1e9); this.life = new Float32Array(n).fill(1); this.base = new Float32Array(n);
    geo.setAttribute('position', new THREE.BufferAttribute(this.pos, 3));
    geo.setAttribute('aSize', new THREE.BufferAttribute(this.size, 1));
    geo.setAttribute('aAlpha', new THREE.BufferAttribute(this.alpha, 1));
    geo.setAttribute('aColor', new THREE.BufferAttribute(this.color, 3));
    this.mat = new THREE.ShaderMaterial({ vertexShader: partVert, fragmentShader: partFrag, uniforms: { uScale: { value: 800 }, uSoft: { value: soft } }, transparent: true, depthWrite: false, blending });
    this.points = new THREE.Points(geo, this.mat);
    this.points.frustumCulled = false;
  }
  spawn(x: number, y: number, z: number, vx: number, vy: number, vz: number, life: number, size: number) {
    const i = this.next;
    this.next = (this.next + 1) % this.n;
    this.pos.set([x, y, z], i * 3); this.vel.set([vx, vy, vz], i * 3);
    this.age[i] = 0; this.life[i] = life; this.base[i] = size;
  }
  flush() {
    const a = this.points.geometry.attributes;
    a.position.needsUpdate = a.aSize.needsUpdate = a.aAlpha.needsUpdate = a.aColor.needsUpdate = true;
  }
  clear() { this.age.fill(1e9); this.alpha.fill(0); this.flush(); }
}

// ---------- FDM print head ----------
/**
 * Brass nozzle, heater block, heatsink, part-cooling fan shroud and an X rail, with a hot tip,
 * a fresh extrusion trail and an orange light. Lives in the printer-station frame
 * (= back-shell local space while printing; layers grow +y).
 */
export class PrintHead {
  root = new THREE.Group();
  head = new THREE.Group();
  rail: THREE.Mesh;
  tip: THREE.Mesh;
  glow: THREE.Sprite;
  trail: THREE.Mesh;
  /** Lives in the scene, not in root: toggling a light's visibility would recompile every lit material. */
  light = new THREE.PointLight('#ff8a3c', 0, 9, 1.6);
  constructor() {
    const dark = plastic('#16191b', 0.55);
    const brass = metal('#d8a743', 0.22), alu = metal('#c3c8cc', 0.3), sink = metal('#8d9399', 0.4);
    const accent = new THREE.MeshBasicMaterial({ color: MODE_CONFIG.technology.rim, toneMapped: false });
    const nozzle = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.07, 0.62, 6), brass);
    nozzle.position.y = 0.36;
    const hex = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.22, 6), brass);
    hex.position.y = 0.76;
    const block = new THREE.Mesh(new THREE.BoxGeometry(1.25, 0.72, 1.0), alu);
    block.position.set(0.12, 1.22, 0);
    const heatbreak = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.5, 12), metal('#e2e4e6', 0.2));
    heatbreak.position.y = 1.8;
    this.head.add(nozzle, hex, block, heatbreak);
    for (let i = 0; i < 7; i++) {
      const fin = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.62, 0.07, 28), sink);
      fin.position.y = 2.1 + i * 0.16;
      this.head.add(fin);
    }
    const shroud = new THREE.Mesh(new THREE.BoxGeometry(2.3, 2.0, 1.7), dark);
    shroud.position.set(0, 2.85, -0.05);
    const fan = new THREE.Mesh(new THREE.RingGeometry(0.55, 0.78, 40), accent);
    fan.position.set(0, 2.85, 0.81);
    const strip = new THREE.Mesh(new THREE.BoxGeometry(2.32, 0.06, 1.72), accent);
    strip.position.set(0, 1.86, -0.05);
    const duct = new THREE.Mesh(new THREE.BoxGeometry(0.5, 1.0, 0.5), dark);
    duct.position.set(-0.95, 1.4, 0.2);
    const filament = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 6, 10), new THREE.MeshStandardMaterial({ color: '#2fd39a', roughness: 0.35 }));
    filament.position.y = 6.8;
    this.head.add(shroud, fan, strip, duct, filament);
    this.tip = new THREE.Mesh(new THREE.SphereGeometry(0.09, 12, 8), new THREE.MeshBasicMaterial({ color: '#ffb46b', toneMapped: false }));
    this.tip.position.y = 0.05;
    this.glow = new THREE.Sprite(additive(glowTexture([[0, 'rgba(255,190,120,1)'], [0.25, 'rgba(255,120,40,.55)'], [1, 'rgba(255,90,20,0)']])));
    this.glow.scale.setScalar(2.2);
    this.glow.position.y = 0.05;
    this.head.add(this.tip, this.glow);
    const tg = new THREE.CylinderGeometry(0.1, 0.1, 1, 8, 1, true);
    tg.rotateZ(Math.PI / 2);
    tg.translate(0.5, 0, 0);
    const cols: number[] = [];
    const pos = tg.attributes.position;
    for (let i = 0; i < pos.count; i++) { const c = new THREE.Color('#ffa24a').lerp(new THREE.Color('#2fd39a'), pos.getX(i)); cols.push(c.r, c.g, c.b); }
    tg.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3));
    this.trail = new THREE.Mesh(tg, new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false }));
    this.rail = new THREE.Mesh(new THREE.BoxGeometry(1, 0.32, 0.5), metal('#9aa0a5', 0.35));
    this.root.add(this.trail, this.head, this.rail);
  }
  update(o: { x: number; y: number; z: number; extruding: boolean; dir: number; railX: [number, number]; time: number }) {
    this.head.position.set(o.x, o.y, o.z);
    const [r0, r1] = o.railX;
    this.rail.scale.x = r1 - r0;
    this.rail.position.set((r0 + r1) / 2, o.y + 2.85, o.z - 1.1);
    const flick = 0.85 + 0.15 * Math.sin(o.time * 37) * Math.sin(o.time * 13);
    this.tip.visible = this.glow.visible = this.trail.visible = o.extruding;
    this.glow.scale.setScalar(2.1 * flick);
    this.trail.position.set(o.x, o.y + 0.04, o.z);
    this.trail.scale.x = -o.dir * 2.4; // the fresh bead stays behind the direction of travel
    this.light.intensity = o.extruding ? 2.4 * flick : 0;
    this.light.position.copy(this.root.localToWorld(new THREE.Vector3(o.x, o.y + 0.4, o.z + 0.6)));
  }
  off() { this.light.intensity = 0; }
}

// ---------- laser cutter ----------
const Z0 = 1.265, DEPTH = 0.27, Z_TOP = Z0 + DEPTH; // the sheet matches the face plate (incl. its bevel)
const TIP_Z = 2.3;
interface Seg { ax: number; ay: number; bx: number; by: number; t0: number; t1: number }

/**
 * A plywood sheet on a laser bed, in the front-shell local frame (so the part sitting in the
 * sheet is the front shell itself). Inner contours are cut first, then the outline, like a
 * real job; the kerf glows, then cools to char; the cut-out slugs drop onto the bed.
 */
export class LaserRig {
  root = new THREE.Group();
  wood = woodMaterial();
  segs: Seg[] = [];
  path: { x: number; y: number; t: number; cut: boolean }[] = [];
  total = 0;
  slugs: { mesh: THREE.Mesh; tEnd: number; spin: number }[] = [];
  kerf: LineSegments2;
  kerfColors: THREE.InterleavedBuffer;
  carriage = new THREE.Group();
  gantry: THREE.Mesh;
  beam: THREE.Mesh;
  beamGlow: THREE.Mesh;
  spot: THREE.Sprite;
  halo: THREE.Sprite;
  light = new THREE.PointLight('#ff7a32', 0, 7, 1.6);
  sparks = new Particles(220, THREE.AdditiveBlending, 1.4);
  smoke = new Particles(70, THREE.NormalBlending, 1.6);
  private lastTime = 0;
  private hot = new THREE.Color('#fff3c4');
  private orange = new THREE.Color('#ff6a1a');
  private char = new THREE.Color('#3a2210');

  constructor(lineMats: LineMaterial[]) {
    // job path: holes from the top down, then the outline; travel moves count 4× faster
    const cy = (c: V2[]) => c.reduce((s, p) => s + p.y, 0) / c.length;
    const holes = faceHoles().sort((a, b) => cy(b) - cy(a));
    const contours = [...holes, outlinePts(0, 10)];
    let t = 0;
    let prev: V2 | null = null;
    const ends: number[] = [];
    for (const c of contours) {
      if (prev) t += prev.distanceTo(c[0]) * 0.25;
      this.path.push({ x: c[0].x, y: c[0].y, t, cut: false });
      const pts = [...c, c[0]];
      for (let i = 1; i < pts.length; i++) {
        const a = pts[i - 1], b = pts[i];
        const n = Math.max(1, Math.ceil(a.distanceTo(b) / 0.15)); // short pieces so the kerf grows smoothly
        for (let k = 1; k <= n; k++) {
          const ax = a.x + ((b.x - a.x) * (k - 1)) / n, ay = a.y + ((b.y - a.y) * (k - 1)) / n;
          const bx = a.x + ((b.x - a.x) * k) / n, by = a.y + ((b.y - a.y) * k) / n;
          const d = Math.hypot(bx - ax, by - ay);
          this.segs.push({ ax, ay, bx, by, t0: t, t1: t + d });
          t += d;
          this.path.push({ x: bx, y: by, t, cut: true });
        }
      }
      ends.push(t);
      prev = c[0];
    }
    this.total = t;

    // sheet with the part's outline as a hole (the wooden front shell fills it)
    const sheet = new THREE.ExtrudeGeometry(shapeOf([new THREE.Vector2(-6.2, -9.2), new THREE.Vector2(6.2, -9.2), new THREE.Vector2(6.2, 9.2), new THREE.Vector2(-6.2, 9.2)], [outlinePts(0, 10)]), { depth: DEPTH, bevelEnabled: false, curveSegments: 24 });
    sheet.translate(0, 0, Z0);
    this.root.add(new THREE.Mesh(sheet, this.wood));
    // slugs: the material inside each hole, dropped once its contour is closed
    holes.forEach((h, i) => {
      const g = new THREE.ExtrudeGeometry(shapeOf(h), { depth: DEPTH, bevelEnabled: false, curveSegments: 12 });
      const c = new THREE.Vector3();
      g.computeBoundingBox();
      g.boundingBox!.getCenter(c);
      g.translate(-c.x, -c.y, 0);
      const m = new THREE.Mesh(g, this.wood);
      m.userData.home = new THREE.Vector3(c.x, c.y, Z0);
      m.position.copy(m.userData.home);
      this.root.add(m);
      this.slugs.push({ mesh: m, tEnd: ends[i], spin: (i % 2 ? 1 : -1) * (0.2 + (i % 3) * 0.12) });
    });
    // bed: dark honeycomb plate with four sheet supports
    const bed = new THREE.Mesh(new THREE.BoxGeometry(14.4, 20.4, 0.24), plastic('#24272a', 0.7));
    bed.position.z = -0.5;
    this.root.add(bed);
    for (const [x, y] of [[-5.8, -8.8], [5.8, -8.8], [-5.8, 8.8], [5.8, 8.8]]) {
      const s = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.5, Z0 + 0.38), plastic('#2f3337', 0.6));
      s.position.set(x, y, (Z0 - 0.38) / 2);
      this.root.add(s);
    }

    // kerf: one short segment per piece of the path, drawn as far as the laser has gone
    const posArr: number[] = [], colArr: number[] = [];
    for (const s of this.segs) { posArr.push(s.ax, s.ay, Z_TOP + 0.006, s.bx, s.by, Z_TOP + 0.006); colArr.push(0, 0, 0, 0, 0, 0); }
    const kg = new LineSegmentsGeometry().setPositions(posArr).setColors(colArr);
    this.kerfColors = (kg.attributes.instanceColorStart as THREE.InterleavedBufferAttribute).data;
    const km = new LineMaterial({ vertexColors: true, linewidth: 2.4, worldUnits: false });
    km.toneMapped = false;
    lineMats.push(km);
    this.kerf = new LineSegments2(kg, km);
    this.kerf.frustumCulled = false;
    this.root.add(this.kerf);

    // gantry: Y rails, X beam, carriage with lens tube and nozzle
    const railMat = metal('#3a3f44', 0.42);
    for (const x of [-7.4, 7.4]) {
      const r = new THREE.Mesh(new THREE.BoxGeometry(0.5, 21, 0.5), railMat);
      r.position.set(x, 0, 4.7);
      this.root.add(r);
    }
    this.gantry = new THREE.Mesh(new THREE.BoxGeometry(15.3, 0.6, 0.5), metal('#9aa0a5', 0.35));
    this.gantry.position.z = 4.7;
    this.root.add(this.gantry);
    const body = new THREE.Mesh(new THREE.BoxGeometry(1.5, 1.25, 1.1), plastic('#e6e7e3', 0.45));
    body.position.z = 4.75;
    const strip = new THREE.Mesh(new THREE.BoxGeometry(1.52, 0.08, 1.12), new THREE.MeshBasicMaterial({ color: MODE_CONFIG.technology.rim, toneMapped: false }));
    strip.position.z = 4.25;
    const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.26, 1.6, 20), metal('#c3c8cc', 0.25));
    tube.rotation.x = Math.PI / 2;
    tube.position.z = 3.4;
    const nozzle = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.09, 0.42, 20), metal('#2a2d30', 0.3));
    nozzle.rotation.x = Math.PI / 2;
    nozzle.position.z = TIP_Z + 0.21;
    this.carriage.add(body, strip, tube, nozzle);
    // beam: white-hot core + red-orange glow, from the nozzle to the sheet
    const bg = new THREE.CylinderGeometry(1, 1, 1, 12, 1, true);
    bg.rotateX(Math.PI / 2);
    bg.translate(0, 0, 0.5);
    this.beam = new THREE.Mesh(bg, new THREE.MeshBasicMaterial({ color: '#fff4dc', blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, toneMapped: false }));
    this.beamGlow = new THREE.Mesh(bg, new THREE.MeshBasicMaterial({ color: '#ff4a1c', blending: THREE.AdditiveBlending, transparent: true, opacity: 0.4, depthWrite: false, toneMapped: false }));
    this.spot = new THREE.Sprite(additive(glowTexture([[0, 'rgba(255,250,230,1)'], [0.2, 'rgba(255,170,80,.85)'], [0.55, 'rgba(255,80,20,.25)'], [1, 'rgba(255,60,10,0)']])));
    this.halo = new THREE.Sprite(additive(glowTexture([[0, 'rgba(255,120,50,.35)'], [1, 'rgba(255,80,20,0)']])));
    this.root.add(this.carriage, this.beam, this.beamGlow, this.spot, this.halo, this.sparks.points, this.smoke.points);
  }

  /** Where the head is after `cur` (weighted path length), and whether it is cutting. */
  private headAt(cur: number) {
    const P = this.path;
    if (cur <= 0) return { x: P[0].x, y: P[0].y, cutting: false };
    let lo = 0, hi = P.length - 1;
    while (lo < hi) { const mid = (lo + hi) >> 1; if (P[mid].t < cur) lo = mid + 1; else hi = mid; }
    const b = P[lo], a = P[Math.max(0, lo - 1)];
    const k = b.t > a.t ? (cur - a.t) / (b.t - a.t) : 1;
    return { x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k, cutting: b.cut && cur < this.total };
  }

  /** p: job progress 0..1; time: seconds (sparks/smoke only); pxScale: point-size scale. */
  update(p: number, time: number, pxScale: number) {
    const cur = p * this.total;
    const h = this.headAt(cur);
    const working = p > 0 && p < 1;
    // gantry + carriage follow the head; it parks at the top when idle
    const hx = working ? h.x : 0, hy = working ? h.y : p >= 1 ? 9.6 : -9.6;
    this.gantry.position.y = hy;
    this.carriage.position.set(hx, hy, 0);
    // kerf grows and cools
    let n = 0;
    const arr = this.kerfColors.array as Float32Array;
    const cool = 3.2;
    const col = new THREE.Color();
    for (let i = 0; i < this.segs.length; i++) {
      const s = this.segs[i];
      if (s.t0 >= cur) break;
      n = i + 1;
      const k = Math.min(1, Math.max(0, (cur - s.t1) / cool));
      if (k < 0.2) col.copy(this.hot).lerp(this.orange, k / 0.2); else col.copy(this.orange).lerp(this.char, (k - 0.2) / 0.8);
      arr[i * 6] = arr[i * 6 + 3] = col.r;
      arr[i * 6 + 1] = arr[i * 6 + 4] = col.g;
      arr[i * 6 + 2] = arr[i * 6 + 5] = col.b;
    }
    (this.kerf.geometry as LineSegmentsGeometry).instanceCount = n;
    this.kerfColors.needsUpdate = true;
    // slugs drop once their contour is closed
    for (const s of this.slugs) {
      const k = Math.min(1, Math.max(0, (cur - s.tEnd) / 1.6));
      const home = s.mesh.userData.home as THREE.Vector3;
      s.mesh.position.set(home.x, home.y, home.z - 1.55 * k * k);
      s.mesh.rotation.set(s.spin * k * 0.6, -s.spin * k * 0.4, 0);
    }
    // beam, hot spot, light
    const flick = 0.82 + 0.18 * Math.sin(time * 41) * Math.sin(time * 17 + 1.3);
    const cutting = working && h.cutting;
    this.beam.visible = this.beamGlow.visible = this.spot.visible = this.halo.visible = cutting;
    this.beam.position.set(h.x, h.y, Z_TOP);
    this.beam.scale.set(0.022, 0.022, TIP_Z - Z_TOP);
    this.beamGlow.position.copy(this.beam.position);
    this.beamGlow.scale.set(0.09 * flick, 0.09 * flick, TIP_Z - Z_TOP);
    this.spot.position.set(h.x, h.y, Z_TOP + 0.03);
    this.spot.scale.setScalar(0.9 * flick);
    this.halo.position.copy(this.spot.position);
    this.halo.scale.setScalar(3.2 * flick);
    this.light.intensity = cutting ? 3.2 * flick : 0;
    this.light.position.copy(this.root.localToWorld(new THREE.Vector3(h.x, h.y, Z_TOP + 0.5)));
    // sparks + smoke, simulated in rig space with world gravity / buoyancy
    const dt = Math.min(0.05, Math.max(0, time - this.lastTime));
    this.lastTime = time;
    const inv = this.root.getWorldQuaternion(new THREE.Quaternion()).invert();
    const down = new THREE.Vector3(0, -1, 0).applyQuaternion(inv);
    if (cutting && dt > 0) {
      const nS = Math.round(dt * 320 + Math.random());
      for (let i = 0; i < nS; i++) {
        const a = Math.random() * Math.PI * 2, sp = 1.2 + Math.random() * 3.8;
        this.sparks.spawn(h.x, h.y, Z_TOP + 0.02, Math.cos(a) * sp * 0.7, Math.sin(a) * sp * 0.7, 1.5 + Math.random() * 3.5, 0.18 + Math.random() * 0.4, 0.11 + Math.random() * 0.12);
      }
      if (Math.random() < dt * 22) this.smoke.spawn(h.x, h.y, Z_TOP + 0.1, (Math.random() - 0.5) * 0.3, (Math.random() - 0.5) * 0.3, 0, 1.4 + Math.random() * 1.2, 0.7 + Math.random() * 0.5);
    }
    this.stepSparks(dt, down);
    this.stepSmoke(dt, down);
    this.sparks.mat.uniforms.uScale.value = this.smoke.mat.uniforms.uScale.value = pxScale;
  }
  private stepSparks(dt: number, down: THREE.Vector3) {
    const S = this.sparks;
    const c = new THREE.Color();
    for (let i = 0; i < S.n; i++) {
      if (S.age[i] > S.life[i]) { S.alpha[i] = 0; continue; }
      S.age[i] += dt;
      const k = S.age[i] / S.life[i];
      for (let j = 0; j < 3; j++) {
        S.vel[i * 3 + j] += down.getComponent(j) * 9.8 * dt;
        S.pos[i * 3 + j] += S.vel[i * 3 + j] * dt;
      }
      // sparks don't pass through the sheet
      if (S.pos[i * 3 + 2] < Z_TOP && S.vel[i * 3 + 2] < 0) { S.pos[i * 3 + 2] = Z_TOP; S.vel[i * 3 + 2] *= -0.35; S.vel[i * 3] *= 0.6; S.vel[i * 3 + 1] *= 0.6; }
      c.copy(this.hot).lerp(this.orange, Math.min(1, k * 1.6));
      S.color.set([c.r, c.g, c.b], i * 3);
      S.alpha[i] = 1 - k * k;
      S.size[i] = S.base[i] * (1 - 0.5 * k);
    }
    S.flush();
  }
  private stepSmoke(dt: number, down: THREE.Vector3) {
    const S = this.smoke;
    for (let i = 0; i < S.n; i++) {
      if (S.age[i] > S.life[i]) { S.alpha[i] = 0; continue; }
      S.age[i] += dt;
      const k = S.age[i] / S.life[i];
      for (let j = 0; j < 3; j++) S.pos[i * 3 + j] += (S.vel[i * 3 + j] - down.getComponent(j) * 1.1) * dt;
      S.color.set([0.47, 0.45, 0.42], i * 3);
      S.alpha[i] = 0.2 * Math.min(1, k / 0.12) * (1 - k);
      S.size[i] = S.base[i] * (1 + k * 3.2);
    }
    S.flush();
  }
  off() {
    this.light.intensity = 0;
    this.sparks.clear();
    this.smoke.clear();
  }
}
