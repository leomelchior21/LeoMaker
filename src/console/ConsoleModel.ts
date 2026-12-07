import * as THREE from 'three';
import { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/addons/loaders/DRACOLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { BOARD, PARTS_PCB, TRACES } from './PCB';

/**
 * LM-01 handheld. Procedural model, 1 unit = 10 mm (90 × 150 × 30 mm).
 * Node names match the part hierarchy, so a CAD-exported console.glb with the
 * same names can replace it (see loadGLB).
 */
export type Role = 'shell' | 'button' | 'lens' | 'pcb' | 'lcd' | 'dark' | 'chip' | 'steel' | 'label';

export const DIM = { HX: 4.5, HY: 7.5, r: 0.6, R: 2.3, WALL: 0.2 };
export const PARTS = ['lens', 'shell_front', 'controls', 'membranes', 'lcd_module', 'pcb_main', 'speaker', 'battery_pack', 'shell_back', 'screws'] as const;
export type PartName = (typeof PARTS)[number];

/** Explode offset along local +Z (front) per part, and stagger order. */
export const EXPLODE: Record<PartName, { z: number; order: number }> = {
  lens: { z: 7.6, order: 0 },
  shell_front: { z: 5.9, order: 1 },
  controls: { z: 4.2, order: 2 },
  membranes: { z: 2.9, order: 3 },
  lcd_module: { z: 1.7, order: 4 },
  pcb_main: { z: 0, order: 5 },
  speaker: { z: -1.4, order: 6 },
  battery_pack: { z: -2.7, order: 7 },
  shell_back: { z: -4.4, order: 8 },
  screws: { z: -6.2, order: 9 },
};

export interface MeshInfo {
  mesh: THREE.Mesh;
  role: Role;
  part: PartName;
  twin: THREE.BufferGeometry; // low-bevel twin used for edge lines
}

type V2 = THREE.Vector2;
const v2 = (x: number, y: number) => new THREE.Vector2(x, y);

// ---------- 2D helpers ----------
export function roundedRectPts(x0: number, y0: number, x1: number, y1: number, rad: [number, number, number, number], seg = 10): V2[] {
  const [tl, tr, br, bl] = rad;
  const pts: V2[] = [];
  const arc = (cx: number, cy: number, r: number, a0: number, a1: number) => {
    const n = Math.max(2, Math.ceil(seg * (r > 1 ? 2.2 : 1)));
    for (let i = 0; i <= n; i++) {
      const a = a0 + (a1 - a0) * (i / n);
      pts.push(v2(cx + Math.cos(a) * r, cy + Math.sin(a) * r));
    }
  };
  arc(x1 - br, y0 + br, br, -Math.PI / 2, 0);
  arc(x1 - tr, y1 - tr, tr, 0, Math.PI / 2);
  arc(x0 + tl, y1 - tl, tl, Math.PI / 2, Math.PI);
  arc(x0 + bl, y0 + bl, bl, Math.PI, Math.PI * 1.5);
  return dedupe(pts);
}
function dedupe(pts: V2[]) {
  return pts.filter((p, i) => i === 0 || p.distanceTo(pts[i - 1]) > 1e-5);
}
export function outlinePts(d = 0, seg = 10) {
  const { HX, HY, r, R } = DIM;
  const rr = Math.max(r - d, 0.04);
  return roundedRectPts(-HX + d, -HY + d, HX - d, HY - d, [rr, rr, Math.max(R - d, 0.04), rr], seg);
}
function circlePts(cx: number, cy: number, r: number, n = 36): V2[] {
  const pts: V2[] = [];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    pts.push(v2(cx + Math.cos(a) * r, cy + Math.sin(a) * r));
  }
  return pts;
}
function stadiumPts(cx: number, cy: number, len: number, w: number, angle: number): V2[] {
  const pts = roundedRectPts(-len / 2, -w / 2, len / 2, w / 2, [w / 2 - 0.001, w / 2 - 0.001, w / 2 - 0.001, w / 2 - 0.001], 8);
  const c = Math.cos(angle), s = Math.sin(angle);
  return pts.map((p) => v2(cx + p.x * c - p.y * s, cy + p.x * s + p.y * c));
}
/** Round every corner of a polygon with a quadratic fillet. */
function roundPoly(pts: V2[], radius: number, seg = 5): V2[] {
  const out: V2[] = [];
  const n = pts.length;
  for (let i = 0; i < n; i++) {
    const p = pts[i], a = pts[(i - 1 + n) % n], b = pts[(i + 1) % n];
    const da = a.clone().sub(p), db = b.clone().sub(p);
    const rr = Math.min(radius, da.length() / 2.01, db.length() / 2.01);
    const t1 = p.clone().add(da.normalize().multiplyScalar(rr));
    const t2 = p.clone().add(db.normalize().multiplyScalar(rr));
    for (let k = 0; k <= seg; k++) {
      const t = k / seg, u = 1 - t;
      out.push(v2(u * u * t1.x + 2 * u * t * p.x + t * t * t2.x, u * u * t1.y + 2 * u * t * p.y + t * t * t2.y));
    }
  }
  return dedupe(out);
}
function crossPts(cx: number, cy: number, L: number, a: number): V2[] {
  const h = L / 2, w = a / 2;
  const raw = [v2(w, -h), v2(w, -w), v2(h, -w), v2(h, w), v2(w, w), v2(w, h), v2(-w, h), v2(-w, w), v2(-h, w), v2(-h, -w), v2(-w, -w), v2(-w, -h)];
  return roundPoly(raw, 0.13, 4).map((p) => v2(p.x + cx, p.y + cy));
}
export const shapeOf = (pts: V2[], holes: V2[][] = []) => {
  const s = new THREE.Shape(pts);
  holes.forEach((h) => s.holes.push(new THREE.Path(h)));
  return s;
};

