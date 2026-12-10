import * as THREE from 'three';
import { LineSegments2 } from 'three/addons/lines/LineSegments2.js';
import { LineSegmentsGeometry } from 'three/addons/lines/LineSegmentsGeometry.js';
import { LineMaterial } from 'three/addons/lines/LineMaterial.js';
import { ConsoleModel, EXPLODE, LAYOUT, PARTS, outlinePts, type PartName } from './ConsoleModel';
import { RenderModes, MODE_CONFIG } from './RenderModes';
import { LaserRig, PrintHead, woodMaterial } from './Fabrication';
import { Bloom, ThicknessPass } from './Glow';
import { LCD } from './LCD';
import { Game } from './Game';
import { Overlay } from './Overlay';
import { BOARD } from './PCB';
import { getLang, type ModeId } from '../content/copy';

// ---------- timeline (pure functions of T ∈ [0, 9]) ----------
// 00 hero · 01 pedagogy (the sketch page) · 02–03 design (blueprint) · 04 fabrication (print + laser)
// 05 electronics (the board gets populated) · 06 computation (code + signals) · 07 assembly · 08 hero again
export const CHAPTERS = 9;
export const WIPES: { at: number; from: ModeId; to: ModeId }[] = [
  { at: 1.05, from: 'hero', to: 'pedagogy' },
  { at: 2.45, from: 'pedagogy', to: 'design' },
  { at: 4.0, from: 'design', to: 'technology' },
  { at: 7.95, from: 'technology', to: 'hero' },
];
const WIPE_HALF = 0.2;
/** Which LCD screen each chapter shows (LCD.ts screens: 0 boot · 1 shell · 2 interface · 3 make · 4 signal · 5 compute · 6 why · 7 hello). */
const LCD_SCREEN = [0, 6, 1, 2, 3, 4, 5, 7, 7];
const TURN_HALF = 0.5;

export interface Pose { yaw: number; pitch: number; roll: number; ox: number; oy: number; dist: number }
const POSES: Record<ModeId, Pose> = {
  hero: { yaw: 0.5, pitch: -0.1, roll: 0.34, ox: 0.11, oy: 0.0, dist: 43 },
  design: { yaw: -0.8, pitch: -0.12, roll: 0.05, ox: 0.1, oy: 0.03, dist: 52 },
  technology: { yaw: 1.1, pitch: -0.2, roll: 0.03, ox: 0.15, oy: 0.02, dist: 60 },
  pedagogy: { yaw: -1.1, pitch: -0.18, roll: -0.03, ox: -0.14, oy: 0.02, dist: 60 },
};
/** Chapter 01: straight front view, like a drawing lying on the desk (a hair of roll, as a hand places paper). */
const PAGE_POSE: Pose = { yaw: 0, pitch: 0, roll: -0.025, ox: 0.05, oy: 0.03, dist: 50 };
const PAGE_POSE_P: Pose = { yaw: 0, pitch: 0, roll: -0.02, ox: 0, oy: -0.01, dist: 80 };
/** How opaque the chapter-01 paper is over the 3D (Sketchbook draws it; at 1 the 3D needs no frame). */
export const pageCoverAt = (T: number) => smooth(1.44, 1.56, T) * (1 - smooth(2.0, 2.2, T));
/** How much of the page view is in effect (straight in from the opening, handed over to the blueprint turn). */
export const pageAt = (T: number) => smooth(0.75, 1.4, T) * (1 - smooth(1.95, 2.95, T));
const FINAL_POSE: Pose = { yaw: 0.42, pitch: -0.1, roll: 0.3, ox: 0.15, oy: 0.0, dist: 46 };

export const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
export const smooth = (a: number, b: number, x: number) => { const k = clamp01((x - a) / (b - a)); return k * k * (3 - 2 * k); };
const easeIO = (k: number) => (k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2);
function keys(T: number, ks: [number, number][]) {
  if (T <= ks[0][0]) return ks[0][1];
  for (let i = 0; i < ks.length - 1; i++) {
    const [t0, v0] = ks[i], [t1, v1] = ks[i + 1];
    if (T <= t1) return v0 + (v1 - v0) * easeIO(clamp01((T - t0) / (t1 - t0)));
  }
  return ks[ks.length - 1][1];
}
export const explodeAt = (T: number) => keys(T, [[0, 0], [2.45, 0], [3.0, 0.5], [3.95, 0.5], [4.25, 0]]);
export const liftAt = (T: number) => keys(T, [[0, 0], [2.95, 0], [3.45, 1], [3.8, 1], [4.05, 0]]);

/**
 * Chapters 04–07, production. The console clears the stage; the back shell is 3D printed while the
 * front is laser cut from plywood. The machines leave the two parts side by side; they step aside for
 * the bare board, which gets populated wave by wave and then runs code. In 07 everything comes back in
 * assembly order, the wooden front closes over it and the screws go in; the wipe to the hero is the reveal.
 */
