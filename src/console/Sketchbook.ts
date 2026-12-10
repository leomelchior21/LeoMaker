/**
 * Chapter 06 — the console becomes a page: a pencil drawing traced over the front view, then notes,
 * questions and math written around it by a single-stroke pen font that draws itself with the scroll.
 *
 * Everything is laid out in the console's own units (1 = 10 mm, x right, y up, origin at the centre of the
 * front face) and mapped to the screen through the projection of the front face. So while the 3D still turns
 * the drawing sticks to it, and on any screen the notes keep their place around the drawing.
 */
import type { Experience, FrameState } from './Experience';
import { clamp01, pageCoverAt, smooth } from './Experience';
import { DIM, LAYOUT, faceHoles, outlinePts } from './ConsoleModel';
import { PEN_FONT } from '../content/penFont';
import { t } from '../content/copy';

const NS = 'http://www.w3.org/2000/svg';
type P2 = { x: number; y: number };
type Txt = { en: string; pt: string };
const L = (en: string, pt: string): Txt => ({ en, pt });

function el<K extends keyof SVGElementTagNameMap>(tag: K, attrs: Record<string, string | number>, parent: Element) {
  const e = document.createElementNS(NS, tag);
  for (const k in attrs) e.setAttribute(k, String(attrs[k]));
  parent.appendChild(e);
  return e as SVGElementTagNameMap[K];
}
function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let r = Math.imul(a ^ (a >>> 15), 1 | a);
    r = (r + Math.imul(r ^ (r >>> 7), 61 | r)) ^ r;
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
  };
}
const win = (T: number, w: [number, number]) => clamp01((T - w[0]) / (w[1] - w[0]));

// ---------- the timeline of the page ----------
export const PAGE = {
  pencil: [1.34, 1.56] as [number, number],
  cover: [1.44, 1.56] as [number, number], // keep in step with pageCoverAt in Experience.ts
  out: [2, 2.2] as [number, number],
  freeze: 1.95, // after this the camera turns to the blueprint: the page stays where it was
};

// ---------- pen text ----------
interface Stroke { path: SVGPathElement; a: number; len: number; shown: number }
interface PenText { g: SVGGElement; strokes: Stroke[]; total: number; width: number; last: number }

/** Lays a string out in font units (y down) with a little hand jitter, one SVG path per pen stroke. */
function penText(str: string, parent: Element, seed: number, cls: string): PenText {
  const g = el('g', { class: `pen ${cls}` }, parent);
  const r = rng(seed);
  const strokes: Stroke[] = [];
  let total = 0, width = 0;
  str.split('\n').forEach((line, li) => {
    let x = 0;
    const y0 = li * 1250;
    for (const ch of line) {
      const gl = PEN_FONT[ch] || PEN_FONT['?'];
      const [adv, data] = gl;
      const dy = (r() - 0.5) * 34, rot = (r() - 0.5) * 0.06, cx = x + adv / 2, cy = y0 - 280;
      const c = Math.cos(rot), s = Math.sin(rot);
      if (data) {
        for (const part of data.split(';')) {
          const n = part.split(' ').map(Number);
          let d = '', len = 0, px = 0, py = 0;
          for (let i = 0; i < n.length; i += 2) {
            const lx = x + n[i] - cx, ly = y0 + n[i + 1] - cy;
            const X = cx + lx * c - ly * s, Y = cy + lx * s + ly * c + dy;
            if (i) len += Math.hypot(X - px, Y - py);
            d += (i ? 'L' : 'M') + X.toFixed(0) + ' ' + Y.toFixed(0);
            px = X; py = Y;
          }
          const path = el('path', { d, pathLength: 1 }, g);
          path.style.opacity = '0';
          strokes.push({ path, a: total, len: Math.max(len, 1), shown: -1 });
          total += Math.max(len, 1);
        }
      }
      x += adv + (r() - 0.5) * 30;
    }
    width = Math.max(width, x);
  });
  return { g, strokes, total, width, last: -1 };
}
/** Width of a string in font units (without the hand jitter). */
function advance(str: string) {
  let w = 0;
  for (const ch of str) w += (PEN_FONT[ch] || PEN_FONT['?'])[0];
  return w;
}
/** Reveal the first `p` of the pen path (stroke by stroke, at a steady pen speed). */
function reveal(pt: PenText, p: number) {
  if (Math.abs(p - pt.last) < 1e-4) return;
  pt.last = p;
  const L = p * pt.total;
  for (const s of pt.strokes) {
    const k = clamp01((L - s.a) / s.len);
    const q = Math.round(k * 200) / 200;
    if (q === s.shown) continue;
    s.shown = q;
    s.path.style.opacity = q > 0 ? '1' : '0';
    s.path.style.strokeDashoffset = String(1 - q);
  }
}