/** Signed distance to the console outline (negative inside). */
export function sdOutline(x: number, y: number) {
  const { HX, HY, r, R } = DIM;
  const rad = x > 0 && y < 0 ? R : r;
  const qx = Math.abs(x) - HX + rad, qy = Math.abs(y) - HY + rad;
  return Math.min(Math.max(qx, qy), 0) + Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) - rad;
}

// ---------- layout (all in console-local XY) ----------
export const LAYOUT = {
  bezel: roundedRectPts(-3.6, 1.1, 3.6, 6.95, [0.35, 0.35, 1.3, 0.35]),
  window: { x0: -2.55, y0: 1.85, x1: 2.55, y1: 6.45 },
  dpad: v2(-2.45, -1.55),
  a: v2(3.0, -1.0),
  b: v2(1.72, -1.72),
  start: v2(0.7, -4.05),
  select: v2(-0.6, -4.05),
  soc: v2(0.45, 0.45),
  speaker: v2(2.55, -5.45),
  bosses: [v2(-3.75, 6.75), v2(3.75, 6.75), v2(-3.75, -6.75), v2(2.6, -6.6)],
  z: { faceBack: 1.3, faceFront: 1.5, partBack: -1.5, pcbTop: 0.62 },
};
const SLOT_ANGLE = Math.PI / 4;
function speakerSlots(): V2[][] {
  const base = v2(2.62, -5.62);
  const along = v2(Math.SQRT1_2, -Math.SQRT1_2);
  const slots: V2[][] = [];
  for (let i = 0; i < 6; i++) {
    const c = base.clone().add(along.clone().multiplyScalar((i - 2.5) * 0.34));
    slots.push(stadiumPts(c.x, c.y, 1.45, 0.17, SLOT_ANGLE));
  }
  return slots;
}

/** Cut-outs of the front face plate (also the laser-cut contours in chapter 03). */
export function faceHoles(): V2[][] {
  const L = LAYOUT;
  return [
    L.bezel,
    crossPts(L.dpad.x, L.dpad.y, 2.62, 0.92),
    circlePts(L.a.x, L.a.y, 0.56),
    circlePts(L.b.x, L.b.y, 0.56),
    stadiumPts(L.start.x, L.start.y, 1.02, 0.36, 0.45),
    stadiumPts(L.select.x, L.select.y, 1.02, 0.36, 0.45),
    ...speakerSlots(),
  ];
}