export const FAB = {
  clear: [4.02, 4.22] as const, // parts leave the stage
  stationAt: 4.22, // the (invisible, 0-layer) back shell is now on the print bed
  rigIn: [4.04, 4.22] as const,
  job: [4.24, 4.58] as const, // print and laser run together
  refine: [4.55, 4.64] as const,
  lift: [4.6, 4.7] as const, // the cut part lifts out of the sheet
  printOut: [4.62, 4.8] as const,
  rigOut: [4.7, 4.88] as const,
  pair: [4.74, 4.94] as const, // printed back + cut front, alone, side by side
  aside: [5.02, 5.22] as const, // ...they step off for the electronics
  bench: [5.1, 5.36] as const, // the bare board comes in
  place: [5.38, 5.92] as const, // components, wave by wave
  pulse: [5.9, 6.98] as const, // signals on the copper
  wood: [7.34, 7.5] as const, // the wooden front closes the assembly (it stays wood: the hero wipe is the reveal)
  end: 8.2, // past the technology → hero wipe
  ret: {
    shell_back: [7.04, 7.2], battery_pack: [7.12, 7.24], speaker: [7.14, 7.26], pcb_main: [7.16, 7.32], lcd_module: [7.24, 7.36],
    membranes: [7.28, 7.38], controls: [7.31, 7.42], shell_front: [7.34, 7.5], lens: [7.5, 7.6], screws: [7.56, 7.68],
  } as Record<PartName, readonly [number, number]>,
};
export const printAt = (T: number) => smooth(FAB.job[0], FAB.job[1], T);
export const laserAt = (T: number) => smooth(FAB.job[0], FAB.job[1] - 0.01, T);
export const refineAt = (T: number) => smooth(FAB.refine[0], FAB.refine[1], T);
/** Where the printer and the laser stand, and where the two finished parts wait (world space, camera-facing). */
const STATIONS = {
  print: { pos: [-10.6, -1.2, 0], rot: [0.2, -0.24, 0], pPos: [0, 3.4, 0] },
  laser: { pos: [6.6, -3.4, -1.5], rot: [-1.0, -0.3, 0], pPos: [0, -17.6, -1.5] },
  pairBack: { pos: [-5.7, -0.4, 0], rot: [-0.08, 0.32, 0.02], pPos: [-5.3, 0.5, 0] },
  pairFront: { pos: [5.7, -0.4, 0], rot: [-0.08, -0.32, -0.02], pPos: [5.3, 0.5, 0] },
  offBack: { pos: [-75, -3, 0], rot: [-0.08, 0.6, 0.1], pPos: [-45, 0.5, 0] },
  offFront: { pos: [75, -3, 0], rot: [-0.08, -0.6, -0.1], pPos: [45, 0.5, 0] },
} as const;
export function modeAt(T: number): { a: ModeId; b: ModeId; k: number } {
  let mode: ModeId = 'hero';
  for (const w of WIPES) {
    if (T >= w.at + WIPE_HALF) { mode = w.to; continue; }
    if (T > w.at - WIPE_HALF) return { a: w.from, b: w.to, k: easeIO((T - (w.at - WIPE_HALF)) / (2 * WIPE_HALF)) };
    break;
  }
  return { a: mode, b: mode, k: 0 };
}
function poseAt(T: number, portrait: boolean): Pose {
  let p = { ...POSES.hero };
  const mix = (q: Pose, k: number) => (Object.keys(p) as (keyof Pose)[]).forEach((key) => { p[key] = p[key] + (q[key] - p[key]) * k; });
  for (const w of WIPES) {
    // into the page: straight to the front view, settled before the pencil starts
    const page = w.to === 'pedagogy';
    const k = page ? pageAt(Math.min(T, 1.9)) : smooth(w.at - TURN_HALF, w.at + TURN_HALF, T);
    if (k <= 0) break;
    mix(page ? (portrait ? POSES.pedagogy : PAGE_POSE) : w.at > 7 ? FINAL_POSE : POSES[w.to], k);
  }
  if (portrait) {
    // the printer + laser side by side need more room on a phone: back off a little during the fab
    const fab = smooth(4.0, 4.22, T) * (1 - smooth(5.0, 5.3, T));
    // the console sits at the vertical centre (opening, page, design, finale); only the production
    // stops (machines, then the board on top with the code under it) lift the frame
    const prodK = smooth(3.85, 4.05, T) * (1 - smooth(7.9, 8.6, T));
    p = { ...p, ox: 0, oy: (0.13 - 0.03 * fab) * prodK, dist: p.dist * 1.75 * (1 + 0.14 * fab), yaw: p.yaw * 0.55, pitch: p.pitch - 0.25 };
    mix(PAGE_POSE_P, pageAt(T));
  }
  return p;
}

/**
 * The guided tour's stops on the timeline: opening · education (the page fully written) · design
 * (exploded, dimensioned, the UX marks on) · prototype (the board runs its code) · finished product.
 */