// ---------- page content ----------
/** [x, y, size] in console units: baseline start of the first line, em size. null = not on this layout. */
type At = [number, number, number] | null;
interface NoteDef { id: string; txt: Txt; desk: At; port: At; w: [number, number]; wp?: [number, number]; rot?: number; red?: boolean; strike?: number; pc?: boolean } // pc: on phones, x is the centre of the line
interface ArrowDef { from: string; fromEnd?: boolean; to: [number, number]; w: [number, number]; bend?: number; red?: boolean; desk?: boolean; port?: boolean }

/**
 * Desktop: the top-left corner stays clear for the stop's title and the button; the notes run down the
 * left column below it and down the right column, with the idea boxed in red at the bottom right.
 */
const NOTES: NoteDef[] = [
  { id: 'title', txt: L('LM-01 — sketch #4', 'LM-01 — esboço #4'), desk: [6.6, 9.0, 1.15], port: null, w: [1.52, 1.6] },
  { id: 'promise', txt: L('a plastic box  a promise to a hand', 'caixa de plástico  promessa a uma mão'), desk: null, port: null, w: [1.6, 1.69], strike: 13 },
  { id: 'who', txt: L('who is it for?', 'para quem é?'), desk: [6.6, 6.6, 1.0], port: null, w: [1.62, 1.68] },
  { id: 'whoP', txt: L('who is it for?', 'para quem é?'), desk: null, port: [-0.4, 10.9, 1.45], w: [1.64, 1.71], pc: true },
  { id: 'who2', txt: L('→ someone building their first one', '→ alguém montando o primeiro'), desk: [7.0, 5.4, 0.8], port: null, w: [1.67, 1.72] },
  { id: 'light', txt: L('how does a number become light?', 'como um número vira luz?'), desk: [-20.4, -0.3, 0.95], port: null, w: [1.7, 1.76] },
  { id: 'px1', txt: L('128 × 128 px · 60 fps', '128 × 128 px · 60 fps'), desk: [-19.8, -1.6, 0.8], port: null, w: [1.77, 1.81], wp: [1.855, 1.875] },
  { id: 'px2', txt: L('1 frame = 1000 / 60 = 16.7 ms', '1 quadro = 1000 / 60 = 16,7 ms'), desk: [-19.8, -2.8, 0.8], port: null, w: [1.8, 1.84], wp: [1.87, 1.89] },
  { id: 'brain', txt: L('why does it\nneed a “brain”?', 'por que precisa\nde um “cérebro”?'), desk: [6.6, 2.6, 0.85], port: null, w: [1.72, 1.77] },
  { id: 'fitts', txt: L('T = a + b · log2(1 + D/W)', 'T = a + b · log2(1 + D/W)'), desk: [-20.4, -4.9, 1.05], port: null, w: [1.8, 1.86] },
  { id: 'fitts2', txt: L('bigger target → faster thumb', 'alvo maior → polegar mais rápido'), desk: [-19.8, -6.2, 0.8], port: null, w: [1.85, 1.89] },
  { id: 'press', txt: L('what happens\nif I press it?', 'o que acontece\nse eu apertar?'), desk: [6.6, -1.6, 0.85], port: null, w: [1.82, 1.87] },
  { id: 'pressP', txt: L('what if I\npress it?', 'e se eu\napertar?'), desk: null, port: null, w: [1.82, 1.87] },
  { id: 'power', txt: L('2 × AA = 3 V   P = 3 V × 0.1 A = 0.3 W', '2 × AA = 3 V   P = 3 V × 0,1 A = 0,3 W'), desk: null, port: null, w: [1.86, 1.91] },
  { id: 'idea', txt: L('idea: a clear shell\n→ see inside!', 'ideia: casco transparente\n→ ver por dentro!'), desk: [7.4, -5.4, 1.05], port: [0.75, -10.1, 1.15], w: [1.88, 1.93], wp: [1.8, 1.9], red: true, pc: true },
  { id: 'loop1', txt: L('observe → question → take apart', 'observar → perguntar → desmontar'), desk: [-20.4, -8.3, 0.9], port: null, w: [1.89, 1.94] },
  { id: 'loop2', txt: L('→ build → test → explain', '→ construir → testar → explicar'), desk: [-19.8, -9.6, 0.9], port: null, w: [1.92, 1.96] },
];
const ARROWS: ArrowDef[] = [
  { from: 'light', fromEnd: true, to: [-1.2, 4.2], w: [1.76, 1.785], bend: -0.25 },
  { from: 'brain', to: [1.25, 0.9], w: [1.77, 1.795], bend: 0.3 },
  { from: 'fitts2', fromEnd: true, to: [-3.9, -1.7], w: [1.885, 1.905], bend: 0.22 },
  { from: 'press', to: [3.6, -1.2], w: [1.87, 1.89], bend: -0.3 },
  { from: 'pressP', to: [3.55, -1.35], w: [1.87, 1.89], bend: -0.3 },
  { from: 'whoP', fromEnd: true, to: [2.2, 5.6], w: [1.71, 1.74], bend: -0.45 },
];

