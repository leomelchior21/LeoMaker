/**
 * LM-01 main board: one layout shared by the 3D parts (ConsoleModel), the signal pulses (RenderModes)
 * and the painted top layer (solder mask, copper, gold pads, silkscreen) drawn here on a canvas.
 * Units are the console's (1 = 10 mm), board-local x right / y up.
 */
import * as THREE from 'three';

export const BOARD = { x0: -3.95, y0: -4.45, x1: 3.95, y1: 7.0, holes: [[-3.75, 6.75], [3.75, 6.75]] as [number, number][] };
const SOC = { x: 0.45, y: 0.45 };

export type PartKind = 'qfp' | 'soic' | 'sot' | 'chip' | 'xtal' | 'fpc' | 'jst';
/** w × h is the body; rot 90 turns two-terminal parts and SOICs. */
export interface Part { kind: PartKind; ref: string; x: number; y: number; w: number; h: number; rot?: 0 | 90; pins?: number }
export const PARTS_PCB: Part[] = [
  { kind: 'qfp', ref: 'U1', x: SOC.x, y: SOC.y, w: 1.25, h: 1.25, pins: 12 },
  { kind: 'soic', ref: 'U2', x: -1.95, y: 0.55, w: 0.62, h: 0.42, pins: 4 },
  { kind: 'soic', ref: 'U4', x: 2.35, y: -3.1, w: 0.62, h: 0.42, pins: 4 },
  { kind: 'sot', ref: 'U3', x: 2.55, y: 0.55, w: 0.34, h: 0.2 },
  { kind: 'xtal', ref: 'Y1', x: -1.05, y: 1.75, w: 0.62, h: 0.26 },
  { kind: 'fpc', ref: 'J1', x: 0, y: 6.45, w: 2.5, h: 0.42 },
  { kind: 'jst', ref: 'J2', x: -2.95, y: -3.75, w: 0.7, h: 0.42 },
  // decoupling around the SoC, then pull-ups by the buttons
  { kind: 'chip', ref: 'C1', x: -0.72, y: 0.95, w: 0.24, h: 0.13, rot: 90 },
  { kind: 'chip', ref: 'C2', x: 1.62, y: 0.95, w: 0.24, h: 0.13, rot: 90 },
  { kind: 'chip', ref: 'C3', x: 1.62, y: -0.05, w: 0.24, h: 0.13, rot: 90 },
  { kind: 'chip', ref: 'C4', x: -0.72, y: -0.05, w: 0.24, h: 0.13, rot: 90 },
  { kind: 'chip', ref: 'C5', x: 2.55, y: 1.05, w: 0.24, h: 0.13 },
  { kind: 'chip', ref: 'C6', x: 3.35, y: 0.55, w: 0.24, h: 0.13, rot: 90 },
  { kind: 'chip', ref: 'C7', x: -1.95, y: 1.15, w: 0.24, h: 0.13 },
  { kind: 'chip', ref: 'C8', x: 2.35, y: -2.5, w: 0.24, h: 0.13 },
  { kind: 'chip', ref: 'R1', x: -1.25, y: -2.95, w: 0.24, h: 0.13 },
  { kind: 'chip', ref: 'R2', x: 0.9, y: -2.85, w: 0.24, h: 0.13 },
  { kind: 'chip', ref: 'R3', x: 3.35, y: -1.95, w: 0.24, h: 0.13, rot: 90 },
  { kind: 'chip', ref: 'R4', x: -0.25, y: -3.4, w: 0.24, h: 0.13 },
  { kind: 'chip', ref: 'R5', x: -3.35, y: 0.55, w: 0.24, h: 0.13, rot: 90 },
  { kind: 'chip', ref: 'R6', x: 0.95, y: 1.75, w: 0.24, h: 0.13 },
];
/** Button contacts (gold, interdigitated) under the silicone membranes. */
export const CONTACTS = {
  dpad: { x: -2.45, y: -1.55 },
  round: [{ x: 3.0, y: -1.0, r: 0.4, ref: 'A' }, { x: 1.72, y: -1.72, r: 0.4, ref: 'B' }],
  pill: [{ x: 0.7, y: -4.05, ref: 'START' }, { x: -0.6, y: -4.05, ref: 'SELECT' }],
};