export const STOPS = [0, 1.985, 3.66, 4.6, 6.5, CHAPTERS * 0.9999];
/** Visibility of each stop's sentence (1 education … 4 system, 5 the closing statement), as a function of T. */
export function stepK(i: number, T: number) {
  switch (i) {
    case 0: return 1 - smooth(0.25, 0.6, T);
    case 1: return smooth(1.5, 1.72, T) * (1 - smooth(2.02, 2.2, T));
    case 2: return smooth(2.72, 2.95, T) * (1 - smooth(3.8, 3.95, T));
    case 3: return smooth(4.24, 4.4, T) * (1 - smooth(4.96, 5.08, T));
    case 4: return smooth(5.16, 5.36, T) * (1 - smooth(6.9, 7.05, T));
    default: return smooth(8.5, 8.75, T);
  }
}

export interface FrameState {
  T: number; p: number; mode: { a: ModeId; b: ModeId; k: number }; E: number; lift: number; print: number; refine: number;
  w: number; h: number; time: number; portrait: boolean; printing: boolean;
}

export class Experience {
  renderer: THREE.WebGLRenderer;
  scene = new THREE.Scene();
  camera = new THREE.PerspectiveCamera(30, 1, 0.5, 400);
  model = new ConsoleModel();
  pivot = new THREE.Group();
  modes: RenderModes;
  lcd = new LCD();
  /** The closing shot powers the screen on and plays a little game on it. */
  game = new Game();
  /** Drag to turn the console in the opening and closing shots (with a little inertia). */
  private spin = { yaw: 0, pitch: 0, vy: 0, vp: 0, down: false, id: -1, x: 0, y: 0, touch: false, cursor: '' };
  /** Has the visitor turned the console yet (hides the invitation)? */
  spun = false;
  screen!: THREE.MeshPhysicalMaterial;
  overlay: Overlay;
  canvas: HTMLCanvasElement;
  partCenters = {} as Record<PartName, THREE.Vector3>;
  T = 0;
  p = 0;
  time = 0;
  mouse = new THREE.Vector2();
  smoothMouse = new THREE.Vector2();
  toolpath: LineSegments2;
  printStation = new THREE.Group();
  printHead = new PrintHead();
  laser: LaserRig;
  woodPiece: THREE.Mesh;
  sweepBand: THREE.Mesh;
  sweepB = new THREE.Plane(new THREE.Vector3(0, -1, 0), 1e4);
  fabVis = { print: false, laser: false, wood: false };
  thickness: ThicknessPass;
  bloom: Bloom;
  /** 0 full · 1 no MSAA, lighter transmission · 2 also fewer pixels. Only ever steps down. */
  quality = 0;
  private slow = { ema: 0, n: 0, over: 0, age: 0 };
  clipPlane = new THREE.Plane(new THREE.Vector3(0, -1, 0), 0);
  reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  visible = true;
  w = 1; h = 1;
  last = performance.now();
  ready = false;
  /** Guided mode: the buttons drive T directly (null = T follows the scroll, after the guided tour). */
  override: number | null = null;