// ---------- the sketchbook ----------
export class Sketchbook {
  page: HTMLElement;
  svg: SVGSVGElement;
  private aff = { ox: 0, oy: 0, ax: 0, ay: 0, bx: 0, by: 0 };
  private hasAff = false;
  private notes = new Map<string, { def: NoteDef; pt: PenText; at: At }>();
  private arrows: { def: ArrowDef; path: SVGPathElement; head: SVGPathElement }[] = [];
  private pencil: { pts: { x: number; y: number }[]; w: [number, number]; paths: SVGPathElement[]; closed: boolean; jit: number[] }[] = [];
  private extra: Record<string, SVGPathElement> = {};
  private ring: SVGGElement;
  private portrait: boolean | null = null;
  private dims: { t90: PenText; t150: PenText };

  constructor(layer: HTMLElement, private x: Experience) {
    this.page = document.createElement('div');
    this.page.className = 'page';
    this.page.setAttribute('aria-hidden', 'true');
    layer.prepend(this.page);
    this.svg = el('svg', { class: 'page-ink' }, this.page) as SVGSVGElement;
    this.ring = el('g', { class: 'ring' }, this.svg);
    this.buildPencil();
    this.dims = { t90: penText('90', this.svg, 90, 'pencil-t'), t150: penText('150', this.svg, 150, 'pencil-t') };
    NOTES.forEach((def, i) => this.notes.set(def.id, { def, pt: penText(t(def.txt), this.svg, 11 + i * 7, def.red ? `red${def.id === 'idea' ? ' idea' : ''}` : 'ink'), at: null }));
    for (const def of ARROWS) {
      const g = el('g', { class: def.red ? 'pen red' : 'pen ink' }, this.svg);
      this.arrows.push({ def, path: el('path', { pathLength: 1 }, g), head: el('path', {}, g) });
    }
    const mk = (k: string, cls: string) => (this.extra[k] = el('path', { class: cls, pathLength: 1 }, this.svg));
    mk('underline', 'pen ink stroke'); mk('strike', 'pen red stroke'); mk('circle', 'pen red stroke'); mk('star', 'pen red stroke');
    mk('loop', 'pen red stroke'); mk('loopHead', 'pen red stroke'); mk('ideaBox', 'pen red stroke idea');
    mk('chip', 'pencil hidden-line');
  }