// ---------- routing ----------
type P = [number, number];
const L = SOC.x - 0.76, R = SOC.x + 0.76, B = SOC.y - 0.76, Tp = SOC.y + 0.76; // just outside the SoC pins
const ROUTES: P[][] = [
  // inputs: D-pad (4), A, B, start, select
  [[L, 0.3], [-1.05, 0.3], [-1.05, -1.05], [-1.35, -1.55]],
  [[L, 0.05], [-0.85, 0.05], [-0.85, -2.85], [-2.45, -2.85], [-2.45, -2.4]],
  [[-2.45, -0.7], [-2.45, -0.15], [-1.55, -0.15], [-1.55, 0.15]],
  [[-3.35, -1.55], [-3.55, -1.55], [-3.55, 0.2]],
  [[R, 0.0], [2.35, 0.0], [2.65, -0.55]],
  [[SOC.x + 0.3, B], [SOC.x + 0.3, -1.1], [1.4, -1.45]],
  [[SOC.x, B], [SOC.x, -2.4], [0.7, -2.6], [0.7, -3.75]],
  [[SOC.x - 0.3, B], [SOC.x - 0.3, -2.3], [-0.6, -2.65], [-0.6, -3.75]],
  // display bus to J1 (eight lines)
  ...Array.from({ length: 8 }, (_, i): P[] => {
    const x = SOC.x - 0.49 + i * 0.14, xe = -0.6 + i * 0.17;
    return [[x, Tp], [x, 2.25 + Math.abs(i - 3.5) * 0.06], [xe, 2.95 + Math.abs(i - 3.5) * 0.06], [xe, 6.2]];
  }),
  // flash, crystal, audio, power
  [[L, 0.6], [-1.6, 0.6]],
  [[L, 0.8], [-0.95, 0.8], [-0.95, 1.6]],
  [[SOC.x + 0.2, B], [SOC.x + 0.2, -1.9], [1.95, -2.75], [1.95, -3.05]],
  [[2.8, -3.1], [3.6, -3.1], [3.6, -4.2]],
  [[2.4, 0.55], [1.9, 0.55], [R, 0.55]],
  [[2.75, 0.55], [3.35, 0.9], [3.35, 5.6], [1.4, 6.45]],
  [[-2.95, -3.5], [-3.6, -2.85], [-3.6, -2.2]],
  [[-2.55, -3.75], [-1.6, -3.75], [-1.6, -3.1], [2.0, -3.1]],
  [[-3.35, 0.8], [-3.35, 5.6], [-1.4, 6.45]],
];
/** Cut every corner at 45°, like a router would. */
function chamfer(path: P[], c = 0.16): P[] {
  const out: P[] = [path[0]];
  for (let i = 1; i < path.length - 1; i++) {
    const [ax, ay] = path[i - 1], [bx, by] = path[i], [cx, cy] = path[i + 1];
    const l1 = Math.hypot(bx - ax, by - ay), l2 = Math.hypot(cx - bx, cy - by);
    const k = Math.min(c, l1 / 2, l2 / 2);
    out.push([bx + ((ax - bx) / l1) * k, by + ((ay - by) / l1) * k], [bx + ((cx - bx) / l2) * k, by + ((cy - by) / l2) * k]);
  }
  out.push(path[path.length - 1]);
  return out;
}
export const TRACES: P[][] = ROUTES.map((r) => chamfer(r));