  constructor(public stage: HTMLElement, public section: HTMLElement, public scrollTo: (y: number) => void, public openProject: (slug: string) => void) {
    this.canvas = document.createElement('canvas');
    this.canvas.className = 'gl';
    this.canvas.setAttribute('aria-hidden', 'true');
    this.renderer = new THREE.WebGLRenderer({ canvas: this.canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.localClippingEnabled = true;
    this.renderer.transmissionResolutionScale = 1;
    this.scene.add(this.pivot);
    this.pivot.add(this.model.root);
    this.modes = new RenderModes(this.renderer, this.scene, this.model, this.lcd.texture);
    // hero screen: the same dark glass, plus the game as light behind it (off = emissive 0)
    this.screen = new THREE.MeshPhysicalMaterial({
      color: '#121a15', roughness: 0.22, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.03, reflectivity: 0.7, envMapIntensity: 1.6,
      emissive: '#ffffff', emissiveMap: this.game.texture, emissiveIntensity: 0,
    });
    this.modes.mats.hero.lcd = this.screen;

    // part centers (local, unexploded) for pins and labels
    for (const name of PARTS) {
      const box = new THREE.Box3().setFromObject(this.model.parts[name]);
      this.partCenters[name] = box.isEmpty() ? new THREE.Vector3() : box.getCenter(new THREE.Vector3());
    }

    // toolpath preview for the print chapter (unit rectangle, scaled per layer)
    const tg = new LineSegmentsGeometry().setPositions([0, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 1, 1, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 0]);
    const tm = new LineMaterial({ color: 0x0b8a5a, linewidth: 2.2, worldUnits: false });
    tm.toneMapped = false;
    this.modes.lineMats.push(tm);
    this.toolpath = new LineSegments2(tg, tm);
    this.toolpath.visible = false;
    this.modes.clipPlanes.push(this.clipPlane);
    this.thickness = new ThicknessPass(this.renderer, this.model, { back: [this.clipPlane], front: [this.modes.sweepPlane] }, innerWidth < 760);
    this.bloom = new Bloom(this.renderer, MODE_CONFIG.hero.bloom, innerWidth < 760);
    // chapter 03 props. Lights live in the scene (intensity 0 when idle): toggling a light's
    // visibility would recompile every lit material mid-scroll.
    const bed = new THREE.Mesh(new THREE.BoxGeometry(12, 0.3, 7), new THREE.MeshStandardMaterial({ color: '#2c2b27', roughness: 0.62, metalness: 0.2 }));
    bed.position.set(0, -7.85, -0.9);
    this.printStation.add(this.toolpath, this.printHead.root, bed);
    this.laser = new LaserRig(this.modes.lineMats);
    this.woodPiece = new THREE.Mesh(this.model.shellFrontMesh.geometry, woodMaterial([this.sweepB]));
    this.sweepBand = new THREE.Mesh(new THREE.BoxGeometry(9.3, 0.07, 1.7), new THREE.MeshBasicMaterial({ color: '#5dffc0', blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, toneMapped: false }));
    this.sweepBand.visible = false;
    this.woodPiece.add(this.sweepBand);
    this.scene.add(this.printStation, this.laser.root, this.woodPiece, this.printHead.light, this.laser.light);

    this.overlay = new Overlay(this);
    this.stage.prepend(this.canvas);
    this.overlay.mountBackgrounds();

    this.resize();
    addEventListener('resize', () => this.resize());
    addEventListener('pointermove', (e) => this.mouse.set((e.clientX / innerWidth) * 2 - 1, -(e.clientY / innerHeight) * 2 + 1));
    this.bindSpin();
    document.addEventListener('visibilitychange', () => { this.visible = !document.hidden; });

    // compile all modes once so the first wipe never stutters
    for (const m of ['hero', 'design', 'technology', 'pedagogy'] as ModeId[]) {
      this.modes.apply(m, { printing: m === 'technology' });
      this.renderer.compile(this.scene, this.camera);
    }
    this.modes.apply('hero');
    this.ready = true;
    this.loop();
  }

  /** Two 1-second windows in a row under ~45 fps (weak integrated GPUs) drop one quality step; shader-compile hitches are capped. */
  private watchFrameRate(raw: number) {
    const w = this.slow;
    const f = Math.min(raw, 120);
    w.age += f;
    if (w.age < 2000 || this.quality >= 2) return;
    w.ema += f; w.n++;
    if (w.ema < 1000) return;
    const avg = w.ema / w.n;
    w.ema = 0; w.n = 0;
    w.over = avg > 22 ? w.over + 1 : 0;
    if (w.over < 2) return;
    this.quality++;
    w.over = 0; w.age = 1000;
    if (this.quality === 1) this.bloom.setSamples(0);
    this.resize();
  }

  resize() {
    this.w = this.stage.clientWidth || innerWidth;
    this.h = this.stage.clientHeight || innerHeight;
    const mobile = this.w < 760;
    const dpr = Math.min(devicePixelRatio, mobile ? 1.5 : 2) * (this.quality >= 2 ? 0.75 : 1);
    this.renderer.setPixelRatio(dpr);
    this.renderer.setSize(this.w, this.h, false);
    this.canvas.style.width = this.w + 'px';
    this.canvas.style.height = this.h + 'px';
    this.camera.aspect = this.w / this.h;
    this.camera.updateProjectionMatrix();
    this.modes.setResolution(this.w, this.h, dpr);
    this.renderer.transmissionResolutionScale = this.quality >= 2 ? 0.5 : mobile || this.quality >= 1 ? 0.6 : 1;
    this.thickness?.setSize(Math.round(this.w * dpr), Math.round(this.h * dpr));
    this.bloom?.setSize(Math.round(this.w * dpr), Math.round(this.h * dpr));
    this.overlay?.resize();
  }

  get portrait() { return this.w / this.h < 0.82; }

  /** World position of a local point on a part. */
  anchor(part: PartName, local?: THREE.Vector3 | [number, number, number]) {
    const v = local ? (Array.isArray(local) ? new THREE.Vector3(...local) : local.clone()) : this.partCenters[part].clone();
    return this.model.parts[part].localToWorld(v);
  }
  project(v: THREE.Vector3) {
    const p = v.clone().project(this.camera);
    return { x: (p.x * 0.5 + 0.5) * this.w, y: (-p.y * 0.5 + 0.5) * this.h, z: p.z };
  }

  scrollProgress() {
    const r = this.section.getBoundingClientRect();
    const total = r.height - innerHeight;
    return clamp01(-r.top / Math.max(1, total));
  }
  scrollToChapter(c: number) {
    const r = this.section.getBoundingClientRect();
    const top = r.top + scrollY;
    const total = r.height - innerHeight;
    const target = c === 0 ? 0 : (c + 0.5) / CHAPTERS;
    this.scrollTo(top + total * target);
  }

  /** How much the drag applies: the opening and the closing shot only. */
  private spinK(T: number) {
    return T < 1.3 ? 1 - smooth(0.45, 0.95, T) : smooth(8.5, 8.8, T);
  }
  private bindSpin() {
    const c = this.canvas, sp = this.spin;
    c.style.touchAction = 'pan-y'; // vertical swipes still scroll the page; horizontal ones turn the console
    c.addEventListener('pointerdown', (e) => {
      if (this.spinK(this.T) < 0.5 || e.button > 0) return;
      Object.assign(sp, { down: true, id: e.pointerId, x: e.clientX, y: e.clientY, touch: e.pointerType !== 'mouse', vy: 0, vp: 0 });
      c.setPointerCapture(e.pointerId);
    });
    c.addEventListener('pointermove', (e) => {
      if (!sp.down || e.pointerId !== sp.id) return;
      const dx = e.clientX - sp.x, dy = e.clientY - sp.y;
      sp.x = e.clientX; sp.y = e.clientY;
      if (Math.abs(sp.yaw) > 0.6) this.spun = true;
      sp.vy = dx * 0.0095; sp.yaw += sp.vy;
      if (!sp.touch) { sp.vp = dy * 0.006; sp.pitch = Math.max(-0.7, Math.min(0.7, sp.pitch + sp.vp)); }
    });
    const up = (e: PointerEvent) => { if (e.pointerId === sp.id) sp.down = false; };
    c.addEventListener('pointerup', up);
    c.addEventListener('pointercancel', up);
  }
  private updateSpin(T: number) {
    const sp = this.spin, k = this.spinK(T);
    if (!sp.down) {
      sp.yaw += sp.vy; sp.vy *= 0.95; // keeps turning a little after the release
      sp.pitch += sp.vp; sp.vp *= 0.8; sp.pitch *= 0.95; // the tilt settles back upright
      sp.yaw = Math.atan2(Math.sin(sp.yaw), Math.cos(sp.yaw)); // shortest way home when the shot ends
    }
    if (k <= 0.001) { sp.yaw = 0; sp.pitch = 0; sp.vy = 0; sp.vp = 0; }
    const cursor = k > 0.5 ? (sp.down ? 'grabbing' : 'grab') : '';
    if (cursor !== sp.cursor) { sp.cursor = cursor; this.canvas.style.cursor = cursor; }
    return k;
  }

  state(): FrameState {
    const T = this.T;
    return {
      T, p: this.p, mode: modeAt(T), E: explodeAt(T), lift: liftAt(T), print: printAt(T), refine: refineAt(T),
      w: this.w, h: this.h, time: this.time, portrait: this.portrait, printing: T >= FAB.stationAt && T < FAB.end,
    };
  }

  private applyTransforms(s: FrameState) {
    const pose = poseAt(s.T, s.portrait);
    const heroW = s.T < 1.3 ? 1 - smooth(0.6, 1.3, s.T) : smooth(8.3, 8.9, s.T);
    const idle = this.reduced ? 0 : 1;
    this.smoothMouse.lerp(this.mouse, 0.05);
    const sway = idle * (1 - pageAt(s.T)); // the page lies still
    const yaw = pose.yaw + Math.sin(this.time * 0.35) * 0.09 * heroW * idle + this.smoothMouse.x * 0.07 * sway;
    const pitch = pose.pitch + -this.smoothMouse.y * 0.045 * sway;
    this.pivot.rotation.set(pitch, yaw, pose.roll, 'XYZ');
    const sk = this.updateSpin(s.T);
    if (sk > 0 && (this.spin.yaw !== 0 || this.spin.pitch !== 0)) {
      // the drag turns the console around the screen's vertical axis (and tilts on the horizontal one)
      this.pivot.quaternion.premultiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(this.spin.pitch * sk, this.spin.yaw * sk, 0, 'YXZ')));
    }
    this.pivot.position.y = Math.sin(this.time * 0.9) * 0.14 * heroW * idle;

    // the camera first: the board's bench is placed in the camera's frame
    this.camera.position.set(0, 0, pose.dist);
    this.camera.lookAt(0, 0, 0);
    this.camera.setViewOffset(this.w, this.h, -pose.ox * this.w, pose.oy * this.h, this.w, this.h);
    this.camera.updateMatrixWorld();

    // explode with stagger, plus the chapter-03 front lift
    this.pivot.updateMatrixWorld(true);
    const T = s.T;
    const inFab = T > FAB.clear[0] && T < FAB.end;
    const clearK = easeIO(smooth(FAB.clear[0], FAB.clear[1], T));
    const benchK = easeIO(smooth(FAB.bench[0], FAB.bench[1], T));
    for (const name of PARTS) {
      const ex = EXPLODE[name];
      const Ei = explodeAt(s.T - ex.order * 0.022);
      let z = ex.z * Ei;
      if (name === 'lens') z += 2.6 * s.lift;
      if (name === 'controls') z += 2.0 * s.lift;
      if (name === 'lcd_module') z += 1.2 * s.lift;
      if (name === 'shell_front') z += 0.4 * s.lift;
      const g = this.model.parts[name];
      // the exploded layers also fan sideways, so the open stack reads from the blueprint angle
      const fan = ex.z * Ei;
      if (s.portrait) g.position.set(0, z * 0.55, z * 0.6);
      else g.position.set(-fan * 0.7, fan * 0.12, z);
      g.quaternion.identity();
      g.visible = true;
      if (!inFab) continue;
      const r = FAB.ret[name];
      const back = easeIO(smooth(r[0], r[1], T));
      if (name === 'shell_back' && T >= FAB.stationAt) {
        // print bed → beside the cut front → off to the left → into the assembly
        const w = this.path('print', 'pairBack', 'offBack', s.portrait);
        this.blendToWorld(g, w.pos, w.q, 1 - back);
        g.visible = !(T > FAB.aside[1] && T < r[0]); // off stage: gone, not just out of frame
        continue;
      }
      // off the stage in world space (front group up, back group down); the board alone comes back early, to its bench
      const held = name === 'pcb_main' ? Math.max(benchK, back) : back;
      const away = clearK * (1 - held);
      if (away > 0.999) g.visible = false; // waiting off stage
      if (away > 0) {
        const up = ex.z >= -0.5;
        const dir = new THREE.Vector3(up ? 0.25 : 0.3, up ? 1 : -1, 0).multiplyScalar((up ? 34 : 30) * (s.portrait ? 1.9 : 1) * away);
        dir.applyQuaternion(g.parent!.getWorldQuaternion(new THREE.Quaternion()).invert());
        g.position.add(dir);
      }
      if (name === 'pcb_main' && benchK > 0) {
        const b = this.bench(pose, s);
        this.blendToWorld(g, b.pos, b.q, benchK * (1 - back));
      }
    }
    // chapter 05: the bare board gets its parts, chip first, connectors last (a gentle pick-and-place drop)
    const waves = this.model.pcbWaves;
    waves.forEach((g, i) => {
      const t0 = FAB.place[0] + i * ((FAB.place[1] - FAB.place[0] - 0.08) / (waves.length - 1));
      const k = T < FAB.bench[0] || T > FAB.place[1] + 0.05 ? 1 : smooth(t0, t0 + 0.08, T);
      g.visible = k > 0.001;
      g.position.z = 3.4 * (1 - k) * (1 - k);
    });

    this.updateFab(s);
    // shadow follows the explode width (technology mode)
    const sh = this.modes.shadow;
    sh.position.set(0, -12, 0);
    sh.scale.set(13 + s.E * 9, 6 + s.E * 2, 1);
    this.modes.pulseMat.dashOffset -= 0.035;
    this.modes.pulseLines.visible = T > FAB.pulse[0] && T < FAB.pulse[1];
  }