  private buildPencil() {
    const r = rng(7);
    const loop = (pts: P2[], w: [number, number], closed = true, passes = 2) => {
      const paths = Array.from({ length: passes }, (_, i) => el('path', { class: i ? 'pencil soft' : 'pencil', pathLength: 1 }, this.svg));
      this.pencil.push({ pts, w, paths, closed, jit: pts.map(() => (r() - 0.5) * 2) });
    };
    // construction lines first, as a designer would block the shape in
    const { HX, HY } = DIM;
    const ext = 1.6;
    for (const [a, b] of [[[-HX - ext, HY], [HX + ext, HY]], [[-HX - ext, -HY], [HX + ext, -HY]], [[-HX, HY + ext], [-HX, -HY - ext]], [[HX, HY + ext], [HX, -HY - ext]]] as [number, number][][]) {
      const paths = [el('path', { class: 'pencil guide', pathLength: 1 }, this.svg)];
      this.pencil.push({ pts: [{ x: a[0], y: a[1] }, { x: b[0], y: b[1] }], w: [1.34, 1.4], paths, closed: false, jit: [0, 0] });
    }
    const center = [el('path', { class: 'pencil guide center', pathLength: 1 }, this.svg)];
    this.pencil.push({ pts: [{ x: 0, y: HY + 1.0 }, { x: 0, y: -HY - 1.0 }], w: [1.36, 1.42], paths: center, closed: false, jit: [0, 0] });
    loop(outlinePts(0, 8), [1.36, 1.46]);
    const holes = faceHoles();
    loop(holes[0], [1.42, 1.47]);
    const W = LAYOUT.window;
    loop([{ x: W.x0, y: W.y0 }, { x: W.x1, y: W.y0 }, { x: W.x1, y: W.y1 }, { x: W.x0, y: W.y1 }], [1.44, 1.49]);
    loop(holes[1], [1.46, 1.5]);
    loop(holes[2], [1.48, 1.51]);
    loop(holes[3], [1.49, 1.52]);
    loop(holes[4], [1.5, 1.53], true, 1);
    loop(holes[5], [1.505, 1.535], true, 1);
    holes.slice(6).forEach((h, i) => loop(h, [1.51 + i * 0.006, 1.525 + i * 0.006], true, 1));
    // dimension lines
    const dim = (pts: P2[], w: [number, number]) => {
      const paths = [el('path', { class: 'pencil dim', pathLength: 1 }, this.svg)];
      this.pencil.push({ pts, w, paths, closed: false, jit: pts.map(() => 0) });
    };
    const yD = HY + 1.2, xD = HX + 1.2;
    dim([{ x: -HX, y: HY + 0.3 }, { x: -HX, y: yD + 0.5 }], [1.54, 1.56]);
    dim([{ x: HX, y: HY + 0.3 }, { x: HX, y: yD + 0.5 }], [1.54, 1.56]);
    dim([{ x: -HX, y: yD }, { x: HX, y: yD }], [1.55, 1.58]);
    dim([{ x: HX + 0.3, y: HY }, { x: xD + 0.5, y: HY }], [1.56, 1.58]);
    dim([{ x: HX + 0.3, y: -HY }, { x: xD + 0.5, y: -HY }], [1.56, 1.58]);
    dim([{ x: xD, y: HY }, { x: xD, y: -HY }], [1.57, 1.6]);
    for (const [cx, cy] of [[-HX, yD], [HX, yD], [xD, HY], [xD, -HY]]) dim([{ x: cx - 0.3, y: cy - 0.3 }, { x: cx + 0.3, y: cy + 0.3 }], [1.58, 1.59]);
  }

  // ---------- mapping: console units → screen ----------
  private S(x: number, y: number): P2 {
    const A = this.aff;
    return { x: A.ox + A.ax * x + A.bx * y, y: A.oy + A.ay * x + A.by * y };
  }
  private updateAffine(s: FrameState) {
    if (this.hasAff && s.T > PAGE.freeze) return;
    const z = LAYOUT.z.faceFront + 0.03;
    const P = (x: number, y: number) => this.x.project(this.x.anchor('shell_front', [x, y, z]));
    const o = P(0, 0), a = P(1, 0), b = P(0, 1);
    this.aff = { ox: o.x, oy: o.y, ax: a.x - o.x, ay: a.y - o.y, bx: b.x - o.x, by: b.y - o.y };
    this.hasAff = true;
  }
  /** SVG matrix for text: em size f (console units), rotation rot (radians, in the page plane). */
  private textMatrix(x: number, y: number, f: number, rot = 0) {
    const A = this.aff, k = f / 1000;
    const c = Math.cos(rot), s = Math.sin(rot);
    // glyph +x → page (c, s); glyph +y (down) → page (s, -c)
    const ux = { x: A.ax * c + A.bx * s, y: A.ay * c + A.by * s };
    const uy = { x: A.ax * s - A.bx * c, y: A.ay * s - A.by * c };
    const o = this.S(x, y);
    return `matrix(${(ux.x * k).toFixed(5)} ${(ux.y * k).toFixed(5)} ${(uy.x * k).toFixed(5)} ${(uy.y * k).toFixed(5)} ${o.x.toFixed(1)} ${o.y.toFixed(1)})`;
  }