// ---------- the painted top layer ----------
export function pcbTexture(): THREE.CanvasTexture {
  const PX = 130; // pixels per unit
  const W = Math.round((BOARD.x1 - BOARD.x0) * PX), H = Math.round((BOARD.y1 - BOARD.y0) * PX);
  const cv = document.createElement('canvas');
  cv.width = W; cv.height = H;
  const c = cv.getContext('2d')!;
  const X = (x: number) => (x - BOARD.x0) * PX, Y = (y: number) => (BOARD.y1 - y) * PX;
  const MASK = '#0d3527', POUR = '#11442f', TRACE = '#1f6c4d', GOLD = '#d2ad57', SILK = 'rgba(232, 240, 233, 0.9)';

  // solder mask with a little sheen, then a copper pour (lighter under the mask) with clearance around traces
  c.fillStyle = MASK; c.fillRect(0, 0, W, H);
  c.fillStyle = POUR; c.fillRect(X(BOARD.x0 + 0.18), Y(BOARD.y1 - 0.18), (BOARD.x1 - BOARD.x0 - 0.36) * PX, (BOARD.y1 - BOARD.y0 - 0.36) * PX);
  const sheen = c.createLinearGradient(0, 0, W, H);
  sheen.addColorStop(0, 'rgba(255,255,255,0.05)'); sheen.addColorStop(0.5, 'rgba(255,255,255,0)'); sheen.addColorStop(1, 'rgba(0,0,0,0.12)');
  c.fillStyle = sheen; c.fillRect(0, 0, W, H);
  c.lineCap = 'round'; c.lineJoin = 'round';
  const stroke = (path: P[], width: number, color: string) => {
    c.strokeStyle = color; c.lineWidth = width * PX;
    c.beginPath(); path.forEach(([x, y], i) => (i ? c.lineTo(X(x), Y(y)) : c.moveTo(X(x), Y(y)))); c.stroke();
  };
  for (const t of TRACES) stroke(t, 0.2, MASK); // clearance
  // keep-outs around parts and contacts
  c.fillStyle = MASK;
  for (const p of PARTS_PCB) {
    const [w, h] = p.rot === 90 ? [p.h, p.w] : [p.w, p.h];
    c.fillRect(X(p.x - w / 2 - 0.12), Y(p.y + h / 2 + 0.12), (w + 0.24) * PX, (h + 0.24) * PX);
  }
  const disk = (x: number, y: number, r: number, color: string) => { c.fillStyle = color; c.beginPath(); c.arc(X(x), Y(y), r * PX, 0, Math.PI * 2); c.fill(); };
  disk(CONTACTS.dpad.x, CONTACTS.dpad.y, 1.15, MASK);
  for (const r of CONTACTS.round) disk(r.x, r.y, r.r + 0.14, MASK);
  for (const t of TRACES) stroke(t, 0.075, TRACE);

  // vias where routes change layer (every other bend)
  const via = (x: number, y: number) => { disk(x, y, 0.07, GOLD); disk(x, y, 0.032, '#05140e'); };
  TRACES.forEach((t, i) => { if (i % 3 === 0 && t.length > 3) via(t[2][0], t[2][1]); });
  for (let y = -3.4; y < 6.0; y += 0.75) { via(BOARD.x0 + 0.17, y); via(BOARD.x1 - 0.17, y); } // ground stitching along the edges

  // pads under every part (gold, ENIG), slightly bigger than the leads
  c.fillStyle = GOLD;
  const rect = (x: number, y: number, w: number, h: number) => c.fillRect(X(x - w / 2), Y(y + h / 2), w * PX, h * PX);
  for (const p of PARTS_PCB) {
    const n = p.pins ?? 0;
    if (p.kind === 'qfp') {
      const pitch = p.w / (n + 1);
      for (let i = 0; i < n; i++) {
        const o = -p.w / 2 + pitch * (i + 1);
        rect(p.x + o, p.y + p.h / 2 + 0.11, 0.045, 0.18); rect(p.x + o, p.y - p.h / 2 - 0.11, 0.045, 0.18);
        rect(p.x - p.w / 2 - 0.11, p.y + o, 0.18, 0.045); rect(p.x + p.w / 2 + 0.11, p.y + o, 0.18, 0.045);
      }
      rect(p.x, p.y, p.w * 0.55, p.h * 0.55); // thermal pad
    } else if (p.kind === 'soic') {
      for (let i = 0; i < n; i++) { const o = -p.w / 2 + (p.w / n) * (i + 0.5); rect(p.x + o, p.y + p.h / 2 + 0.1, 0.07, 0.16); rect(p.x + o, p.y - p.h / 2 - 0.1, 0.07, 0.16); }
    } else if (p.kind === 'sot') {
      [-0.1, 0, 0.1].forEach((o) => rect(p.x + o, p.y - p.h / 2 - 0.08, 0.06, 0.1)); [-0.1, 0.1].forEach((o) => rect(p.x + o, p.y + p.h / 2 + 0.08, 0.06, 0.1));
    } else if (p.kind === 'chip') {
      const v = p.rot === 90;
      const d = p.w / 2;
      rect(p.x + (v ? 0 : -d), p.y + (v ? -d : 0), v ? 0.15 : 0.1, v ? 0.1 : 0.15); rect(p.x + (v ? 0 : d), p.y + (v ? d : 0), v ? 0.15 : 0.1, v ? 0.1 : 0.15);
    } else if (p.kind === 'xtal') { rect(p.x - p.w / 2 + 0.06, p.y, 0.12, 0.22); rect(p.x + p.w / 2 - 0.06, p.y, 0.12, 0.22); }
    else if (p.kind === 'fpc') { for (let i = 0; i < 16; i++) rect(p.x - 1.05 + i * 0.14, p.y - p.h / 2 - 0.08, 0.06, 0.16); }
    else if (p.kind === 'jst') { rect(p.x - 0.12, p.y + 0.3, 0.12, 0.18); rect(p.x + 0.12, p.y + 0.3, 0.12, 0.18); }
  }
  // test points and mounting holes (plated)
  for (const [x, y] of [[3.45, 2.6], [3.45, 3.1], [-3.45, 2.6]] as P[]) disk(x, y, 0.1, GOLD);
  for (const [x, y] of BOARD.holes) { disk(x, y, 0.42, GOLD); disk(x, y, 0.3, '#06100c'); }

  // button contacts: interleaved gold combs (a press bridges the two)
  const combDisk = (x: number, y: number, r: number) => {
    disk(x, y, r, GOLD);
    c.strokeStyle = MASK; c.lineWidth = 0.035 * PX;
    for (let k = 1; k <= 3; k++) { c.beginPath(); c.arc(X(x), Y(y), r * (k / 3.6) * PX, 0.25, Math.PI * 2 - 0.25); c.stroke(); }
    c.beginPath(); c.moveTo(X(x), Y(y)); c.lineTo(X(x + r), Y(y)); c.stroke();
  };
  const d = CONTACTS.dpad;
  for (const [dx, dy] of [[0, 0.68], [0, -0.68], [0.68, 0], [-0.68, 0]]) combDisk(d.x + dx, d.y + dy, 0.27);
  for (const r of CONTACTS.round) combDisk(r.x, r.y, r.r * 0.85);
  for (const p of CONTACTS.pill) {
    c.fillStyle = GOLD;
    c.save(); c.translate(X(p.x), Y(p.y)); c.rotate(-0.45);
    c.beginPath(); c.roundRect(-0.45 * PX, -0.15 * PX, 0.9 * PX, 0.3 * PX, 0.15 * PX); c.fill();
    c.strokeStyle = MASK; c.lineWidth = 0.03 * PX;
    for (let k = -3; k <= 3; k++) { c.beginPath(); c.moveTo(k * 0.11 * PX, -0.13 * PX); c.lineTo(k * 0.11 * PX, 0.13 * PX); c.stroke(); }
    c.restore();
  }

  // silkscreen: outlines, pin-1 marks, designators, the board name
  c.strokeStyle = SILK; c.fillStyle = SILK; c.lineWidth = 0.022 * PX;
  const font = (u: number, weight = 600) => (c.font = `${weight} ${u * PX}px "Helvetica Neue", Helvetica, Arial, sans-serif`);
  for (const p of PARTS_PCB) {
    const [w, h] = p.rot === 90 ? [p.h, p.w] : [p.w, p.h];
    const m = p.kind === 'chip' ? 0.1 : p.kind === 'qfp' ? 0.26 : 0.18;
    c.strokeRect(X(p.x - w / 2 - m), Y(p.y + h / 2 + m), (w + m * 2) * PX, (h + m * 2) * PX);
    if (p.kind === 'qfp' || p.kind === 'soic' || p.kind === 'sot') disk(p.x - w / 2 - m - 0.07, p.y + h / 2 + m + 0.07, 0.035, SILK);
    font(0.15);
    c.fillText(p.ref, X(p.x + w / 2 + m + 0.04), Y(p.y + h / 2 + m - 0.04) + 0.15 * PX * 0.8);
  }
  c.beginPath(); c.arc(X(d.x), Y(d.y), 1.08 * PX, 0, Math.PI * 2); c.stroke();
  for (const r of CONTACTS.round) { c.beginPath(); c.arc(X(r.x), Y(r.y), (r.r + 0.08) * PX, 0, Math.PI * 2); c.stroke(); font(0.2, 700); c.fillText(r.ref, X(r.x + r.r + 0.14), Y(r.y - r.r)); }
  font(0.13); for (const p of CONTACTS.pill) c.fillText(p.ref, X(p.x - 0.4), Y(p.y + 0.32));
  font(0.13); c.fillText('SW1', X(d.x - 1.15), Y(d.y + 1.0));
  // board name block (shows when the display is lifted)
  font(0.62, 700); c.fillText('LM-01', X(-3.45), Y(4.55));
  font(0.17, 500); c.fillText('MAIN BOARD · REV 04', X(-3.42), Y(4.12));
  c.fillText('SÃO PAULO · 2026', X(-3.42), Y(3.86));
  c.strokeRect(X(-3.55), Y(5.25), 2.55 * PX, 1.55 * PX);
  font(0.13, 500); c.fillText('+3V3', X(3.12), Y(2.85)); c.fillText('GND', X(3.12), Y(3.35)); c.fillText('TX', X(-3.75), Y(2.85));
  c.fillText('BATT +', X(-3.6), Y(-3.15));
  // edge: a fine lighter line where the mask meets the board edge
  c.strokeStyle = 'rgba(160, 220, 190, 0.25)'; c.lineWidth = 0.03 * PX;
  c.strokeRect(1, 1, W - 2, H - 2);

  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  // ExtrudeGeometry caps take UVs straight from x, y: map the board rectangle onto 0..1
  tex.repeat.set(1 / (BOARD.x1 - BOARD.x0), 1 / (BOARD.y1 - BOARD.y0));
  tex.offset.set(-BOARD.x0 / (BOARD.x1 - BOARD.x0), -BOARD.y0 / (BOARD.y1 - BOARD.y0));
  tex.wrapS = tex.wrapT = THREE.ClampToEdgeWrapping;
  return tex;
}