/** Every cut-out must stay ≥ 0.5 (5 mm) from the outer outline = 3 mm from the inner wall. */
function validateHoles(name: string, holes: V2[][], min = 0.5) {
  for (const h of holes) {
    for (const p of h) {
      const d = sdOutline(p.x, p.y);
      if (d > -min + 1e-3) {
        const msg = `[LM-01] cut-out in ${name} too close to the outline at (${p.x.toFixed(2)}, ${p.y.toFixed(2)}): ${(-d * 10).toFixed(1)} mm from edge`;
        if (import.meta.env.DEV) throw new Error(msg);
        console.error(msg);
      }
    }
  }
}

// ---------- geometry builders ----------
interface Built { geo: THREE.BufferGeometry; twin: THREE.BufferGeometry }
/** Extrude between z0 - bevel and z0 + depth + bevel. `round` keeps the silhouette on the contour (bevel goes inward, 4 segments). */
function extrude(shape: THREE.Shape, depth: number, z0: number, bevel = 0.035, curveSegments = 24, round = false): Built {
  const opts = { depth, bevelEnabled: bevel > 0, bevelThickness: bevel, bevelSize: bevel, bevelOffset: round ? -bevel : 0, bevelSegments: round ? 5 : 3, curveSegments };
  const geo = new THREE.ExtrudeGeometry(shape, opts);
  const twin = new THREE.ExtrudeGeometry(shape, { ...opts, bevelSegments: 1, curveSegments: 12 });
  geo.translate(0, 0, z0);
  twin.translate(0, 0, z0);
  return { geo: clean(geo), twin: clean(twin) };
}
function clean(g: THREE.BufferGeometry) {
  // keep position+normal+uv only, non-indexed, so geometries can merge
  const n = g.index ? g.toNonIndexed() : g;
  for (const k of Object.keys(n.attributes)) if (!['position', 'normal', 'uv'].includes(k)) n.deleteAttribute(k);
  if (!n.attributes.uv) {
    const count = n.attributes.position.count;
    n.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(count * 2), 2));
  }
  n.clearGroups();
  return n;
}
function merge(list: Built[]): Built {
  return { geo: mergeGeometries(list.map((b) => b.geo))!, twin: mergeGeometries(list.map((b) => b.twin))! };
}
function lathe(profile: [number, number][], seg = 40): Built {
  const pts = profile.map(([x, y]) => v2(x, y));
  const geo = new THREE.LatheGeometry(pts, seg);
  geo.rotateX(Math.PI / 2);
  const twin = new THREE.LatheGeometry(pts, 16);
  twin.rotateX(Math.PI / 2);
  return { geo: clean(geo), twin: clean(twin) };
}
function ring(cx: number, cy: number, r0: number, r1: number, depth: number, z0: number, bevel = 0.015): Built {
  const b = extrude(shapeOf(circlePts(cx, cy, r1, 48), [circlePts(cx, cy, r0, 48)]), depth, z0, bevel);
  return b;
}
function box(w: number, h: number, d: number, x: number, y: number, z: number, radius = 0.04): Built {
  const s = shapeOf(roundedRectPts(-w / 2, -h / 2, w / 2, h / 2, [radius, radius, radius, radius], 4));
  const bev = Math.min(0.03, d / 4);
  const b = extrude(s, d - bev * 2, z - d / 2 + bev, bev, 8);
  b.geo.translate(x, y, 0);
  b.twin.translate(x, y, 0);
  return b;
}
function cyl(r: number, h: number, x: number, y: number, z: number, seg = 24): Built {
  const geo = new THREE.CylinderGeometry(r, r, h, seg);
  geo.rotateX(Math.PI / 2);
  geo.translate(x, y, z);
  const twin = new THREE.CylinderGeometry(r, r, h, 12);
  twin.rotateX(Math.PI / 2);
  twin.translate(x, y, z);
  return { geo: clean(geo), twin: clean(twin) };
}