  update(s: FrameState) {
    const T = s.T;
    const out = 1 - smooth(PAGE.out[0], PAGE.out[1], T);
    const cover = pageCoverAt(T);
    const live = T > PAGE.pencil[0] && T < PAGE.out[1] + 0.02;
    this.page.style.setProperty('--cover', cover.toFixed(3));
    this.svg.style.opacity = out.toFixed(3);
    this.page.style.visibility = live ? 'visible' : 'hidden';
    if (!live) return;
    this.svg.setAttribute('viewBox', `0 0 ${s.w} ${s.h}`);
    this.updateAffine(s);
    if (this.portrait !== s.portrait) {
      this.portrait = s.portrait;
      for (const n of this.notes.values()) {
        const at = s.portrait ? n.def.port : n.def.desk;
        // centred notes: the widest line is centred on x
        n.at = at && s.portrait && n.def.pc ? [at[0] - (n.pt.width / 1000) * at[2] / 2, at[1], at[2]] : at;
      }
    }

    // pencil drawing (re-traced each frame: it follows the 3D until the page settles)
    for (const pl of this.pencil) {
      const k = win(T, pl.w);
      pl.paths.forEach((path, pass) => {
        if (k <= 0) { path.style.opacity = '0'; return; }
        const n = pl.pts.length;
        const off = pass ? Math.floor(n * 0.37) : 0;
        const count = pl.closed ? n + Math.max(2, Math.round(n * 0.05)) : n; // pencil overshoots the start of a closed shape
        let d = '';
        for (let i = 0; i < count; i++) {
          const j = (i + off) % n;
          const p = pl.pts[j];
          const jt = pl.jit[j] * (pass ? 0.05 : 0.025);
          const q = this.S(p.x + jt, p.y - jt);
          d += (i ? 'L' : 'M') + q.x.toFixed(1) + ',' + q.y.toFixed(1);
        }
        path.setAttribute('d', d);
        path.style.opacity = '1';
        path.style.strokeDashoffset = String(1 - k);
      });
    }
    // dimension figures
    const { HX, HY } = DIM;
    const d90 = this.dims.t90, d150 = this.dims.t150, fd = s.portrait ? 0.7 : 0.62;
    d90.g.setAttribute('transform', this.textMatrix(-(d90.width / 1000) * fd * 0.5, HY + 1.45, fd));
    reveal(d90, win(T, [1.57, 1.6]));
    d150.g.setAttribute('transform', this.textMatrix(HX + 1.0, -(d150.width / 1000) * fd * 0.5, fd, Math.PI / 2));
    reveal(d150, win(T, [1.58, 1.61]));

    // notes
    for (const n of this.notes.values()) {
      if (!n.at) { n.pt.g.style.display = 'none'; continue; }
      n.pt.g.style.display = '';
      n.pt.g.setAttribute('transform', this.textMatrix(n.at[0], n.at[1], n.at[2], n.def.rot || 0));
      reveal(n.pt, win(T, (s.portrait && n.def.wp) || n.def.w));
    }
    const noteEnd = (id: string, end: boolean): P2 | null => {
      const n = this.notes.get(id);
      if (!n?.at) return null;
      const [x, y, f] = n.at;
      return end ? { x: x + (n.pt.width / 1000) * f + 0.35, y: y + f * 0.3 } : { x: x - 0.35, y: y + f * 0.3 };
    };
    // arrows: a hand-drawn curve and a two-stroke head
    for (const a of this.arrows) {
      const st = noteEnd(a.def.from, !!a.def.fromEnd);
      const k = st ? win(T, a.def.w) : 0;
      if (!st || k <= 0) { a.path.style.opacity = '0'; a.head.style.opacity = '0'; continue; }
      const p0 = this.S(st.x, st.y), p1 = this.S(a.def.to[0], a.def.to[1]);
      const mx = (p0.x + p1.x) / 2, my = (p0.y + p1.y) / 2, b = a.def.bend ?? 0.25;
      const cx = mx - (p1.y - p0.y) * b, cy = my + (p1.x - p0.x) * b;
      a.path.setAttribute('d', `M${p0.x.toFixed(1)},${p0.y.toFixed(1)}Q${cx.toFixed(1)},${cy.toFixed(1)} ${p1.x.toFixed(1)},${p1.y.toFixed(1)}`);
      a.path.style.opacity = '1';
      a.path.style.strokeDashoffset = String(1 - k);
      const ang = Math.atan2(p1.y - cy, p1.x - cx), hl = Math.max(7, Math.hypot(this.aff.ax, this.aff.ay) * 0.35);
      a.head.setAttribute('d', `M${(p1.x - Math.cos(ang - 0.42) * hl).toFixed(1)},${(p1.y - Math.sin(ang - 0.42) * hl).toFixed(1)}L${p1.x.toFixed(1)},${p1.y.toFixed(1)}L${(p1.x - Math.cos(ang + 0.5) * hl * 0.85).toFixed(1)},${(p1.y - Math.sin(ang + 0.5) * hl * 0.85).toFixed(1)}`);
      a.head.style.opacity = k >= 1 ? '1' : '0';
    }
    this.updateExtras(s);
  }