  /** World pose of a fabrication station. */
  private station(kind: keyof typeof STATIONS, portrait: boolean) {
    const st = STATIONS[kind];
    const p = portrait ? st.pPos : st.pos;
    return { pos: new THREE.Vector3(p[0], p[1], p[2]), q: new THREE.Quaternion().setFromEuler(new THREE.Euler(st.rot[0], st.rot[1], st.rot[2], 'YXZ')) };
  }
  /** A finished part's world pose over chapters 04–05: its machine → the pair → off stage. */
  private path(from: keyof typeof STATIONS, pair: keyof typeof STATIONS, off: keyof typeof STATIONS, portrait: boolean, start?: THREE.Vector3) {
    const a = this.station(from, portrait), b = this.station(pair, portrait), c = this.station(off, portrait);
    if (start) a.pos.copy(start);
    const kp = easeIO(smooth(FAB.pair[0], FAB.pair[1], this.T)), ka = easeIO(smooth(FAB.aside[0], FAB.aside[1], this.T));
    a.pos.lerp(b.pos, kp).lerp(c.pos, ka);
    a.q.slerp(b.q, kp).slerp(c.q, ka);
    return a;
  }
  /**
   * Chapters 05–06: where the board lies, framed by the camera (beside the copy on a desktop, between
   * the code and the copy on a phone), tilted back like a board on a desk and turning a little as you read.
   */
  private bench(pose: Pose, s: FrameState) {
    const D = s.portrait ? 60 : 37; // distance from the camera
    const halfH = Math.tan(THREE.MathUtils.degToRad(this.camera.fov / 2)) * D, halfW = halfH * this.camera.aspect;
    const fx = s.portrait ? 0.5 : 0.47, fy = s.portrait ? 0.35 : 0.51; // phone: the board on top, the code under it // desktop: centred, the code card on its right
    const turn = smooth(FAB.place[1], FAB.pulse[1], s.T);
    const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(-0.34, -0.26 + 0.2 * turn, 0.05, 'YXZ'));
    const centre = new THREE.Vector3((fx - (0.5 + pose.ox)) * 2 * halfW, -(fy - (0.5 - pose.oy)) * 2 * halfH, pose.dist - D);
    const local = new THREE.Vector3(0, (BOARD.y0 + BOARD.y1) / 2, LAYOUT.z.pcbTop).applyQuaternion(q);
    return { pos: centre.sub(local), q };
  }
  /** Blend a part (already placed in its parent) toward a world pose. */
  private blendToWorld(g: THREE.Object3D, pos: THREE.Vector3, q: THREE.Quaternion, k: number) {
    if (k <= 0) return;
    const parent = g.parent!;
    const e = easeIO(k);
    g.position.lerp(parent.worldToLocal(pos.clone()), e);
    g.quaternion.slerp(parent.getWorldQuaternion(new THREE.Quaternion()).invert().multiply(q), e);
    g.updateMatrixWorld(true);
  }

  /** Chapters 04–07: printer, laser cutter, and the plywood front's journey to the assembly. */
  private updateFab(s: FrameState) {
    const T = s.T, P = s.portrait ? 1.9 : 1;
    const on = T > FAB.clear[0] && T < FAB.end;
    // ---- printer: slides in from the top, prints, parks, slides out and leaves the part behind
    const pst = this.station('print', s.portrait);
    const pin = easeIO(smooth(FAB.rigIn[0], FAB.rigIn[1], T)), pout = easeIO(smooth(FAB.printOut[0], FAB.printOut[1], T));
    this.printStation.position.copy(pst.pos).add(new THREE.Vector3(0, (26 * (1 - pin) + 30 * pout) * P, 0));
    this.printStation.quaternion.copy(pst.q);
    this.printStation.updateMatrixWorld(true);
    this.fabVis.print = on && T < FAB.printOut[1] + 0.02;
    const y = -7.65 + 15.3 * s.print;
    if (s.printing && s.print < 1) {
      const g = this.model.parts.shell_back;
      this.clipPlane.setFromNormalAndCoplanarPoint(new THREE.Vector3(0, -1, 0).transformDirection(g.matrixWorld), g.localToWorld(new THREE.Vector3(0, y, 0)));
    } else this.clipPlane.set(new THREE.Vector3(0, -1, 0), 1e4);
    this.modes.printUniforms.layer.value = 1 - s.refine;
    this.modes.printUniforms.rough.value = 1 - s.refine;
    if (this.fabVis.print) {
      const [x0, x1] = sliceX(Math.min(y, 7.4));
      const ly = Math.min(y, 7.5);
      const extruding = s.print > 0 && s.print < 1;
      this.toolpath.visible = extruding;
      this.toolpath.position.set(x0, ly, -1.5);
      this.toolpath.scale.set(Math.max(0.01, x1 - x0), 1, 1.45);
      const park = smooth(FAB.job[1], FAB.refine[1], T);
      const sweep = 0.5 + 0.5 * Math.sin(this.time * 5.5);
      const nx = (x0 + 0.25 + (x1 - x0 - 0.5) * sweep) * (1 - park);
      this.printHead.update({ x: nx, y: ly + 0.05 + park * 2.5, z: -0.8, extruding, dir: Math.sign(Math.cos(this.time * 5.5)) || 1, railX: [-6.6, 6.6], time: this.time });
    } else this.printHead.off();
    // ---- laser: slides in from below, cuts, slides away once the part has lifted out
    const lst = this.station('laser', s.portrait);
    const lin = easeIO(smooth(FAB.rigIn[0], FAB.rigIn[1], T)), lout = easeIO(smooth(FAB.rigOut[0], FAB.rigOut[1], T));
    const inOff = new THREE.Vector3(0, -24 * (1 - lin) * P, 0);
    this.laser.root.position.copy(lst.pos).add(inOff).add(new THREE.Vector3(0, -30 * lout * P, 0));
    this.laser.root.quaternion.copy(lst.q);
    this.laser.root.updateMatrixWorld(true);
    this.fabVis.laser = on && T < FAB.rigOut[1];
    if (this.fabVis.laser) this.laser.update(laserAt(T), this.time, (this.h * this.renderer.getPixelRatio()) / (2 * Math.tan(THREE.MathUtils.degToRad(this.camera.fov / 2))));
    else this.laser.off();
    // ---- the wooden front: in the sheet → lifted → beside the printed back → off stage → onto the assembly
    const wp = this.woodPiece;
    const lift = easeIO(smooth(FAB.lift[0], FAB.lift[1], T)), fly = easeIO(smooth(FAB.wood[0], FAB.wood[1], T));
    const lifted = lst.pos.clone().add(inOff).add(new THREE.Vector3(0, 0, 2.4 * lift).applyQuaternion(lst.q));
    const w = this.path('laser', 'pairFront', 'offFront', s.portrait, lifted);
    const tPos = new THREE.Vector3(), tQ = new THREE.Quaternion(), tS = new THREE.Vector3();
    this.model.root.matrixWorld.decompose(tPos, tQ, tS);
    wp.position.lerpVectors(w.pos, tPos, fly);
    wp.quaternion.copy(w.q).slerp(tQ, fly);
    wp.updateMatrixWorld(true);
    this.fabVis.wood = T >= FAB.rigIn[0] && T < FAB.end && !(T > FAB.aside[1] && T < FAB.wood[0]);
    // ---- the glass front stays hidden behind the plywood one for the whole production (B keeps the wood whole)
    const A = this.modes.sweepPlane, up = new THREE.Vector3(0, 1, 0);
    this.sweepBand.visible = false;
    A.set(up, !on || T < FAB.stationAt ? 1e4 : -1e4);
    this.sweepB.set(up, 1e4);
  }
  /** Fabrication props only exist in the technology pass. */
  private fabPass(mode: ModeId) {
    const tech = mode === 'technology';
    this.printStation.visible = tech && this.fabVis.print;
    this.laser.root.visible = tech && this.fabVis.laser;
    this.woodPiece.visible = tech && this.fabVis.wood;
  }

  private loop = () => {
    requestAnimationFrame(this.loop);
    const now = performance.now();
    const raw = now - this.last;
    const dt = Math.min(0.05, raw / 1000);
    this.last = now;
    if (!this.visible) return;
    const rect = this.section.getBoundingClientRect();
    if (rect.bottom < -50 || rect.top > innerHeight + 50) return; // off-screen: don't render
    this.watchFrameRate(raw);
    this.time += dt;
    if (this.override !== null) {
      this.T = Math.min(this.override, CHAPTERS * 0.9999);
      this.p = this.T / CHAPTERS;
    } else {
      this.p = this.scrollProgress();
      this.T = this.p * CHAPTERS * 0.9999;
    }
    const s = this.state();
    this.applyTransforms(s);
    const ch = Math.min(CHAPTERS - 1, Math.floor(s.T));
    this.lcd.draw(LCD_SCREEN[ch], this.time, { print: s.print, lang: getLang() });
    // assembled again: the console powers on and plays itself
    const power = smooth(8.55, 8.7, s.T);
    this.screen.emissiveIntensity = power * 1.1;
    if (power > 0) this.game.update(dt, this.reduced);
    else this.game.reset();
    this.render(s);
    this.overlay.update(s);
  };

  private render(s: FrameState) {
    const r = this.renderer;
    const { a, b, k } = s.mode;
    if (k === 0 && a === 'pedagogy' && pageCoverAt(s.T) >= 0.999) return; // the page hides the model: keep the last frame
    const lit = (m: ModeId) => m === 'hero' || m === 'technology';
    if (lit(a) || (k > 0 && lit(b))) this.thickness.render(this.scene, this.camera, this.model.root.getWorldPosition(new THREE.Vector3()));
    r.setScissorTest(false);
    // one pass per visible mode; the incoming one is scissored to [0, k·w] during a wipe
    const pass = (m: ModeId, scissorW: number | null) => {
      this.modes.apply(m, { printing: s.printing });
      this.fabPass(m);
      if (m === 'hero') { this.bloom.render(this.scene, this.camera, scissorW, this.h); return; }
      if (scissorW !== null) { r.setScissor(0, 0, scissorW, this.h); r.setScissorTest(true); }
      r.render(this.scene, this.camera);
      r.setScissorTest(false);
    };
    pass(k >= 1 ? b : a, null);
    if (k > 0 && k < 1) pass(b, Math.max(1, k * this.w));
  }

  /** Render a still of a given T (used for reduced-motion stills). */
  stillAt(T: number) {
    const keep = this.T;
    this.T = T;
    const s = this.state();
    this.applyTransforms(s);
    this.render({ ...s, mode: { a: modeAt(T).b, b: modeAt(T).b, k: 0 } });
    const url = this.canvas.toDataURL('image/webp', 0.85);
    this.T = keep;
    return url;
  }
}

/** Horizontal slice of the outline at height y → [xmin, xmax] (for the toolpath). */
const OUT = outlinePts(0, 12);
function sliceX(y: number): [number, number] {
  const xs: number[] = [];
  for (let i = 0; i < OUT.length; i++) {
    const a = OUT[i], b = OUT[(i + 1) % OUT.length];
    if ((a.y - y) * (b.y - y) <= 0 && a.y !== b.y) xs.push(a.x + ((y - a.y) / (b.y - a.y)) * (b.x - a.x));
  }
  if (xs.length < 2) return [-4.5, 4.5];
  return [Math.min(...xs), Math.max(...xs)];
}
export { MODE_CONFIG };