// ---------- textures (Helvetica only) ----------
export const FONT = '"Helvetica Neue", Helvetica, Arial, sans-serif';
function textTexture(draw: (c: CanvasRenderingContext2D, w: number, h: number) => void, w: number, h: number) {
  const cv = document.createElement('canvas');
  cv.width = w; cv.height = h;
  const c = cv.getContext('2d')!;
  draw(c, w, h);
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}
export const labelTextures = {
  mark: () => textTexture((c, w, h) => {
    c.clearRect(0, 0, w, h);
    c.fillStyle = '#fff';
    c.font = `700 ${h * 0.62}px ${FONT}`;
    c.textBaseline = 'middle';
    c.fillText('LM-01', 4, h * 0.54);
  }, 256, 64),
  chip: () => textTexture((c, w, h) => {
    c.fillStyle = '#121413'; c.fillRect(0, 0, w, h);
    c.fillStyle = '#9aa29d';
    c.font = `700 ${h * 0.16}px ${FONT}`;
    c.fillText('LM·SOC', w * 0.12, h * 0.42);
    c.font = `400 ${h * 0.09}px ${FONT}`;
    c.fillText('01  ·  2026  ·  SP', w * 0.12, h * 0.6);
    c.beginPath(); c.arc(w * 0.16, h * 0.82, h * 0.04, 0, Math.PI * 2); c.fill();
  }, 256, 256),
  battery: () => textTexture((c, w, h) => {
    c.fillStyle = '#e8e6df'; c.fillRect(0, 0, w, h);
    c.fillStyle = '#121412';
    c.font = `700 ${h * 0.2}px ${FONT}`;
    c.fillText('LM-01 CELL', w * 0.06, h * 0.36);
    c.font = `400 ${h * 0.12}px ${FONT}`;
    c.fillText('3.7 V  ·  1800 mAh  ·  Li-ion', w * 0.06, h * 0.6);
    c.fillText('Remove before recycling', w * 0.06, h * 0.82);
  }, 512, 256),
};

// ---------- the model ----------
export class ConsoleModel {
  root = new THREE.Group();
  parts = {} as Record<PartName, THREE.Group>;
  meshes: MeshInfo[] = [];
  traces!: THREE.BufferGeometry; // line segment positions on the PCB (pcb_main local)
  tracePaths: THREE.Vector3[][] = [];
  /** Component groups in placement order (chapter 05 drops them onto the bare board). */
  pcbWaves: THREE.Group[] = [];
  buttons: Record<string, THREE.Mesh> = {};
  lcdScreen!: THREE.Mesh;
  shellBackMesh!: THREE.Mesh;
  shellFrontMesh!: THREE.Mesh;
  printOutline: V2[] = outlinePts(0, 8);

  constructor() {
    this.root.name = 'Console';
    for (const p of PARTS) {
      const g = new THREE.Group();
      g.name = p;
      this.parts[p] = g;
      this.root.add(g);
    }
    // controls children groups for hierarchy fidelity
    this.build();
  }

  private add(part: PartName, name: string, b: Built, role: Role, parent?: THREE.Object3D) {
    const mesh = new THREE.Mesh(b.geo, new THREE.MeshBasicMaterial());
    mesh.name = name;
    mesh.userData.role = role;
    mesh.userData.part = part;
    (parent || this.parts[part]).add(mesh);
    this.meshes.push({ mesh, role, part, twin: b.twin });
    return mesh;
  }