  private stroke(k: string, pts: P2[], kk: number) {
    const p = this.extra[k];
    if (kk <= 0 || pts.length < 2) { p.style.opacity = '0'; return; }
    p.setAttribute('d', pts.map((q, i) => { const v = this.S(q.x, q.y); return (i ? 'L' : 'M') + v.x.toFixed(1) + ',' + v.y.toFixed(1); }).join(''));
    p.style.opacity = '1';
    p.style.strokeDashoffset = String(1 - kk);
  }

  private updateExtras(s: FrameState) {
    const T = s.T, desk = !s.portrait;
    const title = this.notes.get('title')!;
    if (desk && title.at) {
      const [x, y, f] = title.at, w = (title.pt.width / 1000) * f;
      this.stroke('underline', [{ x, y: y - 0.32 }, { x: x + w * 0.55, y: y - 0.38 }, { x: x + w + 0.3, y: y - 0.3 }], win(T, [1.6, 1.62]));
    } else this.stroke('underline', [], 0);
    // strike-through over the first words of the "promise" line, a quick wavy pen line
    const pr = this.notes.get('promise')!;
    if (desk && pr.at && pr.def.strike) {
      const [x, y, f] = pr.at;
      // the crossed-out words are everything before the double space, in either language
      const txt = t(pr.def.txt), cut = txt.indexOf('  ');
      const w = (advance(txt.slice(0, cut > 0 ? cut : pr.def.strike)) / 1000) * f + 0.15;
      const pts: P2[] = [];
      for (let i = 0; i <= 12; i++) pts.push({ x: x - 0.1 + (w * i) / 12, y: y + f * 0.28 + Math.sin(i * 1.7) * 0.06 });
      this.stroke('strike', pts, win(T, [1.63, 1.645]));
    } else this.stroke('strike', [], 0);
    // red ring around the D-pad (Fitts: the target)
    const c: P2[] = [];
    const { x: dx, y: dy } = LAYOUT.dpad;
    for (let i = 0; i <= 56; i++) {
      const a = -0.5 + (i / 56) * Math.PI * 2.15;
      const rr = 1.95 * (1 + 0.05 * Math.sin(a * 3 + 1.1)) * (1 + i * 0.0016);
      c.push({ x: dx + Math.cos(a) * rr, y: dy + Math.sin(a) * rr * 0.92 });
    }
    this.stroke('circle', c, win(T, [1.89, 1.91]));
    // a star before the idea
    const idea = this.notes.get('idea')!;
    if (idea.at) {
      const [ix, iy, f] = idea.at, sr = f * 0.55, scx = ix - f * 0.75, scy = iy + f * 0.3;
      const st: P2[] = [];
      for (let i = 0; i <= 5; i++) { const a = Math.PI / 2 + (i * 4 * Math.PI) / 5; st.push({ x: scx + Math.cos(a) * sr, y: scy + Math.sin(a) * sr }); }
      this.stroke('star', st, win(T, s.portrait ? [1.79, 1.8] : [1.875, 1.885]));
      // the idea is the point of the page: boxed in red, a quick hand-drawn frame around both lines
      const w = (idea.pt.width / 1000) * f, lines = t(idea.def.txt).split('\n').length;
      const x0 = scx - sr - 0.45, x1 = ix + w + 0.45, y0 = iy + f * 1.05, y1 = iy - f * (1.25 * (lines - 1) + 0.55);
      const box: P2[] = [];
      const corners: P2[] = [{ x: x0, y: y0 }, { x: x1, y: y0 + 0.08 }, { x: x1 + 0.05, y: y1 }, { x: x0 - 0.05, y: y1 - 0.06 }, { x: x0 + 0.02, y: y0 + 0.02 }, { x: x0 + 0.9, y: y0 + 0.1 }];
      for (let i = 0; i < corners.length - 1; i++) for (let j = 0; j < 8; j++) {
        const a = corners[i], b = corners[i + 1], k = j / 8;
        box.push({ x: a.x + (b.x - a.x) * k + Math.sin(i * 3 + j) * 0.03, y: a.y + (b.y - a.y) * k + Math.cos(i * 2 + j) * 0.03 });
      }
      this.stroke('ideaBox', box, win(T, s.portrait ? [1.91, 1.95] : [1.93, 1.95]));
    } else { this.stroke('star', [], 0); this.stroke('ideaBox', [], 0); }
    // the learning loop closes: an open ring around both lines, ending in an arrow back into "observe"
    const l1 = this.notes.get('loop1')!, l2 = this.notes.get('loop2')!;
    if (l1.at && l2.at) {
      const right = Math.max(l1.at[0] + (l1.pt.width / 1000) * l1.at[2], l2.at[0] + (l2.pt.width / 1000) * l2.at[2]) + 0.5;
      const left = l1.at[0] - 0.75;
      const top = l1.at[1] + l1.at[2] * 0.75, bot = l2.at[1] - l2.at[2] * 0.55;
      const cx = (left + right) / 2, cy = (top + bot) / 2, rx = (right - left) / 2, ry = (top - bot) / 2 + 0.25;
      const pts: P2[] = [];
      const a0 = 0.5, a1 = -Math.PI - 0.38; // clockwise from upper right, under both lines, up the left side
      for (let i = 0; i <= 40; i++) {
        const a = a0 + (a1 - a0) * (i / 40);
        const wob = 1 + 0.03 * Math.sin(i * 0.9);
        pts.push({ x: cx + Math.cos(a) * rx * wob, y: cy + Math.sin(a) * ry * wob });
      }
      const kl = win(T, [1.955, 1.975]);
      this.stroke('loop', pts, kl);
      const tip = pts[pts.length - 1], pre = pts[pts.length - 3];
      const ang = Math.atan2(tip.y - pre.y, tip.x - pre.x), hl = 0.42;
      this.stroke('loopHead', [
        { x: tip.x - Math.cos(ang - 0.45) * hl, y: tip.y - Math.sin(ang - 0.45) * hl }, tip,
        { x: tip.x - Math.cos(ang + 0.5) * hl, y: tip.y - Math.sin(ang + 0.5) * hl },
      ], kl >= 1 ? 1 : 0);
    } else { this.stroke('loop', [], 0); this.stroke('loopHead', [], 0); }
    // hidden lines: the chip behind the face plate (drafting convention: dashed)
    if (desk) {
      const { x: sx, y: sy } = LAYOUT.soc, h = 1.1;
      this.stroke('chip', [{ x: sx - h, y: sy - h }, { x: sx + h, y: sy - h }, { x: sx + h, y: sy + h }, { x: sx - h, y: sy + h }, { x: sx - h, y: sy - h }], 1);
      this.extra.chip.style.opacity = String(smooth(1.78, 1.8, T));
    } else this.stroke('chip', [], 0);
    // a coffee ring at the corner of the page, as on any desk that gets used
    if (!this.ring.firstChild) {
      const r = rng(3);
      for (let k = 0; k < 2; k++) {
        let d = '';
        for (let i = 0; i <= 80; i++) {
          const a = (i / 80) * Math.PI * 2.04;
          const rr = 1 + 0.025 * Math.sin(a * 3 + r() * 0.3) + 0.012 * Math.sin(a * 11) - k * 0.06;
          d += (i ? 'L' : 'M') + (Math.cos(a) * rr * 70).toFixed(1) + ',' + (Math.sin(a) * rr * 70).toFixed(1);
        }
        el('path', { d, class: k ? 'coffee soft' : 'coffee' }, this.ring);
      }
    }
    this.ring.setAttribute('transform', `translate(${(s.w - 150).toFixed(0)} ${(s.h - 70).toFixed(0)}) rotate(-20)`);
    this.ring.style.display = desk ? '' : 'none';
    this.ring.style.opacity = smooth(PAGE.cover[0], PAGE.cover[1], T).toFixed(3);
  }
}