  private build() {
    const { WALL } = DIM;
    const L = LAYOUT;
    const z = L.z;

    // ---- shell_front: face plate with cut-outs + perimeter wall + bosses + molded rings
    const holes = faceHoles();
    validateHoles('shell_front', holes);
    // the wall runs the full height with a rounded rim (light catches it); the face plate sits inside it
    const wallF = extrude(shapeOf(outlinePts(0), [outlinePts(WALL)]), 1.345, 0.12, 0.07, 24, true);
    const face = extrude(shapeOf(outlinePts(WALL / 2), holes), 0.19, 1.3, 0.035, 24, true);
    const frontBits: Built[] = [face, wallF];
    for (const b of L.bosses) frontBits.push(ring(b.x, b.y, 0.13, 0.3, 1.18, 0.1, 0.012));
    frontBits.push(ring(L.dpad.x, L.dpad.y, 1.5, 1.62, 0.035, z.faceFront + 0.02, 0.012));
    frontBits.push(ring(L.a.x, L.a.y, 0.66, 0.76, 0.03, z.faceFront + 0.02, 0.01));
    frontBits.push(ring(L.b.x, L.b.y, 0.66, 0.76, 0.03, z.faceFront + 0.02, 0.01));
    // inner stiffening ribs under the face, around the screen
    frontBits.push(box(7.6, 0.12, 0.5, 0, 0.75, 1.05, 0.02));
    frontBits.push(box(0.12, 3.2, 0.5, -3.95, 3.9, 1.05, 0.02));
    frontBits.push(box(0.12, 3.2, 0.5, 3.95, 3.9, 1.05, 0.02));
    this.shellFrontMesh = this.add('shell_front', 'shell_front', merge(frontBits), 'shell');
    const mark = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 0.275), new THREE.MeshBasicMaterial());
    mark.position.set(-2.55, -6.55, z.faceFront + 0.04);
    mark.name = 'model_mark';
    mark.userData.role = 'label';
    mark.userData.tex = 'mark';
    this.parts.shell_front.add(mark);
    this.meshes.push({ mesh: mark, role: 'label', part: 'shell_front', twin: new THREE.BufferGeometry() });

    // ---- lens (raised smoked bezel with screen window)
    const W = L.window;
    const lensShape = shapeOf(roundedRectPts(-3.55, 1.15, 3.55, 6.9, [0.31, 0.31, 1.26, 0.31]), [roundedRectPts(W.x0, W.y0, W.x1, W.y1, [0.1, 0.1, 0.1, 0.1], 4)]);
    this.add('lens', 'lens', extrude(lensShape, 0.2, 1.4, 0.04), 'lens');

    // ---- lcd_module: frame + live screen + flex
    this.add('lcd_module', 'lcd_frame', box(6.1, 5.3, 0.3, 0, 4.15, 1.12, 0.12), 'dark');
    this.add('lcd_module', 'lcd_flex', box(1.6, 1.2, 0.04, 0, 1.2, 0.8, 0.05), 'steel');
    const screen = new THREE.Mesh(new THREE.PlaneGeometry(W.x1 - W.x0 + 0.1, W.y1 - W.y0 + 0.1), new THREE.MeshBasicMaterial());
    screen.position.set(0, (W.y0 + W.y1) / 2, 1.285);
    screen.name = 'lcd_screen';
    screen.userData.role = 'lcd';
    screen.userData.part = 'lcd_module';
    this.parts.lcd_module.add(screen);
    const sTwin = new THREE.PlaneGeometry(W.x1 - W.x0 + 0.1, W.y1 - W.y0 + 0.1); // mesh-local (edges are children of the mesh)
    this.meshes.push({ mesh: screen, role: 'lcd', part: 'lcd_module', twin: sTwin });
    this.lcdScreen = screen;

    // ---- controls
    const ctrl = this.parts.controls;
    const dpadG = new THREE.Group(); dpadG.name = 'dpad'; ctrl.add(dpadG);
    const dpad = merge([
      extrude(shapeOf(crossPts(L.dpad.x, L.dpad.y, 2.5, 0.8)), 0.58, 1.0, 0.06),
      cyl(1.25, 0.08, L.dpad.x, L.dpad.y, 1.0),
      ring(L.dpad.x, L.dpad.y, 0.1, 0.2, 0.025, 1.64, 0.008),
    ]);
    this.buttons.dpad = this.add('controls', 'dpad', dpad, 'button', dpadG);
    const domed: [number, number][] = [[0, 0], [0.64, 0], [0.64, 0.07], [0.5, 0.07], [0.5, 0.36], [0.485, 0.43], [0.44, 0.48], [0.33, 0.53], [0.17, 0.555], [0, 0.56]];
    for (const [key, pos] of [['button_a', L.a], ['button_b', L.b]] as const) {
      const g = new THREE.Group(); g.name = key; ctrl.add(g);
      const b = lathe(domed);
      b.geo.translate(pos.x, pos.y, 1.08); b.twin.translate(pos.x, pos.y, 1.08);
      this.buttons[key] = this.add('controls', key, b, 'button', g);
    }
    for (const [key, pos] of [['button_start', L.start], ['button_select', L.select]] as const) {
      const g = new THREE.Group(); g.name = key; ctrl.add(g);
      const b = merge([extrude(shapeOf(stadiumPts(pos.x, pos.y, 0.92, 0.27, 0.45)), 0.36, 1.18, 0.05), extrude(shapeOf(stadiumPts(pos.x, pos.y, 1.25, 0.5, 0.45)), 0.06, 1.12, 0.012)]);
      this.buttons[key] = this.add('controls', key, b, 'button', g);
    }

    // ---- membranes (silicone contact pads)
    const mem = merge([
      extrude(shapeOf(crossPts(L.dpad.x, L.dpad.y, 2.3, 0.7)), 0.12, 0.66, 0.03),
      cyl(0.48, 0.16, L.a.x, L.a.y, 0.74),
      cyl(0.48, 0.16, L.b.x, L.b.y, 0.74),
      extrude(shapeOf(stadiumPts(L.start.x, L.start.y, 0.9, 0.34, 0.45)), 0.12, 0.66, 0.02),
      extrude(shapeOf(stadiumPts(L.select.x, L.select.y, 0.9, 0.34, 0.45)), 0.12, 0.66, 0.02),
    ]);
    this.add('membranes', 'membranes', mem, 'dark');

    // ---- pcb_main: board + parts from the shared layout in PCB.ts (the top layer is a painted texture)
    const pcbG = this.parts.pcb_main;
    const pcbHoles = BOARD.holes.map(([x, y]) => circlePts(x, y, 0.3, 20));
    this.add('pcb_main', 'pcb_board', extrude(shapeOf(roundedRectPts(BOARD.x0, BOARD.y0, BOARD.x1, BOARD.y1, [0.3, 0.3, 0.3, 0.3], 4), pcbHoles), 0.1, 0.5, 0.01, 8), 'pcb');
    this.buildParts(pcbG, z.pcbTop);
    this.buildTraces();

    // ---- speaker
    const sp = L.speaker;
    const cone = lathe([[0, 0], [0.7, 0.02], [0.72, 0.08], [0.22, 0.2], [0, 0.22]], 32);
    cone.geo.translate(sp.x, sp.y, 1.02); cone.twin.translate(sp.x, sp.y, 1.02);
    this.add('speaker', 'speaker_body', merge([cyl(0.88, 0.22, sp.x, sp.y, 0.95, 40), cone]), 'dark');
    this.add('speaker', 'speaker_ring', ring(sp.x, sp.y, 0.7, 0.9, 0.05, 1.06, 0.01), 'steel');

    // ---- battery_pack
    this.add('battery_pack', 'battery', box(4.8, 3.2, 0.75, -0.5, -4.6, -0.78, 0.25), 'dark');
    const lab = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 1.8), new THREE.MeshBasicMaterial());
    lab.position.set(-0.5, -4.6, -0.4 + 0.005);
    lab.name = 'battery_label';
    lab.userData.role = 'label';
    lab.userData.tex = 'battery';
    this.parts.battery_pack.add(lab);
    this.meshes.push({ mesh: lab, role: 'label', part: 'battery_pack', twin: new THREE.BufferGeometry() });

    // ---- shell_back
    const screwHoles = L.bosses.map((b) => circlePts(b.x, b.y, 0.16, 20));
    validateHoles('shell_back', screwHoles);
    const backBits: Built[] = [
      extrude(shapeOf(outlinePts(WALL / 2), screwHoles), 0.19, -1.49, 0.035, 24, true),
      extrude(shapeOf(outlinePts(0), [outlinePts(WALL)]), 1.345, -1.465, 0.07, 24, true),
    ];
    for (const b of L.bosses) backBits.push(ring(b.x, b.y, 0.13, 0.3, 1.16, -1.28, 0.012));
    backBits.push(extrude(shapeOf(roundedRectPts(-3.05, -6.35, 2.05, -2.85, [0.3, 0.3, 0.3, 0.3], 4), [roundedRectPts(-2.93, -6.23, 1.93, -2.97, [0.22, 0.22, 0.22, 0.22], 4)]), 0.62, -1.29, 0.012));
    for (const x of [-2.2, -0.7, 0.8, 2.3]) backBits.push(box(0.1, 8.2, 0.42, x, 2.0, -1.08, 0.02));
    backBits.push(box(7.4, 0.1, 0.42, 0, -2.2, -1.08, 0.02));
    const back = merge(backBits);
    this.shellBackMesh = this.add('shell_back', 'shell_back', back, 'shell');

    // ---- screws
    const scr: Built[] = [];
    for (const b of L.bosses) {
      scr.push(cyl(0.24, 0.1, b.x, b.y, -1.57, 20));
      scr.push(cyl(0.1, 1.15, b.x, b.y, -1.0, 12));
    }
    const screwsG = this.parts.screws;
    for (let i = 0; i < 4; i++) {
      const g = new THREE.Group(); g.name = `screw_${i + 1}`; screwsG.add(g);
      this.add('screws', `screw_${i + 1}`, merge([scr[i * 2], scr[i * 2 + 1]]), 'steel', g);
    }
  }

  /** The populated board: QFP SoC, SOICs, SOT regulator, crystal, FPC and battery connectors, 0603 passives. */
  private buildParts(pcbG: THREE.Group, zTop: number) {
    // components are grouped in placement waves (chip first, connectors last) so the board can be populated on screen
    const WAVES = 7;
    const bin = () => Array.from({ length: WAVES }, () => [] as Built[]);
    const B = bin(), Ld = bin(), Cn = bin();
    const waveOf = (p: (typeof PARTS_PCB)[number]) => {
      if (p.kind === 'qfp') return 0;
      if (p.kind === 'soic') return 1;
      if (p.kind === 'sot' || p.kind === 'xtal') return 2;
      if (p.kind === 'chip') { const n = Number(p.ref.slice(1)); return p.ref[0] === 'C' ? (n <= 4 ? 3 : 4) : 5; }
      return 6;
    };
    this.pcbWaves = Array.from({ length: WAVES }, (_, i) => { const g = new THREE.Group(); g.name = `wave_${i}`; pcbG.add(g); return g; });
    const blk = (w: number, h: number, d: number, x: number, y: number, z: number): Built => {
      const g = new THREE.BoxGeometry(w, h, d);
      g.translate(x, y, z);
      return { geo: clean(g), twin: clean(g.clone()) };
    };
    for (const p of PARTS_PCB) {
      const wv = waveOf(p), bodies = B[wv], leads = Ld[wv], cans = Cn[wv];
      const [w, h] = p.rot === 90 ? [p.h, p.w] : [p.w, p.h];
      const n = p.pins ?? 0;
      if (p.kind === 'qfp') {
        const socG = new THREE.Group(); socG.name = 'soc'; this.pcbWaves[0].add(socG);
        const soc = this.add('pcb_main', 'soc', box(w, h, 0.14, p.x, p.y, zTop + 0.08, 0.03), 'chip', socG);
        soc.userData.tex = 'chip';
        const pitch = w / (n + 1);
        for (let i = 0; i < n; i++) {
          const o = -w / 2 + pitch * (i + 1);
          leads.push(blk(0.035, 0.17, 0.03, p.x + o, p.y + h / 2 + 0.08, zTop + 0.025), blk(0.035, 0.17, 0.03, p.x + o, p.y - h / 2 - 0.08, zTop + 0.025));
          leads.push(blk(0.17, 0.035, 0.03, p.x - w / 2 - 0.08, p.y + o, zTop + 0.025), blk(0.17, 0.035, 0.03, p.x + w / 2 + 0.08, p.y + o, zTop + 0.025));
        }
      } else if (p.kind === 'soic' || p.kind === 'sot') {
        bodies.push(box(w, h, p.kind === 'soic' ? 0.14 : 0.1, p.x, p.y, zTop + (p.kind === 'soic' ? 0.09 : 0.07), 0.02));
        const xs = p.kind === 'soic' ? Array.from({ length: n }, (_, i) => -w / 2 + (w / n) * (i + 0.5)) : [-0.1, 0, 0.1];
        for (const o of xs) leads.push(blk(0.05, 0.16, 0.03, p.x + o, p.y - h / 2 - 0.06, zTop + 0.03));
        for (const o of p.kind === 'soic' ? xs : [-0.1, 0.1]) leads.push(blk(0.05, 0.16, 0.03, p.x + o, p.y + h / 2 + 0.06, zTop + 0.03));
      } else if (p.kind === 'chip') {
        // a 0603 part: dark body, tinned ends
        const v = p.rot === 90;
        bodies.push(blk(v ? h : w * 0.62, v ? w * 0.62 : h, 0.08, p.x, p.y, zTop + 0.05));
        for (const s of [-1, 1]) leads.push(blk(v ? h : w * 0.2, v ? w * 0.2 : h, 0.085, p.x + (v ? 0 : s * w * 0.41), p.y + (v ? s * w * 0.41 : 0), zTop + 0.05));
      } else if (p.kind === 'xtal') {
        cans.push(box(w, h, 0.17, p.x, p.y, zTop + 0.095, 0.12));
      } else if (p.kind === 'fpc') {
        bodies.push(box(w, h, 0.2, p.x, p.y, zTop + 0.11, 0.03));
        leads.push(blk(w * 0.92, 0.07, 0.05, p.x, p.y - h / 2 + 0.02, zTop + 0.22)); // the latch
      } else if (p.kind === 'jst') {
        bodies.push(box(w, h, 0.3, p.x, p.y, zTop + 0.16, 0.03));
        leads.push(blk(0.06, 0.18, 0.04, p.x - 0.12, p.y + h / 2 + 0.05, zTop + 0.03), blk(0.06, 0.18, 0.04, p.x + 0.12, p.y + h / 2 + 0.05, zTop + 0.03));
      }
    }
    this.pcbWaves.forEach((g, i) => {
      if (B[i].length) this.add('pcb_main', `packages_${i}`, merge(B[i]), 'dark', g);
      if (Ld[i].length) this.add('pcb_main', `leads_${i}`, merge(Ld[i]), 'steel', g);
      if (Cn[i].length) this.add('pcb_main', `crystal_${i}`, merge(Cn[i]), 'steel', g);
    });
  }

  /** Copper routes (45° corners) from PCB.ts: the signal pulses travel along them. */
  private buildTraces() {
    const zt = LAYOUT.z.pcbTop + 0.012;
    const pos: number[] = [];
    this.tracePaths = TRACES.map((r) => r.map(([x, y]) => new THREE.Vector3(x, y, zt)));
    for (const path of this.tracePaths) for (let i = 0; i < path.length - 1; i++) pos.push(path[i].x, path[i].y, zt, path[i + 1].x, path[i + 1].y, zt);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    this.traces = g;
  }

  /** Smooth-normal copy of a geometry, for the inverted-hull silhouette pass. */
  static hullGeometry(g: THREE.BufferGeometry) {
    const p = new THREE.BufferGeometry();
    p.setAttribute('position', g.attributes.position.clone());
    const m = mergeVertices(p, 1e-3);
    m.computeVertexNormals();
    return m;
  }

  /**
   * Optional: replace the procedural parts with a CAD export that uses the same node names.
   * Each mesh needs `userData.role` (or a name suffix like `__shell`) to pick its material.
   */
  static async loadGLB(url: string): Promise<ConsoleModel> {
    const loader = new GLTFLoader();
    const draco = new DRACOLoader();
    draco.setDecoderPath('https://www.gstatic.com/draco/versioned/decoders/1.5.7/');
    loader.setDRACOLoader(draco);
    loader.setMeshoptDecoder(MeshoptDecoder);
    const gltf = await loader.loadAsync(url);
    const model = new ConsoleModel();
    for (const part of PARTS) {
      const src = gltf.scene.getObjectByName(part);
      if (!src) continue;
      model.parts[part].clear();
      model.meshes = model.meshes.filter((m) => m.part !== part);
      src.traverse((o) => {
        const mesh = o as THREE.Mesh;
        if (!mesh.isMesh) return;
        const role = (mesh.userData.role || mesh.name.split('__')[1] || 'shell') as Role;
        mesh.userData.role = role;
        mesh.userData.part = part;
        model.meshes.push({ mesh, role, part, twin: mesh.geometry });
      });
      model.parts[part].add(src);
    }
    return model;
  }
}
